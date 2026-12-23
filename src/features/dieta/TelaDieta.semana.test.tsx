import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { banco } from '../../db/banco'
import { abrirApp, escrever, tocar } from '../../testes'
import { cartao, comDieta, HOJE, prepararDieta, texto } from './testeTelas'

prepararDieta()

test('Hoje: próxima refeição com "Comi", e "Estou sem treinar" muda metas e porções', async () => {
  await comDieta()
  abrirApp()
  ;(await cartao()).getByText(/Jantar/)
  const antes = (await banco.cardapio.get(HOJE))!.alvo.kcal
  await tocar('Estou sem treinar')
  await tocar(/^Quase todo sentado/)
  await tocar('Ajustar as metas')
  await screen.findByText(/Sem treinar desde 08\/01/)
  await waitFor(async () => expect((await banco.cardapio.get(HOJE))!.alvo.kcal).toBeLessThan(antes))
  await tocar('Voltei a treinar')
  await screen.findByRole('button', { name: 'Estou sem treinar' })
  await waitFor(async () => expect((await banco.cardapio.get(HOJE))!.alvo.kcal).toBe(antes))
})

test('na data de volta, o app pergunta; "Ainda não" adia', async () => {
  await comDieta()
  await banco.perfil.update('eu', { pausa: { desde: '2026-01-01', volta: '2026-01-08', movimento: 'anda' } })
  abrirApp()
  await screen.findByText(/Voltou a treinar\?/)
  await tocar('Ainda não')
  await screen.findByText(/Pergunto de novo em 15\/01/)
})

test('dia que passou: sem registro não vira zero', async () => {
  await comDieta()
  abrirApp('#/dieta/semana')
  const ontem = await screen.findByRole('link', { name: /quarta, 7 de janeiro/ })
  expect(ontem.textContent).toMatch(/Sem registro/)
  expect(ontem.textContent).not.toMatch(/kcal/)
  await userEvent.click(ontem)
  await screen.findByText('Sem registro neste dia.')
})

test('macarrão pesado já cozido', async () => {
  await comDieta()
  vi.setSystemTime(new Date(2026, 0, 8, 9))
  const dia = (await banco.cardapio.get(HOJE))!
  const { montarRefeicao } = await import('./semana')
  const { prepararPrato, PRATO } = await import('./pratos')
  const pronto = prepararPrato(PRATO.get('bolonhesa')!, { restricoes: [], naoComo: [] })!
  const nova = montarRefeicao('almoco', pronto, pronto.itens.map((i) => (i.id === 'macarrao' ? 80 : i.g)))
  await banco.cardapio.put({ ...dia, refeicoes: dia.refeicoes.map((r) => (r.slot === 'almoco' ? nova : r)) })
  abrirApp(`#/dieta/refeicao/${HOJE}/almoco`)
  await tocar('Pesar macarrão já cozido')
  await escrever(/^Peso cru/, '500')
  await escrever(/^Peso de tudo/, '1200')
  await tocar('Usar o peso cozido')
  const lista = await screen.findByRole('list', { name: 'Alimentos' })
  await waitFor(() => expect(lista.textContent).toMatch(/190g.*macarrão já cozido/))
  await tocar('Comi')
  await waitFor(async () => expect((await banco.refeicoes.toArray())[0]!.itens[0]).toMatchObject({ g: 80 }))
})

test('o que foi cozinhado ontem aparece como pronto, e não como panela de hoje', async () => {
  await comDieta()
  const { cozinhar } = await import('./cozinhar')
  const panela = cozinhar(await banco.cardapio.orderBy('data').toArray()).find((p) => p.tipo === 'preparo' && p.dia === HOJE && p.usos.some((u) => u.data > '2026-01-08'))!
  vi.setSystemTime(new Date(2026, 0, 9, 9))
  abrirApp('#/dieta/cozinhar')
  const prontas = within(await screen.findByRole('region', { name: 'Já cozinhado' }))
  prontas.getByText(panela.nome)
  expect(texto().split(panela.nome)).toHaveLength(2)
})

test('a ceia depois da meia-noite: dá para marcar no dia que passou', async () => {
  await comDieta()
  vi.setSystemTime(new Date(2026, 0, 9, 0, 20))
  abrirApp(`#/dieta/dia/${HOJE}`)
  await tocar('Comi: Ceia')
  await waitFor(async () => expect(await banco.refeicoes.get(`${HOJE}:ceia`)).toMatchObject({ origem: 'plano', data: HOJE }))
})
