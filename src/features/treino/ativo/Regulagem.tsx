import { PenLine, SlidersHorizontal } from 'lucide-react'
import { useId, useState } from 'react'
import { Aviso, BotaoPrincipal } from '../../../components/controles'
import { Painel } from '../../../components/Painel'
import { salvarRegulagem } from '../../../db/acoes'
import { useAcao } from '../../../lib/acao'
import { formatar, lerNumero } from '../../../lib/numeros'
import { usaCarga } from '../cargas'
import { DEGRAU_MINIMO, degrauPadrao } from '../degraus'
import { PREPARO } from '../preparo'
import { quilos } from '../textos'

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

/** A mesma informação no canto da foto da série. Texto longo termina em reticências; o toque mostra tudo. */
export function EtiquetaRegulagem({ texto, aoTocar }: { texto?: string; aoTocar: () => void }) {
  return (
    <button
      type="button"
      aria-label={texto ? `Minha regulagem: ${texto}` : 'Anotar regulagem'}
      onClick={aoTocar}
      className="absolute bottom-3 left-3 flex min-h-12 max-w-[calc(100%-162px)] items-center gap-2 rounded-2xl bg-black/75 px-3 py-1 text-left text-[16px] leading-tight font-semibold text-white active:opacity-60"
    >
      {texto ? <SlidersHorizontal aria-hidden size={18} className="shrink-0" /> : <PenLine aria-hidden size={18} className="shrink-0" />}
      <span className="line-clamp-2">{texto ?? 'Anotar regulagem'}</span>
    </button>
  )
}

const DEGRAU_MAXIMO = 50

type Props = { exercicio: string; nome: string; texto?: string; degrau?: number; aoFechar: () => void }

/** Um texto livre por exercício, para deixar o aparelho igual na próxima vez, e de quanto em quanto a carga sobe. */
export function PainelRegulagem({ exercicio, nome, texto = '', degrau, aoFechar }: Props) {
  const id = useId()
  const [valor, setValor] = useState(texto)
  const [passo, setPasso] = useState(degrau ? String(degrau).replace('.', ',') : '')
  const [falta, setFalta] = useState(false)
  const { executar, erro, ocupado } = useAcao()
  const exemplo = PREPARO[exercicio]?.regulagem
  const comCarga = usaCarga(exercicio)
  const salvar = async () => {
    const novo = passo.trim() ? lerNumero(passo) : null
    if (passo.trim() && (!novo || novo < DEGRAU_MINIMO || novo > DEGRAU_MAXIMO)) return setFalta(true)
    setFalta(false)
    if (await executar(() => salvarRegulagem(exercicio, valor, novo))) aoFechar()
  }
  const campo =
    'h-14 w-full rounded-2xl bg-controle px-4 text-[19px] font-semibold outline-none placeholder:font-normal placeholder:text-texto-2 focus:ring-3 focus:ring-acento'
  return (
    <Painel titulo={exemplo ? 'Minha regulagem' : 'Degrau da carga'} aoFechar={aoFechar}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void salvar()
        }}
        className="space-y-4"
      >
        {exemplo && (
          <>
            <label htmlFor={id} className="block text-[17px] leading-snug text-texto-2">
              Como você deixa o aparelho em {nome}
            </label>
            <input
              id={id}
              type="text"
              enterKeyHint="done"
              autoComplete="off"
              maxLength={MAXIMO}
              placeholder={exemplo}
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              className={campo}
            />
          </>
        )}
        {comCarga && (
          <>
            <label htmlFor={`${id}-degrau`} className="block text-[17px] leading-snug text-texto-2">
              {exemplo ? 'De quanto em quanto a carga sobe' : `De quanto em quanto a carga sobe em ${nome}`} (kg). Vazio, vale {quilos(degrauPadrao(exercicio))}.
            </label>
            <input
              id={`${id}-degrau`}
              type="text"
              inputMode="decimal"
              enterKeyHint="done"
              autoComplete="off"
              maxLength={5}
              placeholder={quilos(degrauPadrao(exercicio))}
              value={passo}
              onChange={(e) => setPasso(e.target.value)}
              className={campo}
            />
          </>
        )}
        {(falta || erro) && <Aviso>{falta ? `Digite o degrau em kg, de ${formatar(DEGRAU_MINIMO)} a ${DEGRAU_MAXIMO}, ou deixe vazio.` : erro}</Aviso>}
        <BotaoPrincipal type="submit" disabled={ocupado}>
          {exemplo ? 'Salvar regulagem' : 'Salvar degrau'}
        </BotaoPrincipal>
      </form>
    </Painel>
  )
}
