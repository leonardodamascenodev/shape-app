import Dexie from 'dexie'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { concluir, registrar, type Sessao } from '../features/treino/sessao'
import { concluirOnboarding, ErroRegistro, lancarTreino, marcarFeito } from './acoes'
import { banco } from './banco'
import { descartarSessao, iniciarTreino, mudarSessao, salvarSessao } from './sessao'
import { pessoa } from './teste'

const atual = () => banco.emAndamento.get('eu')
const umaSerie = (s: Sessao) => registrar(concluir(s, new Date()), { kg: 60, n: 8 })

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 8, 23, 50))
  await Promise.all(banco.tables.map((t) => t.clear()))
  await concluirOnboarding(pessoa)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

test('iniciar duas vezes mantém um treino só', async () => {
  await iniciarTreino('upper')
  await mudarSessao(umaSerie)
  await iniciarTreino('upper')
  expect((await atual())!.itens[0]!.feitas).toHaveLength(1)
})

test('salvar depois da meia-noite guarda no dia em que começou, com a hora da última série', async () => {
  await iniciarTreino('upper')
  vi.setSystemTime(new Date(2026, 0, 9, 0, 20))
  await mudarSessao(umaSerie)
  vi.setSystemTime(new Date(2026, 0, 9, 0, 40))
  await salvarSessao({ esforco: 8, nota: '  bom  ' })
  const feito = await banco.treinosFeitos.get('2026-01-08')
  const ultima = new Date(2026, 0, 9, 0, 20).toISOString()
  expect(feito).toMatchObject({ treinoId: 'upper', feitoEm: ultima, sessao: { fim: ultima, esforco: 8, nota: 'bom' } })
  expect(feito!.sessao!.itens).toHaveLength(1) // só o que teve série
  expect(await atual()).toBeUndefined()
})

test('se salvar falhar no meio, o treino continua em andamento', async () => {
  await iniciarTreino('upper')
  await mudarSessao(umaSerie)
  vi.spyOn(banco.emAndamento, 'delete').mockImplementation(() => Dexie.Promise.reject(new Error('cheio')) as never)
  await expect(salvarSessao({ esforco: null, nota: '' })).rejects.toThrow()
  vi.restoreAllMocks()
  expect(await atual()).toBeDefined()
  expect(await banco.treinosFeitos.count()).toBe(0)
})

test('sem nenhuma série não há o que salvar; descartar limpa', async () => {
  await iniciarTreino('upper')
  await expect(salvarSessao({ esforco: null, nota: '' })).rejects.toThrow(ErroRegistro)
  await descartarSessao()
  expect(await atual()).toBeUndefined()
  await expect(mudarSessao(umaSerie)).rejects.toThrow(ErroRegistro)
})

test('um treino por dia, contando o que está em andamento', async () => {
  await iniciarTreino('upper')
  await expect(marcarFeito('lower')).rejects.toThrow(/em andamento/)
  vi.setSystemTime(new Date(2026, 0, 9, 9))
  await expect(lancarTreino('lower', '2026-01-08')).rejects.toThrow(/em andamento/)
  await lancarTreino('lower', '2026-01-07')
  await descartarSessao()
  await marcarFeito('push')
  await expect(iniciarTreino('pull')).rejects.toThrow(ErroRegistro)
})

test('quem vem da etapa 2 abre a versão nova com tudo no lugar', async () => {
  const nome = 'shape-migracao'
  const antigo = new Dexie(nome)
  const v1 = { perfil: 'id', plano: 'id', treinosFeitos: 'data', pesos: 'data', cinturas: 'data', agua: 'data', config: 'id' }
  antigo.version(1).stores(v1)
  await antigo.table('pesos').put({ data: '2026-01-05', kg: 60 })
  antigo.close()
  const { Banco } = await import('./banco')
  const novo = new Banco(nome)
  expect(await novo.pesos.toArray()).toEqual([{ data: '2026-01-05', kg: 60 }])
  expect(await novo.emAndamento.count()).toBe(0)
  await novo.delete()
})
