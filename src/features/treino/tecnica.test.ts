import { expect, test } from 'vitest'
import { preencher, sugerir, type ItemSessao, type Serie } from './cargas'
import { GUIA } from './guia'
import { corrigir, type Sessao } from './sessao'
import { blocoDaSerie, type Tecnica } from './tecnica'
import { motivoDaCarga } from './textos'

let relogio = 0
const serie = (n: number, t: Tecnica = {}): Serie => ({ kg: 40, n, em: new Date(1.7e12 + relogio++ * 1000).toISOString(), ...t })
const vez = (...feitas: Serie[]): ItemSessao => ({ exercicio: 'supino-maquina', nome: 'Supino máquina', series: 2, reps: '8–10', descanso: 90, feitas })
const nao: Tecnica = { tecnica: 'nao', faltou: 1 }
const guia = GUIA['supino-maquina']!
const pontos = guia.confere.map((c) => c.texto)

test('bater o topo com um "Não deu" segura a carga; repetir sem ele libera', () => {
  const ruim = vez(serie(10, nao), serie(10, { tecnica: 'deu' }))
  expect(sugerir(vez(), [ruim])).toEqual({ kg: 40, motivo: 'tecnica' })
  expect(preencher(vez(), [ruim])).toEqual({ kg: 40, n: 10 })
  expect(motivoDaCarga(vez(), [ruim])).toMatch(/Acerte a posição/)
  expect(sugerir(vez(), [vez(serie(10), serie(10)), ruim])).toEqual({ kg: 45, motivo: 'subir' })
})

test('sem resposta, vale a regra de sempre; abaixo do topo, "Não deu" não muda a sugestão', () => {
  expect(sugerir(vez(), [vez(serie(10), serie(10))]).motivo).toBe('subir')
  expect(sugerir(vez(), [vez(serie(10), serie(9, nao))]).motivo).toBe('manter')
  const abaixo = vez(serie(6, nao), serie(6, nao))
  expect(sugerir(vez(), [abaixo, abaixo, abaixo]).motivo).toBe('descer')
})

test('"Não deu" numa série extra não segura a carga', () => {
  expect(sugerir(vez(), [vez(serie(10), serie(10), serie(10, nao))]).motivo).toBe('subir')
})

test('antes da 1ª série, os 2 pontos; depois, uma dica que só muda no treino seguinte', () => {
  expect(blocoDaSerie(vez(), [])).toEqual({ tipo: 'conferir', pontos })
  const dica = (anteriores: ItemSessao[], feitas = 1) => blocoDaSerie(vez(...Array.from({ length: feitas }, () => serie(8))), anteriores)
  expect(dica([])).toEqual({ tipo: 'dica', texto: guia.dicas[0] })
  expect(dica([], 2)).toEqual(dica([]))
  expect(dica([vez(serie(8))])).toEqual({ tipo: 'dica', texto: guia.dicas[1] })
  expect(dica(Array(3).fill(vez(serie(8))))).toEqual({ tipo: 'dica', texto: guia.dicas[0] })
})

test('o que não deu certo fica na tela até responder "Deu", mesmo em outro treino', () => {
  const acertar = { tipo: 'acertar', texto: guia.confere[1].dica }
  expect(blocoDaSerie(vez(serie(8, nao)), [])).toEqual(acertar)
  expect(blocoDaSerie(vez(serie(8, nao), serie(8)), [])).toEqual(acertar)
  expect(blocoDaSerie(vez(), [vez(serie(8, nao))])).toEqual(acertar)
  expect(blocoDaSerie(vez(serie(8, { tecnica: 'deu' })), [vez(serie(8, nao))])?.tipo).toBe('dica')
  expect(blocoDaSerie(vez(serie(8, { tecnica: 'nao' })), [])).toEqual({ tipo: 'conferir', pontos })
})

test('exercício que saiu do catálogo não tem bloco', () => {
  expect(blocoDaSerie({ ...vez(), exercicio: 'antigo' }, [])).toBeNull()
})

test('corrigir a resposta apaga o ponto que faltava', () => {
  const s = serie(8, nao)
  const sessao = { itens: [vez(s)], atual: 0, descanso: null } as unknown as Sessao
  const [nova] = corrigir(sessao, s.em, { kg: 40, n: 8, tecnica: 'deu' }).itens[0]!.feitas
  expect(nova).toStrictEqual({ kg: 40, n: 8, em: s.em, tecnica: 'deu' })
  expect(corrigir(sessao, s.em, { kg: 40, n: 8 }).itens[0]!.feitas[0]).toStrictEqual({ kg: 40, n: 8, em: s.em })
})

test('quando a carga sobe, o "Não deu" de um treino antigo não volta como "acertar"', () => {
  const topo = vez(serie(10), serie(10))
  const antes = [topo, vez(serie(8, nao))]
  expect(sugerir(vez(), antes).motivo).toBe('subir')
  expect(blocoDaSerie(vez(), antes)?.tipo).toBe('conferir')
  expect(blocoDaSerie(vez(serie(8)), antes)?.tipo).toBe('dica')
  expect(blocoDaSerie(vez(serie(8, nao)), antes)?.tipo).toBe('acertar') // resposta de hoje vale
})
