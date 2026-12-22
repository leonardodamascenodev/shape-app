import { info } from '../../src/features/treino/exercicios'

/** Números sorteados sempre na mesma ordem: a simulação se repete igual nos dois navegadores. */
export function sorteio(semente: number): () => number {
  let a = semente
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * O máximo de uma repetição de um homem iniciante de 75 kg, no número que o app mostra: cada halter, cada lado,
 * só as anilhas no Smith. São estimativas para a simulação, e não saem do código do app.
 */
const MAXIMO: Record<string, number> = {
  'supino-reto': 55, 'supino-inclinado-halteres': 19, 'supino-halteres': 21, 'supino-inclinado-maquina': 45, 'supino-maquina': 55,
  'supino-smith': 40, 'crucifixo-maquina': 45, 'desenvolvimento-halteres': 15, 'desenvolvimento-maquina': 38, 'elevacao-lateral-halteres': 9,
  'elevacao-lateral-polia': 9, 'remada-curvada': 52, 'remada-unilateral': 24, 'remada-peito-apoiado': 50, 'remada-baixa': 58, 'remada-maquina': 55,
  'puxada-frontal': 58, 'barra-fixa': 84, 'puxada-neutra': 60, 'face-pull': 28, 'crucifixo-inverso': 32, 'rosca-direta': 28, 'rosca-martelo': 13,
  'rosca-inclinada': 11, 'triceps-testa': 25, 'triceps-corda': 30, 'rosca-polia': 30, 'rosca-martelo-polia': 30, 'rosca-scott-maquina': 28,
  'agachamento-livre': 70, 'agachamento-hack': 80, 'agachamento-bulgaro': 18, 'leg-press': 170, stiff: 70, 'elevacao-pelvica': 85, 'stiff-smith': 55,
  'cadeira-abdutora': 60, 'gluteo-polia': 25, 'cadeira-extensora': 60, 'mesa-flexora': 45, 'cadeira-flexora': 50, 'panturrilha-em-pe': 100,
  'panturrilha-sentado': 60, 'abdominal-polia': 45, 'abdominal-maquina': 50,
  // Sem carga: repetições, ou segundos.
  'elevacao-pernas': 15, prancha: 55,
}

export type Corpo = { pesoKg: number; sexo: 'feminino' | 'masculino' }

/** Quantas repetições saem até o limite, com `forma` 1 no primeiro dia e subindo com o treino. */
export function limite(id: string, kg: number | null, corpo: Corpo, forma: number, serie: number): number {
  const base = MAXIMO[id]
  if (base === undefined) throw new Error(`falta a força de ${id}`)
  const cansaco = serie * 0.7
  if (kg === null) return Math.max(1, Math.floor(base * (forma * 2 - 1) - cansaco * (id === 'prancha' ? 4 : 1)))
  const proporcao = (corpo.pesoKg / 75) * (corpo.sexo === 'feminino' ? 0.62 : 1)
  const maximo = base * proporcao * forma
  // Na barra fixa, o corpo também é carga. No Smith, a barra pesa cerca de 15 kg.
  const carga = info(id).carga === 'corpo' ? kg + corpo.pesoKg : info(id).carga === 'smith' ? kg + 15 : kg
  const total = info(id).carga === 'smith' ? maximo + 15 : maximo
  return Math.max(0, Math.min(40, Math.floor(30 * (total / carga - 1) - cansaco)))
}
