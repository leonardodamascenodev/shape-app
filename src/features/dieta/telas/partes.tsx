import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Dieta, ItemComido } from '../../../db/tipos'
import { formatar } from '../../../lib/numeros'
import { cozidoDe } from '../casa'
import { ingrediente, medidaCaseira, type Macros } from '../ingredientes'
import type { ItemPlano } from '../semana'

export const kcal = (n: number) => `${formatar(Math.round(n))} kcal`
const inteiro = (n: number) => formatar(Math.round(n))

export function Totais({ m }: { m: Macros }) {
  return (
    <p className="text-[16px] text-texto-2 tabular-nums">
      {kcal(m.kcal)}, com {inteiro(m.prot)} g de proteína
    </p>
  )
}

/** O prato na balança: os gramas grandes, e a medida da cozinha ao lado. */
export function ListaDeItens({ itens, panelas = {} }: { itens: readonly ItemPlano[]; panelas?: Dieta['panelas'] }) {
  return (
    <ul aria-label="Alimentos" className="divide-y divide-linha">
      {itens.map(({ id, g }) => {
        const { nome, curto, cru, ml } = ingrediente(id)
        const panela = cru && panelas[id]
        const medida = medidaCaseira(id, g)
        return (
          <li key={id} className="grid grid-cols-[92px_1fr] items-baseline gap-3 py-2">
            <span className="text-right text-[24px] leading-tight font-bold tracking-tight tabular-nums">
              {inteiro(panela ? cozidoDe(g, panela) : g)}
              <span className="ml-1 text-[16px] font-semibold text-texto-2">{ml ? 'ml' : 'g'}</span>
            </span>
            <span className="text-[17px] leading-snug">
              {panela ? `${curto} já cozido` : nome}
              {medida && <span className="block text-[15px] text-texto-2">{medida}</span>}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export function ListaComida({ itens }: { itens: readonly ItemComido[] }) {
  return (
    <ul aria-label="O que você comeu" className="divide-y divide-linha">
      {itens.map((i, n) => (
        <li key={n} className="flex items-baseline justify-between gap-3 py-2 text-[17px]">
          <span className="leading-snug">
            {i.nome}
            {i.estimado && <span className="text-texto-2"> (estimado)</span>}
          </span>
          <span className="shrink-0 font-semibold tabular-nums">{formatar(i.g)} g</span>
        </li>
      ))}
    </ul>
  )
}

export function Linha({ href, children, detalhe }: { href: string; children: ReactNode; detalhe?: ReactNode }) {
  return (
    <li className="border-linha not-last:border-b">
      <a href={href} className="flex min-h-14 items-center gap-3 py-2 pr-3 pl-5 active:bg-controle">
        <span className="flex-1 text-[17px] leading-snug font-semibold">{children}</span>
        {detalhe && <span className="max-w-[45%] text-right text-[16px] leading-snug text-texto-2">{detalhe}</span>}
        <ChevronRight aria-hidden size={20} className="shrink-0 text-texto-2" />
      </a>
    </li>
  )
}
export const Lista = ({ children }: { children: ReactNode }) => <ul className="overflow-hidden rounded-[20px] bg-superficie">{children}</ul>
export const Subtitulo = ({ children }: { children: ReactNode }) => <h2 className="mt-9 mb-3 text-[22px] font-bold tracking-tight">{children}</h2>
export const Nota = ({ children }: { children: ReactNode }) => <p className="mt-3 text-[16px] leading-snug text-texto-2">{children}</p>

export function Campo({ rotulo, valor, aoMudar, unidade, tipo = 'numero' }: { rotulo: string; valor: string; aoMudar: (v: string) => void; unidade?: string; tipo?: 'numero' | 'texto' }) {
  return (
    <label className="block">
      <span className="text-[16px] text-texto-2">{rotulo}</span>
      <span className="flex items-baseline gap-2 border-b-2 border-linha focus-within:border-acento">
        <input
          inputMode={tipo === 'numero' ? 'decimal' : undefined}
          autoComplete="off"
          maxLength={tipo === 'numero' ? 6 : 60}
          value={valor}
          onFocus={(e) => e.target.select()}
          onChange={(e) => aoMudar(e.target.value)}
          className="min-h-12 w-full min-w-0 bg-transparent text-[22px] font-semibold tabular-nums outline-none"
        />
        {unidade && (
          <span aria-hidden className="text-[17px] text-texto-2">
            {unidade}
          </span>
        )}
      </span>
    </label>
  )
}

export function Ficha({ ativa, aoTocar, children }: { ativa: boolean; aoTocar: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={ativa}
      onClick={aoTocar}
      className={`min-h-12 rounded-xl px-4 text-[17px] font-semibold transition-transform active:scale-95 ${ativa ? 'bg-acento text-white' : 'bg-controle'}`}
    >
      {children}
    </button>
  )
}
