import { expect, test } from 'vitest'
import { calcular } from './percurso'
import { comTremor, INICIO, PARADO, PERCURSOS, UMA_IDA_E_VOLTA } from './simulador'

const medir = (p: { lugares: [number, number][] }, opcoes: Parameters<typeof comTremor>[1]) =>
  calcular(comTremor(p.lugares, opcoes), { inicio: INICIO, fim: INICIO + (p.lugares.length - 1) * 1000, eventos: [] }).distancia
const SEMENTES = Array.from({ length: 30 }, (_, i) => i + 1)

for (const demora of [10, 60]) {
  test.each(Object.entries(PERCURSOS))(`%s, tremor de ${demora} s: erro médio até 3%, nenhum acima de 5%`, (_nome, p) => {
    const erros = SEMENTES.map((semente) => medir(p, { demora, semente }) / p.metros - 1)
    expect(Math.abs(erros.reduce((a, b) => a + b) / erros.length)).toBeLessThanOrEqual(0.03)
    expect(Math.max(...erros.map(Math.abs))).toBeLessThanOrEqual(0.05)
  })

  test(`parado 10 minutos, tremor de ${demora} s: menos de 20 m`, () => {
    expect(Math.max(...SEMENTES.map((semente) => medir(PARADO, { demora, semente })))).toBeLessThan(20)
  })

  test(`uma única ida e volta de 90 m em 30 s não some, tremor de ${demora} s`, () => {
    for (const semente of SEMENTES) {
      const m = medir(UMA_IDA_E_VOLTA, { demora, semente })
      expect(m).toBeGreaterThan(60)
      expect(m).toBeLessThan(140)
    }
  })
}

test('um ponto a cada 6 segundos: erro médio até 4%, sem falhas', () => {
  // Entre dois pontos a pessoa anda 18 m: parte de cada esquina se perde, e nenhuma conta traz de volta.
  for (const nome of ['reta', 'esquinas', 'voltas na pista', 'caminhada lenta'] as const) {
    const p = PERCURSOS[nome]
    const erros = SEMENTES.map((semente) => {
      const r = calcular(comTremor(p.lugares, { semente, cadencia: 6 }), { inicio: INICIO, fim: INICIO + 1_200_000, eventos: [] })
      expect(r.falhas).toEqual([])
      return r.distancia / p.metros - 1
    })
    expect(Math.abs(erros.reduce((a, b) => a + b) / erros.length), nome).toBeLessThanOrEqual(0.04)
  }
})
