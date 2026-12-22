import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { concluirOnboarding } from '../../db/acoes'
import { banco } from '../../db/banco'
import { pessoa } from '../../db/teste'
import { abrirApp, prepararApp, tocar } from '../../testes'

prepararApp()
beforeEach(async () => {
  await concluirOnboarding(pessoa)
})
const titulo = (nome: string) => screen.findByRole('heading', { name: nome })
const cartao = () => screen.queryByRole('region', { name: 'Guia do iniciante' })
const visto = async () => (await banco.config.get('eu'))!.guiaIniciante

test('quem já usava vê o cartão em Hoje; abrir o guia conta como visto', async () => {
  abrirApp()
  const c = within(await screen.findByRole('region', { name: 'Guia do iniciante' }))
  await userEvent.click(c.getByRole('link', { name: 'Abrir o guia' }))
  await titulo('Como escolher a carga')
  await waitFor(async () => expect(await visto()).toBe(true))
  await userEvent.click(screen.getAllByRole('link', { name: 'Hoje' })[0]!)
  await titulo(`Bora, ${pessoa.nome}`)
  await waitFor(() => expect(cartao()).toBeNull())
  await screen.findByRole('link', { name: 'Guia do iniciante' })
})

test('"Agora não" dispensa o cartão, e o atalho fica', async () => {
  abrirApp()
  const c = within(await screen.findByRole('region', { name: 'Guia do iniciante' }))
  await userEvent.click(c.getByRole('button', { name: 'Agora não' }))
  await waitFor(() => expect(cartao()).toBeNull())
  await screen.findByRole('link', { name: 'Guia do iniciante' })
})

test('são 6 cards curtos, um por vez, e o último volta para onde a pessoa estava', async () => {
  abrirApp('#/ajustes/guia')
  for (const t of ['Como escolher a carga', 'Repetições sobrando', 'Quando subir a carga', 'Respiração', 'Regras da academia', 'Vergonha de treinar']) {
    await titulo(t)
    expect(within(screen.getByRole('main')).getAllByRole('listitem').length).toBeLessThanOrEqual(3)
    if (t !== 'Vergonha de treinar') await tocar('Próximo')
  }
  await tocar('Voltar um card')
  await titulo('Regras da academia')
  await tocar('Próximo')
  await tocar('Pronto')
  await titulo('Ajustes')
})

test('usa o número da ficha da pessoa e a regra do "Hora de subir"', async () => {
  await concluirOnboarding({ ...pessoa, experiencia: 'iniciante' })
  abrirApp('#/hoje/guia')
  await titulo('Como escolher a carga')
  await tocar('Próximo')
  screen.getByText('Sua ficha: pare com 3 sobrando')
  screen.getByText(/Costuma sobrar mais do que parece/)
  await tocar('Próximo')
  screen.getByText(/topo da faixa em todas as séries/)
  screen.getByText(/Hora de subir/)
  screen.getByText(/não precisa ir até o limite/)
  screen.getByText(/pino ou polia/)
})

test('em Ajustes há um atalho', async () => {
  abrirApp('#/ajustes')
  await userEvent.click(await screen.findByRole('link', { name: /Guia do iniciante/ }))
  await titulo('Como escolher a carga')
})
