export type Limitacao = 'ombro' | 'joelho' | 'lombar' | 'punho'

export type Preferencia = 'maquinas' | 'misto'

/**
 * O que o número da carga quer dizer. "corpo" é a barra fixa: só o peso extra.
 * "smith" é a soma das anilhas, porque o peso da barra varia entre aparelhos.
 */
export type TipoCarga = 'barra' | 'halter' | 'maquina' | 'smith' | 'corpo' | 'nenhuma'

export type Exercicio = {
  nome: string
  carga: TipoCarga
  /** Máquina carregada com anilhas, em vez de pino: dá para subir de 2,5 em 2,5 kg. */
  anilhas?: true
  /** Quantas vezes o número conta no volume: dois halteres, dois lados. O padrão é 2 no halter e 1 no resto. */
  vezes?: number
  composto?: true
  porLado?: true
  /** Segundos por série, quando não são os 40 de costume. */
  execucao?: number
  /** Limitações que tiram o exercício da ficha… */
  evitar?: Limitacao[]
  /** …e o que entra no lugar, em ordem de preferência. */
  trocas?: string[]
  /** O que faz o mesmo papel em máquina ou polia, em ordem de preferência. */
  maquinas?: string[]
}

export const EXERCICIOS: Record<string, Exercicio> = {
  // Peito e ombro
  'supino-reto': {
    nome: 'Supino reto com barra',
    carga: 'barra',
    composto: true,
    evitar: ['ombro', 'punho'],
    trocas: ['supino-maquina', 'crucifixo-maquina'],
    maquinas: ['supino-maquina', 'supino-smith'],
  },
  'supino-inclinado-halteres': {
    nome: 'Supino inclinado com halteres',
    carga: 'halter',
    composto: true,
    evitar: ['ombro'],
    trocas: ['supino-inclinado-maquina'],
    maquinas: ['supino-inclinado-maquina'],
  },
  'supino-halteres': { nome: 'Supino reto com halteres', carga: 'halter', composto: true, evitar: ['ombro'], maquinas: ['supino-maquina', 'supino-smith'] },
  'supino-inclinado-maquina': { nome: 'Supino inclinado máquina', carga: 'maquina', anilhas: true, composto: true },
  'supino-maquina': { nome: 'Supino máquina', carga: 'maquina', composto: true },
  'supino-smith': { nome: 'Supino reto no Smith', carga: 'smith', composto: true, evitar: ['ombro', 'punho'] },
  'crucifixo-maquina': { nome: 'Crucifixo máquina', carga: 'maquina' },
  'desenvolvimento-halteres': {
    nome: 'Desenvolvimento com halteres sentado',
    carga: 'halter',
    composto: true,
    evitar: ['ombro'],
    trocas: ['elevacao-lateral-polia'],
    maquinas: ['desenvolvimento-maquina'],
  },
  'desenvolvimento-maquina': {
    nome: 'Desenvolvimento máquina',
    carga: 'maquina',
    composto: true,
    evitar: ['ombro'],
    trocas: ['elevacao-lateral-polia'],
  },
  'elevacao-lateral-halteres': { nome: 'Elevação lateral com halteres', carga: 'halter', maquinas: ['elevacao-lateral-polia'] },
  'elevacao-lateral-polia': { nome: 'Elevação lateral na polia', carga: 'maquina', vezes: 2, porLado: true },
  // Costas
  'remada-curvada': {
    nome: 'Remada curvada com barra',
    carga: 'barra',
    composto: true,
    evitar: ['lombar', 'punho'],
    trocas: ['remada-peito-apoiado', 'remada-baixa'],
    maquinas: ['remada-maquina', 'remada-baixa'],
  },
  'remada-unilateral': {
    nome: 'Remada unilateral com halter',
    carga: 'halter',
    vezes: 2,
    composto: true,
    porLado: true,
    evitar: ['lombar'],
    trocas: ['remada-peito-apoiado'],
    maquinas: ['remada-maquina', 'remada-baixa'],
  },
  'remada-peito-apoiado': { nome: 'Remada com peito apoiado', carga: 'maquina', anilhas: true, composto: true },
  'remada-baixa': { nome: 'Remada baixa sentado', carga: 'maquina', composto: true },
  'remada-maquina': { nome: 'Remada máquina', carga: 'maquina', anilhas: true, composto: true },
  'puxada-frontal': { nome: 'Puxada frontal', carga: 'maquina', composto: true, evitar: ['punho'], trocas: ['puxada-neutra'] },
  'barra-fixa': { nome: 'Barra fixa', carga: 'corpo', composto: true, evitar: ['punho'], trocas: ['puxada-neutra'], maquinas: ['puxada-neutra'] },
  'puxada-neutra': { nome: 'Puxada com pegada neutra', carga: 'maquina', composto: true },
  'face-pull': { nome: 'Face pull na polia', carga: 'maquina' },
  'crucifixo-inverso': { nome: 'Crucifixo inverso na máquina', carga: 'maquina' },
  // Braços
  'rosca-direta': { nome: 'Rosca direta com barra', carga: 'barra', evitar: ['punho'], trocas: ['rosca-martelo'], maquinas: ['rosca-polia'] },
  'rosca-martelo': { nome: 'Rosca martelo', carga: 'halter', maquinas: ['rosca-martelo-polia'] },
  'rosca-inclinada': { nome: 'Rosca inclinada com halteres', carga: 'halter', maquinas: ['rosca-scott-maquina'] },
  'triceps-testa': { nome: 'Tríceps testa', carga: 'barra', evitar: ['punho'], trocas: ['triceps-corda'], maquinas: ['triceps-corda'] },
  'triceps-corda': { nome: 'Tríceps na polia com corda', carga: 'maquina' },
  'rosca-polia': { nome: 'Rosca na polia', carga: 'maquina', evitar: ['punho'], trocas: ['rosca-martelo-polia'] },
  'rosca-martelo-polia': { nome: 'Rosca martelo na polia', carga: 'maquina' },
  'rosca-scott-maquina': { nome: 'Rosca Scott na máquina', carga: 'maquina' },
  // Pernas
  'agachamento-livre': {
    nome: 'Agachamento livre',
    carga: 'barra',
    composto: true,
    evitar: ['joelho', 'lombar'],
    trocas: ['agachamento-hack', 'elevacao-pelvica'],
    maquinas: ['agachamento-hack', 'leg-press'],
  },
  'agachamento-hack': { nome: 'Agachamento hack', carga: 'maquina', anilhas: true, composto: true, evitar: ['joelho'] },
  'agachamento-bulgaro': {
    nome: 'Agachamento búlgaro',
    carga: 'halter',
    vezes: 4,
    composto: true,
    porLado: true,
    evitar: ['joelho'],
    trocas: ['cadeira-abdutora'],
    maquinas: ['leg-press'],
  },
  'leg-press': { nome: 'Leg press 45°', carga: 'maquina', anilhas: true, composto: true },
  stiff: {
    nome: 'Stiff',
    carga: 'barra',
    composto: true,
    evitar: ['lombar'],
    trocas: ['elevacao-pelvica', 'cadeira-abdutora'],
    maquinas: ['stiff-smith', 'gluteo-polia'],
  },
  'elevacao-pelvica': { nome: 'Elevação pélvica', carga: 'barra', composto: true, maquinas: ['gluteo-polia', 'cadeira-abdutora'] },
  'stiff-smith': {
    nome: 'Stiff no Smith',
    carga: 'smith',
    composto: true,
    evitar: ['lombar'],
    trocas: ['gluteo-polia', 'cadeira-abdutora'],
  },
  'cadeira-abdutora': { nome: 'Cadeira abdutora', carga: 'maquina' },
  'gluteo-polia': { nome: 'Glúteo na polia', carga: 'maquina', vezes: 2, porLado: true },
  'cadeira-extensora': { nome: 'Cadeira extensora', carga: 'maquina', evitar: ['joelho'], trocas: ['gluteo-polia', 'cadeira-abdutora'] },
  'mesa-flexora': { nome: 'Mesa flexora', carga: 'maquina' },
  'cadeira-flexora': { nome: 'Cadeira flexora', carga: 'maquina' },
  'panturrilha-em-pe': { nome: 'Panturrilha em pé', carga: 'maquina' },
  'panturrilha-sentado': { nome: 'Panturrilha sentado', carga: 'maquina', anilhas: true },
  // Abdômen
  'elevacao-pernas': { nome: 'Elevação de pernas', carga: 'nenhuma', maquinas: ['abdominal-maquina', 'abdominal-polia'] },
  'abdominal-polia': { nome: 'Abdominal na polia', carga: 'maquina' },
  'abdominal-maquina': { nome: 'Abdominal na máquina', carga: 'maquina' },
  prancha: { nome: 'Prancha', carga: 'nenhuma', execucao: 60 },
}

/** O histórico pode citar um exercício que já saiu do catálogo. */
export const info = (id: string): Exercicio => EXERCICIOS[id] ?? { nome: id, carga: 'maquina' }

export const proibido = (id: string, limitacoes: Limitacao[]): boolean =>
  info(id).evitar?.some((l) => limitacoes.includes(l)) ?? false

/** Depende de equilibrar o peso ou o corpo, sem um aparelho guiando. A prancha não tem equivalente em máquina. */
export const livre = (id: string): boolean => !['maquina', 'smith'].includes(info(id).carga) && id !== 'prancha'
