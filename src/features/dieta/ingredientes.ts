import { MARCAS_TACO, permitido, type Marca, type Restricao } from './marcas'
import TACO from './taco.json'

export type Macros = { kcal: number; prot: number; gord: number; carbo: number }
export type Fonte = 'TACO' | 'IBGE' | 'Rótulo'

/** Valores por 100 g. */
export type Alimento = {
  /** "taco:3", "ibge:7900101" ou "meu:<número>". */
  id: string
  nome: string
  fonte: Fonte
  por100: Macros
  /** Ausente: não se sabe o que contém. */
  marcas?: readonly Marca[]
}

export const FONTES: Record<Fonte, string> = {
  TACO: 'TACO, 4ª edição (NEPA/Unicamp, 2011)',
  IBGE: 'IBGE e Ministério da Saúde, POF 2008-2009 (2011)',
  Rótulo: 'Rótulo, digitado por você',
}

type Valor = number | string | null
/** Traço e "não se aplica" contam como zero, como define a TACO. Sem valor publicado, o alimento não entra. */
const lerValor = (v: Valor): number | null => (typeof v === 'number' ? v : v === 'Tr' || v === 'NA' ? 0 : null)

const DA_TACO: Alimento[] = (TACO as unknown as [number, string, Valor, Valor, Valor, Valor][]).flatMap(([id, nome, ...valores]) => {
  const [kcal, prot, gord, carbo] = valores.map(lerValor)
  // O sal grosso só tem "não se aplica": registrar gramas dele não diz nada.
  if (kcal == null || prot == null || gord == null || carbo == null || valores[0] === 'NA') return []
  return [{ id: `taco:${id}`, nome, fonte: 'TACO' as const, por100: { kcal, prot, gord, carbo }, marcas: MARCAS_TACO.get(id) }]
})

/** Só o que a TACO não traz com valores. */
const DO_IBGE: Alimento[] = [
  { id: 'ibge:7900101', nome: 'Leite de vaca, integral', fonte: 'IBGE', por100: { kcal: 60.03, prot: 3.22, gord: 3.25, carbo: 4.52 }, marcas: ['leite'] },
  { id: 'ibge:7903702', nome: 'Leite de vaca, semidesnatado', fonte: 'IBGE', por100: { kcal: 42, prot: 3.37, gord: 0.97, carbo: 4.99 }, marcas: ['leite'] },
  { id: 'ibge:7903601', nome: 'Leite de vaca, desnatado', fonte: 'IBGE', por100: { kcal: 34.15, prot: 3.39, gord: 0.08, carbo: 4.98 }, marcas: ['leite'] },
  { id: 'ibge:6901203', nome: 'Pasta de amendoim', fonte: 'IBGE', por100: { kcal: 588, prot: 25.09, gord: 50.39, carbo: 19.56 }, marcas: ['amendoim'] },
]

export const ALIMENTOS: ReadonlyMap<string, Alimento> = new Map([...DA_TACO, ...DO_IBGE].map((a) => [a.id, a]))

/** Trocas dentro do mesmo grupo mantêm o papel do alimento no prato. */
export type Grupo = 'amido' | 'feijao' | 'proteina' | 'legume' | 'folha' | 'fruta' | 'pao' | 'leite' | 'queijo' | 'cereal' | 'amendoim' | 'gordura' | 'cafe'

export type Ingrediente = {
  alimento: string
  /** Como aparece no prato, com o estado do peso. */
  nome: string
  /** Dentro do nome de uma refeição: "mamão". */
  curto: string
  grupo: Grupo
  /** Gramas de cada passo, e o mínimo e o máximo num prato. */
  passo: number
  min: number
  max: number
  /** Medida caseira do IBGE. */
  medida?: { g: number; um: string; varios: string }
  /** Só há valor para o peso cru: dá para pesar já cozido depois de medir a panela. */
  cru?: true
  /** Aparece em "O que cozinhar" como panela à parte. */
  base?: true
  /** Pesa em mililitros. */
  ml?: true
  /** Fica fora com orçamento apertado, quando há opção. */
  caro?: true
}

const colher = (g: number, tipo = 'de sopa') => ({ g, um: `colher ${tipo}`, varios: `colheres ${tipo}` })
const unidade = (g: number, um: string, varios = `${um}s`) => ({ g, um, varios })
const concha = { g: 140, um: 'concha', varios: 'conchas' }

export const INGREDIENTES = {
  arroz: { alimento: 'taco:3', nome: 'arroz cozido', curto: 'arroz', grupo: 'amido', passo: 25, min: 75, max: 250, medida: colher(25), base: true },
  'arroz-integral': { alimento: 'taco:1', nome: 'arroz integral cozido', curto: 'arroz integral', grupo: 'amido', passo: 20, min: 80, max: 260, medida: colher(20), base: true },
  macarrao: { alimento: 'taco:40', nome: 'macarrão (peso cru)', curto: 'macarrão', grupo: 'amido', passo: 10, min: 40, max: 120, cru: true },
  batata: { alimento: 'taco:91', nome: 'batata cozida', curto: 'batata', grupo: 'amido', passo: 30, min: 90, max: 360, medida: colher(60, 'de servir') },
  mandioca: { alimento: 'taco:129', nome: 'mandioca cozida', curto: 'mandioca', grupo: 'amido', passo: 30, min: 90, max: 300, medida: colher(60, 'de servir') },
  'batata-doce': { alimento: 'taco:88', nome: 'batata-doce cozida', curto: 'batata-doce', grupo: 'amido', passo: 25, min: 100, max: 350 },
  cuscuz: { alimento: 'taco:533', nome: 'cuscuz de milho pronto', curto: 'cuscuz', grupo: 'amido', passo: 25, min: 75, max: 275 },

  feijao: { alimento: 'taco:561', nome: 'feijão cozido', curto: 'feijão', grupo: 'feijao', passo: 35, min: 70, max: 210, medida: concha, base: true },
  'feijao-preto': { alimento: 'taco:567', nome: 'feijão-preto cozido', curto: 'feijão-preto', grupo: 'feijao', passo: 35, min: 70, max: 210, medida: concha, base: true },
  fradinho: { alimento: 'taco:563', nome: 'feijão-fradinho cozido', curto: 'feijão-fradinho', grupo: 'feijao', passo: 35, min: 70, max: 245, medida: concha, base: true },
  lentilha: { alimento: 'taco:577', nome: 'lentilha cozida', curto: 'lentilha', grupo: 'feijao', passo: 40, min: 80, max: 240, medida: { ...concha, g: 160 }, base: true },
  'grao-de-bico': { alimento: 'taco:575', nome: 'grão-de-bico (peso cru)', curto: 'grão-de-bico', grupo: 'feijao', passo: 10, min: 30, max: 100, cru: true, base: true },

  frango: { alimento: 'taco:408', nome: 'peito de frango cozido e desfiado', curto: 'frango desfiado', grupo: 'proteina', passo: 10, min: 40, max: 150 },
  'frango-grelhado': { alimento: 'taco:410', nome: 'peito de frango grelhado', curto: 'frango grelhado', grupo: 'proteina', passo: 10, min: 50, max: 150 },
  sobrecoxa: { alimento: 'taco:413', nome: 'sobrecoxa sem pele assada (sem osso)', curto: 'sobrecoxa', grupo: 'proteina', passo: 10, min: 50, max: 160 },
  moida: { alimento: 'taco:326', nome: 'carne moída cozida', curto: 'carne moída', grupo: 'proteina', passo: 10, min: 50, max: 150 },
  patinho: { alimento: 'taco:377', nome: 'bife de patinho grelhado', curto: 'bife', grupo: 'proteina', passo: 10, min: 50, max: 140, caro: true },
  panela: { alimento: 'taco:371', nome: 'carne de panela cozida (músculo)', curto: 'carne de panela', grupo: 'proteina', passo: 10, min: 50, max: 150 },
  lombo: { alimento: 'taco:432', nome: 'lombo de porco assado', curto: 'lombo', grupo: 'proteina', passo: 10, min: 50, max: 140 },
  sardinha: { alimento: 'taco:319', nome: 'sardinha em óleo, de lata', curto: 'sardinha', grupo: 'proteina', passo: 10, min: 40, max: 110 },
  merluza: { alimento: 'taco:301', nome: 'filé de merluza assado', curto: 'peixe assado', grupo: 'proteina', passo: 10, min: 60, max: 180, caro: true },
  'ovo-cozido': { alimento: 'taco:488', nome: 'ovo cozido', curto: 'ovo cozido', grupo: 'proteina', passo: 45, min: 45, max: 180, medida: unidade(45, 'ovo') },
  ovo: { alimento: 'taco:489', nome: 'ovo (peso cru, sem casca)', curto: 'ovos', grupo: 'proteina', passo: 45, min: 45, max: 180, medida: unidade(45, 'ovo') },
  tofu: { alimento: 'taco:584', nome: 'tofu', curto: 'tofu', grupo: 'proteina', passo: 20, min: 80, max: 260, medida: unidade(20, 'fatia'), caro: true },

  alface: { alimento: 'taco:78', nome: 'alface crua', curto: 'alface', grupo: 'folha', passo: 20, min: 20, max: 80 },
  repolho: { alimento: 'taco:149', nome: 'repolho cru', curto: 'repolho', grupo: 'folha', passo: 25, min: 25, max: 100 },
  couve: { alimento: 'taco:115', nome: 'couve (peso cru)', curto: 'couve', grupo: 'folha', passo: 20, min: 20, max: 80 },
  tomate: { alimento: 'taco:157', nome: 'tomate cru', curto: 'tomate', grupo: 'legume', passo: 20, min: 20, max: 160 },
  'pure-tomate': { alimento: 'taco:160', nome: 'purê de tomate', curto: 'molho de tomate', grupo: 'legume', passo: 20, min: 40, max: 160 },
  cenoura: { alimento: 'taco:109', nome: 'cenoura cozida', curto: 'cenoura', grupo: 'legume', passo: 20, min: 40, max: 160 },
  abobora: { alimento: 'taco:64', nome: 'abóbora cozida', curto: 'abóbora', grupo: 'legume', passo: 20, min: 40, max: 180 },
  abobrinha: { alimento: 'taco:70', nome: 'abobrinha cozida', curto: 'abobrinha', grupo: 'legume', passo: 20, min: 40, max: 180 },
  brocolis: { alimento: 'taco:100', nome: 'brócolis cozido', curto: 'brócolis', grupo: 'legume', passo: 20, min: 40, max: 180 },
  'couve-flor': { alimento: 'taco:118', nome: 'couve-flor cozida', curto: 'couve-flor', grupo: 'legume', passo: 20, min: 40, max: 180 },
  beterraba: { alimento: 'taco:97', nome: 'beterraba cozida', curto: 'beterraba', grupo: 'legume', passo: 20, min: 40, max: 160 },
  chuchu: { alimento: 'taco:112', nome: 'chuchu cozido', curto: 'chuchu', grupo: 'legume', passo: 20, min: 40, max: 180 },

  banana: { alimento: 'taco:182', nome: 'banana-prata', curto: 'banana', grupo: 'fruta', passo: 75, min: 75, max: 150, medida: unidade(75, 'banana') },
  maca: { alimento: 'taco:222', nome: 'maçã', curto: 'maçã', grupo: 'fruta', passo: 75, min: 75, max: 150, medida: unidade(150, 'maçã') },
  mamao: { alimento: 'taco:225', nome: 'mamão', curto: 'mamão', grupo: 'fruta', passo: 50, min: 100, max: 250 },
  manga: { alimento: 'taco:231', nome: 'manga', curto: 'manga', grupo: 'fruta', passo: 70, min: 70, max: 210, medida: unidade(140, 'manga') },
  laranja: { alimento: 'taco:214', nome: 'laranja', curto: 'laranja', grupo: 'fruta', passo: 90, min: 90, max: 270, medida: unidade(180, 'laranja') },
  goiaba: { alimento: 'taco:200', nome: 'goiaba', curto: 'goiaba', grupo: 'fruta', passo: 85, min: 85, max: 170, medida: unidade(170, 'goiaba') },
  melancia: { alimento: 'taco:235', nome: 'melancia', curto: 'melancia', grupo: 'fruta', passo: 50, min: 100, max: 300 },
  abacate: { alimento: 'taco:163', nome: 'abacate', curto: 'abacate', grupo: 'amendoim', passo: 15, min: 30, max: 135, medida: colher(45) },

  pao: { alimento: 'taco:53', nome: 'pão francês', curto: 'pão', grupo: 'pao', passo: 25, min: 25, max: 100, medida: unidade(50, 'pão', 'pães') },
  'pao-integral': { alimento: 'taco:52', nome: 'pão de forma integral', curto: 'pão integral', grupo: 'pao', passo: 25, min: 25, max: 100, medida: unidade(25, 'fatia') },
  tapioca: { alimento: 'taco:551', nome: 'tapioca pronta, com manteiga', curto: 'tapioca', grupo: 'pao', passo: 10, min: 40, max: 110 },
  goma: { alimento: 'taco:124', nome: 'fécula de mandioca seca (tapioca)', curto: 'tapioca', grupo: 'pao', passo: 10, min: 30, max: 100 },

  leite: { alimento: 'ibge:7900101', nome: 'leite integral', curto: 'leite', grupo: 'leite', passo: 50, min: 100, max: 350, ml: true },
  'bebida-soja': { alimento: 'taco:582', nome: 'extrato de soja natural, líquido', curto: 'bebida de soja', grupo: 'leite', passo: 50, min: 100, max: 350, ml: true },
  iogurte: { alimento: 'taco:448', nome: 'iogurte natural', curto: 'iogurte', grupo: 'leite', passo: 85, min: 85, max: 340, medida: unidade(170, 'pote') },
  minas: { alimento: 'taco:461', nome: 'queijo minas frescal', curto: 'queijo', grupo: 'queijo', passo: 10, min: 20, max: 80, medida: unidade(45, 'fatia') },
  mussarela: { alimento: 'taco:463', nome: 'muçarela', curto: 'queijo', grupo: 'queijo', passo: 20, min: 20, max: 60, medida: unidade(20, 'fatia') },
  aveia: { alimento: 'taco:7', nome: 'aveia em flocos', curto: 'aveia', grupo: 'cereal', passo: 15, min: 15, max: 75, medida: colher(15) },
  amendoim: { alimento: 'taco:558', nome: 'amendoim torrado', curto: 'amendoim', grupo: 'amendoim', passo: 17, min: 17, max: 51, medida: colher(17) },
  'pasta-amendoim': { alimento: 'ibge:6901203', nome: 'pasta de amendoim', curto: 'pasta de amendoim', grupo: 'amendoim', passo: 5, min: 10, max: 35 },
  castanha: { alimento: 'taco:588', nome: 'castanha-de-caju torrada', curto: 'castanha-de-caju', grupo: 'amendoim', passo: 10, min: 10, max: 40, caro: true },
  oleo: { alimento: 'taco:272', nome: 'óleo de soja', curto: 'óleo', grupo: 'gordura', passo: 1, min: 2, max: 10, medida: colher(8) },
  azeite: { alimento: 'taco:260', nome: 'azeite', curto: 'azeite', grupo: 'gordura', passo: 1, min: 2, max: 12, medida: colher(8) },
  cafe: { alimento: 'taco:471', nome: 'café sem açúcar', curto: 'café', grupo: 'cafe', passo: 50, min: 50, max: 200, ml: true },
} as const satisfies Record<string, Ingrediente>

export type IngredienteId = keyof typeof INGREDIENTES
export const INGREDIENTE_IDS = Object.keys(INGREDIENTES) as IngredienteId[]
export const ingrediente = (id: IngredienteId): Ingrediente => INGREDIENTES[id]
export const ehIngrediente = (id: unknown): id is IngredienteId => typeof id === 'string' && Object.hasOwn(INGREDIENTES, id)

const ROTULOS: Partial<Record<IngredienteId, string>> = {
  minas: 'queijo minas', mussarela: 'muçarela', tapioca: 'tapioca com manteiga', goma: 'tapioca', 'pao-integral': 'pão de forma integral', ovo: 'ovos', panela: 'carne de panela', merluza: 'peixe',
}
/** Nome solto, para listas de escolha. */
export const rotulo = (id: IngredienteId): string => {
  const nome = ROTULOS[id] ?? ingrediente(id).curto
  return nome.charAt(0).toUpperCase() + nome.slice(1)
}

export function alimentoDe(id: IngredienteId): Alimento {
  return ALIMENTOS.get(INGREDIENTES[id].alimento)!
}

export type Filtro = { restricoes: readonly Restricao[]; naoComo: readonly IngredienteId[] }

export const cabe = (id: IngredienteId, { restricoes, naoComo }: Filtro): boolean =>
  !naoComo.includes(id) && permitido(alimentoDe(id).marcas, restricoes)

export function macrosDe(por100: Macros, g: number): Macros {
  return { kcal: (por100.kcal * g) / 100, prot: (por100.prot * g) / 100, gord: (por100.gord * g) / 100, carbo: (por100.carbo * g) / 100 }
}

export const ZERO: Macros = { kcal: 0, prot: 0, gord: 0, carbo: 0 }
export const somar = (lista: readonly Macros[]): Macros =>
  lista.reduce((t, m) => ({ kcal: t.kcal + m.kcal, prot: t.prot + m.prot, gord: t.gord + m.gord, carbo: t.carbo + m.carbo }), ZERO)

/** "5 colheres de sopa", "1 concha e ½". Vazio quando não há medida ou ela não ajuda. */
export function medidaCaseira(id: IngredienteId, g: number): string {
  const { medida } = ingrediente(id)
  if (!medida) return ''
  const meias = Math.round((g / medida.g) * 2)
  // Longe demais de uma medida redonda, vale só a balança.
  if (!meias || Math.abs((meias * medida.g) / 2 - g) > g * 0.2) return ''
  const inteiras = Math.floor(meias / 2)
  const meia = meias % 2 === 1
  if (!inteiras) return `½ ${medida.um}`
  return `${inteiras} ${inteiras === 1 ? medida.um : medida.varios}${meia ? ' e ½' : ''}`
}

const simples = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Todas as palavras, em qualquer ordem. O que não tem marcação não aparece para quem tem restrição. */
export function buscar(texto: string, restricoes: readonly Restricao[], proprios: readonly Alimento[] = [], limite = 40): Alimento[] {
  const palavras = simples(texto).split(/[^a-z0-9]+/).filter(Boolean)
  if (!palavras.length) return []
  return [...proprios, ...ALIMENTOS.values()]
    .filter((a) => permitido(a.marcas, restricoes) && palavras.every((p) => simples(a.nome).includes(p)))
    .sort((a, b) => Number(simples(b.nome).startsWith(palavras[0]!)) - Number(simples(a.nome).startsWith(palavras[0]!)))
    .slice(0, limite)
}
