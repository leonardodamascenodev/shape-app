import { useScroll, useTransform } from 'motion/react'
import * as m from 'motion/react-m'

/** Título grande do iOS: ao rolar, dá lugar a um cabeçalho compacto com blur. */
export function TituloGrande({ children, comAcao }: { children: string; /** Há um atalho no canto. */ comAcao?: boolean }) {
  const { scrollY } = useScroll()
  const grande = useTransform(scrollY, [0, 44], [1, 0])
  const escala = useTransform(scrollY, [0, 44], [1, 0.85])
  const compacto = useTransform(scrollY, [28, 52], [0, 1])

  return (
    <>
      <m.div
        aria-hidden
        style={{ opacity: compacto }}
        className="material pointer-events-none fixed inset-x-0 top-0 z-10 border-b border-linha pt-[env(safe-area-inset-top)]"
      >
        <p className="truncate px-16 text-center text-[17px] leading-11 font-semibold">{children}</p>
      </m.div>
      <m.h1
        style={{ opacity: grande, scale: escala }}
        className={`origin-bottom-left pt-11 text-[40px] leading-tight font-bold tracking-tight wrap-break-word ${comAcao ? 'pr-12' : ''}`}
      >
        {children}
      </m.h1>
    </>
  )
}
