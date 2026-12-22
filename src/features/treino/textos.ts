import { daMesmaFaixa, faixa, meta, sugerir, topoPara, validas, type ItemSessao, type Meta, type Recorde, type Regras, type Serie } from './cargas'
import { subida } from './degraus'
import { info, type Limitacao } from './exercicios'
import { avisoDeFaixa } from './edicao'
import type { ItemFicha } from './plano'
import { cargaDeTrabalho, deTrabalho } from './series'
import { estadoTeste, inicioDoNovoTeste, type Origem } from './teste'

export const quilos = (kg: number) => `${kg.toLocaleString('pt-BR', { maximumFractionDigits: 2, useGrouping: 'always' })} kg`

/** "60 kg", "+5 kg" "Peso do corpo" ou "Só a barra". Vazio quando o exercício não usa carga. */
export function textoCarga(id: string, kg: number | null): string {
  if (kg === null) return ''
  const { carga } = info(id)
  if (carga === 'smith') return kg ? quilos(kg) : 'Só a barra'
  if (carga !== 'corpo') return quilos(kg)
  return kg ? `+${quilos(kg)}` : 'Peso do corpo'
}

export const unidade = (item: ItemSessao): string => (faixa(item.reps).segundos ? 'segundos' : 'repetições')

/** "60 kg × 8", "Peso do corpo × 8", "45 s" ou "12 reps". */
export function textoSerie(item: ItemSessao, serie: Meta & Partial<Serie>): string {
  const { min } = faixa(item.reps)
  if (serie.teste === 'nao-cheguei' && serie.n >= min) return `${textoCarga(item.exercicio, serie.kg)}, não chegou a ${min}`
  if (faixa(item.reps).segundos) return `${serie.n} s`
  if (serie.kg === null) return `${serie.n} reps`
  return `${textoCarga(item.exercicio, serie.kg)} × ${serie.n}`
}

export const ROTULO_CARGA = {
  barra: 'Carga total, com a barra',
  halter: 'Carga de cada halter',
  maquina: 'Carga marcada na máquina',
  smith: 'Soma das anilhas, sem a barra',
  corpo: 'Peso extra',
  nenhuma: '',
}

export const ROTULO_RECORDE: Record<Recorde, string> = {
  carga: 'maior carga',
  reps: 'mais repetições',
  tempo: 'maior tempo',
  '1rm': 'maior força estimada',
}

/** Por que o teste sugere essa carga. */
export const ORIGEM_DO_TESTE: Record<Origem, string> = {
  inicio: 'Estimativa leve para começar.',
  continua: 'O teste continua de onde parou no último treino.',
  refazer: 'Um pouco abaixo da sua última carga.',
  'nao-cheguei': 'Não chegou ao mínimo: carga menor.',
  '0-1': 'Ficou pesado: um degrau a menos.',
  '2-3': '',
  '4-5': 'Ainda sobrou bastante: um degrau a mais.',
  '6+': 'Sobraram 6 ou mais: um salto maior na carga.',
  'nao-sei': 'A mesma carga, para sentir de novo quantas sobram.',
}

/** Aparece sem tocar quando a carga muda de um treino para o outro. */
export function mudancaDaCarga(item: ItemSessao, anteriores: ItemSessao[], regras: Regras = {}): string {
  if (validas(item).length) return ''
  const { motivo } = sugerir(item, anteriores, regras)
  const ultima = daMesmaFaixa(item, anteriores)[0]
  if (!ultima || !['subir', 'descer'].includes(motivo)) return ''
  const antes = textoCarga(item.exercicio, cargaDeTrabalho(ultima))
  return motivo === 'subir' ? `Hora de subir. Antes: ${antes}.` : `Carga menor. Antes: ${antes}.`
}

/** "Por que essa carga?": o motivo real da próxima série, em uma ou duas frases. */
export function motivoDaCarga(item: ItemSessao, anteriores: ItemSessao[], regras: Regras = {}): string {
  const id = item.exercicio
  const { max, segundos } = faixa(item.reps)
  const ultima = daMesmaFaixa(item, anteriores)[0]
  const feitas = validas(item).filter((s) => !item.refazer || s.em >= item.refazer.desde)
  const alvo = meta(item, anteriores, regras)
  const { kg, motivo } = sugerir(item, anteriores, regras)
  const unidades = segundos ? 'segundos' : 'repetições'

  const anterior = feitas.at(-1)
  if (anterior && anterior.kg !== kg) return 'Você mudou a carga neste treino. A meta repete o que você fez.'
  const semCorrecao = meta({ ...item, feitas: item.feitas.map((s) => (s.aquecimento ? s : { ...s, n: Infinity })) }, anteriores, regras)
  if (anterior && alvo.n < semCorrecao.n) return 'Você fez menos que a meta neste treino. Esta série não pede mais do que isso.'

  if (motivo === 'teste') {
    const teste = estadoTeste(item, anteriores, regras)
    if (teste?.fase === 'testar') return ORIGEM_DO_TESTE[teste.origem]
    if (teste?.fase === 'fim' && teste.pesada) return 'É a menor carga do aparelho, e ela ficou pesada.'
    if (teste?.fase === 'fim' && !teste.fechou) return 'É a melhor carga do teste até aqui. Ele continua no próximo treino.'
    return 'É a carga que saiu do seu teste. Começa no mínimo da faixa.'
  }
  if (!ultima) return kg === 0 ? 'Primeira vez: só o peso do corpo, no mínimo da faixa.' : 'Primeira vez: comece no mínimo da faixa e pare antes de perder a postura.'
  if (motivo === 'subir') {
    const antes = cargaDeTrabalho(ultima)
    const { grande, aumento } = subida(id, antes, regras)
    const quanto = aumento === null ? '' : `, ${Math.max(1, Math.round(aumento * 100))}% a mais`
    return `Você fez ${topoPara(item, grande)} ou mais em todas as séries com ${textoCarga(id, antes)}. Sobe ${quilos(kg! - antes)}${quanto}, e volta ao mínimo.`
  }
  if (motivo === 'esticar') {
    const { kg: proxima, aumento } = subida(id, kg!, regras)
    return `O próximo degrau, ${textoCarga(id, proxima)}, é ${Math.round(aumento! * 100)}% a mais. Antes, chegue a ${topoPara(item, true)} em todas as séries.`
  }
  if (motivo === 'descer') return 'Três treinos abaixo da faixa. Reduza a carga e volte a subir.'
  if (motivo === 'tecnica') return 'Você bateu as repetições. Acerte a posição antes de subir a carga.'
  if (ultima.reps !== item.reps) return `Você usou essa carga em outra faixa, ${ultima.reps}. Aqui começa no mínimo.`
  const i = feitas.length
  const igual = validas(ultima)[i]
  const antes = igual && igual.kg === kg ? `Última vez, nesta série: ${textoSerie(ultima, igual)}. ` : ''
  if (validas(ultima).some((s) => s.tecnica === 'nao')) return `${antes}Repita e acerte a posição.`
  return `${antes}${alvo.n > (igual?.n ?? alvo.n) ? (segundos ? 'Agora, 5 segundos a mais.' : 'Agora, mais uma.') : `Meta: ${max} ${unidades} em todas as séries.`}`
}

const ONDE_LIMITA: Record<Limitacao, string> = { ombro: 'no ombro', joelho: 'no joelho', lombar: 'na lombar', punho: 'no punho ou cotovelo' }

/** Vazio quando o exercício é permitido. */
export function avisoDeLimitacao(id: string, limitacoes: Limitacao[]): string {
  const quais = info(id).evitar?.filter((l) => limitacoes.includes(l)) ?? []
  return quais.length ? `Não combina com sua limitação ${quais.map((l) => ONDE_LIMITA[l]).join(' e ')}.` : ''
}

/** O que o próximo treino vai pedir com esta ficha. */
export function proximaMeta(ficha: ItemFicha, anteriores: ItemSessao[], regras: Regras): string {
  const item: ItemSessao = { ...ficha, feitas: [] }
  const teste = estadoTeste(item, anteriores, regras)
  const alvo = meta(item, anteriores, regras)
  if (teste?.fase === 'testar') return `teste de carga, a partir de ${textoCarga(item.exercicio, teste.kg)}`
  if (ficha.testar && !teste && alvo.kg !== null) {
    return `teste de carga, a partir de ${textoCarga(item.exercicio, inicioDoNovoTeste(item.exercicio, alvo.kg, regras.degrau))}`
  }
  return textoSerie(item, alvo)
}

/** Vazio quando a carga de sempre serve na faixa nova. */
export function textoDaFaixa(novo: ItemFicha, anteriores: ItemSessao[]): string {
  const aviso = avisoDeFaixa(novo, anteriores)
  const ultima = daMesmaFaixa(novo, anteriores)[0]
  if (!aviso || !ultima) return ''
  const kg = cargaDeTrabalho(ultima)
  const feitas = deTrabalho(ultima).filter((s) => (s.kg ?? 0) === kg).map((s) => s.n)
  const { min, max } = faixa(novo.reps)
  const carga = textoCarga(novo.exercicio, kg)
  return aviso === 'pesada'
    ? `Pode ficar pesado: com ${carga}, você fez até ${Math.max(...feitas)}. A nova faixa começa em ${min}.`
    : `Pode ficar leve: com ${carga}, você fez ${Math.min(...feitas)} ou mais. A nova faixa vai só até ${max}.`
}
