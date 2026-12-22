import sharp from 'sharp'
import { expect, test } from 'vitest'
import { EXERCICIOS, livre } from './exercicios'
import { tamanho } from './ativo/Demonstracao'
import { alternativas, GUIA, type Ponto } from './guia'
import { gerarPlano } from './plano'

const ids = Object.keys(EXERCICIOS)

test.each(ids)('%s tem fotos, movimento desenhado e textos curtos', async (id) => {
  const guia = GUIA[id]!
  for (const i of [0, 1]) {
    const { width, height } = await sharp(`public/exercicios/${id}-${i}.webp`).metadata()
    expect([width, height]).toEqual(tamanho(id))
  }
  const [largura, altura] = tamanho(id)
  const [x, y, w, h] = guia.recorte
  expect(x >= 0 && y >= 0 && x + w <= largura && y + h <= altura).toBe(true)
  for (const [px, py] of [...guia.setas.flat(), ...guia.confere.map((c) => c.em)] as Ponto[]) {
    expect(px >= x && px <= x + w && py >= y && py <= y + h, `${px},${py}`).toBe(true)
  }

  // Cada volta ao ponto de partida tem uma parte que levanta o peso e outra que o segura.
  if (id === 'prancha') expect(guia.volta).toBeUndefined()
  else {
    expect(guia.setas.length).toBeGreaterThan(0)
    expect([guia.ida, guia.volta!].filter((f) => f.forca)).toHaveLength(1)
  }
  expect(guia.dicas).toHaveLength(3)
  expect([2, 3]).toContain(guia.erros.length)
  const frases = [guia.ida.frase, guia.volta?.frase ?? '', ...guia.dicas, ...guia.confere.map((c) => c.dica)]
  for (const f of frases) expect(f.length, f).toBeLessThanOrEqual(60)
  for (const t of [...guia.confere.map((c) => c.texto), ...guia.erros.flat()]) expect(t.length, t).toBeLessThanOrEqual(36)
})

test('com a máquina ocupada, todo exercício do plano tem saída', () => {
  const planos = (['misto', 'maquinas'] as const).flatMap((preferencia) =>
    gerarPlano({ experiencia: 'intermediario', minutos: 75, limitacoes: [], preferencia }),
  )
  for (const treino of planos) {
    const naFicha = treino.itens.map((i) => i.exercicio)
    for (const id of naFicha) {
      const opcoes = alternativas(id, naFicha, [])
      expect(opcoes, id).not.toHaveLength(0)
      expect(opcoes.some((o) => naFicha.includes(o))).toBe(false)
      expect(opcoes.every((o) => GUIA[o]!.primario === GUIA[id]!.primario)).toBe(true)
    }
  }
})

test('a alternativa respeita as limitações', () => {
  expect(alternativas('supino-maquina', [], [])).toContain('supino-reto')
  expect(alternativas('supino-maquina', [], ['punho'])).not.toContain('supino-reto')
})

test('composto oferece compostos primeiro', () => {
  const opcoes = alternativas('supino-reto', [], [])
  expect(opcoes.at(-1)).toBe('crucifixo-maquina')
})

test('quem prefere máquinas vê as máquinas primeiro, sem perder os livres', () => {
  const opcoes = alternativas('supino-maquina', [], [], 'maquinas')
  expect(opcoes.slice(0, 2).sort()).toEqual(['supino-inclinado-maquina', 'supino-smith'])
  expect(opcoes.findIndex(livre)).toBe(opcoes.findLastIndex((o) => !livre(o)) + 1)
  expect(opcoes).toContain('supino-reto')
})
