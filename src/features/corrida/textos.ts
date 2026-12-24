import { cronometro } from '../../lib/datas'
import type { MotivoFalha } from './percurso'

export const km = (metros: number): string =>
  (metros / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const tempo = (ms: number): string => cronometro(ms / 1000)
/** Acima de 60 min/km não é ritmo de ninguém: a pessoa está parada. */
export const ritmo = (segundosPorKm: number | null): string =>
  segundosPorKm === null || segundosPorKm > 3600 ? '–' : cronometro(Math.round(segundosPorKm))
export const raio = (metros: number): string => `±${Math.round(metros).toLocaleString('pt-BR')} m`
export const qualidade = (precisao: number): 'bom' | 'regular' | 'ruim' => (precisao <= 10 ? 'bom' : precisao <= 30 ? 'regular' : 'ruim')
export const vezes = (n: number): string => (n === 0 ? 'Nenhuma vez' : n === 1 ? '1 vez' : `${n} vezes`)

/** Precisão média a partir da qual a simulação do desenho erra mais que o aceitável. */
export const PRECISAO_CONFIAVEL = 10

export const MOTIVOS: Record<MotivoFalha, string> = {
  'sem-ponto': 'nenhum ponto chegou',
  'sinal-ruim': 'sinal ruim',
  salto: 'salto impossível',
  fora: 'tela apagada ou app fora da frente',
  fechado: 'app fechado',
  retomada: 'GPS demorou a voltar depois da saída',
}
