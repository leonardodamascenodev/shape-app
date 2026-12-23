import { expect, test } from 'vitest'
import { gerarBloco, itemPlano, type DiaPlano, type Refeicao } from './semana'
import { escolhaPossivel, gerarMarmitas, MARMITA_PADRAO, opcoesDaEscolha, opcoesSimples, reporcionarMarmitas } from './marmita'
import { comMarmita, conferirSemana, daReceita } from './marmitaSemanas'
import { fechou } from './porcoes'
import { carneVermelha } from './pratos'
import { cruAproximado, preparoDoDia } from './preparo'
import { alvo, GANHAR, MANTER, preferencias } from './teste'
import { opcoesDeAlimento, opcoesDeTroca, trocarAlimento } from './trocas'

const semana = gerarMarmitas('2026-01-04', comMarmita(), GANHAR)
const almoco = semana[0]!.refeicoes.find((r) => r.slot === 'almoco')!

test('padrão: arroz, feijão, frango ou carne moída, e cenoura', () => {
  for (const r of daReceita(semana)) expect(r.itens.map((i) => i.id)).toEqual(['arroz', 'feijao', expect.stringMatching(/^(frango|moida)$/), 'cenoura'])
  expect(daReceita(semana).filter((r) => carneVermelha(r.itens))).toHaveLength(4)
  expect(new Set(daReceita(semana).map((r) => r.nome))).toEqual(new Set(['Marmita de frango', 'Marmita de carne moída']))
})

test('a mesma semente dá a mesma semana', () => {
  expect(gerarMarmitas('2026-01-04', comMarmita(), GANHAR)).toEqual(semana)
  expect(gerarMarmitas('2026-01-04', comMarmita(), GANHAR, { semente: '1' })).not.toEqual(semana)
})

test('no meio da semana: uma semana curta até o dia de cozinhar, e depois 7 dias iguais', () => {
  // 08/01/2026 é quinta.
  const p = comMarmita({ dias: [0] })
  const dias = gerarMarmitas('2026-01-08', p, MANTER)
  expect(dias.map((d) => d.data)).toEqual(['08', '09', '10', '11', '12', '13', '14', '15', '16', '17'].map((d) => `2026-01-${d}`))
  conferirSemana(dias, p)
  expect(new Set(daReceita(dias.slice(0, 3)).map((r) => r.marmita!.cozinhar))).toEqual(new Set(['2026-01-08']))
  expect(new Set(daReceita(dias.slice(3)).map((r) => r.marmita!.cozinhar))).toEqual(new Set(['2026-01-11']))
})

test.each([[14, 14], [10, 10], [7, 7], [5, 5]] as const)('%i marmitas: o resto é o mesmo prato, feito na hora', (quantas, potes) => {
  const p = comMarmita({ quantas })
  const dias = gerarMarmitas('2026-01-04', p, MANTER)
  conferirSemana(dias, p)
  expect(daReceita(dias).filter((r) => r.marmita!.cozinhar)).toHaveLength(potes)
  if (quantas <= 7) for (const d of dias) expect(d.refeicoes.find((r) => r.slot === 'jantar')!.marmita!.cozinhar).toBeNull()
})

test('ovo com outra proteína: uma vez por dia', () => {
  const dias = gerarMarmitas('2026-01-04', comMarmita({ proteinas: ['ovo-cozido', 'moida'] }), MANTER)
  for (const d of dias) expect(d.refeicoes.filter((r) => r.prato === 'marmita-ovo-cozido')).toHaveLength(1)
})

test('escolha que deixou de servir: entra o próximo permitido', () => {
  const p = comMarmita({ proteinas: ['ovo-cozido', 'sardinha'], carbo: 'arroz' }, { restricoes: ['ovo'], naoComo: ['arroz', 'arroz-integral', 'cenoura'], naoGosto: ['marmita-sardinha'] })
  const e = escolhaPossivel(p)!
  expect(e).toMatchObject({ carbo: 'batata-doce', proteinas: ['frango'], legumes: ['abobora'] })
  expect(opcoesDaEscolha(p).proteina).not.toContain('ovo-cozido')
  // Tofu e lentilha: só para quem quase não tem escolha.
  expect(opcoesDaEscolha(comMarmita()).proteina).toEqual(['frango', 'moida', 'panela', 'ovo-cozido', 'sardinha'])
  expect(opcoesDaEscolha(comMarmita({}, { restricoes: ['vegana'] })).proteina).toEqual(['tofu', 'lentilha'])
})

test('nenhuma proteína serve: cai nos pratos comuns', () => {
  const p = comMarmita({}, { restricoes: ['vegana', 'soja'], naoComo: ['lentilha'] })
  expect(escolhaPossivel(p)).toBeNull()
  const dias = gerarMarmitas('2026-01-04', p, MANTER)
  expect(dias).toHaveLength(7)
  expect(daReceita(dias)).toEqual([])
  expect(dias[0]!.refeicoes.length + dias[0]!.semOpcao.length).toBe(5)
})

test('café, lanche e ceia: sem fogão ou em até 10 minutos', () => {
  for (const tipo of ['cafe', 'lanche', 'ceia'] as const) {
    const lista = opcoesSimples(tipo, comMarmita())
    expect(lista.length).toBeGreaterThan(3)
    for (const x of lista) expect(x.prato.minutos).toBeLessThanOrEqual(10)
  }
})

test('pote cozinhado não muda quando a meta muda; o que falta cozinhar muda igual', () => {
  const p = comMarmita()
  const potes = new Map(semana.slice(0, 3).flatMap((d) => d.refeicoes.filter((r) => r.marmita).map((r) => [`${d.data}:${r.slot}`, r] as const)))
  const dias = reporcionarMarmitas(semana, p, alvo(2100, 145, 73), new Set(potes.keys()))!
  for (const d of dias.slice(0, 3)) for (const r of daReceita([d])) expect(r).toEqual(potes.get(`${d.data}:${r.slot}`))
  const novas = new Set(daReceita(dias.slice(3)).map((r) => r.itens.map((i) => i.g).join()))
  expect(novas.size).toBe(1)
  expect([...novas][0]).not.toBe(almoco.itens.map((i) => i.g).join())
  for (const d of dias.slice(3)) expect(fechou(d.falta)).toBe(true)
})

test('dia de cozinhar: total, cru aproximado, geladeira até 3 dias e freezer', () => {
  const dias = gerarMarmitas('2026-01-04', comMarmita({ dias: [0] }), GANHAR)
  const x = preparoDoDia(dias, '2026-01-04')!
  const g = (id: string) => almoco.itens.find((i) => i.id === id)!.g
  expect(x.potes).toHaveLength(14)
  expect(x.total.find((t) => t.id === 'arroz')!.g).toBe(14 * g('arroz'))
  expect(x.total.find((t) => t.id === 'frango')!.g).toBe(10 * g('frango'))
  expect(x.total.find((t) => t.id === 'moida')!.g).toBe(4 * g('frango'))
  expect(x.potes.filter((t) => t.onde === 'geladeira').map((t) => t.data).at(-1)).toBe('2026-01-07')
  expect(x.potes.filter((t) => t.onde === 'freezer').map((t) => t.data)[0]).toBe('2026-01-08')
  expect(x.total.find((t) => t.id === 'arroz')!.cru).toBe(cruAproximado('arroz', 14 * g('arroz')))
  expect(x.total.find((t) => t.id === 'cenoura')!.cru).toBeNull()
  expect(x.ordem.findIndex((s) => /feijão/i.test(s))).toBeLessThan(x.ordem.findIndex((s) => /arroz/i.test(s)))
  expect(preparoDoDia(dias, '2026-01-05')).toBeNull()
})

test('ovo e sardinha não vão ao freezer: entram na hora', () => {
  const dias = gerarMarmitas('2026-01-04', comMarmita({ dias: [0], proteinas: ['ovo-cozido', 'sardinha'] }), MANTER)
  const x = preparoDoDia(dias, '2026-01-04')!
  const ovo = dias[0]!.refeicoes.find((r) => r.prato === 'marmita-ovo-cozido')!.itens[2]!.g
  // 4 dias de geladeira. Os outros 3 potes congelam sem o ovo.
  expect(x.total.find((t) => t.id === 'ovo-cozido')!.g).toBe(4 * ovo)
  expect(x.total.find((t) => t.id === 'arroz')!.g).toBe(14 * almocoDe(dias).itens[0]!.g)
  expect(x.naHora).toEqual(expect.arrayContaining(['ovo-cozido', 'sardinha']))
  const doFreezer = dias[5]!.refeicoes.find((r) => r.prato === 'marmita-ovo-cozido')!
  expect(doFreezer.passos.join(' ')).toMatch(/Descongele.*ovos? .*na hora/s)
})
const almocoDe = (dias: DiaPlano[]) => dias[0]!.refeicoes.find((r) => r.slot === 'almoco')!

test('peso cru: a conta sai da TACO, cru e cozido do mesmo alimento', () => {
  // Energia: 358 kcal cru e 128 cozido. Proteína: 21,5 g e 31,5 g.
  expect(cruAproximado('arroz', 2800)).toBe(1000)
  expect(cruAproximado('feijao', 1000)).toBe(230)
  expect(cruAproximado('frango', 1000)).toBe(1470)
  expect(cruAproximado('moida', 1000)).toBe(1380)
  expect(cruAproximado('panela', 1000)).toBe(1440)
  for (const id of ['cenoura', 'batata-doce', 'mandioca', 'sardinha', 'ovo-cozido'] as const) expect(cruAproximado(id, 500)).toBeNull()
})

test('trocas na marmita: outra proteína com os mesmos gramas, e só alimentos simples', () => {
  const outras = opcoesDeTroca(almoco, comMarmita())
  expect(outras.slice(0, 4).map((r) => r.prato)).toEqual(['marmita-moida', 'marmita-panela', 'marmita-ovo-cozido', 'marmita-sardinha'])
  expect(outras[0]!.itens.map((i) => i.g)).toEqual(almoco.itens.map((i) => i.g))
  expect(outras.length).toBeGreaterThan(4)
  expect(opcoesDeAlimento(almoco, 'arroz', comMarmita())).toEqual(['arroz-integral', 'batata-doce', 'mandioca'])
  const nova = trocarAlimento(almoco, 'arroz', 'batata-doce')
  expect(nova.marmita).toBeUndefined()
  expect(nova.nome).toBe('Batata-doce, feijão, frango desfiado e cenoura')
  for (const i of nova.itens) expect(i.g % 10).toBe(0)
  const cafe = semana[0]!.refeicoes[0]!
  for (const r of opcoesDeTroca(cafe, comMarmita())) for (const i of r.itens) expect(i.g % 10, `${r.prato} ${i.id}`).toBe(0)
})

test('os outros modos não oferecem marmita e não mudaram', () => {
  const p = preferencias()
  const dias = gerarBloco('2026-01-05', p, MANTER)
  const r = dias[0]!.refeicoes.find((x) => x.slot === 'almoco')!
  expect(dias.flatMap((d) => d.refeicoes).some((x) => x.prato.startsWith('marmita') || x.marmita)).toBe(false)
  expect(opcoesDeTroca(r, p, Infinity).some((x) => x.prato.startsWith('marmita'))).toBe(false)
})

test('prato comum no lugar da marmita, só daquela vez: sobrevive à mudança de meta', () => {
  const comum: Refeicao = { slot: 'almoco', prato: 'omelete', nome: 'Omelete', passos: ['x'], itens: [itemPlano('arroz', 150)] }
  const troca = opcoesDeTroca(almoco, comMarmita(), Infinity).find((r) => !r.prato.startsWith('marmita'))!
  const dias = semana.map((d, i) => (i ? d : { ...d, refeicoes: d.refeicoes.map((r) => (r.slot === 'almoco' ? troca : r)) }))
  expect(reporcionarMarmitas(dias, comMarmita(), MANTER)![0]!.refeicoes.find((r) => r.slot === 'almoco')!.prato).toBe(troca.prato)
  // Prato que não dá para refazer: null, e quem chamou monta de novo.
  expect(reporcionarMarmitas([{ ...semana[0]!, refeicoes: [comum] }], comMarmita(), MANTER)).toBeNull()
})

test('a escolha padrão', () => {
  expect(MARMITA_PADRAO).toEqual({ carbo: 'arroz', proteinas: ['frango', 'moida'], legumes: ['cenoura'], quantas: 14, dias: [0, 3] })
})

test.each([7, 5] as const)('com %i, as duas proteínas vão para os potes, e o jantar repete o almoço', (quantas) => {
  for (const proteinas of [['frango', 'moida'], ['frango', 'sardinha']] as const) {
    const dias = gerarMarmitas('2026-01-04', comMarmita({ quantas, proteinas: [...proteinas] }), MANTER)
    const potes = daReceita(dias).filter((r) => r.marmita!.cozinhar)
    expect(new Set(potes.map((r) => r.prato)).size).toBe(2)
    for (const d of dias) expect(new Set(daReceita([d]).map((r) => r.prato)).size).toBe(1)
    expect(daReceita(dias).filter((r) => carneVermelha(r.itens)).length).toBeLessThanOrEqual(4)
  }
  const ovo = gerarMarmitas('2026-01-04', comMarmita({ quantas, proteinas: ['ovo-cozido', 'moida'] }), MANTER)
  for (const d of ovo) expect(d.refeicoes.filter((r) => r.prato === 'marmita-ovo-cozido').length).toBeLessThanOrEqual(1)
})

test('ovo trocado só uma vez continua em unidades quando a meta muda', () => {
  const com = structuredClone(semana)
  const i = com[0]!.refeicoes.findIndex((r) => r.slot === 'almoco')
  com[0]!.refeicoes[i] = opcoesDeTroca(com[0]!.refeicoes[i]!, comMarmita(), Infinity).find((r) => r.prato === 'marmita-ovo-cozido')!
  for (const meta of [MANTER, GANHAR]) {
    const novos = reporcionarMarmitas(com, comMarmita(), meta)!
    const ovo = novos[0]!.refeicoes[i]!
    expect([50, 90, 130]).toContain(ovo.itens.find((x) => x.id === 'ovo-cozido')!.g)
    expect(new Set(daReceita(novos).filter((r) => r !== ovo).map((r) => r.itens.map((x) => x.g).join())).size).toBe(1)
  }
})
