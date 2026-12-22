import * as m from 'motion/react-m'

/** O progresso do onboarding: cada resposta põe uma anilha na barra. */
export function BarraDeAnilhas({ feitas, total }: { feitas: number; total: number }) {
  return (
    <svg
      role="progressbar"
      aria-label="Progresso"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={feitas}
      viewBox="0 0 240 44"
      preserveAspectRatio="xMinYMid"
      className="h-11 min-w-0 flex-1"
    >
      <rect x="0" y="19" width="240" height="6" rx="3" className="fill-peca-2" />
      <rect x="4" y="12" width="6" height="20" rx="2" className="fill-peca-2" />
      {Array.from({ length: feitas }, (_, i) => {
        // As maiores entram primeiro, como numa barra de verdade.
        const altura = 42 - i * (24 / total)
        return (
          <m.rect
            key={i}
            initial={{ x: 60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            x={14 + i * (212 / total)}
            y={22 - altura / 2}
            width={212 / total - 3}
            height={altura}
            rx="4"
            className="fill-acento"
          />
        )
      })}
    </svg>
  )
}
