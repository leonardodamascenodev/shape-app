import * as m from 'motion/react-m'
import type { ReactNode } from 'react'

type Props = { ordem?: number; de: { x?: number; y?: number; rotate?: number }; children: ReactNode }

/** Parte de um desenho que se encaixa no lugar quando a aba abre. */
export function Peca({ ordem = 0, de, children }: Props) {
  return (
    <m.g
      initial={{ ...de, opacity: 0 }}
      animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24, delay: ordem * 0.06 }}
    >
      {children}
    </m.g>
  )
}
