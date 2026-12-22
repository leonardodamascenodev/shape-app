import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { concluirOnboarding, escolherPreferencia, salvarRegulagem } from '../../../db/acoes'
import { banco } from '../../../db/banco'
import { lerBackup, montarBackup, restaurarBackup } from '../../../db/backup'
import { iniciarTreino, mudarSessao, salvarSessao } from '../../../db/sessao'
import { pessoa } from '../../../db/teste'
import * as som from '../../../lib/som'
import { abrirApp, escrever, prepararApp, tocar } from '../../../testes'
import { EXERCICIOS } from '../exercicios'
import { aquecer, concluir, encerrar, fazerAgora, pularDescanso, registrar } from '../sessao'
import { TOQUE_DUPLO } from '../../../components/Painel'
import { ajustar, trocarNaFicha } from '../edicao'
import { mudarFicha } from '../../../db/ficha'

prepararApp()
beforeEach(async () => {
  TOQUE_DUPLO.ms = 0
  await concluirOnboarding(pessoa)
  // Quem já viu os guias: aqui o assunto é o treino. A estreia é testada em ComoFazer.test.tsx.
  await banco.guias.bulkPut(Object.keys(EXERCICIOS).map((exercicio) => ({ exercicio, visto: true as const })))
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
/** Uma série deixada no formulário pela versão que pedia "Confirmar". */
const serieAberta = () => mudarSessao((s) => concluir(s, new Date()))
const confirmarSerie = () => tocar('Confirmar')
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

test('"Iniciar treino" abre o treino da vez; sem histórico, começa pelo teste de carga', async () => {
  abrirApp()
  await tocar('Iniciar treino')
  await titulo('Supino reto com barra')
  screen.getByText('Teste de carga 1')
  screen.getByText('20 kg × 6') // a barra
})

test('arrastar grava a meta e passa à segunda série, com o descanso no meio', async () => {
  await historico(60, [7, 7, 7, 7])
  await iniciarTreino('upper')
  abrirApp()
  await titulo('Supino reto com barra')
  screen.getByText('Série 1 de 4')
  screen.getByText('60 kg × 8')
  screen.getByText('Faixa: 6–8 repetições')
  expect(screen.queryByRole('navigation')).toBeNull()

  passar(60)
  await tocar('Concluí a série')
  await screen.findByRole('timer')
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.getByRole('timer').textContent).toBe('2:30')
  screen.getByText('60 kg × 8')
  screen.getByText(/Série 2 de 4: 60 kg × 8/)
  expect((await sessao()).itens[0]!.feitas).toMatchObject([{ kg: 60, n: 8 }])

  passar(151)
  await screen.findByText('Série 2 de 4', {}, { timeout: 2000 })
})

test.each([
  ['', /Digite a carga/],
  ['0', /Digite a carga/],
  ['900', /Digite a carga/],
  ['abc', /Digite a carga/],
])('"Fiz diferente" com carga "%s" explica o que falta e não muda nada', async (texto, mensagem) => {
  await iniciarTreino('upper')
  await serie()
  abrirApp()
  await tocar('Fiz diferente')
  await escrever(/Carga/, texto)
  await confirmarSerie()
  expect((await screen.findByRole('alert')).textContent).toMatch(mensagem)
  expect((await sessao()).itens[0]!.feitas).toMatchObject([{ kg: 60, n: 8 }])
})

test('repetições inválidas explicam e não gravam', async () => {
  await iniciarTreino('upper')
  await serie()
  abrirApp()
  await tocar('Fiz diferente')
  await escrever(/Repetições/, '7,5')
  await confirmarSerie()
  expect((await screen.findByRole('alert')).textContent).toMatch(/repetições/)
  expect((await sessao()).itens[0]!.feitas).toMatchObject([{ kg: 60, n: 8 }])
})

test('barra fixa começa no peso do corpo, sem teste; abaixo do mínimo, oferece a troca', async () => {
  await iniciarTreino('pull')
  abrirApp()
  await titulo('Barra fixa')
  screen.getByText('Peso do corpo × 6')
  await tocar('Concluí a série')
  await screen.findByRole('timer')
  await tocar('Fiz diferente')
  await escrever(/Repetições/, '3')
  await confirmarSerie()
  await waitFor(async () => expect((await sessao()).itens[0]!.feitas).toMatchObject([{ kg: 0, n: 3 }]))
  passar(200)
  await userEvent.click(await screen.findByRole('button', { name: /Trocar exercício/ }, { timeout: 2000 }))
  await screen.findByRole('dialog', { name: 'Trocar por' })
})

test('meta batida: a carga sobe, diz por quê, e a série é recorde', async () => {
  await historico()
  await iniciarTreino('upper')
  abrirApp()
  await screen.findByText('62,5 kg × 6')
  screen.getByText('Hora de subir. Antes: 60 kg.')
  await tocar('Por que essa carga?')
  screen.getByText(/8 ou mais em todas as séries com 60 kg.*4% a mais/)
  await tocar('Concluí a série')
  await screen.findByText(/Recorde/)
})

test('série aberta na versão antiga: ainda dá para confirmar ou voltar atrás', async () => {
  await iniciarTreino('upper')
  await serieAberta()
  const { unmount } = abrirApp()
  // Sem histórico, a estimativa do teste não entra como carga da pessoa.
  expect((await campo(/Carga/)).value).toBe('')
  await tocar('Fechar')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(await sessao()).toMatchObject({ concluindo: null, descanso: null })
  unmount()

  await serieAberta()
  passar(50)
  abrirApp()
  await escrever(/Carga/, '60')
  await confirmarSerie()
  await waitFor(async () => expect((await screen.findByRole('timer')).textContent).toBe('1:40'))
  // Já com séries, o treino da versão antiga segue sem teste.
  screen.getByText(/Série 2 de 4: 60 kg × 6/)
})

test('app fechado no descanso: volta ao mesmo ponto, e "Fiz diferente" não mexe no tempo', async () => {
  await historico(60, [7, 7, 7, 7])
  await iniciarTreino('upper')
  const { unmount } = abrirApp()
  await tocar('Concluí a série')
  await screen.findByRole('timer')
  const antes = await sessao()
  unmount()
  passar(50)
  abrirApp()
  await waitFor(async () => expect((await screen.findByRole('timer')).textContent).toBe('1:40'))
  await tocar('Fiz diferente')
  expect((await campo(/Carga/)).value).toBe('60')
  await escrever(/Repetições/, '6')
  expect((await sessao()).itens[0]!.feitas[0]!.n).toBe(8) // só muda ao confirmar
  await confirmarSerie()
  await screen.findByText(/Série 2 de 4: 60 kg × 6/) // a próxima não pede mais do que saiu
  const depois = await sessao()
  expect(depois.descanso).toEqual(antes.descanso)
  expect(depois.itens[0]!.feitas).toEqual([{ kg: 60, n: 6, em: antes.itens[0]!.feitas[0]!.em }])
  screen.getByRole('timer')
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
  expect(screen.queryByRole('button', { name: /15 segundos|^Pular$/ })).toBeNull()
  await tocar('Pular ou ajustar')
  await tocar('Mais 15 segundos')
  await waitFor(() => expect(screen.getByRole('timer').textContent).toBe('2:45'))
  await tocar('Menos 15 segundos')
  await waitFor(() => expect(screen.getByRole('timer').textContent).toBe('2:30'))
  await tocar('Pular')
  await screen.findByText('Série 2 de 4')
})

test('desfazer no descanso só aparece depois do arraste, e volta à série', async () => {
  await historico()
  await iniciarTreino('upper')
  await serie()
  abrirApp()
  await screen.findByRole('timer')
  expect(screen.queryByRole('button', { name: 'Desfazer série' })).toBeNull()
  await tocar('Pular ou ajustar')
  await tocar('Desfazer série')
  await screen.findByText('Série 1 de 4')
})

test('gravação recusada mostra o erro e não começa o descanso', async () => {
  await historico()
  await iniciarTreino('upper')
  abrirApp()
  await screen.findByText('Série 1 de 4')
  vi.spyOn(banco.emAndamento, 'put').mockRejectedValue(new Error('cheio'))
  await tocar('Concluí a série')
  expect((await screen.findByRole('alert')).textContent).toMatch(/Não consegui salvar/)
  expect(screen.queryByRole('timer')).toBeNull()
  screen.getByText('Série 1 de 4')
})

// ---- Opções ----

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

test('"Deu pra fazer assim?" aparece uma vez, após a última série do exercício', async () => {
  await historico()
  await iniciarTreino('upper')
  for (let i = 0; i < 3; i++) {
    passar(200)
    await serie()
  }
  abrirApp()
  await screen.findByRole('timer')
  expect(screen.queryByRole('group', { name: 'Deu pra fazer assim?' })).toBeNull()
  passar(200)
  await tocar('Concluí a série')
  await screen.findByRole('group', { name: 'Deu pra fazer assim?' })
  expect(screen.queryByRole('button', { name: 'Anotar regulagem' })).toBeNull()
  await tocar('Não deu')
  await tocar('Pés firmes no chão')
  await waitFor(async () => expect((await sessao()).itens[0]!.feitas[3]).toMatchObject({ tecnica: 'nao', faltou: 1 }))
  screen.getByRole('timer') // responder não encerra o descanso
  // Corrigir depois não apaga a resposta.
  await tocar('Fiz diferente')
  await escrever(/Repetições/, '5')
  await confirmarSerie()
  await waitFor(async () => expect((await sessao()).itens[0]!.feitas[3]).toMatchObject({ n: 5, tecnica: 'nao', faltou: 1 }))
})

test('seguir sem responder deixa a série sem resposta', async () => {
  await historico()
  await iniciarTreino('upper')
  abrirApp()
  await tocar('Concluí a série')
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

test('no Smith, o teste começa só com a barra', async () => {
  await escolherPreferencia('maquinas')
  await iniciarTreino('lower')
  await mudarSessao((s) => fazerAgora(s, 1))
  abrirApp()
  await titulo('Stiff no Smith')
  screen.getByText('Só a barra × 8')
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Menos carga' }).disabled).toBe(true)
  await tocar('Concluí a série')
  await tocar('2–3')
  await screen.findByText(/Essa é a sua carga/)
  expect((await sessao()).itens[1]!.feitas).toMatchObject([{ kg: 0, n: 8, teste: '2-3' }])
})

test('trocar exercício', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await opcao('Trocar exercício')
  await tocar(/^Supino máquina/)
  await tocar(/^Só hoje/)
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  await titulo('Supino máquina')
  expect((await banco.plano.get('upper'))!.editada).toBeUndefined()
})

test('trocar "Sempre" mostra o que muda, com séries já feitas, e muda a ficha no mesmo lugar', async () => {
  await iniciarTreino('upper')
  await serie()
  await mudarSessao(pularDescanso)
  abrirApp()
  await opcao('Trocar exercício')
  await tocar(/^Crucifixo máquina/)
  await screen.findByRole('button', { name: /Só hoje.*3 × 12–15, descanso de 1 min/ })
  await tocar(/^Sempre.*4 × 12–15, descanso de 1 min/)
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  await titulo('Crucifixo máquina')
  expect((await banco.plano.get('upper'))!.itens[0]).toMatchObject({ exercicio: 'crucifixo-maquina', series: 4 })
})

test('"Sempre" some quando o novo já está na ficha', async () => {
  await iniciarTreino('upper')
  await mudarFicha('upper', (t) => trocarNaFicha(t, 'remada-curvada', 'supino-maquina'))
  abrirApp()
  await opcao('Trocar exercício')
  await tocar(/^Supino máquina/)
  await screen.findByRole('button', { name: /^Só hoje/ })
  expect(screen.queryByRole('button', { name: /^Sempre/ })).toBeNull()
})

test.each([['Só hoje', undefined], ['Sempre', true]] as const)('exercício que a limitação não permite: avisa antes da 1ª série e troca em um toque, %s', async (botao, editada) => {
  await iniciarTreino('upper')
  await banco.perfil.update('eu', { limitacoes: ['ombro'] })
  abrirApp()
  const aviso = within(await screen.findByRole('region', { name: 'Limitação' }))
  aviso.getByText('Não combina com sua limitação no ombro.')
  expect((await sessao()).itens[0]!.exercicio).toBe('supino-reto')
  await userEvent.click(aviso.getByRole('button', { name: botao }))
  await titulo('Supino máquina')
  expect(screen.queryByRole('region', { name: 'Limitação' })).toBeNull()
  expect((await banco.plano.get('upper'))!.editada).toBe(editada)
})

test('com o aviso de limitação, sai o que é secundário: junto, a barra de concluir desce para fora da tela', async () => {
  await historico()
  await iniciarTreino('upper')
  await banco.perfil.update('eu', { limitacoes: ['ombro'] })
  abrirApp()
  await screen.findByRole('region', { name: 'Limitação' })
  expect(screen.queryByRole('button', { name: 'Por que essa carga?' })).toBeNull()
  screen.getByText(/Pare quando ainda sobrarem/)
  await tocar('Só hoje')
  await titulo('Supino máquina')
  expect(screen.queryByRole('region', { name: 'Limitação' })).toBeNull()
})

test('aviso de limitação: continua depois do aquecimento, e "Sempre" diz o que entra na ficha quando é diferente', async () => {
  await historico()
  await iniciarTreino('upper')
  await banco.perfil.update('eu', { limitacoes: ['ombro'] })
  await mudarSessao((s) => registrar(concluir(aquecer(s), new Date()), { kg: 30, n: 6 }))
  await mudarSessao(pularDescanso)
  await mudarFicha('upper', (t) => ajustar(t, 'supino-reto', { series: 2, reps: '10–12', descanso: 60, testar: false }))
  abrirApp()
  const aviso = within(await screen.findByRole('region', { name: 'Limitação' }))
  aviso.getByText(/4 × 6–8, descanso de 2min30/)
  aviso.getByText('Na ficha, entra com 2 × 10–12, descanso de 1 min.')
})

test('toque duplo na lista de trocas não escolhe "Sempre"', async () => {
  TOQUE_DUPLO.ms = 400
  await iniciarTreino('upper')
  abrirApp()
  await opcao('Trocar exercício')
  await new Promise((r) => setTimeout(r, 420))
  await tocar(/^Supino máquina/)
  await tocar(/^Sempre/)
  expect((await sessao()).itens[0]!.exercicio).toBe('supino-reto')
  await new Promise((r) => setTimeout(r, 420))
  await tocar(/^Sempre/)
  await waitFor(async () => expect((await sessao()).itens[0]!.exercicio).toBe('supino-maquina'))
})

test('com série feita, o aviso de limitação não aparece', async () => {
  await iniciarTreino('upper')
  await serie()
  await mudarSessao(pularDescanso)
  await banco.perfil.update('eu', { limitacoes: ['ombro'] })
  abrirApp()
  await titulo('Supino reto com barra')
  expect(screen.queryByRole('region', { name: 'Limitação' })).toBeNull()
})

test('fazer outro agora', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await opcao('Fazer outro agora')
  await tocar(/^Puxada frontal/)
  await titulo('Puxada frontal')
})

test('aquecimento sugere metade da carga, conclui num arraste e não conta como série', async () => {
  await historico()
  await iniciarTreino('upper')
  abrirApp()
  await opcao('Série de aquecimento')
  await screen.findByText('Aquecimento')
  screen.getByText('30 kg × 6')
  await tocar('Concluí a série')
  await waitFor(async () => expect((await screen.findByRole('timer')).textContent).toBe('1:00'))
  screen.getByText(/Série 1 de 4/)
  expect((await sessao()).itens[0]!.feitas).toMatchObject([{ kg: 30, aquecimento: true }])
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
  await screen.findByText('Teste de carga 1')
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

// ---- Meta exata ----

test('arrastar duas vezes seguidas grava uma série só', async () => {
  await historico()
  await iniciarTreino('upper')
  abrirApp()
  const botao = await screen.findByRole('button', { name: 'Concluí a série' })
  act(() => {
    botao.click()
    botao.click()
  })
  await screen.findByRole('timer')
  await new Promise((r) => setTimeout(r, 100))
  expect((await sessao()).itens[0]!.feitas).toHaveLength(1)
})

test('subida em carga baixa: busca 2 repetições além do topo e explica', async () => {
  await historico(20, [8, 8, 8, 8])
  await iniciarTreino('upper')
  abrirApp()
  await screen.findByText('20 kg × 9')
  await tocar('Por que essa carga?')
  screen.getByText(/22,5 kg, é 13% a mais.*10 em todas/)
})

test('a última série se corrige depois do descanso e no resumo, e o recorde se refaz', async () => {
  await historico(60, [7, 7])
  await iniciarTreino('upper')
  await serie(60, 8)
  passar(400)
  abrirApp()
  await screen.findByText('Última série')
  screen.getByText('Série 2 de 4')
  await tocar('Fiz diferente')
  await escrever(/Repetições/, '9')
  await confirmarSerie()
  await screen.findByText('60 kg × 9')
  await act(() => mudarSessao(encerrar))
  await titulo('Resumo do treino')
  within(screen.getByRole('list', { name: 'Recordes' })).getByText(/60 kg × 9/)
  screen.getByRole('group', { name: 'Deu pra fazer assim?' })
  await tocar('Fiz diferente')
  await escrever(/Repetições/, '7')
  await confirmarSerie()
  await waitFor(() => expect(screen.queryByRole('list', { name: 'Recordes' })).toBeNull())
  await tocar('Deu')
  await waitFor(async () => expect((await sessao()).itens[0]!.feitas).toMatchObject([{ n: 7, tecnica: 'deu' }]))
})

test('as explicações aparecem uma vez só', async () => {
  await historico()
  await iniciarTreino('upper')
  abrirApp()
  await screen.findByText(/Parou antes da meta/)
  await tocar('Concluí a série')
  await screen.findByRole('timer')
  passar(200)
  await screen.findByText('Série 2 de 4', {}, { timeout: 2000 })
  expect(screen.queryByText(/Parou antes da meta/)).toBeNull()
})

// ---- Teste de carga ----

const cargasFeitas = async () => (await sessao()).itens[0]!.feitas.map((f) => [f.kg, f.teste, !!f.aquecimento])

test('carga inicial leve: testa, descansa 60 s, sobe e acerta; o acerto é a 1ª série', async () => {
  await iniciarTreino('push') // 60 kg, feminino, intermediária: supino inclinado com 5 kg em cada halter
  abrirApp()
  await screen.findByText('Teste de carga 1')
  screen.getByText('5 kg × 8')
  screen.getByText('Estimativa leve para começar.')
  screen.getByText(/alonga este primeiro treino/)
  await tocar('Concluí a série')
  await screen.findByRole('group', { name: /Quantas ainda sairiam/ })
  expect(screen.getByRole('timer').textContent).toBe('2:00')
  expect(screen.queryByText(/Teste de carga 2/)).toBeNull() // a próxima carga espera a resposta
  await tocar('6 ou mais')
  await screen.findByText(/Teste de carga 2: 6 kg × 8/)
  await waitFor(() => expect(screen.getByRole('timer').textContent).toBe('1:00'))
  passar(61)
  await screen.findByText('Teste de carga 2', {}, { timeout: 2000 })
  expect(screen.queryByText(/alonga este primeiro treino/)).toBeNull()
  await tocar('Concluí a série')
  await tocar('2–3')
  await screen.findByText(/Essa é a sua carga/)
  screen.getByText(/Série 2 de 3: 6 kg × 8/)
  expect(await cargasFeitas()).toEqual([[5, '6+', true], [6, '2-3', false]])
})

test('carga inicial pesada: reduz, e na menor oferece trocar', async () => {
  await iniciarTreino('push')
  await mudarSessao((s) => fazerAgora(s, 2)) // crucifixo máquina, no menor pino
  abrirApp()
  await screen.findByText('5 kg × 12')
  await tocar('Concluí a série')
  await tocar('Não cheguei a 12')
  await screen.findByText('5 kg, não chegou a 12')
  passar(100)
  await userEvent.click(await screen.findByRole('button', { name: /Trocar exercício/ }, { timeout: 2000 }))
  await screen.findByRole('dialog', { name: 'Trocar por' })
})

test('trocar a carga do teste com um toque', async () => {
  await iniciarTreino('push')
  abrirApp()
  await screen.findByText('5 kg × 8')
  await tocar('Mais carga')
  screen.getByText('6 kg × 8')
  screen.getByText('Carga escolhida por você.')
  await tocar('Concluí a série')
  await tocar('2–3')
  await waitFor(async () => expect(await cargasFeitas()).toEqual([[6, '2-3', false]]))
})

test('sem resposta, a pergunta continua depois do descanso e com o app fechado; dá para mudar a resposta', async () => {
  await iniciarTreino('push')
  const { unmount } = abrirApp()
  await tocar('Concluí a série')
  await screen.findByRole('group', { name: /Quantas ainda sairiam/ })
  unmount()
  passar(300)
  abrirApp()
  await screen.findByRole('group', { name: /Quantas ainda sairiam/ })
  await screen.findByText('Descanso acabou há 3:00')
  expect(screen.queryByRole('button', { name: 'Concluí a série' })).toBeNull()
  await tocar('Não sei')
  await screen.findByText('Teste de carga 2')
  expect(screen.getAllByText('5 kg × 8')).toHaveLength(2) // o anterior e o próximo
  await tocar('Concluí a série')
  await tocar('2–3')
  await tocar('Mudar resposta')
  await tocar('4–5')
  await screen.findByText(/Teste de carga 3: 6 kg × 8/)
})

test('3 testes sem fechar: usa a melhor carga hoje', async () => {
  await iniciarTreino('push')
  abrirApp()
  for (let i = 0; i < 3; i++) {
    await screen.findByText(`Teste de carga ${i + 1}`, {}, { timeout: 2000 })
    await tocar('Concluí a série')
    await tocar('4–5')
    await waitFor(() => expect(screen.queryByRole('group', { name: /Quantas ainda sairiam/ })).toBeNull())
    passar(200)
  }
  await screen.findByText('Série 1 de 3', {}, { timeout: 2000 })
  expect(screen.getAllByText('7 kg × 8')).toHaveLength(2)
  await tocar('Por que essa carga?')
  screen.getByText(/continua no próximo treino/)
})

test('o toque que dispensa o "Bora!" não responde à pergunta', async () => {
  await iniciarTreino('push')
  abrirApp()
  await tocar('Concluí a série')
  await screen.findByRole('group', { name: /Quantas ainda sairiam/ })
  await new Promise((r) => setTimeout(r, 300))
  passar(120.2)
  const alerta = (await screen.findByText('Bora!', {}, { timeout: 2000 })).closest('[role=alert]')!
  expect(alerta.className).not.toMatch(/pointer-events-none/)
  within(alerta as HTMLElement).getByText('falta responder ao teste')
})

test('exercício com histórico não testa; "Refazer teste" começa abaixo da última carga', async () => {
  await historico(60, [7, 7, 7, 7])
  await iniciarTreino('upper')
  abrirApp()
  await screen.findByText('Série 1 de 4')
  await opcao('Refazer teste de carga')
  await screen.findByText('Teste de carga 1')
  screen.getByText('55 kg × 6')
  await tocar('Opções')
  expect(within(await screen.findByRole('dialog')).queryByRole('button', { name: /Refazer teste/ })).toBeNull()
})

test('o degrau anotado muda a próxima carga', async () => {
  await historico()
  await iniciarTreino('upper')
  abrirApp()
  await screen.findByText('62,5 kg × 6')
  await opcao('Regulagem e degrau da carga')
  await escrever(/De quanto em quanto/, '0')
  await tocar('Salvar regulagem')
  expect((await screen.findByRole('alert')).textContent).toMatch(/degrau/)
  await escrever(/De quanto em quanto/, '5')
  await tocar('Salvar regulagem')
  await screen.findByText('65 kg × 6')
  await salvarRegulagem('supino-reto', 'suporte no 8')
  expect(await banco.guias.get('supino-reto')).toMatchObject({ regulagem: 'suporte no 8', degrau: 5 })
})

test('encerrar só com testes feitos guarda o treino, e o teste continua no próximo', async () => {
  await iniciarTreino('push')
  abrirApp()
  await tocar('Concluí a série')
  await tocar('6 ou mais')
  await screen.findByText(/Teste de carga 2: 6 kg/)
  await opcao('Encerrar treino')
  await tocar('Encerrar treino')
  await titulo('Resumo do treino')
  await tocar('Salvar treino')
  await screen.findByText(/Feito hoje/)
  passar(86400)
  await act(() => iniciarTreino('push'))
  await screen.findByText('6 kg × 8')
  screen.getByText(/continua de onde parou/)
})

test('o toque que dispensa o "Bora!" não troca a carga do teste', async () => {
  await iniciarTreino('push')
  abrirApp()
  await tocar('Concluí a série')
  await tocar('6 ou mais')
  await screen.findByText(/Teste de carga 2: 6 kg/)
  await new Promise((r) => setTimeout(r, 300))
  passar(60.2)
  const alerta = (await screen.findByText('Bora!', {}, { timeout: 2000 })).closest('[role=alert]')!
  await waitFor(() => expect(alerta.className).not.toMatch(/pointer-events-none/))
})

test('degrau pequeno demais é recusado', async () => {
  await historico()
  await iniciarTreino('upper')
  abrirApp()
  await opcao('Regulagem e degrau da carga')
  await escrever(/De quanto em quanto/, '0,1')
  await tocar('Salvar regulagem')
  expect((await screen.findByRole('alert')).textContent).toMatch(/0,5/)
})

test('com "Ainda pesado?" na tela, os pontos de conferir saem: os três juntos empurravam a barra para fora', async () => {
  await iniciarTreino('upper')
  abrirApp()
  await titulo('Supino reto com barra')
  screen.getByRole('region', { name: 'Confira antes de começar' })
  await tocar('Concluí a série')
  await tocar('Não cheguei a 6')
  passar(200)
  await screen.findByRole('button', { name: /Trocar exercício/ }, { timeout: 2000 })
  expect(screen.queryByRole('region', { name: 'Confira antes de começar' })).toBeNull()
})
