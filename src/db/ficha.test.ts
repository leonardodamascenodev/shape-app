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
  expect(b.formato).toBe(6)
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
