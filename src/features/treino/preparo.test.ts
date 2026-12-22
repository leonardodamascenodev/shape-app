import { expect, test } from 'vitest'
import { EXERCICIOS, info } from './exercicios'
import { GUIA } from './guia'
import { PREPARO } from './preparo'

const ids = Object.keys(EXERCICIOS)

test.each(ids)('%s: até 3 itens curtos por passo, com as marcas dentro da foto', (id) => {
  const { ajuste, posicao, pegada, regulagem } = PREPARO[id]!
  const [x, y, w, h] = GUIA[id]!.recorte
  expect(ajuste.length).toBeGreaterThanOrEqual(1)
  expect(ajuste.length).toBeLessThanOrEqual(3)
  expect(posicao.length + (pegada ? 1 : 0)).toBeGreaterThanOrEqual(2)
  expect(posicao.length + (pegada ? 1 : 0)).toBeLessThanOrEqual(3)
  for (const { texto, em } of [...ajuste, ...posicao]) {
    expect(texto.length, texto).toBeLessThanOrEqual(44)
    if (em) expect(em[0] >= x && em[0] <= x + w && em[1] >= y && em[1] <= y + h, `${texto} ${em}`).toBe(true)
  }
  if (pegada) for (const t of [pegada.palmas, pegada.largura]) expect(t.length, t).toBeLessThanOrEqual(36)
  if (regulagem) expect(regulagem.length).toBeLessThanOrEqual(80)
})

test('todo aparelho lembra da carga e tem onde anotar a regulagem', () => {
  for (const id of ids.filter((i) => ['maquina', 'smith'].includes(info(i).carga))) {
    const textos = PREPARO[id]!.ajuste.map((a) => a.texto).join(' ')
    expect(textos, id).toMatch(/pino|nilhas|Gire a barra/)
    expect(PREPARO[id]!.regulagem, id).toBeTruthy()
  }
})

test('a regra do eixo só aparece onde a máquina gira com a articulação', () => {
  const comEixo = ids.filter((id) => JSON.stringify(PREPARO[id]).includes('eixo')).sort()
  expect(comEixo).toEqual(['cadeira-extensora', 'cadeira-flexora', 'mesa-flexora', 'rosca-scott-maquina'])
})

test('no supino, as travas ficam abaixo do peito: na altura dele, a barra bateria antes', () => {
  for (const id of ['supino-reto', 'supino-smith']) {
    expect(PREPARO[id]!.ajuste[0]!.texto).toBe('Travas logo abaixo da altura do peito')
    expect(GUIA[id]!.confere[0].dica).toBe('Ajuste as travas logo abaixo da altura do peito.')
  }
})

test('a seta da elevação na polia termina na altura do ombro', () => {
  const guia = GUIA['elevacao-lateral-polia']!
  expect(guia.setas[0]![1][1]).toBeGreaterThanOrEqual(121) // altura do ombro na foto
  expect(guia.ida.frase).toMatch(/altura do ombro/)
})

test('na mesa flexora, "quadril" aponta para o quadril', () => {
  expect(PREPARO['mesa-flexora']!.posicao[1]).toEqual({ texto: 'Quadril colado no banco', em: [332, 165] })
})
