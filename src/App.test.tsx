import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { App } from './App'

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [false, () => {}], updateServiceWorker: async () => {} }),
}))

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  // Navegadores recentes devolvem uma Promise em scrollTo.
  vi.stubGlobal('scrollTo', vi.fn().mockResolvedValue(undefined))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.location.hash = ''
})

test('troca de aba e volta ao topo', async () => {
  render(<App />)
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Hoje')
  await userEvent.click(screen.getByRole('link', { name: 'Treino' }))
  expect((await screen.findByRole('heading', { level: 1, name: 'Treino' })).textContent).toBe('Treino')
  expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0)
})
