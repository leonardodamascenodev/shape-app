import { diaDaSemana, somarDias, type DataLocal } from '../../lib/datas'
import { alimentoDe, cabe, ingrediente, macrosDe, somar, type Filtro, type IngredienteId, type Macros } from './ingredientes'
import { falta, fechou, MAXIMO_NO_PRATO, resolver, type Alvo, type Falta } from './porcoes'
import { carneVermelha, idDaMarmita, itemPronto, PARTES, prepararPrato, PRATO, PRATOS, PRATOS_DA_MARMITA, temFruta, type ItemPronto, type PratoPronto, type TipoPrato } from './pratos'
import { comoEsta, COTAS, DIAS_NA_GELADEIRA, gerarBloco, macrosDaRefeicao, montarRefeicao, refeicaoPermitida, OVOS_NO_DIA, slotsDe, SLOTS, sortear, VERMELHAS_NA_SEMANA, type DiaPlano, type EscolhaMarmita, type Preferencias, type Refeicao, type Slot } from './semana'

export type { EscolhaMarmita }
export const MARMITA_PADRAO: EscolhaMarmita = { carbo: 'arroz', proteinas: ['frango', 'moida'], legumes: ['cenoura'], quantas: 14, dias: [0, 3] }
const MINUTOS = 10

// ---- Múltiplos de 10 ----

/** Ovo, pão e fruta seguem a unidade, arredondada: 50 g é 1 ovo, 90 g são 2. */
const EM_DEZENAS: Partial<Record<IngredienteId, { min: number; passo: number; max: number }>> = {
  ovo: { min: 50, passo: 40, max: 130 }, 'ovo-cozido': { min: 50, passo: 40, max: 130 },
  banana: { min: 80, passo: 70, max: 150 }, maca: { min: 80, passo: 70, max: 150 }, goiaba: { min: 90, passo: 80, max: 170 },
  pao: { min: 50, passo: 50, max: 100 }, 'pao-integral': { min: 50, passo: 50, max: 100 },
  iogurte: { min: 170, passo: 90, max: 350 }, aveia: { min: 20, passo: 10, max: 70 },
  amendoim: { min: 10, passo: 10, max: 50 }, 'pasta-amendoim': { min: 10, passo: 10, max: 30 }, abacate: { min: 30, passo: 10, max: 130 },
}
export function emDezenas(i: ItemPronto): ItemPronto {
  const e = EM_DEZENAS[i.id]
  // O café e o que já anda de 10 em 10 ficam como estão.
  const passo = e?.passo ?? (i.passo % 10 ? 10 : i.passo)
  const min = e?.min ?? Math.ceil(i.min / 10) * 10
  const max = Math.max(min, e?.max ?? Math.floor(i.max / 10) * 10)
  const g = Math.min(max, min + Math.max(0, Math.round((i.g - min) / passo)) * passo)
  return { ...i, min, max, passo, g }
}

const semGordura = (i: ItemPronto) => ingrediente(i.id).grupo !== 'gordura'
/** O prato pequeno do modo Marmita: sem óleo para pesar, e em múltiplos de 10. */
export function simplificar(x: PratoPronto): PratoPronto {
  const comOleo = !x.itens.every(semGordura)
  const passos = comOleo && x.prato.tipo !== 'principal' ? x.passos.map((s, n) => (n ? s : `${s} Use frigideira antiaderente, sem óleo.`)) : x.passos
  // As proporções apontam para a posição do item: a gordura é sempre a última delas nos pratos grandes, e não entra em nenhuma.
  const itens = x.prato.tipo === 'principal' ? x.itens : x.itens.filter(semGordura)
  return { ...x, passos, itens: itens.map(emDezenas), proporcoes: x.prato.tipo === 'principal' ? x.proporcoes : [] }
}

// ---- O que a pessoa escolhe ----

type ParaEscolher = Filtro & { marmita?: EscolhaMarmita; naoGosto?: readonly string[] }

/** O que dá para escolher em cada parte, com as respostas de agora. */
export function opcoesDaEscolha(p: Filtro): { carbo: IngredienteId[]; proteina: IngredienteId[]; legume: IngredienteId[] } {
  const podem = (parte: readonly IngredienteId[]) => parte.filter((id) => cabe(id, p))
  const reserva: IngredienteId[] = ['tofu', 'lentilha']
  const comuns = podem(PARTES.proteina).filter((id) => !reserva.includes(id))
  return { carbo: podem(PARTES.carbo), proteina: comuns.length > 1 ? comuns : podem(PARTES.proteina), legume: podem(PARTES.legume) }
}

/** A escolha guardada, sem o que deixou de servir. Null quando nenhuma proteína serve. */
export function escolhaPossivel(p: ParaEscolher): EscolhaMarmita | null {
  const e = p.marmita ?? MARMITA_PADRAO
  const { carbo, proteina, legume } = opcoesDaEscolha(p)
  const gosta = proteina.filter((id) => !p.naoGosto?.includes(idDaMarmita(id)))
  const proteinas = e.proteinas.filter((id) => gosta.includes(id)).slice(0, 2)
  if (!proteinas.length && gosta[0]) proteinas.push(gosta[0])
  if (!proteinas.length) return null
  const legumes = e.legumes.filter((id) => legume.includes(id)).slice(0, 2)
  if (!legumes.length && legume[0]) legumes.push(legume[0])
  return { ...e, carbo: carbo.includes(e.carbo) ? e.carbo : (carbo[0] ?? e.carbo), proteinas, legumes, dias: e.dias.length ? e.dias : MARMITA_PADRAO.dias }
}

/** Cafés, lanches e ceias sem fogão ou rápidos. Só com quase nada permitido entra o que demora mais. */
export function opcoesSimples(tipo: TipoPrato, p: Preferencias): PratoPronto[] {
  const todos = [...PRATOS, ...PRATOS_DA_MARMITA].filter((x) => x.tipo === tipo).flatMap((x) => prepararPrato(x, p, p.trocasDeAlimento) ?? []).map(simplificar)
  const queridos = todos.filter((x) => !p.naoGosto.includes(x.prato.id) && !(x.prato.id in p.trocasDeRefeicao && todos.some((y) => y.prato.id === p.trocasDeRefeicao[x.prato.id])))
  const rapidos = queridos.filter((x) => x.prato.minutos <= MINUTOS && !x.prato.preparo)
  const comuns = rapidos.filter((x) => !x.prato.reserva)
  const lista = comuns.length > 1 ? comuns : rapidos.length ? rapidos : queridos
  const baratos = p.orcamento === 'apertado' ? lista.filter((x) => !x.itens.some((i) => ingrediente(i.id).caro)) : lista
  return baratos.length > 1 ? baratos : lista
}

// ---- Distribuição ----

/** O dia de cozinhar que serve esta data. Antes do primeiro, cozinha-se no próprio início. */
export function diaDeCozinhar(data: DataLocal, dias: readonly number[], inicio: DataLocal): DataLocal {
  let d = data
  while (d > inicio && !dias.includes(diaDaSemana(d))) d = somarDias(d, -1)
  return d
}
export const vaiAoFreezer = (data: DataLocal, cozinhar: DataLocal): boolean => data > somarDias(cozinhar, DIAS_NA_GELADEIRA)
/** A lata se abre na hora. O ovo só espera na geladeira. */
export const entraNaHora = (id: IngredienteId, freezer: boolean): boolean => id === 'sardinha' || (id === 'ovo-cozido' && freezer)

const ehPote = (data: DataLocal, slot: Slot, quantas: EscolhaMarmita['quantas']) => {
  const util = ![0, 6].includes(diaDaSemana(data))
  return (slot === 'almoco' || quantas > 7) && (util || quantas === 14 || quantas === 7)
}

const vermelha = (id: IngredienteId) => carneVermelha([{ id }])
/** Almoço e jantar de cada dia. */
function distribuir(e: EscolhaMarmita, datas: readonly DataLocal[]): [IngredienteId, IngredienteId][] {
  const quantos = datas.length
  const [a, b = a] = e.proteinas as [IngredienteId, IngredienteId?]
  const [primeira, segunda] = b === 'ovo-cozido' || vermelha(b) ? [a, b] : [b, a]
  // Frango com carne vermelha: ela fica em menos de um terço das refeições.
  const poucas = primeira === 'frango' && vermelha(segunda) ? Math.max(1, Math.round((VERMELHAS_NA_SEMANA * quantos) / 7)) : quantos
  if (e.quantas <= 7) {
    // Só o almoço vai para o pote: as duas proteínas se revezam nele, e o jantar repete a do dia. Ovo, uma vez só.
    const potes = datas.filter((d) => ehPote(d, 'almoco', e.quantas))
    const n = potes.length < 2 ? 0 : poucas < quantos ? Math.max(1, Math.round(poucas / 2)) : Math.floor(potes.length / 2)
    return datas.map((d) => {
      const i = potes.indexOf(d)
      const doDia = i >= 0 && Math.floor(((i + 1) * n) / potes.length) > Math.floor((i * n) / potes.length) ? segunda : primeira
      return [doDia, doDia !== 'ovo-cozido' ? doDia : doDia === primeira ? segunda : primeira]
    })
  }
  return Array.from({ length: quantos }, (_, i) => [primeira, Math.floor(((i + 1) * poucas) / quantos) > Math.floor((i * poucas) / quantos) ? segunda : primeira])
}

// ---- Gramas ----

/** Carboidrato, feijão, proteína e legume. */
type Gramas = { carbo: number; feijao: number; proteina: number; legume: number }

type Marmita = { slot: Slot; proteina: IngredienteId; legume: IngredienteId | undefined; carbo: IngredienteId | undefined; feijao: IngredienteId | undefined; cozinhar: DataLocal | null }
type Lugar = { fixa: Refeicao } | { marmita: Marmita } | { slot: Slot; pronto: PratoPronto }
type DiaMontado = Pick<DiaPlano, 'data' | 'bloco' | 'semOpcao'> & { lugares: Lugar[] }

const papelDe = (id: IngredienteId, proteina: IngredienteId): keyof Gramas =>
  id === proteina ? 'proteina' : PARTES.carbo.includes(id) ? 'carbo' : PARTES.feijao.includes(id) ? 'feijao' : 'legume'
const itensDe = (m: Marmita): IngredienteId[] => [m.carbo, m.feijao, m.proteina, m.legume].filter((id) => id !== undefined)
const macrosDaMarmita = (m: Marmita, g: Gramas): Macros => somar(itensDe(m).map((id) => macrosDe(alimentoDe(id).por100, g[papelDe(id, m.proteina)])))

const PASSO_NA_HORA: Partial<Record<IngredienteId, string>> = { sardinha: 'Abra a lata, escorra e junte na hora.', 'ovo-cozido': 'Cozinhe os ovos por 10 minutos e junte na hora.' }

/** Um prato com a receita da semana. No pote ou feito na hora, os gramas são os mesmos. */
export function montarMarmita({ slot, proteina, legume, carbo, feijao, cozinhar }: Marmita, g: Gramas, data: DataLocal): Refeicao {
  const receita = PRATO.get(idDaMarmita(proteina))!
  // Com a lista já escolhida, só um alimento de cada: nada do que não cabe entra aqui.
  const escolhidos = [carbo, feijao, proteina, legume]
  const itens = receita.itens.flatMap((i, n) => (escolhidos[n] ? [{ ...i, de: [escolhidos[n]] }] : []))
  const nome = ['{0}', '{1}', '{2}', '{3}'].slice(0, itens.length).join(', ').replace(/, (\{\d\})$/, ' e $1')
  const pronto = prepararPrato({ ...receita, itens, nome }, { restricoes: [], naoComo: [] })!
  // Ovo é por unidade: vale a quantidade mais próxima.
  const r = montarRefeicao(slot, pronto, pronto.itens.map((i) => (i.id === 'ovo-cozido' ? emDezenas(itemPronto(i.id, g.proteina, { max: 200 })).g : g[papelDe(i.id, proteina)])))
  if (!cozinhar) return { ...r, marmita: { cozinhar } }
  const freezer = vaiAoFreezer(data, cozinhar)
  const naHora = entraNaHora(proteina, freezer) ? PASSO_NA_HORA[proteina] : undefined
  const passos = [...(freezer ? ['Descongele na geladeira, da noite para o dia.'] : []), 'Esquente a marmita até sair fumaça.', ...(naHora ? [naHora] : [])]
  return { ...r, nome: `Marmita de ${ingrediente(proteina).curto.replace(' desfiado', '')}`, passos, marmita: { cozinhar } }
}

const sequencia = (min: number, max: number) => Array.from({ length: Math.floor((max - min) / 10) + 1 }, (_, i) => min + i * 10)

/** Os gramas possíveis, do mais parecido com um prato comum ao menos. */
function candidatos(marmitas: Marmita[], alvo: Alvo, p: Preferencias): Gramas[] {
  const tipos = [...new Map(marmitas.map((m) => [itensDe(m).join(), m])).values()]
  if (!tipos.length) return []
  const cotas = COTAS[p.quantas]
  const cota = ((cotas.almoco ?? 0) + (cotas.jantar ?? 0)) / 2
  const grande = alvo.kcal > 3000 ? 1.3 : alvo.kcal > 2600 ? 1.2 : 1
  const topo = (id: IngredienteId) => Math.floor((ingrediente(id).max * grande) / 10) * 10
  const { carbo, feijao, legume } = tipos[0]!
  const proteinas = [...new Set(tipos.map((m) => m.proteina))]
  const comOvo = proteinas.includes('ovo-cozido')
  const maxProteina = Math.min(...proteinas.map((id) => (id === 'sardinha' ? 130 : id === 'ovo-cozido' ? 130 : topo(id))))
  const daProteina = comOvo ? [50, 90, 130] : sequencia(50, maxProteina)
  const legumes = legume ? [alvo.kcal < 1700 ? 80 : 100] : [0]
  const lista: { g: Gramas; custo: number }[] = []
  for (const c of carbo ? sequencia(80, topo(carbo)) : [0]) {
    for (const f of feijao ? sequencia(60, Math.floor((210 * grande) / 10) * 10) : [0]) {
      for (const proteina of daProteina) {
        for (const l of legumes) {
          const g = { carbo: c, feijao: f, proteina, legume: l }
          const m = tipos.map((t) => macrosDaMarmita(t, g))
          const media = (k: keyof Macros) => m.reduce((n, x) => n + x[k], 0) / m.length
          const demais = Math.max(0, c + f + proteina + l - MAXIMO_NO_PRATO.principal)
          if (demais) continue
          // Ovo rende menos proteína: aí o resto do dia ajuda mais.
          const custo = (100 * (media('kcal') / alvo.kcal - cota)) ** 2 + 0.6 * (100 * (media('prot') / alvo.prot - (p.quantas === 3 ? 0.4 : 0.36))) ** 2
            + (f && c ? 12 * (f / c - 0.75) ** 2 * 10 : 0) + (c && c < 1.1 * proteina ? 40 : 0) + 0.3 * Math.max(0, (100 * (2 * media('gord') - 0.75 * alvo.gord)) / alvo.gord)
          lista.push({ g, custo })
        }
      }
    }
  }
  return lista.sort((a, b) => a.custo - b.custo).map((x) => x.g)
}

type Dia = { refeicoes: Refeicao[]; falta: Falta; nota: number }

const ovosEm = (refeicoes: readonly Refeicao[]) => refeicoes.flatMap((r) => r.itens).filter((i) => i.id === 'ovo' || i.id === 'ovo-cozido').reduce((n, i) => n + Math.round(i.g / 45), 0)

/** Com as marmitas decididas, café, lanches e ceia fecham a conta. */
function fecharDia(d: DiaMontado, g: Gramas, alvo: Alvo, p: Preferencias): Dia {
  const cotas = COTAS[p.quantas]
  const prontas = d.lugares.map((l) => ('fixa' in l ? l.fixa : 'marmita' in l ? montarMarmita(l.marmita, g, d.data) : null))
  const partes = d.lugares.map((l, n) => {
    const r = prontas[n]
    const slot = r ? r.slot : (l as { slot: Slot }).slot
    const { tipo } = SLOTS[slot]
    const itens = r ? r.itens.map((i): ItemPronto => ({ id: i.id, g: i.g, min: i.g, max: i.g, passo: 10, fixo: true })) : null
    return { tipo, cota: cotas[slot] ?? 0.1, prato: itens ? { itens, proporcoes: [] } : (l as { pronto: PratoPronto }).pronto }
  })
  const gramas = resolver(partes, alvo)
  const refeicoes = d.lugares.map((l, n) => {
    if (prontas[n]) return prontas[n]
    const { slot, pronto } = l as { slot: Slot; pronto: PratoPronto }
    return montarRefeicao(slot, pronto, gramas[n]!)
  })
  const f = falta(somar(refeicoes.map(macrosDaRefeicao)), alvo)
  const itens = refeicoes.flatMap((r) => r.itens)
  const nota = (fechou(f) ? 0 : 1 + 10 * (Math.abs(f.kcal) / alvo.kcal + Math.abs(f.prot) / alvo.prot + f.gord / alvo.gord)) + (ovosEm(refeicoes) > OVOS_NO_DIA ? 5 : 0) + (temFruta(itens) ? 0 : 0.5)
  return { refeicoes, falta: f, nota }
}

/** A semana com estes gramas. Dias iguais são calculados uma vez só. */
function fecharSemana(dias: DiaMontado[], g: Gramas, alvo: Alvo, p: Preferencias, desistir = Infinity): { dias: DiaPlano[]; nota: number } | null {
  const feitos = new Map<string, Dia>()
  let nota = 0
  const saida: DiaPlano[] = []
  for (const d of dias) {
    const chave = d.lugares.map((l) => ('fixa' in l ? `=${l.fixa.itens.map((i) => i.id + i.g)}` : 'marmita' in l ? itensDe(l.marmita).join() : `${l.slot}${l.pronto.prato.id}${l.pronto.itens.map((i) => i.id)}`)).join('|')
    let dia = feitos.get(chave)
    if (!dia) {
      dia = fecharDia(d, g, alvo, p)
      feitos.set(chave, dia)
    }
    nota += dia.nota
    if (nota >= desistir) return null
    // O pote tem data: os passos mudam entre a geladeira e o freezer.
    const refeicoes = dia.refeicoes.map((r, n) => {
      const l = d.lugares[n]!
      return 'fixa' in l ? l.fixa : 'marmita' in l ? montarMarmita(l.marmita, g, d.data) : r
    })
    saida.push({ data: d.data, bloco: d.bloco, refeicoes, alvo, falta: dia.falta, semOpcao: d.semOpcao })
  }
  return { dias: saida, nota }
}

const marmitasDe = (dias: DiaMontado[]) => dias.flatMap((d) => d.lugares.flatMap((l) => ('marmita' in l ? [l.marmita] : [])))

/** Perto do prato comum, todos; mais longe, um a cada tanto. */
const aosPoucos = <T,>(lista: T[]): T[] => lista.filter((_, i) => i < 12 || (i < 200 ? i % 12 === 0 : i % 90 === 0))

// ---- A semana ----

export const chaveDo = (data: DataLocal, slot: Slot): string => `${data}:${slot}`

/**
 * De `inicio` até o fim da próxima semana inteira. A semana começa no primeiro dia de cozinhar; se `inicio` cai
 * no meio, vem antes uma semana curta. `fixos` são refeições que ficam como estão: o que já foi para o pote.
 * `ontem` são as da véspera, que não muda: o café, o lanche e a ceia dela contam entre as 2 opções.
 * `passou` são as de hoje cuja hora já foi: não vale cozinhar um pote para elas.
 */
export function gerarMarmitas(inicio: DataLocal, p: Preferencias, alvo: Alvo, { semente = '', fixos = new Map(), passou = new Set(), ontem = [] }: { semente?: string; fixos?: ReadonlyMap<string, Refeicao>; passou?: ReadonlySet<string>; ontem?: readonly Refeicao[] } = {}): DiaPlano[] {
  const e = escolhaPossivel(p)
  if (!e) return gerarBloco(inicio, p, alvo, { semente })
  const carbo = cabe(e.carbo, p) ? e.carbo : undefined
  const feijao = [e.feijao, ...PARTES.feijao].find((id) => id !== undefined && PARTES.feijao.includes(id) && cabe(id, p))
  const curta = (Math.min(...e.dias) - diaDaSemana(inicio) + 7) % 7
  const semanas = [...(curta ? [{ bloco: inicio, n: curta }] : []), { bloco: somarDias(inicio, curta), n: 7 }]
  const r = sortear(`marmita|${semanas.at(-1)!.bloco}|${semente}`)
  const slots = slotsDe(p.quantas)
  const porTipo = { cafe: opcoesSimples('cafe', p), lanche: opcoesSimples('lanche', p), ceia: opcoesSimples('ceia', p) }
  const semOpcao = slots.filter((s) => SLOTS[s].tipo !== 'principal' && !porTipo[SLOTS[s].tipo as 'cafe'].length)
  const queridos = (id: string) => p.favoritas.includes(id) || Object.values(p.trocasDeRefeicao).includes(id)
  /** Duas opções de cada: uma nos dias pares, outra nos ímpares. */
  const fica = new Set([...ontem, ...slots.flatMap((s) => fixos.get(chaveDo(inicio, s)) ?? [])].map((x) => x.prato))
  const sortearPares = (livre = false) => {
    const par = (lista: PratoPronto[]) => {
      const sorteados = lista.map((x) => [r() - (queridos(x.prato.id) ? 0.4 : 0), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])
      const ja = livre ? undefined : sorteados.find((x) => fica.has(x.prato.id))
      const nova = sorteados.find((x) => x !== ja)
      if (!ja || !nova) return sorteados.slice(0, 2)
      return ontem.length ? [nova, ja] : [ja, nova]
    }
    return { cafe: par(porTipo.cafe), lanche: par(porTipo.lanche), ceia: par(porTipo.ceia) }
  }
  type Pares = ReturnType<typeof sortearPares>

  const montar = (pares: Pares): DiaMontado[] =>
    semanas.flatMap(({ bloco, n }) =>
      distribuir(e, Array.from({ length: n }, (_, i) => somarDias(bloco, i))).map((proteinas, i) => {
        const data = somarDias(bloco, i)
        const lugares = slots.flatMap((slot): Lugar[] => {
          const fixa = fixos.get(chaveDo(data, slot))
          if (fixa) return [{ fixa }]
          const { tipo } = SLOTS[slot]
          if (tipo !== 'principal') {
            const opcoes = pares[tipo]
            // Com dois lanches no dia, um de cada.
            const pronto = opcoes[(i + (slot === 'manha' ? 1 : 0)) % (opcoes.length || 1)]
            return pronto ? [{ slot, pronto }] : []
          }
          const proteina = proteinas[slot === 'almoco' ? 0 : 1]
          const legume = e.legumes[(e.proteinas.length > 1 ? e.proteinas.indexOf(proteina) : slot === 'almoco' ? 0 : 1) % (e.legumes.length || 1)]
          const cozinhar = ehPote(data, slot, e.quantas) && !passou.has(chaveDo(data, slot)) ? diaDeCozinhar(data, e.dias, inicio) : null
          return [{ marmita: { slot, proteina, legume, carbo, feijao, cozinhar } }]
        })
        return { data, bloco, semOpcao, lugares }
      }),
    )

  let melhor = null as { dias: DiaPlano[]; nota: number } | null
  const pronta = () => melhor?.nota === 0
  const primeira = montar(sortearPares())
  const novas = marmitasDe(primeira)
  const gramas = candidatos(novas, alvo, p)
  // As que já estão no pote dão o exemplo, quando a receita é a mesma.
  const igual = [...fixos.values()].find((x) => {
    const m = lerMarmita(x)
    return m && novas.some((n) => n.carbo === m.carbo && n.proteina === m.proteina)
  })
  // Tudo já estava no pote: não há gramas para escolher.
  const lista = [...(igual ? [gramasDe(igual)] : []), ...(gramas.length ? gramas : [NADA])]
  const tentar = (dias: DiaMontado[], quais: Gramas[]) => {
    for (const g of quais) {
      const nova = fecharSemana(dias, g, alvo, p, melhor?.nota)
      if (nova) melhor = nova
      if (pronta()) return
    }
  }
  // Primeiro muda só o resto do dia. A marmita só se afasta do prato comum se nada disso fechar.
  let dias = primeira
  for (let t = 0; t < 14 && !pronta(); t++) {
    tentar(dias, lista.slice(0, 3))
    dias = montar(sortearPares())
  }
  for (let t = 0; t < 3 && !pronta(); t++) {
    tentar(dias, aosPoucos(lista))
    // Fechar a conta vale mais do que repetir o café da véspera.
    dias = montar(sortearPares(true))
  }
  return melhor!.dias
}

const NADA: Gramas = { carbo: 0, feijao: 0, proteina: 0, legume: 0 }
const gramasDe = (r: Refeicao): Gramas => {
  const proteina = r.itens.find((i) => idDaMarmita(i.id) === r.prato)!.id
  return { ...NADA, ...Object.fromEntries(r.itens.map((i) => [papelDe(i.id, proteina), i.g])) }
}

/** Lê de volta uma marmita guardada. */
function lerMarmita(r: Refeicao): Marmita | null {
  const ids = r.itens.map((i) => i.id)
  const proteina = ids.find((id) => idDaMarmita(id) === r.prato)
  const carbo = ids.find((id) => PARTES.carbo.includes(id))
  if (!r.marmita || !proteina) return null
  return { slot: r.slot, proteina, carbo, feijao: ids.find((id) => PARTES.feijao.includes(id)), legume: ids.find((id) => PARTES.legume.includes(id)), cozinhar: r.marmita.cozinhar }
}

/**
 * Mudou a meta: os pratos ficam. Primeiro muda só o resto do dia; se não fechar, a marmita muda, igual em todas.
 * As de `cozidas` já estão no pote e não mudam. Null quando algum prato não serve mais.
 */
export function reporcionarMarmitas(dias: readonly DiaPlano[], p: Preferencias, alvo: Alvo, cozidas: ReadonlySet<string> = new Set()): DiaPlano[] | null {
  const montados: DiaMontado[] = []
  let atual = null as Gramas | null
  let deOvo = false
  for (const { data, bloco, semOpcao, refeicoes } of dias) {
    const lugares: Lugar[] = []
    for (const r of refeicoes) {
      if (cozidas.has(chaveDo(data, r.slot))) {
        lugares.push({ fixa: r })
        continue
      }
      const marmita = lerMarmita(r)
      if (marmita) {
        // O ovo anda por unidade: só dá o exemplo se não houver outra.
        if (!atual || (deOvo && marmita.proteina !== 'ovo-cozido')) {
          atual = gramasDe(r)
          deOvo = marmita.proteina === 'ovo-cozido'
        }
        lugares.push({ marmita })
        continue
      }
      const x = comoEsta(r, p, simplificar)
      if (!x) return null
      lugares.push({ slot: x.slot, pronto: { ...x.pronto, itens: x.pronto.itens.map(emDezenas) } })
    }
    montados.push({ data, bloco, semOpcao, lugares })
  }
  let melhor = null as { dias: DiaPlano[]; nota: number } | null
  const lista = candidatos(marmitasDe(montados), alvo, p)
  for (const g of [atual ?? NADA, ...aosPoucos(lista)]) {
    melhor = fecharSemana(montados, g, alvo, p, melhor?.nota) ?? melhor
    if (melhor?.nota === 0) break
  }
  return melhor?.dias ?? null
}

/** A mesma refeição com outra proteína, sem mexer nos gramas. Com `pronta`, o pote já existe: a nova é feita na hora. */
export function outrasMarmitas(atual: Refeicao, p: Preferencias, data: DataLocal = '', pronta = false): Refeicao[] {
  const m = lerMarmita(atual)
  if (!m) return []
  const g = gramasDe(atual)
  const cozinhar = pronta ? null : m.cozinhar
  return opcoesDaEscolha(p).proteina.filter((id) => id !== m.proteina).map((proteina) => montarMarmita({ ...m, proteina, cozinhar }, g, data))
}

/** O mesmo prato sem o pote: feito na hora. */
export function semPote(r: Refeicao, data: DataLocal): Refeicao {
  const m = lerMarmita(r)
  return m ? montarMarmita({ ...m, cozinhar: null }, gramasDe(r), data) : r
}

/** As marmitas que cabem onde há um prato comum, com a receita das outras da semana. Com `pronta`, o pote já existe: a nova é feita na hora. */
export function marmitasPara(dias: readonly DiaPlano[], data: DataLocal, slot: Slot, p: Preferencias, hoje: DataLocal, pronta = false): Refeicao[] {
  const e = escolhaPossivel(p)
  const outras = dias.flatMap((d) => d.refeicoes.flatMap((r) => (lerMarmita(r) && (d.data !== data || r.slot !== slot) ? [{ longe: Math.abs(Date.parse(d.data) - Date.parse(data)), r }] : []))).sort((a, b) => a.longe - b.longe).map((x) => x.r)
  const modelo = outras.find((r) => r.prato !== idDaMarmita('ovo-cozido')) ?? outras[0]
  if (!e || !modelo) return []
  const dia = diaDeCozinhar(data, e.dias, hoje)
  const cozinha = e.dias.includes(diaDaSemana(dia)) || outras.some((r) => r.marmita!.cozinhar === dia)
  const cozinhar = !pronta && ehPote(data, slot, e.quantas) && cozinha ? dia : null
  const m = lerMarmita(modelo)!
  const { proteina } = opcoesDaEscolha(p)
  return [...e.proteinas, ...proteina.filter((id) => !e.proteinas.includes(id))].map((id) => {
    const igual = outras.find((r) => r.prato === idDaMarmita(id))
    return montarMarmita({ ...m, ...(igual && { legume: lerMarmita(igual)!.legume }), proteina: id, slot, cozinhar }, gramasDe(modelo), data)
  }).filter((r) => refeicaoPermitida(r, p))
}

export const semMarmita = (dias: readonly DiaPlano[]): boolean => !dias.some((d) => d.refeicoes.some((r) => r.marmita))
