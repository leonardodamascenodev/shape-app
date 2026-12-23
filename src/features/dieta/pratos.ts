import { alimentoDe, cabe, ehIngrediente, ingrediente, type Filtro, type IngredienteId } from './ingredientes'
import type { Marca } from './marcas'

export type TipoPrato = 'cafe' | 'principal' | 'lanche' | 'ceia'

/** Uma panela: serve vários pratos. */
export const PREPAROS = {
  frango: { nome: 'Frango cozido e desfiado', ingrediente: 'frango', congela: true },
  grelhado: { nome: 'Peito de frango grelhado', ingrediente: 'frango-grelhado', congela: true },
  sobrecoxa: { nome: 'Sobrecoxa assada', ingrediente: 'sobrecoxa', congela: true },
  moida: { nome: 'Carne moída refogada', ingrediente: 'moida', congela: true },
  panela: { nome: 'Carne de panela', ingrediente: 'panela', congela: true },
  lombo: { nome: 'Lombo de porco assado', ingrediente: 'lombo', congela: true },
  ovos: { nome: 'Ovos cozidos', ingrediente: 'ovo-cozido', congela: false },
  sardinha: { nome: 'Sardinha com tomate', ingrediente: 'sardinha', congela: false },
  peixe: { nome: 'Peixe assado', ingrediente: 'merluza', congela: false },
  grao: { nome: 'Grão-de-bico refogado', ingrediente: 'grao-de-bico', congela: true },
  lentilha: { nome: 'Lentilha ensopada', ingrediente: 'lentilha', congela: true },
  tofu: { nome: 'Tofu dourado', ingrediente: 'tofu', congela: false },
  // Feitos na hora: não viram sobra.
  'ovos-na-hora': { nome: 'Ovos na frigideira', ingrediente: 'ovo', congela: false, naHora: true },
  bife: { nome: 'Bife grelhado', ingrediente: 'patinho', congela: false, naHora: true },
} as const satisfies Record<string, { nome: string; ingrediente: IngredienteId; congela: boolean; naHora?: true }>
export type PreparoId = keyof typeof PREPAROS

export type ItemPrato = {
  /** O primeiro que a pessoa pode comer. */
  de: IngredienteId[]
  g: number
  min?: number
  max?: number
  /** Sem opção permitida, o prato segue sem ele. */
  opcional?: true
  fixo?: true
}

export type Prato = {
  id: string
  tipo: TipoPrato
  /** {0} é o nome curto do primeiro item, e assim por diante. */
  nome: string
  itens: ItemPrato[]
  preparo?: PreparoId
  /** Tempo de quem cozinha tudo do zero. */
  minutos: number
  /** Só pode citar pelo nome o que é essencial; o resto usa {n} ou fica de fora: a lista muda com as restrições. */
  passos: string[]
  /** [a, b, vezes]: o item `a` pesa pelo menos `vezes` o item `b`. */
  proporcoes?: [number, number, number][]
  /** Só entra quando as restrições deixam poucas opções. */
  reserva?: true
}

const i = (de: IngredienteId | IngredienteId[], g: number, extra: Omit<ItemPrato, 'de' | 'g'> = {}): ItemPrato => ({ de: [de].flat(), g, ...extra })
const FIXO = { fixo: true } as const
const LEITE: IngredienteId[] = ['leite', 'bebida-soja']
const GORDURA: IngredienteId[] = ['oleo', 'azeite']
const leite = (g = 200, extra = {}) => i(LEITE, g, { min: 150, max: 300, ...extra })
const cafe = i('cafe', 50, { ...FIXO, opcional: true })
const gordura = (g = 4) => i(GORDURA, g, { opcional: true })
const azeite = (g = 5) => i(['azeite', 'oleo'], g, { opcional: true })
const arroz = (g = 150) => i(['arroz', 'arroz-integral'], g)
const feijao = (g = 140) => i(['feijao', 'feijao-preto', 'fradinho'], g)
const verde = (g = 40) => i(['alface', 'repolho', 'couve'], g, { ...FIXO, opcional: true })
const tomate = (g = 80) => i(['tomate', 'cenoura', 'beterraba'], g, { ...FIXO, opcional: true })
const legume = (de: IngredienteId[], g = 80) => i([...de, 'cenoura', 'chuchu', 'abobora'], g, FIXO)

const REFOGAR = 'Refogue alho e cebola.'
const SERVIR = 'Monte o prato com os gramas acima.'
const SALADA = 'Tempere a salada com limão e pouco sal.'

export const PRATOS: Prato[] = [
  // ---- Café da manhã ----
  { id: 'cafe-pao-ovos', tipo: 'cafe', minutos: 10, nome: 'Pão com ovos mexidos e {5}', itens: [i('pao', 50), i('ovo', 90, { max: 135 }), gordura(3), leite(200, { opcional: true }), cafe, i(['mamao', 'banana', 'melancia'], 150)], passos: ['Bata os ovos e mexa em fogo baixo.', 'Recheie o pão.', 'Sirva com o resto da lista.'] },
  { id: 'cafe-cuscuz-ovos', tipo: 'cafe', minutos: 15, nome: 'Cuscuz com ovos e {4}', itens: [i('cuscuz', 150), i('ovo', 90, { max: 135 }), gordura(3), leite(200, { opcional: true }), i(['banana', 'mamao', 'melancia'], 75)], passos: ['Hidrate os flocos de milho com água e sal e cozinhe no vapor.', 'Mexa os ovos em fogo baixo.', 'Sirva com o resto da lista.'] },
  { id: 'cafe-tapioca-queijo', tipo: 'cafe', minutos: 10, nome: 'Tapioca com queijo e {4}', itens: [i('tapioca', 60), i(['minas', 'mussarela'], 40), leite(), cafe, i(['banana', 'mamao', 'maca'], 75)], passos: ['Espalhe a goma na frigideira quente e deixe firmar.', 'Recheie com o queijo e dobre.', 'Sirva com o resto da lista.'] },
  { id: 'cafe-mingau', tipo: 'cafe', minutos: 10, nome: 'Mingau de aveia com {2}', itens: [i('aveia', 45, { min: 30 }), leite(250, { min: 200 }), i(['banana', 'maca', 'mamao'], 75), i(['amendoim', 'castanha'], 17, { opcional: true })], passos: ['Cozinhe a aveia com {1}, mexendo, por 5 minutos.', 'Cubra com a fruta e o que mais houver na lista.'] },
  { id: 'cafe-pao-queijo', tipo: 'cafe', minutos: 5, nome: 'Pão com queijo e {4}', itens: [i(['pao-integral', 'pao'], 50, { min: 50 }), i(['mussarela', 'minas'], 40), leite(), cafe, i(['maca', 'mamao', 'banana'], 150)], passos: ['Monte o pão com o queijo e toste, se quiser.', 'Sirva com o resto da lista.'] },
  { id: 'cafe-vitamina-ovo', tipo: 'cafe', minutos: 10, nome: 'Vitamina de {1} e pão com ovo', itens: [leite(), i(['banana', 'mamao', 'maca'], 75), i('aveia', 15, { max: 45 }), i('pao', 50), i('ovo-cozido', 45, { max: 135 })], passos: ['Bata {0}, {1} e aveia.', 'Cozinhe os ovos por 10 minutos.', 'Recheie o pão com os ovos.'] },
  { id: 'cafe-cuscuz-queijo', tipo: 'cafe', minutos: 15, nome: 'Cuscuz com queijo e {3}', itens: [i('cuscuz', 150), i(['minas', 'mussarela'], 50), leite(), i(['manga', 'mamao', 'banana'], 140)], passos: ['Hidrate os flocos de milho com água e sal e cozinhe no vapor.', 'Cubra com o queijo ainda quente.', 'Sirva com o resto da lista.'] },
  { id: 'cafe-iogurte', tipo: 'cafe', minutos: 5, nome: 'Iogurte com aveia e {2}', itens: [i('iogurte', 255, { min: 170 }), i('aveia', 45, { max: 60 }), i(['banana', 'manga', 'mamao'], 75), i(['amendoim', 'castanha'], 17, { opcional: true })], passos: ['Pique a fruta.', 'Misture tudo na tigela.'] },
  { id: 'cafe-mandioca-ovos', tipo: 'cafe', minutos: 30, nome: 'Mandioca com ovos e {5}', itens: [i(['mandioca', 'batata-doce'], 150), i('ovo', 90, { max: 135 }), gordura(3), leite(200, { opcional: true }), cafe, i(['laranja', 'mamao', 'banana'], 180)], passos: ['Cozinhe {0} até ficar no ponto. Pode ser na véspera.', 'Mexa os ovos em fogo baixo.', 'Sirva com o resto da lista.'] },
  { id: 'cafe-pao-pasta', tipo: 'cafe', minutos: 5, nome: 'Pão com pasta de amendoim e {2}', itens: [i('pao', 50, { min: 50 }), i('pasta-amendoim', 20), i(['banana', 'maca', 'mamao'], 75), leite(200, { opcional: true }), cafe], passos: ['Passe a pasta no pão.', 'Cubra com a fruta em rodelas, ou coma à parte.'] },
  { id: 'cafe-tapioca-ovo', tipo: 'cafe', minutos: 10, nome: 'Tapioca com ovo e {3}', itens: [i('goma', 50), i('ovo', 90, { max: 135 }), gordura(3), i(['mamao', 'banana', 'laranja'], 150), cafe], passos: ['Umedeça a fécula com água, peneire e firme na frigideira.', 'Faça os ovos e recheie.', 'Na goma já pronta, use os gramas do rótulo.'] },
  { id: 'cafe-cuscuz-abacate', reserva: true, tipo: 'cafe', minutos: 15, nome: 'Cuscuz com abacate e {2}', itens: [i(['cuscuz', 'batata-doce'], 175), i(['abacate', 'castanha'], 75, { min: 30, opcional: true }), i(['banana', 'mamao', 'laranja'], 75), leite(200, { opcional: true }), cafe], passos: ['Cozinhe {0}.', 'Cubra com o resto da lista.', 'Sirva com a fruta.'] },

  // ---- Almoço e jantar ----
  { id: 'frango-lentilha', tipo: 'principal', preparo: 'frango', minutos: 40, nome: 'Arroz, lentilha, frango desfiado e {3}', itens: [arroz(), i('lentilha', 160), i('frango', 100), legume(['abobrinha'], 100), azeite()], proporcoes: [[0, 2, 1]], passos: ['Cozinhe o frango com cebola e desfie.', 'Cozinhe a lentilha por 25 minutos.', SERVIR] },
  { id: 'frango-cuscuz', tipo: 'principal', preparo: 'frango', minutos: 40, nome: 'Cuscuz com frango, {2} e salada', itens: [i('cuscuz', 175), i('frango', 100), feijao(), verde(), tomate(), azeite()], proporcoes: [[0, 1, 1.4]], passos: ['Cozinhe o frango com cebola e desfie.', 'Cozinhe o cuscuz no vapor.', `${SALADA}`] },
  { id: 'galinhada', tipo: 'principal', preparo: 'frango', minutos: 45, nome: 'Galinhada com {2} e {4}', itens: [arroz(175), i('frango', 100), legume(['cenoura']), tomate(), feijao(), azeite()], proporcoes: [[0, 1, 1.5]], passos: [REFOGAR, 'Junte o frango, o arroz e os legumes e cozinhe até secar.', 'Com sobras: misture tudo pronto na panela por 5 minutos.'] },
  { id: 'frango-arroz-feijao', tipo: 'principal', preparo: 'frango', minutos: 40, nome: 'Arroz, {1}, frango desfiado e salada', itens: [arroz(), feijao(), i('frango', 100), verde(), tomate(), azeite()], proporcoes: [[0, 2, 1.1]], passos: ['Cozinhe o frango com cebola e desfie.', 'Refogue com tomate e cheiro-verde.', SALADA] },

  { id: 'grelhado-arroz-feijao', tipo: 'principal', preparo: 'grelhado', minutos: 25, nome: 'Arroz, {1}, frango grelhado e salada', itens: [arroz(), feijao(), i('frango-grelhado', 100), verde(), tomate(), azeite()], proporcoes: [[0, 2, 1.1]], passos: ['Tempere o frango com alho e limão.', 'Grelhe por 5 minutos de cada lado.', SALADA] },
  { id: 'grelhado-macarrao', tipo: 'principal', preparo: 'grelhado', minutos: 25, nome: 'Macarrão com frango e {2}', itens: [i('macarrao', 80), i('frango-grelhado', 100), legume(['brocolis'], 100), tomate(), azeite(6)], proporcoes: [[0, 1, 0.6]], passos: ['Cozinhe o macarrão.', 'Grelhe o frango e corte em tiras.', 'Misture com os legumes.'] },

  { id: 'sobrecoxa-batata', tipo: 'principal', preparo: 'sobrecoxa', minutos: 50, nome: 'Sobrecoxa assada com batata, {2} e {3}', itens: [i(['batata', 'mandioca'], 240), i('sobrecoxa', 100), feijao(), legume(['brocolis'])], proporcoes: [[0, 1, 1.5]], passos: ['Tempere a sobrecoxa com alho e limão.', 'Asse com {0} por 45 minutos, a 200 °C.', SERVIR] },
  { id: 'sobrecoxa-arroz', tipo: 'principal', preparo: 'sobrecoxa', minutos: 50, nome: 'Arroz, {1}, sobrecoxa assada e salada', itens: [arroz(), feijao(), i('sobrecoxa', 100), verde(), tomate()], proporcoes: [[0, 2, 1.1]], passos: ['Tempere a sobrecoxa com alho e limão.', 'Asse por 45 minutos, a 200 °C.', SALADA] },

  { id: 'moida-arroz-feijao', tipo: 'principal', preparo: 'moida', minutos: 25, nome: 'Arroz, {1}, carne moída com {3} e salada', itens: [arroz(), feijao(), i('moida', 100), legume(['cenoura']), verde(), tomate()], proporcoes: [[0, 2, 1.1]], passos: ['Refogue a carne moída com alho e cebola até secar a água.', 'Junte {3} em pedaços pequenos.', SALADA] },
  { id: 'bolonhesa', tipo: 'principal', preparo: 'moida', minutos: 25, nome: 'Macarrão à bolonhesa e salada', itens: [i('macarrao', 80), i('moida', 100), i(['pure-tomate', 'tomate'], 80, FIXO), verde(), tomate()], proporcoes: [[0, 1, 0.6]], passos: ['Refogue a carne moída com alho e cebola.', 'Junte o molho de tomate e cozinhe por 10 minutos.', 'Sirva sobre o macarrão, com a salada.'] },
  { id: 'escondidinho', tipo: 'principal', preparo: 'moida', minutos: 40, nome: 'Escondidinho de {0} com carne moída e salada', itens: [i(['mandioca', 'batata'], 240), i('moida', 100), verde(60), tomate(100)], proporcoes: [[0, 1, 1.8]], passos: ['Cozinhe e amasse {0} com sal.', 'Refogue a carne moída e cubra com o purê.', 'Leve ao forno por 10 minutos, se quiser dourar.'] },
  { id: 'moida-abobora', tipo: 'principal', preparo: 'moida', minutos: 30, nome: 'Arroz, {1}, carne moída e {3}', itens: [arroz(), feijao(), i('moida', 100), legume(['abobora'], 120), verde()], proporcoes: [[0, 2, 1.1]], passos: ['Refogue a carne moída com alho e cebola.', 'Cozinhe {3} em pedaços até ficar no ponto.', SERVIR] },

  { id: 'panela-batata', tipo: 'principal', preparo: 'panela', minutos: 60, nome: 'Carne de panela com {0} e {2}, e arroz', itens: [i(['batata', 'mandioca'], 150), i('panela', 100), legume(['cenoura']), arroz(100), verde()], proporcoes: [[0, 1, 0.9], [3, 1, 0.75]], passos: ['Doure a carne em cubos com alho e cebola.', 'Cozinhe na pressão por 35 minutos.', 'Junte {0} e {2} e cozinhe até ficar macio.'] },
  { id: 'panela-couve', tipo: 'principal', preparo: 'panela', minutos: 50, nome: 'Arroz, {1}, carne de panela e {3}', itens: [arroz(), feijao(), i('panela', 100), i(['couve', 'repolho', 'brocolis'], 60, FIXO), gordura(4)], proporcoes: [[0, 2, 1.1]], passos: ['Doure a carne em cubos e cozinhe na pressão por 35 minutos.', 'Refogue {3} em tiras finas.', SERVIR] },

  { id: 'lombo-couve', tipo: 'principal', preparo: 'lombo', minutos: 60, nome: 'Arroz, {1}, lombo assado e {3}', itens: [arroz(), feijao(), i('lombo', 100), i(['couve', 'repolho', 'brocolis'], 60, FIXO), gordura(4)], proporcoes: [[0, 2, 1.1]], passos: ['Tempere o lombo com alho e limão.', 'Asse por 50 minutos, a 200 °C, e fatie.', 'Refogue {3} em tiras finas.'] },
  { id: 'lombo-batata', tipo: 'principal', preparo: 'lombo', minutos: 60, nome: 'Lombo assado com {0}, {2} e salada', itens: [i(['batata', 'mandioca'], 240), i('lombo', 100), i(['feijao-preto', 'feijao'], 140), i(['repolho', 'alface'], 50, FIXO), tomate(), azeite(4)], proporcoes: [[0, 1, 1.5]], passos: ['Tempere o lombo com alho e limão.', 'Asse com {0} por 50 minutos, a 200 °C.', SALADA] },

  { id: 'baiao', tipo: 'principal', preparo: 'ovos', minutos: 30, nome: 'Baião de dois com ovo e {4}', itens: [arroz(), i(['fradinho', 'feijao'], 175), i(['minas', 'mussarela'], 40, { opcional: true }), i('ovo-cozido', 90), i(['couve', 'repolho', 'brocolis'], 60, FIXO), gordura(3)], proporcoes: [[0, 3, 1]], passos: ['Refogue o arroz com o feijão já cozido.', 'Junte o resto da lista fora do fogo.', 'Sirva com os ovos cozidos e a couve refogada.'] },
  { id: 'lentilha-ovos', tipo: 'principal', preparo: 'ovos', minutos: 35, nome: 'Arroz, lentilha, ovos cozidos e {3}', itens: [arroz(), i('lentilha', 160), i('ovo-cozido', 90, { min: 90, max: 135 }), legume(['cenoura']), i(['repolho', 'alface'], 50, { ...FIXO, opcional: true }), azeite()], proporcoes: [[0, 2, 1]], passos: ['Cozinhe a lentilha por 25 minutos.', 'Cozinhe os ovos por 10 minutos.', SERVIR] },
  { id: 'ovos-beterraba', tipo: 'principal', preparo: 'ovos', minutos: 30, nome: 'Arroz, {1}, ovos cozidos e {3}', itens: [arroz(), feijao(175), i('ovo-cozido', 90, { min: 90, max: 135 }), legume(['beterraba'], 100), verde(), azeite()], proporcoes: [[0, 2, 1]], passos: ['Cozinhe os ovos por 10 minutos.', 'Cozinhe {3} em cubos.', SALADA] },

  { id: 'macarrao-sardinha', tipo: 'principal', preparo: 'sardinha', minutos: 20, nome: 'Macarrão com sardinha e tomate', itens: [i('macarrao', 80), i('sardinha', 80), i(['pure-tomate', 'tomate'], 80, FIXO), verde(), tomate()], proporcoes: [[0, 1, 0.8]], passos: ['Refogue o tomate com alho e cebola.', 'Junte a sardinha escorrida e aqueça.', 'Misture ao macarrão.'] },
  { id: 'arroz-sardinha', tipo: 'principal', preparo: 'sardinha', minutos: 15, nome: 'Arroz, {1}, sardinha com tomate e salada', itens: [arroz(), feijao(), i('sardinha', 80), tomate(100), verde()], proporcoes: [[0, 2, 1.2]], passos: ['Refogue o tomate com alho e cebola.', 'Junte a sardinha escorrida e aqueça.', SALADA] },

  { id: 'peixe-arroz', tipo: 'principal', preparo: 'peixe', minutos: 30, nome: 'Peixe assado, arroz, {2} e {3}', itens: [arroz(), i('merluza', 130), i(['feijao-preto', 'feijao'], 140), legume(['couve-flor'], 100), azeite(6)], proporcoes: [[0, 1, 1]], passos: ['Tempere o filé com limão e sal.', 'Asse por 20 minutos, a 200 °C.', SERVIR] },
  { id: 'peixe-batata', tipo: 'principal', preparo: 'peixe', minutos: 35, nome: 'Peixe assado com {0} e {2}', itens: [i(['batata', 'mandioca'], 270), i('merluza', 130), legume(['brocolis'], 100), tomate(), azeite(8)], proporcoes: [[0, 1, 1.4]], passos: ['Forre a assadeira com {0}, já no ponto, e os legumes.', 'Ponha o peixe por cima e regue com {4}.', 'Asse por 20 minutos, a 200 °C.'] },

  { id: 'grao-arroz', tipo: 'principal', preparo: 'grao', minutos: 45, nome: 'Arroz, grão-de-bico, {2} e {3}', itens: [arroz(), i('grao-de-bico', 60), legume(['cenoura']), i(['brocolis', 'abobrinha', 'chuchu'], 80, { ...FIXO, opcional: true }), azeite(8)], passos: ['Deixe o grão de molho na véspera e cozinhe na pressão por 25 minutos.', REFOGAR, 'Junte o grão e os legumes.'] },
  { id: 'grao-cuscuz', tipo: 'principal', preparo: 'grao', minutos: 45, nome: 'Cuscuz com grão-de-bico e {2}', itens: [i('cuscuz', 200), i('grao-de-bico', 60), legume(['abobora'], 120), tomate(), azeite(8)], passos: ['Deixe o grão de molho na véspera e cozinhe na pressão por 25 minutos.', 'Refogue o grão com {2}.', 'Sirva sobre o cuscuz.'] },
  { id: 'lentilha-macarrao', tipo: 'principal', preparo: 'lentilha', minutos: 35, nome: 'Macarrão com molho de lentilha e salada', itens: [i('macarrao', 80), i('lentilha', 200), i(['pure-tomate', 'tomate'], 80, FIXO), verde(), tomate(), azeite(6)], passos: ['Cozinhe a lentilha por 25 minutos.', 'Junte o molho de tomate e deixe encorpar.', 'Sirva sobre o macarrão.'] },
  { id: 'lentilha-arroz', tipo: 'principal', preparo: 'lentilha', minutos: 35, nome: 'Arroz com lentilha, {2} e {3}', itens: [arroz(175), i('lentilha', 200), legume(['abobora'], 120), i(['couve', 'repolho', 'alface'], 60, { ...FIXO, opcional: true }), azeite(8)], passos: ['Cozinhe a lentilha por 25 minutos.', 'Cozinhe {2} em cubos.', SERVIR] },
  { id: 'tofu-arroz', reserva: true, tipo: 'principal', preparo: 'tofu', minutos: 25, nome: 'Arroz, {1}, tofu dourado e {3}', itens: [arroz(), feijao(175), i('tofu', 180), legume(['brocolis'], 100), gordura(6)], passos: ['Seque o tofu, corte em cubos e tempere.', 'Doure na frigideira por 8 minutos.', SERVIR] },
  { id: 'tofu-macarrao', reserva: true, tipo: 'principal', preparo: 'tofu', minutos: 25, nome: 'Macarrão com tofu e {3}', itens: [i('macarrao', 90), i('tofu', 180), i(['pure-tomate', 'tomate'], 80, FIXO), legume(['abobrinha'], 100), gordura(6)], passos: ['Doure o tofu em cubos por 8 minutos.', 'Refogue {3} e junte o molho.', 'Misture ao macarrão.'] },

  { id: 'ovos-couve', tipo: 'principal', preparo: 'ovos-na-hora', minutos: 15, nome: 'Arroz, {1}, ovos fritos e {3}', itens: [arroz(), feijao(175), i('ovo', 90, { min: 90, max: 135 }), i(['couve', 'repolho', 'brocolis'], 60, FIXO), tomate(), gordura(5)], proporcoes: [[0, 2, 1]], passos: ['Refogue {3} em tiras finas.', 'Frite os ovos com pouca gordura.', SERVIR] },
  { id: 'omelete', tipo: 'principal', preparo: 'ovos-na-hora', minutos: 15, nome: 'Omelete de queijo, arroz, {3} e salada', itens: [arroz(), i('ovo', 135, { min: 90, max: 180 }), i(['mussarela', 'minas'], 20), feijao(), verde(), tomate(), gordura(3)], proporcoes: [[0, 1, 0.8]], passos: ['Bata os ovos com sal.', 'Doure em fogo baixo, recheie com o queijo e dobre.', SALADA] },
  { id: 'bife', tipo: 'principal', preparo: 'bife', minutos: 20, nome: 'Bife, arroz, {1} e salada', itens: [arroz(), feijao(), i('patinho', 100), verde(), tomate(), azeite()], proporcoes: [[0, 2, 1.1]], passos: ['Tempere o bife com alho e sal.', 'Grelhe por 3 minutos de cada lado, em fogo alto.', SALADA] },

  // ---- Lanches ----
  { id: 'lanche-iogurte-banana', tipo: 'lanche', minutos: 5, nome: 'Iogurte com {1} e aveia', itens: [i('iogurte', 170, { min: 170 }), i(['banana', 'mamao', 'maca'], 75), i('aveia', 30, { max: 60 })], passos: ['Pique a fruta.', 'Misture tudo.'] },
  { id: 'lanche-pao-queijo', tipo: 'lanche', minutos: 5, nome: 'Pão com queijo e {2}', itens: [i('pao', 50), i(['minas', 'mussarela'], 40, { max: 60 }), i(['laranja', 'maca', 'mamao'], 180)], passos: ['Recheie o pão.', 'Coma com a fruta.'] },
  { id: 'lanche-vitamina', tipo: 'lanche', minutos: 5, nome: 'Vitamina de {1} com aveia', itens: [leite(250), i(['mamao', 'banana', 'manga'], 150), i('aveia', 30, { max: 60 })], passos: ['Bata tudo no liquidificador.'] },
  { id: 'lanche-sanduiche-frango', tipo: 'lanche', minutos: 10, preparo: 'frango', nome: 'Sanduíche de frango e {3}', itens: [i(['pao-integral', 'pao'], 50, { min: 50 }), i('frango', 60, { max: 100 }), i('tomate', 40, { ...FIXO, opcional: true }), i(['banana', 'maca', 'laranja'], 75)], passos: ['Use o frango desfiado já pronto.', 'Monte o pão com o tomate.', 'Coma com a fruta.'] },
  { id: 'lanche-sanduiche-sardinha', tipo: 'lanche', minutos: 5, nome: 'Sanduíche de sardinha e {3}', itens: [i(['pao-integral', 'pao'], 50, { min: 50 }), i('sardinha', 50, { max: 80 }), i('tomate', 40, { ...FIXO, opcional: true }), i(['maca', 'laranja', 'banana'], 150)], passos: ['Amasse a sardinha escorrida com limão.', 'Monte o pão com o tomate.', 'Coma com a fruta.'] },
  { id: 'lanche-ovos-pao', tipo: 'lanche', minutos: 12, nome: 'Pão com ovos cozidos e {2}', itens: [i('pao', 50), i('ovo-cozido', 90, { max: 135 }), i(['banana', 'laranja', 'maca'], 75)], passos: ['Cozinhe os ovos por 10 minutos.', 'Recheie o pão.', 'Coma com a fruta.'] },
  { id: 'lanche-banana-amendoim', tipo: 'lanche', minutos: 1, nome: '{0} e {1}', itens: [i(['banana', 'maca', 'manga'], 150), i(['amendoim', 'castanha'], 34)], passos: ['Não precisa preparar: dá para levar na mochila.'] },
  { id: 'lanche-iogurte-manga', tipo: 'lanche', minutos: 5, nome: 'Iogurte com {1} e {2}', itens: [i('iogurte', 170, { min: 170 }), i(['manga', 'mamao', 'banana'], 140), i(['amendoim', 'castanha', 'aveia'], 17, { max: 34 })], passos: ['Pique a fruta.', 'Misture tudo.'] },
  { id: 'lanche-batata-doce', tipo: 'lanche', minutos: 25, preparo: 'frango', nome: 'Batata-doce com frango e {2}', itens: [i('batata-doce', 200), i('frango', 60, { max: 100 }), i(['mamao', 'banana', 'laranja'], 100)], proporcoes: [[0, 1, 2]], passos: ['Cozinhe a batata-doce. Pode ser na véspera.', 'Use o frango desfiado já pronto.', 'Coma com a fruta.'] },
  { id: 'lanche-pao-pasta', tipo: 'lanche', minutos: 5, nome: 'Pão com pasta de amendoim e {2}', itens: [i(['pao-integral', 'pao'], 50, { min: 50 }), i('pasta-amendoim', 20), i(['maca', 'banana', 'laranja'], 150)], passos: ['Passe a pasta no pão.', 'Coma com a fruta.'] },
  { id: 'lanche-soja-aveia', reserva: true, tipo: 'lanche', minutos: 5, nome: 'Vitamina de soja com {1}', itens: [i('bebida-soja', 300, { min: 200 }), i(['banana', 'mamao', 'manga'], 75), i(['aveia', 'castanha'], 30, { min: 15, max: 60, opcional: true })], passos: ['Bata tudo no liquidificador.'] },
  { id: 'lanche-batata-doce-fruta', reserva: true, tipo: 'lanche', minutos: 25, nome: 'Batata-doce cozida e {1}', itens: [i(['batata-doce', 'mandioca'], 200), i(['mamao', 'laranja', 'banana'], 150), i(['castanha', 'abacate'], 30, { min: 10, max: 60, opcional: true })], passos: ['Cozinhe {0}. Pode ser na véspera.', 'Coma com a fruta.'] },

  // ---- Ceia ----
  { id: 'ceia-leite-aveia', tipo: 'ceia', minutos: 5, nome: 'Leite com aveia', itens: [i('leite', 200, { min: 150, max: 300 }), i('aveia', 30, { max: 45 })], passos: ['Aqueça o leite e misture a aveia.'] },
  { id: 'ceia-iogurte', tipo: 'ceia', minutos: 2, nome: 'Iogurte com {1}', itens: [i('iogurte', 170, { max: 255 }), i(['mamao', 'banana', 'goiaba'], 100)], passos: ['Pique a fruta e misture.'] },
  { id: 'ceia-queijo-maca', tipo: 'ceia', minutos: 1, nome: 'Queijo com {1}', itens: [i(['minas', 'mussarela'], 40, { max: 60 }), i(['maca', 'goiaba', 'banana'], 150)], passos: ['Corte e coma.'] },
  { id: 'ceia-ovo-banana', tipo: 'ceia', minutos: 10, nome: 'Ovo cozido e {1}', itens: [i('ovo-cozido', 45, { max: 90 }), i(['banana', 'maca', 'mamao'], 75)], passos: ['Cozinhe o ovo por 10 minutos.', 'Coma com a fruta.'] },
  { id: 'ceia-leite-banana', tipo: 'ceia', minutos: 3, nome: 'Vitamina de {1}', itens: [leite(200), i(['banana', 'mamao', 'maca'], 75)], passos: ['Bata tudo no liquidificador.'] },
  { id: 'ceia-banana-pasta', tipo: 'ceia', minutos: 2, nome: '{0} com {1}', itens: [i(['banana', 'maca', 'mamao'], 75), i(['pasta-amendoim', 'castanha', 'abacate'], 15, { min: 10, max: 60 })], passos: ['Corte a fruta e cubra.'] },
  { id: 'ceia-frutas', reserva: true, tipo: 'ceia', minutos: 5, nome: 'Salada de {0} e {1}', itens: [i(['mamao', 'melancia', 'goiaba'], 150), i(['banana', 'maca', 'laranja'], 75), i('bebida-soja', 150, { max: 300, opcional: true })], passos: ['Pique as frutas e misture.'] },
]

/** Lanches de reserva do modo Marmita: não aparecem nos outros. */
export const PRATOS_DA_MARMITA: Prato[] = [
  { id: 'cafe-frutas', reserva: true, tipo: 'cafe', minutos: 5, nome: '{0} com {1} e {2}', itens: [i(['banana', 'maca', 'mamao'], 150), i(['castanha', 'amendoim', 'abacate'], 30, { min: 10, max: 60 }), i(['mamao', 'laranja', 'manga', 'melancia'], 150), i('bebida-soja', 200, { min: 150, max: 300, opcional: true })], passos: ['Pique as frutas e misture.'] },
  { id: 'lanche-fruta-abacate', reserva: true, tipo: 'lanche', minutos: 3, nome: '{0} com {1}', itens: [i(['banana', 'maca', 'mamao'], 150), i(['abacate', 'castanha', 'amendoim'], 50, { min: 20, max: 80 })], passos: ['Amasse a fruta, ou coma em pedaços.'] },
]

const CARBOS_DA_MARMITA = ['arroz', 'arroz-integral', 'batata-doce', 'mandioca'] as const satisfies readonly IngredienteId[]
const FEIJOES_DA_MARMITA = ['feijao', 'feijao-preto', 'fradinho'] as const satisfies readonly IngredienteId[]
const LEGUMES_DA_MARMITA = ['cenoura', 'abobora', 'chuchu', 'brocolis', 'abobrinha', 'beterraba', 'couve-flor'] as const satisfies readonly IngredienteId[]
/** As duas últimas são reserva: só para quem quase não tem opção. */
const PROTEINAS_DA_MARMITA = ['frango', 'moida', 'panela', 'ovo-cozido', 'sardinha', 'tofu', 'lentilha'] as const satisfies readonly IngredienteId[]
/** O que pode entrar em cada parte da marmita. */
export const PARTES: { carbo: readonly IngredienteId[]; feijao: readonly IngredienteId[]; proteina: readonly IngredienteId[]; legume: readonly IngredienteId[] } = {
  carbo: CARBOS_DA_MARMITA, feijao: FEIJOES_DA_MARMITA, proteina: PROTEINAS_DA_MARMITA, legume: LEGUMES_DA_MARMITA,
}

const DA_PROTEINA: Record<(typeof PROTEINAS_DA_MARMITA)[number], { preparo: PreparoId; passo: string }> = {
  frango: { preparo: 'frango', passo: 'Cozinhe o frango com cebola e desfie.' },
  moida: { preparo: 'moida', passo: 'Refogue a carne moída com alho e cebola até secar a água.' },
  panela: { preparo: 'panela', passo: 'Doure a carne em cubos e cozinhe na pressão por 35 minutos.' },
  'ovo-cozido': { preparo: 'ovos', passo: 'Cozinhe os ovos por 10 minutos.' },
  sardinha: { preparo: 'sardinha', passo: 'Abra a lata e escorra.' },
  tofu: { preparo: 'tofu', passo: 'Doure o tofu em cubos por 8 minutos.' },
  lentilha: { preparo: 'lentilha', passo: 'Cozinhe a lentilha por 25 minutos.' },
}
export const idDaMarmita = (proteina: IngredienteId): string => `marmita-${proteina}`
/** Uma receita por proteína. O resto do pote é o que a pessoa escolheu. */
export const MARMITAS: Prato[] = PROTEINAS_DA_MARMITA.map((p) => ({
  id: idDaMarmita(p), tipo: 'principal', preparo: DA_PROTEINA[p].preparo, minutos: 40, nome: '{0}, {1}, {2} e {3}',
  itens: [i([...CARBOS_DA_MARMITA], 150, { opcional: true }), i([...FEIJOES_DA_MARMITA], 110, { opcional: true }), i(p, 100), i([...LEGUMES_DA_MARMITA], 100, { opcional: true })],
  passos: [DA_PROTEINA[p].passo, 'Cozinhe o resto da lista.', SERVIR],
}))

/** Tudo o que pode estar num cardápio guardado. */
export const TODOS_OS_PRATOS: Prato[] = [...PRATOS, ...PRATOS_DA_MARMITA, ...MARMITAS]
export const PRATO: ReadonlyMap<string, Prato> = new Map(TODOS_OS_PRATOS.map((p) => [p.id, p]))

export type ItemPronto = { id: IngredienteId; g: number; min: number; max: number; passo: number; fixo: boolean }
export type PratoPronto = { prato: Prato; nome: string; passos: string[]; itens: ItemPronto[]; proporcoes: [number, number, number][] }

/** Trocas de alimento que valem sempre, por prato: { bife: { arroz: 'batata' } }. */
export type TrocasDeAlimento = Record<string, Partial<Record<IngredienteId, IngredienteId>>>

const COMO_SAI = '(?: (?:desfiad|grelhad|cozid|frit|assad|dourad|mexid)[oa]s?)?'
/** O texto com o nome do alimento novo no lugar do antigo. */
function comOutroNome(texto: string, de: IngredienteId, para: IngredienteId): string {
  const [a, b] = [ingrediente(de).curto, ingrediente(para).curto]
  // "ovo cozido" também aparece como "ovos cozidos", e "frango grelhado", só como "frango".
  const raiz = ingrediente(de).grupo === 'proteina' ? `(?:${a}|${a.split(' ')[0]!.replace(/s$/, '')}s?)${COMO_SAI}` : a
  return texto.replace(new RegExp(raiz, 'i'), (achou) => (achou[0] === achou[0]!.toUpperCase() ? maiuscula(b) : b))
}
/** Nome e passos depois de uma troca. Com outra proteína, a receita já não serve. */
export function textosComTroca({ nome, passos }: { nome: string; passos: string[] }, de: IngredienteId, para: IngredienteId): { nome: string; passos: string[] } {
  return {
    nome: comOutroNome(nome, de, para),
    passos: ingrediente(de).grupo === 'proteina' ? [`Prepare do seu jeito: ${ingrediente(para).curto}.`, SERVIR] : passos.map((x) => comOutroNome(x, de, para)),
  }
}

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function itemPronto(id: IngredienteId, g: number, { min, max, fixo }: Pick<ItemPrato, 'min' | 'max' | 'fixo'> = {}): ItemPronto {
  const ing = ingrediente(id)
  const alto = Math.max(max ?? ing.max, ing.min)
  const baixo = Math.min(min ?? ing.min, alto)
  const redondo = baixo + Math.round((g - baixo) / ing.passo) * ing.passo
  return { id, g: Math.min(alto, Math.max(baixo, redondo)), min: baixo, max: alto, passo: ing.passo, fixo: !!fixo }
}

/** O prato com os alimentos que a pessoa come, ou null quando falta um essencial. */
export function prepararPrato(prato: Prato, filtro: Filtro, trocas: TrocasDeAlimento = {}): PratoPronto | null {
  const itens: ItemPronto[] = []
  const curtos: string[] = []
  const posicao: number[] = []
  const trocados: [IngredienteId, IngredienteId][] = []
  for (const [n, item] of prato.itens.entries()) {
    // Sem repetir: "tomate" pode ter virado a mesma cenoura que já está no prato.
    const id = item.de.find((d) => cabe(d, filtro) && !itens.some((p) => p.id === d))
    if (!id) {
      if (!item.opcional) return null
      posicao[n] = -1
      curtos.push('')
      continue
    }
    const nova = trocas[prato.id]?.[id]
    const troca = nova && ehIngrediente(nova) && cabe(nova, filtro) && !itens.some((p) => p.id === nova) ? nova : null
    posicao[n] = itens.length
    curtos.push(ingrediente(id).curto)
    if (troca) trocados.push([id, troca])
    // Outro alimento, outra porção: a do prato era do primeiro da lista.
    const mesmo = !troca && id === item.de[0]
    itens.push(mesmo ? { ...itemPronto(id, item.g, item), g: item.g } : itemPronto(troca ?? id, equivalente(item.de[0]!, troca ?? id, item.g), { fixo: item.fixo }))
  }
  const nome = maiuscula(prato.nome.replace(/\{(\d)\}/g, (_, n: string) => curtos[Number(n)] ?? '').replace(/(,| e| com| de)\s*(?=$|,| e )/g, '').replace(/\s+/g, ' ').trim())
  const proporcoes = (prato.proporcoes ?? []).flatMap(([a, b, vezes]): [number, number, number][] =>
    posicao[a]! >= 0 && posicao[b]! >= 0 && itens[posicao[a]!]!.id === prato.itens[a]!.de[0] && itens[posicao[b]!]!.id === prato.itens[b]!.de[0] ? [[posicao[a]!, posicao[b]!, vezes]] : [],
  )
  // Passo que cita um alimento que saiu da lista sai junto.
  const passos = prato.passos.filter((x) => ![...x.matchAll(/\{(\d)\}/g)].some(([, n]) => !curtos[Number(n)])).map((x) => maiuscula(x.replace(/\{(\d)\}/g, (_, n: string) => curtos[Number(n)]!)))
  const textos = trocados.reduce((t, [de, para]) => textosComTroca(t, de, para), { nome, passos })
  return { prato, ...textos, itens, proporcoes }
}

/** Acrescenta um alimento que não estava na receita, para fechar a proteína do dia. */
export function comExtra(pronto: PratoPronto, extras: readonly IngredienteId[]): PratoPronto {
  if (!extras.length) return pronto
  const nomes = extras.map((id) => ingrediente(id).curto).join(' e ')
  // No último passo: a receita continua com três.
  const passos = pronto.passos.map((x, n) => (n === pronto.passos.length - 1 ? `${x} Junte ${nomes}.` : x))
  return { ...pronto, nome: `${pronto.nome} + ${nomes}`, passos, itens: [...pronto.itens, ...extras.map((id) => itemPronto(id, ingrediente(id).min))] }
}

/** Gramas de `para` com a mesma energia, ou a mesma proteína quando esse é o papel dele. */
export function equivalente(de: IngredienteId, para: IngredienteId, g: number): number {
  if (de === para) return g
  const [a, b] = [alimentoDe(de).por100, alimentoDe(para).por100]
  const chave = ingrediente(de).grupo === 'proteina' && b.prot > 0 ? 'prot' : 'kcal'
  return b[chave] > 0 ? (g * a[chave]) / b[chave] : g
}

/** Tudo o que o prato contém. Um ingrediente sem marcação deixa o prato inteiro sem marcação. */
export function marcasDoPrato(itens: readonly { id: IngredienteId }[]): Marca[] | undefined {
  const marcas = new Set<Marca>()
  for (const { id } of itens) {
    const m = alimentoDe(id).marcas
    if (!m) return undefined
    for (const x of m) marcas.add(x)
  }
  return [...marcas]
}

export const LEGUMES: ReadonlySet<string> = new Set(['legume', 'folha'])
export const temLegume = (itens: readonly { id: IngredienteId }[]): boolean => itens.some(({ id }) => LEGUMES.has(ingrediente(id).grupo))
export const temFruta = (itens: readonly { id: IngredienteId }[]): boolean => itens.some(({ id }) => ingrediente(id).grupo === 'fruta')
export const carneVermelha = (itens: readonly { id: IngredienteId }[]): boolean =>
  itens.some(({ id }) => alimentoDe(id).marcas?.some((m) => m === 'bovina' || m === 'porco'))
