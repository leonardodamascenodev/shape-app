import { ChevronsRight } from 'lucide-react'
import { useRef, useState, type PointerEvent } from 'react'

const PUXADOR = 72
const FOLGA = 4
const CURSO_MINIMO = 0.85
const DESVIO_MAXIMO = 80

type Props = {
  rotulo: string
  aoConcluir: () => void
  desativado?: boolean
  /** Para o que apaga ou encerra. */
  perigo?: boolean
}

/**
 * Botão que só age arrastado até o fim: no bolso, um toque sem querer não faz nada.
 * O puxador é uma anilha que corre na barra.
 */
export function Arrastar({ rotulo, aoConcluir, desativado = false, perigo = false }: Props) {
  const trilho = useRef<HTMLDivElement>(null)
  const gesto = useRef<{ id: number; x: number; y: number } | null>(null)
  const [dx, setDx] = useState(0)
  const [segurando, setSegurando] = useState(false)

  const curso = () => Math.max(1, (trilho.current?.offsetWidth ?? 0) - PUXADOR - 2 * FOLGA)
  const andou = (e: PointerEvent) => Math.min(curso(), Math.max(0, e.clientX - gesto.current!.x))

  function soltar() {
    gesto.current = null
    setSegurando(false)
    setDx(0)
  }
  function comecar(e: PointerEvent<HTMLDivElement>) {
    // Um toque "primário" só começa sem outro dedo na tela: o arraste anterior terminou sem o navegador avisar.
    if (desativado || (gesto.current && !e.isPrimary) || e.button !== 0) return
    setDx(0)
    gesto.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setSegurando(true)
  }
  function mover(e: PointerEvent) {
    if (gesto.current?.id !== e.pointerId) return
    if (Math.abs(e.clientY - gesto.current.y) > DESVIO_MAXIMO) return soltar()
    setDx(andou(e))
  }
  function terminar(e: PointerEvent) {
    if (gesto.current?.id !== e.pointerId) return
    const chegou = andou(e) >= curso() * CURSO_MINIMO
    soltar()
    if (chegou) aoConcluir()
  }

  const cor = perigo ? 'bg-perigo' : 'bg-acento'
  return (
    // A margem afasta o puxador da borda, onde o iPhone usa o gesto de voltar.
    <div className="relative px-3">
      <button
        type="button"
        disabled={desativado}
        onClick={aoConcluir}
        className="peer pointer-events-none absolute size-px overflow-hidden opacity-0"
      >
        {rotulo}
      </button>
      <div
        ref={trilho}
        aria-hidden
        data-testid="trilho"
        className={`relative h-20 overflow-hidden rounded-full bg-controle outline-offset-2 select-none peer-focus-visible:outline-3 peer-focus-visible:outline-acento-texto ${
          desativado ? 'opacity-50' : ''
        }`}
      >
        <span className="absolute inset-y-0 right-5 left-[84px] grid place-items-center text-center text-[20px] leading-tight font-bold">
          {rotulo}
        </span>
        <div
          className={`absolute inset-y-0 left-0 rounded-full ${cor} ${segurando ? '' : 'transition-[width] duration-200'}`}
          style={{ width: dx + PUXADOR + 2 * FOLGA }}
        />
        <div
          data-testid="puxador"
          onPointerDown={comecar}
          onPointerMove={mover}
          onPointerUp={terminar}
          onPointerCancel={soltar}
          className={`absolute top-1 left-1 grid size-[72px] touch-none place-items-center rounded-full bg-white text-black ${
            segurando ? '' : 'transition-transform duration-200'
          }`}
          style={{ transform: `translateX(${dx}px)` }}
        >
          <ChevronsRight size={34} strokeWidth={2.75} />
        </div>
      </div>
    </div>
  )
}
