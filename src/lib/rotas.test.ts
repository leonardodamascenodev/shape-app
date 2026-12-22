import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { abaDoHash, useAba } from './rotas'

afterEach(() => {
  cleanup()
  window.location.hash = ''
})

test.each([
  ['#/treino', 'treino'],
  ['#/treino/', 'treino'],
  ['#/coach', 'coach'],
  ['', 'hoje'],
  ['#/', 'hoje'],
  ['#/xyz', 'hoje'],
  ['#/constructor', 'hoje'],
])('o endereço "%s" abre %s', (hash, aba) => {
  expect(abaDoHash(hash)).toBe(aba)
})

test('acompanha a mudança de endereço', () => {
  const { result } = renderHook(() => useAba())
  expect(result.current).toBe('hoje')
  act(() => {
    window.location.hash = '#/dieta'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
  expect(result.current).toBe('dieta')
})
