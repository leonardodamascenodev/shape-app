import { somarDias, type DataLocal } from '../../lib/datas'
import { alimentoDe, cabe, ingrediente, macrosDe, somar, ZERO, type Filtro, type IngredienteId, type Macros } from './ingredientes'
import { falta, fechou, resolver, type Alvo, type Falta } from './porcoes'
import { carneVermelha, comExtra, equivalente, itemPronto, prepararPrato, PRATO, PRATOS, PREPAROS, temFruta, TODOS_OS_PRATOS, type PratoPronto, type PreparoId, type TipoPrato, type TrocasDeAlimento } from './pratos'

export const SLOTS = {
  cafe: { nome: 'Café da manhã', curto: 'Café', tipo: 'cafe', hora: '07:00' },
  manha: { nome: 'Lanche da manhã', curto: 'Lanche', tipo: 'lanche', hora: '10:00' },
  almoco: { nome: 'Almoço', curto: 'Almoço', tipo: 'principal', hora: '12:30' },
  lanche: { nome: 'Lanche da tarde', curto: 'Lanche', tipo: 'lanche', hora: '16:00' },
  jantar: { nome: 'Jantar', curto: 'Jantar', tipo: 'principal', hora: '19:30' },
  ceia: { nome: 'Ceia', curto: 'Ceia', tipo: 'ceia', hora: '22:00' },
} as const satisfies Record<string, { nome: string; curto: string; tipo: TipoPrato; hora: string }>
export type Slot = keyof typeof SLOTS
export const SLOT_IDS = Object.keys(SLOTS) as Slot[]

/** Quanto do dia cabe a cada refeição. */
export const COTAS: Record<3 | 4 | 5 | 6, Partial<Record<Slot, number>>> = {
  3: { cafe: 0.28, almoco: 0.38, jantar: 0.34 },
  4: { cafe: 0.24, almoco: 0.3, lanche: 0.18, jantar: 0.28 },
  5: { cafe: 0.21, almoco: 0.27, lanche: 0.17, jantar: 0.25, ceia: 0.1 },
  6: { cafe: 0.18, manha: 0.12, almoco: 0.25, lanche: 0.13, jantar: 0.23, ceia: 0.09 },
}
export type Quantas = keyof typeof COTAS
export const slotsDe = (quantas: Quantas): Slot[] => SLOT_IDS.filter((s) => s in COTAS[quantas])

export type Modo = 'marmita' | 'equilibrado' | 'variado' | 'simples'

/** O que a pessoa escolhe antes de montar as marmitas. */
export type EscolhaMarmita = {
  carbo: IngredienteId
  /** Só quando trocado "sempre": o comum é o carioca. */
  feijao?: IngredienteId
  /** Uma ou duas. */
  proteinas: IngredienteId[]
  legumes: IngredienteId[]
  quantas: 14 | 10 | 7 | 5
  /** Dias de cozinhar. 0 = domingo. */
  dias: number[]
}

export type Preferencias = Filtro & {
  quantas: Quantas
  modo: Modo
  /** Minutos para cozinhar num dia comum. */
  tempo: 20 | 40 | 60
  orcamento: 'apertado' | 'normal'
  favoritas: readonly string[]
  naoGosto: readonly string[]
  trocasDeAlimento: TrocasDeAlimento
  /** "Sempre": { 'bife': 'omelete' } usa a omelete no lugar do bife. */
  trocasDeRefeicao: Record<string, string>
  /** Ausente em quem nunca usou o modo Marmita. */
  marmita?: EscolhaMarmita
}

export type ItemPlano = { id: IngredienteId; g: number } & Macros
export type Refeicao = { slot: Slot; prato: string; nome: string; passos: string[]; preparo?: PreparoId; extras?: IngredienteId[]; itens: ItemPlano[]
  /** Segue a receita da semana. `cozinhar` é o dia em que o pote é feito; null, no prato, na hora. */
  marmita?: { cozinhar: DataLocal | null }
}
export type DiaPlano = {
  data: DataLocal
  /** Primeiro dia do bloco de 7. */
  bloco: DataLocal
  refeicoes: Refeicao[]
  alvo: Alvo
  /** O que ficou fora da tolerância. */
  falta: Falta
  /** Refeições sem nenhuma opção com as restrições de agora. */
  semOpcao: Slot[]
}

export const totalDe = (itens: readonly Macros[]): Macros => somar(itens)
export const macrosDaRefeicao = (r: Pick<Refeicao, 'itens'>): Macros => somar(r.itens)
export const macrosDoDia = (d: Pick<DiaPlano, 'refeicoes'>): Macros => somar(d.refeicoes.map(macrosDaRefeicao))

export const itemPlano = (id: IngredienteId, g: number): ItemPlano => ({ id, g, ...macrosDe(alimentoDe(id).por100, g) })

export function montarRefeicao(slot: Slot, pronto: PratoPronto, gramas: number[]): Refeicao {
  const { prato, nome, passos, itens } = pronto
  // Com a proteína trocada, a panela já não é a mesma.
  const daPanela = prato.preparo && prato.tipo === 'principal' && itens.some((i) => i.id === PREPAROS[prato.preparo!].ingrediente)
  return { slot, prato: prato.id, nome, passos, ...(daPanela && { preparo: prato.preparo }), itens: itens.map((i, n) => itemPlano(i.id, gramas[n]!)) }
}

// ---- Sorteio repetível: a mesma semente dá sempre a mesma semana. ----

export type Sorteio = () => number
export function sortear(semente: string): Sorteio {
  let h = 1779033703 ^ semente.length
  for (const c of semente) h = Math.imul(h ^ c.charCodeAt(0), 3432918353)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const inteiro = (r: Sorteio, n: number) => Math.floor(r() * n)

// ---- Opções ----

/** Os pratos que a pessoa pode e quer comer. O tempo e o orçamento só valem enquanto sobrar escolha. */
export function opcoes(tipo: TipoPrato, p: Preferencias): PratoPronto[] {
  const todos = PRATOS.filter((x) => x.tipo === tipo).flatMap((x) => prepararPrato(x, p, p.trocasDeAlimento) ?? [])
  const comuns = todos.filter((x) => !x.prato.reserva)
  const cabem = comuns.length >= (tipo === 'principal' ? 12 : 4) ? comuns : todos
  const queridos = cabem.filter((x) => !p.naoGosto.includes(x.prato.id) && !(x.prato.id in p.trocasDeRefeicao && cabem.some((y) => y.prato.id === p.trocasDeRefeicao[x.prato.id])))
  const minimo = tipo === 'principal' ? 6 : 3
  let lista = queridos.length ? queridos : []
  const afinar = (f: (x: PratoPronto) => boolean) => {
    const menos = lista.filter(f)
    if (menos.length >= minimo) lista = menos
  }
  if (p.orcamento === 'apertado') afinar((x) => !x.itens.some((i) => ingrediente(i.id).caro))
  afinar((x) => x.prato.minutos <= p.tempo)
  return lista
}

/** Trocas "sempre" também fazem a escolhida aparecer mais. */
const querida = (id: string, p: Preferencias) => p.favoritas.includes(id) || Object.values(p.trocasDeRefeicao).includes(id)

// ---- Almoços e jantares do bloco ----

/** De 14 almoços e jantares: menos de um terço. */
export const VERMELHAS_NA_SEMANA = 4

const LIMITE = {
  equilibrado: { preparos: 5, pratos: 9 },
  simples: { preparos: 4, pratos: 5 },
  variado: { preparos: 14, pratos: 12 },
  // Só quando nenhuma proteína da marmita serve, e a semana sai dos pratos comuns.
  marmita: { preparos: 4, pratos: 5 },
} as const
const poucos = (m: Modo) => m === 'simples' || m === 'marmita'
/** A sobra dura 3 dias na geladeira. */
export const DIAS_NA_GELADEIRA = 3
const FEIJOES: ReadonlySet<string> = new Set(['feijao', 'feijao-preto', 'fradinho', 'lentilha', 'grao-de-bico'])

const DE_OVO: ReadonlySet<PreparoId> = new Set<PreparoId>(['ovos', 'ovos-na-hora'])
/** Rendem menos proteína: dois no mesmo dia deixam a conta difícil de fechar. */
const LEVES: ReadonlySet<PreparoId> = new Set<PreparoId>(['ovos', 'ovos-na-hora', 'sardinha', 'grao', 'lentilha', 'tofu'])

/** Quantas refeições saem de cada vez que se cozinha: o que não congela, ou não espera, pede outra panela. */
export function levas(preparo: PreparoId, dias: number[]): number[] {
  const p: { congela: boolean; naHora?: true } = PREPAROS[preparo]
  if (p.naHora) return dias.map(() => 1)
  if (p.congela) return [dias.length]
  const saida: number[] = []
  let inicio = -Infinity
  for (const d of dias) {
    if (d - inicio > DIAS_NA_GELADEIRA) {
      inicio = d
      saida.push(0)
    }
    saida[saida.length - 1]! += 1
  }
  return saida
}

function custoDosPrincipais(s: PratoPronto[], p: Preferencias, antes: string[]): number {
  let c = 0
  const id = (i: number) => s[i]?.prato.id ?? antes.at(i)
  const porPreparo = new Map<PreparoId, number[]>()
  const pratos = new Map<string, number>()
  const feijoes = new Set<string>()
  let vermelhas = 0
  let peixe = false
  s.forEach((x, i) => {
    const dia = Math.floor(i / 2)
    const preparo = x.prato.preparo!
    porPreparo.set(preparo, [...(porPreparo.get(preparo) ?? []), dia])
    pratos.set(x.prato.id, (pratos.get(x.prato.id) ?? 0) + 1)
    vermelhas += Number(carneVermelha(x.itens))
    peixe ||= preparo === 'peixe' || preparo === 'sardinha'
    for (const it of x.itens) if (FEIJOES.has(it.id)) feijoes.add(it.id)
    if (i % 2) {
      if (id(i - 1) === x.prato.id) c += 60
      else if (s[i - 1]!.prato.preparo === preparo) c += 7
      // Ovo no almoço e no jantar passa do limite do dia.
      if (DE_OVO.has(preparo) && DE_OVO.has(s[i - 1]!.prato.preparo!)) c += 15
      if (LEVES.has(preparo) && LEVES.has(s[i - 1]!.prato.preparo!)) c += 6
    } else {
      const ontem = i >= 2 ? id(i - 2) : antes.at(-2)
      if (ontem === x.prato.id) c += 60
    }
    if (querida(x.prato.id, p)) c -= 1.2
    if (antes.includes(x.prato.id)) c += 0.5
  })
  c += 40 * Math.max(0, vermelhas - VERMELHAS_NA_SEMANA)
  if (!peixe) c += 2.5
  const { preparos, pratos: quantosPratos } = LIMITE[p.modo]
  let vezes = 0
  for (const [preparo, dias] of porPreparo) {
    const quantas = levas(preparo, dias)
    vezes += quantas.length
    c += (p.modo === 'variado' ? 1 : 25) * quantas.filter((n) => n < 2).length
    if (dias.length > 4) c += 2 * (dias.length - 4)
  }
  c += 30 * Math.max(0, vezes - preparos)
  c += poucos(p.modo) ? 3 * Math.max(0, pratos.size - quantosPratos) : 2.5 * Math.max(0, quantosPratos - pratos.size)
  for (const n of pratos.values()) c += (poucos(p.modo) ? 1 : 4) * Math.max(0, n - (poucos(p.modo) ? 4 : 2))
  if (p.modo !== 'variado') c += 2 * Math.max(0, feijoes.size - 2)
  return c
}

type Reforco = [PreparoId, dia: number]
/** O que, no almoço e no jantar, sai de uma panela. */
const PANELA_DO_REFORCO: Partial<Record<IngredienteId, PreparoId>> = { frango: 'frango', sardinha: 'sardinha', tofu: 'tofu' }

/** Quantas vezes se cozinha, e quantas delas servem uma refeição só. */
function contarPanelas(s: PratoPronto[], reforcos: Reforco[]): { vezes: number; sozinhas: number } {
  const dias = new Map<PreparoId, number[]>()
  for (const [preparo, dia] of [...s.map((x, i): Reforco => [x.prato.preparo!, Math.floor(i / 2)]), ...reforcos].sort((a, b) => a[1] - b[1])) dias.set(preparo, [...(dias.get(preparo) ?? []), dia])
  const todas = [...dias].flatMap(([preparo, d]) => levas(preparo, d))
  return { vezes: todas.length, sozinhas: todas.filter((n) => n < 2).length }
}

/** 14 lugares: almoço e jantar de 7 dias. */
function escolherPrincipais(lista: PratoPronto[], p: Preferencias, antes: string[], r: Sorteio): PratoPronto[] {
  if (!lista.length) return []
  let melhor: { c: number; s: PratoPronto[] } | null = null
  const um = () => lista[inteiro(r, lista.length)]!
  for (let tentativa = 0; tentativa < 10; tentativa++) {
    // Começa já com poucas panelas: juntar depois é mais difícil.
    const panelas = [...new Set(lista.map((x) => x.prato.preparo))].map((x) => [r(), x] as const).sort((a, b) => a[0] - b[0]).slice(0, LIMITE[p.modo].preparos).map((x) => x[1])
    const dessas = lista.filter((x) => panelas.includes(x.prato.preparo))
    let s = Array.from({ length: 14 }, () => dessas[inteiro(r, dessas.length)]!)
    let c = custoDosPrincipais(s, p, antes)
    for (let i = 0; i < 2200; i++) {
      const t = [...s]
      const a = inteiro(r, 14)
      const sorte = r()
      if (sorte < 0.4) t[a] = um()
      else if (sorte < 0.7) {
        const b = inteiro(r, 14)
        ;[t[a], t[b]] = [t[b]!, t[a]!]
      } else {
        // Aproveita uma panela que já está na semana.
        const mesmo = lista.filter((x) => x.prato.preparo === s[inteiro(r, 14)]!.prato.preparo)
        t[a] = mesmo[inteiro(r, mesmo.length)] ?? um()
      }
      const novo = custoDosPrincipais(t, p, antes)
      // Aceita piorar um pouco no começo, para não ficar preso.
      if (novo <= c || r() < Math.exp((c - novo) / (4 * (1 - i / 2200) + 0.05))) [s, c] = [t, novo]
      if (!melhor || c < melhor.c) melhor = { c, s }
    }
  }
  return melhor!.s
}

// ---- O dia inteiro ----

export const OVOS_NO_DIA = 4
const ovosDe = (pratos: PratoPronto[]) => pratos.flatMap((x) => x.itens).filter((i) => i.id === 'ovo' || i.id === 'ovo-cozido')

type Dia = { slot: Slot; pronto: PratoPronto; extras?: IngredienteId[] }[]

/** Quem come pouco precisa de porções menores que as da receita; quem come muito, de um pouco mais de carne. */
function folga(pronto: PratoPronto, kcal: number): PratoPronto {
  if (kcal >= 1700 && kcal <= 3000) return pronto
  const itens = pronto.itens.map((i) => {
    if (i.fixo) return i
    const ing = ingrediente(i.id)
    if (kcal < 1700) return { ...i, min: Math.min(i.min, ing.min) }
    return { ...i, max: i.min + Math.floor((i.max * 1.3 - i.min) / i.passo) * i.passo }
  })
  return { ...pronto, itens }
}

export function porcionar(dia: Dia, alvo: Alvo, quantas: Quantas): { refeicoes: Refeicao[]; falta: Falta } {
  const cotas = COTAS[quantas]
  const soma = dia.reduce((n, d) => n + (cotas[d.slot] ?? 0), 0) || 1
  const prontos = dia.map(({ slot, pronto, extras = [] }) => ({ slot, extras, pronto: folga(comExtra(pronto, extras), alvo.kcal) }))
  const gramas = resolver(prontos.map(({ slot, pronto }) => ({ prato: pronto, tipo: pronto.prato.tipo, cota: (cotas[slot] ?? 0.1) / soma })), alvo)
  const refeicoes = prontos.map(({ slot, pronto, extras }, n) => ({ ...montarRefeicao(slot, pronto, gramas[n]!), ...(extras.length && { extras }) }))
  return { refeicoes, falta: falta(somar(refeicoes.map(macrosDaRefeicao)), alvo) }
}

const TENTATIVAS = 24
/** O que mais ajuda a proteína sem pesar nas calorias, do mais simples ao menos comum. */
const REFORCOS: IngredienteId[] = ['iogurte', 'ovo-cozido', 'minas', 'tofu', 'bebida-soja', 'frango', 'sardinha']
const peso = (f: Falta, alvo: Alvo) => Math.abs(f.kcal) / alvo.kcal + Math.abs(f.prot) / alvo.prot + f.gord / alvo.gord

/** Um bloco de 7 dias a partir de `inicio`. `antes` são os almoços e jantares do bloco anterior, em ordem. */
export function gerarBloco(inicio: DataLocal, p: Preferencias, alvo: Alvo, { antes = [], semente = '' }: { antes?: string[]; semente?: string } = {}): DiaPlano[] {
  const r = sortear(`${inicio}|${semente}`)
  const slots = slotsDe(p.quantas)
  const porTipo = { cafe: opcoes('cafe', p), principal: opcoes('principal', p), lanche: opcoes('lanche', p), ceia: opcoes('ceia', p) }
  const semOpcao = slots.filter((s) => !porTipo[SLOTS[s].tipo].length)
  const principais = escolherPrincipais(porTipo.principal, p, antes, r)
  const uso = new Map<string, number>()
  const maximo = poucos(p.modo) ? 4 : 2
  const dias: DiaPlano[] = []
  const reforcos: Reforco[] = []
  let ontem: Partial<Record<Slot, string>> = {}
  // Dois dias sem fechar: com estas respostas não dá, e insistir só faria a pessoa esperar.
  let semFechar = 0

  for (let d = 0; d < 7; d++) {
    const data = somarDias(inicio, d)
    type Tentativa = { nota: number; dia: Dia; refeicoes: Refeicao[]; falta: Falta }
    let melhor: Tentativa | null = null
    const avaliar = (dia: Dia, nota: number): Tentativa => {
      const saida = porcionar(dia, alvo, p.quantas)
      const itens = saida.refeicoes.flatMap((x) => x.itens)
      const ovos = itens.filter((i) => i.id === 'ovo' || i.id === 'ovo-cozido').reduce((n, i) => n + i.g / 45, 0)
      const ruim = peso(saida.falta, alvo) * 10 + (fechou(saida.falta) ? 0 : 1) + (ovos > OVOS_NO_DIA ? 10 : 0) + (temFruta(itens) ? 0 : 0.5)
      return { nota: nota + ruim, dia, ...saida }
    }
    const montar = (): Tentativa | null => {
      const dia: Dia = []
      const postos: PratoPronto[] = []
      const fixos = principais.length ? [principais[2 * d]!, principais[2 * d + 1]!] : []
      const frangoPronto = principais.slice(Math.max(0, 2 * d - 2 * DIAS_NA_GELADEIRA), 2 * d + 2).some((x) => x.prato.preparo === 'frango')
      let nota = 0
      for (const slot of slots) {
        const { tipo } = SLOTS[slot]
        if (tipo === 'principal') {
          const pronto = fixos[slot === 'almoco' ? 0 : 1]
          if (pronto) dia.push({ slot, pronto })
          continue
        }
        const lista = porTipo[tipo]
        if (!lista.length) continue
        const custos = lista.map((x) => {
          const id = x.prato.id
          let c = r() * 2
          if ((uso.get(id) ?? 0) >= maximo) c += 6 * ((uso.get(id) ?? 0) - maximo + 1)
          if (ontem[slot] === id && !poucos(p.modo)) c += 8
          if (postos.some((y) => y.prato.id === id)) c += 30
          // O sanduíche de frango usa a sobra: sem panela de frango por perto, não.
          if (x.prato.preparo === 'frango' && !frangoPronto) c += 20
          if (ovosDe([x]).length && ovosDe([...postos, ...fixos]).length) c += 10
          if (querida(id, p)) c -= 1.5
          return c
        })
        const n = custos.indexOf(Math.min(...custos))
        nota += Math.max(0, custos[n]! - 2) * 0.01
        postos.push(lista[n]!)
        dia.push({ slot, pronto: lista[n]! })
      }
      return dia.length ? avaliar(dia, nota) : null
    }
    const pronto = () => !!melhor && melhor.nota < 0.05
    const tentar = (vezes: number) => {
      for (let t = 0; t < vezes && !pronto(); t++) {
        const nova = montar()
        if (nova && (!melhor || nova.nota < melhor.nota)) melhor = nova
      }
    }
    tentar(TENTATIVAS)
    // Ainda não fechou: outro prato no almoço ou no jantar, sem bagunçar as panelas da semana.
    const custo = principais.length ? custoDosPrincipais(principais, p, antes) : 0
    const panelas = contarPanelas(principais, reforcos)
    const semBagunca = (novos: Reforco[] = []) => {
      const { vezes, sozinhas } = contarPanelas(principais, [...reforcos, ...novos])
      return p.modo === 'variado' || (vezes <= Math.max(panelas.vezes, LIMITE[p.modo].preparos) && sozinhas <= panelas.sozinhas)
    }
    for (let t = 0; t < (semFechar > 1 ? 15 : 260) && !pronto() && principais.length; t++) {
      const lugar = 2 * d + inteiro(r, 2)
      const antigo = principais[lugar]!
      const novo = porTipo.principal[inteiro(r, porTipo.principal.length)]!
      principais[lugar] = novo
      const nota = (melhor as Tentativa | null)?.nota ?? Infinity
      if (novo !== antigo && semBagunca() && custoDosPrincipais(principais, p, antes) <= custo + (t < 45 ? 4 : t < 160 ? 12 : 24)) tentar(4)
      if (((melhor as Tentativa | null)?.nota ?? Infinity) >= nota) principais[lugar] = antigo
    }
    // Por fim, um reforço de proteína numa das refeições. No almoço e no jantar, só de uma panela que já existe.
    const panelasDoDia = (dia: Dia): Reforco[] => dia.flatMap((x) => (x.extras ?? []).flatMap((e): Reforco[] => (PANELA_DO_REFORCO[e] ? [[PANELA_DO_REFORCO[e], d]] : [])))
    for (let vez = 0; vez < 3; vez++) {
      const atual = melhor as Tentativa | null
      if (!atual || atual.falta.prot >= 0) break
      for (const id of REFORCOS.filter((x) => cabe(x, p) && !(p.orcamento === 'apertado' && ingrediente(x).caro && p.restricoes.length === 0))) {
        for (const [n, x] of atual.dia.entries()) {
          if (x.pronto.itens.some((i) => i.id === id) || x.extras?.length || (SLOTS[x.slot].tipo === 'principal') !== id in PANELA_DO_REFORCO) continue
          const dia = atual.dia.map((y, m) => (m === n ? { ...y, extras: [id] } : y))
          if (id in PANELA_DO_REFORCO && !semBagunca(panelasDoDia(dia))) continue
          const nova = avaliar(dia, 0.02)
          if (nova.nota < (melhor as Tentativa | null)!.nota) melhor = nova
        }
      }
      if (melhor === atual) break
    }
    const escolhido = melhor as Tentativa | null
    const refeicoes = escolhido?.refeicoes ?? []
    if (escolhido) reforcos.push(...panelasDoDia(escolhido.dia))
    semFechar = escolhido && fechou(escolhido.falta) ? 0 : semFechar + 1
    ontem = {}
    for (const x of refeicoes) {
      ontem[x.slot] = x.prato
      if (SLOTS[x.slot].tipo !== 'principal') uso.set(x.prato, (uso.get(x.prato) ?? 0) + 1)
    }
    dias.push({ data, bloco: inicio, refeicoes, alvo, falta: escolhido?.falta ?? falta(ZERO, alvo), semOpcao })
  }
  return dias
}

/** A refeição como está no dia, com as trocas que valem só desta vez. Null quando já não dá para refazer. */
export function comoEsta({ slot, prato, nome, passos, extras = [], itens }: Refeicao, p: Preferencias, ajustar: (x: PratoPronto) => PratoPronto = (x) => x): { slot: Slot; pronto: PratoPronto } | null {
  const receita = PRATO.get(prato)
  const original = receita && prepararPrato(receita, p)
  const base = original && ajustar(original)
  if (!base || base.itens.length + extras.length !== itens.length || itens.some((i) => !cabe(i.id, p))) return null
  const mesmos = base.itens.map((i, n) => i.id === itens[n]!.id)
  const prontos = itens.map(({ id }, n) => {
    const i = base.itens[n]
    if (!i) return itemPronto(id, ingrediente(id).min)
    return mesmos[n] ? i : itemPronto(id, equivalente(i.id, id, i.g), i.fixo ? { fixo: true } : {})
  })
  return { slot, pronto: { prato: receita, nome, passos, itens: prontos, proporcoes: base.proporcoes.filter(([a, b]) => mesmos[a] && mesmos[b]) } }
}

/** Mudou a meta: os pratos e as trocas ficam, as porções mudam. Null quando algum prato não serve mais. */
export function reporcionar(dia: DiaPlano, p: Preferencias, alvo: Alvo): DiaPlano | null {
  const prontos: Dia = []
  for (const r of dia.refeicoes) {
    const pronto = comoEsta(r, p)
    if (!pronto) return null
    prontos.push(pronto)
  }
  const { refeicoes, falta } = porcionar(prontos, alvo, p.quantas)
  return { ...dia, alvo, falta, refeicoes: refeicoes.map((r, n) => ({ ...r, ...(dia.refeicoes[n]!.extras && { extras: dia.refeicoes[n]!.extras }) })) }
}

/** Confere uma refeição guardada contra as respostas de agora. É a trava antes de mostrar. */
export const refeicaoPermitida = (r: Pick<Refeicao, 'itens'>, f: Filtro): boolean => r.itens.every((i) => i.id in INDICE && cabe(i.id, f))
const INDICE: Record<string, true> = Object.fromEntries(TODOS_OS_PRATOS.flatMap((x) => x.itens.flatMap((i) => i.de)).map((id) => [id, true as const]))
