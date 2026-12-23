import type { TreinoFeito } from '../../db/tipos'
import { paraDate, type DataLocal } from '../../lib/datas'
import { andar, type Regras } from './degraus'
import { info } from './exercicios'
import { cargaDeTrabalho, deTrabalho, faixa, validas, type ItemSessao } from './series'

/** A volta depois de uma pausa: recomeça mais leve, e a pessoa pode recusar. */

/** Menos do que isso é o intervalo normal entre treinos. */
const PAUSA = 14
/** Daqui em diante, a carga também diminui. */
const PAUSA_LONGA = 21
/** Acima disso, vale mais refazer o teste. */
const PAUSA_MUITO_LONGA = 56

/** Tirar mais do que isso já é outro treino: melhor pedir menos repetições. */
const CORTE_MAXIMO = 0.15
/** Perto de 10% da carga. */
const REPETICOES_A_MENOS = 3

const dias = (de: DataLocal, ate: DataLocal) => Math.round((paraDate(ate).getTime() - paraDate(de).getTime()) / 86_400_000)

/**
 * O maior tempo sem nenhum treino desde a última vez deste exercício, nesta faixa. Contar só do último treino aliviaria
 * o primeiro dia da volta, e não os outros. null para quem nunca o fez.
 */
export function diasParado(feitos: TreinoFeito[], { exercicio, reps }: Pick<ItemSessao, 'exercicio' | 'reps'>, hoje: DataLocal): number | null {
  const com = feitos.flatMap((f) => (f.sessao?.itens ?? []).filter((i) => i.exercicio === exercicio && validas(i).length).map((i) => ({ data: f.data, reps: i.reps })))
  const iguais = com.filter((c) => c.reps === reps)
  const datas = (iguais.length ? iguais : com).map((c) => c.data).filter((d) => d < hoje).sort()
  const ultima = datas.at(-1)
  if (!ultima) return null
  const treinos = [...new Set(feitos.map((f) => f.data)), hoje].filter((d) => d >= ultima && d <= hoje).sort()
  return Math.max(...treinos.slice(1).map((d, i) => dias(treinos[i]!, d)))
}

/** Depois de uma pausa, o exercício recomeça mais leve. Fica gravado: a sugestão não muda no meio do treino. */
export const comPausa = (item: ItemSessao, dias: number | null): ItemSessao => (dias !== null && dias >= PAUSA ? { ...item, retorno: { dias } } : item)

/** Está voltando de uma pausa, e aceitou recomeçar mais leve. */
export const voltou = (item: ItemSessao): boolean => !!item.retorno && !item.retorno.recusado

export const pausaMuitoLonga = (item: ItemSessao): boolean => voltou(item) && item.retorno!.dias > PAUSA_MUITO_LONGA

/** A carga e as repetições da volta. `ultima` é a última vez nesta faixa. */
export function cargaDaVolta(item: ItemSessao, ultima: ItemSessao, { degrau, pesoCorpo }: Regras): { kg: number | null; n: number } {
  const id = item.exercicio
  const tipo = info(id).carga
  const kg = cargaDeTrabalho(ultima)
  const { min } = faixa(item.reps)
  const saiu = Math.max(...deTrabalho(ultima).filter((s) => (s.kg ?? 0) === kg).map((s) => s.n))
  // Em outra faixa, o que saiu não se compara.
  const teto = ultima.reps === item.reps ? saiu : min
  const n = Math.min(min, teto)
  if (tipo === 'nenhuma') return { kg: null, n }
  if (item.retorno!.dias < PAUSA_LONGA) return { kg, n }
  // Na barra fixa, o corpo também é carga.
  const total = kg + (tipo === 'corpo' ? (pesoCorpo ?? 0) : 0)
  const alvo = kg - total * 0.1
  const menor = !kg ? null : alvo > 0 ? andar(id, kg, alvo / kg, degrau) : 0
  if (menor === null || (kg - menor) / total > CORTE_MAXIMO) {
    // Se a volta anterior já tirou repetições, duas pausas seguidas não tiram duas vezes.
    const jaTirou = voltou(ultima) && ultima.retorno!.dias >= PAUSA_LONGA
    return { kg, n: Math.max(1, jaTirou ? Math.min(min - REPETICOES_A_MENOS, teto) : n - REPETICOES_A_MENOS) }
  }
  return { kg: menor, n }
}
