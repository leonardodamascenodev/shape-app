import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { TOQUE_DUPLO } from '../../components/Painel'
import { concluirOnboarding, salvarRegulagem } from '../../db/acoes'
import { arquivoDoBackup, montarBackup } from '../../db/backup'
import { banco } from '../../db/banco'
import { mudarFicha } from '../../db/ficha'
import { iniciarTreino } from '../../db/sessao'
import { pessoa } from '../../db/teste'
import { abrirApp, prepararApp, tocar } from '../../testes'
import { mover, trocarNaFicha } from './edicao'
import type { TreinoId } from './plano'
import type { Serie } from './series'

prepararApp()
beforeEach(async () => {
  TOQUE_DUPLO.ms = 0
  await concluirOnboarding(pessoa)
})

const ficha = async (id: TreinoId = 'upper') => (await banco.plano.get(id))!
const nomes = async () => (await ficha()).itens.map((i) => i.exercicio)
const painel = async (name: string | RegExp) => within(await screen.findByRole('dialog', { name }))
const editar = () => abrirApp('#/treino/ficha/upper')
const item = (nome: RegExp) => tocar(nome)

/** Um treino no histórico com só este exercício. */
async function feito(dia: number, reps: string, feitas: Partial<Serie>[], exercicio = 'supino-reto') {
  const em = (i: number) => new Date(2026, 0, dia, 18, i).toISOString()
  await banco.treinosFeitos.put({
    data: `2026-01-0${dia}`,
    feitoEm: em(9),
    treinoId: 'upper',
    ficha: await ficha(),
    sessao: {
      inicio: em(0), fim: em(9), esforco: null, nota: '',
      itens: [{ exercicio, nome: 'Supino reto com barra', series: feitas.length, reps, descanso: 150, feitas: feitas.map((f, i) => ({ kg: 60, n: 8, em: em(i), ...f })) }],
    },
  })
}

test('da aba Treino à edição: muda séries e descanso, e a ficha fica marcada', async () => {
  abrirApp('#/treino')
  await userEvent.click((await screen.findAllByRole('link', { name: 'Editar ficha' }))[0]!)
  await item(/^Supino reto com barra/)
  await tocar('Menos: Séries')
  await tocar('Menos: Descanso')
  await tocar('Salvar')
  await screen.findByText(/editada por você/)
  expect((await ficha()).itens[0]).toMatchObject({ series: 3, descanso: 135, reps: '6–8' })
})

test('reordenar, remover e desfazer', async () => {
  editar()
  await tocar('Descer Supino reto com barra')
  await waitFor(async () => expect((await nomes()).slice(0, 2)).toEqual(['remada-curvada', 'supino-reto']))
  await waitFor(() => expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Subir Remada curvada com barra' }).disabled).toBe(true))
  await item(/^Supino reto com barra/)
  await tocar('Remover')
  await screen.findByText('Supino reto com barra saiu da ficha.')
  expect(await nomes()).not.toContain('supino-reto')
  await tocar('Desfazer')
  await waitFor(async () => expect((await nomes())[1]).toBe('supino-reto'))
})

test('trocar: mesmo músculo direto; mudando a faixa, mostra antes de salvar', async () => {
  editar()
  await item(/^Supino reto com barra/)
  await tocar('Trocar')
  const lista = await painel('Trocar por')
  lista.getByText('Mesmo músculo')
  expect(lista.queryByRole('button', { name: 'Puxada frontal' })).toBeNull()
  await userEvent.click(lista.getByRole('button', { name: 'Crucifixo máquina' }))
  const confirma = await painel('Crucifixo máquina')
  confirma.getByText('12–15')
  expect(await nomes()).toContain('supino-reto')
  await userEvent.click(confirma.getByRole('button', { name: 'Trocar' }))
  await waitFor(async () => expect((await ficha()).itens[0]).toMatchObject({ exercicio: 'crucifixo-maquina', series: 4, descanso: 60 }))
})

test('trocar leva os ajustes ainda não salvos', async () => {
  editar()
  await item(/^Supino reto com barra/)
  await tocar('Mais: Séries')
  await tocar('Trocar')
  await userEvent.click((await painel('Trocar por')).getByRole('button', { name: 'Supino máquina' }))
  await waitFor(async () => expect((await ficha()).itens[0]).toMatchObject({ exercicio: 'supino-maquina', series: 5 }))
})

test('toque duplo em "Voltar à ficha original" não apaga as edições', async () => {
  TOQUE_DUPLO.ms = 400
  await mudarFicha('upper', (t) => mover(t, 'supino-reto', 1))
  editar()
  await tocar('Voltar à ficha original')
  await tocar('Voltar à original')
  expect((await ficha()).editada).toBe(true)
})

test('"Ver todos" e adicionar não oferecem o repetido nem o proibido; o tempo avisa sem bloquear', async () => {
  await banco.perfil.update('eu', { limitacoes: ['joelho'] })
  editar()
  await tocar('Adicionar exercício')
  const lista = await painel('Adicionar')
  expect(lista.queryByRole('button', { name: 'Puxada frontal' })).toBeNull()
  expect(lista.queryByRole('button', { name: 'Agachamento livre' })).toBeNull()
  await userEvent.click(lista.getByRole('button', { name: 'Leg press 45°' }))
  await screen.findByText('Passa do seu limite de 60 min.')
  expect((await nomes()).at(-1)).toBe('leg-press')
})

test('faixa pesada demais: avisa, mostra a meta, marca o teste e dá para cancelar', async () => {
  await feito(6, '6–8', [{}, {}, {}, {}])
  editar()
  await item(/^Supino reto com barra/)
  screen.getByText('62,5 kg × 6')
  for (let i = 0; i < 6; i++) await tocar('Mais: Repetições, mínimo')
  await screen.findByText(/Pode ficar pesado: com 60 kg, você fez até 8. A nova faixa começa em 12/)
  screen.getByText('60 kg × 12')
  await tocar('Refazer teste no próximo treino')
  await screen.findByText('teste de carga, a partir de 55 kg')
  await tocar('Salvar')
  await screen.findByText('Teste de carga no próximo treino')
  expect((await ficha()).itens[0]).toMatchObject({ reps: '12', testar: true })
  await item(/^Supino reto com barra/)
  await tocar('Refazer teste no próximo treino')
  await tocar('Salvar')
  await waitFor(() => expect(screen.queryByText('Teste de carga no próximo treino')).toBeNull())
  expect((await ficha()).itens[0]).not.toHaveProperty('testar')
})

test('faixa leve demais também avisa', async () => {
  await feito(6, '12–15', [{ kg: 30, n: 14 }, { kg: 30, n: 12 }])
  editar()
  await item(/^Supino reto com barra/)
  await screen.findByText(/Pode ficar leve: com 30 kg, você fez 12 ou mais. A nova faixa vai só até 8/)
  await screen.findByRole('button', { name: 'Refazer teste no próximo treino' })
})

test('voltar à original diz o que se perde e tira a marca', async () => {
  const original = await ficha()
  await mudarFicha('upper', (t) => trocarNaFicha(t, 'supino-reto', 'supino-maquina'))
  editar()
  await tocar('Voltar à ficha original')
  const perdas = within(await screen.findByRole('list', { name: 'O que você perde' }))
  expect(perdas.getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Supino máquina sai', 'Supino reto com barra volta'])
  await tocar('Voltar à original')
  await waitFor(() => expect(screen.queryByText(/editada por você/)).toBeNull())
  expect(await ficha()).toEqual(original)
})

test('com treino em andamento, avisa que a edição vale depois', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await screen.findByRole('heading', { name: 'Supino reto com barra' })
  window.location.hash = '#/treino/ficha/upper'
  await screen.findByText(/vale a partir do próximo/)
})

test('limitação nova: a ficha editada fica, o app diz qual, e o proibido aparece com troca em um toque', async () => {
  await mudarFicha('upper', (t) => mover(t, 'supino-reto', 1))
  abrirApp('#/ajustes/perfil/limitacoes')
  await tocar('Ombro')
  await tocar('Salvar')
  await screen.findByText(/ela ficou como estava/)
  await userEvent.click(screen.getByRole('link', { name: /Superiores.*Supino reto com barra, Desenvolvimento/ }))
  expect((await screen.findAllByText('Não combina com sua limitação no ombro.')).length).toBe(2)
  expect(await nomes()).toContain('supino-reto')
  await tocar(/^Trocar por Supino máquina.*4 × 6–8/)
  await waitFor(async () => expect((await nomes())[1]).toBe('supino-maquina'))
})

test('sem ficha editada, salvar o perfil volta direto para Ajustes', async () => {
  abrirApp('#/ajustes/perfil/limitacoes')
  await tocar('Ombro')
  await tocar('Salvar')
  await screen.findByRole('heading', { name: 'Ajustes' })
})

test.each([true, false])('importar por cima, com ficha editada: %s', async (editada) => {
  const arquivo = arquivoDoBackup(await montarBackup())
  if (editada) await mudarFicha('upper', (t) => mover(t, 'supino-reto', 1))
  const share = vi.fn(async () => {})
  Object.assign(navigator, { share, canShare: () => true })
  abrirApp('#/ajustes/backup')
  await userEvent.upload(await screen.findByLabelText('Escolher arquivo de backup'), arquivo)
  await screen.findByRole('button', { name: 'Substituir meus dados' })
  if (!editada) {
    expect(screen.queryByRole('button', { name: 'Salvar o backup atual' })).toBeNull()
    return
  }
  screen.getByText(/Você editou Superiores/)
  await waitFor(() => expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Salvar o backup atual' }).disabled).toBe(false))
  await tocar('Salvar o backup atual')
  await screen.findByText('Backup salvo.')
  expect(share).toHaveBeenCalledTimes(1)
  await tocar('Substituir meus dados')
  await screen.findByText('Dados restaurados.')
  expect((await ficha()).editada).toBeUndefined()
})

// ---- Tela do exercício ----

test('sem treino, diz a verdade; com 2, mostra os números; com 3, o gráfico', async () => {
  const { unmount } = abrirApp('#/treino/exercicio/supino-reto')
  await screen.findByText(/ainda não tem séries deste exercício/)
  await feito(1, '6–8', [{}])
  await feito(3, '6–8', [{ n: 7 }, { n: 6 }])
  await screen.findByText(/Com mais um nesta faixa, aparece o gráfico/)
  expect(screen.queryByRole('group', { name: 'Treinos do gráfico' })).toBeNull()
  await feito(5, '6–8', [{ kg: 62.5, n: 6 }])
  const grafico = within(await screen.findByRole('group', { name: 'Treinos do gráfico' }))
  expect(grafico.getAllByRole('button')).toHaveLength(3)
  await userEvent.click(grafico.getByRole('button', { name: /60 kg, 6,5 repetições/ }))
  screen.getByText('6,5')
  unmount()
})

test('duas faixas: uma por vez, a mais recente primeiro', async () => {
  for (const dia of [1, 3, 5]) await feito(dia, '6–8', [{}])
  await feito(6, '12–15', [{ kg: 40, n: 12 }])
  abrirApp('#/treino/exercicio/supino-reto')
  const faixas = within(await screen.findByRole('group', { name: 'Faixa de repetições' })).getAllByRole('button')
  expect(faixas.map((f) => [f.textContent, f.getAttribute('aria-pressed')])).toEqual([['12–15', 'true'], ['6–8', 'false']])
  expect(screen.queryByRole('group', { name: 'Treinos do gráfico' })).toBeNull()
  await userEvent.click(faixas[1]!)
  expect(within(await screen.findByRole('group', { name: 'Treinos do gráfico' })).getAllByRole('button')).toHaveLength(3)
})

test('abre pela ficha e pelo histórico, volta para onde estava, e tem recordes, regulagem e guia', async () => {
  await feito(6, '6–8', [{ kg: 20, aquecimento: true }, {}, { n: 7 }])
  await salvarRegulagem('supino-reto', 'suporte no 8', 5)
  abrirApp('#/treino/feito/2026-01-06')
  await userEvent.click(await screen.findByRole('link', { name: 'Supino reto com barra' }))
  await screen.findByRole('heading', { name: 'Supino reto com barra' })
  expect(within(screen.getByRole('list', { name: 'Recordes' })).getAllByText('60 kg × 8')).toHaveLength(3)
  expect(within(screen.getByRole('list', { name: 'Últimas sessões' })).getByText('60 kg × 8, 7')).toBeDefined()
  await screen.findByRole('button', { name: /suporte no 8.*Degrau: 5 kg/ })
  await tocar('Como fazer')
  await painel('Supino reto com barra')
  await tocar('Fechar')
  expect(screen.getByRole('link', { name: 'Treino feito' }).getAttribute('href')).toBe('#/treino/feito/2026-01-06')
  window.location.hash = '#/hoje'
  await userEvent.click(await screen.findByRole('link', { name: /^Agachamento livre/ }))
  expect((await screen.findByRole('link', { name: 'Hoje' })).getAttribute('href')).toBe('#/hoje')
})
