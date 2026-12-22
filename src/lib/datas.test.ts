import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { cronometro, dataLocal, dataValida, diaDaSemana, duracao, idadeEm, somarDias, useHoje } from './datas'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test('a data é a do aparelho, mesmo tarde da noite', () => {
  expect(dataLocal(new Date(2026, 0, 5, 22, 30))).toBe('2026-01-05')
  expect(dataLocal(new Date(2026, 0, 5, 0, 5))).toBe('2026-01-05')
})

test('soma e subtrai dias atravessando o mês', () => {
  expect(somarDias('2026-03-01', -1)).toBe('2026-02-28')
  expect(somarDias('2026-12-31', 1)).toBe('2027-01-01')
})

test('dia da semana começa no domingo', () => {
  expect(diaDaSemana('2026-12-20')).toBe(0)
  expect(diaDaSemana('2026-12-21')).toBe(1)
})

test('a idade só muda no aniversário', () => {
  expect(idadeEm('2000-06-10', '2026-06-09')).toBe(25)
  expect(idadeEm('2000-06-10', '2026-06-10')).toBe(26)
})

test('reconhece datas que não existem', () => {
  expect(dataValida('2028-02-29')).toBe(true)
  expect(dataValida('2026-02-30')).toBe(false)
  expect(dataValida('21/12/2026')).toBe(false)
  expect(dataValida(20261221)).toBe(false)
})

test('com o app aberto, hoje muda à meia-noite', () => {
  vi.setSystemTime(new Date(2026, 0, 5, 23, 59, 30))
  const { result } = renderHook(() => useHoje())
  expect(result.current).toBe('2026-01-05')
  act(() => void vi.advanceTimersByTime(31_000))
  expect(result.current).toBe('2026-01-06')
  act(() => void vi.advanceTimersByTime(24 * 3600_000))
  expect(result.current).toBe('2026-01-07')
})

test('ao voltar do segundo plano em outro dia, hoje se atualiza', () => {
  vi.setSystemTime(new Date(2026, 0, 5, 20))
  const { result } = renderHook(() => useHoje())
  vi.setSystemTime(new Date(2026, 0, 8, 7)) // o iOS congela os timers
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  expect(result.current).toBe('2026-01-08')
})

test.each([[45, '45 s'], [60, '1 min'], [150, '2min30'], [125, '2min05']])('%i segundos vira "%s"', (s, texto) => {
  expect(duracao(s)).toBe(texto)
})

test('os testes rodam no fuso do Brasil, onde o erro de usar UTC aparece', () => {
  expect(new Date(2026, 0, 5).getTimezoneOffset()).toBe(180)
})

test('cronometro', () => {
  expect(['0:00', '0:09', '2:30', '1:05:03']).toEqual([0, 9, 150, 3903].map(cronometro))
})
