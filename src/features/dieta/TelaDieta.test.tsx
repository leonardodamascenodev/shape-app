import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { banco } from '../../db/banco'
import { abrirApp, tocar } from '../../testes'
import { macrosDaRefeicao } from './semana'
import { cartao, comDieta, doDia, painel, prepararDieta, texto } from './testeTelas'

prepararDieta()

test('as perguntas, uma vez: com remédio, pede a confirmação antes de seguir', async () => {
  abrirApp('#/dieta')
  await tocar('Começar')
  await screen.findByRole('heading', { level: 1, name: 'Quantas refeições por dia?' })
  await tocar('4 refeições')
  await tocar(/^Continuar/)
  await tocar('Leite ou lactose')
  await tocar(/^Continuar/)
  await tocar('Beterraba')
  await tocar(/^Continuar/)
  await tocar('Remédio de uso contínuo')
  await screen.findByText(/falar com nutricionista/)
  await tocar(/^Continuar/)
  expect((await screen.findByRole('alert')).textContent).toMatch(/Confirme/)
  await tocar(/^Entendi/)
  await tocar(/^Continuar/)
  await tocar(/^Outra pessoa cozinha/)
  for (let i = 0; i < 3; i++) await tocar(/^Continuar/)
  await tocar('Montar meu cardápio')
  await screen.findByRole('heading', { level: 1, name: 'Dieta' })
  await cartao()
  expect(await banco.dieta.get('eu')).toMatchObject({ quantas: 4, restricoes: ['leite'], naoComo: ['beterraba'], saude: ['remedio'], cozinha: 'outra', modo: 'marmita' })
  expect(texto()).toMatch(/não sabe de traços/)
  expect(texto()).toMatch(/Não substitui nutricionista/)
})

test('"Comi" soma só o que foi marcado, e desfazer volta', async () => {
  await comDieta()
  abrirApp('#/dieta')
  // 18h42: a vez é do jantar. O que passou fica na lista, sem cobrança.
  ;(await cartao()).getByText(/Jantar, às 19h30/)
  screen.getByText('Sem registro ainda.')
  const jantar = macrosDaRefeicao(await doDia('jantar'))
  await tocar('Comi')
  await screen.findByText('Soma só o que você marcou.')
  const total = screen.getByRole('region', { name: 'Total de hoje' })
  await waitFor(() => expect(total.textContent).toContain(`${Math.round(jantar.kcal).toLocaleString('pt-BR')} de`))
  expect(await banco.refeicoes.count()).toBe(1)
  // Passa a pausa contra toque duplo.
  vi.setSystemTime(Date.now() + 1000)
  await userEvent.click(screen.getByRole('link', { name: /^Jantar/ }))
  await tocar('Desfazer')
  await screen.findByRole('button', { name: 'Comi' })
  expect(await banco.refeicoes.count()).toBe(0)
})

test('toque duplo em "Comi" não registra a refeição seguinte', async () => {
  await comDieta()
  abrirApp('#/dieta')
  await cartao()
  const botao = screen.getByRole('button', { name: 'Comi' })
  fireEvent.click(botao)
  fireEvent.click(botao)
  await waitFor(async () => expect(await banco.refeicoes.count()).toBe(1))
  // A ceia já está sob o dedo.
  ;(await cartao()).getByText(/Ceia/)
  fireEvent.click(screen.getByRole('button', { name: 'Comi' }))
  await new Promise((r) => setTimeout(r, 50))
  expect(await banco.refeicoes.count()).toBe(1)
})

test('trocar a refeição só desta vez', async () => {
  await comDieta()
  abrirApp('#/dieta')
  await cartao()
  const antes = await doDia('jantar')
  await tocar('Trocar')
  const p = await painel()
  const opcoes = p.getAllByRole('button').filter((b) => /kcal|Mesma energia/.test(b.textContent!))
  expect(opcoes.length).toBeGreaterThan(3)
  await userEvent.click(opcoes[0]!)
  await tocar('Só desta vez')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect((await doDia('jantar')).prato).not.toBe(antes.prato)
  expect((await banco.dieta.get('eu'))!.trocasDeRefeicao).toEqual({})
})
