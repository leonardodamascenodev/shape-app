import type { PontoGps } from '../../db/tipos'
import { emMetros, type Percurso } from './percurso'

const LARGURA = 358
const MARGEM = 14
/** Menos que isso, o desenho seria só o tremor do GPS ampliado. */
const MENOR_LADO_M = 60
const MAXIMO_DE_PONTOS = 600

/** O desenho do percurso, sem mapa. Onde não houve GPS, a ligação é tracejada e cinza. */
export function Tracado({ percurso, altura = 200 }: { percurso: Percurso; altura?: number }) {
  const origem = percurso.trechos[0]?.pontos[0]
  if (!origem) {
    return (
      <div style={{ height: altura }} className="grid place-items-center rounded-[20px] bg-superficie text-[16px] text-texto-2">
        O traçado aparece com o primeiro sinal bom
      </div>
    )
  }
  const pular = Math.max(1, Math.ceil(percurso.usados / MAXIMO_DE_PONTOS))
  const linhas = percurso.trechos.map(({ pontos }) =>
    emMetros(pontos.filter((_: PontoGps, i) => i % pular === 0 || i === pontos.length - 1), origem),
  )
  const todos = linhas.flat()
  const [xs, ys] = [todos.map((p) => p.x), todos.map((p) => p.y)]
  const [esquerda, direita, baixo, cima] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const escala = Math.min(
    (LARGURA - 2 * MARGEM) / Math.max(MENOR_LADO_M, direita - esquerda),
    (altura - 2 * MARGEM) / Math.max(MENOR_LADO_M, cima - baixo),
  )
  const naTela = ({ x, y }: { x: number; y: number }) =>
    [LARGURA / 2 + (x - (esquerda + direita) / 2) * escala, altura / 2 - (y - (baixo + cima) / 2) * escala] as const
  const caminho = (l: typeof todos) => l.map((p) => naTela(p).map((n) => n.toFixed(1)).join(',')).join(' ')
  const [comeco, fim] = [naTela(todos[0]!), naTela(todos.at(-1)!)]
  return (
    <figure className="rounded-[20px] bg-superficie">
      <svg role="img" aria-label="Traçado do percurso" viewBox={`0 0 ${LARGURA} ${altura}`} className="block w-full">
        {linhas.slice(1).map((l, i) => (
          <polyline
            key={`falha-${i}`}
            data-testid="falha"
            points={caminho([linhas[i]!.at(-1)!, l[0]!])}
            fill="none"
            strokeWidth="2.5"
            strokeDasharray="3 7"
            strokeLinecap="round"
            className="stroke-texto-2"
          />
        ))}
        {linhas.map((l, i) => (
          <polyline key={i} points={caminho(l)} fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="stroke-acento" />
        ))}
        <circle cx={comeco[0]} cy={comeco[1]} r="5" strokeWidth="3" className="fill-superficie stroke-texto" />
        <circle cx={fim[0]} cy={fim[1]} r="6" className="fill-texto" />
      </svg>
      {linhas.length > 1 && <figcaption className="px-5 pb-3 text-[15px] text-texto-2">Tracejado: sem GPS, não conta na distância</figcaption>}
    </figure>
  )
}
