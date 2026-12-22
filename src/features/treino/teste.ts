import { abaixo, acima, andar, type Regras } from './degraus'
import { info } from './exercicios'
import { cargaDeTrabalho, faixa, validas, type ItemSessao, type Resposta, type Serie } from './series'

const TESTES = 3
/** Enquanto a resposta for "6 ou mais", a carga ainda está longe: vale testar mais. */
const TESTES_LEVES = 5

export type Origem = 'inicio' | 'continua' | 'refazer' | Exclude<Resposta, 'esperando'>

export type EstadoTeste =
  /** A próxima série é um teste. */
  | { fase: 'testar'; kg: number; numero: number; origem: Origem }
  /** Falta dizer quantas ainda sairiam. */
  | { fase: 'perguntar'; serie: Serie }
  /** A carga de hoje. "fechou" falso: o teste continua no próximo treino. "pesada": é a menor que existe, e pesou. */
  | { fase: 'fim'; kg: number; fechou: boolean; pesada?: true }

/** O mínimo é o da faixa em que o teste foi feito, que pode não ser a de hoje. */
type Teste = Serie & { min: number }

type Veredito = 'pesada' | 'certa' | 'leve' | 'repetir'

/** Quantas repetições a ficha manda sobrar decide se 4–5 já está bom. */
function veredito(s: Teste, rir: string): Veredito {
  if (s.n < s.min) return 'pesada'
  switch (s.teste) {
    case 'nao-cheguei':
    case '0-1':
      return 'pesada'
    case '2-3':
      return 'certa'
    case '4-5':
      return Number(rir.at(-1)) >= 3 ? 'certa' : 'leve'
    case '6+':
      return 'leve'
    default:
      return 'repetir'
  }
}

/** O que os testes dizem até aqui. `hoje` é quantos foram neste treino: o limite é por treino. */
function avaliar(testes: Teste[], hoje: number, id: string, { rir = '3', degrau }: Regras): Exclude<EstadoTeste, { fase: 'perguntar' }> {
  const ultimo = testes.at(-1)!
  const kg = ultimo.kg ?? 0
  const v = veredito(ultimo, rir)
  const resposta = ultimo.n < ultimo.min ? 'nao-cheguei' : ultimo.teste === 'esperando' ? 'nao-sei' : ultimo.teste!
  const cargas = (tipo: Veredito[]) => testes.filter((s) => tipo.includes(veredito(s, rir))).map((s) => s.kg ?? 0)
  /** A menor carga que já pesou: dali para cima, nada mais é sugerido. */
  const teto = Math.min(Infinity, ...cargas(['pesada']))
  /** A maior que já ficou leve. */
  const piso = Math.max(-1, ...cargas(['leve']).filter((k) => k < teto))
  if (v === 'certa' && kg < teto) return { fase: 'fim', kg, fechou: true }

  let alvo: number | null = kg
  if (v === 'leve') alvo = resposta === '6+' ? andar(id, kg, 1.25, degrau) : acima(id, kg, degrau)
  if (v === 'pesada') alvo = resposta === '0-1' ? abaixo(id, kg, degrau) : andar(id, kg, 0.8, degrau)
  if (alvo === null) return { fase: 'fim', kg, fechou: true, pesada: true }

  if (alvo >= teto || (v === 'pesada' && alvo <= piso)) {
    if (piso < 0) {
      // Só acontece se a pessoa repetiu à mão uma carga que já tinha pesado.
      const menor = abaixo(id, teto, degrau)
      if (menor === null) return { fase: 'fim', kg: teto, fechou: true, pesada: true }
      alvo = menor
    } else {
      const entre: number[] = []
      for (let k = acima(id, piso, degrau); k < teto; k = acima(id, k, degrau)) entre.push(k)
      // Vizinhas: a certa está entre dois degraus, e fica a menor.
      if (!entre.length) return { fase: 'fim', kg: piso, fechou: true }
      alvo = v === 'pesada' ? entre[Math.floor((entre.length - 1) / 2)]! : entre.at(-1)!
    }
  }
  if (hoje < TESTES || (hoje < TESTES_LEVES && resposta === '6+')) {
    return { fase: 'testar', kg: alvo, numero: hoje + 1, origem: resposta }
  }
  const melhor = v === 'repetir' && kg < teto ? kg : piso >= 0 ? piso : alvo
  return { fase: 'fim', kg: melhor, fechou: false }
}

const valeNoTeste = (item: ItemSessao, s: Serie): boolean => !item.refazer || s.em >= item.refazer.desde

function testesDe(item: ItemSessao): Teste[] {
  const { min } = faixa(item.reps)
  return item.feitas.filter((s) => s.teste && valeNoTeste(item, s)).map((s) => ({ ...s, min }))
}

/** Os testes que ficaram abertos nos treinos anteriores. Se a pessoa treinou com outra carga, vale a dela. */
function herdados([ultima, ...antes]: ItemSessao[], regras: Regras): Teste[] {
  const proprios = ultima ? testesDe(ultima) : []
  if (!ultima || !proprios.length) return []
  const testes = [...(ultima.refazer ? [] : herdados(antes, regras)), ...proprios]
  // Parou no meio, sem fazer nenhuma série: continua dali.
  if (!validas(ultima).some((s) => valeNoTeste(ultima, s))) return testes
  const r = avaliar(testes, proprios.length, ultima.exercicio, regras)
  return r.fase === 'fim' && !r.fechou && r.kg === cargaDeTrabalho(ultima) ? testes : []
}

/**
 * O histórico que vale para o teste. Se esta faixa já tem séries próprias, um teste aberto em outra
 * não diz nada sobre ela: cada faixa segue a própria progressão.
 */
function daFaixa(item: ItemSessao, anteriores: ItemSessao[]): ItemSessao[] {
  const iguais = anteriores.filter((a) => a.reps === item.reps)
  return iguais.some((a) => validas(a).length) ? iguais : anteriores
}

/** Em que ponto do teste de carga está o exercício. null quando não há teste. */
export function estadoTeste(item: ItemSessao, historico: ItemSessao[], regras: Regras): EstadoTeste | null {
  const anteriores = daFaixa(item, historico)
  const { inicial } = regras
  if (inicial === undefined || ['corpo', 'nenhuma'].includes(info(item.exercicio).carga)) return null
  const proprios = testesDe(item)
  const antes = item.refazer ? [] : herdados(anteriores, regras)
  // Quem já tem carga não testa, a não ser que o teste tenha ficado aberto ou que peça para refazer.
  if (!proprios.length && !item.refazer && (validas(item).length || (!antes.length && anteriores.some((a) => validas(a).length)))) return null

  const ultimo = proprios.at(-1)
  const desde = ultimo?.em ?? item.refazer?.desde ?? ''
  const depois = validas(item).find((s) => !s.teste && s.em > desde)
  const testes = [...antes, ...proprios]
  if (depois) {
    const r = ultimo && avaliar(testes, proprios.length, item.exercicio, regras)
    return r?.fase === 'fim' ? r : { fase: 'fim', kg: depois.kg ?? 0, fechou: true }
  }
  if (ultimo?.teste === 'esperando') return { fase: 'perguntar', serie: item.feitas.find((s) => s.em === ultimo.em)! }
  if (ultimo) return avaliar(testes, proprios.length, item.exercicio, regras)
  if (!antes.length) return { fase: 'testar', kg: item.refazer?.kg ?? inicial, numero: 1, origem: item.refazer ? 'refazer' : 'inicio' }
  const r = avaliar(antes, 0, item.exercicio, regras)
  return r.fase === 'testar' ? { ...r, origem: 'continua' } : r
}

/**
 * O teste que acertou a carga conta como série; os outros, não. Refeito depois de cada resposta,
 * correção ou exclusão, porque uma muda o que a outra quer dizer.
 */
export function revalidar(item: ItemSessao, anteriores: ItemSessao[], regras: Regras): ItemSessao {
  const proprios = testesDe(item)
  const ultimo = proprios.at(-1)
  if (!ultimo) return item
  const antes = item.refazer ? [] : herdados(daFaixa(item, anteriores), regras)
  const r = avaliar([...antes, ...proprios], proprios.length, item.exercicio, regras)
  const acertou = ultimo.teste !== 'esperando' && r.fase === 'fim' && r.fechou && !r.pesada && r.kg === ultimo.kg
  const feitas = item.feitas.map((s) => {
    if (!proprios.some((p) => p.em === s.em)) return s
    const { aquecimento: _, ...serie } = s
    return s.em === ultimo.em && acertou ? serie : { ...serie, aquecimento: true as const }
  })
  return { ...item, feitas }
}

/** Refazer começa cerca de 10% abaixo da última carga. */
export const inicioDoNovoTeste = (id: string, kg: number, degrau?: number): number => andar(id, kg, 0.9, degrau) ?? kg
