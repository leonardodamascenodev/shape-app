import type { TreinoFeito } from '../../db/tipos'
import { aceitaZero, cargaMinima, subida, type Regras } from './degraus'
import { info } from './exercicios'
import type { ItemFicha } from './plano'
import { cargaDeTrabalho, deTrabalho, faixa, validas, type ItemSessao, type Serie } from './series'
import { estadoTeste } from './teste'

export { aceitaZero, cargaMinima, type Regras } from './degraus'
export { faixa, validas, type ItemSessao, type Resposta, type Serie } from './series'

export type Sugestao = { kg: number | null; motivo: 'primeira' | 'teste' | 'subir' | 'esticar' | 'tecnica' | 'descer' | 'manter' }
export type Recorde = 'carga' | 'reps' | 'tempo' | '1rm'

const PASSO = { barra: 2.5, halter: 1, maquina: 2.5, smith: 2.5, corpo: 2.5, nenhuma: 0 }

/** Quanto os botões − e + andam ao corrigir. */
export const passo = (id: string, degrau?: number): number => degrau ?? PASSO[info(id).carga]
export const usaCarga = (id: string): boolean => info(id).carga !== 'nenhuma'

/** O que a pessoa já fez nesse exercício, da vez mais nova para a mais antiga. */
export function vezesAnteriores(feitos: TreinoFeito[], id: string): ItemSessao[] {
  return [...feitos]
    .sort((a, b) => (a.data < b.data ? 1 : -1))
    .flatMap((f) => f.sessao?.itens.filter((i) => i.exercicio === id && validas(i).length > 0) ?? [])
}

/**
 * As vezes que servem de base para esta ficha. O mesmo exercício pode ter faixas diferentes em
 * dois dias, e cada dia segue a própria progressão: 8 repetições são topo em 6–8 e mínimo em 8–10.
 */
export function daMesmaFaixa(item: ItemFicha, anteriores: ItemSessao[]): ItemSessao[] {
  const iguais = anteriores.filter((a) => a.reps === item.reps)
  return iguais.length ? iguais : anteriores
}

const previstasDe = (item: ItemSessao): Serie[] => deTrabalho(item).slice(0, item.series)

/** Todas as séries previstas chegaram a `n` repetições com a carga de trabalho. */
const todasEm = (item: ItemSessao, kg: number | null, n: number): boolean => {
  const previstas = previstasDe(item)
  return previstas.length === item.series && previstas.every((s) => s.kg === kg && s.n >= n)
}

/** Quantas repetições a mais do topo, quando o próximo degrau passa de 10%. */
const EXTRA = 2

/** Até onde as repetições sobem antes da carga. */
export const topoPara = (item: ItemFicha, grande: boolean): number => faixa(item.reps).max + (grande ? EXTRA : 0)

/** Dupla progressão: primeiro sobe as repetições dentro da faixa, depois a carga. Técnica antes da carga. */
export function sugerir(item: ItemSessao, historico: ItemSessao[], regras: Regras = {}): Sugestao {
  const id = item.exercicio
  const teste = estadoTeste(item, historico, regras)
  if (teste) return { kg: teste.fase === 'perguntar' ? teste.serie.kg : teste.kg, motivo: 'teste' }

  const anteriores = daMesmaFaixa(item, historico)
  const ultima = anteriores[0]
  // Na barra fixa, a primeira vez é só com o peso do corpo.
  if (!ultima) return { kg: info(id).carga === 'corpo' ? 0 : null, motivo: 'primeira' }
  if (!usaCarga(id)) return { kg: null, motivo: 'manter' }

  const { min, max } = faixa(item.reps)
  const kg = cargaDeTrabalho(ultima)
  if (ultima.reps !== item.reps) return { kg, motivo: 'manter' }
  if (todasEm(ultima, kg, max)) {
    if (previstasDe(ultima).some((s) => s.tecnica === 'nao')) return { kg, motivo: 'tecnica' }
    const proxima = subida(id, kg, regras)
    if (!todasEm(ultima, kg, topoPara(item, proxima.grande))) return { kg, motivo: 'esticar' }
    return { kg: proxima.kg, motivo: 'subir' }
  }

  const tres = anteriores.slice(0, 3)
  const emQueda =
    tres.length === 3 && tres.every((i) => cargaDeTrabalho(i) === kg && deTrabalho(i).some((s) => s.kg === kg && s.n < min))
  const p = passo(id, regras.degrau)
  const menor = Math.min(Math.round((kg * 0.9) / p) * p, kg - p)
  const minima = info(id).carga === 'barra' ? cargaMinima(id) : aceitaZero(id) ? 0 : Number.EPSILON
  if (emQueda && menor >= minima) return { kg: menor, motivo: 'descer' }
  return { kg, motivo: 'manter' }
}

/** As repetições da série `i` com a carga sugerida, antes de olhar o que já saiu hoje. */
function repeticoes(item: ItemSessao, i: number, historico: ItemSessao[], { kg, motivo }: Sugestao): number {
  const { min, max, segundos } = faixa(item.reps)
  const ultima = daMesmaFaixa(item, historico)[0]
  if (!ultima || ultima.reps !== item.reps || !['manter', 'esticar', 'tecnica'].includes(motivo)) return min
  const antes = deTrabalho(ultima)
  const igual = antes[i]?.kg === kg ? antes[i] : antes.findLast((s) => s.kg === kg)
  if (!igual) return min
  // Se a posição não saiu, repete: técnica antes de mais repetições.
  if (previstasDe(ultima).some((s) => s.tecnica === 'nao')) return igual.n
  const topo = motivo === 'esticar' ? max + EXTRA : max
  return igual.n >= topo ? igual.n : Math.min(topo, igual.n + (segundos ? 5 : 1))
}

export type Meta = { kg: number | null; n: number }

/** O que fazer na próxima série. O que já saiu diferente hoje ajusta o resto do treino. */
export function meta(item: ItemSessao, historico: ItemSessao[], regras: Regras = {}): Meta {
  const sugestao = sugerir(item, historico, regras)
  // Depois de refazer o teste, as séries de antes dele não dizem mais nada.
  const feitas = validas(item).filter((s) => !item.refazer || s.em >= item.refazer.desde)
  const alvo = (i: number) => repeticoes(item, i, historico, sugestao)
  const anterior = feitas.at(-1)
  if (!anterior) return { kg: sugestao.kg, n: alvo(0) }
  if (anterior.kg !== sugestao.kg) return { kg: anterior.kg, n: anterior.n }
  const abaixoDaMeta = feitas.filter((s, i) => s.kg === sugestao.kg && s.n < alvo(i)).map((s) => s.n)
  return { kg: sugestao.kg, n: Math.min(alvo(feitas.length), ...abaixoDaMeta) }
}

/** A menor carga que existe já ficou pesada: resta trocar de exercício. */
export function pedeTroca(item: ItemSessao, historico: ItemSessao[], regras: Regras): boolean {
  const ultima = validas(item).at(-1)
  if (info(item.exercicio).carga === 'corpo') return ultima?.kg === 0 && ultima.n < faixa(item.reps).min
  const teste = estadoTeste(item, historico, regras)
  return teste?.fase === 'fim' && !!teste.pesada
}

/** Metade da carga, arredondada para baixo no passo do aparelho. Onde zero vale, uma carga pequena aquece sem peso. */
export function serieDeAquecimento(item: ItemSessao, anteriores: ItemSessao[], regras: Regras = {}): Meta {
  const { kg } = meta(item, anteriores, regras)
  const p = passo(item.exercicio, regras.degrau)
  const { carga } = info(item.exercicio)
  const minimo = aceitaZero(item.exercicio) ? 0 : carga === 'barra' ? Math.min(kg ?? 0, cargaMinima(item.exercicio)) : p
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
