export type Limitacao = 'ombro' | 'joelho' | 'lombar' | 'punho'

/** O que o número da carga quer dizer. "corpo" é a barra fixa: só o peso extra. */
export type TipoCarga = 'barra' | 'halter' | 'maquina' | 'corpo' | 'nenhuma'

export type Exercicio = {
  nome: string
  carga: TipoCarga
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
}

export const EXERCICIOS: Record<string, Exercicio> = {
  // Peito e ombro
  'supino-reto': {
    nome: 'Supino reto com barra',
    carga: 'barra',
    composto: true,
    evitar: ['ombro', 'punho'],
    trocas: ['supino-maquina', 'crucifixo-maquina'],
  },
  'supino-inclinado-halteres': {
    nome: 'Supino inclinado com halteres',
    carga: 'halter',
    composto: true,
    evitar: ['ombro'],
    trocas: ['supino-inclinado-maquina'],
  },
  'supino-halteres': { nome: 'Supino reto com halteres', carga: 'halter', composto: true, evitar: ['ombro'] },
  'supino-inclinado-maquina': { nome: 'Supino inclinado máquina', carga: 'maquina', composto: true },
  'supino-maquina': { nome: 'Supino máquina', carga: 'maquina', composto: true },
  'crucifixo-maquina': { nome: 'Crucifixo máquina', carga: 'maquina' },
  'desenvolvimento-halteres': {
    nome: 'Desenvolvimento com halteres sentado',
    carga: 'halter',
    composto: true,
    evitar: ['ombro'],
    trocas: ['elevacao-lateral-polia'],
  },
  'desenvolvimento-maquina': {
    nome: 'Desenvolvimento máquina',
    carga: 'maquina',
    composto: true,
    evitar: ['ombro'],
    trocas: ['elevacao-lateral-polia'],
  },
  'elevacao-lateral-halteres': { nome: 'Elevação lateral com halteres', carga: 'halter' },
  'elevacao-lateral-polia': { nome: 'Elevação lateral na polia', carga: 'maquina' },
  // Costas
  'remada-curvada': {
    nome: 'Remada curvada com barra',
    carga: 'barra',
    composto: true,
    evitar: ['lombar', 'punho'],
    trocas: ['remada-peito-apoiado', 'remada-baixa'],
  },
  'remada-unilateral': {
    nome: 'Remada unilateral com halter',
    carga: 'halter',
    vezes: 2,
    composto: true,
    porLado: true,
    evitar: ['lombar'],
    trocas: ['remada-peito-apoiado'],
  },
  'remada-peito-apoiado': { nome: 'Remada com peito apoiado', carga: 'maquina', composto: true },
  'remada-baixa': { nome: 'Remada baixa sentado', carga: 'maquina', composto: true },
  'puxada-frontal': { nome: 'Puxada frontal', carga: 'maquina', composto: true, evitar: ['punho'], trocas: ['puxada-neutra'] },
  'barra-fixa': { nome: 'Barra fixa', carga: 'corpo', composto: true, evitar: ['punho'], trocas: ['puxada-neutra'] },
  'puxada-neutra': { nome: 'Puxada com pegada neutra', carga: 'maquina', composto: true },
  'face-pull': { nome: 'Face pull na polia', carga: 'maquina' },
  'crucifixo-inverso': { nome: 'Crucifixo inverso na máquina', carga: 'maquina' },
  // Braços
  'rosca-direta': { nome: 'Rosca direta com barra', carga: 'barra', evitar: ['punho'], trocas: ['rosca-martelo'] },
  'rosca-martelo': { nome: 'Rosca martelo', carga: 'halter' },
  'rosca-inclinada': { nome: 'Rosca inclinada com halteres', carga: 'halter' },
  'triceps-testa': { nome: 'Tríceps testa', carga: 'barra', evitar: ['punho'], trocas: ['triceps-corda'] },
  'triceps-corda': { nome: 'Tríceps na polia com corda', carga: 'maquina' },
  // Pernas
  'agachamento-livre': {
    nome: 'Agachamento livre',
    carga: 'barra',
    composto: true,
    evitar: ['joelho', 'lombar'],
    trocas: ['agachamento-hack', 'elevacao-pelvica'],
  },
  'agachamento-hack': { nome: 'Agachamento hack', carga: 'maquina', composto: true, evitar: ['joelho'] },
  'agachamento-bulgaro': {
    nome: 'Agachamento búlgaro',
    carga: 'halter',
    vezes: 4,
    composto: true,
    porLado: true,
    evitar: ['joelho'],
    trocas: ['cadeira-abdutora'],
  },
  'leg-press': { nome: 'Leg press 45°', carga: 'maquina', composto: true },
  stiff: {
    nome: 'Stiff',
    carga: 'barra',
    composto: true,
    evitar: ['lombar'],
    trocas: ['elevacao-pelvica', 'cadeira-abdutora'],
  },
  'elevacao-pelvica': { nome: 'Elevação pélvica', carga: 'barra', composto: true },
  'cadeira-abdutora': { nome: 'Cadeira abdutora', carga: 'maquina' },
  'gluteo-polia': { nome: 'Glúteo na polia', carga: 'maquina', vezes: 2, porLado: true },
  'cadeira-extensora': { nome: 'Cadeira extensora', carga: 'maquina', evitar: ['joelho'], trocas: ['gluteo-polia'] },
  'mesa-flexora': { nome: 'Mesa flexora', carga: 'maquina' },
  'cadeira-flexora': { nome: 'Cadeira flexora', carga: 'maquina' },
  'panturrilha-em-pe': { nome: 'Panturrilha em pé', carga: 'maquina' },
  'panturrilha-sentado': { nome: 'Panturrilha sentado', carga: 'maquina' },
  // Abdômen
  'elevacao-pernas': { nome: 'Elevação de pernas', carga: 'nenhuma' },
  'abdominal-polia': { nome: 'Abdominal na polia', carga: 'maquina' },
  prancha: { nome: 'Prancha', carga: 'nenhuma', execucao: 60 },
}

/** O histórico pode citar um exercício que já saiu do catálogo. */
export const info = (id: string): Exercicio => EXERCICIOS[id] ?? { nome: id, carga: 'maquina' }

export const proibido = (id: string, limitacoes: Limitacao[]): boolean =>
  info(id).evitar?.some((l) => limitacoes.includes(l)) ?? false
