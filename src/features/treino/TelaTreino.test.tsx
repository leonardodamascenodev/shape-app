import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { concluirOnboarding, lancarTreino, marcarFeito } from '../../db/acoes'
import { banco } from '../../db/banco'
import { pessoa } from '../../db/teste'
import { abrirApp, prepararApp, tocar } from '../../testes'

prepararApp()

const historico = async () =>
  within(await screen.findByRole('list', { name: 'Treinos feitos' })).getAllByRole('listitem').map((l) => l.textContent)
const proximo = async () => (await screen.findByText('Próximo')).closest('summary')!.textContent

test('mostra a fila com o próximo em destaque e o histórico do mais novo ao mais antigo', async () => {
  await concluirOnboarding(pessoa)
  await lancarTreino('upper', '2026-01-06')
  await marcarFeito('lower')
  abrirApp('#/treino')
  expect(await proximo()).toContain('Peito, ombro e tríceps')
  expect(document.querySelectorAll('summary')).toHaveLength(5)
  const [novo, antigo] = await historico()
  expect(novo).toMatch(/Inferiores.*quinta, 8 de janeiro.*18h42/)
  expect(antigo).toMatch(/Superiores.*terça, 6 de janeiro/)
  expect(antigo).not.toMatch(/\d+h\d+/)
})

test('sem treinos, diz como começar o histórico', async () => {
  await concluirOnboarding(pessoa)
  abrirApp('#/treino')
  await screen.findByText(/Nenhum treino marcado/)
})

test('marcar treino de outro dia: sugere pela fila da data, salva e a fila anda', async () => {
  await concluirOnboarding(pessoa)
  await lancarTreino('upper', '2026-01-05')
  abrirApp('#/treino')
  await userEvent.click(await screen.findByRole('link', { name: 'Marcar treino de outro dia' }))
  const dias = within(await screen.findByRole('group', { name: 'Que dia foi?' })).getAllByRole<HTMLButtonElement>('button')
  expect(dias).toHaveLength(7)
  expect(dias.map((d) => d.disabled)).toEqual([false, false, true, false, false, false, false])
  expect(dias[0]!.textContent).toMatch(/Ontem/)

  await userEvent.click(dias[4]!) // 3 de janeiro, antes do primeiro treino
  const treinos = within(screen.getByRole('group', { name: 'Qual treino você fez?' }))
  const marcado = () => treinos.getAllByRole('button').find((b) => b.getAttribute('aria-pressed') === 'true')!.textContent
  expect(marcado()).toMatch(/Superiores/)
  await userEvent.click(dias[0]!)
  expect(marcado()).toMatch(/Inferiores/)
  await userEvent.click(treinos.getByRole('button', { name: /Costas/ }))
  await tocar('Salvar treino')

  expect(await proximo()).toContain('Pernas e abdômen')
  expect((await historico())[0]).toMatch(/Costas e bíceps.*quarta, 7 de janeiro/)
  expect(await banco.treinosFeitos.get('2026-01-07')).toMatchObject({ treinoId: 'pull', feitoEm: null })
})

test('com os 7 dias ocupados, explica', async () => {
  await concluirOnboarding(pessoa)
  for (let d = 1; d <= 7; d++) await lancarTreino('upper', `2026-01-0${d}`)
  abrirApp('#/treino/outro-dia')
  await screen.findByText(/já têm treino/)
  expect(screen.queryByRole('button', { name: 'Salvar treino' })).toBeNull()
})

test('apagar pede confirmação e a fila volta', async () => {
  await concluirOnboarding(pessoa)
  await marcarFeito('upper')
  abrirApp('#/treino')
  expect(await proximo()).toContain('Inferiores')
  await tocar(/^Apagar treino de/)
  expect(await banco.treinosFeitos.count()).toBe(1)
  await tocar('Apagar')
  await waitFor(async () => expect(await proximo()).toContain('Superiores'))
  expect(await banco.treinosFeitos.count()).toBe(0)
})
