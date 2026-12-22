import { Painel } from '../../../components/Painel'
import { mudarSessao } from '../../../db/sessao'
import { useAcao } from '../../../lib/acao'
import type { ItemSessao, Regras } from '../cargas'
import { corrigir, ultimaSerie, type Sessao } from '../sessao'
import { textoSerie } from '../textos'
import { FormSerie } from './FormSerie'

export function BotaoFizDiferente({ aoTocar }: { aoTocar: () => void }) {
  return (
    <button
      type="button"
      onClick={aoTocar}
      className="min-h-12 shrink-0 rounded-xl bg-controle px-4 text-[17px] font-semibold transition-transform active:scale-95"
    >
      Fiz diferente
    </button>
  )
}

/** A última série feita, para corrigir mesmo depois do descanso. */
export function UltimaSerie({ sessao, exercicio, aoCorrigir }: { sessao: Sessao; exercicio?: string; aoCorrigir: (em: string) => void }) {
  const ultima = ultimaSerie(sessao)
  if (!ultima) return null
  const item = sessao.itens[ultima.indice]!
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="min-w-0 text-[16px] leading-snug text-texto-2">
        <span className="line-clamp-1">{item.exercicio === exercicio ? 'Última série' : item.nome}</span>
        <span className="block font-semibold text-texto tabular-nums">{textoSerie(item, ultima.serie)}</span>
      </p>
      <BotaoFizDiferente aoTocar={() => aoCorrigir(ultima.serie.em)} />
    </div>
  )
}

type Props = {
  sessao: Sessao
  /** A série que saiu diferente da meta. */
  em: string
  regras: (exercicio: string) => Regras
  conferir: (item: ItemSessao) => ItemSessao
  aoFechar: () => void
}

/** O formulário preenchido com o que foi gravado. Só muda ao confirmar, e não mexe no descanso nem no horário. */
export function PainelFizDiferente({ sessao, em, regras, conferir, aoFechar }: Props) {
  const { executar, erro, ocupado } = useAcao()
  const item = sessao.itens.find((i) => i.feitas.some((f) => f.em === em))
  const serie = item?.feitas.find((f) => f.em === em)
  if (!item || !serie) return null
  return (
    <Painel titulo="Fiz diferente" aoFechar={aoFechar}>
      <p className="mb-4 text-[17px] leading-snug text-texto-2">{item.nome}: o que você fez de verdade?</p>
      <FormSerie
        item={item}
        inicial={serie}
        degrau={regras(item.exercicio).degrau}
        perguntar={false}
        acao="Confirmar"
        ocupado={ocupado}
        erro={erro}
        aoSalvar={async (nova) => {
          if (await executar(() => mudarSessao((s) => corrigir(s, em, nova, conferir)))) aoFechar()
        }}
      />
    </Painel>
  )
}
