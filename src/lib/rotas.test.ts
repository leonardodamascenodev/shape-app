import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { rotaDoHash, useRota } from './rotas'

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
  expect(rotaDoHash(hash)).toEqual({ tela: aba, sub: null })
})

test('acompanha a mudança de endereço', () => {
  const { result } = renderHook(() => useRota())
  expect(result.current.tela).toBe('hoje')
  act(() => {
    window.location.hash = '#/dieta'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
  expect(result.current.tela).toBe('dieta')
})

test('separa a tela interna', () => {
  expect(rotaDoHash('#/ajustes/backup')).toEqual({ tela: 'ajustes', sub: 'backup' })
  expect(rotaDoHash('#/ajustes/perfil/altura/')).toEqual({ tela: 'ajustes', sub: 'perfil/altura' })
  expect(rotaDoHash('#/xyz/abc')).toEqual({ tela: 'hoje', sub: null })
})
