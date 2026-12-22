import { ChevronUp } from 'lucide-react'
import { cronometro } from '../../../lib/datas'
import { useAgora } from '../../../lib/relogio'
import { emTeste, posicao, type Sessao } from '../sessao'

/** Nas outras abas, mostra o descanso e leva de volta ao treino. */
export function FaixaAtivo({ sessao }: { sessao: Sessao }) {
  const agora = useAgora()
  const falta = sessao.descanso ? Math.ceil((Date.parse(sessao.descanso.fim) - agora) / 1000) : 0
  const onde = posicao(sessao)
  const texto = falta > 0 ? `Descanso ${cronometro(falta)}` : emTeste(sessao) ? 'Continuar treino' : onde ? `Série ${onde.numero} de ${onde.total}` : 'Falta salvar o treino'
  return (
    <a
      href="#/treino/ativo"
      className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+var(--altura-barra)+8px)] z-20 mx-auto flex min-h-16 max-w-lg items-center gap-3 rounded-[20px] bg-elevada px-5 py-2 shadow-[0_8px_30px_rgb(0_0_0/0.3)] transition-transform active:scale-[0.98]"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[20px] leading-tight font-bold tabular-nums">{texto}</span>
        <span className="block truncate text-[16px] text-texto-2">{onde?.item.nome ?? sessao.ficha.nome}</span>
      </span>
      <ChevronUp aria-hidden size={28} className="text-acento-texto" />
    </a>
  )
}
