import { duracao } from '../../lib/datas'
import { info } from './exercicios'
import { minutosDaFicha, type ItemFicha, type Minutos, type Treino } from './plano'
import { daMesmaFaixa, meta, type Regras } from './cargas'
import { estadoTeste, inicioDoNovoTeste } from './teste'
import { cargaDeTrabalho, deTrabalho, faixa, validas, type ItemSessao } from './series'

/** Editar a ficha. Nenhuma função altera o objeto recebido; sem nada a mudar, devolvem o mesmo. */

export const LIMITES_FICHA = { series: [1, 10], reps: [1, 50], segundos: [5, 300], descanso: [15, 600] } as const

/** "4 × 6–8, descanso de 2min30" */
export const textoAlvo = ({ series, reps, descanso }: Pick<ItemFicha, 'series' | 'reps' | 'descanso'>): string =>
  `${series} × ${reps}, descanso de ${duracao(descanso)}`

/** No mesmo formato das fichas de fábrica: é ele que separa uma faixa da outra no histórico. */
export function textoReps(min: number, max: number, segundos: boolean): string {
  return `${min === max ? min : `${min}–${max}`}${segundos ? ' s' : ''}`
}

/** Repetições e descanso continuam iguais, a não ser que mude o tipo de exercício. */
export function alvoDaTroca(de: ItemFicha, para: string): { reps: string; descanso: number } {
  if (para === 'prancha') return { reps: '40–60 s', descanso: 45 }
  if (faixa(de.reps).segundos) return { reps: '10–15', descanso: 60 }
  if (info(de.exercicio).composto && !info(para).composto) return { reps: '12–15', descanso: 60 }
  return { reps: de.reps, descanso: de.descanso }
}

function item(exercicio: string, series: number, alvo: { reps: string; descanso: number }): ItemFicha {
  const { nome, porLado } = info(exercicio)
  return { exercicio, nome, series, ...alvo, ...(porLado && { porLado }) }
}

function comItens(t: Treino, itens: ItemFicha[]): Treino {
  return { ...t, itens, minutos: minutosDaFicha(itens), editada: true }
}

const tem = (t: Treino, id: string) => t.itens.some((i) => i.exercicio === id)

/** O que entra na ficha: mesmo lugar e mesmo total de séries. */
export const substituto = (de: ItemFicha, para: string): ItemFicha => item(para, de.series, alvoDaTroca(de, para))

export function trocarNaFicha(t: Treino, de: string, para: string): Treino {
  if (!tem(t, de) || tem(t, para)) return t
  return comItens(t, t.itens.map((i) => (i.exercicio === de ? substituto(i, para) : i)))
}

export function adicionar(t: Treino, id: string): Treino {
  if (tem(t, id)) return t
  const alvo =
    id === 'prancha'
      ? { reps: '40–60 s', descanso: 45 }
      : info(id).carga === 'nenhuma'
        ? { reps: '10–15', descanso: 60 }
        : info(id).composto
          ? { reps: '8–10', descanso: 120 }
          : { reps: '12–15', descanso: 60 }
  return comItens(t, [...t.itens, item(id, 3, alvo)])
}

/** A ficha nunca fica vazia. */
export function remover(t: Treino, id: string): Treino {
  if (!tem(t, id) || t.itens.length === 1) return t
  return comItens(t, t.itens.filter((i) => i.exercicio !== id))
}

/** Desfaz a remoção. */
export function devolver(t: Treino, removido: ItemFicha, indice: number): Treino {
  if (tem(t, removido.exercicio)) return t
  return comItens(t, t.itens.toSpliced(indice, 0, removido))
}

export function mover(t: Treino, id: string, passo: -1 | 1): Treino {
  const de = t.itens.findIndex((i) => i.exercicio === id)
  const para = de + passo
  if (de < 0 || para < 0 || para >= t.itens.length) return t
  const itens = [...t.itens]
  itens.splice(para, 0, ...itens.splice(de, 1))
  return comItens(t, itens)
}

const semTeste = ({ testar: _, ...i }: ItemFicha): ItemFicha => i

export function ajustar(t: Treino, id: string, novo: { series: number; reps: string; descanso: number; testar: boolean }): Treino {
  const antes = t.itens.find((i) => i.exercicio === id)
  if (!antes) return t
  const { series, reps, descanso, testar } = novo
  if (antes.series === series && antes.reps === reps && antes.descanso === descanso && !!antes.testar === testar) return t
  const depois: ItemFicha = { ...semTeste(antes), series, reps, descanso, ...(testar && { testar: true as const }) }
  return comItens(t, t.itens.map((i) => (i === antes ? depois : i)))
}

type EmTreino = { itens: ItemSessao[]; atual: number | null }

/** O que cada opção de troca faz, para mostrar antes do toque. `sempre` é null quando a ficha não pode receber o novo. */
export function destinosDaTroca(s: EmTreino, ficha: Treino | undefined, para: string): { hoje: string; sempre: string | null } | null {
  const de = s.atual === null ? undefined : s.itens[s.atual]
  if (!de) return null
  const naFicha = ficha?.itens.find((i) => i.exercicio === (de.noLugarDe ?? de.exercicio))
  const faltam = de.series + (de.extras ?? 0) - validas(de).length
  return {
    hoje: textoAlvo({ series: faltam, ...alvoDaTroca(de, para) }),
    sempre: ficha && naFicha && !tem(ficha, para) ? textoAlvo(substituto(naFicha, para)) : null,
  }
}

/**
 * Onde começa o teste marcado na ficha: 10% abaixo da última carga. null quando não há carga, ou quando
 * já há um teste aberto nesta faixa, que continua de onde parou. O de outra faixa não vale para esta.
 */
export function inicioDoTesteMarcado(novo: ItemFicha, anteriores: ItemSessao[], regras: Regras): number | null {
  const item: ItemSessao = { ...novo, feitas: [] }
  const id = item.exercicio
  const aberto = estadoTeste(item, anteriores, regras)
  const ultima = daMesmaFaixa(item, anteriores)[0]
  if (aberto && (!ultima || ultima.reps === item.reps)) return null
  const kg = aberto ? cargaDeTrabalho(ultima!) : meta(item, anteriores, regras).kg
  return kg === null ? null : inicioDoNovoTeste(id, kg, regras.degrau)
}

/** O teste marcado começou. Não é edição: a marca de editada fica como estava. */
export function testeComecou(t: Treino, id: string, reps: string): Treino {
  if (!t.itens.some((i) => i.exercicio === id && i.reps === reps && i.testar)) return t
  return { ...t, itens: t.itens.map((i) => (i.exercicio === id ? semTeste(i) : i)) }
}

/** A ficha como vai para o histórico. */
export function semMarcas({ editada: _, ...t }: Treino): Treino {
  return { ...t, itens: t.itens.map(semTeste) }
}

/** "75 minutos ou mais" não é um limite. */
export const passaDoLimite = (t: Treino, minutos: Minutos): boolean => minutos !== 75 && t.minutos > minutos

/** O que muda na ficha ao voltar para a original, em frases curtas. */
export function diferencas(atual: Treino, original: Treino): string[] {
  const saem = atual.itens.filter((i) => !tem(original, i.exercicio)).map((i) => `${i.nome} sai`)
  const voltam = original.itens.filter((i) => !tem(atual, i.exercicio)).map((i) => `${i.nome} volta`)
  const mudam = atual.itens.flatMap((i) => {
    const o = original.itens.find((x) => x.exercicio === i.exercicio)
    const frases: string[] = []
    if (o && (o.series !== i.series || o.reps !== i.reps)) frases.push(`${i.nome}: de ${i.series} × ${i.reps} para ${o.series} × ${o.reps}`)
    if (o && o.descanso !== i.descanso) frases.push(`${i.nome}: descanso de ${duracao(i.descanso)} para ${duracao(o.descanso)}`)
    if (i.testar) frases.push(`${i.nome}: o teste marcado é cancelado`)
    return frases
  })
  const ordem = (a: Treino, b: Treino) => a.itens.filter((i) => tem(b, i.exercicio)).map((i) => i.exercicio).join()
  const reordena = ordem(atual, original) !== ordem(original, atual) ? ['A ordem dos exercícios volta'] : []
  const sobra = atual.rir !== original.rir ? [`Repetições sobrando: de ${atual.rir} para ${original.rir}`] : []
  return [...saem, ...voltam, ...mudam, ...reordena, ...sobra]
}

/**
 * A carga de sempre ainda serve na faixa nova? "pesada": nem a melhor série chegou ao novo mínimo.
 * "leve": até a pior passou do novo máximo. null também quando a faixa já tem histórico próprio.
 */
export function avisoDeFaixa(novo: ItemFicha, historico: ItemSessao[]): 'pesada' | 'leve' | null {
  const ultima = daMesmaFaixa(novo, historico)[0]
  if (!ultima || ultima.reps === novo.reps || info(novo.exercicio).carga === 'nenhuma') return null
  const kg = cargaDeTrabalho(ultima)
  const feitas = deTrabalho(ultima).filter((s) => (s.kg ?? 0) === kg).map((s) => s.n)
  const { min, max } = faixa(novo.reps)
  if (min > Math.max(...feitas)) return 'pesada'
  return max < Math.min(...feitas) ? 'leve' : null
}
