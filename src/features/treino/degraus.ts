import type { Sexo } from '../../lib/metas'
import { info } from './exercicios'
import type { Experiencia } from './plano'

/** O que muda de uma pessoa ou de um aparelho para outro. */
export type Regras = {
  /** Quanto a carga sobe por vez nesse aparelho, quando a pessoa anotou. */
  degrau?: number
  pesoCorpo?: number
  /** Repetições que a ficha manda sobrar. */
  rir?: string
  /** Por onde o teste de carga começa. Sem ela, não há teste. */
  inicial?: number
}

/** Abaixo disso não é degrau de aparelho nenhum, e a conta de carga em carga não terminaria. */
export const DEGRAU_MINIMO = 0.5

const LIMITE = 0.1
const MINIMO = 0.02
const ENORME = 0.3

const redondo = (kg: number) => Math.round(kg * 100) / 100
const valido = (degrau?: number) => (degrau && degrau >= DEGRAU_MINIMO ? degrau : undefined)
const tipo = (id: string) => info(id).carga

/** Aceita zero: só o peso do corpo na barra fixa, só a barra no Smith. */
export const aceitaZero = (id: string): boolean => ['corpo', 'smith'].includes(tipo(id))

/** O degrau de costume. O halter tem degrau menor até 10 kg. */
export function degrauPadrao(id: string, kg = 0): number {
  if (tipo(id) === 'halter') return kg < 10 ? 1 : 2
  return tipo(id) === 'maquina' && !info(id).anilhas ? 5 : 2.5
}

/** A menor carga que existe no aparelho. As barras de rosca e tríceps são mais leves que a olímpica. */
export function cargaMinima(id: string, degrau?: number): number {
  if (aceitaZero(id)) return 0
  if (tipo(id) === 'barra') return info(id).composto ? 20 : 10
  return valido(degrau) ?? degrauPadrao(id)
}

export function acima(id: string, kg: number, anotado?: number): number {
  const degrau = valido(anotado)
  if (!degrau && tipo(id) === 'halter' && kg >= 10) return Math.floor(kg / 2) * 2 + 2
  return redondo(kg + (degrau ?? degrauPadrao(id, kg)))
}

/** null quando já não há carga menor. */
export function abaixo(id: string, kg: number, anotado?: number): number | null {
  const degrau = valido(anotado)
  const minima = cargaMinima(id, degrau)
  if (kg <= minima) return null
  const menor = !degrau && tipo(id) === 'halter' && kg > 10 ? Math.ceil(kg / 2) * 2 - 2 : redondo(kg - (degrau ?? degrauPadrao(id, kg - 1)))
  return Math.max(minima, menor)
}

/** Multiplica a carga e anda até a mais próxima que existe, pelo menos um degrau. null se já não há menor. */
export function andar(id: string, kg: number, fator: number, degrau?: number): number | null {
  const alvo = kg * fator
  const passo = (k: number) => (fator > 1 ? acima(id, k, degrau) : abaixo(id, k, degrau))
  let atual = passo(kg)
  while (atual !== null) {
    const outro = passo(atual)
    if (outro === null || Math.abs(outro - alvo) >= Math.abs(atual - alvo)) return atual
    atual = outro
  }
  return null
}

/** "grande" é acima de 10%; "enorme", acima de 30%. */
export type Subida = { kg: number; grande: boolean; enorme: boolean; aumento: number | null }

/**
 * A próxima carga: o menor degrau que dê ao menos 2%. Se for grande, a pessoa junta mais repetições antes de subir.
 * No Smith, o peso da barra fica fora da conta: o aumento de verdade é menor, e nunca é "enorme".
 */
export function subida(id: string, kg: number, { degrau, pesoCorpo }: Regras): Subida {
  const base = tipo(id) === 'corpo' ? (pesoCorpo ? pesoCorpo + kg : 0) : kg
  let nova = acima(id, kg, degrau)
  while (nova - kg < base * MINIMO) nova = acima(id, nova, degrau)
  const aumento = base ? (nova - kg) / base : null
  const passa = (limite: number) => aumento !== null && aumento > limite + 1e-9
  return { kg: nova, grande: passa(LIMITE), enorme: passa(ENORME) && tipo(id) !== 'smith', aumento }
}

/** Em máquina, 10% do corpo fica leve demais neles e gasta testes à toa. */
const ISOLADORES_DE_PERNA = ['cadeira-extensora', 'mesa-flexora', 'cadeira-flexora', 'cadeira-abdutora', 'panturrilha-em-pe', 'panturrilha-sentado']

type Pessoa = { pesoKg: number; sexo: Sexo; experiencia: Experiencia }

/** Estimativa leve para começar o teste. Percentuais nossos, de propósito baixos: não há tabela confiável para máquinas. */
export function cargaInicial(id: string, pessoa: Pessoa, degrau?: number): number {
  const { composto, vezes = tipo(id) === 'halter' ? 2 : 1 } = info(id)
  const minima = cargaMinima(id, degrau)
  if (aceitaZero(id)) return 0
  const parte = id === 'leg-press' ? 0.4 : ISOLADORES_DE_PERNA.includes(id) ? 0.25 : composto ? 0.2 : 0.1
  const total = pessoa.pesoKg * parte * (pessoa.sexo === 'feminino' ? 0.6 : 1) * (pessoa.experiencia === 'intermediario' ? 1.5 : 1)
  // O percentual é da carga total: divide pelos halteres e pelos lados.
  const alvo = total / vezes
  let kg = minima
  for (let k = acima(id, kg, degrau); k <= alvo; k = acima(id, k, degrau)) kg = k
  return kg
}

/** O que vale para esta pessoa, neste aparelho, com esta ficha. */
export const regrasDe = (id: string, pessoa: Pessoa, rir: string, degrau?: number): Regras => ({
  degrau,
  pesoCorpo: pessoa.pesoKg,
  rir,
  inicial: cargaInicial(id, pessoa, degrau),
})
