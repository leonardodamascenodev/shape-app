import { expect, test } from 'vitest'
import type { TreinoFeito } from '../../db/tipos'
import { meta, ofereceVoltar, pedeTroca, perguntaIntermediario, sugerir, type ItemSessao, type Serie } from './cargas'
import { evolucao } from './evolucao'
import { cargaDeTrabalho } from './series'
import { motivoDaCarga } from './textos'
import { diasParado, voltou } from './volta'

const em = (minuto: number) => `2026-01-08T20:${String(minuto).padStart(2, '0')}:00.000Z`
const item = (exercicio: string, reps: string, kg: number | null, ...ns: number[]): ItemSessao => ({
  exercicio,
  nome: exercicio,
  series: 3,
  reps,
  descanso: 60,
  feitas: ns.map((n, i): Serie => ({ kg, n, em: em(i) })),
})
const triceps = (kg: number, ...ns: number[]) => item('triceps-corda', '10–12', kg, ...ns)
const flexora = (kg: number, ...ns: number[]) => item('mesa-flexora', '10–12', kg, ...ns)
const supino = (kg: number, ...ns: number[]) => item('supino-reto', '6–8', kg, ...ns)

// ---- Salto acima de 30% ----

test('salto de 50%: as repetições sobem até 20, sem subir a carga', () => {
  expect(sugerir(triceps(0), [triceps(10, 14, 14, 14)])).toEqual({ kg: 10, motivo: 'esticar' })
  expect(meta(triceps(0), [triceps(10, 14, 14, 14)])).toEqual({ kg: 10, n: 15 })
  expect(meta(triceps(0), [triceps(10, 19, 19, 19)])).toEqual({ kg: 10, n: 20 })
})

test('chegou a 20 e a estimativa não deixa: mantém, e só sobe se a pessoa quiser tentar', () => {
  const antes = [triceps(10, 20, 20, 20)]
  expect(sugerir(triceps(0), antes)).toEqual({ kg: 10, motivo: 'limite' })
  expect(meta(triceps(0), [triceps(10, 25, 22, 20)])).toEqual({ kg: 10, n: 20 })
  // (1 + 23/30) ÷ 1,5 → 5 até a falha, 2 com 3 sobrando.
  expect(meta({ ...triceps(0), tentar: true }, antes)).toEqual({ kg: 15, n: 2 })
  expect(motivoDaCarga(triceps(0), antes)).toMatch(/20.*15 kg/)
})

test('salto de 33%: sobe quando a estimativa chega a 6, e a primeira meta fica abaixo da faixa', () => {
  expect(sugerir(flexora(0), [flexora(15, 18, 18, 18)]).motivo).toBe('esticar')
  expect(meta(flexora(0), [flexora(15, 19, 19, 19)])).toEqual({ kg: 20, n: 6 })
  // Quem manda é a pior série.
  expect(sugerir(flexora(0), [flexora(15, 20, 20, 18)]).motivo).toBe('esticar')
  expect(motivoDaCarga(flexora(0), [flexora(15, 19, 19, 19)])).toMatch(/33% a mais.*6/)
})

test('depois do salto, a meta volta a crescer sem contar como queda', () => {
  const subiu = [flexora(20, 8, 8, 8), flexora(20, 7, 7, 7), flexora(20, 6, 6, 6), flexora(15, 19, 19, 19)]
  expect(meta(flexora(0), subiu)).toEqual({ kg: 20, n: 9 })
  // Parou de crescer: aí reduz, como sempre.
  const travou = [flexora(20, 6, 6, 6), flexora(20, 6, 6, 6), flexora(20, 6, 6, 6), flexora(15, 19, 19, 19)]
  expect(sugerir(flexora(0), travou)).toEqual({ kg: 15, motivo: 'descer' })
})

test('de 10% a 30%, e no Smith, a regra continua a mesma', () => {
  expect(meta(flexora(0), [flexora(20, 14, 14, 14)])).toEqual({ kg: 25, n: 10 })
  const smith = (kg: number, ...ns: number[]) => item('stiff-smith', '8–10', kg, ...ns)
  expect(meta(smith(0), [smith(2.5, 12, 12, 12)])).toEqual({ kg: 5, n: 8 })
})

test('faixa que começa abaixo de 6 ou acaba acima de 20 vale pelos próprios limites', () => {
  const forca = (kg: number, ...ns: number[]) => item('triceps-corda', '3–5', kg, ...ns)
  expect(meta(forca(0), [forca(15, 14, 14, 14)]).kg).toBe(15)
  expect(meta(forca(0), [forca(15, 15, 15, 15)])).toEqual({ kg: 20, n: 3 })
  const longa = (kg: number, ...ns: number[]) => item('triceps-corda', '20–25', kg, ...ns)
  expect(meta(longa(0), [longa(10, 23, 23, 23)])).toEqual({ kg: 10, n: 24 })
})

test('pergunta pelo peso intermediário quando o próximo passo é grande, e o degrau anotado resolve', () => {
  const antes = [triceps(10, 12, 12, 12)]
  expect(perguntaIntermediario(triceps(0), antes, {})).toEqual({ de: 10, para: 15 })
  expect(perguntaIntermediario(triceps(0), [triceps(10, 12, 12, 11)], {})).toBeNull()
  expect(perguntaIntermediario(triceps(0), antes, { degrau: 5 })).toBeNull()
  expect(perguntaIntermediario(flexora(0), [flexora(20, 12, 12, 12)], {})).toBeNull()
  expect(meta(triceps(0), [triceps(10, 14, 14, 14)], { degrau: 2.5 })).toEqual({ kg: 12.5, n: 10 })
})

// ---- Voltar no mesmo treino ----

test('subiu e a 1ª série saiu 3 abaixo da meta: oferece voltar à carga anterior', () => {
  const antes = [flexora(20, 14, 14, 14)]
  expect(ofereceVoltar(flexora(25, 8), antes, {})).toBeNull()
  expect(ofereceVoltar(flexora(25, 7), antes, {})).toEqual({ kg: 20, n: 12 })
  // Só depois da primeira, só se a carga subiu, e só se faltam séries.
  expect(ofereceVoltar(flexora(25, 7, 7), antes, {})).toBeNull()
  expect(ofereceVoltar(flexora(20, 7), [flexora(20, 11, 11, 11)], {})).toBeNull()
  expect(ofereceVoltar({ ...flexora(25, 7), series: 1 }, [{ ...flexora(20, 14), series: 1 }], {})).toBeNull()
  // Vale para qualquer aumento, até o de 4%.
  expect(ofereceVoltar(supino(62.5, 3), [supino(60, 8, 8, 8)], {})).toEqual({ kg: 60, n: 8 })
})

test('tentou antes da hora: pode voltar mesmo se parou no meio do caminho', () => {
  const antes = [triceps(10, 12, 12, 12)]
  const tentou = (kg: number): ItemSessao => ({ ...triceps(kg, 6), tentar: true })
  expect(ofereceVoltar(tentou(15), antes, {})?.kg).toBe(10)
  expect(ofereceVoltar(tentou(12.5), antes, {})?.kg).toBe(10)
  expect(ofereceVoltar(tentou(10), antes, {})).toBeNull()
})

test('voltou: as séries restantes usam a carga anterior, e ela é a base do próximo treino', () => {
  const antes = [flexora(20, 14, 14, 14)]
  const hoje: ItemSessao = { ...flexora(25, 6), voltar: { kg: 20, n: 12, desde: em(1) } }
  expect(meta(hoje, antes)).toEqual({ kg: 20, n: 12 })
  const depois = (n: number): ItemSessao => ({ ...hoje, feitas: [...hoje.feitas, { kg: 20, n, em: em(5) }] })
  expect(meta(depois(9), antes)).toEqual({ kg: 20, n: 9 })
  expect(motivoDaCarga(hoje, antes)).toMatch(/voltou/i)
  // Duas séries, uma em cada carga: no empate valeria a maior.
  expect(cargaDeTrabalho(depois(12))).toBe(20)
  expect(sugerir(flexora(0), [depois(12), ...antes]).kg).toBe(20)
  // Sem a série que motivou a volta, ela não vale mais.
  expect(meta({ ...hoje, feitas: [] }, antes)).toEqual({ kg: 25, n: 10 })
})

test('voltou de um salto acima de 30%: não perde as repetições que juntou', () => {
  const antes = [flexora(15, 19, 19, 19)]
  expect(ofereceVoltar(flexora(20, 3), antes, {})).toEqual({ kg: 15, n: 19 })
  const hoje: ItemSessao = { ...flexora(20, 3), voltar: { kg: 15, n: 19, desde: em(1) } }
  const feito = { ...hoje, feitas: [...hoje.feitas, ...[5, 9].map((m) => ({ kg: 15, n: 19, em: em(m) }))] }
  expect(meta(flexora(0), [feito, ...antes])).toEqual({ kg: 15, n: 19 })
})

test('voltou e não fez mais séries: o próximo treino segue da carga anterior', () => {
  const hoje: ItemSessao = { ...flexora(20, 3), voltar: { kg: 15, n: 19, desde: em(1) } }
  expect(meta(flexora(0), [hoje, flexora(15, 19, 19, 19)])).toEqual({ kg: 15, n: 19 })
  // O que não foi feito não aparece como feito.
  expect(motivoDaCarga(flexora(0), [hoje, flexora(15, 19, 19, 19)])).not.toMatch(/Última vez/)
  expect(evolucao([feito('2026-01-08', hoje)], 'mesa-flexora')[0]!.pontos).toEqual([{ data: '2026-01-08', kg: 20, n: 3 }])
  expect(meta({ ...flexora(0), retorno: { dias: 15 } }, [hoje])).toEqual({ kg: 15, n: 10 })
})

test('desfez a série que pesou e ela pesou de novo: oferece voltar outra vez', () => {
  const antes = [flexora(20, 14, 14, 14)]
  const refeita: ItemSessao = { ...flexora(25), feitas: [{ kg: 25, n: 6, em: em(9) }], voltar: { kg: 20, n: 12, desde: em(1) } }
  expect(ofereceVoltar(refeita, antes, {})).toEqual({ kg: 20, n: 12 })
  expect(ofereceVoltar({ ...flexora(25, 6), voltar: { kg: 20, n: 12, desde: em(1) } }, antes, {})).toBeNull()
})

test('o motivo do treino seguinte fala das séries com a carga anterior, não da que pesou', () => {
  const ontem: ItemSessao = { ...flexora(25, 6, 12, 12), voltar: { kg: 20, n: 12, desde: em(1) } }
  ontem.feitas = ontem.feitas.map((s, i) => (i ? { ...s, kg: 20 } : s))
  const motivo = motivoDaCarga(flexora(0), [ontem])
  expect(motivo).toMatch(/Última vez, nesta série: 20 kg × 12/)
  expect(motivo).not.toMatch(/mais uma/)
})

// ---- Pausa ----

const feito = (data: string, ...itens: ItemSessao[]) => ({ data, ficha: { nome: 'Pernas' }, sessao: itens.length ? { itens } : undefined }) as unknown as TreinoFeito

test('a pausa é a maior distância entre treinos desde a última vez do exercício', () => {
  const s = supino(60, 8, 8, 8)
  expect(diasParado([feito('2026-01-05', s)], s, '2026-01-12')).toBe(7)
  // Uma vez a cada 3 semanas, mas treinando outras coisas no meio: não parou.
  expect(diasParado([feito('2026-01-05', s), feito('2026-01-12'), feito('2026-01-19')], s, '2026-01-26')).toBe(7)
  // Voltou ontem com outro treino: este exercício ainda não voltou.
  expect(diasParado([feito('2026-01-05', s), feito('2026-02-02')], s, '2026-02-03')).toBe(28)
  // Já voltou: não alivia de novo.
  expect(diasParado([feito('2026-01-05', s), feito('2026-02-02', s)], s, '2026-02-09')).toBe(7)
  // A faixa que ainda não voltou conta separada.
  expect(diasParado([feito('2026-01-05', flexora(20, 10)), feito('2026-02-02', item('mesa-flexora', '6–8', 30, 6))], flexora(0), '2026-02-04')).toBe(28)
  expect(diasParado([], s, '2026-02-09')).toBeNull()
})

const volta = (i: ItemSessao, dias: number, recusado?: true): ItemSessao => ({ ...i, retorno: { dias, ...(recusado && { recusado }) } })

test.each<[string, ItemSessao, number, ItemSessao, { kg: number | null; n: number }]>([
  ['2 semanas: mesma carga, no mínimo, mesmo que fosse subir', supino(0), 14, supino(60, 8, 8, 8), { kg: 60, n: 6 }],
  ['20 dias ainda é a mesma carga', supino(0), 20, supino(60, 7, 7, 7), { kg: 60, n: 6 }],
  ['3 semanas: 10% a menos', supino(0), 21, supino(60, 8, 8, 8), { kg: 55, n: 6 }],
  ['8 semanas: 10% a menos', supino(0), 56, supino(100, 8, 8, 8), { kg: 90, n: 6 }],
  ['mais de 8: igual, até refazer o teste', supino(0), 80, supino(100, 8, 8, 8), { kg: 90, n: 6 }],
  ['degrau grande demais: menos repetições', triceps(0), 30, triceps(15, 12, 12, 12), { kg: 15, n: 7 }],
  ['menor carga que existe: menos repetições', supino(0), 30, supino(20, 8, 8, 8), { kg: 20, n: 3 }],
  ['nunca pede mais do que saiu', supino(0), 15, supino(60, 4, 4, 3), { kg: 60, n: 4 }],
  ['sem carga: mínimo da faixa', item('prancha', '40–60 s', null), 30, item('prancha', '40–60 s', null, 60, 60, 60), { kg: null, n: 40 }],
  ['barra fixa sem peso extra: menos repetições', item('barra-fixa', '6–10', 0), 30, item('barra-fixa', '6–10', 0, 9, 9, 9), { kg: 0, n: 3 }],
  ['barra fixa com peso extra: tira o peso', item('barra-fixa', '6–10', 0), 30, item('barra-fixa', '6–10', 5, 9, 9, 9), { kg: 0, n: 6 }],
])('volta: %s', (_nome, hoje, dias, ultima, esperado) => {
  expect(meta(volta(hoje, dias), [ultima], { pesoCorpo: 80 })).toEqual(esperado)
})

test('duas pausas seguidas não somam: a volta leve não é o que a pessoa consegue', () => {
  expect(meta(volta(triceps(0), 70), [volta(triceps(15, 7, 7, 7), 30)], {})).toEqual({ kg: 15, n: 7 })
})

test('na segunda pausa seguida, também não pede mais do que saiu na primeira volta', () => {
  expect(meta(volta(triceps(0), 70), [volta(triceps(15, 6, 6, 6), 30)], {})).toEqual({ kg: 15, n: 6 })
})

test('recusar a volta segue a progressão normal; o motivo diz quanto tempo passou', () => {
  expect(meta(volta(supino(0), 30, true), [supino(60, 7, 7, 7)])).toEqual({ kg: 60, n: 8 })
  expect(motivoDaCarga(volta(supino(0), 30), [supino(60, 7, 7, 7)])).toMatch(/4 semanas.*60 kg/)
})

test('a volta não conta como queda', () => {
  const leve = volta(triceps(15, 7, 7, 7), 30)
  // Dois treinos ruins antes da pausa e a volta: não são três seguidos.
  expect(sugerir(triceps(0), [leve, triceps(15, 9, 9, 9), triceps(15, 9, 9, 9)])).toEqual({ kg: 15, motivo: 'manter' })
  // Subindo de novo a partir da volta.
  expect(meta(triceps(0), [triceps(15, 9, 9, 9), triceps(15, 8, 8, 8), leve, triceps(15, 9, 9, 9)])).toEqual({ kg: 15, n: 10 })
  expect(voltou(leve)).toBe(true)
  expect(voltou(volta(leve, 30, true))).toBe(false)
})

test('crescendo depois da volta, abaixo da faixa por mais de 3 treinos, não reduz a carga', () => {
  const leve = volta(triceps(15, 7, 7, 7), 30)
  const subindo = [triceps(15, 10, 10, 9), triceps(15, 9, 9, 9), triceps(15, 8, 8, 8), leve]
  expect(sugerir(triceps(0), subindo)).toEqual({ kg: 15, motivo: 'manter' })
  // Parou de crescer: reduz, como sempre.
  const parou = [triceps(15, 8, 8, 8), triceps(15, 8, 8, 8), triceps(15, 8, 8, 8), leve]
  expect(sugerir(triceps(0), parou)).toEqual({ kg: 10, motivo: 'descer' })
})

test('só repõe as repetições que a volta anterior tirou', () => {
  expect(meta(volta(supino(0), 15), [volta(supino(60, 4, 4, 4), 15)])).toEqual({ kg: 60, n: 4 })
  expect(meta(volta(triceps(0), 15), [volta(triceps(15, 7, 7, 7), 30)])).toEqual({ kg: 15, n: 7 })
})

// ---- Menor carga ainda pesada ----

test('menor carga ainda pesada: oferece a troca em todo treino', () => {
  const lateral = (kg: number, ...ns: number[]) => item('elevacao-lateral-polia', '12–15', kg, ...ns)
  expect(pedeTroca(lateral(0), [lateral(5, 5, 4, 4)], {})).toBe(true)
  expect(pedeTroca(lateral(5, 5), [lateral(5, 5, 4, 4)], {})).toBe(true)
  expect(pedeTroca(lateral(0), [lateral(5, 12, 11, 10)], {})).toBe(false)
  expect(pedeTroca(lateral(0), [lateral(10, 5, 4, 4)], {})).toBe(false)
  expect(pedeTroca(lateral(0), [lateral(5, 5, 4, 4)], { degrau: 2.5 })).toBe(false)
  const barra = (...ns: number[]) => item('barra-fixa', '6–10', 0, ...ns)
  expect(pedeTroca(barra(), [barra(1, 1, 1)], {})).toBe(true)
  // Na volta, a meta já é menor de propósito.
  expect(pedeTroca(volta(barra(3), 30), [barra(9, 9, 9)], {})).toBe(false)
  expect(pedeTroca(barra(), [volta(barra(3, 3, 3), 30)], {})).toBe(false)
})

// ---- Tentar mesmo assim ----

test('tentou antes da hora: sempre dá para voltar, mesmo sem queda e depois de mais séries', () => {
  const antes = [triceps(10, 20, 20, 20)]
  const n = meta({ ...triceps(0), tentar: true }, antes).n
  const hoje = (...ns: number[]): ItemSessao => ({ ...triceps(15, ...ns), tentar: true })
  expect(ofereceVoltar(hoje(n), antes, {})).toEqual({ kg: 10, n: 20 })
  expect(ofereceVoltar(hoje(n + 2), antes, {})).toEqual({ kg: 10, n: 20 })
  expect(ofereceVoltar(hoje(n, n), antes, {})).toEqual({ kg: 10, n: 20 })
  // Sem série para fazer, não há o que mudar.
  expect(ofereceVoltar(hoje(n, n, n), antes, {})).toBeNull()
})
