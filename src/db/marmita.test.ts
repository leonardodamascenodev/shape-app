import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { escolhaPossivel, MARMITA_PADRAO } from '../features/dieta/marmita'
import { fechou } from '../features/dieta/porcoes'
import { refeicaoPermitida, type Refeicao } from '../features/dieta/semana'
import { opcoesDeTroca } from '../features/dieta/trocas'
import { concluirOnboarding } from './acoes'
import { banco } from './banco'
import { lerBackup, montarBackup, restaurarBackup } from './backup'
import { apagarRegistro, comer, dispensarMarmita, esquecerPreparo, garantirCardapio, guardarMarmitas, itensDoPlano, naoGostar, outraSemana, pausar, registrarComida, restantes, salvarRespostas, tirarMarmita, trocarRefeicao, trocarUmAlimento, voltarATreinar } from './dieta'
import { pessoa } from './teste'
import type { RespostasDieta } from './tipos'

/** 04/01/2026 é domingo, dia de cozinhar. */
const HOJE = '2026-01-04'
const respostas: RespostasDieta = { quantas: 5, horarios: {}, restricoes: [], naoComo: [], saude: [], orcamento: 'normal', cozinha: 'eu', tempo: 40, modo: 'marmita', marmita: MARMITA_PADRAO }
const dias = () => banco.cardapio.orderBy('data').toArray()
const dieta = async () => (await banco.dieta.get('eu'))!
const marmitas = async (de = HOJE) => (await dias()).filter((d) => d.data >= de).flatMap((d) => d.refeicoes.filter((r) => r.marmita).map((r) => ({ data: d.data, r })))
const gramas = (r: Refeicao) => r.itens.map((i) => i.g).join('/')
const refeicao = async (data: string, slot: string) => (await banco.cardapio.get(data))!.refeicoes.find((r) => r.slot === slot)!
const restam = async () => {
  const { geladeira, freezer } = restantes((await dieta()).levas, await banco.refeicoes.toArray())
  return [geladeira, freezer]
}
const em = (dia: number, hora = 10) => vi.setSystemTime(new Date(2026, 0, dia, hora))

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  em(4)
  await Promise.all(banco.tables.map((t) => t.clear()))
  await concluirOnboarding(pessoa)
  await salvarRespostas(respostas)
})
afterEach(() => {
  vi.useRealTimers()
})

test('a semana sai com marmitas iguais, e cada dia fecha', async () => {
  expect(await dias()).toHaveLength(7)
  for (const d of await dias()) expect(fechou(d.falta), d.data).toBe(true)
  expect(new Set((await marmitas()).map(({ r }) => gramas(r))).size).toBe(1)
})

test('contador: "Comi" tira uma, toque duplo não tira duas, desfazer devolve', async () => {
  await comer(HOJE, 'almoco')
  expect(await restam()).toEqual([0, 0])
  await apagarRegistro(`${HOJE}:almoco`)
  // Domingo cozinha para domingo, segunda e terça.
  await Promise.all([guardarMarmitas(HOJE), guardarMarmitas(HOJE)])
  expect(await restam()).toEqual([6, 0])
  await Promise.all([comer(HOJE, 'almoco'), comer(HOJE, 'almoco')])
  expect(await restam()).toEqual([5, 0])
  await comer(HOJE, 'cafe')
  expect(await restam()).toEqual([5, 0])
  await apagarRegistro(`${HOJE}:almoco`)
  expect(await restam()).toEqual([6, 0])
  await tirarMarmita(HOJE, 'geladeira')
  expect(await restam()).toEqual([5, 0])
  await esquecerPreparo(HOJE)
  expect(await restam()).toEqual([0, 0])
})

test('corrigir os gramas da marmita não a devolve; comer outra coisa não a tira', async () => {
  await guardarMarmitas(HOJE)
  await comer(HOJE, 'almoco')
  const [arroz, ...resto] = itensDoPlano(await refeicao(HOJE, 'almoco'))
  await registrarComida(HOJE, 'almoco', { nome: 'x', origem: 'diferente', itens: [{ ...arroz!, g: 50 }, ...resto] })
  expect(await restam()).toEqual([5, 0])
  await registrarComida(HOJE, 'jantar', { nome: 'Pizza', origem: 'diferente', itens: [{ alimento: 'x', nome: 'Pizza', g: 200, kcal: 500, prot: 20, gord: 20, carbo: 60 }] })
  expect(await restam()).toEqual([5, 0])
  await registrarComida(HOJE, 'almoco', { nome: 'Casa', origem: 'casa', itens: [arroz!] })
  expect(await restam()).toEqual([6, 0])
})

test('um dia de cozinhar: geladeira até 3 dias, o resto no freezer', async () => {
  await salvarRespostas({ ...respostas, marmita: { ...MARMITA_PADRAO, dias: [0] } })
  await guardarMarmitas(HOJE)
  expect(await restam()).toEqual([8, 6])
  em(8)
  await comer('2026-01-08', 'almoco')
  expect(await restam()).toEqual([8, 5])
})

test('guardou depois: só entram as que ainda vão ser comidas', async () => {
  await comer(HOJE, 'almoco')
  em(5)
  await guardarMarmitas(HOJE)
  expect(await restam()).toEqual([4, 0])
  await expect(guardarMarmitas('2026-01-07')).rejects.toThrow(/ainda não chegou/)
})

test('parou de treinar com marmitas prontas: elas ficam, e as próximas mudam iguais', async () => {
  await guardarMarmitas(HOJE)
  const antes = await marmitas()
  await pausar('sentado', null)
  const depois = await marmitas()
  expect(depois.filter((x) => x.data <= '2026-01-06')).toEqual(antes.filter((x) => x.data <= '2026-01-06'))
  const novas = depois.filter((x) => x.data > '2026-01-06')
  expect(new Set(novas.map(({ r }) => gramas(r))).size).toBe(1)
  for (const d of (await dias()).slice(3)) expect(fechou(d.falta), d.data).toBe(true)
  await voltarATreinar()
  for (const d of await dias()) expect(fechou(d.falta), d.data).toBe(true)
})

test('mudou a escolha com marmitas prontas: vale para as próximas', async () => {
  await guardarMarmitas(HOJE)
  em(5)
  await salvarRespostas({ ...respostas, marmita: { ...MARMITA_PADRAO, proteinas: ['panela'], carbo: 'batata-doce' } })
  const depois = await marmitas('2026-01-05')
  for (const { data, r } of depois) {
    const pronta = data <= '2026-01-06'
    expect(r.itens[0]!.id, data).toBe(pronta ? 'arroz' : 'batata-doce')
    expect(r.marmita!.cozinhar, data).toBe(pronta ? HOJE : data < '2026-01-11' ? '2026-01-07' : data < '2026-01-14' ? '2026-01-11' : '2026-01-14')
  }
  expect(await restam()).toEqual([6, 0])
})

test('alergia nova: as marmitas guardadas saem do plano e do contador, com aviso', async () => {
  await salvarRespostas({ ...respostas, marmita: { ...MARMITA_PADRAO, proteinas: ['frango', 'ovo-cozido'] } })
  await guardarMarmitas(HOJE)
  await comer(HOJE, 'almoco')
  expect(await restam()).toEqual([5, 0])
  await salvarRespostas({ ...(await dieta()), restricoes: ['ovo'] })
  expect(await restam()).toEqual([2, 0])
  expect((await dieta()).vetadas).toBe(3)
  for (const d of await dias()) for (const r of d.refeicoes) expect(refeicaoPermitida(r, await dieta())).toBe(true)
  expect(escolhaPossivel(await dieta())!.proteinas).toEqual(['frango'])
})

test('no meio do dia, o almoço que já passou não entra no preparo', async () => {
  await banco.cardapio.clear()
  em(8, 18)
  await garantirCardapio()
  // 08/01/2026 é quinta: cozinha hoje até sábado, e no domingo começa a semana.
  expect((await dias()).map((d) => d.data).slice(0, 4)).toEqual(['2026-01-08', '2026-01-09', '2026-01-10', '2026-01-11'])
  expect((await refeicao('2026-01-08', 'almoco')).marmita!.cozinhar).toBeNull()
  expect((await refeicao('2026-01-08', 'jantar')).marmita!.cozinhar).toBe('2026-01-08')
  await guardarMarmitas('2026-01-08')
  expect(await restam()).toEqual([5, 0])
})

test('a próxima semana chega antes do domingo, com o preparo inteiro', async () => {
  em(9)
  await garantirCardapio()
  const proxima = (await marmitas('2026-01-11'))
  expect(proxima).toHaveLength(14)
  expect(new Set(proxima.map(({ r }) => r.marmita!.cozinhar))).toEqual(new Set(['2026-01-11', '2026-01-14']))
  await garantirCardapio()
  expect(await dias()).toHaveLength(14)
})

test('outro café, lanche e ceia: as marmitas ficam', async () => {
  const antes = await dias()
  await outraSemana()
  const depois = await dias()
  expect(depois.slice(0, 7).map((d) => d.refeicoes.filter((r) => r.marmita))).toEqual(antes.map((d) => d.refeicoes.filter((r) => r.marmita)))
  expect(depois[1]!.refeicoes).not.toEqual(antes[1]!.refeicoes)
})

test('trocar a proteína: só desta vez muda um pote; sempre muda a escolha', async () => {
  const atual = await refeicao('2026-01-05', 'almoco')
  await trocarRefeicao('2026-01-05', 'almoco', 'marmita-panela', false)
  const nova = await refeicao('2026-01-05', 'almoco')
  expect(gramas(nova)).toBe(gramas(atual))
  expect(nova.marmita).toEqual({ cozinhar: HOJE })
  expect((await dieta()).marmita!.proteinas).toEqual(['frango', 'moida'])
  await trocarRefeicao('2026-01-06', 'almoco', 'marmita-panela', true)
  expect((await dieta()).marmita!.proteinas).toEqual(['panela', 'moida'])
  expect((await dieta()).trocasDeRefeicao).toEqual({})
  expect((await marmitas()).some(({ r }) => r.prato === 'marmita-frango')).toBe(false)
  expect(new Set((await marmitas()).map(({ r }) => gramas(r))).size).toBe(1)
})

test('trocar pote que já está pronto: o novo é feito na hora, e o pronto continua contado', async () => {
  await guardarMarmitas(HOJE)
  await trocarRefeicao('2026-01-05', 'almoco', 'marmita-panela', false)
  expect((await refeicao('2026-01-05', 'almoco')).marmita).toEqual({ cozinhar: null })
  em(5, 12)
  await comer('2026-01-05', 'almoco')
  expect(await restam()).toEqual([6, 0])
})

test('prato comum no lugar da marmita vale só aquela vez, mesmo pedindo sempre', async () => {
  const comum = opcoesDeTroca(await refeicao(HOJE, 'jantar'), await dieta(), Infinity).find((r) => !r.prato.startsWith('marmita'))!
  await trocarRefeicao(HOJE, 'jantar', comum.prato, true)
  expect((await refeicao(HOJE, 'jantar')).prato).toBe(comum.prato)
  expect((await dieta()).trocasDeRefeicao).toEqual({})
  expect((await marmitas()).length).toBe(13)
})

test('trocar um alimento sempre: todas as marmitas mudam juntas', async () => {
  await trocarUmAlimento(HOJE, 'jantar', 'cenoura', 'abobora', false)
  expect((await refeicao(HOJE, 'jantar')).marmita).toBeUndefined()
  await trocarUmAlimento('2026-01-05', 'almoco', 'arroz', 'mandioca', true)
  await trocarUmAlimento('2026-01-05', 'almoco', 'feijao', 'feijao-preto', true)
  await trocarUmAlimento('2026-01-05', 'almoco', 'cenoura', 'chuchu', true)
  for (const { r } of await marmitas()) expect(r.itens.map((i) => i.id)).toEqual(['mandioca', 'feijao-preto', expect.any(String), 'chuchu'])
  expect((await dieta()).marmita).toMatchObject({ carbo: 'mandioca', feijao: 'feijao-preto', legumes: ['chuchu'] })
})

test('"não gosto" de uma marmita tira a proteína das próximas; escolher de novo a traz de volta', async () => {
  await naoGostar('marmita-frango', true)
  em(9)
  await garantirCardapio()
  expect((await marmitas('2026-01-11')).some(({ r }) => r.prato === 'marmita-frango')).toBe(false)
  await salvarRespostas({ ...respostas, marmita: { ...MARMITA_PADRAO, proteinas: ['frango'] } })
  expect((await dieta()).naoGosto).toEqual([])
  expect((await marmitas('2026-01-11')).every(({ r }) => r.prato === 'marmita-frango')).toBe(true)
})

test('semana em uso em outro modo: nada muda sozinho', async () => {
  const { marmita: _, ...semMarmita } = respostas
  await banco.dieta.clear()
  await salvarRespostas({ ...semMarmita, modo: 'equilibrado' })
  const antes = await dias()
  await garantirCardapio()
  // Mudar o horário, com a escolha padrão vindo junto da tela, também não refaz.
  await salvarRespostas({ ...respostas, modo: 'equilibrado', horarios: { almoco: '11:00' } })
  await dispensarMarmita()
  em(9)
  await garantirCardapio()
  expect((await dias()).slice(0, 7)).toEqual(antes)
  expect((await dias()).flatMap((d) => d.refeicoes).some((r) => r.marmita)).toBe(false)
  expect(await dieta()).toMatchObject({ modo: 'equilibrado', dispensouMarmita: true })
  await comer('2026-01-09', 'almoco')
  await salvarRespostas({ ...(await dieta()), modo: 'marmita', marmita: MARMITA_PADRAO })
  expect((await marmitas('2026-01-10')).length).toBeGreaterThan(0)
  expect(await banco.refeicoes.count()).toBe(1)
})

test('backup formato 9: escolha, potes e registros vão e voltam; o 8 continua valendo', async () => {
  await guardarMarmitas(HOJE)
  await comer(HOJE, 'almoco')
  await tirarMarmita(HOJE, 'geladeira')
  const b = JSON.parse(JSON.stringify(await montarBackup()))
  expect(b.formato).toBe(9)
  const antes = [await dieta(), await dias(), await banco.refeicoes.toArray()]
  await Promise.all([banco.dieta.clear(), banco.cardapio.clear(), banco.refeicoes.clear()])
  await restaurarBackup(lerBackup(JSON.stringify(b)))
  expect([await dieta(), await dias(), await banco.refeicoes.toArray()]).toEqual(antes)
  for (const estragar of [(x: typeof b) => (x.dados.dieta[0].marmita.quantas = 3), (x: typeof b) => (x.dados.dieta[0].levas[0].potes[0].onde = 'pia'), (x: typeof b) => (x.dados.cardapio[0].refeicoes[2].marmita = { cozinhar: 'ontem' })]) {
    const ruim = structuredClone(b)
    estragar(ruim)
    expect(() => lerBackup(JSON.stringify(ruim))).toThrow(/danificado/)
  }

  await banco.dieta.clear()
  await salvarRespostas({ ...respostas, modo: 'equilibrado' })
  await banco.dieta.toCollection().modify((d) => {
    delete d.marmita
  })
  const velho = JSON.parse(JSON.stringify(await montarBackup()))
  velho.formato = 8
  await restaurarBackup(lerBackup(JSON.stringify(velho)))
  expect((await dieta()).modo).toBe('equilibrado')
})

test('backup 8 sem pausa, restaurado num aparelho em pausa: vale o arquivo, que já conhecia a pausa', async () => {
  const b = JSON.parse(JSON.stringify(await montarBackup()))
  await pausar('sentado', null)
  for (const formato of [8, 9]) {
    await restaurarBackup(lerBackup(JSON.stringify({ ...b, formato })))
    expect((await banco.perfil.get('eu'))!.pausa, String(formato)).toBeUndefined()
    await pausar('sentado', null)
  }
})
