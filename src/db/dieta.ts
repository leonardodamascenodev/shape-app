import { carneVermelha, idDaMarmita, PARTES } from '../features/dieta/pratos'
import { cabe, ingrediente, type IngredienteId } from '../features/dieta/ingredientes'
import { panelaValida } from '../features/dieta/casa'
import { chaveDo, escolhaPossivel, gerarMarmitas, marmitasPara, outrasMarmitas, reporcionarMarmitas, semMarmita, semPote } from '../features/dieta/marmita'
import { preparoDoDia } from '../features/dieta/preparo'
import { falta, fechou, tetoDeGordura, type Alvo } from '../features/dieta/porcoes'
import { gerarBloco, macrosDoDia, refeicaoPermitida, reporcionar, SLOTS, slotsDe, VERMELHAS_NA_SEMANA, type DiaPlano, type Preferencias, type Refeicao, type Slot } from '../features/dieta/semana'
import { opcoesDeTroca, trocarAlimento } from '../features/dieta/trocas'
import { dataLocal, somarDias, type DataLocal } from '../lib/datas'
import { metasSemTreinar, type Metas, type Movimento } from '../lib/metas'
import { ErroRegistro } from './acoes'
import { banco } from './banco'
import type { AlimentoProprio, Dieta, ItemComido, Leva, Lugar, Perfil, RefeicaoFeita, RespostasDieta } from './tipos'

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

// ---- Marmitas guardadas ----

type Pote = Leva['potes'][number]
type Saida = Pick<RefeicaoFeita, 'id' | 'leva'>
/** Os potes que ainda não foram comidos. */
const cheios = (l: Leva, feitas: readonly Saida[]): Pote[] => l.potes.filter((x) => !feitas.some((f) => f.leva === l.dia && f.id === idDe(x.data, x.slot)))
const daLeva = (l: Leva, feitas: readonly Saida[]) => {
  const em = (onde: Lugar) => cheios(l, feitas).filter((x) => x.onde === onde).length
  return { dia: l.dia, geladeira: em('geladeira'), freezer: em('freezer') }
}
/** Quantas marmitas ainda há, no total e por dia de preparo. */
export function restantes(levas: readonly Leva[] | undefined, feitas: readonly Saida[]): Record<Lugar, number> & { levas: ReturnType<typeof daLeva>[] } {
  const lista = (levas ?? []).map((l) => daLeva(l, feitas)).filter((l) => l.geladeira + l.freezer > 0)
  return { geladeira: lista.reduce((n, l) => n + l.geladeira, 0), freezer: lista.reduce((n, l) => n + l.freezer, 0), levas: lista }
}
const saidasDasLevas = async (d: Dieta): Promise<RefeicaoFeita[]> => {
  const primeira = (d.levas ?? []).map((l) => l.dia).sort()[0]
  return primeira ? banco.refeicoes.where('data').aboveOrEqual(primeira).filter((f) => !!f.leva).toArray() : []
}

/** O que está no pote com algo que não pode mais sai da conta, e a tela avisa. */
async function vetarPotes(dieta: Dieta): Promise<Dieta> {
  const pode = (x: Pote) => refeicaoPermitida(x.refeicao, dieta)
  const { levas = [] } = dieta
  if (levas.every((l) => l.potes.every(pode))) return dieta
  const feitas = await saidasDasLevas(dieta)
  const antes = restantes(levas, feitas)
  const limpas = levas.map((l) => ({ ...l, potes: l.potes.filter(pode) })).filter((l) => l.potes.length)
  const depois = restantes(limpas, feitas)
  const saiu = antes.geladeira + antes.freezer - depois.geladeira - depois.freezer
  const nova: Dieta = { ...dieta, levas: limpas, ...(saiu > 0 && { vetadas: (dieta.vetadas ?? 0) + saiu }) }
  await banco.dieta.put(nova)
  return nova
}
export const entendiVetadas = (): Promise<void> => mudarDieta(({ vetadas: _, ...d }) => d)

/** O pote cheio guardado para esta refeição. */
const poteDe = async (dieta: Dieta, data: DataLocal, slot: Slot): Promise<Pote | undefined> => {
  const feitas = await saidasDasLevas(dieta)
  return (dieta.levas ?? []).flatMap((l) => cheios(l, feitas)).find((x) => x.data === data && x.slot === slot && refeicaoPermitida(x.refeicao, dieta))
}

/** As refeições que não mudam de hoje em diante: as que já estão no pote, com o que há nele, e as que já foram registradas. */
async function fixosDe(dias: readonly DiaPlano[], dieta: Dieta): Promise<Map<string, Refeicao>> {
  const hoje = dataLocal()
  const feitas = await saidasDasLevas(dieta)
  const slots = slotsDe(dieta.quantas)
  const potes = (dieta.levas ?? []).flatMap((l) => cheios(l, feitas)).filter((x) => x.data >= hoje && slots.includes(x.slot) && refeicaoPermitida(x.refeicao, dieta))
  const fixos = new Map(potes.map((x) => [idDe(x.data, x.slot), x.refeicao]))
  const registrados = new Set((await banco.refeicoes.where('data').equals(hoje).toArray()).map((f) => f.id))
  for (const { data, refeicoes } of dias) for (const r of refeicoes) if (registrados.has(idDe(data, r.slot)) && refeicaoPermitida(r, dieta)) fixos.set(idDe(data, r.slot), r)
  return fixos
}

/** As refeições de hoje que já ficaram para trás. */
function passouHoje(dieta: Dieta): Set<string> {
  const agora = new Date()
  const minutos = agora.getHours() * 60 + agora.getMinutes()
  return new Set((['almoco', 'jantar'] as const).filter((s) => {
    const [h = 0, m = 0] = (dieta.horarios[s] ?? SLOTS[s].hora).split(':').map(Number)
    return h * 60 + m + 120 <= minutos
  }).map((s) => idDe(dataLocal(agora), s)))
}

/** Do dia `inicio` em diante, tudo de novo. Só chamar dentro de uma transação. */
async function refazer(inicio: DataLocal, perfil: Perfil, dieta: Dieta, { manterMarmitas = false, ontem = [] as Refeicao[] } = {}): Promise<void> {
  const eram = await banco.cardapio.where('data').aboveOrEqual(inicio).sortBy('data')
  await banco.cardapio.where('data').aboveOrEqual(inicio).delete()
  const alvo = alvoDe(perfil, dieta)
  const semente = String(dieta.semente)
  if (dieta.modo === 'marmita') {
    const fixos = await fixosDe(eram, dieta)
    if (manterMarmitas) for (const d of eram) for (const r of d.refeicoes) if (ehPrincipal(r) && refeicaoPermitida(r, dieta)) fixos.set(idDe(d.data, r.slot), r)
    await banco.cardapio.bulkPut(gerarMarmitas(inicio, dieta, alvo, { semente, fixos, passou: passouHoje(dieta), ontem }))
    return
  }
  const antes = (await banco.cardapio.where('data').between(somarDias(inicio, -7), inicio).sortBy('data')).flatMap((d) => d.refeicoes.filter(ehPrincipal).map((r) => r.prato))
  await banco.cardapio.bulkPut(gerarBloco(inicio, dieta, alvo, { antes, semente }))
}

const abertos = (dias: readonly DiaPlano[]) => dias.filter((d) => !fechou(d.falta)).length
/** As porções para a meta nova, com os mesmos pratos. Null quando é melhor refazer. */
async function comOutraMeta(dias: DiaPlano[], perfil: Perfil, dieta: Dieta): Promise<DiaPlano[] | null> {
  const alvo = alvoDe(perfil, dieta)
  if (dieta.modo !== 'marmita' || semMarmita(dias)) {
    const novos = dias.map((d) => reporcionar(d, dieta, alvo))
    return novos.some((d) => !d) ? null : (novos as DiaPlano[])
  }
  const fixos = await fixosDe(dias, dieta)
  // Pote trocado por outro prato: o prato do dia muda com a meta, e o pote espera.
  const iguais = (r: Refeicao, x: Refeicao | undefined) => !!x && r.prato === x.prato && JSON.stringify([r.marmita, r.itens]) === JSON.stringify([x.marmita, x.itens])
  const paradas = new Set(dias.flatMap((d) => d.refeicoes.filter((r) => iguais(r, fixos.get(idDe(d.data, r.slot)))).map((r) => idDe(d.data, r.slot))))
  const novos = reporcionarMarmitas(dias, dieta, alvo, paradas)
  if (!novos || !abertos(novos)) return novos
  // Com estes cafés e lanches não fecha: vale trocar por outros, se com eles fechar mais dias.
  const outros = gerarMarmitas(dias[0]!.data, dieta, alvo, { semente: String(dieta.semente), fixos, passou: passouHoje(dieta) })
  return abertos(outros.slice(0, novos.length)) < abertos(novos) ? null : novos
}

const TABELAS = [banco.dieta, banco.cardapio, banco.perfil, banco.refeicoes]

/**
 * Deixa o cardápio pronto de hoje em diante. Confere tudo o que está guardado contra as respostas de agora:
 * qualquer alimento proibido, ou sem marcação, refaz a semana.
 */
export async function garantirCardapio(hoje: DataLocal = dataLocal()): Promise<void> {
  await banco.transaction('rw', TABELAS, async () => {
    const [guardada, perfil] = [await banco.dieta.get('eu'), await banco.perfil.get('eu')]
    if (!guardada || !perfil) return
    const dieta = await vetarPotes(guardada)
    // O que foi comido tem cópia própria: plano antigo só ocupa espaço.
    await banco.cardapio.where('data').below(somarDias(hoje, -30)).delete()
    const alvo = alvoDe(perfil, dieta)
    const dias = await banco.cardapio.where('data').aboveOrEqual(hoje).sortBy('data')
    if (dias[0]?.data !== hoje || !dias.every((d) => d.refeicoes.every((r) => refeicaoPermitida(r, dieta)))) return refazer(hoje, perfil, dieta)
    if (dias.some((d) => !mesmoAlvo(d.alvo, alvo))) {
      const novos = await comOutraMeta(dias, perfil, dieta)
      if (!novos) return refazer(hoje, perfil, dieta)
      await banco.cardapio.bulkPut(novos)
    }
    const ultimo = dias.at(-1)!.data
    if (ultimo <= somarDias(hoje, 1)) await refazer(somarDias(ultimo, 1), perfil, dieta)
  })
}

/** Guarda no contador as marmitas feitas num dia. Repetir não soma de novo. */
export async function guardarMarmitas(dia: DataLocal): Promise<void> {
  await banco.transaction('rw', TABELAS, async () => {
    const hoje = dataLocal()
    if (dia > hoje) throw new ErroRegistro('Esse dia de cozinhar ainda não chegou.')
    const dieta = await dietaAtual()
    const preparo = preparoDoDia(await banco.cardapio.where('data').aboveOrEqual(dia).sortBy('data'), dia)
    const levas = dieta.levas ?? []
    const antiga = levas.find((l) => l.dia === dia)
    const ja = new Set((antiga?.potes ?? []).map((x) => idDe(x.data, x.slot)))
    const feitas = new Map((await banco.refeicoes.where('data').aboveOrEqual(dia).toArray()).map((f) => [f.id, f]))
    // Comeu antes de guardar: o pote existiu, e desfazer o registro o devolve.
    const comeu = (x: { data: DataLocal; slot: Slot }, prato: string) => {
      const f = feitas.get(idDe(x.data, x.slot))
      return f && (f.leva === dia || (!f.leva && f.origem === 'plano' && f.prato === prato)) ? f : undefined
    }
    const potes = (preparo?.potes ?? [])
      .filter((x) => !ja.has(idDe(x.data, x.slot)) && (comeu(x, x.refeicao.prato) || (x.data >= hoje && !feitas.has(idDe(x.data, x.slot)))))
      .map(({ data, slot, onde, refeicao }) => ({ data, slot, onde, refeicao }))
    if (!potes.length) {
      if (antiga) return
      throw new ErroRegistro('Não há marmitas deste dia no cardápio.')
    }
    for (const x of potes) if (comeu(x, x.refeicao.prato)) await banco.refeicoes.update(idDe(x.data, x.slot), { leva: dia })
    const leva: Leva = { dia, potes: [...(antiga?.potes ?? []), ...potes] }
    // Preparos vazios e velhos não servem para mais nada.
    const uteis = new Set(restantes(levas, await saidasDasLevas(dieta)).levas.map((l) => l.dia))
    await banco.dieta.put({ ...dieta, levas: [...levas.filter((l) => l.dia !== dia && (uteis.has(l.dia) || l.dia >= somarDias(hoje, -30))), leva] })
  })
}
/** Foi engano: as marmitas daquele dia ainda não existem. */
export const esquecerPreparo = (dia: DataLocal): Promise<void> => mudarDieta((d) => ({ ...d, levas: (d.levas ?? []).filter((l) => l.dia !== dia) }))

/** Uma a menos, sem registrar comida: dada, perdida ou jogada fora. A refeição dela passa a ser feita na hora. */
export async function tirarMarmita(dia: DataLocal, onde: Lugar): Promise<void> {
  await banco.transaction('rw', TABELAS, async () => {
    const dieta = await dietaAtual()
    const leva = dieta.levas?.find((l) => l.dia === dia)
    const sobram = leva ? cheios(leva, await saidasDasLevas(dieta)).filter((x) => x.onde === onde).sort((a, b) => idDe(a.data, a.slot).localeCompare(idDe(b.data, b.slot))) : []
    // Primeiro a que o cardápio não espera mais: o dia passou, ou a refeição foi trocada. Depois, a última.
    const plano = new Map((await banco.cardapio.where('data').aboveOrEqual(dataLocal()).toArray()).map((d) => [d.data, d]))
    const doPlano = (x: Pote) => plano.get(x.data)?.refeicoes.find((r) => r.slot === x.slot && r.marmita?.cozinhar === dia)
    const sai = sobram.find((x) => !doPlano(x)) ?? sobram.at(-1)
    if (!sai) return
    await banco.dieta.put({ ...dieta, levas: dieta.levas!.map((l) => (l === leva ? { ...l, potes: l.potes.filter((x) => x !== sai) } : l)) })
    const r = doPlano(sai)
    if (r) await banco.cardapio.put(comRefeicao(plano.get(sai.data)!, semPote(r, sai.data)))
  })
}

export const dispensarMarmita = (): Promise<void> => mudarDieta((d) => ({ ...d, dispensouMarmita: true }))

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
    const escolhidas = respostas.modo === 'marmita' ? (respostas.marmita?.proteinas ?? []).map(idDaMarmita) : []
    const mudou = !atual || DA_SEMANA.some((c) => JSON.stringify(atual[c]) !== JSON.stringify(respostas[c])) || (respostas.modo === 'marmita' && JSON.stringify(atual.marmita) !== JSON.stringify(respostas.marmita))
    const junta: Dieta = { ...NOVA, ...atual, ...respostas }
    // Escolheu de novo a proteína de que não gostava: vale a escolha de agora.
    const salva: Dieta = JSON.stringify(atual?.marmita) === JSON.stringify(respostas.marmita) ? junta : { ...junta, naoGosto: junta.naoGosto.filter((x) => !escolhidas.includes(x)) }
    await banco.dieta.put(salva)
    const dieta = await vetarPotes(salva)
    if (mudou) await refazer(dataLocal(), perfil, dieta)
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

/** O plano de hoje fica; de amanhã em diante, outra semana. No modo Marmita, mudam só café, lanches e ceia. */
export async function outraSemana(): Promise<void> {
  await banco.transaction('rw', TABELAS, async () => {
    const [dieta, perfil] = [await dietaAtual(), (await banco.perfil.get('eu'))!]
    const nova = { ...dieta, semente: dieta.semente + 1 }
    await banco.dieta.put(nova)
    const ontem = (await banco.cardapio.get(dataLocal()))?.refeicoes.filter((r) => !ehPrincipal(r)) ?? []
    await refazer(somarDias(dataLocal(), 1), perfil, nova, { manterMarmitas: true, ontem })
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

/** "Sempre", na marmita, muda a escolha da semana: todas continuam iguais. As que já estão no pote ficam. */
async function mudarEscolha(dieta: Dieta, de: IngredienteId, para: IngredienteId): Promise<void> {
  const e = escolhaPossivel(dieta)
  const perfil = await banco.perfil.get('eu')
  if (!e || !perfil) throw new ErroRegistro('Essa refeição mudou. Abra de novo.')
  const trocar = (ids: IngredienteId[]) => [...new Set(ids.includes(de) ? ids.map((id) => (id === de ? para : id)) : [para, ...ids.slice(1)])]
  const marmita = PARTES.carbo.includes(de) ? { ...e, carbo: para } : PARTES.feijao.includes(de) ? { ...e, feijao: para } : PARTES.legume.includes(de) ? { ...e, legumes: trocar(e.legumes) } : { ...e, proteinas: trocar(e.proteinas) }
  const nova: Dieta = { ...dieta, marmita, naoGosto: sem(dieta.naoGosto, idDaMarmita(para)) }
  await banco.dieta.put(nova)
  await refazer(dataLocal(), perfil, nova)
}

/** "Sempre" vale para esta e para as próximas vezes em que o prato apareceria. */
export async function trocarRefeicao(data: DataLocal, slot: Slot, prato: string, sempre: boolean): Promise<void> {
  await banco.transaction('rw', TABELAS, async () => {
    const dieta = await dietaAtual()
    const { dia, atual } = await diaDe(data, slot)
    const pote = await poteDe(dieta, data, slot)
    const volta = pote?.refeicao.prato === prato && dieta.modo === 'marmita' ? pote.refeicao : undefined
    const daSemana = atual.marmita ? [] : marmitasPara(await banco.cardapio.where('data').aboveOrEqual(dataLocal()).toArray(), data, slot, dieta, dataLocal(), !!pote)
    const opcao = volta ?? opcoesDeTroca(atual, dieta, Infinity, [], daSemana).find((r) => r.prato === prato)
    if (!opcao) throw new ErroRegistro('Essa refeição não combina com as suas respostas.')
    const [antiga, outra] = [atual, opcao].map((r) => PARTES.proteina.find((id) => idDaMarmita(id) === r.prato))
    if (atual.marmita && antiga && outra && sempre && !(volta && escolhaPossivel(dieta)?.proteinas.includes(outra))) return mudarEscolha(dieta, antiga, outra)
    const nova = volta ?? ((atual.marmita && outrasMarmitas(atual, dieta, data, !!pote).find((r) => r.prato === prato)) || opcao)
    await banco.cardapio.put(comRefeicao(dia, nova))
    // Prato comum no lugar da marmita é exceção de um dia, e a volta também: a semana continua igual.
    if (!sempre || atual.marmita || nova.marmita) return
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
    if (atual.marmita && sempre) return mudarEscolha(dieta, de, para)
    const dezenas = dieta.modo === 'marmita'
    await banco.cardapio.put(comRefeicao(dia, trocarAlimento(atual, de, para, dezenas)))
    if (!sempre || atual.marmita) return
    const doPrato = dieta.trocasDeAlimento[atual.prato] ?? {}
    const original = (Object.keys(doPrato) as IngredienteId[]).find((k) => doPrato[k] === de) ?? de
    await banco.dieta.put({ ...dieta, trocasDeAlimento: { ...dieta.trocasDeAlimento, [atual.prato]: { ...doPrato, [original]: para } } })
    for (const d of await banco.cardapio.where('data').above(data).toArray()) {
      const alvos = d.refeicoes.filter((r) => r.prato === atual.prato && r.itens.some((i) => i.id === de) && !r.itens.some((i) => i.id === para))
      const novo = alvos.reduce((x, r) => comRefeicao(x, trocarAlimento(r, de, para, dezenas)), d)
      if (!alvos.length) continue
      // Carne vermelha a mais na semana: neste dia fica como estava.
      if (vermelhas([novo]) > vermelhas([d]) && vermelhas(await banco.cardapio.where('data').between(d.bloco, somarDias(d.bloco, 7)).toArray()) + vermelhas([novo]) - vermelhas([d]) > VERMELHAS_NA_SEMANA) continue
      await banco.cardapio.put(novo)
    }
  })
}

// ---- Registrar ----

const idDe = chaveDo

export const itensDoPlano = (r: Pick<Refeicao, 'itens'>): ItemComido[] =>
  r.itens.map(({ id, ...i }) => ({ ...i, alimento: ingrediente(id).alimento, nome: ingrediente(id).nome }))

/** O preparo de onde sai esta marmita, se ela foi guardada. */
const levaDe = (dieta: Dieta | undefined, r: Refeicao, data: DataLocal): DataLocal | undefined =>
  dieta?.levas?.find((l) => l.dia === r.marmita?.cozinhar && l.potes.some((x) => x.data === data && x.slot === r.slot && x.refeicao.prato === r.prato))?.dia

/** "Comi": grava a refeição do plano. Um segundo toque não grava de novo. */
export async function comer(data: DataLocal, slot: Slot): Promise<void> {
  await banco.transaction('rw', [banco.cardapio, banco.refeicoes, banco.dieta], async () => {
    if (await banco.refeicoes.get(idDe(data, slot))) return
    const { atual } = await diaDe(data, slot)
    const dieta = await dietaAtual()
    if (!refeicaoPermitida(atual, dieta)) throw new ErroRegistro('Suas respostas mudaram. Abra a Dieta para ver a refeição nova.')
    const leva = levaDe(dieta, atual, data)
    await banco.refeicoes.add({ id: idDe(data, slot), data, slot, em: new Date().toISOString(), nome: atual.nome, prato: atual.prato, origem: 'plano', itens: itensDoPlano(atual), ...(leva && { leva }) })
  })
}

/** Saiu diferente do plano, ou veio da panela de casa. Substitui o registro da mesma refeição. */
export async function registrarComida(data: DataLocal, slot: Slot | null, dados: Pick<RefeicaoFeita, 'nome' | 'origem' | 'itens'>): Promise<void> {
  const itens = dados.itens.filter((i) => i.g > 0)
  if (!itens.length) throw new ErroRegistro('Coloque pelo menos um alimento com os gramas.')
  const em = new Date().toISOString()
  await banco.transaction('rw', [banco.cardapio, banco.refeicoes, banco.dieta], async () => {
    // Mudou os gramas, mas a proteína da marmita está lá: o pote foi aberto do mesmo jeito.
    const plano = slot && dados.origem === 'diferente' ? (await banco.cardapio.get(data))?.refeicoes.find((r) => r.slot === slot) : undefined
    const proteina = plano?.marmita && PARTES.proteina.find((id) => idDaMarmita(id) === plano.prato)
    const leva = proteina && itens.some((i) => i.alimento === ingrediente(proteina).alimento) ? levaDe(await banco.dieta.get('eu'), plano!, data) : undefined
    await banco.refeicoes.put({ ...dados, itens, id: slot ? idDe(data, slot) : `${data}:extra:${em}`, data, slot, em, ...(leva && { leva }) })
  })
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
