import { somarDias, type DataLocal } from '../../lib/datas'
import { cabe, ingrediente, INGREDIENTE_IDS, type Grupo, type IngredienteId } from './ingredientes'
import { resolver, type Alvo } from './porcoes'
import { equivalente, itemPronto, LEGUMES, PREPAROS, textosComTroca } from './pratos'
import { itemPlano, macrosDaRefeicao, montarRefeicao, opcoes, SLOTS, type DiaPlano, type Preferencias, type Refeicao, type Slot } from './semana'

const alvoDaRefeicao = (r: Refeicao): Alvo => {
  const m = macrosDaRefeicao(r)
  return { kcal: m.kcal, prot: Math.max(1, m.prot), gord: Math.max(m.gord, (m.kcal * 0.35) / 9) }
}

/** O que já está perto: a outra refeição grande do dia, e o almoço de ontem e de amanhã. */
export function pratosPerto(dias: readonly DiaPlano[], data: DataLocal, slot: Slot): string[] {
  const vizinhos = [somarDias(data, -1), somarDias(data, 1)]
  return dias.flatMap((d) => d.refeicoes.filter((r) => (d.data === data ? r.slot !== slot : r.slot === slot && slot === 'almoco' && vizinhos.includes(d.data))).map((r) => r.prato))
}

/** Outras refeições no lugar desta, já com as porções para dar a mesma energia. As mais parecidas primeiro. */
export function opcoesDeTroca(atual: Refeicao, p: Preferencias, limite = 10, evitar: readonly string[] = []): Refeicao[] {
  const alvo = alvoDaRefeicao(atual)
  const { tipo } = SLOTS[atual.slot]
  // Um prato trocado "sempre" continua na lista: é por ela que a pessoa volta atrás.
  return opcoes(tipo, { ...p, trocasDeRefeicao: {} })
    .filter((x) => x.prato.id !== atual.prato && !evitar.includes(x.prato.id))
    .map((pronto) => {
      const [gramas] = resolver([{ prato: pronto, tipo, cota: 1 }], alvo)
      const nova = montarRefeicao(atual.slot, pronto, gramas!)
      const m = macrosDaRefeicao(nova)
      const diferenca = Math.abs(m.kcal / alvo.kcal - 1) * 2 + Math.max(0, alvo.prot - m.prot) / 40
      return { nova, diferenca, equivale: Math.abs(m.kcal / alvo.kcal - 1) <= 0.1 && m.prot >= alvo.prot - Math.max(8, alvo.prot * 0.25) }
    })
    .sort((a, b) => Number(b.equivale) - Number(a.equivale) || Number(p.favoritas.includes(b.nova.prato)) - Number(p.favoritas.includes(a.nova.prato)) || a.diferenca - b.diferenca)
    // Sem equivalentes, mostra as mais próximas: a tela diz a diferença.
    .filter((x, i) => x.equivale || i < 4)
    .slice(0, limite)
    .map((x) => x.nova)
}

/** Legumes e folhas trocam entre si. */
const papel = (g: Grupo) => (LEGUMES.has(g) ? 'legume' : g)

/** Fazem o mesmo papel no prato e a pessoa pode comer. */
export function opcoesDeAlimento(r: Refeicao, de: IngredienteId, p: Preferencias): IngredienteId[] {
  const grupo = papel(ingrediente(de).grupo)
  return INGREDIENTE_IDS.filter((id) => papel(ingrediente(id).grupo) === grupo && id !== de && cabe(id, p) && !r.itens.some((i) => i.id === id))
}

export function trocarAlimento(r: Refeicao, de: IngredienteId, para: IngredienteId): Refeicao {
  const itens = r.itens.map((i) => (i.id === de ? itemPlano(para, itemPronto(para, LEGUMES.has(ingrediente(de).grupo) ? i.g : equivalente(de, para, i.g)).g) : i))
  const { preparo, ...resto } = r
  return {
    ...resto,
    ...textosComTroca(r, de, para),
    ...(preparo && PREPAROS[preparo].ingrediente !== de && { preparo }),
    ...(r.extras && { extras: r.extras.map((e) => (e === de ? para : e)) }),
    itens,
  }
}

export const diferencaDe = (nova: Refeicao, atual: Refeicao) => {
  const [n, a] = [macrosDaRefeicao(nova), macrosDaRefeicao(atual)]
  return { kcal: Math.round(n.kcal - a.kcal), prot: Math.round(n.prot - a.prot) }
}

