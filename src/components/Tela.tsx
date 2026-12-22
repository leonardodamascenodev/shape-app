import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { TituloGrande } from './TituloGrande'

type Props = {
  titulo: string
  voltar?: { href: string; nome: string }
  /** Atalho no canto do título. */
  acao?: ReactNode
  children: ReactNode
}

/** Estrutura das telas com a barra de abas. */
export function Tela({ titulo, voltar, acao, children }: Props) {
  return (
    <main className="relative mx-auto max-w-xl px-4 pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+var(--altura-barra)+var(--altura-faixa,0px)+32px)]">
      {voltar && (
        <a
          href={voltar.href}
          className="absolute top-[env(safe-area-inset-top)] left-2 flex min-h-12 items-center pr-3 text-[17px] font-medium text-acento-texto"
        >
          <ChevronLeft aria-hidden size={26} />
          {voltar.nome}
        </a>
      )}
      <TituloGrande comAcao={!!acao}>{titulo}</TituloGrande>
      {acao && <div className="absolute top-[calc(env(safe-area-inset-top)+44px)] right-2">{acao}</div>}
      {children}
    </main>
  )
}
