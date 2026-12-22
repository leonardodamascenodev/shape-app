import { expect, test } from 'vitest'
import type { TreinoFeito } from '../../db/tipos'
import { faixa, meta, pedeTroca, recorde, serieDeAquecimento, sugerir, vezesAnteriores, volume, type ItemSessao, type Serie } from './cargas'
import { motivoDaCarga, textoCarga } from './textos'

const em = '2026-01-08T20:00:00.000Z'
const serie = (kg: number | null, n: number, aquecimento?: true): Serie => ({ kg, n, em, ...(aquecimento && { aquecimento }) })
const item = (exercicio: string, series: number, reps: string, ...feitas: Serie[]): ItemSessao => ({
  exercicio,
  nome: exercicio,
  series,
  reps,
  descanso: 60,
  feitas,
})
const supino = (kg: number, ...reps: number[]) => item('supino-reto', 4, '6–8', ...reps.map((n) => serie(kg, n)))

test('faixa de repetições', () => {
  expect(faixa('6–8')).toEqual({ min: 6, max: 8, segundos: false })
  expect(faixa('12')).toEqual({ min: 12, max: 12, segundos: false })
  expect(faixa('40–60 s')).toEqual({ min: 40, max: 60, segundos: true })
})

test.each<[string, ItemSessao, ItemSessao[], number | null, string]>([
  ['nunca fez', supino(0), [], null, 'primeira'],
  ['topo em todas', supino(0), [supino(60, 8, 8, 8, 8)], 62.5, 'subir'],
  ['passou do topo', supino(0), [supino(60, 9, 8, 8, 8)], 62.5, 'subir'],
  ['faltou uma repetição', supino(0), [supino(60, 8, 8, 8, 7)], 60, 'manter'],
  ['faltou uma série', supino(0), [supino(60, 8, 8, 8)], 60, 'manter'],
  ['cargas diferentes', supino(0), [item('supino-reto', 2, '6–8', serie(60, 8), serie(62.5, 8))], 62.5, 'manter'],
  ['halter sobe 2', item('rosca-martelo', 2, '10–12'), [item('rosca-martelo', 2, '10–12', serie(20, 12), serie(20, 12))], 22, 'subir'],
  ['pino sobe 5', item('mesa-flexora', 1, '10–12'), [item('mesa-flexora', 1, '10–12', serie(50, 12))], 55, 'subir'],
  ['anilhas sobem 2,5', item('leg-press', 1, '10–12'), [item('leg-press', 1, '10–12', serie(50, 12))], 52.5, 'subir'],
  ['degrau acima de 10% pede 2 a mais', item('mesa-flexora', 1, '10–12'), [item('mesa-flexora', 1, '10–12', serie(20, 13))], 20, 'esticar'],
  ['com 2 a mais, sobe', item('mesa-flexora', 1, '10–12'), [item('mesa-flexora', 1, '10–12', serie(20, 14))], 25, 'subir'],
  ['degrau pequeno demais sobe dois', item('leg-press', 1, '10–12'), [item('leg-press', 1, '10–12', serie(150, 12))], 155, 'subir'],
  ['barra livre não desce abaixo da barra', supino(0), Array(3).fill(supino(20, 5, 5, 5, 5)), 20, 'manter'],
  ['2 treinos abaixo', supino(0), [supino(60, 5, 5, 5, 5), supino(60, 5, 5, 5, 5)], 60, 'manter'],
  ['3 treinos abaixo', supino(0), Array(3).fill(supino(60, 6, 6, 5, 5)), 55, 'descer'],
  ['3 abaixo com cargas diferentes', supino(0), [supino(60, 5), supino(57.5, 5), supino(60, 5)], 60, 'manter'],
  ['carga leve desce ao menos um passo', item('rosca-martelo', 1, '10–12'), Array(3).fill(item('rosca-martelo', 1, '10–12', serie(3, 8))), 2, 'descer'],
  ['não desce a zero', item('rosca-martelo', 1, '10–12'), Array(3).fill(item('rosca-martelo', 1, '10–12', serie(1, 8))), 1, 'manter'],
  ['Smith desce até só a barra', item('stiff-smith', 1, '8–10'), Array(3).fill(item('stiff-smith', 1, '8–10', serie(2.5, 6))), 0, 'descer'],
  ['Smith só com a barra não desce mais', item('stiff-smith', 1, '8–10'), Array(3).fill(item('stiff-smith', 1, '8–10', serie(0, 6))), 0, 'manter'],
  ['barra fixa desce até o peso do corpo', item('barra-fixa', 1, '6–10'), Array(3).fill(item('barra-fixa', 1, '6–10', serie(2.5, 4))), 0, 'descer'],
  ['prancha não tem carga', item('prancha', 1, '40–60 s'), [item('prancha', 1, '40–60 s', serie(null, 60))], null, 'manter'],
  ['barra fixa ganha peso extra', item('barra-fixa', 1, '6–10'), [item('barra-fixa', 1, '6–10', serie(0, 10))], 2.5, 'subir'],
])('sugestão: %s', (_nome, alvo, anteriores, kg, motivo) => {
  expect(sugerir(alvo, anteriores)).toEqual({ kg, motivo })
})

test('dias com faixas diferentes não se misturam', () => {
  const vez = (reps: string, kg: number, n: number) => item('supino-maquina', 1, reps, serie(kg, n))
  // 60 × 7 está dentro de 6–8: não é queda no dia de 8–10.
  const tres = [vez('6–8', 60, 7), vez('8–10', 60, 7), vez('6–8', 60, 7)]
  expect(sugerir(item('supino-maquina', 1, '8–10'), tres)).toEqual({ kg: 60, motivo: 'manter' })
  // 60 × 8 é o mínimo de 8–10, não o topo de 6–8.
  expect(sugerir(item('supino-maquina', 1, '6–8'), [vez('8–10', 60, 8)])).toEqual({ kg: 60, motivo: 'manter' })
  // Cada dia segue a própria progressão.
  expect(sugerir(item('supino-maquina', 1, '8–10'), [vez('6–8', 70, 8), vez('8–10', 60, 10)])).toEqual({ kg: 65, motivo: 'subir' })
  expect(meta(item('supino-maquina', 1, '8–10'), [vez('6–8', 70, 7), vez('8–10', 60, 9)])).toEqual({ kg: 60, n: 10 })
})

test('série extra não conta entre as previstas', () => {
  expect(sugerir(supino(0), [{ ...supino(60, 8, 8, 8, 8, 5), extras: 1 }]).motivo).toBe('subir')
})

test('usa as últimas vezes do exercício, em qualquer treino, sem aquecimento nem itens vazios', () => {
  const feito = (data: string, ...itens: ItemSessao[]) =>
    ({ data, sessao: { inicio: em, fim: em, itens, esforco: null, nota: '' } }) as unknown as TreinoFeito
  const anteriores = vezesAnteriores(
    [
      feito('2026-01-02', supino(55, 8)),
      feito('2026-01-09', supino(0)),
      feito('2026-01-06', supino(60, 7)),
      { data: '2026-01-07' } as TreinoFeito,
      feito('2026-01-08', item('supino-reto', 4, '6–8', serie(30, 8, true))),
    ],
    'supino-reto',
  )
  expect(anteriores.map((i) => i.feitas[0]!.kg)).toEqual([60, 55])
})

test('meta: +1 em cada série abaixo do topo, e mínimo quando a carga muda', () => {
  const antes = supino(60, 8, 7, 7, 6)
  const metas = (historico: ItemSessao[]) => [0, 1, 2, 3].map((i) => meta(supino(60, ...metasAte(historico, i)), historico).n)
  const metasAte = (historico: ItemSessao[], i: number): number[] => {
    const feitas: number[] = []
    while (feitas.length < i) feitas.push(meta(supino(60, ...feitas), historico).n)
    return feitas
  }
  expect(metas([antes])).toEqual([8, 8, 8, 7])
  expect(meta(supino(0), [supino(60, 8, 8, 8, 8)])).toEqual({ kg: 62.5, n: 6 })
  expect(meta(supino(0), Array(3).fill(supino(60, 5, 5, 5, 5)))).toEqual({ kg: 55, n: 6 })
  expect(meta(supino(0), [])).toEqual({ kg: null, n: 6 })
  expect(meta(item('supino-reto', 4, '6–8', serie(30, 8, true)), [antes])).toEqual({ kg: 60, n: 8 })
})

test('meta corrigida: as próximas séries acompanham', () => {
  const antes = [supino(60, 7, 7, 7, 7)]
  expect(meta(supino(60, 8), antes)).toEqual({ kg: 60, n: 8 })
  expect(meta(supino(60, 6), antes)).toEqual({ kg: 60, n: 6 }) // fez menos
  expect(meta(supino(60, 6, 6), antes)).toEqual({ kg: 60, n: 6 })
  expect(meta(supino(60, 9), antes)).toEqual({ kg: 60, n: 8 }) // fez mais: a próxima não aumenta
  expect(meta(supino(55, 7), antes)).toEqual({ kg: 55, n: 7 }) // mudou a carga
  expect(motivoDaCarga(supino(60, 6), antes)).toMatch(/fez menos que a meta/)
  expect(motivoDaCarga(supino(55, 7), antes)).toMatch(/mudou a carga/)
})

test('carga baixa: 2 repetições além do topo em todas, +1 por treino', () => {
  const flexora = (kg: number, ...reps: number[]) => item('mesa-flexora', 2, '10–12', ...reps.map((n) => serie(kg, n)))
  expect(meta(flexora(0), [flexora(20, 12, 11)])).toEqual({ kg: 20, n: 12 })
  expect(meta(flexora(0), [flexora(20, 12, 12)])).toEqual({ kg: 20, n: 13 })
  expect(meta(flexora(0), [flexora(20, 13, 13)])).toEqual({ kg: 20, n: 14 })
  expect(meta(flexora(0), [flexora(20, 14, 14)])).toEqual({ kg: 25, n: 10 })
  // Com o degrau do aparelho anotado, 10% bastam.
  expect(meta(flexora(0), [flexora(20, 12, 12)], { degrau: 2 })).toEqual({ kg: 22, n: 10 })
  expect(motivoDaCarga(flexora(0), [flexora(20, 12, 12)])).toMatch(/25 kg, é 25% a mais.*14/)
})

test('"Não deu" repete sem +1, dentro da faixa ou acima dela', () => {
  const nao = (...reps: number[]) => ({ ...supino(60, ...reps), feitas: reps.map((n, i) => ({ ...serie(60, n), ...(i === 3 && { tecnica: 'nao' as const }) })) })
  expect(meta(supino(0), [nao(7, 7, 7, 7)])).toEqual({ kg: 60, n: 7 })
  expect(meta(supino(0), [nao(8, 8, 8, 8)])).toEqual({ kg: 60, n: 8 })
})

test('prancha sobe 5 segundos, até o topo; outra faixa começa no mínimo', () => {
  const prancha = (...s: number[]) => item('prancha', 1, '40–60 s', ...s.map((n) => serie(null, n)))
  expect(meta(prancha(), [])).toEqual({ kg: null, n: 40 })
  expect(meta(prancha(), [prancha(45)])).toEqual({ kg: null, n: 50 })
  expect(meta(prancha(), [prancha(57)])).toEqual({ kg: null, n: 60 })
  expect(meta(prancha(), [prancha(60)])).toEqual({ kg: null, n: 60 })
  expect(meta(item('supino-reto', 4, '8–10'), [supino(60, 7)])).toEqual({ kg: 60, n: 8 })
})

test('barra fixa começa no peso do corpo e pede troca se não chegar ao mínimo', () => {
  const barra = (...f: Serie[]) => item('barra-fixa', 3, '6–10', ...f)
  expect(meta(barra(), [])).toEqual({ kg: 0, n: 6 })
  expect(pedeTroca(barra(serie(0, 3)), [], {})).toBe(true)
  expect(pedeTroca(barra(serie(0, 6)), [], {})).toBe(false)
  // 2,5 kg sobre 70 kg de corpo é pouco: sobe direto. Sobre só o extra, seria o dobro.
  expect(sugerir(item('barra-fixa', 1, '6–10'), [item('barra-fixa', 1, '6–10', serie(2.5, 10))], { pesoCorpo: 70 })).toEqual({ kg: 5, motivo: 'subir' })
})

test.each<[string, string, Serie, Serie[], string | null]>([
  ['primeira vez', 'supino-reto', serie(60, 8), [], null],
  ['mais carga', 'supino-reto', serie(62.5, 6), [serie(60, 8)], 'carga'],
  ['mais repetições', 'supino-reto', serie(60, 9), [serie(60, 8)], 'reps'],
  ['1RM', 'supino-reto', serie(57.5, 12), [serie(60, 8)], '1rm'],
  ['1RM não vale acima de 12', 'supino-reto', serie(57.5, 15), [serie(60, 8)], null],
  ['igual', 'supino-reto', serie(60, 8), [serie(60, 8)], null],
  ['já superada com mais carga', 'supino-reto', serie(50, 7), [serie(50, 6), serie(60, 8)], null],
  ['barra fixa sem 1RM', 'barra-fixa', serie(2.5, 12), [serie(5, 8)], null],
  ['barra fixa sem peso extra', 'barra-fixa', serie(0, 9), [serie(0, 8)], 'reps'],
  ['prancha', 'prancha', serie(null, 65), [serie(null, 60)], 'tempo'],
  ['elevação de pernas', 'elevacao-pernas', serie(null, 14), [serie(null, 12)], 'reps'],
])('recorde: %s', (_nome, id, nova, antes, esperado) => {
  expect(recorde(id, nova, antes)).toBe(esperado)
})

test('volume soma os dois halteres e os dois lados', () => {
  expect(volume([item('rosca-martelo', 1, '10', serie(20, 10))])).toBe(400)
  expect(volume([item('agachamento-bulgaro', 1, '10', serie(10, 10))])).toBe(400)
  expect(volume([item('remada-unilateral', 1, '10', serie(20, 10))])).toBe(400)
  expect(volume([item('supino-reto', 1, '10', serie(30, 10, true), serie(60, 10))])).toBe(600)
  expect(volume([item('prancha', 1, '40–60 s', serie(null, 60))])).toBe(0)
})

test('no Smith, a barra sozinha é zero e a carga sobe de 2,5 em 2,5', () => {
  const stiff = (kg: number) => item('stiff-smith', 1, '8–10', serie(kg, 10))
  expect(textoCarga('stiff-smith', 0)).toBe('Só a barra')
  expect(textoCarga('stiff-smith', 20)).toBe('20 kg')
  expect(sugerir(stiff(0), [stiff(0)])).toEqual({ kg: 2.5, motivo: 'subir' })
})

test.each<[string, string, number, number]>([
  ['Smith leve aquece só com a barra', 'stiff-smith', 2.5, 0],
  ['Smith pesado aquece com metade', 'stiff-smith', 40, 20],
  ['barra fixa aquece sem peso extra', 'barra-fixa', 2.5, 0],
  ['halter nunca vai a zero', 'rosca-martelo', 1, 1],
])('aquecimento: %s', (_nome, id, kg, esperado) => {
  expect(serieDeAquecimento(item(id, 1, '8–10'), [item(id, 1, '8–10', serie(kg, 8))]).kg).toBe(esperado)
})

test('reduzir e aquecer usam cargas que existem no aparelho', () => {
  const flexora = (kg: number) => item('mesa-flexora', 1, '10–12', serie(kg, 8))
  expect(sugerir(flexora(0), Array(3).fill(flexora(25)))).toEqual({ kg: 20, motivo: 'descer' })
  expect(sugerir(flexora(0), Array(3).fill(flexora(5)))).toEqual({ kg: 5, motivo: 'manter' })
  expect(serieDeAquecimento(item('mesa-flexora', 1, '10–12'), [flexora(25)]).kg).toBe(10)
  expect(serieDeAquecimento(item('supino-reto', 1, '6–8'), [item('supino-reto', 1, '6–8', serie(25, 6))]).kg).toBe(20)
})
