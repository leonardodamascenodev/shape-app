import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { Arrastar } from './Arrastar'

const agir = vi.fn()
afterEach(() => {
  cleanup()
  agir.mockClear()
})

/** Trilho de 340 px e botão de 72: 260 px de curso útil, com 4 px de folga de cada lado. */
function montar(desativado = false) {
  render(<Arrastar rotulo="Concluí a série" aoConcluir={agir} desativado={desativado} />)
  const trilho = screen.getByTestId('trilho')
  Object.defineProperty(trilho, 'offsetWidth', { value: 340 })
  return screen.getByTestId('puxador')
}
const arrastar = (alvo: Element, dx: number, { dy = 0, fim = 'pointerUp' as 'pointerUp' | 'pointerCancel' } = {}) => {
  fireEvent.pointerDown(alvo, { pointerId: 1, clientX: 40, clientY: 0, button: 0 })
  fireEvent.pointerMove(alvo, { pointerId: 1, clientX: 40 + dx, clientY: dy })
  fireEvent[fim](alvo, { pointerId: 1, clientX: 40 + dx, clientY: dy })
}

test('arrastar até o fim age uma vez', () => {
  arrastar(montar(), 250)
  expect(agir).toHaveBeenCalledTimes(1)
})

test.each<[string, (alvo: Element) => void]>([
  ['toque simples', (a) => arrastar(a, 0)],
  ['arraste até 60%', (a) => arrastar(a, 156)],
  ['arraste cancelado pelo sistema', (a) => arrastar(a, 250, { fim: 'pointerCancel' })],
  ['arraste torto', (a) => arrastar(a, 250, { dy: 120 })],
  ['toque no trilho, longe do botão', () => fireEvent.pointerDown(screen.getByTestId('trilho'), { pointerId: 1, clientX: 320 })],
  ['segundo dedo', (a) => {
    fireEvent.pointerDown(a, { pointerId: 1, clientX: 40, button: 0 })
    fireEvent.pointerMove(a, { pointerId: 2, clientX: 300 })
    fireEvent.pointerUp(a, { pointerId: 2, clientX: 300 })
  }],
])('%s não age', (_nome, gesto) => {
  gesto(montar())
  expect(agir).not.toHaveBeenCalled()
})

test('teclado e leitor de tela usam um botão comum', async () => {
  montar()
  await userEvent.click(screen.getByRole('button', { name: 'Concluí a série' }))
  expect(agir).toHaveBeenCalledTimes(1)
})

test('desativado não age', () => {
  arrastar(montar(true), 250)
  expect(agir).not.toHaveBeenCalled()
})

test('se o fim de um arraste se perder, o próximo ainda funciona', () => {
  const puxador = montar()
  // O jsdom só conhece o ponteiro 1; no iPhone, cada toque tem um número novo.
  puxador.setPointerCapture = () => {}
  // O sistema tomou o toque e o navegador não avisou.
  fireEvent.pointerDown(puxador, { pointerId: 1, clientX: 40, button: 0, isPrimary: true })
  fireEvent.pointerMove(puxador, { pointerId: 1, clientX: 120 })
  fireEvent.pointerDown(puxador, { pointerId: 2, clientX: 40, button: 0, isPrimary: true })
  fireEvent.pointerMove(puxador, { pointerId: 2, clientX: 290 })
  fireEvent.pointerUp(puxador, { pointerId: 2, clientX: 290 })
  expect(agir).toHaveBeenCalledTimes(1)
})

test('um segundo dedo no puxador não toma o arraste do primeiro', () => {
  const puxador = montar()
  fireEvent.pointerDown(puxador, { pointerId: 1, clientX: 40, button: 0, isPrimary: true })
  fireEvent.pointerDown(puxador, { pointerId: 2, clientX: 60, button: 0, isPrimary: false })
  fireEvent.pointerUp(puxador, { pointerId: 2, clientX: 320 })
  expect(agir).not.toHaveBeenCalled()
  fireEvent.pointerUp(puxador, { pointerId: 1, clientX: 290 })
  expect(agir).toHaveBeenCalledTimes(1)
})
