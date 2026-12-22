import type { CSSProperties } from 'react'
import { GUIA, type Fase, type Guia, type Ponto } from '../guia'
import { foto } from './Boneco'

/** Largura e altura das fotos que não são 640 × 427. */
const TAMANHO: Record<string, [number, number]> = { 'agachamento-bulgaro': [427, 640], 'agachamento-hack': [640, 640] }

export const tamanho = (id: string): [number, number] => TAMANHO[id] ?? [640, 427]

/** 1 s para levantar o peso, 2 s para voltar. */
export const segundosDa = (fase: Fase): number => (fase.forca ? 1 : 2)

/** Duração do ciclo, com a espera antes de repetir. Ver `encher` no CSS. */
export const ritmo = (fase?: Fase) => ({ '--ritmo': `${(fase ? segundosDa(fase) : 1) * 1.8}s` }) as CSSProperties

type Seta = Guia['setas'][number]

const inverter = ([de, ate, curva]: Seta): Seta => (curva ? [ate, de, curva] : [ate, de])

/** O traço para antes da ponta, para não aparecer por baixo dela. */
function trajeto([de, ate, curva]: Seta, ponta: number) {
  const [cx, cy] = curva ?? [(de[0] + ate[0]) / 2, (de[1] + ate[1]) / 2]
  const angulo = Math.atan2(ate[1] - cy, ate[0] - cx)
  const fim: Ponto = [ate[0] - Math.cos(angulo) * ponta, ate[1] - Math.sin(angulo) * ponta]
  const lado = (sinal: number) => [
    fim[0] + sinal * Math.sin(angulo) * ponta * 0.85,
    fim[1] - sinal * Math.cos(angulo) * ponta * 0.85,
  ]
  return { linha: `M${de} Q${cx} ${cy} ${fim}`, ponta: `M${lado(1)} L${ate} L${lado(-1)} Z` }
}

type Props = { exercicio: string; /** 0 é a posição inicial; 1, a ida; 2, a volta. */ passo: 0 | 1 | 2; /** Pontos numerados na posição inicial, na ordem da lista ao lado. Sem lugar na foto, o número é pulado. */ marcas: (Ponto | undefined)[]; className?: string }

/**
 * As fotos com o movimento desenhado por cima. No início, os pontos numerados;
 * nos outros passos, a seta se enche no mesmo tempo da barra de ritmo.
 */
export function Demonstracao({ exercicio, passo, marcas, className = '' }: Props) {
  const guia = GUIA[exercicio]
  if (!guia) return null
  const [largura, altura] = tamanho(exercicio)
  const [x, y, w, h] = guia.recorte
  // Traços e pontos têm o mesmo tamanho na tela, seja qual for o recorte.
  const u = Math.max(w / 360, h / 300)
  const inicial = guia.comeca ?? 0
  const outra = inicial ? 0 : 1
  const fase = passo === 1 ? guia.ida : passo === 2 ? guia.volta : undefined
  const parada = !guia.setas.length
  const [de, para] = passo === 2 ? [outra, inicial] : [inicial, parada ? inicial : outra]
  const setas = passo === 0 ? [] : passo === 1 ? guia.setas : guia.setas.map(inverter)
  const imagem = (i: number) => ({ href: foto(exercicio, i), width: largura, height: altura })

  return (
    <svg
      // Fora do recorte continua aparecendo foto, até encher a largura. Recomeça a cada passo, em sincronia com a barra.
      key={passo}
      aria-hidden
      viewBox={`${x} ${y} ${w} ${h}`}
      className={`demonstracao block w-full bg-[#141416] ${className}`}
      style={ritmo(fase)}
    >
      <image {...imagem(de)} />
      {passo > 0 && para !== de && <image {...imagem(para)} className="chega" />}
      {passo === 0 &&
        marcas.map((em, i) => em && (
          <g key={i}>
            <circle cx={em[0]} cy={em[1]} r={17 * u} fill="var(--acento)" stroke="#fff" strokeWidth={3 * u} />
            <text x={em[0]} y={em[1]} dy="0.36em" textAnchor="middle" fill="#fff" fontSize={20 * u} fontWeight="700">
              {i + 1}
            </text>
          </g>
        ))}
      {setas.map((seta, i) => {
        const { linha, ponta } = trajeto(seta, 24 * u)
        return (
          <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={linha} stroke="#000" strokeOpacity="0.55" strokeWidth={19 * u} />
            <path d={ponta} stroke="#000" strokeOpacity="0.55" strokeWidth={9 * u} />
            <path d={linha} stroke="#fff" strokeWidth={14 * u} />
            <path d={ponta} fill="#fff" stroke="#fff" strokeWidth={4 * u} />
            <path d={linha} pathLength={1} stroke="var(--acento)" strokeWidth={8 * u} strokeDasharray="1 1" className="enche" />
            <path d={ponta} fill="var(--acento)" className="acende" />
          </g>
        )
      })}
    </svg>
  )
}
