import { ChevronRight } from 'lucide-react'
import { Aviso, BotaoPrincipal, Cartao } from '../../components/controles'
import { comer } from '../../db/dieta'
import type { Perfil } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import type { DataLocal } from '../../lib/datas'
import { useMinuto } from '../../lib/relogio'
import { ListaDeItens } from '../dieta/telas/partes'
import { horaCurta, horaDe, proxima } from '../dieta/telas/textos'
import { useCardapio } from '../dieta/telas/useCardapio'
import { SLOTS } from '../dieta/semana'

/** A próxima refeição do cardápio. Some quando o dia acabou. */
export function CartaoRefeicao({ perfil, hoje, aoMudar }: { perfil: Perfil; hoje: DataLocal; aoMudar: () => void }) {
  const cardapio = useCardapio(perfil, hoje)
  const agora = useMinuto()
  const { executar, ocupado, erro } = useAcao()
  if (!cardapio) return null
  const { dieta, dias, feitas } = cardapio
  if (!dieta) {
    return (
      <a href="#/dieta" className="flex min-h-14 items-center justify-between gap-3 rounded-[20px] bg-superficie py-3 pr-3 pl-5 active:bg-controle">
        <span>
          <span className="block text-[17px] font-semibold">Montar meu cardápio</span>
          <span className="block text-[15px] leading-snug text-texto-2">Responda algumas perguntas, e a semana sai pronta.</span>
        </span>
        <ChevronRight aria-hidden size={20} className="shrink-0 text-texto-2" />
      </a>
    )
  }
  const vez = dias[0]?.data === hoje ? proxima(dias[0].refeicoes, dieta, feitas, new Date(agora)) : null
  if (!vez) return null
  return (
    <Cartao aria-label="Próxima refeição">
      <p className="text-[16px] font-medium text-texto-2">
        {SLOTS[vez.slot].nome}, às {horaCurta(horaDe(dieta, vez.slot))}
      </p>
      <a href={`#/dieta/refeicao/${hoje}/${vez.slot}`} className="flex items-start gap-2 active:opacity-60">
        <h2 className="flex-1 text-[21px] leading-tight font-bold tracking-tight">{vez.nome}</h2>
        <ChevronRight aria-hidden size={24} className="shrink-0 text-texto-2" />
      </a>
      <div className="mt-2 mb-4">
        <ListaDeItens itens={vez.itens} panelas={dieta.panelas} />
      </div>
      {erro && <Aviso>{erro}</Aviso>}
      <BotaoPrincipal
        disabled={ocupado}
        onClick={() =>
          void executar(async () => {
            await comer(hoje, vez.slot)
            aoMudar()
          })
        }
      >
        Comi
      </BotaoPrincipal>
    </Cartao>
  )
}
