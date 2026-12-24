import Dexie from 'dexie'
import { beforeEach, expect, test } from 'vitest'
import { INICIO, ponto } from '../features/corrida/simulador'
import { concluirOnboarding } from './acoes'
import { arquivoDoBackup, lerBackup, montarBackup, restaurarBackup } from './backup'
import { Banco, banco } from './banco'
import { anotarTeste, apagarTeste, encerrarTeste, gravarPontos, iniciarTeste, interromper, pontosDe, registrarEventos, retomarTeste } from './gps'
import { iniciarTreino } from './sessao'
import { pessoa } from './teste'

const s = (segundo: number) => INICIO + segundo * 1000
const reta = (teste: number, de: number, ate: number) =>
  Array.from({ length: ate - de + 1 }, (_, i) => ({ ...ponto(de + i, [3 * (de + i), 0]), teste }))
const teste = async (id: number) => (await banco.testesGps.get(id))!

beforeEach(async () => {
  await Promise.all(banco.tables.map((t) => t.clear()))
  await concluirOnboarding(pessoa)
})

test('grava os pontos brutos e, ao encerrar, a distância com a regra usada', async () => {
  const id = await iniciarTeste({ bateriaInicio: 80 }, s(0))
  await gravarPontos(reta(id, 0, 100))
  await gravarPontos([{ ...ponto(101, [303, 0], 90), teste: id }])
  await encerrarTeste(id, s(102))
  expect(await pontosDe(id)).toHaveLength(102)
  const t = await teste(id)
  expect(t).toMatchObject({ inicio: s(0), fim: s(102), bateriaInicio: 80, bateriaFim: null, resultado: { regra: 1 } })
  expect(t.resultado!.distancia).toBeCloseTo(300, -1)
})

test('só existe um teste aberto por vez, mesmo com toque duplo', async () => {
  const r = await Promise.allSettled([iniciarTeste({ bateriaInicio: null }, s(0)), iniciarTeste({ bateriaInicio: null }, s(0))])
  expect(r.map((x) => x.status).sort()).toEqual(['fulfilled', 'rejected'])
  expect(await banco.testesGps.count()).toBe(1)
})

test('com treino em andamento, não começa', async () => {
  await iniciarTreino((await banco.plano.toCollection().first())!.id)
  await expect(iniciarTeste({ bateriaInicio: null }, s(0))).rejects.toThrow(/treino/)
  expect(await banco.testesGps.count()).toBe(0)
})

test('app fechado: encerrar vale no último registro, e não agora', async () => {
  const id = await iniciarTeste({ bateriaInicio: null }, s(0))
  await gravarPontos(reta(id, 0, 60))
  await registrarEventos(id, [{ tipo: 'saiu', em: s(61) }])
  await interromper(id)
  expect(await teste(id)).toMatchObject({ fim: s(61), eventos: [{ tipo: 'saiu', em: s(61) }, { tipo: 'fechado', em: s(61) }] })
  expect((await teste(id)).resultado!.distancia).toBeCloseTo(180, -1)
})

test('app fechado sem nenhum aviso: continuar marca o fechamento no último ponto', async () => {
  const id = await iniciarTeste({ bateriaInicio: null }, s(0))
  await gravarPontos(reta(id, 0, 60))
  await retomarTeste(id, s(200))
  expect((await teste(id)).eventos).toEqual([{ tipo: 'fechado', em: s(60) }, { tipo: 'voltou', em: s(200) }])
  expect((await teste(id)).fim).toBeNull()
})

test('apagar leva os pontos daquele teste, e só os dele', async () => {
  const a = await iniciarTeste({ bateriaInicio: null }, s(0))
  await gravarPontos(reta(a, 0, 5))
  await encerrarTeste(a, s(5))
  const b = await iniciarTeste({ bateriaInicio: null }, s(10))
  await gravarPontos(reta(b, 10, 12))
  await apagarTeste(a)
  expect(await banco.testesGps.count()).toBe(1)
  expect(await banco.pontosGps.count()).toBe(3)
})

test('anota bateria e calor depois', async () => {
  const id = await iniciarTeste({ bateriaInicio: null }, s(0))
  await encerrarTeste(id, s(5))
  await anotarTeste(id, { bateriaInicio: 90, bateriaFim: 84 })
  await anotarTeste(id, { esquentou: 'pouco' })
  expect(await teste(id)).toMatchObject({ bateriaInicio: 90, bateriaFim: 84, esquentou: 'pouco' })
})

test('o percurso nunca entra no backup', async () => {
  const id = await iniciarTeste({ bateriaInicio: null }, s(0))
  await gravarPontos(reta(id, 0, 5))
  const texto = await arquivoDoBackup(await montarBackup()).text()
  expect(texto).not.toMatch(/gps|"lat"|"lon"|precisao/i)
  expect(JSON.parse(texto).formato).toBe(9)
})

test('restaurar não apaga nem traz percursos, nem de um arquivo mexido', async () => {
  const id = await iniciarTeste({ bateriaInicio: null }, s(0))
  await gravarPontos(reta(id, 0, 5))
  const b = JSON.parse(await arquivoDoBackup(await montarBackup()).text())
  b.dados.testesGps = [{ id: 99, inicio: 'x' }]
  b.dados.pontosGps = []
  await restaurarBackup(lerBackup(JSON.stringify(b)))
  expect((await banco.testesGps.toArray()).map((t) => t.id)).toEqual([id])
  expect(await banco.pontosGps.count()).toBe(6)
})

test('um banco da versão 4 abre na nova com tudo no lugar', async () => {
  const nome = 'atualizacao-4'
  const velho = new Dexie(nome)
  const tabelas = {
    perfil: 'id', plano: 'id', treinosFeitos: 'data', pesos: 'data', cinturas: 'data', agua: 'data', config: 'id', emAndamento: 'id',
    guias: 'exercicio', dieta: 'id', cardapio: 'data', refeicoes: 'id, data', alimentos: 'id',
  }
  velho.version(4).stores(tabelas)
  const antes: Record<string, unknown[]> = {}
  for (const t of Object.keys(tabelas)) {
    antes[t] = await banco.table(t).toArray()
    await velho.table(t).bulkAdd(antes[t]!)
  }
  expect(antes.plano!.length).toBeGreaterThan(0)
  velho.close()
  const novo = new Banco(nome)
  for (const t of Object.keys(tabelas)) expect(await novo.table(t).toArray(), t).toEqual(antes[t])
  expect(await novo.testesGps.count()).toBe(0)
  novo.close()
  await Dexie.delete(nome)
})
