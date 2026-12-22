import type { Pegada } from '../preparo'

const traco = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** A mão fechada na barra, como a pessoa vê a própria mão: dorso, palma ou lado. */
export function Mao({ tipo, className = '' }: { tipo: Pegada['tipo']; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      {tipo === 'neutra' ? (
        <g {...traco}>
          <path d="M24 3 V10 M24 41 V45" strokeWidth="5" />
          {/* Polegar em cima, dedos empilhados. */}
          <path d="M12 21 C12 14 16 10 23 10 H31 C35 10 35 16 31 16 H25" />
          <path d="M12 21 V34 C12 38 15 41 19 41 H31" />
          <path d="M25 16 H33 C37 16 37 23 33 23 H25 M33 23 C37 23 37 30 33 30 H25 M33 30 C37 30 37 37 33 37 H25 M31 41 C34 41 35 39 34 37" />
        </g>
      ) : (
        <g {...traco}>
          <path d="M2 21 H8 M40 21 H46" strokeWidth="5" />
          {tipo === 'pronada' ? (
            <>
              {/* Dorso: os nós dos dedos em cima e o pulso embaixo. */}
              <path d="M9 17 C9 11 16 11 16 17 C16 10 24 10 24 17 C24 10 32 10 32 17 C32 11 39 11 39 17 V29 C39 34 35 36 33 38 V45 M9 17 V29 C9 34 13 36 15 38 V45" />
              <path d="M16 17 V22 M24 17 V22 M32 17 V22" />
            </>
          ) : (
            <>
              {/* Palma: as pontas dos dedos dobradas e o polegar por cima. */}
              <path d="M9 14 V29 C9 34 13 36 15 38 V45 M39 14 V29 C39 34 35 36 33 38 V45" />
              <path d="M9 14 C9 9 16 9 16 14 V24 C16 28 9 28 9 24 M16 14 C16 8 24 8 24 14 V25 C24 29 16 29 16 25 M24 14 C24 8 32 8 32 14 V25 C32 29 24 29 24 25 M32 14 C32 9 39 9 39 14 V24 C39 28 32 28 32 24" />
              <path d="M39 31 C33 30 27 33 22 34" />
            </>
          )}
        </g>
      )}
    </svg>
  )
}
