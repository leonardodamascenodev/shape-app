import { expect, test } from 'vitest'
import { EXERCICIOS } from './exercicios'
import { gerarPlano, type Limitacao } from './plano'

const base = { experiencia: 'intermediario', minutos: 60, limitacoes: [] as Limitacao[] } as const
const resumo = (t: ReturnType<typeof gerarPlano>[number]) => t.itens.map((i) => `${i.nome} | ${i.series} x ${i.reps} | ${i.descanso}`)
const nomes = (t: ReturnType<typeof gerarPlano>[number]) => t.itens.map((i) => i.exercicio)

test('sem adaptações, segue as 5 fichas base na ordem', () => {
  const plano = gerarPlano(base)
  expect(plano.map((t) => t.id)).toEqual(['upper', 'lower', 'push', 'pull', 'legs'])
  expect(plano.map((t) => t.ordem)).toEqual([0, 1, 2, 3, 4])
  expect(plano.map(resumo)).toEqual([
    [
      'Supino reto com barra | 4 x 6–8 | 150',
      'Remada curvada com barra | 4 x 6–8 | 150',
      'Desenvolvimento com halteres sentado | 3 x 8–10 | 120',
      'Puxada frontal | 3 x 8–10 | 90',
      'Rosca direta com barra | 2 x 10–12 | 60',
      'Tríceps testa | 2 x 10–12 | 60',
    ],
    [
      'Agachamento livre | 4 x 6–8 | 180',
      'Stiff | 3 x 8–10 | 150',
      'Leg press 45° | 3 x 10–12 | 90',
      'Mesa flexora | 3 x 10–12 | 60',
      'Panturrilha em pé | 4 x 10–15 | 60',
      'Elevação de pernas | 3 x 10–15 | 60',
    ],
    [
      'Supino inclinado com halteres | 3 x 8–10 | 120',
      'Supino máquina | 3 x 8–10 | 90',
      'Crucifixo máquina | 3 x 12–15 | 60',
      'Desenvolvimento máquina | 3 x 10–12 | 90',
      'Elevação lateral com halteres | 4 x 12–15 | 60',
      'Tríceps na polia com corda | 3 x 10–12 | 60',
    ],
    [
      'Barra fixa | 3 x 6–10 | 150',
      'Remada baixa sentado | 3 x 10–12 | 90',
      'Remada unilateral com halter | 3 x 10–12 | 90',
      'Face pull na polia | 3 x 12–15 | 60',
      'Rosca martelo | 3 x 10–12 | 60',
      'Rosca inclinada com halteres | 2 x 12 | 60',
    ],
    [
      'Agachamento búlgaro | 3 x 8–10 | 120',
      'Elevação pélvica | 3 x 8–12 | 120',
      'Cadeira extensora | 3 x 12–15 | 60',
      'Mesa flexora | 3 x 10–12 | 60',
      'Panturrilha sentado | 3 x 12–15 | 60',
      'Abdominal na polia | 3 x 10–15 | 60',
      'Prancha | 3 x 40–60 s | 45',
    ],
  ])
  for (const t of plano) {
    expect(t.minutos).toBeLessThanOrEqual(60)
    expect(t.rir).toBe('1–2')
  }
  expect(plano[4]!.itens[0]!.porLado).toBe(true)
})

test('com 45 min, saem isoladores do fim e ficam os compostos', () => {
  const [upper] = gerarPlano({ ...base, minutos: 45 })
  expect(nomes(upper!)).toEqual(['supino-reto', 'remada-curvada', 'desenvolvimento-halteres', 'puxada-frontal'])
})

test('iniciante faz 3 séries onde seriam 4, com 3 na reserva', () => {
  const plano = gerarPlano({ ...base, experiencia: 'iniciante' })
  expect(Math.max(...plano.flatMap((t) => t.itens.map((i) => i.series)))).toBe(3)
  expect(plano[0]!.itens[4]!.series).toBe(2)
  expect(plano[0]!.rir).toBe('3')
})

test('joelho: Lower troca o agachamento, e composto que vira isolador fica leve', () => {
  const plano = gerarPlano({ ...base, limitacoes: ['joelho'] })
  expect(nomes(plano[1]!)[0]).toBe('elevacao-pelvica')
  expect(plano[4]!.itens[0]).toMatchObject({ exercicio: 'cadeira-abdutora', reps: '12–15', descanso: 60 })
  expect(plano[4]!.itens[0]!.porLado).toBeUndefined()
})

test('nenhuma combinação gera ficha vazia, repetida ou com exercício proibido', () => {
  const todas: Limitacao[] = ['ombro', 'joelho', 'lombar', 'punho']
  for (let mascara = 0; mascara < 16; mascara++)
    for (const experiencia of ['iniciante', 'intermediario'] as const)
      for (const minutos of [45, 60, 75] as const) {
        const limitacoes = todas.filter((_, i) => mascara & (1 << i))
        for (const treino of gerarPlano({ experiencia, minutos, limitacoes })) {
          const ids = nomes(treino)
          expect(ids.length).toBeGreaterThanOrEqual(3)
          expect(new Set(ids).size).toBe(ids.length)
          for (const id of ids) expect(EXERCICIOS[id]!.evitar?.some((l) => limitacoes.includes(l)) ?? false).toBe(false)
        }
      }
})
