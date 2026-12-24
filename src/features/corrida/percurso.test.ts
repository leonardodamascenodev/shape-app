import { expect, test } from 'vitest'
import type { EventoGps, PontoGps } from '../../db/tipos'
import { calcular, ritmoAgora, ritmoMedio } from './percurso'
import { caminho, comTremor, INICIO, PERCURSOS, ponto } from './simulador'

const s = (segundo: number) => INICIO + segundo * 1000
/** Reta a 3 m/s, sem tremor, de `de` a `ate` segundos. */
const reta = (de: number, ate: number, precisao = 5): PontoGps[] =>
  Array.from({ length: ate - de + 1 }, (_, i) => ponto(de + i, [3 * (de + i), 0], precisao))
const medir = (pontos: PontoGps[], fim: number, eventos: EventoGps[] = []) => calcular(pontos, { inicio: INICIO, fim: s(fim), eventos })

test('túnel: a linha se quebra, o trecho perdido não vira distância e o motivo aparece', () => {
  const p = medir([...reta(0, 300), ...reta(360, 600)], 600)
  expect(p.falhas).toEqual([{ de: s(300), ate: s(360), motivo: 'sem-ponto' }])
  expect(p.trechos).toHaveLength(2)
  expect(p.distancia).toBeCloseTo(300 * 3 + 240 * 3, -1)
  expect(p.comSinal).toBe(540_000)
  expect(p.total).toBe(600_000)
  expect(p.maiorIntervalo).toBe(60_000)
})

test('sinal ruim: pontos com precisão pior que 30 m não entram, e a falha diz por quê', () => {
  const ruins = reta(301, 330, 45).map((p, i) => ({ ...p, lat: p.lat + (i % 2 ? 0.0004 : -0.0004) }))
  const p = medir([...reta(0, 300), ...ruins, ...reta(331, 600)], 600)
  expect(p.descartados.precisao).toBe(30)
  expect(p.falhas).toEqual([{ de: s(300), ate: s(331), motivo: 'sinal-ruim' }])
  expect(p.distancia).toBeCloseTo(300 * 3 + 269 * 3, -1)
})

test('saltos impossíveis não viram distância, nem quando o tempo passa', () => {
  // Um eco a 80 m do caminho, depois de 8 segundos sem ponto: "lento o bastante" para enganar uma regra simples.
  const eco = [103, 108].map((t) => ponto(t, [3 * t, 80]))
  const certos = reta(0, 300).filter((p) => p.t <= s(100) || p.t >= s(110))
  const p = medir([...certos, ...eco].sort((a, b) => a.t - b.t), 300)
  expect(p.distancia).toBeLessThanOrEqual(900)
  expect(p.distancia).toBeGreaterThan(850)
  expect(p.falhas).toHaveLength(1)
  expect(p.falhas[0]!.motivo).toBe('salto')
})

test('um salto isolado sai, e o resto do percurso continua', () => {
  const pontos = reta(0, 300)
  pontos[150] = ponto(150, [450, 500])
  const p = medir(pontos, 300)
  expect(p.descartados.salto).toBe(1)
  expect(p.falhas.map((f) => f.motivo)).toEqual(['salto'])
  expect(p.distancia).toBeGreaterThan(880)
  expect(p.distancia).toBeLessThanOrEqual(900)
})

test('primeiro ponto errado não estraga o percurso inteiro', () => {
  const p = medir([ponto(0, [5000, 5000]), ...reta(1, 300)], 300)
  expect(p.distancia).toBeCloseTo(897, -1)
  expect(p.espera).toBe(1000)
})

test('posição guardada de antes, repetida ou fora de ordem não entra', () => {
  const pontos = reta(0, 100)
  const p = medir([ponto(-40, [-900, 0]), ...pontos, pontos[100]!, pontos[50]!], 100)
  expect(p.descartados.horario).toBe(3)
  expect(p.usados).toBe(101)
  expect(p.distancia).toBeCloseTo(300, -1)
})

test('a espera pelo primeiro sinal não é falha nem conta no tempo', () => {
  const p = medir(reta(40, 100), 100)
  expect(p.espera).toBe(40_000)
  expect(p.falhas).toEqual([])
  expect(p.total).toBe(60_000)
})

test('sem nenhum ponto bom: nada é inventado', () => {
  const p = medir(reta(0, 60, 200), 60)
  expect(p).toMatchObject({ distancia: 0, usados: 0, trechos: [], falhas: [], espera: 60_000, total: 0, comSinal: 0 })
  expect(medir([], 60).precisaoMedia).toBeNull()
  expect(ritmoMedio(p)).toBeNull()
})

test('tela apagada de propósito aparece à parte e não conta no maior intervalo', () => {
  const p = medir([...reta(0, 100), ...reta(131, 200)], 200, [
    { tipo: 'saiu', em: s(100) },
    { tipo: 'voltou', em: s(130) },
  ])
  expect(p.falhas).toEqual([{ de: s(100), ate: s(131), motivo: 'fora' }])
  expect(p.maiorIntervalo).toBe(0)
  expect(p.saidas).toEqual({ vezes: 1, tempo: 30_000 })
  expect(p.fechamentos).toBe(0)
})

test('sinal perdido antes de a tela apagar continua contando como perda de sinal', () => {
  const p = medir([...reta(0, 100), ...reta(161, 200)], 200, [
    { tipo: 'saiu', em: s(130) },
    { tipo: 'voltou', em: s(160) },
  ])
  expect(p.falhas).toEqual([
    { de: s(100), ate: s(130), motivo: 'sem-ponto' },
    { de: s(130), ate: s(161), motivo: 'fora' },
  ])
  expect(p.maiorIntervalo).toBe(30_000)
})

test('app fechado no meio: uma falha só, contada como fechamento e não como saída', () => {
  const p = medir([...reta(0, 100), ...reta(400, 500)], 500, [
    { tipo: 'saiu', em: s(100) },
    { tipo: 'fechado', em: s(100) },
    { tipo: 'voltou', em: s(398) },
  ])
  expect(p.falhas).toEqual([{ de: s(100), ate: s(400), motivo: 'fechado' }])
  expect(p.saidas.vezes).toBe(0)
  expect(p.fechamentos).toBe(1)
  expect(p.distancia).toBeCloseTo(600, -1)
})

test('uma saída rápida também quebra a linha', () => {
  const p = medir(reta(0, 100), 100, [
    { tipo: 'saiu', em: s(50) + 200 },
    { tipo: 'voltou', em: s(50) + 800 },
  ])
  expect(p.falhas.map((f) => f.motivo)).toEqual(['fora'])
})

test('sinal perdido até o fim entra como falha', () => {
  expect(medir(reta(0, 100), 145).falhas).toEqual([{ de: s(100), ate: s(145), motivo: 'sem-ponto' }])
  expect(medir(reta(0, 100), 108).falhas).toEqual([])
})

test('ritmo: médio, de agora, e traço quando parado ou sem sinal', () => {
  const aberto = { inicio: INICIO, fim: null, eventos: [] }
  const p = calcular(reta(0, 300), aberto, s(300))
  expect(ritmoMedio(p)).toBeCloseTo(1000 / 3, 0)
  expect(ritmoAgora(p, s(300))).toBeCloseTo(1000 / 3, 0)
  expect(ritmoAgora(calcular(reta(0, 300), aberto, s(320)), s(320))).toBeNull()
  const depois = caminho([[0, 0], [9000, 0]], [...Array(100).fill(3), ...Array(60).fill(0)])
  expect(ritmoAgora(calcular(comTremor(depois.lugares), aberto, s(160)), s(160))).toBeNull()
})

test('três horas de percurso: a conta leva menos de 0,3 s', () => {
  const { lugares } = PERCURSOS['voltas na pista']
  const longo = Array.from({ length: 9 }, () => lugares.slice(0, 1200)).flat()
  const pontos = comTremor(longo).map((p, i) => ({ ...p, t: s(i), em: s(i) }))
  medir(pontos.slice(0, 2000), 2000)
  const antes = performance.now()
  medir(pontos, pontos.length)
  expect(performance.now() - antes).toBeLessThan(300)
})

test('diz de quanto em quanto tempo o aparelho entrega um ponto', () => {
  expect(medir(reta(0, 100), 100).cadencia).toBe(1000)
  expect(medir(reta(0, 300).filter((_, i) => i % 6 === 0), 300).cadencia).toBe(6000)
  expect(medir([], 100).cadencia).toBeNull()
})

test('GPS que demora a voltar depois da tela apagada aparece à parte, sem se esconder na falha de propósito', () => {
  const p = medir([...reta(0, 100), ...reta(200, 260)], 260, [
    { tipo: 'saiu', em: s(100) },
    { tipo: 'voltou', em: s(130) },
  ])
  expect(p.falhas).toEqual([
    { de: s(100), ate: s(130), motivo: 'fora' },
    { de: s(130), ate: s(200), motivo: 'retomada' },
  ])
  expect(p.maiorRetomada).toBe(70_000)
  expect(p.maiorIntervalo).toBe(0)
})

test('duas saídas na mesma falha: o tempo com o app na frente entre elas também aparece', () => {
  const p = medir([...reta(0, 100), ...reta(202, 260)], 260, [
    { tipo: 'saiu', em: s(100) },
    { tipo: 'voltou', em: s(110) },
    { tipo: 'saiu', em: s(150) },
    { tipo: 'voltou', em: s(200) },
  ])
  expect(p.falhas).toEqual([
    { de: s(100), ate: s(110), motivo: 'fora' },
    { de: s(110), ate: s(150), motivo: 'retomada' },
    { de: s(150), ate: s(202), motivo: 'fora' },
  ])
  expect(p.saidas.vezes).toBe(2)
})

test('um ponto com horário no futuro não trava os seguintes', () => {
  const pontos = reta(0, 100)
  pontos[50] = { ...pontos[50]!, t: s(650) }
  const p = medir(pontos, 100)
  expect(p.descartados.horario).toBe(1)
  expect(p.distancia).toBeCloseTo(300, -1)
})
