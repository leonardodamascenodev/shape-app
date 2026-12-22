import { useEffect, useState } from 'react'
import { Arrastar } from '../../../components/Arrastar'
import { cronometro } from '../../../lib/datas'
import { useAgora } from '../../../lib/relogio'
import { faixa, preencher, serieDeAquecimento, usaCarga, type ItemSessao } from '../cargas'
import type { posicao, Sessao } from '../sessao'
import { blocoDaSerie } from '../tecnica'
import { motivoDaCarga, textoCarga } from '../textos'
import { DURACAO_MS } from './AlertaDescanso'
import { Boneco } from './Boneco'
import { BlocoDaSerie } from './Conferencia'
import { EtiquetaRegulagem } from './Regulagem'

type Onde = NonNullable<ReturnType<typeof posicao>>

function DescansoAcabou({ fim }: { fim: string }) {
  const passou = (useAgora() - Date.parse(fim)) / 1000
  return (
    <p className="text-[19px] font-bold text-acento-texto tabular-nums">
      {passou > 3600 ? 'Descanso acabou há mais de 1 h' : `Descanso acabou há ${cronometro(passou)}`}
    </p>
  )
}

/** O alerta "Bora!" cobre a tela e deixa os toques passarem: só dá para abrir algo depois que ele sai. */
function useSemAlerta(fim: string | undefined): boolean {
  const [livre, setLivre] = useState(() => !fim || Date.now() - Date.parse(fim) >= DURACAO_MS)
  useEffect(() => {
    if (livre || !fim) return
    let tocando = false
    let venceu = false
    const liberar = () => setLivre(true)
    const vencer = () => {
      venceu = true
      if (!tocando) liberar()
    }
    const descer = () => void (tocando = true)
    // Quem está arrastando "Concluí a série" não é interrompido: espera soltar.
    const subir = () => {
      tocando = false
      if (venceu) liberar()
    }
    const timer = setTimeout(vencer, Math.max(0, Date.parse(fim) + DURACAO_MS - Date.now()))
    window.addEventListener('click', liberar)
    window.addEventListener('pointerdown', descer)
    window.addEventListener('pointerup', subir)
    window.addEventListener('pointercancel', subir)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('click', liberar)
      window.removeEventListener('pointerdown', descer)
      window.removeEventListener('pointerup', subir)
      window.removeEventListener('pointercancel', subir)
    }
  }, [livre, fim])
  return livre
}

type Props = {
  sessao: Sessao
  onde: Onde
  anteriores: ItemSessao[]
  ocupado: boolean
  /** Ainda não viu o guia deste exercício. */
  novo: boolean
  /** Presente quando o guia deve abrir sozinho. */
  aoEstrear?: () => void
  /** undefined quando o exercício não tem o que regular. */
  regulagem?: { texto?: string; aoAnotar: () => void }
  aoVerComo: () => void
  aoConcluir: () => void
  aoCancelarAquecimento: () => void
}

export function PassoSerie({ sessao, onde, anteriores, ocupado, novo, aoEstrear, regulagem, aoVerComo, aoConcluir, aoCancelarAquecimento }: Props) {
  const semAlerta = useSemAlerta(sessao.descanso?.fim)
  useEffect(() => {
    if (semAlerta) aoEstrear?.()
  }, [semAlerta, aoEstrear])
  const { item, numero, total } = onde
  const { aquecendo } = sessao
  const { kg, n } = aquecendo ? serieDeAquecimento(item, anteriores) : preencher(item, anteriores)
  const { segundos } = faixa(item.reps)
  const alvo = aquecendo ? String(n) : item.reps.replace(' s', '')
  const motivo = aquecendo ? 'Leve, só para preparar. Não conta como série.' : motivoDaCarga(item, anteriores)
  const comCarga = usaCarga(item.exercicio)
  const bloco = blocoDaSerie(item, anteriores)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative flex max-h-[250px] min-h-[88px] flex-[1_1_250px]">
        <button
          type="button"
          aria-label={`Como fazer: ${item.nome}`}
          onClick={aoVerComo}
          className="relative flex flex-1 overflow-hidden rounded-[24px]"
        >
          <Boneco exercicio={item.exercicio} className="flex-1" />
          <span aria-hidden className={`absolute right-3 bottom-3 rounded-full px-4 py-2 text-[16px] font-semibold text-white ${novo ? 'bg-[#c23a00] ring-2 ring-white' : 'bg-black/75'}`}>
            Como fazer
          </span>
        </button>
        {/* Sobre a foto: não empurra o botão de concluir, seja qual for o tamanho do texto. */}
        {regulagem && (regulagem.texto || numero > 1) && <EtiquetaRegulagem texto={regulagem.texto} aoTocar={regulagem.aoAnotar} />}
      </div>
      <div className="my-auto flex shrink-0 flex-col py-3">
        {sessao.descanso && <DescansoAcabou fim={sessao.descanso.fim} />}
        <h1 className="text-[30px] leading-[1.1] font-bold tracking-tight">{item.nome}</h1>
        <p className="mt-1 text-[21px] font-semibold text-texto-2">{aquecendo ? 'Aquecimento' : `Série ${numero} de ${total}`}</p>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-5">
          {comCarga && (
            <p className="text-[68px] leading-none font-bold tracking-tighter tabular-nums">
              {kg === null ? '– kg' : textoCarga(item.exercicio, kg)}
            </p>
          )}
          <p className={`${comCarga ? 'text-[32px]' : 'text-[68px]'} leading-none font-bold tracking-tight tabular-nums`}>
            {alvo} {segundos ? 's' : 'reps'}
            {item.porLado && <span className="text-[19px] font-semibold tracking-normal text-texto-2"> cada lado</span>}
          </p>
        </div>
        {motivo && <p className="mt-3 text-[17px] leading-snug">{motivo}</p>}
        {!aquecendo && !segundos && (
          <p className="mt-1 text-[17px] leading-snug text-texto-2">Pare quando ainda sobrarem {sessao.ficha.rir} repetições.</p>
        )}
        {bloco && <BlocoDaSerie bloco={bloco} />}
        {aquecendo && (
          <button type="button" onClick={aoCancelarAquecimento} className="min-h-12 self-start text-[17px] font-medium text-acento-texto">
            Ir direto para a série
          </button>
        )}
      </div>
      <Arrastar rotulo="Concluí a série" desativado={ocupado} aoConcluir={aoConcluir} />
    </div>
  )
}
