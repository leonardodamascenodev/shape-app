import type { Musculo } from '../guia'

/** Metade direita de cada figura, com o meio do corpo em x = 0. A outra metade é espelhada. */
const CONTORNO =
  'M0 30 L6 31 L7 40 C12 44 24 44 32 50 C39 55 41 64 42 75 C44 86 48 96 49 108 C51 120 54 130 56 140 C60 147 59 156 55 161 C51 163 48 156 48 149 C45 138 41 127 38 113 C35 101 32 93 30 83 C29 93 25 104 24 114 C25 123 30 130 31 143 C34 160 33 177 29 197 C29 212 30 223 26 241 C24 252 22 260 22 267 C27 273 31 277 29 281 L12 281 C10 272 12 263 11 254 C7 237 7 223 8 207 C8 197 6 188 4 172 C3 160 1 153 0 150 Z'

const DELTOIDE = 'M23 46 C33 46 41 55 41 71 C35 72 27 64 23 55 Z'
const ANTEBRACO = 'M38 105 C43 102 48 107 49 119 C51 129 53 135 53 140 L49 141 C45 130 39 120 38 105 Z'

type Forma = [Musculo, string]

const FRENTE: Forma[] = [
  ['Ombros', DELTOIDE],
  ['Peito', 'M1 51 C8 47 16 47 21 53 C25 60 28 66 27 74 C20 82 7 81 1 76 Z'],
  ['Bíceps', 'M31 75 C37 72 41 77 42 87 C43 95 43 100 40 102 C35 99 32 88 31 75 Z'],
  ['Antebraço', ANTEBRACO],
  ['Abdômen', 'M1 81 C8 85 13 85 17 83 C18 97 17 115 14 131 C10 139 4 144 1 146 Z'],
  ['Quadríceps', 'M7 151 C14 142 26 140 29 147 C32 163 30 181 26 195 C21 201 12 201 10 194 C7 180 5 164 7 151 Z'],
]

const COSTAS: Forma[] = [
  ['Ombro posterior', DELTOIDE],
  ['Costas', 'M1 40 C8 45 15 48 21 54 C22 63 28 70 28 82 C27 94 21 105 12 113 L1 117 Z'],
  ['Tríceps', 'M31 74 C38 72 42 77 43 88 C43 96 43 101 40 103 C35 100 32 88 31 74 Z'],
  ['Antebraço', ANTEBRACO],
  ['Lombar', 'M1 120 L12 116 C17 122 19 128 18 134 L1 138 Z'],
  ['Glúteos', 'M1 141 C10 135 25 134 30 145 C32 157 26 169 14 169 C6 169 2 163 1 157 Z'],
  ['Posterior de coxa', 'M6 173 C15 175 26 171 30 165 C31 179 29 190 26 200 C21 204 13 204 10 200 C8 190 6 182 6 173 Z'],
  ['Panturrilhas', 'M10 209 C16 204 25 204 27 210 C29 222 26 235 22 245 C18 247 14 245 12 238 C9 228 8 218 10 209 Z'],
]

/** Só os gomos do abdômen e o meio das costas: linhas que ajudam a reconhecer o lado. */
const LINHAS = { frente: 'M0 82 V144 M-15 97 H15 M-15 112 H15 M-13 127 H13', costas: 'M0 42 V136' }

type Props = { primario: Musculo; secundarios: Musculo[]; className?: string }

/** Frente e costas, com o músculo principal forte e os que ajudam mais claros. */
export function Corpo({ primario, secundarios, className = '' }: Props) {
  // O deltoide inteiro trabalha nos exercícios de ombro: pinta dos dois lados.
  const papel = (m: Musculo) => {
    if (m === primario || (m === 'Ombro posterior' && primario === 'Ombros')) return { fill: 'var(--acento)' }
    if (secundarios.includes(m)) return { fill: 'var(--acento)', fillOpacity: 0.4 }
    return { fill: 'var(--texto-2)', fillOpacity: 0.28 }
  }
  const figura = (x: number, rotulo: string, formas: Forma[], linhas: string) => (
    <g transform={`translate(${x} 6)`}>
      <ellipse cy="17" rx="11.5" ry="15" fill="var(--controle)" />
      {[1, -1].map((lado) => (
        <g key={lado} transform={`scale(${lado} 1)`}>
          <path d={CONTORNO} fill="var(--controle)" />
          {formas.map(([m, d]) => (
            <path key={m} d={d} {...papel(m)} stroke="var(--superficie)" strokeWidth="1.2" />
          ))}
        </g>
      ))}
      <path d={linhas} stroke="var(--superficie)" strokeWidth="1.4" fill="none" />
      <text y="303" textAnchor="middle" fontSize="15" fontWeight="500" fill="var(--texto-2)">
        {rotulo}
      </text>
    </g>
  )
  return (
    <svg role="img" aria-label={`Corpo de frente e de costas. Principal: ${primario}.`} viewBox="0 0 360 316" className={`block w-full bg-superficie ${className}`}>
      {figura(100, 'Frente', FRENTE, LINHAS.frente)}
      {figura(260, 'Costas', COSTAS, LINHAS.costas)}
    </svg>
  )
}
