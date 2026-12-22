import { expect, test } from 'vitest'
import type { TreinoFeito } from '../../db/tipos'
import { evolucao, marcas, vezes } from './evolucao'
import { gerarPlano } from './plano'
import type { Serie } from './series'

const ficha = gerarPlano({ experiencia: 'intermediario', minutos: 60, limitacoes: [] })[0]!
const feito = (dia: number, reps: string, feitas: Partial<Serie>[], exercicio = 'leg-press'): TreinoFeito => {
  const em = (i: number) => new Date(Date.UTC(2026, 0, dia, 12, i)).toISOString()
  return {
    data: `2026-01-${String(dia).padStart(2, '0')}`,
    feitoEm: em(0),
    treinoId: 'upper',
    ficha,
    sessao: {
      inicio: em(0),
      fim: em(9),
      esforco: null,
      nota: '',
      itens: [{ exercicio, nome: exercicio, series: 3, reps, descanso: 60, feitas: feitas.map((f, i) => ({ kg: 40, n: 10, em: em(i), ...f })) }],
    },
  }
}

test('faixas diferentes nunca dividem a linha; a mais recente vem primeiro', () => {
  const feitos = [feito(1, '8–10', [{}]), feito(3, '12–15', [{ kg: 25 }]), feito(5, '8–10', [{ kg: 45 }]), feito(7, '12–15', [{ kg: 30 }])]
  expect(evolucao(feitos, 'leg-press')).toEqual([
    { reps: '12–15', pontos: [{ data: '2026-01-03', kg: 25, n: 10 }, { data: '2026-01-07', kg: 30, n: 10 }] },
    { reps: '8–10', pontos: [{ data: '2026-01-01', kg: 40, n: 10 }, { data: '2026-01-05', kg: 45, n: 10 }] },
  ])
})

test('aquecimento e testes ficam fora; o teste que acertou a carga entra', () => {
  const feitos = [
    feito(1, '8–10', [{ kg: 20, aquecimento: true }, { kg: 100, aquecimento: true, teste: '0-1' }, { kg: 80, n: 8, teste: '2-3' }, { kg: 80, n: 9 }]),
    feito(2, '8–10', [{ kg: 200, aquecimento: true, teste: 'nao-cheguei' }]),
  ]
  expect(evolucao(feitos, 'leg-press')).toEqual([{ reps: '8–10', pontos: [{ data: '2026-01-01', kg: 80, n: 8.5 }] }])
  expect(vezes(feitos, 'leg-press')).toHaveLength(1)
  expect(marcas(feitos, 'leg-press')[0]!.serie.kg).toBe(80)
})

test('a média é só das séries com a carga de trabalho', () => {
  const [linha] = evolucao([feito(1, '8–10', [{ kg: 60, n: 4 }, { n: 10 }, { n: 8 }])], 'leg-press')
  expect(linha!.pontos).toEqual([{ data: '2026-01-01', kg: 40, n: 9 }])
})

test('recordes: carga, repetições e força, com a série real', () => {
  const feitos = [feito(1, '8–10', [{ kg: 60, n: 3 }, { kg: 50, n: 10 }]), feito(2, '12–15', [{ kg: 30, n: 15 }])]
  expect(marcas(feitos, 'leg-press').map((m) => [m.tipo, m.serie.kg, m.serie.n, m.data])).toEqual([
    ['carga', 60, 3, '2026-01-01'],
    ['reps', 30, 15, '2026-01-02'],
    ['1rm', 50, 10, '2026-01-01'],
  ])
})

test('sem carga: só tempo ou repetições; barra fixa sem peso extra não tem recorde de carga', () => {
  const prancha = [feito(1, '40–60 s', [{ kg: null, n: 45 }], 'prancha')]
  expect(evolucao(prancha, 'prancha')[0]!.pontos).toEqual([{ data: '2026-01-01', kg: null, n: 45 }])
  expect(marcas(prancha, 'prancha').map((m) => m.tipo)).toEqual(['tempo'])
  expect(marcas([feito(1, '6–10', [{ kg: 0, n: 7 }], 'barra-fixa')], 'barra-fixa').map((m) => m.tipo)).toEqual(['reps'])
  expect(marcas([], 'prancha')).toEqual([])
})
