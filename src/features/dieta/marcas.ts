/**
 * O que cada alimento contém. É a base da segurança de quem tem alergia: um alimento que não está aqui
 * fica sem marcação, e some para quem tem qualquer restrição.
 */
export const MARCAS = ['gluten', 'leite', 'ovo', 'peixe', 'crustaceo', 'amendoim', 'castanha', 'soja', 'bovina', 'porco', 'ave', 'mel'] as const
export type Marca = (typeof MARCAS)[number]

export const RESTRICOES = {
  gluten: { nome: 'Glúten', tipo: 'alergia', proibe: ['gluten'] },
  leite: { nome: 'Leite ou lactose', tipo: 'alergia', proibe: ['leite'] },
  ovo: { nome: 'Ovo', tipo: 'alergia', proibe: ['ovo'] },
  peixe: { nome: 'Peixe', tipo: 'alergia', proibe: ['peixe'] },
  crustaceo: { nome: 'Camarão e frutos do mar', tipo: 'alergia', proibe: ['crustaceo'] },
  amendoim: { nome: 'Amendoim', tipo: 'alergia', proibe: ['amendoim'] },
  castanha: { nome: 'Castanhas e nozes', tipo: 'alergia', proibe: ['castanha'] },
  soja: { nome: 'Soja', tipo: 'alergia', proibe: ['soja'] },
  'sem-carne-vermelha': { nome: 'Não como carne vermelha', tipo: 'escolha', proibe: ['bovina', 'porco'] },
  'sem-porco': { nome: 'Não como porco', tipo: 'escolha', proibe: ['porco'] },
  vegetariana: { nome: 'Vegetariana', tipo: 'escolha', proibe: ['bovina', 'porco', 'ave', 'peixe', 'crustaceo'] },
  vegana: { nome: 'Vegana', tipo: 'escolha', proibe: ['bovina', 'porco', 'ave', 'peixe', 'crustaceo', 'leite', 'ovo', 'mel'] },
} as const satisfies Record<string, { nome: string; tipo: 'alergia' | 'escolha'; proibe: readonly Marca[] }>
export type Restricao = keyof typeof RESTRICOES
export const RESTRICAO_IDS = Object.keys(RESTRICOES) as Restricao[]

/** A única porta: todo alimento que aparece no cardápio, nas trocas, nos complementos e na busca passa por aqui. */
export function permitido(marcas: readonly Marca[] | undefined, restricoes: readonly Restricao[]): boolean {
  if (!restricoes.length) return true
  if (!marcas) return false
  return !restricoes.some((r) => (RESTRICOES[r].proibe as readonly Marca[]).some((m) => marcas.includes(m)))
}

const ate = (de: number, fim: number) => Array.from({ length: fim - de + 1 }, (_, i) => de + i)

// Códigos da TACO. Industrializados, frituras, refogados e pratos prontos, sem receita ou óleo declarados,
// ficam de fora de propósito: não dá para saber tudo o que levam.
const SEM_ALERGENO = [
  ...ate(1, 6), 19, 31, 33, 42, 43, 44,
  64, 65, 66, 67, 69, 70, 71, ...ate(73, 84), 86, 87, 88, 89, 91, 92, 95, 96, 97, 98, ...ate(100, 105), ...ate(107, 113), 115, 117, 118, 119,
  ...ate(121, 130), 133, 134, 135, 137, ...ate(142, 150), 152, 153, 155, 156, 157, 158, 160, 161, 162,
  ...ate(163, 166), 168, 169, 170, 172, 174, 175, ...ate(177, 187), ...ate(189, 194), 196, 197, ...ate(200, 223), 225, 226, ...ate(228, 233),
  ...ate(235, 244), ...ate(246, 257),
  260, 267, 268, 269, 270, 271, 259,
  471, 473, ...ate(475, 478), 492, 493, 494, 503, 508, 510, 511, 517, 533,
  559, ...ate(561, 578), 590, 592, 594, 595, 596,
]
const COM: [Marca[], number[]][] = [
  // Onde a receita muda com a marca, vale o que é comum no mercado: macarrão com ovos, pão francês
  // com farinha ou melhorador de soja, pão de forma com soja e leite.
  [['gluten'], [7, 32, 35]],
  [['gluten', 'ovo'], [40, 41]],
  [['gluten', 'soja'], [53]],
  [['gluten', 'soja', 'leite'], [52]],
  [['soja'], [61, 272, 581, 582, 583, 584]],
  [['leite'], [20, 261, 262, 447, 448, 449, 454, 456, 457, 458, 459, 461, 462, 463, 464, 467, 469, 551]],
  [['peixe'], [274, 275, 276, 273, 278, 279, 282, 283, ...ate(288, 296), 298, 301, 302, 304, 307, ...ate(310, 318), 321, 322]],
  // Conserva em óleo: o óleo comum é o de soja.
  [['peixe', 'soja'], [277, 319]],
  [['crustaceo'], [284, 285, 287]],
  [['bovina'], [326, 327, 328, 329, ...ate(332, 339), ...ate(341, 385)]],
  [['ave'], [...ate(391, 400), ...ate(402, 414)]],
  [['porco'], [427, 429, 430, 431, ...ate(432, 437), 444]],
  [['ovo'], ate(485, 489)],
  [['mel'], [507]],
  [['amendoim'], [557, 558]],
  [['castanha'], [587, 588, 589, 597]],
]

export const MARCAS_TACO: ReadonlyMap<number, readonly Marca[]> = new Map<number, readonly Marca[]>([
  ...SEM_ALERGENO.map((id) => [id, []] as const),
  ...COM.flatMap(([marcas, ids]) => ids.map((id) => [id, marcas] as const)),
])
