import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { concluirOnboarding } from './db/acoes'
import { banco } from './db/banco'
import { pessoa } from './db/teste'
import { abrirApp, prepararApp, tocar } from './testes'

prepararApp()

test('com perfil, troca de aba e volta ao topo', async () => {
  await concluirOnboarding(pessoa)
  abrirApp()
  await screen.findByRole('link', { name: 'Hoje', current: 'page' })
  await userEvent.click(screen.getByRole('link', { name: 'Dieta' }))
  await screen.findByRole('heading', { level: 1, name: 'Dieta' })
  expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0)
})

test('sem perfil, abre o onboarding, sem as abas', async () => {
  abrirApp()
  await screen.findByRole('button', { name: 'Começar' })
  expect(screen.queryByRole('navigation')).toBeNull()
})

test('se o banco não abrir, explica em vez de mostrar o onboarding', async () => {
  vi.spyOn(banco.perfil, 'get').mockRejectedValue(new Error('bloqueado'))
  abrirApp()
  await screen.findByText(/não conseguiu abrir seus dados/)
  expect(screen.queryByRole('button', { name: 'Começar' })).toBeNull()
})

test('o aviso de versão nova espera quem está respondendo', async () => {
  vi.stubGlobal('versaoNova', true)
  abrirApp()
  await screen.findByRole('button', { name: 'Atualizar' })
  await tocar('Começar')
  expect(screen.queryByRole('button', { name: 'Atualizar' })).toBeNull()
})
