import type { ReactNode } from 'react'
import type { RespostasDieta } from '../../../db/tipos'
import { rotulo, type IngredienteId } from '../ingredientes'
import { escolhaPossivel, opcoesDaEscolha, type EscolhaMarmita as Escolha } from '../marmita'
import { carneVermelha } from '../pratos'
import { Ficha, Nota } from './partes'

const QUANTAS: Record<Escolha['quantas'], string> = {
  14: 'Almoço e jantar, todos os dias.',
  10: 'Almoço e jantar, de segunda a sexta. No fim de semana, o mesmo prato, feito na hora.',
  7: 'Almoço, todos os dias. O jantar leva os mesmos gramas, feito na hora.',
  5: 'Almoço, de segunda a sexta. O resto leva os mesmos gramas, feito na hora.',
}
export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

function Parte({ titulo, ajuda, children }: { titulo: string; ajuda?: string; children: ReactNode }) {
  return (
    <section aria-label={titulo}>
      <h2 className="text-[19px] font-semibold">{titulo}</h2>
      {ajuda && <p className="text-[16px] leading-snug text-texto-2">{ajuda}</p>}
      <div className="mt-3 flex flex-wrap gap-2">{children}</div>
    </section>
  )
}

/** Até dois: o terceiro entra no lugar do mais antigo. Sempre fica pelo menos um. */
const alternar = <T,>(lista: T[], x: T): T[] => (lista.includes(x) ? (lista.length > 1 ? lista.filter((y) => y !== x) : lista) : [...lista, x].slice(-2))

/** Tudo o que se decide antes de montar as marmitas, cada coisa em um toque. */
export function EscolhaDasMarmitas({ r, mudar }: { r: RespostasDieta; mudar: (p: Partial<RespostasDieta>) => void }) {
  const e = escolhaPossivel(r)
  if (!e) return <Nota>Com as suas respostas, nenhuma proteína de marmita serve. O app monta a semana com pratos comuns, os mais simples.</Nota>
  const opcoes = opcoesDaEscolha(r)
  const por = (p: Partial<Escolha>) => mudar({ marmita: { ...e, ...p } })
  const vermelhas = e.proteinas.filter((id) => carneVermelha([{ id }])).length
  const semFrango = !e.proteinas.includes('frango')
  const fichas = (ids: IngredienteId[], ativas: IngredienteId[], aoTocar: (id: IngredienteId) => void) =>
    ids.map((id) => (
      <Ficha key={id} ativa={ativas.includes(id)} aoTocar={() => aoTocar(id)}>
        {id === 'frango' ? 'Frango' : rotulo(id)}
      </Ficha>
    ))
  return (
    <div className="space-y-7">
      {opcoes.carbo.length > 0 && <Parte titulo="Carboidrato">{fichas(opcoes.carbo, [e.carbo], (carbo) => por({ carbo }))}</Parte>}
      <Parte titulo="Proteína" ajuda="Uma ou duas. O feijão já entra em todas.">
        {fichas(opcoes.proteina, e.proteinas, (id) => por({ proteinas: alternar(e.proteinas, id) }))}
      </Parte>
      {opcoes.legume.length > 0 && (
        <Parte titulo="Legume" ajuda="Um ou dois.">
          {fichas(opcoes.legume, e.legumes, (id) => por({ legumes: alternar(e.legumes, id) }))}
        </Parte>
      )}
      <div>
        <Parte titulo="Quantas por semana">
          {([14, 10, 7, 5] as const).map((n) => (
            <Ficha key={n} ativa={e.quantas === n} aoTocar={() => por({ quantas: n })}>
              {n}
            </Ficha>
          ))}
        </Parte>
        <Nota>{QUANTAS[e.quantas]}</Nota>
      </div>
      <div>
        <Parte titulo="Dias de cozinhar">
          {DIAS.map((nome, d) => (
            <Ficha key={nome} ativa={e.dias.includes(d)} aoTocar={() => por({ dias: e.dias.includes(d) ? (e.dias.length > 1 ? e.dias.filter((x) => x !== d) : e.dias) : [...e.dias, d].sort() })}>
              {nome}
            </Ficha>
          ))}
        </Parte>
        <Nota>Na geladeira, a marmita dura até 3 dias. O que passar disso vai para o freezer.</Nota>
      </div>
      <div role="status">
        {vermelhas > 0 && semFrango && (
          <Nota>Assim, você come carne vermelha em {vermelhas === e.proteinas.length ? 'todas' : 'metade'} das refeições principais. Com frango junto, ela fica em até 4 das 14.</Nota>
        )}
      </div>
    </div>
  )
}
