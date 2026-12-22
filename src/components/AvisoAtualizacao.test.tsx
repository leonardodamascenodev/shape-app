import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { AvisoAtualizacao } from './AvisoAtualizacao'

afterEach(cleanup)

test('fica escondido enquanto não há versão nova', () => {
  render(<AvisoAtualizacao visivel={false} aoAtualizar={() => {}} />)
  expect(screen.queryByRole('button', { name: 'Atualizar' })).toBeNull()
})

test('só atualiza quando a pessoa toca', async () => {
  const aoAtualizar = vi.fn()
  render(<AvisoAtualizacao visivel aoAtualizar={aoAtualizar} />)
  expect(aoAtualizar).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Atualizar' }))
  expect(aoAtualizar).toHaveBeenCalledTimes(1)
})
