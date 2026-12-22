import { daMesmaFaixa, faixa, sugerir, validas, vezesAnteriores, type ItemSessao, type Recorde, type Serie } from './cargas'
import { info } from './exercicios'

const quilos = (kg: number) => `${kg.toLocaleString('pt-BR', { maximumFractionDigits: 2, useGrouping: 'always' })} kg`

/** "60 kg", "+5 kg" "Peso do corpo" ou "Só a barra". Vazio quando o exercício não usa carga. */
export function textoCarga(id: string, kg: number | null): string {
  if (kg === null) return ''
  const { carga } = info(id)
  if (carga === 'smith') return kg ? quilos(kg) : 'Só a barra'
  if (carga !== 'corpo') return quilos(kg)
  return kg ? `+${quilos(kg)}` : 'Peso do corpo'
}

export const unidade = (item: ItemSessao): string => (faixa(item.reps).segundos ? 'segundos' : 'repetições')

/** "60 kg × 8", "Peso do corpo × 8", "45 s" ou "12 reps". */
export function textoSerie(item: ItemSessao, serie: Serie): string {
  if (faixa(item.reps).segundos) return `${serie.n} s`
  if (serie.kg === null) return `${serie.n} reps`
  return `${textoCarga(item.exercicio, serie.kg)} × ${serie.n}`
}

export const ROTULO_CARGA = {
  barra: 'Carga total, com a barra',
  halter: 'Carga de cada halter',
  maquina: 'Carga marcada na máquina',
  smith: 'Soma das anilhas, sem a barra',
  corpo: 'Peso extra',
  nenhuma: '',
}

export const ROTULO_RECORDE: Record<Recorde, string> = {
  carga: 'maior carga',
  reps: 'mais repetições',
  tempo: 'maior tempo',
  '1rm': 'maior força estimada',
}

/** Uma frase sobre a série que vem, sempre com base no que já foi feito. */
export function motivoDaCarga(item: ItemSessao, anteriores: ReturnType<typeof vezesAnteriores>): string {
  const ultima = daMesmaFaixa(item, anteriores)[0]
  const feitas = validas(item).length
  if (!ultima) {
    return info(item.exercicio).carga === 'nenhuma'
      ? 'Primeira vez: pare antes de perder a postura.'
      : 'Primeira vez: comece leve e ajuste a cada série.'
  }
  const { kg, motivo } = sugerir(item, anteriores)
  if (!feitas && motivo === 'subir') {
    const pino = info(item.exercicio).carga === 'maquina' ? ` Se não houver ${quilos(kg!)}, use o próximo pino.` : ''
    return `Você chegou ao topo da faixa em todas as séries. Hora de subir.${pino}`
  }
  if (!feitas && motivo === 'descer') return 'Três treinos abaixo da faixa. Reduza a carga e volte a subir.'
  if (!feitas && motivo === 'tecnica') return 'Você bateu as repetições. Acerte a posição e a carga sobe no próximo.'
  const igual = validas(ultima)[feitas]
  return igual ? `Última vez, nesta série: ${textoSerie(ultima, igual)}.` : ''
}
