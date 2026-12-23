import { beforeEach, expect, test } from 'vitest'
import { banco } from './banco'
import { concluirOnboarding, naoPerguntarTroca, salvarPerfil, salvarRegulagem, semIntermediario } from './acoes'
import { lerBackup, montarBackup, restaurarBackup } from './backup'
import { trocarNoTreino, voltarAoOriginal } from './ficha'
import { iniciarTreino, mudarSessao, salvarSessao } from './sessao'
import { pessoa } from './teste'
import { dataLocal, somarDias } from '../lib/datas'
import type { ItemSessao } from '../features/treino/cargas'
import { fazer, recusarVolta, refazerTeste, tentar, voltarCarga } from '../features/treino/sessao'
import { gerarPlano } from '../features/treino/plano'

const iniciante = { ...pessoa, experiencia: 'iniciante' as const }

beforeEach(async () => {
  await Promise.all(banco.tables.map((t) => t.clear()))
  await concluirOnboarding(pessoa)
})

const feito = (exercicio: string, reps: string, kg: number, ...ns: number[]): ItemSessao => ({
  exercicio, nome: exercicio, series: ns.length, reps, descanso: 60,
  feitas: ns.map((n, i) => ({ kg, n, em: `2025-01-01T10:0${i}:00.000Z` })),
})
/** Um treino no histórico, há tantos dias. */
async function treinou(haDias: number, ...itens: ItemSessao[]) {
  const ficha = (await banco.plano.get('upper'))!
  await banco.treinosFeitos.put({
    data: somarDias(dataLocal(), -haDias), feitoEm: null, treinoId: 'upper', ficha,
    sessao: { inicio: '2025-01-01T10:00:00.000Z', fim: '2025-01-01T11:00:00.000Z', itens, esforco: null, nota: '' },
  })
}
const sessao = async () => (await banco.emAndamento.get('eu'))!
const primeiro = async () => (await sessao()).itens[0]!

test.each([[7, undefined], [13, undefined], [14, { dias: 14 }], [30, { dias: 30 }]])('há %i dias sem treinar, o exercício começa com retorno %o', async (dias, retorno) => {
  await treinou(dias, feito('supino-reto', '6–8', 60, 8, 8, 8, 8))
  await iniciarTreino('upper')
  expect((await primeiro()).retorno).toEqual(retorno)
  // Quem nunca foi feito não está voltando.
  expect((await sessao()).itens[1]!.retorno).toBeUndefined()
})

test('trocar por um exercício parado há tempo também recomeça mais leve', async () => {
  await treinou(30, feito('supino-maquina', '6–8', 50, 8, 8, 8))
  await iniciarTreino('upper')
  await trocarNoTreino('supino-reto', 'supino-maquina', false)
  expect(await primeiro()).toMatchObject({ exercicio: 'supino-maquina', retorno: { dias: 30 } })
})

test('recusar a volta vale para o treino; refazer o teste encerra a volta', async () => {
  await treinou(30, feito('supino-reto', '6–8', 60, 8, 8, 8, 8))
  await iniciarTreino('upper')
  await mudarSessao(recusarVolta)
  expect((await primeiro()).retorno).toEqual({ dias: 30, recusado: true })
  await mudarSessao((s) => refazerTeste(s, 55, new Date()))
  expect(await primeiro()).not.toHaveProperty('retorno')
})

test('voltar à carga anterior e tentar mesmo assim ficam no exercício; no histórico, só o que explica as séries', async () => {
  await treinou(3, feito('supino-reto', '6–8', 60, 8, 8, 8, 8))
  await iniciarTreino('upper')
  await mudarSessao(tentar)
  await mudarSessao((s) => fazer(s, { kg: 62.5, n: 3 }, new Date(), { vistas: 0, exercicio: 'supino-reto' }))
  await mudarSessao((s) => voltarCarga(s, 60, 8, new Date(Date.now() + 1000)))
  expect(await primeiro()).toMatchObject({ tentar: true, voltar: { kg: 60, n: 8 } })
  await salvarSessao({ esforco: null, nota: '' })
  const item = (await banco.treinosFeitos.get(dataLocal()))!.sessao!.itens[0]!
  expect(item.voltar).toMatchObject({ kg: 60, n: 8 })
  expect(item).not.toHaveProperty('tentar')
})

test('respostas que não voltam a ser perguntadas ficam no exercício, junto com a regulagem', async () => {
  await salvarRegulagem('triceps-corda', 'polia alta')
  await semIntermediario('triceps-corda')
  await naoPerguntarTroca('triceps-corda')
  await salvarRegulagem('triceps-corda', 'polia no 9', null)
  expect(await banco.guias.get('triceps-corda')).toEqual({ exercicio: 'triceps-corda', regulagem: 'polia no 9', semIntermediario: true, semTroca: true })
})

test('formato 7: pausa, volta de carga e respostas vão e voltam; o 6 continua valendo', async () => {
  await treinou(30, { ...feito('supino-reto', '6–8', 60, 5, 8), retorno: { dias: 22 }, voltar: { kg: 60, n: 8, desde: '2025-01-01T10:01:00.000Z' } })
  await semIntermediario('triceps-corda')
  await iniciarTreino('upper')
  const b = await montarBackup()
  expect(b.formato).toBe(9)
  const antes = structuredClone(b.dados)
  await restaurarBackup(lerBackup(JSON.stringify(b)))
  expect((await montarBackup()).dados.treinosFeitos).toEqual(antes.treinosFeitos)
  expect((await montarBackup()).dados.emAndamento).toEqual(antes.emAndamento)
  expect((await montarBackup()).dados.guias).toEqual(antes.guias)
  const ruim = structuredClone(b) as any
  ruim.dados.emAndamento[0].itens[0].retorno = { dias: 'muitos' }
  expect(() => lerBackup(JSON.stringify(ruim))).toThrow(/danificado/)
  expect(lerBackup(JSON.stringify({ ...b, formato: 6 })).origem).toBe(6)
})

// ---- Barra fixa para iniciante ----

const costas = async () => (await banco.plano.get('pull'))!.itens.map((i) => i.exercicio)

test('ficha nova de iniciante traz a puxada na máquina no lugar da barra fixa', () => {
  const pull = (experiencia: 'iniciante' | 'intermediario') => gerarPlano({ ...pessoa, experiencia })[3]!.itens[0]!
  expect(pull('iniciante')).toMatchObject({ exercicio: 'puxada-neutra', reps: '6–10', descanso: 150 })
  expect(pull('intermediario').exercicio).toBe('barra-fixa')
})

test('ficha que já tem a barra continua com ela quando o perfil muda; voltar à original traz a puxada', async () => {
  await salvarPerfil({ ...iniciante, minutos: 75 })
  expect(await costas()).toContain('barra-fixa')
  expect((await banco.plano.get('pull'))!.editada).toBeUndefined()
  // A limitação manda mais.
  await salvarPerfil({ ...iniciante, limitacoes: ['punho'] })
  expect(await costas()).not.toContain('barra-fixa')
  await salvarPerfil(iniciante)
  expect(await costas()).toContain('puxada-neutra')
  await salvarPerfil(pessoa)
  await salvarPerfil(iniciante)
  expect(await costas()).toContain('barra-fixa')
  await voltarAoOriginal('pull')
  expect(await costas()).toContain('puxada-neutra')
})

test('pôr a barra em outra ficha não a traz para a de costas, que ninguém editou', async () => {
  await salvarPerfil(iniciante)
  await voltarAoOriginal('pull')
  const upper = (await banco.plano.get('upper'))!
  await banco.plano.put({ ...upper, editada: true, itens: [{ ...upper.itens[0]!, exercicio: 'barra-fixa', nome: 'Barra fixa' }, ...upper.itens.slice(1)] })
  expect(await costas()).toContain('puxada-neutra')
  await salvarPerfil({ ...iniciante, minutos: 75 })
  expect(await costas()).not.toContain('barra-fixa')
})
