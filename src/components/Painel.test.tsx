import { fireEvent, render, screen } from '@testing-library/react'
import { LazyMotion, domAnimation } from 'motion/react'
import { useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Painel, TOQUE_DUPLO } from './Painel'

const normal = TOQUE_DUPLO.ms
beforeEach(() => {
  TOQUE_DUPLO.ms = 400
  vi.useFakeTimers()
})
afterEach(() => {
  TOQUE_DUPLO.ms = normal
  vi.useRealTimers()
})

function Exemplo({ aoTocarAtras }: { aoTocarAtras: () => void }) {
  const [aberto, setAberto] = useState(true)
  return (
    <LazyMotion features={domAnimation}>
      <button onClick={aoTocarAtras}>Aba</button>
      {aberto && (
        <Painel titulo="Leg press" aoFechar={() => setAberto(false)}>
          <button onClick={() => setAberto(false)}>Remover</button>
        </Painel>
      )}
    </LazyMotion>
  )
}

test('o segundo toque de um toque duplo que fecha o painel não aciona o que está atrás', () => {
  const atras = vi.fn()
  render(<Exemplo aoTocarAtras={atras} />)
  fireEvent.click(screen.getByText('Remover'), { clientX: 200, clientY: 780 })
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.click(screen.getByText('Aba'), { clientX: 204, clientY: 778 })
  expect(atras).not.toHaveBeenCalled()
  // Em outro ponto, o toque é de propósito.
  fireEvent.click(screen.getByText('Aba'), { clientX: 40, clientY: 780 })
  expect(atras).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(400)
  fireEvent.click(screen.getByText('Aba'), { clientX: 200, clientY: 780 })
  expect(atras).toHaveBeenCalledTimes(2)
})

test('fechou e abriu outro painel: o toque nele vale, mesmo no mesmo ponto', () => {
  const dentro = vi.fn()
  function Dois() {
    const [qual, setQual] = useState(1)
    return (
      <LazyMotion features={domAnimation}>
        <Painel key={qual} titulo={`Painel ${qual}`} aoFechar={() => {}}>
          <button onClick={() => (qual === 1 ? setQual(2) : dentro())}>Próximo</button>
        </Painel>
      </LazyMotion>
    )
  }
  render(<Dois />)
  fireEvent.click(screen.getByText('Próximo'), { clientX: 200, clientY: 780 })
  screen.getByRole('dialog', { name: 'Painel 2' })
  fireEvent.click(screen.getByText('Próximo'), { clientX: 200, clientY: 780 })
  expect(dentro).toHaveBeenCalledTimes(1)
})
