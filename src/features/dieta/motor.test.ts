import { describe, expect, test } from 'vitest'
import { cozidoDe, cruDe, montarPrato, panelaValida } from './casa'
import { cozinhar } from './cozinhar'
import { pesoDoPrato, tetoDeGordura } from './porcoes'
import { prepararPrato, PRATO } from './pratos'
import { gerarBloco, itemPlano, macrosDaRefeicao, macrosDoDia, reporcionar, type DiaPlano, type Refeicao, type Slot } from './semana'
import { alvo, GANHAR, MANTER, preferencias } from './teste'
import { opcoesDeAlimento, opcoesDeTroca, trocarAlimento } from './trocas'

const semana = gerarBloco('2026-01-05', preferencias(), MANTER)
const almoco = semana[0]!.refeicoes.find((r) => r.slot === 'almoco')!

test('a mesma semente dá a mesma semana; outra semente, outra semana', () => {
  expect(gerarBloco('2026-01-05', preferencias(), MANTER)).toEqual(semana)
  expect(gerarBloco('2026-01-05', preferencias(), MANTER, { semente: '1' })).not.toEqual(semana)
})

test('teto de gordura: 1,2 g por quilo ou 35% das calorias, o menor', () => {
  expect(tetoDeGordura(2400, 73)).toBe(88)
  expect(tetoDeGordura(1500, 90)).toBe(58)
})

test('o que passa de 3 dias vai para o freezer, e o que não congela é feito de novo', () => {
  const ref = (slot: Slot, prato: string, preparo: Refeicao['preparo'], id: 'moida' | 'ovo-cozido'): Refeicao => ({ slot, prato, nome: prato, passos: [], preparo, itens: [itemPlano(id, 90), itemPlano('arroz', 150)] })
  const dia = (data: string, ...refeicoes: Refeicao[]): DiaPlano => ({ data, bloco: '2026-01-05', refeicoes, alvo: MANTER, falta: { kcal: 0, prot: 0, gord: 0 }, semOpcao: [] })
  const panelas = cozinhar([
    dia('2026-01-05', ref('almoco', 'a', 'moida', 'moida'), ref('jantar', 'b', 'ovos', 'ovo-cozido')),
    dia('2026-01-08', ref('almoco', 'a', 'moida', 'moida')),
    dia('2026-01-10', ref('almoco', 'a', 'moida', 'moida'), ref('jantar', 'b', 'ovos', 'ovo-cozido')),
  ])
  const moida = panelas.filter((p) => p.ingrediente === 'moida')
  expect(moida).toHaveLength(1)
  expect(moida[0]).toMatchObject({ dia: '2026-01-05', g: 270 })
  expect(moida[0]!.freezer.map((u) => u.data)).toEqual(['2026-01-10'])
  expect(panelas.filter((p) => p.ingrediente === 'ovo-cozido').map((p) => p.dia)).toEqual(['2026-01-05', '2026-01-10'])
  expect(panelas.filter((p) => p.ingrediente === 'arroz').map((p) => p.dia)).toEqual(['2026-01-05', '2026-01-10'])
})

test('mudou a meta: os pratos ficam e as porções acompanham', () => {
  const novo = reporcionar(semana[0]!, preferencias(), GANHAR)!
  expect(novo.refeicoes.map((r) => r.prato)).toEqual(semana[0]!.refeicoes.map((r) => r.prato))
  expect(macrosDoDia(novo).kcal).toBeGreaterThan(macrosDoDia(semana[0]!).kcal)
  const comOvo = semana.find((d) => d.refeicoes.some((r) => r.itens.some((i) => i.id === 'ovo')))
  if (comOvo) expect(reporcionar(comOvo, preferencias({ restricoes: ['ovo'] }), MANTER)).toBeNull()
})

test('3 refeições com muitas calorias: não força prato gigante e diz o que falta', () => {
  const dias = gerarBloco('2026-01-05', preferencias({ quantas: 3 }), alvo(3400, 180, 90))
  expect(dias.some((d) => d.falta.kcal < 0)).toBe(true)
  for (const r of dias.flatMap((d) => d.refeicoes)) expect(pesoDoPrato(r.itens)).toBeLessThanOrEqual(760)
})

describe('trocas', () => {
  test('refeição equivalente: perto na energia, sem repetir a atual', () => {
    const outras = opcoesDeTroca(almoco, preferencias())
    expect(outras.length).toBeGreaterThanOrEqual(4)
    for (const o of outras) {
      expect(o.prato).not.toBe(almoco.prato)
      expect(Math.abs(macrosDaRefeicao(o).kcal / macrosDaRefeicao(almoco).kcal - 1)).toBeLessThanOrEqual(0.1)
    }
  })
  test('um alimento: recalcula os gramas e o nome acompanha', () => {
    const r: Refeicao = { slot: 'almoco', prato: 'panela-couve', nome: 'Arroz, feijão, carne de panela e couve', passos: ['Refogue couve em tiras finas.'], preparo: 'panela', itens: [itemPlano('arroz', 150), itemPlano('panela', 100), itemPlano('couve', 60)] }
    expect(opcoesDeAlimento(r, 'couve', preferencias())).toContain('repolho')
    const nova = trocarAlimento(r, 'arroz', 'batata')
    expect(nova.nome).toBe('Batata, feijão, carne de panela e couve')
    expect(nova.itens[0]!.g).toBeGreaterThan(300)
    expect(trocarAlimento(r, 'couve', 'repolho').passos).toEqual(['Refogue repolho em tiras finas.'])
    const semCarne = trocarAlimento(r, 'panela', 'frango')
    expect(semCarne.preparo).toBeUndefined()
    expect(semCarne.passos[0]).toBe('Prepare do seu jeito: frango desfiado.')
  })
  test('"sempre" muda o nome nas próximas semanas também', () => {
    const p = prepararPrato(PRATO.get('ovos-couve')!, { restricoes: [], naoComo: [] }, { 'ovos-couve': { ovo: 'tofu' } })!
    expect(p.nome).toBe('Arroz, feijão, tofu e couve')
    expect(p.itens.map((i) => i.id)).toContain('tofu')
  })
})

describe('comer o que tem em casa', () => {
  const meta = { kcal: 680, prot: 40, gord: 22, carbo: 80 }
  const livre = { restricoes: [], naoComo: [] }
  test('arroz, feijão e carne moída fecham a refeição', () => {
    const p = montarPrato(['arroz', 'feijao', 'moida'], meta, livre)!
    expect(Math.abs(p.falta.kcal)).toBeLessThan(meta.kcal * 0.08)
    expect(p.falta.prot).toBeGreaterThan(-6)
    expect(p.complemento).toBeNull()
    expect(pesoDoPrato(p.itens)).toBeLessThanOrEqual(750)
  })
  test('sem proteína suficiente, sugere ovo; com alergia, sugere outra coisa', () => {
    expect(montarPrato(['arroz', 'feijao'], meta, livre)!.complemento?.id).toBe('ovo-cozido')
    const semOvo = montarPrato(['arroz', 'feijao'], meta, { restricoes: ['ovo'], naoComo: [] })!
    expect(semOvo.complemento).not.toBeNull()
    expect(semOvo.complemento!.itens.some((i) => i.id === 'ovo-cozido')).toBe(false)
  })
  test('o que não pode é ignorado, e só com isso não há prato', () => {
    expect(montarPrato(['moida'], meta, { restricoes: ['vegetariana'], naoComo: [] })).toBeNull()
    expect(montarPrato([], meta, livre)).toBeNull()
  })
  test('macarrão pesado já cozido', () => {
    const panela = { cru: 500, cozido: 1200 }
    expect(cozidoDe(80, panela)).toBe(190)
    expect(cruDe(240, panela)).toBe(100)
    expect(panelaValida(panela)).toBe(true)
    expect(panelaValida({ cru: 500, cozido: 500 })).toBe(false)
    expect(panelaValida({ cru: 0, cozido: 500 })).toBe(false)
  })
})
