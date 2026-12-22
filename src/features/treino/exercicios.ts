export type Limitacao = 'ombro' | 'joelho' | 'lombar' | 'punho'

type Exercicio = {
  nome: string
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
    composto: true,
    evitar: ['ombro', 'punho'],
    trocas: ['supino-maquina', 'crucifixo-maquina'],
  },
  'supino-inclinado-halteres': {
    nome: 'Supino inclinado com halteres',
    composto: true,
    evitar: ['ombro'],
    trocas: ['supino-inclinado-maquina'],
  },
  'supino-inclinado-maquina': { nome: 'Supino inclinado máquina', composto: true },
  'supino-maquina': { nome: 'Supino máquina', composto: true },
  'crucifixo-maquina': { nome: 'Crucifixo máquina' },
  'desenvolvimento-halteres': {
    nome: 'Desenvolvimento com halteres sentado',
    composto: true,
    evitar: ['ombro'],
    trocas: ['elevacao-lateral-polia'],
  },
  'desenvolvimento-maquina': {
    nome: 'Desenvolvimento máquina',
    composto: true,
    evitar: ['ombro'],
    trocas: ['elevacao-lateral-polia'],
  },
  'elevacao-lateral-halteres': { nome: 'Elevação lateral com halteres' },
  'elevacao-lateral-polia': { nome: 'Elevação lateral na polia' },
  // Costas
  'remada-curvada': {
    nome: 'Remada curvada com barra',
    composto: true,
    evitar: ['lombar', 'punho'],
    trocas: ['remada-peito-apoiado', 'remada-baixa'],
  },
  'remada-unilateral': {
    nome: 'Remada unilateral com halter',
    composto: true,
    porLado: true,
    evitar: ['lombar'],
    trocas: ['remada-peito-apoiado'],
  },
  'remada-peito-apoiado': { nome: 'Remada com peito apoiado', composto: true },
  'remada-baixa': { nome: 'Remada baixa sentado', composto: true },
  'puxada-frontal': { nome: 'Puxada frontal', composto: true, evitar: ['punho'], trocas: ['puxada-neutra'] },
  'barra-fixa': { nome: 'Barra fixa', composto: true, evitar: ['punho'], trocas: ['puxada-neutra'] },
  'puxada-neutra': { nome: 'Puxada com pegada neutra', composto: true },
  'face-pull': { nome: 'Face pull na polia' },
  // Braços
  'rosca-direta': { nome: 'Rosca direta com barra', evitar: ['punho'], trocas: ['rosca-martelo'] },
  'rosca-martelo': { nome: 'Rosca martelo' },
  'rosca-inclinada': { nome: 'Rosca inclinada com halteres' },
  'triceps-testa': { nome: 'Tríceps testa', evitar: ['punho'], trocas: ['triceps-corda'] },
  'triceps-corda': { nome: 'Tríceps na polia com corda' },
  // Pernas
  'agachamento-livre': {
    nome: 'Agachamento livre',
    composto: true,
    evitar: ['joelho', 'lombar'],
    trocas: ['agachamento-hack', 'elevacao-pelvica'],
  },
  'agachamento-hack': { nome: 'Agachamento hack', composto: true, evitar: ['joelho'] },
  'agachamento-bulgaro': {
    nome: 'Agachamento búlgaro',
    composto: true,
    porLado: true,
    evitar: ['joelho'],
    trocas: ['cadeira-abdutora'],
  },
  'leg-press': { nome: 'Leg press 45°', composto: true },
  stiff: {
    nome: 'Stiff',
    composto: true,
    evitar: ['lombar'],
    trocas: ['elevacao-pelvica', 'cadeira-abdutora'],
  },
  'elevacao-pelvica': { nome: 'Elevação pélvica', composto: true },
  'cadeira-abdutora': { nome: 'Cadeira abdutora' },
  'gluteo-polia': { nome: 'Glúteo na polia', porLado: true },
  'cadeira-extensora': { nome: 'Cadeira extensora', evitar: ['joelho'], trocas: ['gluteo-polia'] },
  'mesa-flexora': { nome: 'Mesa flexora' },
  'panturrilha-em-pe': { nome: 'Panturrilha em pé' },
  'panturrilha-sentado': { nome: 'Panturrilha sentado' },
  // Abdômen
  'elevacao-pernas': { nome: 'Elevação de pernas' },
  'abdominal-polia': { nome: 'Abdominal na polia' },
  prancha: { nome: 'Prancha', execucao: 60 },
}
