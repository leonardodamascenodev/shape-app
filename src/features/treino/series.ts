import type { ItemFicha } from './plano'

/** "Quantas ainda sairiam com boa técnica?", mais a espera pela resposta. */
export const RESPOSTAS = ['esperando', 'nao-cheguei', '0-1', '2-3', '4-5', '6+', 'nao-sei'] as const
export type Resposta = (typeof RESPOSTAS)[number]

export type Serie = {
  /** null quando o exercício não usa carga. */
  kg: number | null
  /** Repetições, ou segundos na prancha. */
  n: number
  /** Instante em que a série terminou. Identifica a série. */
  em: string
  /** Não conta como série: aquecimento de verdade ou teste que não acertou a carga. */
  aquecimento?: true
  /** Resposta a "Deu pra fazer assim?". Ausente quando a pessoa não respondeu. */
  tecnica?: 'deu' | 'nao'
  /** Qual dos 2 pontos do guia faltou. */
  faltou?: 0 | 1
  /** Presente quando a série foi um teste de carga. */
  teste?: Resposta
}

export type ItemSessao = ItemFicha & {
  feitas: Serie[]
  /** Séries além das previstas; negativo quando parte delas foi para um substituto. */
  extras?: number
  pulado?: true
  /** O exercício da ficha que ocupa este lugar, quando houve troca durante o treino. */
  noLugarDe?: string
  /** "Refazer teste de carga": a carga em que ele começa e desde quando vale. */
  refazer?: { kg: number; desde: string }
  /** Dias parado antes deste treino: ele recomeça mais leve. "recusado": segue como se não houvesse pausa. */
  retorno?: { dias: number; recusado?: true }
  /** A carga nova pesou: as séries a partir de `desde` voltam à anterior. */
  voltar?: { kg: number; n: number; desde: string }
  /** "Tentar mesmo assim": sobe hoje, embora a estimativa não recomende. */
  tentar?: true
  /** Preferiu continuar com a carga de agora: a oferta não volta neste treino. */
  semTentar?: true
}

/** "6–8", "12" ou "40–60 s". */
export function faixa(reps: string): { min: number; max: number; segundos: boolean } {
  const [min = 1, max = min] = (reps.match(/\d+/g) ?? []).map(Number)
  return { min, max, segundos: reps.endsWith('s') }
}

export const validas = (item: ItemSessao): Serie[] => item.feitas.filter((s) => !s.aquecimento)

/** As séries que dizem qual é a carga: se o teste foi refeito, ou a carga voltou à anterior, só as de depois disso. */
export function deTrabalho(item: ItemSessao): Serie[] {
  const todas = validas(item)
  const desde = [item.refazer?.desde ?? '', item.voltar?.desde ?? ''].sort().at(-1)!
  const novas = desde ? todas.filter((s) => s.em >= desde) : []
  return novas.length ? novas : todas
}

/** A carga mais usada nas séries; no empate, a maior. */
export function cargaDeTrabalho(item: ItemSessao): number {
  const vezes = new Map<number, number>()
  for (const { kg } of deTrabalho(item)) vezes.set(kg ?? 0, (vezes.get(kg ?? 0) ?? 0) + 1)
  return [...vezes].sort(([a, x], [b, y]) => y - x || b - a)[0]?.[0] ?? 0
}
