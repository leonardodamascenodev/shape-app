import type { TreinoFeito } from '../../db/tipos'
import { info } from './exercicios'
import type { ItemFicha } from './plano'

export type Serie = {
  /** null quando o exercício não usa carga. */
  kg: number | null
  /** Repetições, ou segundos na prancha. */
  n: number
  /** Instante em que a série terminou. Identifica a série. */
  em: string
  aquecimento?: true
  /** Resposta a "Deu pra fazer assim?". Ausente quando a pessoa não respondeu. */
  tecnica?: 'deu' | 'nao'
  /** Qual dos 2 pontos do guia faltou. */
  faltou?: 0 | 1
}

export type ItemSessao = ItemFicha & {
  feitas: Serie[]
  /** Séries além das previstas; negativo quando parte delas foi para um substituto. */
  extras?: number
  pulado?: true
}

export type Sugestao = { kg: number | null; motivo: 'primeira' | 'subir' | 'tecnica' | 'descer' | 'manter' }
export type Recorde = 'carga' | 'reps' | 'tempo' | '1rm'

/** "6–8", "12" ou "40–60 s". */
export function faixa(reps: string): { min: number; max: number; segundos: boolean } {
  const [min = 1, max = min] = (reps.match(/\d+/g) ?? []).map(Number)
  return { min, max, segundos: reps.endsWith('s') }
}

const PASSO = { barra: 2.5, halter: 1, maquina: 2.5, smith: 2.5, corpo: 2.5, nenhuma: 0 }
const AUMENTO = { barra: 2.5, halter: 2, maquina: 5, smith: 5, corpo: 2.5, nenhuma: 0 }

export const passo = (id: string): number => PASSO[info(id).carga]
/** Aceita zero: só o peso do corpo na barra fixa, só a barra no Smith. */
export const aceitaZero = (id: string): boolean => ['corpo', 'smith'].includes(info(id).carga)
export const usaCarga = (id: string): boolean => info(id).carga !== 'nenhuma'
export const validas = (item: ItemSessao): Serie[] => item.feitas.filter((s) => !s.aquecimento)

/** O que a pessoa já fez nesse exercício, da vez mais nova para a mais antiga. */
export function vezesAnteriores(feitos: TreinoFeito[], id: string): ItemSessao[] {
  return [...feitos]
    .sort((a, b) => (a.data < b.data ? 1 : -1))
    .flatMap((f) => f.sessao?.itens.filter((i) => i.exercicio === id && validas(i).length > 0) ?? [])
}

/** A carga mais usada nas séries; no empate, a maior. */
function cargaDeTrabalho(item: ItemSessao): number {
  const vezes = new Map<number, number>()
  for (const { kg } of validas(item)) vezes.set(kg ?? 0, (vezes.get(kg ?? 0) ?? 0) + 1)
  return [...vezes].sort(([a, x], [b, y]) => y - x || b - a)[0]?.[0] ?? 0
}

/**
 * As vezes que servem de base para esta ficha. O mesmo exercício pode ter faixas diferentes em
 * dois dias, e cada dia segue a própria progressão: 8 repetições são topo em 6–8 e mínimo em 8–10.
 */
export function daMesmaFaixa(item: ItemFicha, anteriores: ItemSessao[]): ItemSessao[] {
  const iguais = anteriores.filter((a) => a.reps === item.reps)
  return iguais.length ? iguais : anteriores
}

/** Dupla progressão: primeiro sobe as repetições dentro da faixa, depois a carga. Técnica antes da carga. */
export function sugerir(item: ItemFicha, historico: ItemSessao[]): Sugestao {
  const anteriores = daMesmaFaixa(item, historico)
  const ultima = anteriores[0]
  if (!ultima) return { kg: null, motivo: 'primeira' }
  if (!usaCarga(item.exercicio)) return { kg: null, motivo: 'manter' }

  const { min, max } = faixa(item.reps)
  const kg = cargaDeTrabalho(ultima)
  if (ultima.reps !== item.reps) return { kg, motivo: 'manter' }
  const previstas = validas(ultima).slice(0, ultima.series)
  if (previstas.length === ultima.series && previstas.every((s) => s.kg === kg && s.n >= max)) {
    if (previstas.some((s) => s.tecnica === 'nao')) return { kg, motivo: 'tecnica' }
    return { kg: kg + AUMENTO[info(item.exercicio).carga], motivo: 'subir' }
  }

  const tres = anteriores.slice(0, 3)
  const emQueda =
    tres.length === 3 && tres.every((i) => cargaDeTrabalho(i) === kg && validas(i).some((s) => s.kg === kg && s.n < min))
  const p = passo(item.exercicio)
  const menor = Math.min(Math.round((kg * 0.9) / p) * p, kg - p)
  if (emQueda && (aceitaZero(item.exercicio) ? menor >= 0 : menor > 0)) return { kg: menor, motivo: 'descer' }
  return { kg, motivo: 'manter' }
}

/** Carga e repetições mais prováveis da próxima série, para a pessoa só confirmar. */
export function preencher(item: ItemSessao, historico: ItemSessao[]): { kg: number | null; n: number } {
  const anteriores = daMesmaFaixa(item, historico)
  const sugestao = sugerir(item, anteriores)
  const feitas = validas(item)
  const naUltimaVez = anteriores[0] && validas(anteriores[0])[feitas.length]
  const anterior = feitas.at(-1)
  if (anterior) {
    return { kg: anterior.kg, n: naUltimaVez?.kg === anterior.kg ? naUltimaVez.n : anterior.n }
  }
  const mesmaCarga = ['manter', 'tecnica'].includes(sugestao.motivo) && (naUltimaVez?.kg ?? null) === sugestao.kg
  return { kg: sugestao.kg, n: mesmaCarga && naUltimaVez ? naUltimaVez.n : faixa(item.reps).min }
}

/** Metade da carga, arredondada para baixo no passo do aparelho. Onde zero vale, uma carga pequena aquece sem peso. */
export function serieDeAquecimento(item: ItemSessao, anteriores: ItemSessao[]): { kg: number | null; n: number } {
  const { kg } = preencher(item, anteriores)
  const p = passo(item.exercicio)
  const minimo = aceitaZero(item.exercicio) ? 0 : p
  return { kg: kg ? Math.max(minimo, Math.floor(kg / 2 / p) * p) : kg, n: faixa(item.reps).min }
}

/** Epley. Acima de 12 repetições a estimativa perde a validade. */
const umRm = ({ kg, n }: Serie): number => (n > 12 ? 0 : (kg ?? 0) * (n === 1 ? 1 : 1 + n / 30))

export function recorde(id: string, serie: Serie, anteriores: Serie[]): Recorde | null {
  if (serie.aquecimento || !anteriores.length) return null
  const maior = (valores: number[]) => Math.max(0, ...valores)
  if (serie.kg === null) {
    if (serie.n <= maior(anteriores.map((s) => s.n))) return null
    return id === 'prancha' ? 'tempo' : 'reps'
  }
  const kg = serie.kg
  if (kg > maior(anteriores.map((s) => s.kg ?? 0))) return 'carga'
  // Repetir menos do que já se fez com mais peso não é recorde.
  const comparaveis = anteriores.filter((s) => (s.kg ?? 0) >= kg)
  if (comparaveis.some((s) => s.kg === kg) && serie.n > maior(comparaveis.map((s) => s.n))) return 'reps'
  if (info(id).carga !== 'corpo' && umRm(serie) > maior(anteriores.map(umRm))) return '1rm'
  return null
}

/** Quilos levantados: soma os dois halteres e os dois lados, sem aquecimento nem peso do corpo. */
export function volume(itens: ItemSessao[]): number {
  return itens.reduce((total, item) => {
    const { carga, vezes = carga === 'halter' ? 2 : 1 } = info(item.exercicio)
    return total + validas(item).reduce((soma, s) => soma + (s.kg ?? 0) * s.n * vezes, 0)
  }, 0)
}

/** As séries desse exercício que foram recorde quando aconteceram. A primeira vez não conta. */
export function recordesDe(item: ItemSessao, anteriores: ItemSessao[]): { serie: Serie; tipo: Recorde }[] {
  const antes = anteriores.flatMap(validas)
  if (!antes.length) return []
  const feitas = validas(item)
  return feitas.flatMap((serie, i) => {
    const tipo = recorde(item.exercicio, serie, [...antes, ...feitas.slice(0, i)])
    return tipo ? [{ serie, tipo }] : []
  })
}
