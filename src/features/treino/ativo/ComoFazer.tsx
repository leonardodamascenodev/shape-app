import { Check, CirclePlay, X } from 'lucide-react'
import { useState } from 'react'
import { useOnline } from '../../../lib/online'
import { GUIA, type Fase, type Guia } from '../guia'
import { Demonstracao, ritmo, segundosDa } from './Demonstracao'

type Passo = 0 | 1 | 2

/** Enche no mesmo tempo da seta. Com movimento reduzido, fica só o tempo escrito. */
function Ritmo({ fase }: { fase: Fase }) {
  const segundos = segundosDa(fase)
  return (
    <div className="flex items-center gap-3" style={ritmo(fase)}>
      <span aria-hidden className="h-3 flex-1 overflow-hidden rounded-full bg-controle motion-reduce:hidden">
        <span className="ritmo block h-full rounded-full bg-acento" />
      </span>
      <span className="text-[17px] font-semibold text-texto-2 tabular-nums">
        {segundos} {segundos === 1 ? 'segundo' : 'segundos'}
      </span>
    </div>
  )
}

function Pontos({ guia }: { guia: Guia }) {
  return (
    <ol className="space-y-2">
      {guia.confere.map(({ texto }, i) => (
        <li key={texto} className="flex items-center gap-3 text-[20px] leading-tight font-semibold">
          <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-acento text-[19px] font-bold text-white">
            {i + 1}
          </span>
          {texto}
        </li>
      ))}
    </ol>
  )
}

function VerVideo({ nome }: { nome: string }) {
  const online = useOnline()
  const classe = 'mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-controle px-4 text-[17px] font-semibold'
  if (!online) {
    return (
      <p className={`${classe} text-texto-2`}>
        <CirclePlay aria-hidden size={22} />
        Ver vídeo precisa de internet
      </p>
    )
  }
  const busca = new URLSearchParams({ search_query: `como fazer ${nome} execução correta` })
  return (
    <a href={`https://www.youtube.com/results?${busca}`} target="_blank" rel="noreferrer" className={`${classe} active:opacity-60`}>
      <CirclePlay aria-hidden size={22} />
      Ver vídeo no YouTube
    </a>
  )
}

/** O movimento em 3 passos, no ritmo da pessoa: nada avança sozinho. */
export function ComoFazer({ exercicio, nome }: { exercicio: string; nome: string }) {
  const [passo, setPasso] = useState<Passo>(0)
  const guia = GUIA[exercicio]
  if (!guia) return <p className="text-[17px]">Ainda não há instruções para {nome}.</p>
  const fases = [guia.ida, ...(guia.volta ? [guia.volta] : [])]
  const nomes = ['Início', ...fases.map((f) => f.nome)]
  const fase = passo ? fases[passo - 1] : undefined
  const ultimo = passo === nomes.length - 1

  return (
    <>
      <h3 className="mb-3 flex items-baseline justify-between gap-3 text-[20px] leading-tight font-semibold">
        {nome}
        <span className="text-[16px] font-normal text-texto-2">{guia.primario}</span>
      </h3>
      <Demonstracao exercicio={exercicio} passo={passo} className="aspect-[6/5] rounded-[20px]" />
      <div role="group" aria-label="Passos" className="mt-3 flex gap-1 rounded-2xl bg-controle p-1">
        {nomes.map((n, i) => (
          <button
            key={n}
            type="button"
            aria-pressed={passo === i}
            onClick={() => setPasso(i as Passo)}
            className={`min-h-12 flex-1 rounded-xl text-[17px] font-semibold ${passo === i ? 'bg-superficie ring-1 ring-linha' : 'text-texto-2'}`}
          >
            {i + 1}. {n}
          </button>
        ))}
      </div>
      {/* Altura fixa: o botão não sai de baixo do dedo ao trocar de passo. */}
      <div aria-live="polite" className="mt-4 flex min-h-[92px] flex-col justify-between gap-3">
        {fase ? <p className="text-[22px] leading-tight font-bold tracking-tight text-balance">{fase.frase}</p> : <Pontos guia={guia} />}
        {fase && guia.volta && <Ritmo key={passo} fase={fase} />}
      </div>
      <button
        type="button"
        onClick={() => setPasso(ultimo ? 0 : ((passo + 1) as Passo))}
        className="mt-4 min-h-14 w-full rounded-2xl bg-acento text-[20px] font-bold text-white transition-transform active:scale-[0.98]"
      >
        {ultimo ? 'Ver do início' : 'Próximo'}
      </button>

      <ul aria-label="Erros comuns" className="mt-7 space-y-4">
        {guia.erros.map(([errado, certo]) => (
          <li key={errado} className="space-y-1 text-[18px] leading-snug">
            <p className="flex items-start gap-3 text-texto-2">
              <X role="img" aria-label="Errado:" size={24} strokeWidth={3} className="shrink-0 text-erro" />
              {errado}
            </p>
            <p className="flex items-start gap-3 font-semibold">
              <Check role="img" aria-label="Certo:" size={24} strokeWidth={3} className="shrink-0 text-certo" />
              {certo}
            </p>
          </li>
        ))}
      </ul>
      <VerVideo nome={nome} />
    </>
  )
}
