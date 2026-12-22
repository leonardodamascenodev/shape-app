import { expect, test } from 'vitest'
import { meta, pedeTroca, volume, recordesDe } from './cargas'
import type { Regras } from './degraus'
import { faixa, validas, type ItemSessao, type Resposta, type Serie } from './series'
import { estadoTeste, inicioDoNovoTeste, revalidar } from './teste'
import { motivoDaCarga } from './textos'

const FLEXORA = { exercicio: 'mesa-flexora', nome: 'Mesa flexora', series: 3, reps: '10–12', descanso: 60 }
const tres: Regras = { rir: '3', inicial: 20 }
const um: Regras = { rir: '1–2', inicial: 20 }
let relogio = 0
const em = () => new Date(1.7e12 + relogio++ * 60_000).toISOString()
const vazio = (extra: Partial<ItemSessao> = {}): ItemSessao => ({ ...FLEXORA, feitas: [], ...extra })
const com = (item: ItemSessao, ...s: Partial<Serie>[]): ItemSessao => ({ ...item, feitas: [...item.feitas, ...s.map((x) => ({ kg: 20, n: 10, em: em(), ...x }))] })

/** Faz o que o app manda, respondendo na ordem, e devolve as cargas testadas. */
function testar(respostas: Resposta[], regras: Regras = tres, inicio = vazio(), anteriores: ItemSessao[] = []) {
  let item = inicio
  const cargas: number[] = []
  for (const teste of respostas) {
    const e = estadoTeste(item, anteriores, regras)
    if (e?.fase !== 'testar') throw new Error(`o teste acabou antes de "${teste}"`)
    cargas.push(e.kg)
    item = com(item, { kg: e.kg, n: faixa(item.reps).min, aquecimento: true, teste: 'esperando' })
    expect(estadoTeste(item, anteriores, regras)?.fase).toBe('perguntar')
    item = revalidar({ ...item, feitas: item.feitas.map((s, i, t) => (i === t.length - 1 ? { ...s, teste } : s)) }, anteriores, regras)
  }
  return { cargas, item, estado: estadoTeste(item, anteriores, regras) }
}

test.each<[string, Resposta[], Regras, number[], object]>([
  ['2–3: certa', ['2-3'], tres, [20], { fase: 'fim', kg: 20, fechou: true }],
  ['4–5 com ficha de 3: certa', ['4-5'], tres, [20], { fase: 'fim', kg: 20, fechou: true }],
  ['4–5 com ficha de 1–2: um degrau', ['4-5'], um, [20], { fase: 'testar', kg: 25 }],
  ['6 ou mais: cerca de 25%', ['6+'], { ...tres, inicial: 60 }, [60], { fase: 'testar', kg: 75 }],
  ['0–1: um degrau a menos', ['0-1'], { ...tres, inicial: 60 }, [60], { fase: 'testar', kg: 55 }],
  ['não cheguei: 20% a menos', ['nao-cheguei'], { ...tres, inicial: 60 }, [60], { fase: 'testar', kg: 50 }],
  ['não sei: a mesma', ['nao-sei'], tres, [20], { fase: 'testar', kg: 20 }],
  ['leve e depois certa', ['6+', '6+', '2-3'], tres, [20, 25, 30], { fase: 'fim', kg: 30, fechou: true }],
  ['até 5 enquanto sobrarem 6 ou mais', ['6+', '6+', '6+', '6+', '6+'], tres, [20, 25, 30, 35, 45], { fase: 'fim', kg: 45, fechou: false }],
  ['3 sem fechar', ['4-5', '4-5', '4-5'], um, [20, 25, 30], { fase: 'fim', kg: 30, fechou: false }],
  ['o 4º só vem depois de "6 ou mais"', ['6+', '6+', '6+', '4-5'], um, [20, 25, 30, 35], { fase: 'fim', kg: 35, fechou: false }],
  ['entre dois degraus, fica a menor', ['6+', '0-1'], tres, [20, 25], { fase: 'fim', kg: 20, fechou: true }],
  ['volta entre a leve e a pesada', ['6+', 'nao-cheguei'], { ...tres, inicial: 60 }, [60, 75], { fase: 'testar', kg: 65 }],
  ['pesada até o limite: um degrau abaixo da última', ['0-1', '0-1', '0-1'], { ...tres, inicial: 60 }, [60, 55, 50], { fase: 'fim', kg: 45, fechou: false }],
  ['3 vezes "não sei": fica a mesma', ['nao-sei', 'nao-sei', 'nao-sei'], tres, [20, 20, 20], { fase: 'fim', kg: 20, fechou: false }],
  ['a menor carga pesou', ['0-1'], { ...tres, inicial: 5 }, [5], { fase: 'fim', kg: 5, pesada: true }],
])('teste de carga: %s', (_nome, respostas, regras, cargas, fim) => {
  const r = testar(respostas, regras)
  expect(r.cargas).toEqual(cargas)
  expect(r.estado).toMatchObject(fim)
})

test('nunca volta a uma carga que já pesou, em qualquer sequência', () => {
  const opcoes: Resposta[] = ['nao-cheguei', '0-1', '2-3', '4-5', '6+', 'nao-sei']
  for (const regras of [tres, um]) {
    for (const id of ['mesa-flexora', 'leg-press', 'rosca-martelo', 'supino-reto', 'stiff-smith']) {
      const explorar = (item: ItemSessao, teto: number, n: number) => {
        const e = estadoTeste(item, [], { ...regras, inicial: 40 })!
        if (e.fase === 'perguntar') throw new Error('pergunta sem resposta')
        if (!(e.fase === 'fim' && e.pesada)) expect(e.kg).toBeLessThan(teto)
        if (e.fase === 'fim') return
        expect(n).toBeLessThan(5)
        for (const teste of opcoes) {
          const pesou = ['nao-cheguei', '0-1'].includes(teste)
          explorar(com(item, { kg: e.kg, aquecimento: true, teste }), pesou ? Math.min(teto, e.kg) : teto, n + 1)
        }
      }
      explorar(vazio({ exercicio: id }), Infinity, 0)
    }
  }
})

test('o teste que acertou é a 1ª série; os leves ficam fora de contagem, volume e recordes', () => {
  const { item } = testar(['6+', '2-3'])
  expect(validas(item)).toMatchObject([{ kg: 25, n: 10 }])
  expect(volume([item])).toBe(250)
  expect(recordesDe(item, [])).toEqual([])
  expect(meta(item, [], tres)).toEqual({ kg: 25, n: 10 })
  expect(motivoDaCarga(item, [], tres)).toMatch(/seu teste/)
  // Voltou para uma carga já testada: a 1ª série ainda é para fazer.
  expect(validas(testar(['6+', '0-1']).item)).toEqual([])
})

test('sem fechar, continua no próximo treino; se treinou com outra carga, vale a dela', () => {
  const { item } = testar(['6+', '6+', '6+', '6+', '6+'])
  expect(meta(item, [], tres)).toEqual({ kg: 45, n: 10 })
  const treino = com(item, { kg: 45 }, { kg: 45 }, { kg: 45 })
  expect(estadoTeste(vazio(), [treino], tres)).toEqual({ fase: 'testar', kg: 55, numero: 1, origem: 'continua' })
  const segundo = testar(['0-1', '2-3'], tres, vazio(), [treino])
  expect(segundo.cargas).toEqual([55, 50])
  expect(validas(segundo.item)).toHaveLength(1)
  // Fechou: o terceiro treino segue a progressão normal.
  expect(estadoTeste(vazio(), [com(segundo.item, { kg: 50 }, { kg: 50 }), treino], tres)).toBeNull()

  const aMao = com(item, { kg: 70 }, { kg: 70 }, { kg: 70 })
  expect(estadoTeste(vazio(), [aMao], tres)).toBeNull()
  expect(meta(vazio(), [aMao], tres)).toEqual({ kg: 70, n: 11 })
})

test('quem tem histórico, ou já começou sem teste, não testa', () => {
  expect(estadoTeste(vazio(), [com(vazio(), {})], tres)).toBeNull()
  expect(estadoTeste(com(vazio(), {}), [], tres)).toBeNull()
  expect(estadoTeste(vazio({ exercicio: 'prancha' }), [], tres)).toBeNull()
  expect(estadoTeste(vazio({ exercicio: 'barra-fixa' }), [], tres)).toBeNull()
  expect(estadoTeste(com(vazio(), { aquecimento: true }), [], tres)?.fase).toBe('testar')
})

test('refazer: começa abaixo, e as séries de antes não puxam a carga antiga', () => {
  expect(inicioDoNovoTeste('mesa-flexora', 60)).toBe(55)
  expect(inicioDoNovoTeste('mesa-flexora', 5)).toBe(5)
  const antes = [com(vazio(), { kg: 60 }, { kg: 60 }, { kg: 60 })]
  const comecado = com(vazio(), { kg: 60 }, { kg: 60 })
  const refeito = { ...comecado, refazer: { kg: 55, desde: em() } }
  expect(meta(refeito, antes, tres)).toEqual({ kg: 55, n: 10 })
  const { item } = testar(['0-1', '2-3'], tres, refeito, antes)
  expect(validas(item).map((s) => s.kg)).toEqual([60, 60, 50])
  expect(meta(item, antes, tres)).toEqual({ kg: 50, n: 10 })
  expect(meta(vazio(), [item, ...antes], tres)).toEqual({ kg: 50, n: 11 })
})

test('corrigir ou apagar um teste refaz a carga e a contagem', () => {
  const { item } = testar(['6+', '2-3'])
  const [leve, certa] = item.feitas
  const semCerta = revalidar({ ...item, feitas: [leve!] }, [], tres)
  expect(estadoTeste(semCerta, [], tres)).toMatchObject({ fase: 'testar', kg: 25 })
  const naoChegou = revalidar({ ...item, feitas: [leve!, { ...certa!, n: 7 }] }, [], tres)
  expect(validas(naoChegou)).toEqual([])
  expect(estadoTeste(naoChegou, [], tres)).toMatchObject({ fase: 'fim', kg: 20 })
  // Apagada depois de outras séries: não volta a testar.
  expect(estadoTeste(com({ ...item, feitas: [leve!] }, { kg: 25 }), [], tres)?.fase).toBe('fim')
})

test('mudar o degrau no meio do teste vale para a próxima carga', () => {
  const { item } = testar(['6+'])
  expect(estadoTeste(item, [], { ...tres, degrau: 2 })).toMatchObject({ kg: 24 })
})

test('a menor carga pesada oferece a troca, e não conta como série', () => {
  const r = { ...tres, inicial: 5 }
  const { item } = testar(['nao-cheguei'], r)
  expect(pedeTroca(item, [], r)).toBe(true)
  expect(validas(item)).toEqual([])
  expect(meta(item, [], r)).toEqual({ kg: 5, n: 10 })
})

// ---- Achados da revisão independente ----

test('Smith só com a barra: "6 ou mais" sobe, e só um teste pesado pede troca', () => {
  const smith = { ...tres, inicial: 0 }
  const r = testar(['6+', '6+', '2-3'], smith, vazio({ exercicio: 'stiff-smith' }))
  expect(r.cargas).toEqual([0, 2.5, 5])
  expect(r.estado).toMatchObject({ fase: 'fim', kg: 5, fechou: true })
  expect(testar(['0-1'], smith, vazio({ exercicio: 'stiff-smith' })).estado).toMatchObject({ kg: 0, pesada: true })
})

test('teste herdado de outra faixa é julgado pela faixa em que foi feito', () => {
  const seis = { reps: '6–8' }
  const { item } = testar(['6+', '6+', '6+', '6+', '6+'], tres, vazio(seis))
  const treino = com(item, { kg: 45, n: 6 }, { kg: 45, n: 6 }, { kg: 45, n: 6 })
  expect(estadoTeste(vazio(), [treino], tres)).toMatchObject({ fase: 'testar', kg: 55 })
})

test('teste interrompido, sem nenhuma série, continua no próximo treino', () => {
  const { item } = testar(['6+', '6+'])
  expect(estadoTeste(vazio(), [item], tres)).toMatchObject({ fase: 'testar', kg: 30, numero: 1, origem: 'continua' })
  const leve = testar(['6+', '0-1']).item
  expect(estadoTeste(vazio(), [leve], tres)).toMatchObject({ fase: 'fim', kg: 20 })
  expect(meta(vazio(), [leve], tres)).toEqual({ kg: 20, n: 10 })
  // Refazer interrompido também continua, mesmo com séries de antes dele.
  const antes = com(vazio(), { kg: 60 }, { kg: 60 })
  const refeito = testar(['0-1'], tres, { ...antes, refazer: { kg: 55, desde: em() } }).item
  expect(estadoTeste(vazio(), [refeito], tres)).toMatchObject({ fase: 'testar', kg: 50 })
})

test('"Por que essa carga?" não diz que faltou repetição quando a meta foi batida', () => {
  const semFechar = com(testar(['6+', '6+', '6+', '6+', '6+']).item, { kg: 45 })
  expect(motivoDaCarga(semFechar, [], tres)).toMatch(/continua no próximo treino/)
  expect(motivoDaCarga(com(testar(['6+', '0-1']).item, { kg: 20 }), [], tres)).toMatch(/seu teste/)
  expect(motivoDaCarga(com(testar(['6+', '0-1']).item, { kg: 20, n: 8 }), [], tres)).toMatch(/fez menos/)
  const refeito = testar(['2-3'], tres, { ...com(vazio(), { kg: 60 }), refazer: { kg: 55, desde: em() } }).item
  expect(motivoDaCarga(refeito, [], tres)).toMatch(/seu teste/)
  expect(motivoDaCarga(com(refeito, { kg: 50 }), [], tres)).toMatch(/mudou a carga/)
})

test('mudar a carga inicial só vale para quem ainda não começou o teste', () => {
  const nova = { ...tres, inicial: 35 }
  const comecado = testar(['6+']).item
  expect(estadoTeste(vazio(), [], nova)).toMatchObject({ kg: 35, origem: 'inicio' })
  expect(estadoTeste(comecado, [], nova)).toEqual(estadoTeste(comecado, [], tres)) // no meio do treino
  expect(estadoTeste(vazio(), [comecado], nova)).toEqual(estadoTeste(vazio(), [comecado], tres)) // continua no próximo
  expect(estadoTeste(vazio(), [com(vazio(), {})], nova)).toBeNull() // já tem carga
})
