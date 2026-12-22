import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  adiarLembrete, apagarTreino, beberAgua, concluirOnboarding, desfazerAgua, ErroRegistro, escolherPreferencia, lancarTreino, marcarFeito,
  recalcularMetas, registrarPeso, salvarPerfil,
} from './acoes'
import { livre } from '../features/treino/exercicios'
import { banco } from './banco'
import { iniciarTreino } from './sessao'
import { pessoa } from './teste'

const { pesoKg: _p, cinturaCm: _c, ...perfil } = pessoa

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 8, 22, 30))
  await Promise.all(banco.tables.map((t) => t.clear()))
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

test('o onboarding grava tudo junto', async () => {
  await concluirOnboarding(pessoa)
  expect(await banco.perfil.get('eu')).toMatchObject({ nome: 'Ana Teste', criadoEm: '2026-01-08', metas: { pesoBase: 60 } })
  expect(await banco.perfil.get('eu')).not.toHaveProperty('pesoKg')
  expect(await banco.plano.count()).toBe(5)
  expect(await banco.pesos.toArray()).toEqual([{ data: '2026-01-08', kg: 60 }])
  expect(await banco.cinturas.toArray()).toEqual([{ data: '2026-01-08', cm: 70 }])
  expect(await banco.config.get('eu')).toEqual({ id: 'eu', ultimoBackup: null, adiadoAte: null, fichasRevisadas: true })
})

test('se uma gravação do onboarding falhar, nada fica pela metade', async () => {
  vi.spyOn(banco.config, 'put').mockImplementation(() => {
    throw new Error('cheio')
  })
  await expect(concluirOnboarding(pessoa)).rejects.toThrow()
  for (const t of banco.tables) expect(await t.count()).toBe(0)
})

test('concluir duas vezes seguidas deixa um perfil só', async () => {
  await Promise.all([concluirOnboarding(pessoa), concluirOnboarding(pessoa)])
  expect(await banco.perfil.count()).toBe(1)
  expect(await banco.plano.count()).toBe(5)
})

test('marcar como feito guarda a data local, a hora e a ficha', async () => {
  await concluirOnboarding(pessoa)
  await marcarFeito('upper')
  const [feito] = await banco.treinosFeitos.toArray()
  expect(feito).toMatchObject({ data: '2026-01-08', treinoId: 'upper', feitoEm: new Date(2026, 0, 8, 22, 30).toISOString() })
  expect(feito!.ficha).toEqual(await banco.plano.get('upper'))
})

test('toque duplo não grava dois treinos', async () => {
  await concluirOnboarding(pessoa)
  const [a, b] = await Promise.allSettled([marcarFeito('upper'), marcarFeito('upper')])
  expect(a.status).toBe('fulfilled')
  expect(b.status === 'rejected' && b.reason).toBeInstanceOf(ErroRegistro)
  expect(await banco.treinosFeitos.count()).toBe(1)
})

test('lança treino esquecido de ontem até 7 dias atrás, sem inventar hora', async () => {
  await concluirOnboarding(pessoa)
  await lancarTreino('upper', '2026-01-07')
  await lancarTreino('lower', '2026-01-01')
  expect(await banco.treinosFeitos.get('2026-01-07')).toMatchObject({ treinoId: 'upper', feitoEm: null })
  for (const data of ['2026-01-08', '2026-01-09', '2025-12-31', '2026-01-07'])
    await expect(lancarTreino('push', data)).rejects.toBeInstanceOf(ErroRegistro)
  expect(await banco.treinosFeitos.count()).toBe(2)
  await apagarTreino('2026-01-07')
  expect(await banco.treinosFeitos.count()).toBe(1)
})

test('preferir máquinas refaz as fichas sem tocar no histórico nem no treino em andamento, e misto desfaz', async () => {
  await concluirOnboarding({ ...pessoa, preferencia: undefined })
  await lancarTreino('upper', '2026-01-07')
  await iniciarTreino('lower')
  const [plano, feitos, sessao] = await Promise.all([banco.plano.toArray(), banco.treinosFeitos.toArray(), banco.emAndamento.toArray()])
  await escolherPreferencia('maquinas')
  expect((await banco.plano.get('upper'))!.itens.every((i) => !livre(i.exercicio))).toBe(true)
  expect(await banco.treinosFeitos.toArray()).toEqual(feitos)
  expect(await banco.emAndamento.toArray()).toEqual(sessao)
  await escolherPreferencia('misto')
  expect(await banco.plano.toArray()).toEqual(plano)
})

test('mudar limitações refaz o plano e preserva o histórico', async () => {
  await concluirOnboarding(pessoa)
  await marcarFeito('upper')
  await salvarPerfil({ ...perfil, limitacoes: ['ombro'] })
  expect((await banco.plano.get('upper'))!.itens[0]!.exercicio).toBe('supino-maquina')
  expect((await banco.treinosFeitos.get('2026-01-08'))!.ficha.itens[0]!.exercicio).toBe('supino-reto')
})

test('mudar só o nome não muda plano nem metas; mudar o objetivo usa o último peso', async () => {
  await concluirOnboarding(pessoa)
  await registrarPeso(62.5)
  const antes = await banco.perfil.get('eu')
  await salvarPerfil({ ...perfil, nome: 'Bia Teste' })
  expect(await banco.perfil.get('eu')).toEqual({ ...antes, nome: 'Bia Teste' })
  await salvarPerfil({ ...perfil, objetivo: 'manter' })
  expect((await banco.perfil.get('eu'))!.metas.pesoBase).toBe(62.5)
})

test('recalcular usa o último peso e não deixa definir abaixo do peso', async () => {
  await concluirOnboarding({ ...pessoa, objetivo: 'definir' })
  await registrarPeso(58)
  await recalcularMetas()
  expect((await banco.perfil.get('eu'))!.metas.pesoBase).toBe(58)
  await registrarPeso(45)
  await expect(recalcularMetas()).rejects.toBeInstanceOf(ErroRegistro)
  expect((await banco.perfil.get('eu'))!.metas.pesoBase).toBe(58)
})

test('corrigir o peso no mesmo dia substitui', async () => {
  await registrarPeso(60)
  await registrarPeso(59.5)
  expect(await banco.pesos.toArray()).toEqual([{ data: '2026-01-08', kg: 59.5 }])
})

test('toques seguidos na água somam, e desfazer tira só o último', async () => {
  await Promise.all([beberAgua(250), beberAgua(500)])
  expect((await banco.agua.get('2026-01-08'))!.goles).toEqual([250, 500])
  await desfazerAgua()
  expect((await banco.agua.get('2026-01-08'))!.goles).toEqual([250])
  await desfazerAgua()
  await desfazerAgua()
  expect((await banco.agua.get('2026-01-08'))!.goles).toEqual([])
})

test('adiar o lembrete vale por 7 dias', async () => {
  await concluirOnboarding(pessoa)
  await adiarLembrete()
  expect((await banco.config.get('eu'))!.adiadoAte).toBe('2026-01-15')
})
