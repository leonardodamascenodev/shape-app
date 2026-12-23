import { meta, vezesAnteriores } from '../features/treino/cargas'
import { regrasDe } from '../features/treino/degraus'
import { estadoTeste } from '../features/treino/teste'
import { proximaMeta } from '../features/treino/textos'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { ajustar, mover, trocarNaFicha } from '../features/treino/edicao'
import { gerarPlano, type Treino } from '../features/treino/plano'
import { encerrar, fazer, posicao, registrar, concluir } from '../features/treino/sessao'
import { concluirOnboarding, escolherPreferencia, lancarTreino, marcarFeito, salvarPerfil, salvarRegulagem } from './acoes'
import { lerBackup, montarBackup, restaurarBackup } from './backup'
import { banco } from './banco'
import { mudarFicha, trocarNoTreino, voltarAoOriginal } from './ficha'
import { revisarFichas } from './revisao'
import { descartarSessao, iniciarTreino, mudarSessao, salvarSessao } from './sessao'
import { pessoa } from './teste'
import type { DadosPerfil } from './tipos'

const { pesoKg: _, cinturaCm: __, ...dados } = pessoa
const perfil: DadosPerfil = dados
const ficha = async (id: Treino['id'] = 'upper') => (await banco.plano.get(id))!
const sessao = async () => (await banco.emAndamento.get('eu'))!
const serie = (kg = 60, n = 8) => mudarSessao((s) => registrar(concluir(s, new Date()), { kg, n }))
const faixaNova = { series: 4, reps: '12–15', descanso: 150 }
const marcar = () => mudarFicha('upper', (t) => ajustar(t, 'supino-reto', { ...faixaNova, testar: true }))
const testar = async () => {
  const { kg } = (await sessao()).itens[0]!.refazer!
  await mudarSessao((s) => fazer(s, { kg, n: 12 }, new Date(), { vistas: 0, exercicio: 'supino-reto', teste: true }))
}
async function historico() {
  vi.setSystemTime(new Date(2026, 0, 6, 18))
  await iniciarTreino('upper')
  for (let i = 0; i < 4; i++) {
    vi.setSystemTime(Date.now() + 180_000)
    await serie()
  }
  await mudarSessao(encerrar)
  await salvarSessao({ esforco: null, nota: '' })
  vi.setSystemTime(new Date(2026, 0, 8, 18))
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 8, 18))
  await Promise.all(banco.tables.map((t) => t.clear()))
  await concluirOnboarding(pessoa)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

test('editar só muda a ficha: histórico, regulagens e treino em andamento ficam', async () => {
  await historico()
  await salvarRegulagem('supino-reto', 'suporte no 8', 5)
  await iniciarTreino('upper')
  const antes = [await banco.treinosFeitos.toArray(), await banco.guias.toArray(), await sessao(), await ficha('lower')]
  await mudarFicha('upper', (t) => trocarNaFicha(t, 'supino-reto', 'supino-maquina'))
  expect([await banco.treinosFeitos.toArray(), await banco.guias.toArray(), await sessao(), await ficha('lower')]).toEqual(antes)
  expect(await ficha()).toMatchObject({ editada: true, itens: { 0: { exercicio: 'supino-maquina' } } })
})

test('mudar o perfil refaz as outras e deixa a editada como está; voltar à original usa o perfil novo', async () => {
  await mudarFicha('upper', (t) => mover(t, 'supino-reto', 1))
  const editada = await ficha()
  const novo: DadosPerfil = { ...perfil, limitacoes: ['ombro'], experiencia: 'iniciante' }
  const ficaram = await salvarPerfil(novo)
  expect(ficaram.map((t) => t.nome)).toEqual(['Superiores'])
  expect(await ficha()).toEqual(editada)
  expect(await ficha('push')).toEqual(gerarPlano(novo)[2])
  await escolherPreferencia('maquinas')
  expect(await ficha()).toEqual(editada)
  await voltarAoOriginal('upper')
  expect(await ficha()).toEqual(gerarPlano({ ...novo, preferencia: 'maquinas' })[0])
  expect(await salvarPerfil({ ...novo, nome: 'Outra' })).toEqual([])
})

test('a revisão ao abrir o app não toca na ficha editada', async () => {
  await mudarFicha('push', (t) => ({ ...t, editada: true, itens: [{ ...t.itens[0]!, exercicio: 'elevacao-lateral-polia', nome: 'x' }] }))
  const antes = await ficha('push')
  await banco.config.update('eu', { fichasRevisadas: undefined })
  await revisarFichas()
  expect(await ficha('push')).toEqual(antes)
  expect((await banco.config.get('eu'))!.fichasRevisadas).toBe(true)
})

test('o teste marcado: descartar mantém a marca; a primeira série apaga', async () => {
  await historico()
  await marcar()
  await iniciarTreino('upper')
  expect((await sessao()).itens[0]!.refazer!.kg).toBe(55) // 10% abaixo de 60, no degrau
  await descartarSessao()
  expect((await ficha()).itens[0]!.testar).toBe(true)
  await iniciarTreino('upper')
  await testar()
  expect((await ficha()).itens[0]).not.toHaveProperty('testar')
  expect((await ficha()).editada).toBe(true)
})

test('faixa mudada durante o treino: o teste de hoje não apaga a marca do próximo', async () => {
  await historico()
  await marcar()
  await iniciarTreino('upper')
  await mudarFicha('upper', (t) => ajustar(t, 'supino-reto', { ...faixaNova, reps: '15–20', testar: true }))
  await testar()
  expect((await ficha()).itens[0]).toMatchObject({ reps: '15–20', testar: true })
})

test('"Sempre", com parte feita: a ficha recebe o total, no mesmo lugar; o treino, o que falta', async () => {
  await iniciarTreino('upper')
  await serie()
  await trocarNoTreino('supino-reto', 'supino-maquina', true)
  expect(posicao(await sessao())).toMatchObject({ indice: 1, item: { exercicio: 'supino-maquina', series: 3 } })
  expect((await ficha()).itens[0]).toMatchObject({ exercicio: 'supino-maquina', series: 4 })
  expect((await ficha('push')).editada).toBeUndefined()
})

test('"Só hoje" e depois "Sempre" muda o lugar certo; "Sempre" duas vezes também', async () => {
  await iniciarTreino('upper')
  await trocarNoTreino('supino-reto', 'supino-maquina', false)
  expect((await ficha()).editada).toBeUndefined()
  await trocarNoTreino('supino-maquina', 'supino-smith', true)
  expect((await ficha()).itens[0]!.exercicio).toBe('supino-smith')
  await trocarNoTreino('supino-smith', 'supino-halteres', true)
  expect((await ficha()).itens.map((i) => i.exercicio).slice(0, 2)).toEqual(['supino-halteres', 'remada-curvada'])
})

test('segundo toque não troca de novo; se a ficha mudou, nada muda', async () => {
  await iniciarTreino('upper')
  await trocarNoTreino('supino-reto', 'supino-maquina', false)
  await trocarNoTreino('supino-reto', 'supino-smith', false)
  expect(posicao(await sessao())!.item.exercicio).toBe('supino-maquina')
  await mudarFicha('upper', (t) => trocarNaFicha(t, 'supino-reto', 'crucifixo-maquina'))
  await expect(trocarNoTreino('supino-maquina', 'supino-smith', true)).rejects.toThrow(/A ficha mudou/)
  expect(posicao(await sessao())!.item.exercicio).toBe('supino-maquina')
})

test('o histórico guarda a ficha sem marcas, de qualquer jeito que o treino entre', async () => {
  await historico()
  await marcar()
  await lancarTreino('upper', '2026-01-07')
  await marcarFeito('upper')
  for (const data of ['2026-01-07', '2026-01-08']) {
    const { ficha: f } = (await banco.treinosFeitos.get(data))!
    expect(f).not.toHaveProperty('editada')
    expect(f.itens[0]).toMatchObject({ reps: '12–15' })
    expect(f.itens[0]).not.toHaveProperty('testar')
  }
})

test('formato 6: edições, marca de teste e troca vão e voltam', async () => {
  await historico()
  await marcar()
  await iniciarTreino('upper')
  await trocarNoTreino('supino-reto', 'supino-maquina', false)
  const antes = [await banco.plano.toArray(), await sessao()]
  const b = lerBackup(JSON.stringify(await montarBackup()))
  expect(b.formato).toBe(7)
  await Promise.all(banco.tables.map((t) => t.clear()))
  await restaurarBackup(b)
  expect([await banco.plano.toArray(), await sessao()]).toEqual(antes)
  const ruim = JSON.parse(JSON.stringify(b))
  ruim.dados.plano[0].editada = 'sim'
  expect(() => lerBackup(JSON.stringify(ruim))).toThrow(/danificado/)
})

test('formato 5, sem edições, entra por cima; se falhar, a ficha editada fica', async () => {
  const b = JSON.parse(JSON.stringify(await montarBackup()))
  b.formato = 5
  const original = await ficha()
  await mudarFicha('upper', (t) => mover(t, 'supino-reto', 1))
  const editada = await ficha()
  const falha = vi.spyOn(banco.config, 'put').mockRejectedValueOnce(new Error('cheio'))
  await expect(restaurarBackup(lerBackup(JSON.stringify(b)))).rejects.toThrow()
  expect(await ficha()).toEqual(editada)
  falha.mockRestore()
  await restaurarBackup(lerBackup(JSON.stringify(b)))
  expect(await ficha()).toEqual(original)
})

/** Um treino só de mesa flexora, com testes que não fecharam e a série feita depois deles. */
async function testeAberto(dia: number, treinoId: Treino['id'], reps: string, testes: [kg: number, n: number, teste: '0-1' | '4-5'][], series: number, kg: number, n: number) {
  const em = (i: number) => new Date(2026, 0, dia, 18, i).toISOString()
  const f = await ficha(treinoId)
  const item = { ...f.itens.find((i) => i.exercicio === 'mesa-flexora')!, reps, series }
  const feitas = [
    ...testes.map(([k, x, teste], i) => ({ kg: k, n: x, em: em(i), teste, aquecimento: true as const })),
    ...Array.from({ length: series }, (_x, i) => ({ kg, n, em: em(20 + i) })),
  ]
  await banco.treinosFeitos.put({ data: `2026-01-0${dia}`, feitoEm: em(40), treinoId, ficha: f, sessao: { inicio: em(0), fim: em(40), esforco: null, nota: '', itens: [{ ...item, feitas }] } })
}
const regras = regrasDe('mesa-flexora', { ...pessoa }, '1–2')
const flexora = async (reps: string) => ({ ...(await ficha('lower')).itens.find((i) => i.exercicio === 'mesa-flexora')!, reps, feitas: [] })

test('teste aberto numa faixa não mexe na carga da outra ficha', async () => {
  await testeAberto(2, 'lower', '10–12', [], 3, 60, 11)
  await testeAberto(4, 'legs', '20–25', [[55, 10, '0-1'], [45, 12, '0-1'], [35, 15, '0-1']], 3, 30, 20)
  const antes = vezesAnteriores(await banco.treinosFeitos.toArray(), 'mesa-flexora')
  const item = await flexora('10–12')
  expect(estadoTeste(item, antes, regras)).toBeNull()
  expect(meta(item, antes, regras)).toEqual({ kg: 60, n: 12 })
})

test('teste aberto em outra faixa: a marca começa 10% abaixo da última carga, como a ficha diz', async () => {
  await testeAberto(4, 'lower', '10–12', [[10, 10, '4-5'], [15, 10, '4-5'], [20, 10, '4-5']], 3, 20, 10)
  await mudarFicha('lower', (t) => ajustar(t, 'mesa-flexora', { series: 3, reps: '20–25', descanso: 60, testar: true }))
  const antes = vezesAnteriores(await banco.treinosFeitos.toArray(), 'mesa-flexora')
  const naFicha = (await ficha('lower')).itens.find((i) => i.exercicio === 'mesa-flexora')!
  expect(proximaMeta(naFicha, antes, regras)).toBe('teste de carga, a partir de 15 kg')
  await iniciarTreino('lower')
  expect((await sessao()).itens.find((i) => i.exercicio === 'mesa-flexora')!.refazer!.kg).toBe(15)
})
