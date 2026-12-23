import { expect, test } from 'vitest'
import { ALIMENTOS, alimentoDe, buscar, cabe, INGREDIENTE_IDS, ingrediente, macrosDe, medidaCaseira } from './ingredientes'
import { MARCAS, MARCAS_TACO, permitido, RESTRICAO_IDS, RESTRICOES } from './marcas'
import { marcasDoPrato, PRATOS, prepararPrato } from './pratos'
import TACO from './taco.json'

const linhas = TACO as unknown as [number, string, ...(number | string | null)[]][]

test('a tabela tem os 597 alimentos da 4ª edição, com os valores publicados', () => {
  expect(linhas.map((l) => l[0])).toEqual(Array.from({ length: 597 }, (_, i) => i + 1))
  expect(linhas[2]).toEqual([3, 'Arroz, tipo 1, cozido', 128, 2.5, 0.2, 28.1])
  expect(alimentoDe('feijao').por100).toEqual({ kcal: 76, prot: 4.8, gord: 0.5, carbo: 13.6 })
  expect(alimentoDe('oleo').por100).toEqual({ kcal: 884, prot: 0, gord: 100, carbo: 0 })
})

test('sem valor publicado, o alimento não entra: nada é completado', () => {
  for (const [id, , ...valores] of linhas) if (valores.includes(null)) expect(ALIMENTOS.has(`taco:${id}`), String(id)).toBe(false)
  for (const a of ALIMENTOS.values()) expect(Object.values(a.por100).every((v) => Number.isFinite(v) && v >= 0), a.nome).toBe(true)
})

test('todo ingrediente existe, tem marcação e um nome que diz o estado do peso quando importa', () => {
  for (const id of INGREDIENTE_IDS) {
    expect(alimentoDe(id), id).toBeDefined()
    expect(alimentoDe(id).marcas, id).toBeDefined()
    const { grupo, nome } = ingrediente(id)
    if (['amido', 'feijao', 'proteina', 'legume', 'folha'].includes(grupo)) expect(nome, id).toMatch(/cozid|cru|assad|grelhad|pronto|lata|tofu|purê/)
  }
  for (const m of MARCAS_TACO.values()) for (const x of m) expect(MARCAS).toContain(x)
})

test('toda receita tem marcação, passos curtos e quantidade suficiente de cada tipo', () => {
  const conta = { cafe: 0, principal: 0, lanche: 0, ceia: 0 }
  for (const p of PRATOS) {
    conta[p.tipo]++
    expect(marcasDoPrato(prepararPrato(p, { restricoes: [], naoComo: [] })!.itens), p.id).toBeDefined()
    expect(p.passos.length, p.id).toBeLessThanOrEqual(3)
    for (const passo of p.passos) expect(passo.length, passo).toBeLessThanOrEqual(90)
  }
  expect(conta.cafe).toBeGreaterThanOrEqual(8)
  expect(conta.principal).toBeGreaterThanOrEqual(12)
  expect(conta.lanche).toBeGreaterThanOrEqual(8)
  expect(conta.ceia).toBeGreaterThanOrEqual(4)
  expect(new Set(PRATOS.map((p) => p.id)).size).toBe(PRATOS.length)
})

test('sem marcação, some para quem tem qualquer restrição', () => {
  expect(permitido(undefined, [])).toBe(true)
  for (const r of RESTRICAO_IDS) {
    expect(permitido(undefined, [r])).toBe(false)
    expect(permitido([], [r])).toBe(true)
    for (const m of RESTRICOES[r].proibe) expect(permitido([m], [r])).toBe(false)
  }
})

test('busca: sem acento, em qualquer ordem, e com os alimentos criados', () => {
  expect(buscar('cozido arroz', [])[0]!.nome).toBe('Arroz, integral, cozido')
  expect(buscar('feijao', []).some((a) => a.nome.startsWith('Feijão'))).toBe(true)
  const meu = { id: 'meu:1', nome: 'Granola da feira', fonte: 'Rótulo' as const, por100: { kcal: 1, prot: 1, gord: 1, carbo: 1 } }
  expect(buscar('granola', [], [meu])).toContainEqual(meu)
  expect(buscar('granola', ['soja'], [meu])).toEqual([])
  expect(buscar('granola', ['soja'], [{ ...meu, marcas: ['gluten'] }])).toHaveLength(1)
  expect(buscar('  ', [])).toEqual([])
})

test('medidas caseiras e conta por gramas', () => {
  expect(medidaCaseira('arroz', 150)).toBe('6 colheres de sopa')
  expect(medidaCaseira('feijao', 210)).toBe('1 concha e ½')
  expect(medidaCaseira('ovo', 90)).toBe('2 ovos')
  expect(medidaCaseira('batata-doce', 200)).toBe('')
  expect(macrosDe(alimentoDe('arroz').por100, 200).kcal).toBe(256)
  expect(cabe('leite', { restricoes: [], naoComo: ['leite'] })).toBe(false)
})
