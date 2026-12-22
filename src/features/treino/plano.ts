import { EXERCICIOS, type Limitacao } from './exercicios'

export type { Limitacao }
export type TreinoId = 'upper' | 'lower' | 'push' | 'pull' | 'legs'
export type Experiencia = 'iniciante' | 'intermediario'
export type Minutos = 45 | 60 | 75

export type ItemFicha = {
  exercicio: string
  /** Copiado para a ficha: o histórico continua legível se o catálogo mudar. */
  nome: string
  series: number
  reps: string
  /** Segundos. */
  descanso: number
  porLado?: true
}

export type Treino = {
  id: TreinoId
  ordem: number
  nome: string
  /** Repetições que devem sobrar no fim de cada série. */
  rir: string
  minutos: number
  itens: ItemFicha[]
}

type Linha = [exercicio: string, series: number, reps: string, descanso: number]

const BASE: { id: TreinoId; nome: string; linhas: Linha[] }[] = [
  {
    id: 'upper',
    nome: 'Superiores',
    linhas: [
      ['supino-reto', 4, '6–8', 150],
      ['remada-curvada', 4, '6–8', 150],
      ['desenvolvimento-halteres', 3, '8–10', 120],
      ['puxada-frontal', 3, '8–10', 90],
      ['rosca-direta', 2, '10–12', 60],
      ['triceps-testa', 2, '10–12', 60],
    ],
  },
  {
    id: 'lower',
    nome: 'Inferiores',
    linhas: [
      ['agachamento-livre', 4, '6–8', 180],
      ['stiff', 3, '8–10', 150],
      ['leg-press', 3, '10–12', 90],
      ['mesa-flexora', 3, '10–12', 60],
      ['panturrilha-em-pe', 4, '10–15', 60],
      ['elevacao-pernas', 3, '10–15', 60],
    ],
  },
  {
    id: 'push',
    nome: 'Peito, ombro e tríceps',
    linhas: [
      ['supino-inclinado-halteres', 3, '8–10', 120],
      ['supino-maquina', 3, '8–10', 90],
      ['crucifixo-maquina', 3, '12–15', 60],
      ['desenvolvimento-maquina', 3, '10–12', 90],
      ['elevacao-lateral-halteres', 4, '12–15', 60],
      ['triceps-corda', 3, '10–12', 60],
    ],
  },
  {
    id: 'pull',
    nome: 'Costas e bíceps',
    linhas: [
      ['barra-fixa', 3, '6–10', 150],
      ['remada-baixa', 3, '10–12', 90],
      ['remada-unilateral', 3, '10–12', 90],
      ['face-pull', 3, '12–15', 60],
      ['rosca-martelo', 3, '10–12', 60],
      ['rosca-inclinada', 2, '12', 60],
    ],
  },
  {
    id: 'legs',
    nome: 'Pernas e abdômen',
    linhas: [
      ['agachamento-bulgaro', 3, '8–10', 120],
      ['elevacao-pelvica', 3, '8–12', 120],
      ['cadeira-extensora', 3, '12–15', 60],
      ['mesa-flexora', 3, '10–12', 60],
      ['panturrilha-sentado', 3, '12–15', 60],
      ['abdominal-polia', 3, '10–15', 60],
      ['prancha', 3, '40–60 s', 45],
    ],
  },
]

export const TREINO_IDS = BASE.map((t) => t.id)

const info = (id: string) => EXERCICIOS[id]!

/** Troca o que a limitação não permite, sem repetir exercício na ficha. */
function adaptar(linhas: Linha[], limitacoes: Limitacao[]): Linha[] {
  const proibido = (id: string) => info(id).evitar?.some((l) => limitacoes.includes(l)) ?? false
  const naFicha = new Set(linhas.map(([id]) => id).filter((id) => !proibido(id)))
  return linhas.flatMap((linha): Linha[] => {
    const [id, series, reps, descanso] = linha
    if (!proibido(id)) return [linha]
    const troca = info(id).trocas?.find((t) => !proibido(t) && !naFicha.has(t))
    if (!troca) return []
    naFicha.add(troca)
    const virouIsolador = info(id).composto && !info(troca).composto
    return [virouIsolador ? [troca, series, '12–15', 60] : [troca, series, reps, descanso]]
  })
}

/** Aquecimento, montagem dos aparelhos, séries e descansos. */
function segundos(linhas: Linha[]): number {
  return linhas.reduce((total, [id, series, , descanso]) => {
    const { porLado, execucao = porLado ? 80 : 40 } = info(id)
    return total + 60 + series * (execucao + descanso)
  }, 300)
}

function caberNoTempo(linhas: Linha[], minutos: Minutos): Linha[] {
  if (minutos === 75) return linhas
  const restantes = [...linhas]
  while (segundos(restantes) > minutos * 60) {
    const ultimoIsolador = restantes.findLastIndex(([id]) => !info(id).composto)
    if (ultimoIsolador < 0) break
    restantes.splice(ultimoIsolador, 1)
  }
  return restantes
}

export function gerarPlano(e: { experiencia: Experiencia; minutos: Minutos; limitacoes: Limitacao[] }): Treino[] {
  const iniciante = e.experiencia === 'iniciante'
  return BASE.map(({ id, nome, linhas }, ordem) => {
    const ajustadas = adaptar(linhas, e.limitacoes).map(
      ([ex, series, reps, descanso]): Linha => [ex, iniciante ? Math.min(series, 3) : series, reps, descanso],
    )
    const finais = caberNoTempo(ajustadas, e.minutos)
    return {
      id,
      ordem,
      nome,
      rir: iniciante ? '3' : '1–2',
      minutos: Math.round(segundos(finais) / 300) * 5,
      itens: finais.map(([exercicio, series, reps, descanso]) => ({
        exercicio,
        nome: info(exercicio).nome,
        series,
        reps,
        descanso,
        ...(info(exercicio).porLado && { porLado: true as const }),
      })),
    }
  })
}
