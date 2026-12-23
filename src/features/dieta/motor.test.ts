import { describe, expect, test } from 'vitest'
import { cozidoDe, cruDe, montarPrato, panelaValida } from './casa'
import { cozinhar } from './cozinhar'
import { cabe, ingrediente } from './ingredientes'
import type { Restricao } from './marcas'
import { pesoDoPrato, tetoDeGordura } from './porcoes'
import { prepararPrato, PRATO } from './pratos'
import { gerarBloco, itemPlano, macrosDaRefeicao, macrosDoDia, reporcionar, type DiaPlano, type Refeicao, type Slot } from './semana'
import { alvo, GANHAR, MANTER, preferencias, semanas } from './teste'
import { opcoesDeAlimento, opcoesDeTroca, pratosPerto, trocarAlimento } from './trocas'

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

test('mudou a meta: a troca que vale só desta vez continua no prato', () => {
  const dia = semana.find((d) => d.refeicoes.some((r) => r.itens.some((i) => i.id === 'arroz')))!
  const r = dia.refeicoes.find((x) => x.itens.some((i) => i.id === 'arroz'))!
  const trocada = trocarAlimento(r, 'arroz', 'batata')
  const novo = reporcionar({ ...dia, refeicoes: dia.refeicoes.map((x) => (x === r ? trocada : x)) }, preferencias(), GANHAR)!
  const depois = novo.refeicoes.find((x) => x.slot === r.slot)!
  expect(depois.itens.map((i) => i.id)).toEqual(trocada.itens.map((i) => i.id))
  expect(depois.nome).toBe(trocada.nome)
  expect(depois.passos).toEqual(trocada.passos)
})

test('toda proteína do almoço e do jantar sai de uma panela, mesmo reforço ou troca', () => {
  for (const [p, a] of [[preferencias(), alvo(2500, 190, 95)], [preferencias({ restricoes: ['vegana'] }), MANTER], [preferencias({ restricoes: ['vegetariana'] }), MANTER]] as const) {
    for (const bloco of semanas(3, p, a)) {
      const preparos = cozinhar(bloco).filter((x) => x.tipo === 'preparo')
      expect(preparos.length).toBeLessThanOrEqual(5)
      for (const d of bloco) for (const r of d.refeicoes.filter((x) => x.slot === 'almoco' || x.slot === 'jantar')) {
        for (const i of r.itens.filter((x) => ingrediente(x.id).grupo === 'proteina')) {
          expect(preparos.some((x) => x.ingrediente === i.id && x.usos.some((u) => u.data === d.data && u.slot === r.slot)), `${d.data} ${r.nome}: ${i.id}`).toBe(true)
        }
        // O passo a passo não esquece o reforço, e continua curto.
        for (const e of r.extras ?? []) expect(r.passos.join(' ')).toContain(ingrediente(e).curto)
        expect(r.passos.length).toBeLessThanOrEqual(3)
      }
    }
  }
  const comBife = trocarAlimento({ ...almoco, itens: [itemPlano('arroz', 150), itemPlano('sobrecoxa', 100)], preparo: 'sobrecoxa' }, 'sobrecoxa', 'merluza')
  expect(cozinhar([{ ...semana[0]!, refeicoes: [comBife] }]).map((x) => x.ingrediente)).toContain('merluza')
// São 9 semanas: com a máquina ocupada pelos outros arquivos, passa de 20 s.
}, 60_000)

test('a troca não oferece o jantar do mesmo dia nem o almoço de ontem ou de amanhã', () => {
  const perto = pratosPerto(semana, semana[1]!.data, 'almoco')
  const prato = (d: number, slot: Slot) => semana[d]!.refeicoes.find((r) => r.slot === slot)!.prato
  for (const x of [prato(1, 'jantar'), prato(0, 'almoco'), prato(2, 'almoco')]) expect(perto).toContain(x)
  const oferecidos = opcoesDeTroca(semana[1]!.refeicoes.find((r) => r.slot === 'almoco')!, preferencias(), Infinity, perto).map((r) => r.prato)
  expect(oferecidos.length).toBeGreaterThan(3)
  for (const x of perto) expect(oferecidos).not.toContain(x)
})

test('macarrão e pães seguem a receita comum: some para quem não pode ovo, soja ou leite', () => {
  const pode = (id: Parameters<typeof cabe>[0], r: Restricao) => cabe(id, { restricoes: [r], naoComo: [] })
  expect([pode('macarrao', 'ovo'), pode('macarrao', 'vegana'), pode('pao', 'soja'), pode('pao-integral', 'soja'), pode('pao-integral', 'leite')]).toEqual([false, false, false, false, false])
  expect([pode('macarrao', 'leite'), pode('pao', 'ovo'), pode('pao', 'vegana')]).toEqual([true, true, true])
})
