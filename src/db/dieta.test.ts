import Dexie from 'dexie'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { buscar } from '../features/dieta/ingredientes'
import { carneVermelha } from '../features/dieta/pratos'
import { fechou } from '../features/dieta/porcoes'
import { refeicaoPermitida } from '../features/dieta/semana'
import { opcoesDeTroca } from '../features/dieta/trocas'
import { metasSemTreinar } from '../lib/metas'
import { concluirOnboarding, salvarPerfil } from './acoes'
import { banco, Banco } from './banco'
import { adiarVolta, alvoDe, apagarAlimento, apagarRegistro, comer, corrigirAlimento, criarAlimento, favoritar, garantirCardapio, medirPanela, metasVigentes, naoGostar, outraSemana, pausar, perguntarVolta, registrarComida, salvarRespostas, trocarRefeicao, trocarUmAlimento, voltarATreinar } from './dieta'
import { pessoa } from './teste'
import type { RespostasDieta } from './tipos'

const HOJE = '2026-01-08'
const respostas: RespostasDieta = { quantas: 5, horarios: {}, restricoes: [], naoComo: [], saude: [], orcamento: 'normal', cozinha: 'eu', tempo: 60, modo: 'equilibrado' }
const dias = () => banco.cardapio.orderBy('data').toArray()
const dieta = async () => (await banco.dieta.get('eu'))!
const refeicao = async (data: string, slot: string) => (await banco.cardapio.get(data))!.refeicoes.find((r) => r.slot === slot)!

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 8, 10))
  await Promise.all(banco.tables.map((t) => t.clear()))
  await concluirOnboarding(pessoa)
  await salvarRespostas(respostas)
})
afterEach(() => {
  vi.useRealTimers()
})

test('as respostas criam 7 dias a partir de hoje, todos na meta', async () => {
  const plano = await dias()
  expect(plano.map((d) => d.data)).toEqual(['08', '09', '10', '11', '12', '13', '14'].map((d) => `2026-01-${d}`))
  for (const d of plano) expect(fechou(d.falta), d.data).toBe(true)
})

test('alergia nova: tudo o que vem é refeito na mesma gravação, mesmo com favorito e troca "sempre"', async () => {
  const comOvo = (await dias()).flatMap((d) => d.refeicoes).find((r) => r.slot === 'cafe')!
  await favoritar('cafe-pao-ovos', true)
  await favoritar('omelete', true)
  const alvo = opcoesDeTroca(comOvo, await dieta(), Infinity).find((r) => r.itens.some((i) => i.id === 'ovo'))!
  await trocarRefeicao((await dias())[0]!.data, 'cafe', alvo.prato, true)
  await criarAlimento({ nome: 'Granola sem marca', por100: { kcal: 400, prot: 10, gord: 12, carbo: 60 } })
  await salvarRespostas({ ...respostas, restricoes: ['ovo'] })
  const plano = await dias()
  expect(plano).toHaveLength(7)
  for (const d of plano) for (const r of d.refeicoes) expect(refeicaoPermitida(r, { restricoes: ['ovo'], naoComo: [] }), r.nome).toBe(true)
  // Um alimento criado sem marcação também some da busca.
  expect(buscar('granola', ['ovo'], await banco.alimentos.toArray())).toEqual([])
})

test('cardápio guardado com algo proibido é refeito antes de aparecer, e "Comi" não o registra', async () => {
  // Como se a alergia tivesse entrado sem refazer a semana.
  await banco.dieta.update('eu', { restricoes: ['gluten', 'leite', 'ovo'] })
  const proibida = (await dias())[0]!.refeicoes.find((r) => !refeicaoPermitida(r, { restricoes: ['gluten', 'leite', 'ovo'], naoComo: [] }))!
  await expect(comer(HOJE, proibida.slot)).rejects.toThrow(/respostas mudaram/)
  await expect(trocarUmAlimento(HOJE, 'almoco', 'arroz', 'macarrao', false)).rejects.toThrow(/não combina/)
  await garantirCardapio()
  for (const d of await dias()) for (const r of d.refeicoes) expect(refeicaoPermitida(r, await dieta())).toBe(true)
})

test('restrições demais: avisa a refeição sem opção em vez de quebrar', async () => {
  await salvarRespostas({ ...respostas, restricoes: ['vegana', 'soja', 'castanha', 'amendoim', 'gluten'], naoComo: ['abacate', 'banana', 'maca', 'mamao', 'laranja', 'goiaba', 'melancia', 'manga'] })
  const plano = await dias()
  expect(plano).toHaveLength(7)
  expect(plano[0]!.semOpcao.length).toBeGreaterThan(0)
  expect(plano[0]!.refeicoes.length + plano[0]!.semOpcao.length).toBe(5)
  await garantirCardapio()
})

test('mudar só o horário ou a saúde não troca a semana', async () => {
  const antes = await dias()
  await salvarRespostas({ ...respostas, horarios: { almoco: '11:30' }, saude: ['remedio'] })
  expect(await dias()).toEqual(antes)
})

test('virada do dia: segue a semana; no fim dela, monta a próxima sem repetir o almoço', async () => {
  const antes = await dias()
  vi.setSystemTime(new Date(2026, 0, 10, 0, 5))
  await garantirCardapio()
  expect(await dias()).toEqual(antes)
  vi.setSystemTime(new Date(2026, 0, 13, 8))
  await garantirCardapio()
  const depois = await dias()
  expect(depois).toHaveLength(14)
  expect(depois[7]!.refeicoes.find((r) => r.slot === 'almoco')!.prato).not.toBe(depois[6]!.refeicoes.find((r) => r.slot === 'almoco')!.prato)
  await garantirCardapio()
  expect(await dias()).toEqual(depois)
})

test('app fechado por semanas: recomeça de hoje, e os registros ficam', async () => {
  await comer(HOJE, 'almoco')
  vi.setSystemTime(new Date(2026, 2, 20, 8))
  await garantirCardapio()
  expect((await dias()).map((d) => d.data)[0]).toBe('2026-03-20')
  expect(await dias()).toHaveLength(7)
  expect(await banco.refeicoes.count()).toBe(1)
})

test('duas chamadas ao mesmo tempo deixam uma semana só', async () => {
  await banco.cardapio.clear()
  await Promise.all([garantirCardapio(), garantirCardapio()])
  expect(await dias()).toHaveLength(7)
})

test('"Comi" em toque duplo grava um registro só, com cópia dos valores', async () => {
  const plano = await refeicao(HOJE, 'almoco')
  await Promise.all([comer(HOJE, 'almoco'), comer(HOJE, 'almoco')])
  const [feita, ...outras] = await banco.refeicoes.toArray()
  expect(outras).toEqual([])
  expect(feita!.itens.map((i) => [i.g, i.kcal])).toEqual(plano.itens.map((i) => [i.g, i.kcal]))
  await salvarRespostas({ ...respostas, modo: 'simples' })
  expect((await banco.refeicoes.toArray())[0]).toEqual(feita)
})

test('comi diferente substitui o registro da refeição; extra soma; desfazer apaga', async () => {
  const item = { alimento: 'taco:3', nome: 'Arroz', g: 100, kcal: 128, prot: 2.5, gord: 0.2, carbo: 28 }
  await comer(HOJE, 'almoco')
  await registrarComida(HOJE, 'almoco', { nome: 'Arroz', origem: 'diferente', itens: [item] })
  await registrarComida(HOJE, null, { nome: 'Arroz', origem: 'diferente', itens: [item] })
  expect(await banco.refeicoes.count()).toBe(2)
  expect((await banco.refeicoes.get(`${HOJE}:almoco`))!.origem).toBe('diferente')
  await expect(registrarComida(HOJE, 'jantar', { nome: 'x', origem: 'diferente', itens: [{ ...item, g: 0 }] })).rejects.toThrow()
  await apagarRegistro(`${HOJE}:almoco`)
  expect(await banco.refeicoes.count()).toBe(1)
})

test('trocar só hoje muda um dia; sempre muda os próximos e as próximas semanas', async () => {
  const antes = await dias()
  const atual = await refeicao(HOJE, 'jantar')
  const nova = opcoesDeTroca(atual, await dieta())[0]!
  await trocarRefeicao(HOJE, 'jantar', nova.prato, false)
  expect((await refeicao(HOJE, 'jantar')).prato).toBe(nova.prato)
  expect((await dias()).slice(1)).toEqual(antes.slice(1))
  expect((await dieta()).trocasDeRefeicao).toEqual({})

  const cafe = await refeicao(HOJE, 'cafe')
  const outro = opcoesDeTroca(cafe, await dieta())[0]!
  await trocarRefeicao(HOJE, 'cafe', outro.prato, true)
  await outraSemana()
  expect((await dias()).slice(1).flatMap((d) => d.refeicoes).some((r) => r.prato === cafe.prato)).toBe(false)
  // Voltar atrás: a troca antiga não pode apontar em círculo.
  await trocarRefeicao(HOJE, 'cafe', cafe.prato, true)
  const { trocasDeRefeicao } = await dieta()
  expect(trocasDeRefeicao).toEqual({ [outro.prato]: cafe.prato })
  await outraSemana()
  expect(await dias()).toHaveLength(8)
})

test('trocar um alimento sempre vale nas próximas semanas, e a segunda troca parte do original', async () => {
  const comArroz = (await dias()).flatMap((d) => d.refeicoes.map((r) => ({ d: d.data, r }))).find(({ r }) => r.itens.some((i) => i.id === 'arroz') && !r.itens.some((i) => i.id === 'batata' || i.id === 'mandioca'))!
  await trocarUmAlimento(comArroz.d, comArroz.r.slot, 'arroz', 'batata', true)
  await trocarUmAlimento(comArroz.d, comArroz.r.slot, 'batata', 'mandioca', true)
  expect((await dieta()).trocasDeAlimento).toEqual({ [comArroz.r.prato]: { arroz: 'mandioca' } })
  await outraSemana()
  for (const r of (await dias()).slice(1).flatMap((d) => d.refeicoes)) if (r.prato === comArroz.r.prato) expect(r.itens.some((i) => i.id === 'arroz')).toBe(false)
})

test('"não gosto" tira das próximas semanas; favorita e não gosto se excluem', async () => {
  const { prato } = await refeicao(HOJE, 'almoco')
  await favoritar(prato, true)
  await naoGostar(prato, true)
  expect(await dieta()).toMatchObject({ favoritas: [], naoGosto: [prato] })
  await outraSemana()
  expect((await dias()).slice(1).flatMap((d) => d.refeicoes).some((r) => r.prato === prato)).toBe(false)
})

test('pausa: manutenção sem treinos, proteína mantida, porções na hora, e a volta', async () => {
  const pratos = (await dias()).map((d) => d.refeicoes.map((r) => r.prato))
  const perfil = (await banco.perfil.get('eu'))!
  await pausar('sentado', '2026-01-20')
  const pausado = (await banco.perfil.get('eu'))!
  const metas = metasVigentes(pausado)
  expect(metas.kcal).toBe(Math.round((perfil.metas.tmb * 1.2) / 50) * 50)
  expect(metas.kcal).toBeLessThan(perfil.metas.kcal)
  expect(metas.proteina).toBe(perfil.metas.proteina)
  expect(pausado.metas).toEqual(perfil.metas)
  expect((await dias()).map((d) => d.refeicoes.map((r) => r.prato))).toEqual(pratos)
  expect((await dias())[0]!.alvo).toEqual(alvoDe(pausado))
  expect(perguntarVolta(pausado, '2026-01-19', undefined)).toBe(false)
  expect(perguntarVolta(pausado, '2026-01-20', undefined)).toBe(true)
  // Editar o perfil não encerra a pausa.
  await salvarPerfil({ ...pessoa, minutos: 45 })
  expect((await banco.perfil.get('eu'))!.pausa).toBeDefined()
  vi.setSystemTime(new Date(2026, 0, 20, 9))
  await adiarVolta()
  expect((await banco.perfil.get('eu'))!.pausa!.volta).toBe('2026-01-27')
  await voltarATreinar()
  expect(metasVigentes((await banco.perfil.get('eu'))!)).toEqual(perfil.metas)
})

test('parar de treinar nunca aumenta as calorias, e o piso vale', () => {
  const m = { pesoBase: 45, tmb: 1000, gasto: 1375, kcal: 1400, proteina: 90, gordura: 43, carbo: 163, aguaMl: 1700 }
  expect(metasSemTreinar(m, 'feminino', 3, 'puxado').kcal).toBe(1400)
  expect(metasSemTreinar(m, 'feminino', 3, 'sentado').kcal).toBe(1200)
})

test('gravidez: a sugestão nunca fica abaixo do gasto', async () => {
  const perfil = (await banco.perfil.get('eu'))!
  const magra = { ...perfil, metas: { ...perfil.metas, kcal: perfil.metas.gasto - 300 } }
  expect(metasVigentes(magra, { saude: ['gravidez'] }).kcal).toBeGreaterThanOrEqual(perfil.metas.gasto)
  expect(metasVigentes(magra, { saude: ['remedio'] }).kcal).toBe(magra.metas.kcal)
})

test('panela: guarda os pesos e recusa números trocados', async () => {
  await medirPanela('macarrao', 500, 1200)
  expect((await dieta()).panelas.macarrao).toEqual({ cru: 500, cozido: 1200, data: HOJE })
  await expect(medirPanela('macarrao', 1200, 500)).rejects.toThrow(/Confira/)
})

test('quem já usava o app abre a versão nova sem perder nada', async () => {
  const velho = new Dexie('atualizacao-3')
  velho.version(3).stores({ perfil: 'id', plano: 'id', treinosFeitos: 'data', pesos: 'data', cinturas: 'data', agua: 'data', config: 'id', emAndamento: 'id', guias: 'exercicio' })
  await velho.table('pesos').put({ data: HOJE, kg: 60 })
  velho.close()
  const novo = new Banco('atualizacao-3')
  expect(await novo.pesos.toArray()).toEqual([{ data: HOJE, kg: 60 }])
  expect(await novo.dieta.count()).toBe(0)
  await novo.delete()
})

test('treinou antes da data de volta: pergunta, e "Ainda não" espera outro treino ou a data', async () => {
  await pausar('anda', '2026-02-20')
  const perfil = async () => (await banco.perfil.get('eu'))!
  expect(perguntarVolta(await perfil(), '2026-01-14', '2026-01-08')).toBe(false)
  expect(perguntarVolta(await perfil(), '2026-01-14', '2026-01-14')).toBe(true)
  vi.setSystemTime(new Date(2026, 0, 14, 20))
  await adiarVolta()
  // A data que a pessoa deu é mais tarde que uma semana: ela fica.
  expect((await perfil()).pausa).toMatchObject({ volta: '2026-02-20', adiadaEm: '2026-01-14' })
  expect(perguntarVolta(await perfil(), '2026-01-15', '2026-01-14')).toBe(false)
  expect(perguntarVolta(await perfil(), '2026-01-16', '2026-01-16')).toBe(true)
})

test('trocar sempre por carne vermelha não passa de 4 na semana', async () => {
  for (const d of await dias()) for (const slot of ['almoco', 'jantar'] as const) {
    const r = await refeicao(d.data, slot)
    const de = r.itens.find((i) => ['frango', 'frango-grelhado', 'sobrecoxa', 'merluza'].includes(i.id))
    if (de && d.data === HOJE) await trocarUmAlimento(d.data, slot, de.id, 'moida', true)
  }
  const antes = (await dias()).slice(1).flatMap((d) => d.refeicoes).filter((r) => (r.slot === 'almoco' || r.slot === 'jantar') && carneVermelha(r.itens)).length
  expect(antes).toBeLessThanOrEqual(4)
})

test('alimento do rótulo: corrigir muda o alimento, e não o que já foi registrado', async () => {
  const a = await criarAlimento({ nome: 'Barra', por100: { kcal: 400, prot: 20, gord: 10, carbo: 50 }, marcas: [] })
  await registrarComida(HOJE, null, { nome: 'Barra', origem: 'diferente', itens: [{ alimento: a.id, nome: a.nome, g: 100, ...a.por100 }] })
  await corrigirAlimento({ ...a, marcas: ['amendoim'], por100: { ...a.por100, kcal: 350 } })
  expect(buscar('barra', ['amendoim'], await banco.alimentos.toArray()).some((x) => x.id === a.id)).toBe(false)
  expect((await banco.refeicoes.toArray())[0]!.itens[0]!.kcal).toBe(400)
  await apagarAlimento(a.id)
  expect(await banco.alimentos.count()).toBe(0)
  expect(await banco.refeicoes.count()).toBe(1)
})
