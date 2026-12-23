import { expect, test } from 'vitest'
import { EXERCICIOS } from './exercicios'
import * as F from './edicao'
import { alternativas, catalogo, sugestaoDeTroca } from './guia'
import { gerarPlano, revisarFicha, TREINO_IDS } from './plano'
import type { ItemSessao, Serie } from './series'
import { criar, fazer, trocar } from './sessao'

const plano = gerarPlano({ experiencia: 'intermediario', minutos: 60, limitacoes: [] })
const upper = plano[0]!
const agora = new Date(2026, 0, 8, 18)
const ids = (t: typeof upper) => t.itens.map((i) => i.exercicio)
const vez = (reps: string, n: number[], kg: number | null = 40, exercicio = 'supino-reto'): ItemSessao => ({
  exercicio, nome: '', series: n.length, reps, descanso: 60,
  feitas: n.map((x, i): Serie => ({ kg, n: x, em: `2026-01-0${i + 1}T10:00:00.000Z` })),
})

test('trocar fica no mesmo lugar, com o total de séries, e marca como editada', () => {
  const t = F.trocarNaFicha(upper, 'remada-curvada', 'remada-maquina')
  expect(t.itens[1]).toEqual({ exercicio: 'remada-maquina', nome: 'Remada máquina', series: 4, reps: '6–8', descanso: 150 })
  expect(t.editada).toBe(true)
  expect(upper.editada).toBeUndefined()
})

test('composto por isolador muda faixa e descanso; repetido ou ausente não troca nada', () => {
  expect(F.trocarNaFicha(upper, 'supino-reto', 'crucifixo-maquina').itens[0]).toMatchObject({ series: 4, reps: '12–15', descanso: 60 })
  expect(F.trocarNaFicha(upper, 'supino-reto', 'puxada-frontal')).toBe(upper)
  expect(F.trocarNaFicha(upper, 'prancha', 'supino-maquina')).toBe(upper)
})

test('adicionar entra no fim, não repete e refaz o tempo', () => {
  const t = F.adicionar(upper, 'prancha')
  expect(t.itens.at(-1)).toMatchObject({ exercicio: 'prancha', series: 3, reps: '40–60 s', descanso: 45 })
  expect(t.minutos).toBeGreaterThan(upper.minutos)
  expect(F.adicionar(t, 'prancha')).toBe(t)
  expect(F.adicionar(upper, 'elevacao-lateral-polia').itens.at(-1)!.porLado).toBe(true)
})

test('remover e desfazer devolvem o item ao lugar; o último não sai', () => {
  const t = F.remover(upper, 'remada-curvada')
  expect(ids(t)).not.toContain('remada-curvada')
  expect(F.devolver(t, upper.itens[1]!, 1).itens).toEqual(upper.itens)
  const um = { ...upper, itens: [upper.itens[0]!] }
  expect(F.remover(um, 'supino-reto')).toBe(um)
})

test('mover troca com o vizinho e para nas pontas', () => {
  expect(ids(F.mover(upper, 'supino-reto', 1)).slice(0, 2)).toEqual(['remada-curvada', 'supino-reto'])
  expect(F.mover(upper, 'supino-reto', -1)).toBe(upper)
  expect(F.mover(upper, ids(upper).at(-1)!, 1)).toBe(upper)
})

test('ajustar sem mudar nada não marca como editada', () => {
  const { series, reps, descanso } = upper.itens[0]!
  expect(F.ajustar(upper, 'supino-reto', { series, reps, descanso, testar: false })).toBe(upper)
  const t = F.ajustar(upper, 'supino-reto', { series, reps: '12–15', descanso, testar: true })
  expect(t.itens[0]).toMatchObject({ reps: '12–15', testar: true })
  expect(F.ajustar(t, 'supino-reto', { series, reps: '12–15', descanso, testar: false }).itens[0]).not.toHaveProperty('testar')
})

test('textoReps repete o formato das fichas', () => {
  expect(F.textoReps(6, 8, false)).toBe('6–8')
  expect(F.textoReps(12, 12, false)).toBe('12')
  expect(F.textoReps(40, 60, true)).toBe('40–60 s')
  const todas = plano.flatMap((t) => t.itens.map((i) => i.reps))
  expect(todas).toEqual(expect.arrayContaining(['6–8', '12', '40–60 s']))
})

test('75 minutos ou mais não é limite', () => {
  const t = { ...upper, minutos: 90 }
  expect([45, 60, 75].map((m) => F.passaDoLimite(t, m as 45))).toEqual([true, true, false])
})

test('diferenças dizem tudo o que se perde', () => {
  expect(F.diferencas(upper, upper)).toEqual([])
  let t = F.trocarNaFicha(upper, 'remada-curvada', 'remada-maquina')
  t = F.ajustar(t, 'supino-reto', { series: 3, reps: '12–15', descanso: 60, testar: true })
  t = F.mover(t, 'rosca-direta', 1)
  expect(F.diferencas(t, upper)).toEqual([
    'Remada máquina sai',
    'Remada curvada com barra volta',
    'Supino reto com barra: de 3 × 12–15 para 4 × 6–8',
    'Supino reto com barra: descanso de 1 min para 2min30',
    'Supino reto com barra: o teste marcado é cancelado',
    'A ordem dos exercícios volta',
  ])
})

test.each([
  ['6–8', [8, 7, 6], '12–15', 'pesada'],
  ['12–15', [15, 13, 12], '6–8', 'leve'],
  ['6–8', [8, 8, 8], '8–10', null],
  ['8–10', [10, 9, 8], '6–8', null],
  ['6–8', [8, 8], '6–8', null],
])('de %s com %j para %s: %s', (antes, reps, depois, aviso) => {
  expect(F.avisoDeFaixa({ ...upper.itens[0]!, reps: depois }, [vez(antes, reps)])).toBe(aviso)
})

test('sem aviso quando a faixa nova já tem histórico, sem histórico nenhum ou sem carga', () => {
  const novo = { ...upper.itens[0]!, reps: '12–15' }
  expect(F.avisoDeFaixa(novo, [vez('6–8', [8]), vez('12–15', [12], 25)])).toBeNull()
  expect(F.avisoDeFaixa(novo, [])).toBeNull()
  expect(F.avisoDeFaixa({ ...novo, exercicio: 'elevacao-pernas' }, [vez('6–8', [8], null, 'elevacao-pernas')])).toBeNull()
})

test('o teste marcado começa na carga dada, e a ficha do histórico vai sem marcas', () => {
  const t = F.ajustar(upper, 'supino-reto', { series: 4, reps: '12–15', descanso: 150, testar: true })
  const s = criar(t, agora, { inicioDoTeste: () => 35 })
  expect(s.itens[0]!.refazer).toEqual({ kg: 35, desde: agora.toISOString() })
  expect(s.itens[1]).not.toHaveProperty('refazer')
  expect(s.ficha).not.toHaveProperty('editada')
  expect(s.ficha.itens[0]).not.toHaveProperty('testar')
})

test('começar o teste apaga só a marca da mesma faixa', () => {
  const t = F.ajustar(upper, 'supino-reto', { series: 4, reps: '12–15', descanso: 150, testar: true })
  expect(F.testeComecou(t, 'supino-reto', '6–8')).toBe(t)
  expect(F.testeComecou(t, 'supino-reto', '12–15').itens[0]).not.toHaveProperty('testar')
})

test('a troca no treino lembra o lugar da ficha, mesmo em duas trocas', () => {
  const s = trocar(trocar(criar(upper, agora), 'supino-maquina'), 'supino-smith')
  expect(s.itens[0]).toMatchObject({ exercicio: 'supino-smith', noLugarDe: 'supino-reto' })
  expect(trocar(s, 'supino-maquina', true).itens[0]!.noLugarDe).toBe('supino-maquina')
  const feita = fazer(criar(upper, agora), { kg: 60, n: 8 }, agora, { vistas: 0, exercicio: 'supino-reto' })
  expect(trocar(feita, 'supino-maquina', true).itens[1]).toMatchObject({ series: 3 })
})

test('a revisão automática não toca em ficha editada', () => {
  const push = { ...plano[2]!, editada: true as const, itens: [{ ...plano[2]!.itens[0]!, exercicio: 'elevacao-lateral-polia' }] }
  expect(revisarFicha(push, ['ombro'])).toBe(push)
})

test('a sugestão respeita limitação, ficha e preferência, e existe para todo exercício proibido fora de fichas cheias', () => {
  for (const limitacao of ['ombro', 'joelho', 'lombar', 'punho'] as const) {
    for (const [id, e] of Object.entries(EXERCICIOS)) {
      if (!e.evitar?.includes(limitacao)) continue
      const troca = sugestaoDeTroca(id, [id], [limitacao], 'maquinas')
      expect(troca, id).toBeDefined()
      expect(EXERCICIOS[troca!]!.evitar ?? [], id).not.toContain(limitacao)
    }
  }
  const opcoes = alternativas('agachamento-livre', ['agachamento-livre'], ['joelho'], 'maquinas')
  expect(opcoes).toContain(sugestaoDeTroca('agachamento-livre', ['agachamento-livre'], ['joelho'], 'maquinas'))
})

test('o catálogo não oferece o que está na ficha nem o proibido, e começa pelos músculos dela', () => {
  const grupos = catalogo(ids(upper), ['ombro'], 'maquinas')
  const todos = grupos.flatMap((g) => g.ids)
  for (const id of todos) {
    expect(ids(upper)).not.toContain(id)
    expect(EXERCICIOS[id]!.evitar ?? []).not.toContain('ombro')
  }
  expect(grupos[0]!.musculo).toBe('Peito')
  expect(grupos.at(-1)!.musculo).not.toBe('Peito')
  expect(TREINO_IDS).toHaveLength(5)
})
