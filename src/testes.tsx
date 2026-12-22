import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, vi } from 'vitest'
import { App } from './App'
import { banco } from './db/banco'

/** Prepara o app inteiro com um banco vazio. 08/01/2026 é uma quinta-feira. */
export function prepararApp() {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 0, 8, 18, 42))
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
    vi.stubGlobal('scrollTo', vi.fn().mockResolvedValue(undefined))
    window.location.hash = ''
    await Promise.all(banco.tables.map((t) => t.clear()))
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })
}

export const abrirApp = (hash = '') => {
  window.location.hash = hash
  return render(<App />)
}
export const tocar = async (nome: string | RegExp) => userEvent.click(await screen.findByRole('button', { name: nome }))
export const escrever = async (rotulo: string | RegExp, texto: string) => {
  const campo = await screen.findByLabelText(rotulo)
  await userEvent.clear(campo)
  if (texto) await userEvent.type(campo, texto)
}
