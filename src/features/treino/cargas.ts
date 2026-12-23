import type { TreinoFeito } from '../../db/tipos'
import { abaixo, andar, subida, type Regras, type Subida } from './degraus'
import { info } from './exercicios'
import type { ItemFicha } from './plano'
import { cargaDeTrabalho, deTrabalho, faixa, validas, type ItemSessao, type Serie } from './series'
import { estadoTeste } from './teste'
import { cargaDaVolta, voltou } from './volta'

export { aceitaZero, type Regras } from './degraus'
export { faixa, validas, type ItemSessao, type Resposta, type Serie } from './series'

export type Sugestao = { kg: number | null; motivo: 'primeira' | 'teste' | 'retorno' | 'subir' | 'esticar' | 'limite' | 'tecnica' | 'descer' | 'manter' }
export type Recorde = 'carga' | 'reps' | 'tempo' | '1rm'

const PASSO = { barra: 2.5, halter: 1, maquina: 2.5, smith: 2.5, corpo: 2.5, nenhuma: 0 }

/** Quanto os botões − e + andam ao corrigir. */
export const passo = (id: string, degrau?: number): number => degrau ?? PASSO[info(id).carga]
export const usaCarga = (id: string): boolean => info(id).carga !== 'nenhuma'

/** O que a pessoa já fez nesse exercício, da vez mais nova para a mais antiga. Inclui a vez em que só testou a carga. */
export function vezesAnteriores(feitos: TreinoFeito[], id: string): ItemSessao[] {
  return [...feitos]
    .sort((a, b) => (a.data < b.data ? 1 : -1))
    .flatMap((f) => f.sessao?.itens.filter((i) => i.exercicio === id && i.feitas.some((s) => !s.aquecimento || s.teste)) ?? [])
}

/** Voltou à carga anterior e parou ali: o próximo treino segue dela, como se a primeira série com ela tivesse saído. */
function comVolta(item: ItemSessao): ItemSessao {
  const volta = voltaDeCarga(item)
  if (!volta || item.feitas.some((s) => !s.aquecimento && s.em >= volta.desde)) return item
  return { ...item, feitas: [...item.feitas, { kg: volta.kg, n: volta.n, em: volta.desde }] }
}

/**
 * As vezes que servem de base para esta ficha. O mesmo exercício pode ter faixas diferentes em
 * dois dias, e cada dia segue a própria progressão: 8 repetições são topo em 6–8 e mínimo em 8–10.
 */
export function daMesmaFaixa(item: ItemFicha, anteriores: ItemSessao[]): ItemSessao[] {
  const comSeries = anteriores.filter((a) => validas(a).length).map(comVolta)
  const iguais = comSeries.filter((a) => a.reps === item.reps)
  return iguais.length ? iguais : comSeries
}

const previstasDe = (item: ItemSessao): Serie[] => deTrabalho(item).slice(0, item.series)

/** Todas as séries previstas chegaram a `n` repetições com a carga de trabalho. */
const todasEm = (item: ItemSessao, kg: number | null, n: number): boolean => {
  const previstas = previstasDe(item)
  return previstas.length === item.series && previstas.every((s) => s.kg === kg && s.n >= n)
}

/** Quantas repetições a mais do topo, quando o próximo degrau passa de 10%. */
const EXTRA = 2

/** Quando o próximo degrau passa de 30%: até onde as repetições sobem… */
const TETO = 20
/** …e quantas têm de sair com a carga nova. */
const MINIMO_NO_SALTO = 6

/** Até onde as repetições sobem antes da carga. */
export function topoPara(item: ItemFicha, { grande, enorme }: Subida): number {
  const { max } = faixa(item.reps)
  return enorme ? Math.max(TETO, max) : max + (grande ? EXTRA : 0)
}

/** Quantas sairiam com a carga nova, deixando sobrar o que a ficha manda. Parte da pior série. Conta de Epley. */
export function estimativa(ultima: ItemSessao, { aumento }: Subida, { rir = '3' }: Regras): number {
  const sobra = Number(rir.at(-1))
  const pior = Math.min(...previstasDe(ultima).map((s) => s.n))
  return Math.max(1, Math.floor(30 * ((1 + (pior + sobra) / 30) / (1 + (aumento ?? 0)) - 1) - sobra + 1e-9))
}

/** Depois de um salto acima de 30%, ou da volta de uma pausa, estar abaixo da faixa é o esperado enquanto as repetições crescem. */
function crescendo(anteriores: ItemSessao[], kg: number): boolean {
  const antes = anteriores.find((i) => cargaDeTrabalho(i) !== kg)
  const total = (i: ItemSessao) => deTrabalho(i).reduce((n, s) => n + s.n, 0) / deTrabalho(i).length
  const de = antes && cargaDeTrabalho(antes)
  const saltou = !!de && kg > de && subida(antes.exercicio, de, { degrau: kg - de }).enorme
  return (saltou || anteriores.some(voltou)) && total(anteriores[0]!) > total(anteriores[2]!)
}

/** Dupla progressão: primeiro sobe as repetições dentro da faixa, depois a carga. Técnica antes da carga. */
export function sugerir(item: ItemSessao, historico: ItemSessao[], regras: Regras = {}): Sugestao {
  const id = item.exercicio
  const teste = estadoTeste(item, historico, regras)
  if (teste) return { kg: teste.fase === 'perguntar' ? teste.serie.kg : teste.kg, motivo: 'teste' }

  const anteriores = daMesmaFaixa(item, historico)
  const ultima = anteriores[0]
  // Na barra fixa, a primeira vez é só com o peso do corpo.
  if (!ultima) return { kg: info(id).carga === 'corpo' ? 0 : null, motivo: 'primeira' }
  if (voltou(item)) return { kg: cargaDaVolta(item, ultima, regras).kg, motivo: 'retorno' }
  if (!usaCarga(id)) return { kg: null, motivo: 'manter' }

  const { min, max } = faixa(item.reps)
  const kg = cargaDeTrabalho(ultima)
  if (ultima.reps !== item.reps) return { kg, motivo: 'manter' }
  if (todasEm(ultima, kg, max)) {
    if (previstasDe(ultima).some((s) => s.tecnica === 'nao')) return { kg, motivo: 'tecnica' }
    const proxima = subida(id, kg, regras)
    const noTopo = todasEm(ultima, kg, topoPara(item, proxima))
    if (!proxima.enorme) return noTopo ? { kg: proxima.kg, motivo: 'subir' } : { kg, motivo: 'esticar' }
    const pronta = todasEm(ultima, kg, max + EXTRA) && estimativa(ultima, proxima, regras) >= Math.min(MINIMO_NO_SALTO, min)
    if (pronta || item.tentar) return { kg: proxima.kg, motivo: 'subir' }
    return { kg, motivo: noTopo ? 'limite' : 'esticar' }
  }

  // A volta de uma pausa é leve de propósito: o que veio antes dela não soma com o que veio depois.
  const volta = anteriores.findIndex(voltou)
  const tres = anteriores.slice(0, volta < 0 ? 3 : Math.min(3, volta))
  const emQueda =
    tres.length === 3 && tres.every((i) => cargaDeTrabalho(i) === kg && deTrabalho(i).some((s) => s.kg === kg && s.n < min)) &&
    !crescendo(anteriores, kg)
  const menor = emQueda ? andar(id, kg, 0.9, regras.degrau) : null
  if (menor !== null) return { kg: menor, motivo: 'descer' }
  return { kg, motivo: 'manter' }
}

/** As repetições da série `i` com a carga sugerida, antes de olhar o que já saiu hoje. */
function repeticoes(item: ItemSessao, i: number, historico: ItemSessao[], { kg, motivo }: Sugestao, regras: Regras): number {
  const { min, max, segundos } = faixa(item.reps)
  const ultima = daMesmaFaixa(item, historico)[0]
  if (ultima && motivo === 'retorno') return cargaDaVolta(item, ultima, regras).n
  if (!ultima || ultima.reps !== item.reps) return min
  const proxima = () => subida(item.exercicio, cargaDeTrabalho(ultima), regras)
  if (motivo === 'subir') return proxima().enorme ? Math.min(min, estimativa(ultima, proxima(), regras)) : min
  if (motivo === 'limite') return topoPara(item, proxima())
  if (!['manter', 'esticar', 'tecnica'].includes(motivo)) return min
  const antes = deTrabalho(ultima)
  const igual = antes[i]?.kg === kg ? antes[i] : antes.findLast((s) => s.kg === kg)
  if (!igual) return min
  // Se a posição não saiu, repete: técnica antes de mais repetições.
  if (previstasDe(ultima).some((s) => s.tecnica === 'nao')) return igual.n
  const topo = motivo === 'esticar' ? topoPara(item, proxima()) : max
  return igual.n >= topo ? igual.n : Math.min(topo, igual.n + (segundos ? 5 : 1))
}

export type Meta = { kg: number | null; n: number }

/** Voltou à carga anterior hoje. Sem a série que pesou, apagada ou desfeita, não há por que voltar. */
export function voltaDeCarga(item: ItemSessao): ItemSessao['voltar'] | null {
  const { voltar, refazer } = item
  if (!voltar || (refazer && refazer.desde > voltar.desde)) return null
  return validas(item).some((s) => s.em < voltar.desde) ? voltar : null
}

/** O que fazer na próxima série. O que já saiu diferente hoje ajusta o resto do treino. */
export function meta(item: ItemSessao, historico: ItemSessao[], regras: Regras = {}): Meta {
  const sugestao = sugerir(item, historico, regras)
  // Depois de refazer o teste, as séries de antes dele não dizem mais nada.
  const feitas = validas(item).filter((s) => !item.refazer || s.em >= item.refazer.desde)
  const alvo = (i: number) => repeticoes(item, i, historico, sugestao, regras)
  const volta = voltaDeCarga(item)
  if (volta) {
    const depois = feitas.filter((s) => s.em >= volta.desde)
    const ultima = depois.at(-1)
    if (ultima && ultima.kg !== volta.kg) return { kg: ultima.kg, n: ultima.n }
    return { kg: volta.kg, n: Math.min(volta.n, ...depois.map((s) => s.n)) }
  }
  const anterior = feitas.at(-1)
  if (!anterior) return { kg: sugestao.kg, n: alvo(0) }
  if (anterior.kg !== sugestao.kg) return { kg: anterior.kg, n: anterior.n }
  const abaixoDaMeta = feitas.filter((s, i) => s.kg === sugestao.kg && s.n < alvo(i)).map((s) => s.n)
  return { kg: sugestao.kg, n: Math.min(alvo(feitas.length), ...abaixoDaMeta) }
}

const QUEDA_NA_PRIMEIRA = 3

/** Com menos que isso na conta, a carga nova ainda está pesada demais para valer a tentativa. */
export const POUCAS_NA_TENTATIVA = 4

/**
 * A carga subiu e a 1ª série saiu 3 ou mais repetições abaixo da meta: a carga anterior para as que faltam.
 * Quem tentou antes da hora pode voltar depois de qualquer série, tenha saído como for.
 */
export function ofereceVoltar(item: ItemSessao, historico: ItemSessao[], regras: Regras): { kg: number; n: number } | null {
  const feitas = validas(item)
  const primeira = feitas[0]
  if (!primeira || voltaDeCarga(item) || item.series + (item.extras ?? 0) <= feitas.length) return null
  if (feitas.length > 1 && !item.tentar) return null
  const antes = { ...item, feitas: [] }
  const alvo = meta(antes, historico, regras)
  if (sugerir(antes, historico, regras).motivo !== 'subir' ) return null
  if (!item.tentar && alvo.n - primeira.n < QUEDA_NA_PRIMEIRA) return null
  const ultima = daMesmaFaixa(item, historico)[0]!
  const kg = cargaDeTrabalho(ultima)
  // Quem tentou e parou no meio do caminho também pode voltar; quem já voltou por conta própria, não precisa.
  const agora = feitas.at(-1)!.kg
  if (item.tentar ? (agora ?? 0) <= (kg ?? 0) : agora !== alvo.kg) return null
  const proxima = subida(item.exercicio, kg, regras)
  // Num salto acima de 30%, as repetições acima da faixa são o que leva à próxima tentativa.
  return { kg, n: Math.min(proxima.enorme ? topoPara(item, proxima) : faixa(item.reps).max, ...previstasDe(ultima).map((s) => s.n)) }
}

/** Já chegou ao topo, e o próximo peso é mais de 30% maior: vale saber se existe algum no meio. */
export function perguntaIntermediario(item: ItemSessao, historico: ItemSessao[], regras: Regras): { de: number; para: number } | null {
  const ultima = daMesmaFaixa(item, historico)[0]
  if (!ultima || ultima.reps !== item.reps || regras.degrau || !usaCarga(item.exercicio)) return null
  const de = cargaDeTrabalho(ultima)
  const proxima = subida(item.exercicio, de, regras)
  return proxima.enorme && todasEm(ultima, de, faixa(item.reps).max) ? { de, para: proxima.kg } : null
}

/** A menor carga que existe já ficou pesada, hoje ou na última vez: resta trocar de exercício. */
export function pedeTroca(item: ItemSessao, historico: ItemSessao[], regras: Regras): boolean {
  const id = item.exercicio
  const { min } = faixa(item.reps)
  // Na volta de uma pausa, a meta já fica abaixo da faixa de propósito.
  if (!usaCarga(id) || voltou(item)) return false
  const teste = estadoTeste(item, historico, regras)
  if (teste) return teste.fase === 'fim' && !!teste.pesada
  const pesou = (s: Serie) => s.n < min && abaixo(id, s.kg ?? 0, regras.degrau) === null
  const hoje = validas(item).at(-1)
  if (hoje) return pesou(hoje)
  const ultima = daMesmaFaixa(item, historico)[0]
  return !!ultima && ultima.reps === item.reps && !voltou(ultima) && deTrabalho(ultima).every(pesou)
}

/** A maior carga do aparelho que não passe da metade; se não houver, a menor que existe. */
export function serieDeAquecimento(item: ItemSessao, anteriores: ItemSessao[], regras: Regras = {}): Meta {
  const { kg } = meta(item, anteriores, regras)
  let leve = kg
  while (leve !== null && kg && leve > kg / 2) {
    const menor = abaixo(item.exercicio, leve, regras.degrau)
    if (menor === null) break
    leve = menor
  }
  return { kg: leve, n: faixa(item.reps).min }
}

/** Epley. Acima de 12 repetições a estimativa perde a validade. */
export const umRm = ({ kg, n }: Serie): number => (n > 12 ? 0 : (kg ?? 0) * (n === 1 ? 1 : 1 + n / 30))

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
