import { expect, test } from 'vitest'
import { EXERCICIOS, livre, proibido } from './exercicios'
import { gerarPlano, revisarFicha, type Limitacao, type Treino } from './plano'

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

test('com preferência por máquinas, cada livre vira a máquina combinada, com as mesmas séries e repetições', () => {
  const misto = gerarPlano(base)
  const plano = gerarPlano({ ...base, preferencia: 'maquinas' })
  expect(plano.map(nomes)).toEqual([
    ['supino-maquina', 'remada-maquina', 'desenvolvimento-maquina', 'puxada-frontal', 'rosca-polia', 'triceps-corda'],
    ['agachamento-hack', 'stiff-smith', 'leg-press', 'mesa-flexora', 'panturrilha-em-pe', 'abdominal-maquina'],
    ['supino-inclinado-maquina', 'supino-maquina', 'crucifixo-maquina', 'desenvolvimento-maquina', 'elevacao-lateral-polia', 'triceps-corda'],
    ['puxada-neutra', 'remada-baixa', 'remada-maquina', 'face-pull', 'rosca-martelo-polia', 'rosca-scott-maquina'],
    ['leg-press', 'gluteo-polia', 'cadeira-extensora', 'mesa-flexora', 'panturrilha-sentado', 'abdominal-polia', 'prancha'],
  ])
  const alvo = (p: typeof plano) => p.map((t) => t.itens.map((i) => [i.series, i.reps]))
  expect(alvo(plano)).toEqual(alvo(misto))
  expect(plano[4]!.itens[1]).toMatchObject({ descanso: 60, porLado: true })
  expect(plano[4]!.itens[0]!.porLado).toBeUndefined()
})

test('sem preferência é o mesmo que misto', () => {
  expect(gerarPlano({ ...base, preferencia: 'misto' })).toEqual(gerarPlano(base))
})

test('com máquinas, nenhuma limitação repete, libera proibido ou deixa livre sem necessidade', () => {
  const todas: Limitacao[] = ['ombro', 'joelho', 'lombar', 'punho']
  for (let mascara = 0; mascara < 16; mascara++)
    for (const experiencia of ['iniciante', 'intermediario'] as const)
      for (const minutos of [45, 60, 75] as const) {
        const limitacoes = todas.filter((_, i) => mascara & (1 << i))
        for (const treino of gerarPlano({ experiencia, minutos, limitacoes, preferencia: 'maquinas' })) {
          const ids = nomes(treino)
          expect(ids.length).toBeGreaterThanOrEqual(3)
          expect(new Set(ids).size).toBe(ids.length)
          for (const id of ids) {
            expect(proibido(id, limitacoes)).toBe(false)
            if (livre(id)) for (const m of EXERCICIOS[id]!.maquinas!) expect(proibido(m, limitacoes) || ids.includes(m), `${id} → ${m}`).toBe(true)
          }
        }
      }
})

test('todo exercício livre tem equivalente em máquina, e a máquina não é livre', () => {
  for (const id of Object.keys(EXERCICIOS).filter(livre)) {
    expect(EXERCICIOS[id]!.maquinas?.length, id).toBeGreaterThan(0)
    for (const m of EXERCICIOS[id]!.maquinas!) expect(EXERCICIOS[m] && !livre(m), m).toBe(true)
  }
})

test('com limitação no ombro, uma elevação lateral só, na polia, com as séries da que saiu', () => {
  const todas: Limitacao[] = ['joelho', 'lombar', 'punho']
  for (let mascara = 0; mascara < 8; mascara++)
    for (const experiencia of ['iniciante', 'intermediario'] as const)
      for (const preferencia of ['misto', 'maquinas'] as const)
        for (const minutos of [45, 60, 75] as const) {
          const limitacoes: Limitacao[] = ['ombro', ...todas.filter((_, i) => mascara & (1 << i))]
          const push = gerarPlano({ experiencia, minutos, limitacoes, preferencia })[2]!
          const elevacoes = push.itens.filter((i) => i.exercicio.startsWith('elevacao-lateral'))
          expect(elevacoes).toMatchObject([{ exercicio: 'elevacao-lateral-polia', series: experiencia === 'iniciante' ? 3 : 4, reps: '12–15', porLado: true }])
        }
})

const antiga = (): Treino => {
  const push = gerarPlano({ ...base, minutos: 75 })[2]!
  const elevacao = (exercicio: string, nome: string, series: number) => ({ exercicio, nome, series, reps: '12–15', descanso: 60 })
  return {
    ...push,
    itens: [
      push.itens[0]!,
      { ...push.itens[1]!, exercicio: 'supino-smith', nome: 'Supino reto no Smith', series: 5 },
      elevacao('elevacao-lateral-polia', 'Elevação lateral na polia', 3),
      elevacao('elevacao-lateral-halteres', 'Elevação lateral com halteres', 4),
      push.itens[5]!,
    ],
  }
}

test('revisar a ficha salva junta as elevações e não toca no resto, nem no que foi trocado', () => {
  const ficha = antiga()
  const nova = revisarFicha(ficha, ['ombro'])
  expect(nova.itens).toEqual([
    ficha.itens[0],
    ficha.itens[1],
    { ...ficha.itens[2], series: 4, porLado: true },
    ficha.itens[4],
  ])
  expect(revisarFicha(nova, ['ombro'])).toEqual(nova)
})

test('revisar sem limitação no ombro só marca "cada lado"; ficha sem a polia fica idêntica', () => {
  const ficha = antiga()
  const nova = revisarFicha(ficha, [])
  expect(nova.itens).toEqual(ficha.itens.map((i) => (i.exercicio === 'elevacao-lateral-polia' ? { ...i, porLado: true } : i)))
  for (const t of gerarPlano(base)) expect(revisarFicha(t, ['ombro'])).toBe(t)
})
