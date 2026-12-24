import { useCallback, useEffect, useRef, useState } from 'react'
import { ErroRegistro } from '../../db/acoes'
import { encerrarTeste, gravarPontos, pontosDe, registrarEventos } from '../../db/gps'
import type { EventoGps, PontoGps, TesteGps } from '../../db/tipos'
import { useTelaAcesa } from '../../lib/telaAcesa'

/** Sem ponto por esse tempo com o app na frente, o pedido ao GPS é refeito. */
const RELIGAR_MS = 30_000
/** O banco pode travar sem devolver erro: depois disso a pessoa precisa saber. */
const DEMORA_MS = 10_000
const OPCOES: PositionOptions = { enableHighAccuracy: true, maximumAge: 0 }

/** A gravação começou neste app aberto? Depois de fechar e abrir, não: aí é preciso perguntar. */
export const nesteAppAberto = { gravando: false }

export function acompanhar(aoReceber: (p: GeolocationPosition) => void, aoNegar: () => void): () => void {
  const { geolocation } = navigator
  if (!geolocation) {
    aoNegar()
    return () => {}
  }
  // Sem sinal e demora não são recusa: o iPhone continua tentando.
  const id = geolocation.watchPosition(aoReceber, (e) => e.code === 1 && aoNegar(), OPCOES)
  return () => geolocation.clearWatch(id)
}

const numero = (n: number | null | undefined): number | null => (typeof n === 'number' && Number.isFinite(n) ? n : null)

function lerPosicao({ coords: c, timestamp }: GeolocationPosition, teste: number): PontoGps {
  return {
    teste,
    t: timestamp,
    em: Date.now(),
    lat: c.latitude,
    lon: c.longitude,
    precisao: c.accuracy,
    altitude: numero(c.altitude),
    precisaoAltitude: numero(c.altitudeAccuracy),
    velocidade: numero(c.speed),
    rumo: numero(c.heading),
  }
}

/** Recebe os pontos e grava cada um assim que chega. */
export function useGravacao(teste: TesteGps) {
  const id = teste.id!
  const [pontos, setPontos] = useState<PontoGps[]>([])
  const [agora, setAgora] = useState(() => Date.now())
  const [naoSalvos, setNaoSalvos] = useState(false)
  const [negada, setNegada] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const tela = useTelaAcesa(true)

  // O que ainda não chegou ao banco, na ordem em que aconteceu. Só sai daqui depois de gravado.
  const fila = useRef<{ pontos: PontoGps[]; eventos: EventoGps[] }>({ pontos: [], eventos: [] })
  const salvando = useRef<Promise<void> | null>(null)
  const encerrando = useRef(false)

  const pendente = useCallback(() => fila.current.pontos.length + fila.current.eventos.length > 0, [])
  const salvar = useCallback((): Promise<void> => {
    if (salvando.current) return salvando.current
    if (!pendente()) return Promise.resolve()
    const { pontos, eventos } = fila.current
    const gravar = async () => {
      try {
        while (pendente()) {
          const [novosEventos, novosPontos] = [[...eventos], [...pontos]]
          if (novosEventos.length) {
            await registrarEventos(id, novosEventos)
            eventos.splice(0, novosEventos.length)
          }
          if (novosPontos.length) {
            await gravarPontos(novosPontos)
            pontos.splice(0, novosPontos.length)
          }
        }
        setNaoSalvos(false)
      } catch {
        // Fica na memória: o próximo ponto, ou o próximo segundo, tenta de novo.
        setNaoSalvos(true)
      }
    }
    salvando.current = gravar().finally(() => {
      salvando.current = null
    })
    return salvando.current
  }, [id, pendente])
  const anotar = useCallback(
    (tipo: EventoGps['tipo']) => {
      fila.current.eventos.push({ tipo, em: Date.now() })
      void salvar()
    },
    [salvar],
  )

  useEffect(() => {
    let vivo = true
    let desligar = () => {}
    let ultimo = Date.now()
    let recusada = false
    let fora = false
    const ligar = () => {
      desligar()
      ultimo = Date.now()
      desligar = acompanhar(
        (p) => {
          if (encerrando.current) return
          ultimo = Date.now()
          const ponto = lerPosicao(p, id)
          fila.current.pontos.push(ponto)
          setPontos((antes) => [...antes, ponto])
          setAgora(Date.now())
          void salvar()
        },
        () => {
          desligar()
          recusada = true
          setNegada(true)
        },
      )
    }
    const aoMudar = () => {
      const saiu = document.visibilityState === 'hidden'
      if (saiu === fora) return
      fora = saiu
      setAgora(Date.now())
      anotar(saiu ? 'saiu' : 'voltou')
      // Depois de uma recusa, só o toque pede de novo.
      if (!saiu && !recusada) ligar()
    }
    const relogio = setInterval(() => {
      if (document.visibilityState !== 'visible') return
      setAgora(Date.now())
      if (pendente()) void salvar()
      const maisAntigo = fila.current.pontos[0] ?? fila.current.eventos[0]
      if (maisAntigo && Date.now() - maisAntigo.em > DEMORA_MS) setNaoSalvos(true)
      if (!recusada && Date.now() - ultimo > RELIGAR_MS) ligar()
    }, 1000)

    void pontosDe(id)
      .then((antigos) => vivo && setPontos((novos) => [...antigos, ...novos.filter((n) => !antigos.some((a) => a.t === n.t && a.em === n.em))]))
      .catch(() => {})
    ligar()
    document.addEventListener('visibilitychange', aoMudar)
    return () => {
      vivo = false
      desligar()
      clearInterval(relogio)
      document.removeEventListener('visibilitychange', aoMudar)
    }
  }, [id, salvar, anotar, pendente, tentativa])

  useEffect(() => {
    const tipo = tela === 'caiu' ? 'tela-caiu' : tela === 'negada' || tela === 'sem-suporte' ? 'tela-negada' : null
    if (tipo) anotar(tipo)
  }, [anotar, tela])

  const encerrar = useCallback(async () => {
    encerrando.current = true
    try {
      await salvar()
      // O que chegou bem no fim da gravação anterior.
      await salvar()
      if (pendente()) throw new ErroRegistro('Os últimos pontos ainda não foram salvos. Libere espaço no iPhone e tente de novo.')
      await encerrarTeste(id)
    } catch (e) {
      encerrando.current = false
      throw e
    }
  }, [id, salvar, pendente])

  const pedirDeNovo = useCallback(() => {
    setNegada(false)
    setTentativa((n) => n + 1)
  }, [])

  return { pontos, agora, naoSalvos, negada, tela, encerrar, pedirDeNovo }
}
