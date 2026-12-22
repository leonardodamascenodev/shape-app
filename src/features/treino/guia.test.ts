import { existsSync } from 'node:fs'
import { expect, test } from 'vitest'
import { EXERCICIOS } from './exercicios'
import { alternativas, GUIA } from './guia'
import { gerarPlano } from './plano'

const ids = Object.keys(EXERCICIOS)

test.each(ids)('%s tem guia e as duas fotos', (id) => {
  const guia = GUIA[id]!
  expect(guia.dicas.length).toBeGreaterThanOrEqual(3)
  expect(guia.dicas.length).toBeLessThanOrEqual(5)
  expect(guia.erros.length).toBeGreaterThan(0)
  for (const i of [0, 1]) expect(existsSync(`public/exercicios/${id}-${i}.webp`)).toBe(true)
})

test('com a máquina ocupada, todo exercício do plano tem saída', () => {
  for (const treino of gerarPlano({ experiencia: 'intermediario', minutos: 75, limitacoes: [] })) {
    const naFicha = treino.itens.map((i) => i.exercicio)
    for (const id of naFicha) {
      const opcoes = alternativas(id, naFicha, [])
      expect(opcoes, id).not.toHaveLength(0)
      expect(opcoes.some((o) => naFicha.includes(o))).toBe(false)
      expect(opcoes.every((o) => GUIA[o]!.primario === GUIA[id]!.primario)).toBe(true)
    }
  }
})

test('a alternativa respeita as limitações', () => {
  expect(alternativas('supino-maquina', [], [])).toContain('supino-reto')
  expect(alternativas('supino-maquina', [], ['punho'])).not.toContain('supino-reto')
})

test('composto oferece compostos primeiro', () => {
  const opcoes = alternativas('supino-reto', [], [])
  expect(opcoes.at(-1)).toBe('crucifixo-maquina')
})
