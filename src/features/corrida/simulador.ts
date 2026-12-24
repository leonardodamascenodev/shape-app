import type { PontoGps } from '../../db/tipos'

/** Percursos inventados, só para os testes: no meio do oceano, longe de qualquer lugar de verdade. */
const ORIGEM = { lat: -30, lon: -25 }
/** Metros por grau, com o raio médio da Terra. */
const GRAU = 111_195.08

type Lugar = [x: number, y: number]
export const INICIO = Date.UTC(2026, 0, 8, 12)

/** Sorteio que se repete: o mesmo número dá sempre o mesmo percurso. */
function sorteio(semente: number): () => number {
  let a = semente * 7919 + 1
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function ponto(segundo: number, [x, y]: Lugar, precisao = 5): PontoGps {
  const t = INICIO + segundo * 1000
  return {
    teste: 1,
    t,
    em: t,
    lat: ORIGEM.lat + y / GRAU,
    lon: ORIGEM.lon + x / (GRAU * Math.cos((ORIGEM.lat * Math.PI) / 180)),
    precisao,
    altitude: null,
    precisaoAltitude: null,
    velocidade: null,
    rumo: null,
  }
}

/** Onde a pessoa está em cada segundo, com a velocidade de cada segundo em m/s. */
export function caminho(linha: Lugar[], velocidades: number[]): { lugares: Lugar[]; metros: number } {
  const lugares: Lugar[] = [linha[0]!]
  let i = 0
  let feito = 0
  let metros = 0
  for (const v of velocidades) {
    metros += v
    let andar = feito + v
    for (;;) {
      const [a, b] = [linha[i]!, linha[i + 1]!]
      const tamanho = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (andar <= tamanho || i + 2 >= linha.length) {
        const f = andar / tamanho
        lugares.push([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])])
        break
      }
      andar -= tamanho
      i++
    }
    feito = andar
  }
  return { lugares, metros }
}

/** O tremor do GPS: o erro não pula a cada segundo, ele muda devagar, em `demora` segundos. */
export function comTremor(lugares: Lugar[], { precisao = 5, demora = 10, semente = 1, cadencia = 1 } = {}): PontoGps[] {
  const azar = sorteio(semente)
  const normal = () => Math.sqrt(-2 * Math.log(1 - azar())) * Math.cos(2 * Math.PI * azar())
  // A precisão informada é o raio que contém 68% das posições.
  const desvio = precisao / 1.515
  const memoria = Math.exp(-1 / demora)
  const novo = desvio * Math.sqrt(1 - memoria * memoria)
  let ex = normal() * desvio
  let ey = normal() * desvio
  const saida: PontoGps[] = []
  let proximo = 0
  lugares.forEach(([x, y], s) => {
    ex = memoria * ex + novo * normal()
    ey = memoria * ey + novo * normal()
    if (s < proximo) return
    proximo += cadencia
    saida.push(ponto(s, [x + ex, y + ey], precisao))
  })
  return saida
}

const vezes = <T,>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i))
const seguidos = (n: number, v: number) => vezes(n, () => v)
const reta: Lugar[] = [[0, 0], [100_000, 0]]
const passos = (n: number, direcoes: Lugar[]) => {
  const linha: Lugar[] = [[0, 0]]
  for (let i = 0; i < n; i++) {
    const [x, y] = linha.at(-1)!
    const [dx, dy] = direcoes[i % direcoes.length]!
    linha.push([x + 100 * dx, y + 100 * dy])
  }
  return linha
}
const RAIO = 36.5
const LADO = 84.39
/** Pista de atletismo de 400 m. */
const pista = vezes(12, () => [
  [0, 0] as Lugar,
  [LADO, 0] as Lugar,
  ...vezes(39, (i): Lugar => [LADO + RAIO * Math.sin(((i + 1) * Math.PI) / 40), RAIO - RAIO * Math.cos(((i + 1) * Math.PI) / 40)]),
  [LADO, 2 * RAIO] as Lugar,
  [0, 2 * RAIO] as Lugar,
  ...vezes(39, (i): Lugar => [-RAIO * Math.sin(((i + 1) * Math.PI) / 40), RAIO + RAIO * Math.cos(((i + 1) * Math.PI) / 40)]),
]).flat()
const esquinas = passos(60, [[1, 0], [0, 1], [1, 0], [0, -1]])
const quarteirao = passos(60, [[1, 0], [0, 1], [-1, 0], [0, -1]])
const idaEVolta = vezes(60, (i): Lugar => [i % 2 ? 45 : 0, 0])
const TRES_KMH = 3 / 3.6

export const PERCURSOS = {
  reta: caminho(reta, seguidos(1200, 3)),
  'voltas na pista': caminho(pista, seguidos(1200, 3)),
  'ida e volta curta, repetida': caminho(idaEVolta, seguidos(600, 3)),
  esquinas: caminho(esquinas, seguidos(1200, 3)),
  'volta no quarteirão': caminho(quarteirao, seguidos(1200, 3)),
  'caminhada lenta': caminho(reta, seguidos(1200, TRES_KMH)),
  'caminhada lenta com esquinas': caminho(esquinas, seguidos(1200, TRES_KMH)),
  semáforo: caminho(reta, vezes(10, () => [...seguidos(80, 3), ...seguidos(40, 0)]).flat()),
  'largada rápida': caminho(reta, [...seguidos(60, 0), ...seguidos(20, 5.5), ...seguidos(300, 3.5)]),
}
export const PARADO = caminho(reta, seguidos(600, 0))
export const UMA_IDA_E_VOLTA = caminho(idaEVolta, [...seguidos(60, 0), ...seguidos(30, 3), ...seguidos(60, 0)])
