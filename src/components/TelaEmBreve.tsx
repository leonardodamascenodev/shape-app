import type { ReactNode } from 'react'
import { TituloGrande } from './TituloGrande'

type Props = { titulo: string; frase: string; children: ReactNode }

/** Aba cujo módulo ainda não existe. `children` é o desenho, em 358×300. */
export function TelaEmBreve({ titulo, frase, children }: Props) {
  return (
    <main className="mx-auto max-w-xl px-4 pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+var(--altura-barra)+32px)]">
      <TituloGrande>{titulo}</TituloGrande>
      <svg aria-hidden viewBox="0 0 358 300" className="mt-5 block w-full rounded-[20px] bg-superficie">
        {children}
      </svg>
      <p className="mt-6 text-[22px] leading-snug font-semibold text-balance">{frase}</p>
      <p className="mt-2 text-[17px] text-texto-2">Em breve</p>
    </main>
  )
}
