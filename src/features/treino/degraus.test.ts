import { expect, test } from 'vitest'
import { abaixo, acima, andar, cargaInicial, subida } from './degraus'
import { EXERCICIOS } from './exercicios'

test.each<[string, string, number, number | undefined, number, number | null]>([
  ['pino', 'mesa-flexora', 20, undefined, 25, 15],
  ['pino com degrau anotado', 'mesa-flexora', 20, 7, 27, 13],
  ['anilhas', 'leg-press', 20, undefined, 22.5, 17.5],
  ['halter leve', 'rosca-martelo', 9, undefined, 10, 8],
  ['halter de 10', 'rosca-martelo', 10, undefined, 12, 9],
  ['halter pesado', 'rosca-martelo', 14, undefined, 16, 12],
  ['barra na menor', 'supino-reto', 20, undefined, 22.5, null],
  ['barra de rosca', 'rosca-direta', 20, undefined, 22.5, 17.5],
  ['Smith só com a barra', 'stiff-smith', 0, undefined, 2.5, null],
  ['menor pino', 'mesa-flexora', 5, undefined, 10, null],
])('degrau: %s', (_nome, id, kg, degrau, mais, menos) => {
  expect(acima(id, kg, degrau)).toBe(mais)
  expect(abaixo(id, kg, degrau)).toBe(menos)
})

test('anda até o degrau mais próximo, com no mínimo um', () => {
  expect(andar('mesa-flexora', 20, 1.25)).toBe(25)
  expect(andar('mesa-flexora', 5, 1.25)).toBe(10)
  expect(andar('mesa-flexora', 60, 1.25)).toBe(75)
  expect(andar('mesa-flexora', 50, 1.25)).toBe(60)
  expect(andar('mesa-flexora', 50, 0.8)).toBe(40)
  expect(andar('mesa-flexora', 5, 0.8)).toBeNull()
  expect(andar('rosca-martelo', 8, 1.25)).toBe(10)
  // Só a barra no Smith: 25% de zero ainda é um degrau para cima.
  expect(andar('stiff-smith', 0, 1.25)).toBe(2.5)
  expect(andar('stiff-smith', 0, 0.8)).toBeNull()
})

test('aumento: de 2% a 10%, e o que passa disso é grande', () => {
  expect(subida('mesa-flexora', 50, {})).toMatchObject({ kg: 55, grande: false })
  expect(subida('mesa-flexora', 45, {})).toMatchObject({ kg: 50, grande: true })
  expect(subida('leg-press', 200, {})).toMatchObject({ kg: 205, grande: false })
  expect(subida('stiff-smith', 0, {})).toMatchObject({ kg: 2.5, grande: false })
  expect(subida('barra-fixa', 0, { pesoCorpo: 80 })).toMatchObject({ kg: 2.5, grande: false })
})

const homem = { pesoKg: 80, sexo: 'masculino', experiencia: 'iniciante' } as const
test.each<[string, string, number]>([
  ['leg press, 40%', 'leg-press', 30], // 32 kg, para baixo
  ['composto de pino, 20%', 'supino-maquina', 15],
  ['isolador de perna, 25%', 'cadeira-extensora', 20],
  ['mesa flexora', 'mesa-flexora', 20],
  ['cadeira flexora', 'cadeira-flexora', 20],
  ['abdutora', 'cadeira-abdutora', 20],
  ['panturrilha em pé', 'panturrilha-em-pe', 20],
  ['panturrilha sentado, com anilhas', 'panturrilha-sentado', 20],
  ['isolador de braço, 10%', 'triceps-corda', 5],
  ['isolador de peito, 10%', 'crucifixo-maquina', 5],
  ['abdominal, 10%', 'abdominal-maquina', 5],
  ['glúteo na polia, 10% e um lado', 'gluteo-polia', 5],
  ['dois halteres: metade em cada', 'supino-halteres', 8],
  ['um halter, um lado: metade', 'remada-unilateral', 8],
  ['dois halteres e um lado só', 'agachamento-bulgaro', 4],
  ['polia de um lado, no menor pino', 'elevacao-lateral-polia', 5],
  ['barra livre: nunca menos que a barra', 'supino-reto', 20],
  ['barra de rosca', 'rosca-direta', 10],
  ['Smith: só a barra', 'supino-smith', 0],
])('carga inicial: %s', (_nome, id, kg) => {
  expect(cargaInicial(id, homem)).toBe(kg)
})

test('carga inicial: sexo, experiência e degrau', () => {
  expect(cargaInicial('leg-press', { ...homem, sexo: 'feminino' })).toBe(17.5)
  expect(cargaInicial('supino-maquina', { ...homem, experiencia: 'intermediario' })).toBe(20)
  expect(cargaInicial('cadeira-extensora', { ...homem, sexo: 'feminino' })).toBe(10)
  expect(cargaInicial('cadeira-extensora', { ...homem, experiencia: 'intermediario' })).toBe(30)
  expect(cargaInicial('supino-maquina', homem, 7)).toBe(14)
  for (const id of Object.keys(EXERCICIOS)) expect(cargaInicial(id, { ...homem, pesoKg: 250 })).toBeLessThanOrEqual(100)
})

test('degrau minúsculo, salvo ou importado, é ignorado em vez de travar', () => {
  expect(cargaInicial('mesa-flexora', homem, 0.001)).toBe(20)
  expect(acima('mesa-flexora', 20, 0.004)).toBe(25)
})
