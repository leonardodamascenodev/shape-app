import type { TreinoFeito } from '../../db/tipos'
import type { DataLocal } from '../../lib/datas'
import { umRm, usaCarga } from './cargas'
import { info } from './exercicios'
import { cargaDeTrabalho, deTrabalho, validas, type ItemSessao, type Serie } from './series'

export type Vez = { data: DataLocal; treino: string; item: ItemSessao }

/** Os treinos em que o exercício teve série que conta, do mais novo ao mais antigo. Só aquecimento ou teste não entra. */
export function vezes(feitos: TreinoFeito[], id: string): Vez[] {
  return [...feitos]
    .sort((a, b) => (a.data < b.data ? 1 : -1))
    .flatMap((f) => (f.sessao?.itens ?? []).filter((i) => i.exercicio === id && validas(i).length).map((item) => ({ data: f.data, treino: f.ficha.nome, item })))
}

export type Ponto = {
  data: DataLocal
  /** A carga de trabalho; null quando o exercício não usa carga. */
  kg: number | null
  /** Média de repetições (ou segundos) por série com essa carga. */
  n: number
}

/** Uma linha por faixa de repetições, a mais recente primeiro. Os pontos vão do mais antigo ao mais novo. */
export function evolucao(feitos: TreinoFeito[], id: string): { reps: string; pontos: Ponto[] }[] {
  const faixas = new Map<string, Ponto[]>()
  for (const { data, item } of vezes(feitos, id)) {
    const kg = cargaDeTrabalho(item)
    const feitas = deTrabalho(item).filter((s) => (s.kg ?? 0) === kg)
    const n = feitas.reduce((soma, s) => soma + s.n, 0) / feitas.length
    faixas.set(item.reps, [{ data, kg: usaCarga(id) ? kg : null, n }, ...(faixas.get(item.reps) ?? [])])
  }
  return [...faixas].map(([reps, pontos]) => ({ reps, pontos }))
}

export type Marca = { tipo: 'carga' | 'reps' | 'tempo' | '1rm'; data: DataLocal; item: ItemSessao; serie: Serie }

/** As melhores séries de todas as faixas. No empate, vale a primeira vez em que saiu. */
export function marcas(feitos: TreinoFeito[], id: string): Marca[] {
  const todas = vezes(feitos, id).flatMap(({ data, item }) => validas(item).map((serie) => ({ data, item, serie })))
  if (!todas.length) return []
  const melhor = (tipo: Marca['tipo'], valor: (s: Serie) => number, desempate: (s: Serie) => number): Marca[] => {
    const [m] = [...todas].sort(
      (a, b) => valor(b.serie) - valor(a.serie) || desempate(b.serie) - desempate(a.serie) || (a.serie.em < b.serie.em ? -1 : 1),
    )
    return valor(m!.serie) > 0 ? [{ tipo, ...m! }] : []
  }
  const kg = (s: Serie) => s.kg ?? 0
  const n = (s: Serie) => s.n
  if (!usaCarga(id)) return melhor(id === 'prancha' ? 'tempo' : 'reps', n, kg)
  // Na barra fixa, o peso do corpo fica fora da conta de força.
  const forca = info(id).carga === 'corpo' ? [] : melhor('1rm', umRm, kg)
  return [...melhor('carga', kg, n), ...melhor('reps', n, kg), ...forca]
}
