import { expect, test } from 'vitest'
import { formatar, lerNumero } from './numeros'

test.each([
  ['72,5', 72.5],
  ['72.5', 72.5],
  [' 180 ', 180],
  ['', null],
  ['abc', null],
  ['7,2,5', null],
  ['-3', null],
  ['1e3', null],
])('lê "%s" como %s', (texto, valor) => {
  expect(lerNumero(texto)).toBe(valor)
})

test('escreve no formato brasileiro', () => {
  expect(formatar(72.5)).toBe('72,5')
  expect(formatar(2950)).toBe('2.950')
})
