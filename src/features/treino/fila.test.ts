import { expect, test } from 'vitest'
import { diasParaLancar, proximoTreino } from './fila'

const plano = ['upper', 'lower', 'push', 'pull', 'legs'].map((id) => ({ id }))
const feito = (data: string, treinoId: string) => ({ data, treinoId })

test('sem histórico, começa pelo primeiro', () => {
  expect(proximoTreino(plano, []).id).toBe('upper')
})

test('depois do último, volta ao primeiro', () => {
  expect(proximoTreino(plano, [feito('2026-01-05', 'legs')]).id).toBe('upper')
})

test('vale a data do treino, não a ordem do registro', () => {
  expect(proximoTreino(plano, [feito('2026-01-08', 'lower'), feito('2026-01-06', 'upper')]).id).toBe('push')
})

test('lançar um dia antigo não mexe na fila; lançar o mais novo mexe', () => {
  const feitos = [feito('2026-01-08', 'lower')]
  expect(proximoTreino(plano, [...feitos, feito('2026-01-06', 'pull')]).id).toBe('push')
  expect(proximoTreino(plano, [...feitos, feito('2026-01-09', 'push')]).id).toBe('pull')
})

test('antesDe mostra o que vinha na fila naquela data', () => {
  const feitos = [feito('2026-01-04', 'upper'), feito('2026-01-08', 'pull')]
  expect(proximoTreino(plano, feitos, '2026-01-06').id).toBe('lower')
  expect(proximoTreino(plano, feitos, '2026-01-04').id).toBe('upper')
})

test('oferece de ontem até 7 dias atrás e marca os ocupados', () => {
  const dias = diasParaLancar('2026-01-08', [{ data: '2026-01-05' }, { data: '2026-01-08' }])
  expect(dias.map((d) => d.data)).toEqual([
    '2026-01-07', '2026-01-06', '2026-01-05', '2026-01-04', '2026-01-03', '2026-01-02', '2026-01-01',
  ])
  expect(dias.filter((d) => d.ocupado).map((d) => d.data)).toEqual(['2026-01-05'])
})
