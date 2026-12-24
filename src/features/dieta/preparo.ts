import type { Dieta, RefeicaoFeita } from '../../db/tipos'
import type { DataLocal } from '../../lib/datas'
import { alimentoDe, ALIMENTOS, ingrediente, type IngredienteId } from './ingredientes'
import { chaveDo, entraNaHora, vaiAoFreezer } from './marmita'
import { PARTES } from './pratos'
import type { DiaPlano, ItemPlano, Refeicao, Slot } from './semana'

/**
 * O mesmo alimento cru na TACO. Grão só ganha água: a energia é a mesma antes e depois. Carne perde água e gordura:
 * a proteína fica. Legumes e raízes não estão aqui: na tabela, cru e cozido são amostras diferentes, e a conta não fecha.
 */
const CRU: Partial<Record<IngredienteId, { taco: number; por: 'kcal' | 'prot' }>> = {
  arroz: { taco: 4, por: 'kcal' }, 'arroz-integral': { taco: 2, por: 'kcal' },
  feijao: { taco: 562, por: 'kcal' }, 'feijao-preto': { taco: 568, por: 'kcal' }, fradinho: { taco: 564, por: 'kcal' }, lentilha: { taco: 578, por: 'kcal' },
  frango: { taco: 409, por: 'prot' }, moida: { taco: 327, por: 'prot' }, panela: { taco: 372, por: 'prot' },
}
/** Quanto comprar e pesar cru, mais ou menos. Null quando a fonte não permite a conta. */
export function cruAproximado(id: IngredienteId, g: number): number | null {
  const c = CRU[id]
  const cru = c && ALIMENTOS.get(`taco:${c.taco}`)
  return cru ? Math.round((g * alimentoDe(id).por100[c.por]) / cru.por100[c.por] / 10) * 10 : null
}

export type Pote = { data: DataLocal; slot: Slot; onde: 'geladeira' | 'freezer'; nome: string; itens: ItemPlano[]; refeicao: Refeicao }
export type Preparo = {
  dia: DataLocal
  potes: Pote[]
  /** O que vai ao fogo neste dia. */
  total: { id: IngredienteId; g: number; cru: number | null }[]
  /** Um por tipo de marmita. */
  grupos: { nome: string; n: number; itens: ItemPlano[] }[]
  ordem: string[]
  /** Proteínas que entram só na hora de comer, em algum pote. */
  naHora: IngredienteId[]
}

const papel = (id: IngredienteId) => (PARTES.carbo.includes(id) ? 0 : PARTES.feijao.includes(id) ? 1 : PARTES.proteina.includes(id) ? 2 : 3)

const PASSO: Partial<Record<IngredienteId, string>> = {
  lentilha: 'Lentilha: cozinhe por 25 minutos.',
  panela: 'Carne de panela: doure em cubos com alho e cebola e cozinhe na pressão por 35 minutos.',
  frango: 'Frango: cozinhe em água com cebola e sal por 25 minutos e desfie.',
  arroz: 'Arroz: refogue com alho e cozinhe por 20 minutos.',
  'arroz-integral': 'Arroz integral: cozinhe por 40 minutos.',
  moida: 'Carne moída: refogue com alho e cebola até secar a água.',
  tofu: 'Tofu: seque, corte em cubos e doure por 8 minutos.',
  'ovo-cozido': 'Ovos: cozinhe por 10 minutos e descasque depois de frios.',
}
/** Do que demora mais ao que é rápido. */
const ORDEM: IngredienteId[] = ['panela', 'arroz-integral', 'frango', 'lentilha', 'arroz', 'moida', 'tofu', 'ovo-cozido']

function ordemDe(ids: IngredienteId[]): string[] {
  const feijao = ids.find((id) => PARTES.feijao.includes(id))
  const macios = ids.filter((id) => id === 'batata-doce' || id === 'mandioca' || PARTES.legume.includes(id))
  const nomes = macios.map((id) => ingrediente(id).curto).join(' e ')
  return [
    ...(feijao ? ['Na véspera, deixe o feijão de molho.', 'Feijão: comece por ele. Cozinhe na pressão por 25 minutos e tempere.'] : []),
    ...ORDEM.flatMap((id) => (ids.includes(id) ? [PASSO[id]!] : [])),
    ...(nomes ? [`${nomes[0]!.toUpperCase()}${nomes.slice(1)}: corte em pedaços e cozinhe até ficar no ponto.`] : []),
    'Pese os potes, deixe sair o vapor e guarde em até 2 horas.',
  ]
}

/** Tudo o que se cozinha num dia, menos as de `fora`. Null quando nenhum pote sai dele. */
export function preparoDoDia(dias: readonly DiaPlano[], dia: DataLocal, fora: ReadonlySet<string> = new Set()): Preparo | null {
  const potes = dias.flatMap((d) =>
    d.refeicoes.filter((r) => r.marmita?.cozinhar === dia && !fora.has(chaveDo(d.data, r.slot))).map((r): Pote => ({ data: d.data, slot: r.slot, onde: vaiAoFreezer(d.data, dia) ? 'freezer' : 'geladeira', nome: r.nome, itens: r.itens, refeicao: r })),
  )
  if (!potes.length) return null
  const total = new Map<IngredienteId, number>()
  const grupos = new Map<string, Preparo['grupos'][number]>()
  const naHora = new Set<IngredienteId>()
  for (const { onde, nome, itens } of potes) {
    const chave = itens.map((i) => `${i.id}${i.g}`).join()
    grupos.set(chave, { nome, itens, n: (grupos.get(chave)?.n ?? 0) + 1 })
    for (const { id, g } of itens) {
      if (entraNaHora(id, onde === 'freezer')) naHora.add(id)
      else total.set(id, (total.get(id) ?? 0) + g)
    }
  }
  const lista = [...total].map(([id, g]) => ({ id, g, cru: cruAproximado(id, g) })).sort((a, b) => papel(a.id) - papel(b.id))
  return { dia, potes, total: lista, grupos: [...grupos.values()].sort((a, b) => b.n - a.n), ordem: ordemDe(lista.map((x) => x.id)), naHora: [...naHora] }
}

export const diasDePreparo = (dias: readonly DiaPlano[]): DataLocal[] => [...new Set(dias.flatMap((d) => d.refeicoes.flatMap((r) => (r.marmita?.cozinhar ? [r.marmita.cozinhar] : []))))].sort()

/** O que ainda não foi guardado, do mais antigo ao mais novo. */
export function preparosAbertos(todos: readonly DiaPlano[], hoje: DataLocal, dieta: Pick<Dieta, 'levas'>, feitas: readonly RefeicaoFeita[]): Preparo[] {
  // Quem comeu outra coisa não precisa mais daquele pote.
  const outraCoisa = feitas.filter((f) => f.slot && f.origem !== 'plano').map((f) => f.id)
  // Se tudo o que ele faria já foi comido, o preparo não espera mais.
  const comidas = new Set(feitas.map((f) => f.id))
  return diasDePreparo(todos).flatMap((dia) => {
    const guardados = (dieta.levas ?? []).filter((l) => l.dia === dia).flatMap((l) => l.potes.map((x) => chaveDo(x.data, x.slot)))
    // Ficou para trás sem guardar: só conta o que ainda dá para comer.
    return preparoDoDia(dia < hoje ? todos.filter((d) => d.data >= hoje) : todos, dia, new Set([...guardados, ...outraCoisa])) ?? []
  }).filter((p) => p.potes.some((x) => !comidas.has(chaveDo(x.data, x.slot))))
}
