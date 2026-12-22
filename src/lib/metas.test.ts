import { expect, test } from 'vitest'
import { calcularMetas, podeDefinir } from './metas'

const homem = { sexo: 'masculino', objetivo: 'ganhar', idade: 30, alturaCm: 180, pesoKg: 80, diasPorSemana: 5 } as const

test('ganhar massa com 5 treinos', () => {
  expect(calcularMetas(homem)).toEqual({
    pesoBase: 80, tmb: 1780, gasto: 2759, kcal: 2950, proteina: 160, gordura: 76, carbo: 407, aguaMl: 3000,
  })
})

test('definir com 3 treinos corta 15%', () => {
  expect(calcularMetas({ ...homem, objetivo: 'definir', diasPorSemana: 3 })).toMatchObject({ gasto: 2448, kcal: 2100 })
})

test('manter com 6 treinos fica no gasto', () => {
  expect(calcularMetas({ ...homem, objetivo: 'manter', diasPorSemana: 6 })).toMatchObject({ gasto: 3071, kcal: 3050 })
})

test('mulher usa a constante feminina', () => {
  expect(calcularMetas({ ...homem, sexo: 'feminino' }).tmb).toBe(1614)
})

test('as calorias ficam entre a TMB e 500 acima do gasto, e o carbo nunca é negativo', () => {
  for (const sexo of ['masculino', 'feminino'] as const)
    for (const objetivo of ['ganhar', 'manter', 'definir'] as const)
      for (const pesoKg of [35, 72, 130, 250])
        for (const alturaCm of [130, 178, 220])
          for (const idade of [16, 45, 100]) {
            const m = calcularMetas({ sexo, objetivo, pesoKg, alturaCm, idade, diasPorSemana: 2 })
            expect(m.kcal).toBeGreaterThanOrEqual(m.tmb)
            expect(m.kcal).toBeLessThanOrEqual(m.gasto + 500)
            expect(m.carbo).toBeGreaterThan(0)
          }
})

test('acima do IMC 30, a proteína segue o peso ajustado', () => {
  expect(calcularMetas({ ...homem, pesoKg: 150 }).proteina).toBe(194) // 30 × 1,80² = 97,2 kg
})

test('definir exige 18 anos e IMC de 18,5', () => {
  expect(podeDefinir({ idade: 17, alturaCm: 180, pesoKg: 80 })).toBe(false)
  expect(podeDefinir({ idade: 18, alturaCm: 100, pesoKg: 18.4 })).toBe(false)
  expect(podeDefinir({ idade: 18, alturaCm: 100, pesoKg: 18.5 })).toBe(true)
})
