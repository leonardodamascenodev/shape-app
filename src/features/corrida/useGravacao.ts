import { useCallback, useEffect, useRef, useState } from 'react'
import { ErroRegistro } from '../../db/acoes'
import { encerrarTeste, gravarPontos, pontosDe, registrarEvento } from '../../db/gps'
import type { PontoGps, TesteGps } from '../../db/tipos'
import { useTelaAcesa } from '../../lib/telaAcesa'

/** Sem ponto por esse tempo com o app na frente, o pedido ao GPS é refeito. */
const RELIGAR_MS = 30_000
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

  const fila = useRef<PontoGps[]>([])
  const salvando = useRef<Promise<void> | null>(null)
  const encerrando = useRef(false)

  const salvar = useCallback((): Promise<void> => {
    salvando.current ??= (async () => {
      try {
        while (fila.current.length) {
          const lote = [...fila.current]
          await gravarPontos(lote)
          fila.current.splice(0, lote.length)
        }
        setNaoSalvos(false)
      } catch {
        // Ficam na memória: o próximo ponto, ou o próximo segundo, tenta de novo.
        setNaoSalvos(true)
      } finally {
        salvando.current = null
      }
    })()
    return salvando.current
  }, [])

  useEffect(() => {
    let vivo = true
    let desligar = () => {}
    let ultimo = Date.now()
    const ligar = () => {
      desligar()
      ultimo = Date.now()
      desligar = acompanhar(
        (p) => {
          if (encerrando.current) return
          ultimo = Date.now()
          const ponto = lerPosicao(p, id)
          fila.current.push(ponto)
          setPontos((antes) => [...antes, ponto])
          setAgora(Date.now())
          void salvar()
        },
        () => {
          desligar()
          setNegada(true)
        },
      )
    }
    let saida: { em: number; gravada: Promise<unknown> } | null = null
    const aoMudar = () => {
      if (document.visibilityState === 'hidden') {
        if (saida) return
        const em = Date.now()
        saida = { em, gravada: registrarEvento(id, 'saiu', em).then(() => true, () => false) }
        return
      }
      const voltou = Date.now()
      setAgora(voltou)
      if (!saida) return
      const { em, gravada } = saida
      saida = null
      void (async () => {
        // O iPhone pode congelar o app antes de a saída ser gravada.
        if (!(await gravada)) await registrarEvento(id, 'saiu', em)
        await registrarEvento(id, 'voltou', voltou)
      })().catch(() => setNaoSalvos(true))
      ligar()
    }
    const relogio = setInterval(() => {
      if (document.visibilityState !== 'visible') return
      setAgora(Date.now())
      if (fila.current.length) void salvar()
      if (Date.now() - ultimo > RELIGAR_MS) ligar()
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
  }, [id, salvar, tentativa])

  useEffect(() => {
    const tipo = tela === 'caiu' ? 'tela-caiu' : tela === 'negada' || tela === 'sem-suporte' ? 'tela-negada' : null
    if (tipo) void registrarEvento(id, tipo).catch(() => {})
  }, [id, tela])

  const encerrar = useCallback(async () => {
    encerrando.current = true
    try {
      await salvar()
      if (fila.current.length) throw new ErroRegistro('Os últimos pontos ainda não foram salvos. Libere espaço no iPhone e tente de novo.')
      await encerrarTeste(id)
    } catch (e) {
      encerrando.current = false
      throw e
    }
  }, [id, salvar])

  const pedirDeNovo = useCallback(() => {
    setNegada(false)
    setTentativa((n) => n + 1)
  }, [])

  return { pontos, agora, naoSalvos, negada, tela, encerrar, pedirDeNovo }
}
