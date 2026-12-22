import { act, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { concluirOnboarding } from '../../db/acoes'
import { banco } from '../../db/banco'
import { iniciarTreino, mudarSessao } from '../../db/sessao'
import { pessoa } from '../../db/teste'
import { abrirApp, prepararApp, tocar } from '../../testes'
import { EXERCICIOS } from '../treino/exercicios'
import { concluir, registrar } from '../treino/sessao'

prepararApp()
beforeEach(async () => {
  await concluirOnboarding(pessoa)
  await banco.guias.bulkPut(Object.keys(EXERCICIOS).map((exercicio) => ({ exercicio, visto: true as const })))
})

const passar = (segundos: number) => vi.setSystemTime(Date.now() + segundos * 1000)
const botaoAtualizar = () => screen.queryByRole('button', { name: 'Atualizar' })
/** Com treino vivo, o app abre no treino; daqui a pessoa vai para outra tela. */
const irPara = (hash: string) => act(() => void (window.location.hash = hash))
const tituloDe = (name: string | RegExp) => screen.findByRole('heading', { name, level: 1 })

test('mostra a versão instalada e o resultado da busca', async () => {
  vi.stubGlobal('registroSW', { installing: null, waiting: null, update: async () => {} })
  abrirApp('#/ajustes')
  await screen.findByText('07/01/2026 às 19h05')
  await tocar('Procurar atualização')
  await screen.findByText('Você já está na versão mais nova.')
})

test('sem internet, diz e deixa procurar de novo', async () => {
  vi.stubGlobal('registroSW', { installing: null, waiting: null, update: () => Promise.reject(new TypeError('offline')) })
  abrirApp('#/ajustes')
  await tocar('Procurar atualização')
  await screen.findByText(/^Sem internet/)
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Procurar atualização' }).disabled).toBe(false)
})

test('versão pronta sem treino: um "Atualizar" só em Ajustes', async () => {
  vi.stubGlobal('versaoNova', true)
  abrirApp('#/ajustes')
  await screen.findByText('Versão nova pronta.')
  expect(screen.getAllByRole('button', { name: 'Atualizar' })).toHaveLength(1)
})

test('com treino em andamento, o aviso fica só em Ajustes; parado há 3 horas, volta a Hoje', async () => {
  vi.stubGlobal('versaoNova', true)
  await iniciarTreino('upper')
  await mudarSessao((s) => registrar(concluir(s, new Date()), { kg: 60, n: 8 }))
  abrirApp()
  await screen.findByRole('timer')
  expect(botaoAtualizar()).toBeNull()
  irPara('#/ajustes')
  await screen.findByText('Versão nova pronta.')
  irPara('#/hoje')
  await tituloDe(/^Bora/)
  expect(botaoAtualizar()).toBeNull()
  passar(3 * 3600)
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  await screen.findByText('Tem versão nova do Shape.')
  irPara('#/dieta')
  await waitFor(() => expect(botaoAtualizar()).toBeNull())
})

test('atualizar em Ajustes não perde séries, descanso nem teste de carga', async () => {
  vi.stubGlobal('versaoNova', true)
  await iniciarTreino('upper')
  let app = abrirApp()
  // O recarregamento que a versão nova provoca.
  vi.stubGlobal('aoAtualizar', () => {
    app.unmount()
    app = abrirApp(window.location.hash)
  })
  const atualizar = async () => {
    const antes = await Promise.all(banco.tables.map((t) => t.toArray()))
    irPara('#/ajustes')
    await tituloDe('Ajustes')
    await tocar('Atualizar')
    expect(await Promise.all(banco.tables.map((t) => t.toArray()))).toEqual(antes)
  }

  // Teste de carga feito, à espera da resposta, com o descanso correndo.
  await screen.findByText('Teste de carga 1')
  await tocar('Concluí a série')
  await screen.findByRole('button', { name: '6 ou mais' })
  passar(20)
  await atualizar()
  await tocar('2–3')
  const { itens, descanso } = (await banco.emAndamento.get('eu'))!
  expect(itens[0]!.feitas).toMatchObject([{ kg: 20, n: 6 }])
  expect(descanso).toBeTruthy()
  const restante = (await screen.findByRole('timer')).textContent

  await atualizar()
  expect((await screen.findByRole('timer')).textContent).toBe(restante)
})
