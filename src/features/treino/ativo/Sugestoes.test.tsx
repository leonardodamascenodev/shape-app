import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { concluirOnboarding } from '../../../db/acoes'
import { banco } from '../../../db/banco'
import { mudarFicha } from '../../../db/ficha'
import { descartarSessao, iniciarTreino, mudarSessao } from '../../../db/sessao'
import { pessoa } from '../../../db/teste'
import { dataLocal, somarDias } from '../../../lib/datas'
import { abrirApp, escrever, prepararApp, tocar } from '../../../testes'
import type { ItemSessao } from '../cargas'
import { trocarNaFicha } from '../edicao'
import { EXERCICIOS, info } from '../exercicios'
import { fazer, pularDescanso, tentar } from '../sessao'

prepararApp()
beforeEach(async () => {
  await concluirOnboarding(pessoa)
  await banco.guias.bulkPut(Object.keys(EXERCICIOS).map((exercicio) => ({ exercicio, visto: true as const })))
})

const sessao = async () => (await banco.emAndamento.get('eu'))!
const primeiro = async () => (await sessao()).itens[0]!
const cartao = async () => within(await screen.findByRole('region', { name: 'Sugestão' }))
const semCartao = () => waitFor(() => expect(screen.queryByRole('region', { name: 'Sugestão' })).toBeNull())

/** Começa o treino com `exercicio` na vez, feito pela última vez há `dias`. */
async function comHistorico(exercicio: string, reps: string, kg: number, ns: number[], dias = 7) {
  const ficha = (await banco.plano.get('upper'))!
  const item: ItemSessao = {
    exercicio, nome: info(exercicio).nome, series: ns.length, reps, descanso: 60,
    feitas: ns.map((n, i) => ({ kg, n, em: `2025-12-01T10:0${i}:00.000Z` })),
  }
  await banco.treinosFeitos.put({
    data: somarDias(dataLocal(), -dias), feitoEm: null, treinoId: 'upper', ficha,
    sessao: { inicio: '2025-12-01T10:00:00.000Z', fim: '2025-12-01T11:00:00.000Z', itens: [item], esforco: null, nota: '' },
  })
  await mudarFicha('upper', (t) => ({ ...trocarNaFicha(t, 'supino-reto', exercicio), itens: trocarNaFicha(t, 'supino-reto', exercicio).itens.map((i, n) => (n ? i : { ...i, reps, series: ns.length })) }))
  await iniciarTreino('upper')
}
/** Uma série já corrigida, com o descanso no fim. */
const serie = async (kg: number, n: number) => {
  await mudarSessao((s) => fazer(s, { kg, n }, new Date(), { vistas: s.itens[0]!.feitas.length, exercicio: s.itens[0]!.exercicio }))
  await mudarSessao(pularDescanso)
  vi.setSystemTime(Date.now() + 60_000)
}

test('salto de 50%: pergunta pelo peso do meio uma vez só; "Não tem" fica guardado', async () => {
  await comHistorico('triceps-corda', '10–12', 10, [12, 12, 12])
  abrirApp()
  ;(await cartao()).getByText(/Existe algum peso entre 10 kg e 15 kg/)
  await tocar('Não tem')
  await semCartao()
  expect(await banco.guias.get('triceps-corda')).toMatchObject({ semIntermediario: true })
  screen.getByText('10 kg × 13')
})

test('"Tem" abre o degrau, e a meta passa a usar o peso do meio', async () => {
  await comHistorico('triceps-corda', '10–12', 10, [14, 14, 14])
  abrirApp()
  await cartao()
  await tocar('Tem')
  await escrever(/De quanto em quanto a carga sobe/, '2,5')
  await tocar(/^Salvar/)
  await screen.findByText('12,5 kg × 10')
  await semCartao()
})

test('no limite de 20, dá para tentar mesmo assim, com a meta da estimativa', async () => {
  await comHistorico('triceps-corda', '10–12', 10, [20, 20, 20])
  await banco.guias.update('triceps-corda', { semIntermediario: true })
  abrirApp()
  const c = await cartao()
  c.getByText(/Você chegou a 20/)
  c.getByRole('button', { name: 'Trocar exercício' })
  screen.getByText('10 kg × 20')
  await tocar('Tentar 15 kg')
  // Intermediário: sobram 1 ou 2 no fim da série.
  await screen.findByText(/^15 kg × \d$/)
  await semCartao()
})

test('menos de 4 na estimativa: avisa que ainda está pesada e recomenda trocar ou continuar', async () => {
  await comHistorico('elevacao-lateral-polia', '12–15', 5, [20, 20, 20])
  await banco.guias.update('elevacao-lateral-polia', { semIntermediario: true })
  abrirApp()
  const c = await cartao()
  c.getByText(/10 kg ainda está pesado.*O melhor é trocar de exercício ou continuar com 5 kg/)
  c.getByRole('button', { name: 'Trocar exercício' })
  c.getByRole('button', { name: 'Tentar 10 kg' })
  await tocar('Continuar com 5 kg')
  await semCartao()
  screen.getByText('5 kg × 20')
})

test('depois da tentativa, voltar à carga anterior está sempre à mão', async () => {
  await comHistorico('triceps-corda', '10–12', 10, [20, 20, 20])
  await banco.guias.update('triceps-corda', { semIntermediario: true })
  await mudarSessao(tentar)
  await serie(15, 9)
  abrirApp()
  ;(await cartao()).getByText(/Se pesou, dá para voltar/)
  await tocar('Voltar a 10 kg')
  await screen.findByText('10 kg × 20')
  await semCartao()
})

test('a 1ª série com a carga nova saiu 3 abaixo da meta: um toque volta à anterior', async () => {
  await comHistorico('supino-reto', '6–8', 60, [8, 8, 8])
  await serie(62.5, 3)
  abrirApp()
  ;(await cartao()).getByText(/3 repetições a menos/)
  expect(screen.getAllByText('62,5 kg × 3').length).toBeGreaterThan(0)
  await tocar('Voltar a 60 kg')
  await screen.findByText('60 kg × 8')
  await semCartao()
  expect((await primeiro()).feitas.map((f) => f.kg)).toEqual([62.5])
})

test('volta de 3 semanas: mais leve, com o motivo na tela, e dá para recusar', async () => {
  await comHistorico('supino-reto', '6–8', 60, [7, 7, 7], 22)
  abrirApp()
  const c = await cartao()
  c.getByText(/3 semanas sem treinar.*Antes: 60 kg/)
  screen.getByText('55 kg × 6')
  expect(c.queryByRole('button', { name: /teste/i })).toBeNull()
  await userEvent.click(c.getByRole('button', { name: 'Seguir com 60 kg × 8' }))
  await screen.findByText('60 kg × 8')
  await semCartao()
})

test('mais de 8 semanas: também oferece refazer o teste', async () => {
  await comHistorico('supino-reto', '6–8', 60, [7, 7, 7], 60)
  abrirApp()
  await cartao()
  await tocar('Refazer teste')
  await screen.findByText('Teste de carga 1')
  await semCartao()
})

test('volta com limitação na tela: o motivo aparece, e a recusa fica em Opções', async () => {
  await comHistorico('supino-reto', '6–8', 60, [7, 7, 7], 22)
  await banco.perfil.update('eu', { limitacoes: ['ombro'] })
  abrirApp()
  await screen.findByRole('region', { name: 'Limitação' })
  screen.getByText(/3 semanas sem treinar/)
  await tocar('Opções')
  await tocar('Usar a carga de antes da pausa')
  await screen.findByText('60 kg × 8')
})

test('volta com limitação na tela: o aquecimento não tira a recusa de Opções', async () => {
  await comHistorico('supino-reto', '6–8', 60, [7, 7, 7], 22)
  await banco.perfil.update('eu', { limitacoes: ['ombro'] })
  abrirApp()
  await screen.findByRole('region', { name: 'Limitação' })
  await banco.emAndamento.toCollection().modify((s) => {
    s.itens[0]!.feitas = [{ kg: 20, n: 6, em: new Date().toISOString(), aquecimento: true }]
  })
  await tocar('Opções')
  await tocar('Usar a carga de antes da pausa')
  await screen.findByText('60 kg × 8')
})

test('menor carga ainda pesada: oferece a troca no começo; "Não perguntar mais" vale para sempre', async () => {
  await comHistorico('elevacao-lateral-polia', '12–15', 5, [5, 4, 4])
  abrirApp()
  await screen.findByRole('button', { name: 'Ainda pesado? Trocar exercício' })
  await tocar('Não perguntar mais')
  await waitFor(() => expect(screen.queryByRole('button', { name: /Ainda pesado/ })).toBeNull())
  expect(await banco.guias.get('elevacao-lateral-polia')).toMatchObject({ semTroca: true })
})

test('iniciante com a barra fixa na ficha: oferece a puxada, sem trocar sozinho', async () => {
  await banco.perfil.update('eu', { experiencia: 'iniciante' })
  abrirApp('#/treino/ficha/pull')
  await screen.findByRole('list', { name: 'Exercícios da ficha' })
  const oferta = within(await screen.findByRole('group', { name: 'Barra fixa' }))
  oferta.getByRole('button', { name: /Trocar por Puxada com pegada neutra/ })
  await tocar('Manter a barra')
  await waitFor(() => expect(screen.queryByRole('group', { name: 'Barra fixa' })).toBeNull())
  expect((await banco.plano.get('pull'))!.itens[0]!.exercicio).toBe('barra-fixa')
})

test('depois de uma pausa, a edição da ficha mostra a meta que o treino vai pedir', async () => {
  await comHistorico('supino-maquina', '6–8', 50, [8, 8, 8], 22)
  await descartarSessao()
  abrirApp('#/treino/ficha/upper')
  await tocar(/^Supino máquina/)
  await screen.findByText('45 kg × 6')
})

test('quem já chega ao mínimo na barra fixa não recebe a oferta', async () => {
  await comHistorico('barra-fixa', '6–10', 0, [7, 6, 5])
  await descartarSessao()
  await banco.perfil.update('eu', { experiencia: 'iniciante' })
  abrirApp('#/treino/ficha/pull')
  await screen.findByRole('list', { name: 'Exercícios da ficha' })
  await new Promise((r) => setTimeout(r, 200))
  expect(screen.queryByRole('group', { name: 'Barra fixa' })).toBeNull()
})
