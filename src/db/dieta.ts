import { carneVermelha } from '../features/dieta/pratos'
import { cabe, ingrediente, type IngredienteId } from '../features/dieta/ingredientes'
import { panelaValida } from '../features/dieta/casa'
import { falta, tetoDeGordura, type Alvo } from '../features/dieta/porcoes'
import { gerarBloco, macrosDoDia, refeicaoPermitida, reporcionar, VERMELHAS_NA_SEMANA, type DiaPlano, type Preferencias, type Refeicao, type Slot } from '../features/dieta/semana'
import { opcoesDeTroca, trocarAlimento } from '../features/dieta/trocas'
import { dataLocal, somarDias, type DataLocal } from '../lib/datas'
import { metasSemTreinar, type Metas, type Movimento } from '../lib/metas'
import { ErroRegistro } from './acoes'
import { banco } from './banco'
import type { AlimentoProprio, Dieta, ItemComido, Perfil, RefeicaoFeita, RespostasDieta } from './tipos'

/** As metas de hoje: as do treino, as da pausa, e nunca abaixo do gasto na gravidez. */
export function metasVigentes(perfil: Perfil, dieta?: Pick<Dieta, 'saude'> | null): Metas {
  const metas = perfil.pausa ? metasSemTreinar(perfil.metas, perfil.sexo, perfil.dias.length, perfil.pausa.movimento) : perfil.metas
  if (!dieta?.saude.includes('gravidez') || metas.kcal >= metas.gasto) return metas
  const kcal = Math.ceil(metas.gasto / 50) * 50
  return { ...metas, kcal, carbo: Math.round((kcal - metas.proteina * 4 - metas.gordura * 9) / 4) }
}

export function alvoDe(perfil: Perfil, dieta?: Pick<Dieta, 'saude'> | null): Alvo {
  const { kcal, proteina, pesoBase } = metasVigentes(perfil, dieta)
  return { kcal, prot: proteina, gord: tetoDeGordura(kcal, pesoBase) }
}

export const preferenciasDe = (d: Dieta): Preferencias => d

const mesmoAlvo = (a: Alvo, b: Alvo) => a.kcal === b.kcal && a.prot === b.prot && a.gord === b.gord
const vermelhas = (dias: DiaPlano[]) => dias.flatMap((d) => d.refeicoes).filter((r) => ehPrincipal(r) && carneVermelha(r.itens)).length
const ehPrincipal = (r: Refeicao) => r.slot === 'almoco' || r.slot === 'jantar'

/** Do dia `inicio` em diante, tudo de novo. Só chamar dentro de uma transação. */
async function refazer(inicio: DataLocal, perfil: Perfil, dieta: Dieta): Promise<void> {
  await banco.cardapio.where('data').aboveOrEqual(inicio).delete()
  const antes = (await banco.cardapio.where('data').between(somarDias(inicio, -7), inicio).sortBy('data')).flatMap((d) => d.refeicoes.filter(ehPrincipal).map((r) => r.prato))
  await banco.cardapio.bulkPut(gerarBloco(inicio, dieta, alvoDe(perfil, dieta), { antes, semente: String(dieta.semente) }))
}

const TABELAS = [banco.dieta, banco.cardapio, banco.perfil]

/**
 * Deixa o cardápio pronto de hoje em diante. Confere tudo o que está guardado contra as respostas de agora:
 * qualquer alimento proibido, ou sem marcação, refaz a semana.
 */
export async function garantirCardapio(hoje: DataLocal = dataLocal()): Promise<void> {
  await banco.transaction('rw', TABELAS, async () => {
    const [dieta, perfil] = [await banco.dieta.get('eu'), await banco.perfil.get('eu')]
    if (!dieta || !perfil) return
    // O que foi comido tem cópia própria: plano antigo só ocupa espaço.
    await banco.cardapio.where('data').below(somarDias(hoje, -30)).delete()
    const alvo = alvoDe(perfil, dieta)
    const dias = await banco.cardapio.where('data').aboveOrEqual(hoje).sortBy('data')
    if (dias[0]?.data !== hoje || !dias.every((d) => d.refeicoes.every((r) => refeicaoPermitida(r, dieta)))) return refazer(hoje, perfil, dieta)
    if (dias.some((d) => !mesmoAlvo(d.alvo, alvo))) {
      const novos = dias.map((d) => reporcionar(d, dieta, alvo))
      if (novos.some((d) => !d)) return refazer(hoje, perfil, dieta)
      await banco.cardapio.bulkPut(novos as DiaPlano[])
    }
    const ultimo = dias.at(-1)!.data
    if (ultimo <= somarDias(hoje, 1)) await refazer(somarDias(ultimo, 1), perfil, dieta)
  })
}

const NOVA: Pick<Dieta, 'id' | 'favoritas' | 'naoGosto' | 'trocasDeAlimento' | 'trocasDeRefeicao' | 'semente' | 'panelas'> = {
  id: 'eu', favoritas: [], naoGosto: [], trocasDeAlimento: {}, trocasDeRefeicao: {}, semente: 0, panelas: {},
}
const DA_SEMANA: (keyof RespostasDieta)[] = ['quantas', 'restricoes', 'naoComo', 'orcamento', 'tempo', 'modo']

/** Mudou algo que muda o cardápio: as próximas refeições são refeitas na mesma gravação. */
export async function salvarRespostas(respostas: RespostasDieta): Promise<void> {
  await banco.transaction('rw', TABELAS, async () => {
    const atual = await banco.dieta.get('eu')
    const perfil = await banco.perfil.get('eu')
    if (!perfil) throw new ErroRegistro('Não encontrei seu perfil. Feche e abra o Shape.')
    const dieta: Dieta = { ...NOVA, ...atual, ...respostas }
    await banco.dieta.put(dieta)
    if (!atual || DA_SEMANA.some((c) => JSON.stringify(atual[c]) !== JSON.stringify(respostas[c]))) await refazer(dataLocal(), perfil, dieta)
  })
}

async function dietaAtual(): Promise<Dieta> {
  const dieta = await banco.dieta.get('eu')
  if (!dieta) throw new ErroRegistro('Responda às perguntas da dieta primeiro.')
  return dieta
}
const mudarDieta = (mudar: (d: Dieta) => Dieta): Promise<void> =>
  banco.transaction('rw', banco.dieta, async () => {
    await banco.dieta.put(mudar(await dietaAtual()))
  })

/** O plano de hoje fica; de amanhã em diante, outra semana. */
export async function outraSemana(): Promise<void> {
  await banco.transaction('rw', TABELAS, async () => {
    const [dieta, perfil] = [await dietaAtual(), (await banco.perfil.get('eu'))!]
    const nova = { ...dieta, semente: dieta.semente + 1 }
    await banco.dieta.put(nova)
    await refazer(somarDias(dataLocal(), 1), perfil, nova)
  })
}

const sem = (lista: string[], x: string) => lista.filter((y) => y !== x)

export const favoritar = (prato: string, sim: boolean): Promise<void> =>
  mudarDieta((d) => ({ ...d, favoritas: [...sem(d.favoritas, prato), ...(sim ? [prato] : [])], naoGosto: sim ? sem(d.naoGosto, prato) : d.naoGosto }))
export const naoGostar = (prato: string, sim: boolean): Promise<void> =>
  mudarDieta((d) => ({ ...d, naoGosto: [...sem(d.naoGosto, prato), ...(sim ? [prato] : [])], favoritas: sim ? sem(d.favoritas, prato) : d.favoritas }))
export const desfazerTrocas = (): Promise<void> => mudarDieta((d) => ({ ...d, trocasDeAlimento: {}, trocasDeRefeicao: {} }))

export async function medirPanela(id: IngredienteId, cru: number, cozido: number): Promise<void> {
  if (!panelaValida({ cru, cozido })) throw new ErroRegistro('Confira os pesos: cozido, o alimento costuma pesar de 2 a 3 vezes o cru.')
  await mudarDieta((d) => ({ ...d, panelas: { ...d.panelas, [id]: { cru, cozido, data: dataLocal() } } }))
}

// ---- Trocar ----

const comRefeicao = (d: DiaPlano, nova: Refeicao): DiaPlano => {
  const refeicoes = d.refeicoes.map((r) => (r.slot === nova.slot ? nova : r))
  return { ...d, refeicoes, falta: falta(macrosDoDia({ refeicoes }), d.alvo) }
}

async function diaDe(data: DataLocal, slot: Slot): Promise<{ dia: DiaPlano; atual: Refeicao }> {
  const dia = await banco.cardapio.get(data)
  const atual = dia?.refeicoes.find((r) => r.slot === slot)
  if (!dia || !atual) throw new ErroRegistro('Essa refeição não está mais no cardápio.')
  return { dia, atual }
}

/** "Sempre" vale para esta e para as próximas vezes em que o prato apareceria. */
export async function trocarRefeicao(data: DataLocal, slot: Slot, prato: string, sempre: boolean): Promise<void> {
  await banco.transaction('rw', TABELAS, async () => {
    const dieta = await dietaAtual()
    const { dia, atual } = await diaDe(data, slot)
    const nova = opcoesDeTroca(atual, dieta, Infinity).find((r) => r.prato === prato)
    if (!nova) throw new ErroRegistro('Essa refeição não combina com as suas respostas.')
    await banco.cardapio.put(comRefeicao(dia, nova))
    if (!sempre) return
    const { [prato]: _, ...outras } = dieta.trocasDeRefeicao
    // Quem apontava para o prato que saiu passa a apontar para o novo.
    const trocasDeRefeicao = { ...Object.fromEntries(Object.entries(outras).map(([de, para]) => [de, para === atual.prato ? prato : para])), [atual.prato]: prato }
    await banco.dieta.put({ ...dieta, trocasDeRefeicao, naoGosto: sem(dieta.naoGosto, prato) })
    for (const d of await banco.cardapio.where('data').above(data).sortBy('data')) {
      let novo = d
      for (const r of d.refeicoes) {
        if (r.prato !== atual.prato || novo.refeicoes.some((x) => x.prato === prato)) continue
        const outra = opcoesDeTroca(r, dieta, Infinity).find((x) => x.prato === prato)
        const ontem = r.slot === 'almoco' && (await banco.cardapio.get(somarDias(d.data, -1)))?.refeicoes.find((x) => x.slot === 'almoco')
        // Dois almoços iguais seguidos, ou carne vermelha a mais: neste dia fica como estava.
        if (!outra || (ontem && ontem.prato === prato) || (ehPrincipal(r) && carneVermelha(outra.itens) && !carneVermelha(r.itens))) continue
        novo = comRefeicao(novo, outra)
      }
      if (novo !== d) await banco.cardapio.put(novo)
    }
  })
}

export async function trocarUmAlimento(data: DataLocal, slot: Slot, de: IngredienteId, para: IngredienteId, sempre: boolean): Promise<void> {
  await banco.transaction('rw', TABELAS, async () => {
    const dieta = await dietaAtual()
    if (!cabe(para, dieta)) throw new ErroRegistro('Esse alimento não combina com as suas respostas.')
    const { dia, atual } = await diaDe(data, slot)
    if (!atual.itens.some((i) => i.id === de)) throw new ErroRegistro('Essa refeição mudou. Abra de novo.')
    await banco.cardapio.put(comRefeicao(dia, trocarAlimento(atual, de, para)))
    if (!sempre) return
    const doPrato = dieta.trocasDeAlimento[atual.prato] ?? {}
    const original = (Object.keys(doPrato) as IngredienteId[]).find((k) => doPrato[k] === de) ?? de
    await banco.dieta.put({ ...dieta, trocasDeAlimento: { ...dieta.trocasDeAlimento, [atual.prato]: { ...doPrato, [original]: para } } })
    for (const d of await banco.cardapio.where('data').above(data).toArray()) {
      const alvos = d.refeicoes.filter((r) => r.prato === atual.prato && r.itens.some((i) => i.id === de) && !r.itens.some((i) => i.id === para))
      const novo = alvos.reduce((x, r) => comRefeicao(x, trocarAlimento(r, de, para)), d)
      if (!alvos.length) continue
      // Carne vermelha a mais na semana: neste dia fica como estava.
      if (vermelhas([novo]) > vermelhas([d]) && vermelhas(await banco.cardapio.where('data').between(d.bloco, somarDias(d.bloco, 7)).toArray()) + vermelhas([novo]) - vermelhas([d]) > VERMELHAS_NA_SEMANA) continue
      await banco.cardapio.put(novo)
    }
  })
}

// ---- Registrar ----

const idDe = (data: DataLocal, slot: Slot) => `${data}:${slot}`

export const itensDoPlano = (r: Pick<Refeicao, 'itens'>): ItemComido[] =>
  r.itens.map(({ id, ...i }) => ({ ...i, alimento: ingrediente(id).alimento, nome: ingrediente(id).nome }))

/** "Comi": grava a refeição do plano. Um segundo toque não grava de novo. */
export async function comer(data: DataLocal, slot: Slot): Promise<void> {
  await banco.transaction('rw', [banco.cardapio, banco.refeicoes, banco.dieta], async () => {
    if (await banco.refeicoes.get(idDe(data, slot))) return
    const { atual } = await diaDe(data, slot)
    if (!refeicaoPermitida(atual, await dietaAtual())) throw new ErroRegistro('Suas respostas mudaram. Abra a Dieta para ver a refeição nova.')
    await banco.refeicoes.add({ id: idDe(data, slot), data, slot, em: new Date().toISOString(), nome: atual.nome, prato: atual.prato, origem: 'plano', itens: itensDoPlano(atual) })
  })
}

/** Saiu diferente do plano, ou veio da panela de casa. Substitui o registro da mesma refeição. */
export async function registrarComida(data: DataLocal, slot: Slot | null, dados: Pick<RefeicaoFeita, 'nome' | 'origem' | 'itens'>): Promise<void> {
  const itens = dados.itens.filter((i) => i.g > 0)
  if (!itens.length) throw new ErroRegistro('Coloque pelo menos um alimento com os gramas.')
  const em = new Date().toISOString()
  await banco.refeicoes.put({ ...dados, itens, id: slot ? idDe(data, slot) : `${data}:extra:${em}`, data, slot, em })
}

export async function apagarRegistro(id: string): Promise<void> {
  await banco.refeicoes.delete(id)
}

/** Corrige um alimento do rótulo. O que já foi registrado guarda a cópia antiga. */
export async function corrigirAlimento(a: AlimentoProprio): Promise<void> {
  await banco.alimentos.put(a)
}
export async function apagarAlimento(id: string): Promise<void> {
  await banco.alimentos.delete(id)
}

export async function criarAlimento(a: Omit<AlimentoProprio, 'id' | 'fonte'>): Promise<AlimentoProprio> {
  const novo: AlimentoProprio = { ...a, id: `meu:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, fonte: 'Rótulo' }
  await banco.alimentos.add(novo)
  return novo
}

// ---- Pausa no treino ----

async function mudarPausa(mudar: (p: Perfil) => Perfil) {
  await banco.transaction('rw', banco.perfil, async () => {
    const perfil = await banco.perfil.get('eu')
    if (!perfil) throw new ErroRegistro('Não encontrei seu perfil. Feche e abra o Shape.')
    await banco.perfil.put(mudar(perfil))
  })
  await garantirCardapio()
}

export const pausar = (movimento: Movimento, volta: DataLocal | null): Promise<void> =>
  mudarPausa((p) => ({ ...p, pausa: { desde: p.pausa?.desde ?? dataLocal(), volta, movimento } }))
export const voltarATreinar = (): Promise<void> => mudarPausa(({ pausa: _, ...p }) => p)
/** "Ainda não": pergunta de novo em uma semana, ou na data que a pessoa deu, se for depois. */
export const adiarVolta = (): Promise<void> =>
  mudarPausa((p) => {
    if (!p.pausa) return p
    const semana = somarDias(dataLocal(), 7)
    return { ...p, pausa: { ...p.pausa, adiadaEm: dataLocal(), volta: p.pausa.volta && p.pausa.volta > semana ? p.pausa.volta : semana } }
  })

/** Passou da data de volta, ou já treinou: hora de perguntar. */
export function perguntarVolta(perfil: Perfil, hoje: DataLocal, ultimoTreino: DataLocal | undefined): boolean {
  const { pausa } = perfil
  if (!pausa) return false
  if (pausa.volta && hoje >= pausa.volta) return true
  // O treino do próprio dia veio antes da resposta: não conta.
  return !!ultimoTreino && ultimoTreino > (pausa.adiadaEm ?? pausa.desde)
}
