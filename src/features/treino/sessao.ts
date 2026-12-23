import { dataLocal, type DataLocal } from '../../lib/datas'
import { faixa, validas, type ItemSessao, type Resposta, type Serie } from './series'
import { info } from './exercicios'
import { alvoDaTroca, semMarcas } from './edicao'
import type { Treino, TreinoId } from './plano'
import { comPausa } from './volta'

/** O treino em andamento. Tudo que muda nele passa pelas funções abaixo, que nunca alteram o objeto recebido. */
export type Sessao = {
  id: 'eu'
  /** O dia em que começou, mesmo que passe da meia-noite. */
  data: DataLocal
  inicio: string
  retomadaEm?: string
  treinoId: TreinoId
  /** Cópia da ficha original, para o histórico. */
  ficha: Treino
  itens: ItemSessao[]
  /** Posição em `itens`; null quando só falta o resumo. */
  atual: number | null
  /** A próxima série é de aquecimento. */
  aquecendo?: true
  /** Só em treino vindo da versão que pedia "Confirmar" depois do arraste. */
  concluindo: string | null
  descanso: { inicio: string; fim: string } | null
  /** Preenchidos no resumo, guardados na hora. */
  esforco?: number | null
  nota?: string
}

/** O que a pessoa confirma numa série. */
export type Valores = Pick<Serie, 'kg' | 'n' | 'tecnica' | 'faltou'>

const DESCANSO_AQUECIMENTO = 60
/** Depois de um teste com "6 ou mais" sobrando. */
const DESCANSO_TESTE_LEVE = 60
const PARADA_MS = 3 * 60 * 60 * 1000

const iso = (ms: number) => new Date(ms).toISOString()
const totalDe = (item: ItemSessao) => item.series + (item.extras ?? 0)

export const pendente = (item: ItemSessao): boolean => !item.pulado && validas(item).length < totalDe(item)
/** Há o que guardar: séries, ou testes de carga que continuam no próximo treino. */
export const temSeries = (s: Sessao): boolean => s.itens.some((i) => i.feitas.some((f) => !f.aquecimento || f.teste))

type AoCriar = {
  /** A carga em que começa o teste marcado na ficha, ou null se não há o que refazer. */
  inicioDoTeste?: (item: ItemSessao) => number | null
  /** Há quantos dias a pessoa está parada, para esse exercício. */
  parado?: (item: ItemSessao) => number | null
}

export function criar(ficha: Treino, agora: Date, { inicioDoTeste = () => null, parado = () => null }: AoCriar = {}): Sessao {
  return {
    id: 'eu',
    data: dataLocal(agora),
    inicio: agora.toISOString(),
    treinoId: ficha.id,
    ficha: semMarcas(ficha),
    itens: ficha.itens.map((i) => {
      const item: ItemSessao = { ...i, feitas: [] }
      const kg = i.testar ? inicioDoTeste(item) : null
      return kg === null ? comPausa(item, parado(item)) : { ...item, refazer: { kg, desde: agora.toISOString() } }
    }),
    atual: 0,
    concluindo: null,
    descanso: null,
  }
}

export function posicao(s: Sessao): { item: ItemSessao; indice: number; numero: number; total: number } | null {
  const item = s.atual === null ? undefined : s.itens[s.atual]
  if (!item) return null
  return { item, indice: s.atual!, numero: validas(item).length + 1, total: totalDe(item) }
}

const trocarItem = (itens: ItemSessao[], indice: number, item: ItemSessao) => itens.map((i, n) => (n === indice ? item : i))
const semPulo = ({ pulado: _, ...item }: ItemSessao): ItemSessao => item
const semAquecer = ({ aquecendo: _, ...s }: Sessao): Sessao => s

/** Fica no atual enquanto houver série; depois o próximo pendente, dando a volta até os que ficaram para trás. */
function avancar(s: Sessao): Sessao {
  const n = s.itens.length
  const partida = s.atual ?? 0
  for (let k = 0; k < n; k++) {
    const indice = (partida + k) % n
    if (pendente(s.itens[indice]!)) return { ...s, atual: indice }
  }
  return { ...s, atual: null, descanso: null, concluindo: null }
}

export const aquecer = (s: Sessao): Sessao => ({ ...s, aquecendo: true })
export const cancelarAquecimento = semAquecer

export const concluir = (s: Sessao, agora: Date): Sessao =>
  s.atual === null || s.concluindo ? s : { ...s, concluindo: agora.toISOString() }

export const cancelarConclusao = (s: Sessao): Sessao => ({ ...s, concluindo: null })

/** Só registra o que foi arrastado antes: um segundo "Confirmar" não acha nada para gravar. */
export function registrar(s: Sessao, valores: Valores): Sessao {
  const onde = posicao(s)
  if (!onde || !s.concluindo) return s
  const { item, indice } = onde
  const serie: Serie = { ...valores, em: s.concluindo, ...(s.aquecendo && { aquecimento: true as const }) }
  const segundos = s.aquecendo ? DESCANSO_AQUECIMENTO : item.descanso
  return avancar({
    ...semAquecer(s),
    itens: trocarItem(s.itens, indice, { ...item, feitas: [...item.feitas, serie] }),
    concluindo: null,
    descanso: { inicio: serie.em, fim: iso(Date.parse(serie.em) + segundos * 1000) },
  })
}

type ComoFazer = {
  /** Quantas séries o exercício tinha na tela: um segundo arraste não acha a mesma conta e não grava de novo. */
  vistas: number
  exercicio: string
  /** É um teste de carga: só passa a contar se acertar a carga. */
  teste?: boolean
}

/** Arrastou "Concluí a série": grava a meta e começa o descanso. */
export function fazer(s: Sessao, valores: Valores, agora: Date, { vistas, exercicio, teste }: ComoFazer): Sessao {
  const item = posicao(s)?.item
  if (!item || s.concluindo || item.exercicio !== exercicio || item.feitas.length !== vistas) return s
  if (!teste || s.aquecendo) return registrar(concluir(s, agora), valores)
  // Como aquecimento, a série não avança o exercício: ele espera a resposta.
  const feita = registrar({ ...concluir(s, agora), aquecendo: true }, valores)
  const inicio = agora.toISOString()
  return {
    ...feita,
    descanso: { inicio, fim: iso(agora.getTime() + item.descanso * 1000) },
    itens: feita.itens.map((i) => ({ ...i, feitas: i.feitas.map((f) => (f.em === inicio ? { ...f, teste: 'esperando' as const } : f)) })),
  }
}

/** Muda um exercício e volta a achar a vez: acertar o teste pode completar as séries dele. */
function mudarItem(s: Sessao, indice: number, item: ItemSessao): Sessao {
  const itens = trocarItem(s.itens, indice, item)
  return avancar({ ...s, itens, atual: s.atual === null || pendente(item) ? indice : s.atual })
}

/**
 * Responde "Quantas ainda sairiam?", ou volta a perguntar com 'esperando'. `revalidar` diz se o teste conta como série.
 */
export function responderTeste(s: Sessao, em: string, teste: Resposta, revalidar: (item: ItemSessao) => ItemSessao): Sessao {
  const indice = s.itens.findIndex((i) => i.feitas.some((f) => f.em === em && f.teste))
  const item = s.itens[indice]
  if (!item) return s
  const eraLeve = item.feitas.some((f) => f.em === em && f.teste === '6+')
  const feitas = item.feitas.map((f) => (f.em === em ? { ...f, teste } : f))
  const respondida = mudarItem(s, indice, revalidar({ ...item, feitas }))
  if (respondida.descanso?.inicio !== em) return respondida
  const { inicio, fim } = respondida.descanso
  const depoisDe = (segundos: number) => Date.parse(inicio) + segundos * 1000
  if (teste === '6+') return { ...respondida, descanso: { inicio, fim: iso(Math.min(Date.parse(fim), depoisDe(DESCANSO_TESTE_LEVE))) } }
  // Mudou de ideia: volta ao descanso do exercício.
  return eraLeve ? { ...respondida, descanso: { inicio, fim: iso(depoisDe(item.descanso)) } } : respondida
}

/** O exercício da vez está nos testes de carga: ainda não dá para dizer qual é a série. */
export function emTeste(s: Sessao): 'responder' | 'testando' | null {
  const ultima = posicao(s)?.item.feitas.at(-1)
  if (!ultima?.teste || !ultima.aquecimento) return null
  return ultima.teste === 'esperando' ? 'responder' : 'testando'
}

/** "Deu pra fazer assim?" Só mexe na resposta da série. */
export function responderTecnica(s: Sessao, em: string, resposta: Pick<Serie, 'tecnica' | 'faltou'>): Sessao {
  const itens = s.itens.map((i) => ({
    ...i,
    feitas: i.feitas.map((f) => {
      if (f.em !== em) return f
      const { tecnica: _, faltou: __, ...serie } = f
      return { ...serie, ...resposta }
    }),
  }))
  return { ...s, itens }
}

/** O teste novo manda na carga: pausa, volta e tentativa deixam de valer. */
export function refazerTeste(s: Sessao, kg: number, agora: Date): Sessao {
  const onde = posicao(s)
  if (!onde) return s
  const { retorno: _, voltar: __, tentar: ___, ...item } = onde.item
  return { ...semAquecer(s), itens: trocarItem(s.itens, onde.indice, { ...item, refazer: { kg, desde: agora.toISOString() } }) }
}

/** Muda só o exercício da vez. */
const noAtual = (s: Sessao, mudar: (item: ItemSessao) => ItemSessao): Sessao => {
  const onde = posicao(s)
  return onde ? { ...s, itens: trocarItem(s.itens, onde.indice, mudar(onde.item)) } : s
}

/** Segue como se não houvesse pausa. */
export const recusarVolta = (s: Sessao): Sessao => noAtual(s, (i) => (i.retorno ? { ...i, retorno: { ...i.retorno, recusado: true } } : i))

/** A carga nova pesou: as séries que faltam usam a anterior. */
export const voltarCarga = (s: Sessao, kg: number, n: number, agora: Date): Sessao => noAtual(s, (i) => ({ ...i, voltar: { kg, n, desde: agora.toISOString() } }))

/** Sobe hoje, embora a estimativa não recomende. */
export const tentar = (s: Sessao): Sessao => noAtual(s, (i) => ({ ...i, tentar: true }))
export const naoTentar = (s: Sessao): Sessao => noAtual(s, (i) => ({ ...i, semTentar: true }))

/** A série mais recente, em qualquer exercício. */
export function ultimaSerie(s: Sessao): { serie: Serie; indice: number } | null {
  let ultima: { serie: Serie; indice: number } | null = null
  s.itens.forEach((item, indice) => {
    for (const serie of item.feitas) if (!ultima || serie.em > ultima.serie.em) ultima = { serie, indice }
  })
  return ultima
}

export function desfazer(s: Sessao): Sessao {
  const ultima = ultimaSerie(s)
  if (!ultima) return s
  const { serie, indice } = ultima
  const antigo = semPulo(s.itens[indice]!)
  const item = { ...antigo, feitas: antigo.feitas.filter((f) => f.em !== serie.em) }
  const itens = trocarItem(s.itens, indice, item)
  const substituto = s.itens[indice + 1]
  if ((item.extras ?? 0) < 0 && !pendente(item) && substituto && !substituto.feitas.length) {
    // Trocado só com testes feitos: as séries foram todas para o substituto, e voltam.
    const { extras: _, ...inteiro } = item
    itens.splice(indice, 2, inteiro)
  }
  return {
    ...semAquecer(s),
    ...(serie.aquecimento && !serie.teste && { aquecendo: true as const }),
    itens,
    atual: indice,
    concluindo: null,
    descanso: null,
  }
}

/** Muda ou apaga (null) a série terminada em `em`. Horário e descanso ficam. */
export function corrigir(s: Sessao, em: string, nova: Valores | null, revalidar = (item: ItemSessao): ItemSessao => item): Sessao {
  const trocarSerie = (min: number, { tecnica: _, faltou: __, ...f }: Serie): Serie[] => {
    if (!nova) return []
    // "Não cheguei" corrigido para o mínimo ou mais: a resposta deixou de valer.
    const mudouTeste = f.teste === 'nao-cheguei' && nova.n >= min && nova.n !== f.n
    return [{ ...f, ...nova, ...(mudouTeste && { teste: 'esperando' as const }) }]
  }
  const itens = s.itens.map((item) => {
    if (!item.feitas.some((f) => f.em === em)) return item
    const feitas = item.feitas.flatMap((f) => (f.em === em ? trocarSerie(faixa(item.reps).min, f) : [f]))
    return revalidar({ ...item, feitas })
  })
  // Sem a série que abriu o descanso, ele não tem mais razão de ser.
  const descanso = !nova && s.descanso?.inicio === em ? null : s.descanso
  const mudada = { ...s, itens, descanso }
  if (s.atual === null) return avancar(mudada)
  // Um teste que deixou de contar, ou passou a contar, muda de quem é a vez.
  const indice = itens.findIndex((item, i) => item !== s.itens[i])
  const reabriu = indice >= 0 && !pendente(s.itens[indice]!) && pendente(itens[indice]!) && !!nova
  if (reabriu) return { ...mudada, atual: indice }
  return pendente(itens[s.atual]!) ? mudada : avancar(mudada)
}

export function ajustarDescanso(s: Sessao, segundos: number, agora: Date): Sessao {
  if (!s.descanso) return s
  const fim = Math.max(agora.getTime(), Date.parse(s.descanso.fim) + segundos * 1000)
  return { ...s, descanso: { ...s.descanso, fim: iso(fim) } }
}

export const pularDescanso = (s: Sessao): Sessao => ({ ...s, descanso: null })

export function pularExercicio(s: Sessao): Sessao {
  const onde = posicao(s)
  if (!onde) return s
  return avancar({
    ...semAquecer(s),
    itens: trocarItem(s.itens, onde.indice, { ...onde.item, pulado: true }),
    concluindo: null,
  })
}

const irPara = (s: Sessao, indice: number, item: ItemSessao): Sessao => ({
  ...semAquecer(s),
  itens: trocarItem(s.itens, indice, item),
  atual: indice,
  concluindo: null,
})

export const fazerAgora = (s: Sessao, indice: number): Sessao => irPara(s, indice, semPulo(s.itens[indice]!))

export function maisUmaSerie(s: Sessao, indice: number): Sessao {
  const item = semPulo(s.itens[indice]!)
  return irPara(s, indice, { ...item, extras: (item.extras ?? 0) + 1 })
}

/** As séries feitas ficam no exercício antigo; o novo recebe as que faltam. `sempre`: a ficha também mudou. */
export function trocar(s: Sessao, para: string, sempre = false): Sessao {
  const onde = posicao(s)
  if (!onde || s.itens.some((i) => i.exercicio === para)) return s
  const { item, indice, numero, total } = onde
  const { nome, porLado } = info(para)
  const novo: ItemSessao = {
    exercicio: para,
    nome,
    series: total - numero + 1,
    ...alvoDaTroca(item, para),
    ...(porLado && { porLado }),
    noLugarDe: sempre ? para : (item.noLugarDe ?? item.exercicio),
    feitas: [],
  }
  const comecou = item.feitas.length > 0
  // O antigo passa a prever só o que foi feito: se reabrir, não cobra de novo as séries que foram para o substituto.
  const antigo: ItemSessao = { ...item, extras: numero - 1 - item.series }
  const itens = s.itens.flatMap((i, n) => (n !== indice ? [i] : comecou ? [antigo, novo] : [novo]))
  return { ...semAquecer(s), itens, atual: comecou ? indice + 1 : indice, concluindo: null }
}

export const encerrar = (s: Sessao): Sessao =>
  avancar({ ...semAquecer(s), itens: s.itens.map((i) => (pendente(i) ? { ...i, pulado: true } : i)) })

export const retomar = (s: Sessao, agora: Date): Sessao => ({ ...s, retomadaEm: agora.toISOString() })

export function ultimaAtividade(s: Sessao): number {
  const instantes = [s.inicio, s.retomadaEm, s.concluindo, ultimaSerie(s)?.serie.em]
  return Math.max(...instantes.map((i) => (i ? Date.parse(i) : 0)))
}

/** Tempo demais sem registro: provavelmente a pessoa foi embora sem encerrar. */
export const parada = (s: Sessao, agora: number): boolean => agora - ultimaAtividade(s) >= PARADA_MS

/** Milissegundos de treino entre os instantes. Uma parada longa, como a noite até retomar no dia seguinte, não conta. */
export function tempoAtivo(instantes: string[]): number {
  const ordem = instantes.map((i) => Date.parse(i)).sort((a, b) => a - b)
  return ordem.slice(1).reduce((total, ms, i) => total + (ms - ordem[i]! < PARADA_MS ? ms - ordem[i]! : 0), 0)
}

/** O início, a volta depois de uma parada e cada série. */
export const instantesDe = (s: Pick<Sessao, 'inicio' | 'retomadaEm' | 'itens'>): string[] => [
  s.inicio,
  ...(s.retomadaEm ? [s.retomadaEm] : []),
  ...s.itens.flatMap((i) => i.feitas.map((f) => f.em)),
]
