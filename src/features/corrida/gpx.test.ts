import { expect, test } from 'vitest'
import { arquivoGpx, montarGpx } from './gpx'
import { calcular } from './percurso'
import { INICIO, ponto } from './simulador'

const linha = (de: number, ate: number) => Array.from({ length: ate - de + 1 }, (_, i) => ponto(de + i, [3 * (de + i), 0]))
const percurso = calcular([...linha(0, 20), ponto(21, [63, 0], 90), ...linha(60, 80)], { inicio: INICIO, fim: INICIO + 80_000, eventos: [] })

test('cada falha abre um segmento novo, e só entram os pontos usados', () => {
  const xml = new DOMParser().parseFromString(montarGpx(percurso, INICIO), 'application/xml')
  expect(xml.querySelector('parsererror')).toBeNull()
  expect(xml.documentElement.getAttribute('version')).toBe('1.1')
  expect(xml.documentElement.namespaceURI).toBe('http://www.topografix.com/GPX/1/1')
  expect([...xml.querySelectorAll('trkseg')].map((t) => t.querySelectorAll('trkpt').length)).toEqual([21, 21])
  const primeiro = xml.querySelector('trkpt')!
  expect(Number(primeiro.getAttribute('lat'))).toBeCloseTo(-30, 6)
  expect(Number(primeiro.getAttribute('lon'))).toBeCloseTo(-25, 6)
  expect(primeiro.querySelector('time')!.textContent).toBe('2026-01-08T12:00:00.000Z')
})

test('o nome do arquivo tem a data e a hora do aparelho', () => {
  const arquivo = arquivoGpx(percurso, INICIO)
  expect(arquivo.name).toBe('shape-gps-2026-01-08-9h00.gpx')
  expect(arquivo.type).toBe('application/gpx+xml')
})
