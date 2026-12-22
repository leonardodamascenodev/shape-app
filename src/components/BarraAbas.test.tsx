import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { BarraAbas } from './BarraAbas'

afterEach(cleanup)

test('mostra as 5 abas, cada uma com seu endereço', () => {
  render(<BarraAbas ativa="hoje" />)
  const links = screen.getAllByRole('link')
  expect(links.map((l) => [l.textContent, l.getAttribute('href')])).toEqual([
    ['Hoje', '#/hoje'],
    ['Treino', '#/treino'],
    ['Dieta', '#/dieta'],
    ['Progresso', '#/progresso'],
    ['Coach', '#/coach'],
  ])
})

test('só a aba aberta fica marcada', () => {
  render(<BarraAbas ativa="dieta" />)
  const marcadas = screen.getAllByRole('link').filter((l) => l.getAttribute('aria-current') === 'page')
  expect(marcadas.map((l) => l.textContent)).toEqual(['Dieta'])
})
