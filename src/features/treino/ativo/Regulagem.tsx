import { PenLine, SlidersHorizontal } from 'lucide-react'
import { useId, useState } from 'react'
import { Aviso, BotaoPrincipal } from '../../../components/controles'
import { Painel } from '../../../components/Painel'
import { salvarRegulagem } from '../../../db/acoes'
import { useAcao } from '../../../lib/acao'
import { PREPARO } from '../preparo'

const MAXIMO = 80

/** Uma linha que mostra a regulagem, ou convida a anotar. */
export function LinhaRegulagem({ texto, aoTocar, className = '' }: { texto?: string; aoTocar: () => void; className?: string }) {
  return (
    <button type="button" onClick={aoTocar} className={`flex min-h-12 w-full items-center gap-2.5 text-left text-[17px] leading-snug active:opacity-60 ${className}`}>
      {texto ? (
        <>
          <SlidersHorizontal aria-hidden size={20} className="shrink-0 text-acento-texto" />
          <span className="line-clamp-2 flex-1">
            <span className="text-texto-2">Minha regulagem: </span>
            <span className="font-semibold">{texto}</span>
          </span>
        </>
      ) : (
        <>
          <PenLine aria-hidden size={20} className="shrink-0 text-acento-texto" />
          <span className="font-medium text-acento-texto">Anotar regulagem</span>
        </>
      )}
    </button>
  )
}

/** Um texto livre por exercício, para deixar o aparelho igual na próxima vez. */
export function PainelRegulagem({ exercicio, nome, texto = '', aoFechar }: { exercicio: string; nome: string; texto?: string; aoFechar: () => void }) {
  const id = useId()
  const [valor, setValor] = useState(texto)
  const { executar, erro, ocupado } = useAcao()
  const salvar = async () => {
    if (await executar(() => salvarRegulagem(exercicio, valor))) aoFechar()
  }
  return (
    <Painel titulo="Minha regulagem" aoFechar={aoFechar}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void salvar()
        }}
        className="space-y-4"
      >
        <label htmlFor={id} className="block text-[17px] leading-snug text-texto-2">
          Como você deixa o aparelho em {nome}
        </label>
        <input
          id={id}
          type="text"
          enterKeyHint="done"
          autoComplete="off"
          maxLength={MAXIMO}
          placeholder={PREPARO[exercicio]?.regulagem}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          className="h-14 w-full rounded-2xl bg-controle px-4 text-[19px] font-semibold outline-none placeholder:font-normal placeholder:text-texto-2 focus:ring-3 focus:ring-acento"
        />
        {erro && <Aviso>{erro}</Aviso>}
        <BotaoPrincipal type="submit" disabled={ocupado}>
          Salvar regulagem
        </BotaoPrincipal>
      </form>
    </Painel>
  )
}
