import { Check, ChevronDown, CirclePlay, Flame, OctagonX, Phone, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useOnline } from '../../../lib/online'
import { info, type Limitacao } from '../exercicios'
import { GUIA, type Fase, type Guia } from '../guia'
import { PREPARO, type Item, type Pegada } from '../preparo'
import { Corpo } from './Corpo'
import { Demonstracao, ritmo, segundosDa } from './Demonstracao'
import { Mao } from './Mao'
import { LinhaRegulagem } from './Regulagem'

const PASSOS = ['Ajuste', 'Posição', 'Movimento', 'Sentir'] as const
export type Passo = (typeof PASSOS)[number]

const NOME_PEGADA = { pronada: 'Pronada', supinada: 'Supinada', neutra: 'Neutra' }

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

function Linha({ marca, children }: { marca: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 text-[18px] leading-tight font-semibold">
      <span className="grid size-8 shrink-0 place-items-center">{marca}</span>
      <span>{children}</span>
    </li>
  )
}

/** Os que têm lugar na foto vêm primeiro, para a numeração não pular. */
const marcadosAntes = (itens: Item[]) => [...itens.filter((i) => i.em), ...itens.filter((i) => !i.em)]

/** O número é o mesmo da foto. Sem lugar na foto, fica um ponto. */
function Itens({ itens, pegada }: { itens: Item[]; pegada?: Pegada }) {
  return (
    <ul className="space-y-2">
      {pegada && (
        <Linha marca={<Mao tipo={pegada.tipo} className="size-9 text-acento-texto" />}>
          {NOME_PEGADA[pegada.tipo]}: {pegada.palmas.toLowerCase()}
          <span className="block text-[17px] font-normal text-texto-2">{pegada.largura}</span>
        </Linha>
      )}
      {itens.map(({ texto, em }, i) => (
        <Linha
          key={texto}
          marca={
            em ? (
              <span aria-hidden className="grid size-8 place-items-center rounded-full bg-acento text-[19px] font-bold text-white">
                {i + 1}
              </span>
            ) : (
              <span aria-hidden className="size-2.5 rounded-full bg-acento" />
            )
          }
        >
          {texto}
        </Linha>
      ))}
    </ul>
  )
}

/** O que cuidar em cada metade do movimento: amplitude ao fazer força, controle ao voltar. */
function cuidado(id: string, fase: Fase): string {
  if (id === 'prancha') return 'Respire normalmente, sem prender o ar.'
  if (GUIA[id]?.primario === 'Ombros' && !info(id).composto) return fase.forca ? 'Pare na altura do ombro, sem tranco.' : 'Devagar, sem soltar o peso.'
  if (fase.forca) return 'Movimento completo, sem tranco.'
  return info(id).carga === 'maquina' ? 'Devagar, sem bater o peso.' : 'Devagar, até o fim do movimento.'
}

function VerVideo({ nome }: { nome: string }) {
  const online = useOnline()
  const classe = 'flex min-h-13 items-center gap-3 text-[17px] font-semibold'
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

function Erros({ guia }: { guia: Guia }) {
  return (
    <details className="group">
      <summary className="flex min-h-13 cursor-pointer list-none items-center gap-3 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
        <ChevronDown aria-hidden size={22} className="transition-transform group-open:rotate-180" />
        Erros comuns
      </summary>
      <ul aria-label="Erros comuns" className="space-y-4 pt-1 pb-4">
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
    </details>
  )
}

function Sentir({ guia, ombroSensivel }: { guia: Guia; ombroSensivel: boolean }) {
  return (
    <ul className="space-y-2">
      <Linha marca={<Flame aria-hidden size={28} className="text-acento-texto" />}>Queimação no músculo é normal</Linha>
      {ombroSensivel ? (
        <>
          <Linha marca={<OctagonX aria-hidden size={28} className="text-erro" />}>Doeu o ombro? Pare, nem com menos carga</Linha>
          <Linha marca={<Phone aria-hidden size={24} className="text-texto-2" />}>Se a dor continuar, procure um profissional</Linha>
        </>
      ) : (
        <Linha marca={<OctagonX aria-hidden size={28} className="text-erro" />}>Dor aguda na articulação: pare</Linha>
      )}
      {!ombroSensivel && guia.secundarios.length > 0 && (
        <Linha marca={<span aria-hidden className="size-5 rounded-full bg-acento/40" />}>
          <span className="font-normal text-texto-2">Ajudam: {guia.secundarios.join(', ').toLowerCase()}</span>
        </Linha>
      )}
    </ul>
  )
}

type Props = {
  exercicio: string
  nome: string
  limitacoes: Limitacao[]
  regulagem?: string
  /** Na primeira vez, Ajuste. Depois, direto no Movimento. */
  comecaEm: Passo
  aoAnotar: () => void
  aoFechar: () => void
}

/** Os 4 passos do exercício, no ritmo da pessoa: nada avança sozinho. */
export function ComoFazer({ exercicio, nome, limitacoes, regulagem, comecaEm, aoAnotar, aoFechar }: Props) {
  const [passo, setPasso] = useState<Passo>(comecaEm)
  /** Dentro do Movimento: início, ida e volta. */
  const [parte, setParte] = useState<0 | 1 | 2>(0)
  const guia = GUIA[exercicio]
  const preparo = PREPARO[exercicio]
  if (!guia || !preparo) return <p className="text-[17px]">Ainda não há instruções para {nome}.</p>
  const fases = [guia.ida, ...(guia.volta ? [guia.volta] : [])]
  const partes = ['Início', ...fases.map((f) => f.nome)]
  const fase = parte ? fases[parte - 1] : undefined
  const itens = marcadosAntes(passo === 'Ajuste' ? preparo.ajuste : preparo.posicao)

  const ir = (p: Passo) => {
    setPasso(p)
    setParte(0)
  }
  const avancar = () => {
    if (passo === 'Movimento' && parte < partes.length - 1) return setParte((parte + 1) as 1 | 2)
    const proximo = PASSOS[PASSOS.indexOf(passo) + 1]
    if (proximo) ir(proximo)
    else aoFechar()
  }
  const quadro = 'aspect-[5/4] rounded-[20px]'

  return (
    <>
      {passo === 'Sentir' ? (
        <Corpo primario={guia.primario} secundarios={guia.secundarios} className={quadro} />
      ) : (
        <Demonstracao
          exercicio={exercicio}
          passo={passo === 'Movimento' ? parte : 0}
          marcas={(passo === 'Movimento' ? guia.confere : itens).flatMap((i) => (i.em ? [i.em] : []))}
          className={quadro}
        />
      )}
      <div role="group" aria-label="Passos" className="mt-3 flex gap-0.5 rounded-2xl bg-controle p-1">
        {PASSOS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={passo === p}
            onClick={() => ir(p)}
            className={`min-h-12 flex-auto rounded-xl px-1 text-[16px] font-semibold ${passo === p ? 'bg-superficie ring-1 ring-linha' : 'text-texto-2'}`}
          >
            {p}
          </button>
        ))}
      </div>
      {/* Altura fixa: o botão não sai de baixo do dedo ao trocar de passo. */}
      <div aria-live="polite" className="mt-4 min-h-[212px]">
        {passo === 'Ajuste' && (
          <>
            <Itens itens={itens} />
            {preparo.regulagem && <LinhaRegulagem texto={regulagem} aoTocar={aoAnotar} className="mt-2 border-t border-linha pt-2 pl-1.5" />}
          </>
        )}
        {passo === 'Posição' && <Itens itens={itens} pegada={preparo.pegada} />}
        {passo === 'Movimento' && (
          <>
            <div role="group" aria-label="Partes do movimento" className="mb-3 flex gap-2">
              {partes.map((p, i) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={parte === i}
                  onClick={() => setParte(i as 0 | 1 | 2)}
                  className={`min-h-12 flex-1 border-b-3 text-[17px] font-semibold ${parte === i ? 'border-acento' : 'border-linha text-texto-2'}`}
                >
                  {i + 1}. {p}
                </button>
              ))}
            </div>
            {fase ? (
              <div className="space-y-3">
                <div>
                  <p className="text-[22px] leading-tight font-bold tracking-tight text-balance">{fase.frase}</p>
                  <p className="mt-1.5 text-[18px] leading-snug text-texto-2">{cuidado(exercicio, fase)}</p>
                </div>
                {guia.volta && <Ritmo key={parte} fase={fase} />}
              </div>
            ) : (
              <Itens itens={guia.confere} />
            )}
          </>
        )}
        {passo === 'Sentir' && (
          <>
            <p className="mb-2.5 text-[22px] leading-tight font-bold tracking-tight">{guia.primario}</p>
            <Sentir guia={guia} ombroSensivel={limitacoes.includes('ombro') && guia.primario === 'Ombros'} />
          </>
        )}
      </div>
      <button
        type="button"
        onClick={avancar}
        className="mt-4 min-h-14 w-full rounded-2xl bg-acento text-[20px] font-bold text-white transition-transform active:scale-[0.98]"
      >
        {passo === 'Sentir' ? 'Entendi' : 'Próximo'}
      </button>
      {passo === 'Movimento' && (
        <div className="mt-4 divide-y divide-linha">
          <Erros guia={guia} />
          <VerVideo nome={nome} />
        </div>
      )}
    </>
  )
}
