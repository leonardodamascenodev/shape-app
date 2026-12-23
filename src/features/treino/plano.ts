import { info, livre, proibido as naoPode, type Limitacao, type Preferencia } from './exercicios'

export type { Limitacao, Preferencia }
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
  /** "Refazer teste no próximo treino". Some quando a primeira série do teste é feita. */
  testar?: true
}

export type Treino = {
  id: TreinoId
  ordem: number
  nome: string
  /** Repetições que devem sobrar no fim de cada série. */
  rir: string
  minutos: number
  itens: ItemFicha[]
  /** A pessoa mexeu nela: só um pedido direto volta a mudar esta ficha. */
  editada?: true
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

/** Só máquinas e polias: as do próprio exercício, as trocas por limitação e as máquinas dessas trocas. */
function emMaquina(id: string): string[] {
  const { maquinas = [], trocas = [] } = info(id)
  return [...maquinas, ...trocas, ...trocas.flatMap((t) => info(t).maquinas ?? [])].filter((t) => !livre(t))
}

/** Troca o que a limitação não permite e, para quem prefere máquinas, os livres. Nunca repete exercício na ficha. */
function adaptar(linhas: Linha[], limitacoes: Limitacao[], preferencia: Preferencia): Linha[] {
  const proibido = (id: string) => naoPode(id, limitacoes)
  const sai = (id: string) => proibido(id) || (preferencia === 'maquinas' && livre(id))
  const naFicha = new Set(linhas.map(([id]) => id).filter((id) => !sai(id)))
  return linhas.flatMap((linha): Linha[] => {
    const [id, series, reps, descanso] = linha
    if (!sai(id)) return [linha]
    const cabe = (t: string) => !proibido(t) && !naFicha.has(t)
    let troca = preferencia === 'maquinas' ? emMaquina(id).find(cabe) : undefined
    // Sem máquina que sirva, o exercício livre continua; se nem ele pode, vale a troca livre.
    if (!troca) troca = cabe(id) ? id : info(id).trocas?.find(cabe)
    if (!troca) return []
    naFicha.add(troca)
    if (troca === id) return [linha]
    const virouIsolador = info(id).composto && !info(troca).composto
    if (!virouIsolador) return [[troca, series, reps, descanso]]
    return [[troca, series, proibido(id) ? '12–15' : reps, 60]]
  })
}

const NA_POLIA = 'elevacao-lateral-polia'
const COM_HALTERES = 'elevacao-lateral-halteres'

/** A troca por limitação no ombro pode trazer a elevação na polia para uma ficha que já tem a de halteres: fica uma só, com mais séries. */
function umaElevacaoLateral(linhas: Linha[]): Linha[] {
  const halteres = linhas.find(([id]) => id === COM_HALTERES)
  if (!halteres || !linhas.some(([id]) => id === NA_POLIA)) return linhas
  return linhas
    .filter((l) => l !== halteres)
    .map(([id, series, reps, descanso]) => [id, id === NA_POLIA ? Math.max(series, halteres[1]) : series, reps, descanso])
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

const minutosDe = (linhas: Linha[]): number => Math.round(segundos(linhas) / 300) * 5

export const minutosDaFicha = (itens: ItemFicha[]): number => minutosDe(itens.map((i) => [i.exercicio, i.series, i.reps, i.descanso]))

export const rirDe = (experiencia: Experiencia): string => (experiencia === 'iniciante' ? '3' : '1–2')

type Escolhas = { experiencia: Experiencia; minutos: Minutos; limitacoes: Limitacao[]; preferencia?: Preferencia }

/** `comBarra`: a ficha de hoje já tem a barra fixa, e ela não sai sozinha. */
export function gerarPlano(e: Escolhas, { comBarra = false } = {}): Treino[] {
  const iniciante = e.experiencia === 'iniciante'
  // Poucos iniciantes fazem 6 na barra fixa. Quem quiser troca de volta.
  const daBase = ([id, ...resto]: Linha): Linha => [id === 'barra-fixa' && iniciante && !comBarra ? 'puxada-neutra' : id, ...resto]
  return BASE.map(({ id, nome, linhas }, ordem) => {
    const ajustadas = umaElevacaoLateral(adaptar(linhas.map(daBase), e.limitacoes, e.preferencia ?? 'misto')).map(
      ([ex, series, reps, descanso]): Linha => [ex, iniciante ? Math.min(series, 3) : series, reps, descanso],
    )
    const finais = caberNoTempo(ajustadas, e.minutos)
    return {
      id,
      ordem,
      nome,
      rir: rirDe(e.experiencia),
      minutos: minutosDe(finais),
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

/**
 * Acerta uma ficha salva antes de a elevação lateral mudar. Mexe só nela: o que a pessoa trocou
 * e o resto da ficha ficam como estão. Sem nada a acertar, ou editada no app, devolve a mesma ficha.
 */
export function revisarFicha(ficha: Treino, limitacoes: Limitacao[]): Treino {
  if (ficha.editada) return ficha
  const polia = ficha.itens.find((i) => i.exercicio === NA_POLIA)
  if (!polia) return ficha
  const halteres = limitacoes.includes('ombro') ? ficha.itens.find((i) => i.exercicio === COM_HALTERES) : undefined
  if (polia.porLado && !halteres) return ficha
  const itens = ficha.itens
    .filter((i) => i !== halteres)
    .map((i) => (i === polia ? { ...i, series: Math.max(i.series, halteres?.series ?? 0), porLado: true as const } : i))
  return { ...ficha, itens, minutos: minutosDaFicha(itens) }
}
