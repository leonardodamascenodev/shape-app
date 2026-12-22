import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { PortaInstalacao } from './PortaInstalacao'

const abrir = (instalado: boolean) =>
  render(
    <PortaInstalacao instalado={instalado}>
      <p>conteúdo do app</p>
    </PortaInstalacao>,
  )
const continuar = () => userEvent.click(screen.getByRole('button', { name: 'Continuar no navegador' }))

beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

test('pelo ícone, vai direto para o app', () => {
  abrir(true)
  expect(screen.getByText('conteúdo do app')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Continuar no navegador' })).toBeNull()
})

test('no navegador, ensina a instalar pelo Safari e avisa que os dados são separados', () => {
  const { container } = abrir(false)
  expect(screen.queryByText('conteúdo do app')).toBeNull()
  expect(container.textContent).toContain('Safari')
  expect(container.textContent).toContain('Adicionar à Tela de Início')
  expect(container.textContent).toContain('não passa para o app instalado')
})

test('continuar no navegador abre o app e lembra a escolha', async () => {
  abrir(false)
  await continuar()
  expect(screen.getByText('conteúdo do app')).toBeTruthy()
  cleanup()
  abrir(false)
  expect(screen.getByText('conteúdo do app')).toBeTruthy()
})

test('funciona mesmo com o armazenamento bloqueado', async () => {
  const bloqueado = () => {
    throw new DOMException('bloqueado', 'SecurityError')
  }
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(bloqueado)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(bloqueado)
  abrir(false)
  await continuar()
  expect(screen.getByText('conteúdo do app')).toBeTruthy()
})
