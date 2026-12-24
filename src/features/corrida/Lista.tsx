import type { ReactNode } from 'react'

export function Lista({ children }: { children: ReactNode }) {
  return <dl className="overflow-hidden rounded-[20px] bg-superficie">{children}</dl>
}
export function Linha({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <div className="flex min-h-13 items-center justify-between gap-4 border-linha px-5 py-2.5 not-last:border-b">
      <dt className="text-[16px] leading-snug text-texto-2">{nome}</dt>
      <dd className="shrink-0 text-right text-[17px] leading-snug font-semibold tabular-nums">{children}</dd>
    </div>
  )
}
