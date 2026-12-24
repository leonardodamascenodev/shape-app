import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Arrastar } from '../../components/Arrastar'

const MOSTRAR_MS = 3000
// Escura nos dois temas: a tela preta gasta menos e não ilumina o bolso.
const ESCURO = { '--controle': '#2c2c2e', '--texto': '#fff', color: '#fff' } as CSSProperties

/** Tela preta para o celular ir no bolso. Um toque só mostra o arraste; só o arraste destrava. */
export function ModoBolso({ aviso, aoDestravar }: { /** O que deu errado enquanto a tela estava preta. */ aviso: string | null; aoDestravar: () => void }) {
  const [mostrar, setMostrar] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const acordar = () => {
    setMostrar(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMostrar(false), MOSTRAR_MS)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <main
      data-testid="modo-bolso"
      style={ESCURO}
      onPointerDown={acordar}
      onPointerMove={() => mostrar && acordar()}
      className="fixed inset-0 z-50 flex touch-none flex-col justify-center overflow-hidden bg-black px-4 select-none"
    >
      <h1 className="sr-only">Modo bolso</h1>
      {mostrar && (
        <>
          {aviso ? (
            <p role="alert" className="mb-6 text-center text-[19px] leading-snug font-semibold text-[#ff8a80]">
              {aviso}
            </p>
          ) : (
            <p className="mb-6 text-center text-[17px] text-[#a1a1a8]">Gravando no modo bolso</p>
          )}
          <Arrastar rotulo="Destravar" aoConcluir={aoDestravar} />
        </>
      )}
    </main>
  )
}
