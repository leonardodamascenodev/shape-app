import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { concluirOnboarding, escolherPreferencia } from '../../../db/acoes'
import { banco } from '../../../db/banco'
import { lerBackup, montarBackup, restaurarBackup } from '../../../db/backup'
import { iniciarTreino, mudarSessao, salvarSessao } from '../../../db/sessao'
import { pessoa } from '../../../db/teste'
import * as som from '../../../lib/som'
import { abrirApp, escrever, prepararApp, tocar } from '../../../testes'
import { aquecer, concluir, encerrar, fazerAgora, registrar } from '../sessao'

prepararApp()
beforeEach(async () => {
  await concluirOnboarding(pessoa)
})

const passar = (segundos: number) => vi.setSystemTime(Date.now() + segundos * 1000)
const voltarAoApp = () => act(() => void document.dispatchEvent(new Event('visibilitychange')))
const sessao = async () => (await banco.emAndamento.get('eu'))!
const serie = (kg: number | null = 60, n = 8) => mudarSessao((s) => registrar(concluir(s, new Date()), { kg, n }))
const campo = (nome: RegExp) => screen.findByLabelText<HTMLInputElement>(nome)
const titulo = (nome: string | RegExp) => screen.findByRole('heading', { name: nome })
const opcao = async (nome: string | RegExp) => {
  await tocar('Opções')
  await userEvent.click(await within(await screen.findByRole('dialog')).findByRole('button', { name: nome }))
}
/** Um treino de superiores já no histórico, dois dias antes. */
async function historico(kg = 60, reps = [8, 8, 8, 8]) {
  const agora = Date.now()
  vi.setSystemTime(new Date(2026, 0, 6, 18))
  await iniciarTreino('upper')
  for (const n of reps) {
    passar(180)
    await serie(kg, n)
  }
  await mudarSessao(encerrar)
  await salvarSessao({ esforco: null, nota: '' })
  vi.setSystemTime(agora)
}

test('de "Iniciar treino" à segunda série, com o descanso no meio', async () => {
  abrirApp()
  await tocar('Iniciar treino')
  await titulo('Supino reto com barra')
  screen.getByText('Série 1 de 4')
  expect(screen.queryByRole('navigation')).toBeNull()

  passar(60)
  await tocar('Concluí a série')
  await escrever(/Carga/, '62,5')
  passar(20) // ajustar a carga não rouba descanso
  await tocar('Confirmar')
  await screen.findByRole('timer')
  await waitFor(() => expect(screen.getByRole('timer').textContent).toBe('2:10'))
  screen.getByText('62,5 kg × 6')
  screen.getByText(/Série 2 de 4/)
  expect((await sessao()).itens[0]!.feitas).toMatchObject([{ kg: 62.5, n: 6 }])

  passar(131)
  await screen.findByText('Série 2 de 4', {}, { timeout: 2000 })
  await tocar('Concluí a série')
  expect((await campo(/Carga/)).value).toBe('62,5')
})

test.each([
  ['', /Digite a carga/],
  ['0', /Digite a carga/],
  ['900', /Digite a carga/],
  ['abc', /Digite a carga/],
])('carga "%s" explica o que falta e não grava', async (texto, mensagem) => {
  await iniciarTreino('upper')
  abrirApp()
  await tocar('Concluí a série')
  await escrever(/Carga/, texto)
  await tocar('Confirmar')
  expect((await screen.findByRole('alert')).textContent).toMatch(mensagem)
  expect((await sessao()).itens[0]!.feitas).toHaveLength(0)
})

test('repetições inválidas explicam e não gravam', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await tocar('Concluí a série')
  await escrever(/Carga/, '60')
  await escrever(/Repetições/, '7,5')
  await tocar('Confirmar')
  expect((await screen.findByRole('alert')).textContent).toMatch(/repetições/)
  expect((await sessao()).itens[0]!.feitas).toHaveLength(0)
})

test('barra fixa aceita zero de peso extra', async () => {
  await iniciarTreino('pull')
  abrirApp()
  await titulo('Barra fixa')
  await tocar('Concluí a série')
  await escrever(/Peso extra/, '0')
  await tocar('Confirmar')
  await screen.findByRole('timer')
  expect((await sessao()).itens[0]!.feitas[0]).toMatchObject({ kg: 0 })
})

test('com histórico, sugere a carga e diz por quê; os botões ajustam', async () => {
  await historico()
  await iniciarTreino('upper')
  abrirApp()
  await screen.findByText('62,5 kg')
  screen.getByText(/topo da faixa/)
  await tocar('Concluí a série')
  expect((await campo(/Carga/)).value).toBe('62,5')
  await tocar('Mais carga')
  await tocar('Menos repetições')
  await tocar('Confirmar')
  await screen.findByText('65 kg × 5')
  screen.getByText(/Recorde/)
})

test('fechar o painel é "ainda não terminei"', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await tocar('Concluí a série')
  await tocar('Fechar')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(await sessao()).toMatchObject({ concluindo: null, descanso: null })
})

test('app fechado entre o arraste e o "Confirmar": reabre no painel, com a hora do arraste', async () => {
  await iniciarTreino('upper')
  const { unmount } = abrirApp()
  await tocar('Concluí a série')
  await screen.findByRole('dialog')
  unmount()
  passar(50)
  abrirApp()
  await escrever(/Carga/, '60')
  await tocar('Confirmar')
  await waitFor(async () => expect((await screen.findByRole('timer')).textContent).toBe('1:40'))
})

test('descanso que venceu com a tela bloqueada: mostra há quanto tempo, sem alerta atrasado', async () => {
  const bipe = vi.spyOn(som, 'bipe')
  await iniciarTreino('upper')
  await serie()
  abrirApp()
  await screen.findByRole('timer')
  passar(150 + 80)
  voltarAoApp()
  await screen.findByText('Descanso acabou há 1:20')
  expect(screen.queryByText('Bora!')).toBeNull()
  expect(bipe).not.toHaveBeenCalled()
})

test('descanso que vence com a tela aberta: alerta laranja e um bipe só', async () => {
  const bipe = vi.spyOn(som, 'bipe')
  await iniciarTreino('upper')
  await serie()
  abrirApp()
  await screen.findByRole('timer')
  await new Promise((r) => setTimeout(r, 300))
  passar(150.2)
  await screen.findByText('Bora!', {}, { timeout: 2000 })
  await new Promise((r) => setTimeout(r, 600))
  expect(bipe).toHaveBeenCalledTimes(1)
  passar(7)
  await waitFor(() => expect(screen.queryByText('Bora!')).toBeNull(), { timeout: 2000 })
})

test('mexer no descanso só depois do arraste', async () => {
  await iniciarTreino('upper')
  await serie()
  abrirApp()
  await screen.findByRole('timer')
  expect(screen.queryByRole('button', { name: /15 segundos|Pular/ })).toBeNull()
  await tocar('Ajustar ou desfazer')
  await tocar('Mais 15 segundos')
  await waitFor(() => expect(screen.getByRole('timer').textContent).toBe('2:45'))
  await tocar('Menos 15 segundos')
  await waitFor(() => expect(screen.getByRole('timer').textContent).toBe('2:30'))
  await tocar('Pular')
  await screen.findByText('Série 2 de 4')
})

test('desfazer no descanso só aparece depois do arraste, e volta à série', async () => {
  await iniciarTreino('upper')
  await serie()
  abrirApp()
  await screen.findByRole('timer')
  expect(screen.queryByRole('button', { name: 'Desfazer série' })).toBeNull()
  await tocar('Ajustar ou desfazer')
  await tocar('Desfazer série')
  await screen.findByText('Série 1 de 4')
})

test('gravação recusada mostra o erro e mantém o painel', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await tocar('Concluí a série')
  await escrever(/Carga/, '60')
  vi.spyOn(banco.emAndamento, 'put').mockRejectedValue(new Error('cheio'))
  await tocar('Confirmar')
  expect((await screen.findByRole('alert')).textContent).toMatch(/Não consegui salvar/)
  screen.getByRole('dialog')
  expect(screen.queryByRole('timer')).toBeNull()
})

// ---- Opções ----

test('como fazer avança só com toque, do início à volta', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await tocar('Como fazer: Supino reto com barra')
  const painel = within(await screen.findByRole('dialog'))
  painel.getByText('Travas de segurança no lugar')
  painel.getByText('Quicar a barra no peito')
  await userEvent.click(painel.getByRole('button', { name: 'Próximo' }))
  painel.getByText('Leve a barra até o meio do peito.')
  painel.getByText('2 segundos')
  await userEvent.click(painel.getByRole('button', { name: 'Próximo' }))
  painel.getByText('1 segundo')
  expect(painel.getByRole('button', { name: '3. Suba' }).getAttribute('aria-pressed')).toBe('true')
  await userEvent.click(painel.getByRole('button', { name: 'Ver do início' }))
  painel.getByText('Travas de segurança no lugar')
  expect((await sessao()).itens[0]!.feitas).toHaveLength(0)
})

test('como fazer também abre pelas opções; sem internet, o vídeo explica em vez de abrir', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await opcao('Como fazer')
  const link = await screen.findByRole('link', { name: /Ver vídeo/ })
  expect(new URL(link.getAttribute('href')!).searchParams.get('search_query')).toMatch(/Supino reto com barra/)
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  act(() => void window.dispatchEvent(new Event('offline')))
  expect(screen.queryByRole('link', { name: /Ver vídeo/ })).toBeNull()
  screen.getByText(/precisa de internet/)
})

test('a prancha tem só dois passos', async () => {
  await iniciarTreino('legs')
  await mudarSessao((s) => fazerAgora(s, s.itens.findIndex((i) => i.exercicio === 'prancha')))
  abrirApp()
  await tocar('Como fazer: Prancha')
  const passos = within(await screen.findByRole('group', { name: 'Passos' })).getAllByRole('button')
  expect(passos.map((b) => b.textContent)).toEqual(['1. Início', '2. Segure'])
})

test('"Não deu" grava o ponto, vira a dica da próxima série e some depois de "Deu"', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await screen.findByRole('region', { name: 'Confira antes de começar' })
  await tocar('Concluí a série')
  await escrever(/Carga/, '60')
  expect(screen.queryByRole('button', { name: 'Pés firmes no chão' })).toBeNull()
  await tocar('Não deu')
  await tocar('Pés firmes no chão')
  await tocar('Confirmar')
  await screen.findByRole('timer')
  expect((await sessao()).itens[0]!.feitas).toMatchObject([{ kg: 60, tecnica: 'nao', faltou: 1 }])

  passar(200)
  await screen.findByRole('region', { name: 'Acerte nesta série' }, { timeout: 2000 })
  await tocar('Concluí a série')
  expect((await screen.findByRole('button', { name: 'Não deu' })).getAttribute('aria-pressed')).toBe('false')
  await tocar('Deu')
  await tocar('Confirmar')
  await screen.findByRole('timer')
  passar(200)
  await screen.findByRole('region', { name: 'Pense nisto' }, { timeout: 2000 })
})

test('confirmar sem responder grava a série sem resposta', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await tocar('Concluí a série')
  await escrever(/Carga/, '60')
  await tocar('Confirmar')
  await screen.findByRole('timer')
  expect((await sessao()).itens[0]!.feitas[0]).not.toHaveProperty('tecnica')
})

test('o aquecimento não pergunta da técnica', async () => {
  await iniciarTreino('upper')
  await mudarSessao((s) => concluir(aquecer(s), new Date()))
  abrirApp()
  await screen.findByRole('button', { name: 'Confirmar' })
  expect(screen.queryByRole('button', { name: 'Não deu' })).toBeNull()
})

test('corrigir série muda a resposta e devolve a dica normal', async () => {
  await iniciarTreino('upper')
  await mudarSessao((s) => registrar(concluir(s, new Date()), { kg: 60, n: 8, tecnica: 'nao', faltou: 0 }))
  passar(200)
  abrirApp()
  await screen.findByRole('region', { name: 'Acerte nesta série' })
  await opcao('Corrigir série')
  await tocar(/60 kg × 8/)
  expect((await screen.findByRole('button', { name: 'Travas de segurança no lugar' })).getAttribute('aria-pressed')).toBe('true')
  await tocar('Deu')
  await tocar('Salvar série')
  await screen.findByRole('region', { name: 'Pense nisto' })
  expect((await sessao()).itens[0]!.feitas[0]).not.toHaveProperty('faltou')
})

test('stiff no Smith aceita só a barra', async () => {
  await escolherPreferencia('maquinas')
  await iniciarTreino('lower')
  await mudarSessao((s) => fazerAgora(s, 1))
  abrirApp()
  await titulo('Stiff no Smith')
  await tocar('Concluí a série')
  await escrever(/Soma das anilhas/, '0')
  await tocar('Confirmar')
  await screen.findByRole('timer')
  screen.getByText('Só a barra × 8')
})

test('trocar exercício', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await opcao('Trocar exercício')
  await tocar(/^Supino máquina/)
  await titulo('Supino máquina')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})

test('fazer outro agora', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await opcao('Fazer outro agora')
  await tocar(/^Puxada frontal/)
  await titulo('Puxada frontal')
})

test('aquecimento sugere metade da carga e não conta como série', async () => {
  await historico()
  await iniciarTreino('upper')
  abrirApp()
  await opcao('Série de aquecimento')
  await screen.findByText('Aquecimento')
  await tocar('Concluí a série')
  expect((await campo(/Carga/)).value).toBe('30')
  await tocar('Confirmar')
  await screen.findByText(/Série 1 de 4/)
  expect((await sessao()).itens[0]!.feitas[0]).toMatchObject({ aquecimento: true })
})

test('mais uma série, no descanso, vale para o exercício que acabou', async () => {
  await iniciarTreino('upper')
  for (let i = 0; i < 4; i++) {
    passar(200)
    await serie()
  }
  abrirApp()
  await opcao(/^Mais uma série de Supino reto/)
  await waitFor(async () => expect(await sessao()).toMatchObject({ atual: 0, itens: [{ extras: 1 }, {}, {}, {}, {}, {}] }))
})

test('corrigir e apagar uma série', async () => {
  await iniciarTreino('upper')
  await serie(60, 8)
  abrirApp()
  await opcao('Corrigir série')
  await tocar(/60 kg × 8/)
  await escrever(/Carga/, '55')
  await tocar('Salvar série')
  await waitFor(async () => expect((await sessao()).itens[0]!.feitas[0]!.kg).toBe(55))
  await tocar(/55 kg × 8/)
  await tocar('Apagar série')
  await waitFor(async () => expect((await sessao()).itens[0]!.feitas).toHaveLength(0))
})

test('apagar a única série durante o descanso volta à primeira série', async () => {
  await iniciarTreino('upper')
  await serie(60, 8)
  abrirApp()
  await screen.findByRole('timer')
  await opcao('Corrigir série')
  await tocar(/60 kg × 8/)
  await tocar('Apagar série')
  await screen.findByText('Série 1 de 4')
})

test('descanso gravado sem nenhuma série não derruba a tela', async () => {
  await iniciarTreino('upper')
  await serie()
  await banco.emAndamento.toCollection().modify((s) => void (s.itens[0]!.feitas = []))
  abrirApp()
  await screen.findByRole('timer')
})

test('vencido o descanso, "mais uma série" fala do exercício da vez', async () => {
  await iniciarTreino('upper')
  for (let i = 0; i < 4; i++) {
    passar(200)
    await serie()
  }
  passar(200)
  abrirApp()
  await tocar('Opções')
  await screen.findByRole('button', { name: /^Mais uma série de Remada curvada/ })
})

test('esforço e nota sobrevivem a sair do resumo', async () => {
  await iniciarTreino('upper')
  await serie()
  await mudarSessao(encerrar)
  const { unmount } = abrirApp()
  await tocar('Esforço 8')
  await escrever(/Nota/, 'Dormi mal')
  await waitFor(async () => expect(await sessao()).toMatchObject({ esforco: 8, nota: 'Dormi mal' }))
  unmount()
  abrirApp()
  expect((await campo(/Nota/)).value).toBe('Dormi mal')
  expect(screen.getByRole('button', { name: 'Esforço 8' }).getAttribute('aria-pressed')).toBe('true')
  lerBackup(JSON.stringify(await montarBackup()))
})

test('treino parado com série por confirmar avisa antes de encerrar', async () => {
  await iniciarTreino('upper')
  await serie()
  await mudarSessao((s) => concluir(s, new Date()))
  passar(3 * 3600)
  abrirApp()
  await screen.findByText(/série sem confirmar/)
})

test('desligar o bipe vale para os próximos treinos', async () => {
  const bipe = vi.spyOn(som, 'bipe')
  await iniciarTreino('upper')
  await serie()
  abrirApp()
  await tocar('Opções')
  await userEvent.click(await screen.findByRole('switch', { name: /Bipe/ }))
  await waitFor(async () => expect((await banco.config.get('eu'))!.bipe).toBe(false))
  await new Promise((r) => setTimeout(r, 300))
  passar(150.2)
  await screen.findByText('Bora!', {}, { timeout: 2000 })
  expect(bipe).not.toHaveBeenCalled()
})

test('pular, encerrar e descartar pedem arraste', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await opcao('Pular exercício')
  expect((await sessao()).atual).toBe(0)
  within(screen.getByRole('dialog')).getByTestId('trilho')
  await tocar('Pular exercício')
  await titulo('Remada curvada com barra')
  await serie()
  await opcao('Encerrar treino')
  expect((await sessao()).atual).toBe(1)
  within(screen.getByRole('dialog')).getByTestId('trilho')
  await tocar('Encerrar treino')
  await titulo('Resumo do treino')
  await opcao('Descartar treino')
  expect(await sessao()).toBeDefined()
  await tocar('Descartar treino')
  await titulo('Bora, Ana Teste')
  expect(await sessao()).toBeUndefined()
})

// ---- Resumo, Hoje, histórico e retomada ----

test('resumo: volume, recorde, comparação, e salvar avança a fila', async () => {
  await historico(60, [8, 8, 8, 8]) // 1.920 kg
  await iniciarTreino('upper')
  for (let i = 0; i < 4; i++) {
    passar(180)
    await serie(62.5, 8) // 2.000 kg
  }
  await mudarSessao(encerrar)
  abrirApp()
  await titulo('Resumo do treino')
  screen.getByText('2.000 kg')
  screen.getByText('12 min')
  screen.getByText(/80 kg a mais/)
  within(screen.getByRole('list', { name: 'Recordes' })).getByText(/Supino reto/)
  await tocar('Esforço 8')
  await escrever(/Nota/, 'Subiu bem')
  await tocar('Salvar treino')
  await screen.findByText(/Feito hoje/)
  screen.getByText(/Inferiores/)
  expect((await banco.treinosFeitos.get('2026-01-08'))!.sessao).toMatchObject({ esforco: 8, nota: 'Subiu bem' })
})

test('sem com o que comparar, o resumo não inventa', async () => {
  await iniciarTreino('upper')
  await serie()
  await mudarSessao(encerrar)
  abrirApp()
  await titulo('Resumo do treino')
  expect(screen.queryByText(/a mais|a menos/)).toBeNull()
  expect(screen.queryByRole('list', { name: 'Recordes' })).toBeNull()
})

test('tudo pulado: só dá para descartar ou voltar', async () => {
  await iniciarTreino('upper')
  await mudarSessao(encerrar)
  abrirApp()
  await screen.findByText(/nenhuma série/)
  expect(screen.queryByRole('button', { name: 'Salvar treino' })).toBeNull()
  await tocar('Voltar ao treino')
  await titulo('Supino reto com barra')
})

test('sair sem encerrar: faixa nas abas leva de volta, e a versão nova espera', async () => {
  vi.stubGlobal('versaoNova', true)
  await iniciarTreino('upper')
  await serie()
  abrirApp()
  await screen.findByRole('timer')
  expect(screen.queryByRole('button', { name: 'Atualizar' })).toBeNull()
  await userEvent.click(screen.getByRole('link', { name: 'Voltar às abas' }))
  await titulo('Bora, Ana Teste')
  expect(screen.queryByRole('button', { name: 'Atualizar' })).toBeNull()
  await userEvent.click(await screen.findByRole('link', { name: /Descanso 2:30/ }))
  await screen.findByRole('timer')
})

test('treino parado há 3 horas abre em Hoje e pergunta o que fazer', async () => {
  await iniciarTreino('upper')
  await serie()
  passar(3 * 3600)
  abrirApp('#/treino/ativo')
  await titulo('Bora, Ana Teste')
  await screen.findByRole('button', { name: 'Encerrar com o que foi feito' })
  screen.getByTestId('trilho') // descartar
  await tocar('Continuar treino')
  await screen.findByText('Série 2 de 4')
})

test('encerrar o treino parado leva ao resumo', async () => {
  await iniciarTreino('upper')
  await serie()
  passar(20 * 3600)
  abrirApp()
  await tocar('Encerrar com o que foi feito')
  await titulo('Resumo do treino')
})

test('desfazer um treino com séries pede confirmação', async () => {
  await iniciarTreino('upper')
  await serie()
  await mudarSessao(encerrar)
  await salvarSessao({ esforco: null, nota: '' })
  abrirApp()
  await tocar('Desfazer treino')
  expect(await banco.treinosFeitos.count()).toBe(1)
  await tocar('Apagar treino e séries')
  await screen.findByRole('button', { name: 'Iniciar treino' })
  expect(await banco.treinosFeitos.count()).toBe(0)
})

test('histórico: abrir um treino mostra as séries', async () => {
  await historico(60, [8, 7])
  await banco.treinosFeitos.update('2026-01-06', { 'sessao.nota': 'Dormi pouco' })
  abrirApp('#/treino')
  await userEvent.click(await screen.findByRole('link', { name: /Superiores.*6 de janeiro/ }))
  await screen.findByText('60 kg × 8')
  screen.getByText('60 kg × 7')
  screen.getByText('Dormi pouco')
})

test('importar um backup troca o treino em andamento sem quebrar a tela', async () => {
  await iniciarTreino('upper')
  await serie()
  const backup = lerBackup(JSON.stringify(await montarBackup()))
  await mudarSessao(encerrar)
  abrirApp()
  await titulo('Resumo do treino')
  await act(() => restaurarBackup(backup))
  await screen.findByRole('timer')
  await act(() => restaurarBackup({ ...backup, dados: { ...backup.dados, emAndamento: [] } }))
  await titulo('Bora, Ana Teste')
})
