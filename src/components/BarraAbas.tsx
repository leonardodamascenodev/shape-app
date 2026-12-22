import { Dumbbell, MessageCircle, Sun, TrendingUp, Utensils, type LucideIcon } from 'lucide-react'
import { ABAS, type Aba } from '../lib/rotas'

const itens: Record<Aba, { nome: string; Icone: LucideIcon }> = {
  hoje: { nome: 'Hoje', Icone: Sun },
  treino: { nome: 'Treino', Icone: Dumbbell },
  dieta: { nome: 'Dieta', Icone: Utensils },
  progresso: { nome: 'Progresso', Icone: TrendingUp },
  coach: { nome: 'Coach', Icone: MessageCircle },
}

export function BarraAbas({ ativa }: { ativa: Aba }) {
  return (
    <nav
      aria-label="Abas"
      className="material fixed inset-x-0 bottom-0 z-20 border-t border-linha pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex h-(--altura-barra) max-w-xl">
        {ABAS.map((aba) => {
          const { nome, Icone } = itens[aba]
          const aberta = aba === ativa
          return (
            <li key={aba} className="flex-1">
              <a
                href={`#/${aba}`}
                aria-current={aberta ? 'page' : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-transform active:scale-90 ${
                  aberta ? 'text-acento-texto' : 'text-texto-2'
                }`}
              >
                <Icone aria-hidden size={25} strokeWidth={aberta ? 2.4 : 1.9} />
                {nome}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
