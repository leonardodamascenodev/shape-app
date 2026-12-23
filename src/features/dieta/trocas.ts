import { somarDias, type DataLocal } from '../../lib/datas'
import { cabe, ingrediente, INGREDIENTE_IDS, type Grupo, type IngredienteId } from './ingredientes'
import { resolver, type Alvo } from './porcoes'
import { emDezenas, opcoesSimples, outrasMarmitas, simplificar } from './marmita'
import { equivalente, itemPronto, LEGUMES, PARTES, PRATO, PREPAROS, textosComTroca } from './pratos'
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

/**
 * Outras refeições no lugar desta, já com as porções para dar a mesma energia. As mais parecidas primeiro.
 * `marmitasDaSemana` é a volta de um prato comum para a marmita.
 */
export function opcoesDeTroca(atual: Refeicao, p: Preferencias, limite = 10, evitar: readonly string[] = [], marmitasDaSemana: readonly Refeicao[] = []): Refeicao[] {
  const alvo = alvoDaRefeicao(atual)
  const { tipo } = SLOTS[atual.slot]
  // Um prato trocado "sempre" continua na lista: é por ela que a pessoa volta atrás.
  const livre = { ...p, trocasDeRefeicao: {} }
  const lista = p.modo !== 'marmita' ? opcoes(tipo, livre) : tipo === 'principal' ? opcoes(tipo, livre).map(simplificar) : opcoesSimples(tipo, livre)
  const marmitas = p.modo !== 'marmita' ? [] : atual.marmita ? outrasMarmitas(atual, p) : tipo === 'principal' ? marmitasDaSemana : []
  const pratos = lista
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
  // Outra proteína no mesmo pote vem antes: é a troca que não muda o preparo.
  return [...marmitas, ...pratos]
}

/** Legumes e folhas trocam entre si. */
const papel = (g: Grupo) => (LEGUMES.has(g) ? 'legume' : g)

/** Fazem o mesmo papel no prato e a pessoa pode comer. */
export function opcoesDeAlimento(r: Refeicao, de: IngredienteId, p: Preferencias): IngredienteId[] {
  if (r.marmita) {
    const parte = Object.values(PARTES).find((ids) => ids.includes(de)) ?? []
    // A outra proteína já aparece em "Outra refeição".
    return parte === PARTES.proteina ? [] : parte.filter((id) => id !== de && cabe(id, p) && !r.itens.some((i) => i.id === id))
  }
  const grupo = papel(ingrediente(de).grupo)
  return INGREDIENTE_IDS.filter((id) => papel(ingrediente(id).grupo) === grupo && id !== de && cabe(id, p) && !r.itens.some((i) => i.id === id))
}

const nomeDosItens = (r: Refeicao): string => {
  const nomes = r.itens.map((i) => ingrediente(i.id).curto)
  const nome = `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`
  return nome.charAt(0).toUpperCase() + nome.slice(1)
}
const passosDaReceita = (r: Refeicao): string[] => PRATO.get(r.prato)?.passos ?? r.passos

/** Com `dezenas`, os gramas saem em múltiplos de 10, como no modo Marmita. */
export function trocarAlimento(atual: Refeicao, de: IngredienteId, para: IngredienteId, dezenas = !!atual.marmita): Refeicao {
  // Deixou de ser a receita da semana: o nome volta a dizer o que há no prato.
  const { marmita, ...semPote } = atual
  const r: Refeicao = marmita ? { ...semPote, nome: nomeDosItens(atual), passos: passosDaReceita(atual) } : atual
  const novo = (g: number) => {
    const i = itemPronto(para, LEGUMES.has(ingrediente(de).grupo) ? g : equivalente(de, para, g))
    return itemPlano(para, dezenas ? emDezenas(i).g : i.g)
  }
  const itens = r.itens.map((i) => (i.id === de ? novo(i.g) : i))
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

