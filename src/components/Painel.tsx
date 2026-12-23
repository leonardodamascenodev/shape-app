import { X } from 'lucide-react'
import * as m from 'motion/react-m'
import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'

/** Um painel abre sob o mesmo dedo: o segundo toque de um toque duplo não pode escolher nada nele. */
export const TOQUE_DUPLO = { ms: 400 }

/** Dois toques do mesmo dedo caem quase no mesmo ponto. */
const MESMO_PONTO = 40

/** O painel fechou no primeiro toque de um toque duplo: o segundo não pode acionar o que estava atrás. */
function ignorarRepetido({ x, y }: { x: number; y: number }) {
  const segurar = (e: globalThis.MouseEvent) => {
    // Outro painel aberto em seguida cuida dos próprios toques.
    if ((e.target as Element).closest('[role=dialog]')) return
    if (Math.hypot(e.clientX - x, e.clientY - y) > MESMO_PONTO) return
    e.preventDefault()
    e.stopPropagation()
  }
  window.addEventListener('click', segurar, true)
  setTimeout(() => window.removeEventListener('click', segurar, true), TOQUE_DUPLO.ms)
}

/** Quanto o teclado do iPhone cobre da tela: ele não empurra o que está fixo embaixo. */
function useTeclado(): number {
  const [altura, setAltura] = useState(0)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const medir = () => setAltura(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)))
    vv.addEventListener('resize', medir)
    vv.addEventListener('scroll', medir)
    return () => {
      vv.removeEventListener('resize', medir)
      vv.removeEventListener('scroll', medir)
    }
  }, [])
  return altura
}

type Props = {
  titulo: string
  aoFechar: () => void
  /** O conteúdo ignora toques logo depois de abrir: há nele um botão que muda dados. */
  protegido?: boolean
  children: ReactNode
}

/** Folha que sobe do rodapé. */
export function Painel({ titulo, aoFechar, protegido, children }: Props) {
  const id = useId()
  const folha = useRef<HTMLDivElement>(null)
  const teclado = useTeclado()
  const toque = useRef({ x: 0, y: 0, em: -Infinity })
  const [aberto] = useState(() => performance.now())
  const segurar = (e: MouseEvent) => {
    if (protegido && performance.now() - aberto < TOQUE_DUPLO.ms) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null
    folha.current?.focus({ preventScroll: true })
    return () => {
      antes?.focus?.({ preventScroll: true })
      const { x, y, em } = toque.current
      if (performance.now() - em < TOQUE_DUPLO.ms) ignorarRepetido({ x, y })
    }
  }, [])

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/60"
      style={{ paddingBottom: teclado }}
      onClickCapture={(e) => {
        // Pelo teclado não há toque duplo.
        if (e.clientX || e.clientY) toque.current = { x: e.clientX, y: e.clientY, em: performance.now() }
      }}
      onKeyDown={(e) => e.key === 'Escape' && aoFechar()}
    >
      <m.div
        ref={folha}
        role="dialog"
        aria-modal
        aria-labelledby={id}
        tabIndex={-1}
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="flex max-h-[calc(100%-env(safe-area-inset-top)-12px)] w-full max-w-xl flex-col rounded-t-[28px] bg-fundo-painel outline-none"
      >
        <div className="flex items-center justify-between gap-3 pt-3 pr-3 pl-5">
          <h2 id={id} className="text-[24px] leading-tight font-bold tracking-tight">
            {titulo}
          </h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={aoFechar}
            className="grid size-12 shrink-0 place-items-center rounded-full bg-controle text-texto-2"
          >
            <X aria-hidden size={24} strokeWidth={2.5} />
          </button>
        </div>
        <div onClickCapture={segurar} className="overflow-y-auto overscroll-contain px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+20px)]">{children}</div>
      </m.div>
    </div>
  )
}
