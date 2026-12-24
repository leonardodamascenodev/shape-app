import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { concluirOnboarding } from '../../db/acoes'
import { banco } from '../../db/banco'
import { iniciarTreino } from '../../db/sessao'
import { pessoa } from '../../db/teste'
import { abrirApp, escrever, prepararApp, tocar } from '../../testes'
import { GpsFalso } from './gpsFalso'
import { INICIO, ponto } from './simulador'

prepararApp()

let gps: GpsFalso
const definir = (nome: string, value: unknown) => Object.defineProperty(navigator, nome, { value, configurable: true })
const travar = () => definir('wakeLock', { request: vi.fn(async () => Object.assign(new EventTarget(), { release: async () => {} })) })
beforeEach(async () => {
  gps = new GpsFalso()
  definir('geolocation', gps)
  travar()
  vi.setSystemTime(INICIO)
  await concluirOnboarding(pessoa)
})
afterEach(() => {
  definir('wakeLock', undefined)
  definir('geolocation', undefined)
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
})

/** O tempo anda, e o GPS entrega um ponto por segundo a 3 m/s. */
const andar = (de: number, ate: number, precisao = 5) =>
  act(async () => {
    for (let s = de; s <= ate; s++) {
      vi.setSystemTime(INICIO + s * 1000)
      gps.emitir(ponto(s, [3 * s, 0], precisao))
    }
  })
const mostrar = (valor: 'visible' | 'hidden', segundo: number) =>
  act(async () => {
    vi.setSystemTime(INICIO + segundo * 1000)
    Object.defineProperty(document, 'visibilityState', { value: valor, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
const salvos = (n: number) => waitFor(async () => expect(await banco.pontosGps.count()).toBe(n))
const teste = async () => (await banco.testesGps.toArray())[0]!
/** Abre a tela, confere e começa. Só depois disso os pontos contam. */
async function gravando() {
  const tela = abrirApp('#/ajustes/gps')
  await tocar('Começar')
  await andar(0, 0)
  await tocar('Começar a gravar')
  await screen.findByRole('button', { name: 'Encerrar teste' })
  await waitFor(() => expect(gps.ouvintes.size).toBe(1))
  return tela
}
const valor = (nome: string | RegExp) => within(screen.getByText(nome).closest('div')!).getByRole('definition').textContent

test('Ajustes leva ao teste, que avisa o que acontece com os percursos e não pede nada antes do toque', async () => {
  abrirApp('#/ajustes')
  await userEvent.click(await screen.findByRole('link', { name: /Teste de GPS/ }))
  await screen.findByRole('heading', { level: 1, name: 'Teste de GPS' })
  screen.getByText(/apagar o app apaga os percursos/i)
  screen.getByText(/não entram no backup/)
  expect(gps.pedidos).toBe(0)
  await tocar('Começar')
  expect(gps.pedidos).toBe(1)
})

test('fora do app instalado, não deixa começar', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  abrirApp('#/ajustes/gps')
  // A porta de instalação aparece antes; a pessoa pode seguir no navegador.
  await tocar('Continuar no navegador')
  await screen.findByText(/Abra o Shape pelo ícone/)
  expect(screen.queryByRole('button', { name: 'Começar' })).toBeNull()
})

test('com treino em andamento, não deixa começar', async () => {
  await iniciarTreino((await banco.plano.toCollection().first())!.id)
  abrirApp()
  await waitFor(() => expect(window.location.hash).toBe('#/treino/ativo'))
  act(() => void (window.location.hash = '#/ajustes/gps'))
  await screen.findByText(/Termine o treino/)
  expect(screen.queryByRole('button', { name: 'Começar' })).toBeNull()
})

test('antes de gravar, mostra localização, tela acesa e sinal, e lembra do que atrapalha', async () => {
  abrirApp('#/ajustes/gps')
  await tocar('Começar')
  await waitFor(() => expect(valor('Tela acesa')).toMatch(/Ativada/))
  expect(valor('Localização')).toMatch(/Esperando/)
  expect(valor('Sinal')).toMatch(/Procurando/)
  screen.getByText(/Modo Pouca Energia/)
  screen.getByText(/botão lateral/)
  expect(screen.queryByRole('button', { name: 'Começar a gravar' })).toBeNull()
  await andar(0, 0, 45)
  expect(valor('Localização')).toBe('Liberada')
  expect(valor('Sinal')).toBe('±45 m, ruim')
  await andar(1, 1, 6)
  expect(valor('Sinal')).toBe('±6 m, bom')
  expect(await banco.testesGps.count()).toBe(0)
  await screen.findByRole('button', { name: 'Começar a gravar' })
})

test('localização aproximada: ensina a ligar a precisa', async () => {
  abrirApp('#/ajustes/gps')
  await tocar('Começar')
  await andar(0, 0, 3000)
  await screen.findByText(/Localização Precisa/)
})

test('permissão negada: não cria teste, ensina a liberar e protege os dados', async () => {
  abrirApp('#/ajustes/gps')
  await tocar('Começar')
  await act(async () => gps.negar())
  await screen.findByText(/Serviços de Localização/)
  screen.getByText(/Sites do Safari/)
  screen.getByText(/Não apague o ícone/)
  expect(await banco.testesGps.count()).toBe(0)
  expect(gps.ouvintes.size).toBe(0)
  await tocar('Tentar de novo')
  expect(gps.pedidos).toBe(2)
})

test('desistir antes de gravar desliga o GPS', async () => {
  abrirApp('#/ajustes/gps')
  await tocar('Começar')
  await tocar('Cancelar')
  await screen.findByRole('button', { name: 'Começar' })
  expect(gps.ouvintes.size).toBe(0)
})

test('grava, mostra os números, encerra e faz o relatório', async () => {
  abrirApp('#/ajustes/gps')
  await tocar('Começar')
  await andar(0, 0)
  await escrever(/Bateria agora/, '80')
  await tocar('Começar a gravar')
  await screen.findByRole('button', { name: 'Encerrar teste' })
  expect(screen.queryByRole('navigation')).toBeNull()
  await waitFor(() => expect(gps.ouvintes.size).toBe(1))
  await andar(1, 400)
  await screen.findByText('1,20')
  await salvos(400)
  screen.getByText('6:39')
  expect(screen.getAllByText('5:33')).toHaveLength(2)
  await tocar('Encerrar teste')
  await screen.findByRole('heading', { level: 1, name: 'Relatório' })
  expect(gps.ouvintes.size).toBe(0)
  expect(valor('Distância')).toBe('1,20 km')
  expect(valor('Pontos gravados')).toBe('400')
  expect(valor('Precisão média')).toBe('±5 m')
  expect(valor(/Maior intervalo sem sinal/)).toBe('Nenhum')
  expect(valor(/Tela apagou ou o app saiu da frente/)).toBe('Nenhuma vez')
  expect((await teste()).bateriaInicio).toBe(80)
  await escrever(/Bateria no fim/, '77')
  await tocar('Salvar bateria')
  await screen.findByText('Gastou 3%')
  await tocar('Um pouco')
  await waitFor(async () => expect(await teste()).toMatchObject({ bateriaFim: 77, esquentou: 'pouco' }))
})

test('toque duplo em "Começar a gravar" cria um teste só', async () => {
  abrirApp('#/ajustes/gps')
  await tocar('Começar')
  await andar(0, 0)
  const botao = await screen.findByRole('button', { name: 'Começar a gravar' })
  fireEvent.click(botao)
  fireEvent.click(botao)
  await screen.findByRole('button', { name: 'Encerrar teste' })
  expect(await banco.testesGps.count()).toBe(1)
})

test('a rota não tira da gravação, e o aviso de versão nova espera', async () => {
  vi.stubGlobal('versaoNova', true)
  await gravando()
  act(() => void (window.location.hash = '#/hoje'))
  await andar(1, 5)
  await salvos(5)
  screen.getByRole('button', { name: 'Encerrar teste' })
  expect(screen.queryByRole('button', { name: 'Atualizar' })).toBeNull()
})

test('sair do app vira falha separada, e o GPS é religado na volta', async () => {
  await gravando()
  await andar(1, 60)
  const antes = gps.pedidos
  await mostrar('hidden', 60)
  await mostrar('visible', 90)
  await waitFor(() => expect(gps.pedidos).toBe(antes + 1))
  expect(gps.ouvintes.size).toBe(1)
  await andar(91, 150)
  await waitFor(async () => expect((await teste()).eventos.map((e) => e.tipo)).toEqual(['saiu', 'voltou']))
  await salvos(120)
  await tocar('Encerrar teste')
  await screen.findByRole('heading', { level: 1, name: 'Relatório' })
  expect(valor(/Tela apagou ou o app saiu da frente/)).toBe('1 vez, 0:30')
  expect(valor(/Maior intervalo sem sinal/)).toBe('Nenhum')
  screen.getByText(/fora da frente/)
})

test('sem sinal: diz há quanto tempo, e o ritmo de agora vira traço', async () => {
  await gravando()
  await andar(1, 60)
  await act(async () => void vi.setSystemTime(INICIO + 80_000))
  await screen.findByText('Sem sinal há 20 s', undefined, { timeout: 4000 })
  screen.getByText('–')
})

test('app fechado no meio: reabre em "interrompido", sem pedir localização, e continua com o toque', async () => {
  const tela = await gravando()
  await andar(1, 100)
  await salvos(100)
  tela.unmount()
  gps.ouvintes.clear()
  const antes = gps.pedidos
  vi.setSystemTime(INICIO + 300_000)
  abrirApp()
  await screen.findByRole('heading', { level: 1, name: 'Teste interrompido' })
  screen.getByText(/0,30 km/)
  expect(gps.pedidos).toBe(antes)
  await tocar('Continuar gravando')
  await waitFor(() => expect(gps.ouvintes.size).toBe(1))
  await andar(301, 400)
  await salvos(200)
  await tocar('Encerrar teste')
  await screen.findByRole('heading', { level: 1, name: 'Relatório' })
  expect(valor('Distância')).toBe('0,59 km')
  expect(valor('App fechado')).toBe('1 vez')
  expect(valor(/Tela apagou ou o app saiu da frente/)).toBe('Nenhuma vez')
})

test('app fechado no meio: encerrar termina no último ponto', async () => {
  const tela = await gravando()
  await andar(1, 100)
  await salvos(100)
  tela.unmount()
  vi.setSystemTime(INICIO + 3_600_000)
  abrirApp()
  await tocar('Encerrar aqui')
  await screen.findByRole('heading', { level: 1, name: 'Relatório' })
  expect((await teste()).fim).toBe(INICIO + 100_000)
  expect(valor('Tempo total')).toBe('1:39')
})

test('tela acesa negada: avisa antes e durante, e o aviso some quando dá certo na volta', async () => {
  definir('wakeLock', { request: vi.fn().mockRejectedValue(new Error('bateria fraca')) })
  abrirApp('#/ajustes/gps')
  await tocar('Começar')
  await waitFor(() => expect(valor('Tela acesa')).toMatch(/Negada/))
  await andar(0, 0)
  await tocar('Começar a gravar')
  await screen.findByText(/A tela pode apagar/)
  await waitFor(async () => expect((await teste()).eventos.map((e) => e.tipo)).toContain('tela-negada'))
  travar()
  await mostrar('hidden', 5)
  await mostrar('visible', 6)
  await waitFor(() => expect(screen.queryByText(/A tela pode apagar/)).toBeNull())
})

test('modo bolso: tela preta, a gravação segue, e só o arraste destrava', async () => {
  await gravando()
  await tocar('Modo bolso')
  const preta = await screen.findByTestId('modo-bolso')
  expect(screen.queryByRole('button', { name: 'Encerrar teste' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Destravar' })).toBeNull()
  await andar(1, 30)
  await salvos(30)
  fireEvent.click(preta)
  screen.getByTestId('modo-bolso')
  fireEvent.pointerDown(preta)
  await screen.findByRole('button', { name: 'Destravar' })
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Destravar' })).toBeNull(), { timeout: 5000 })
  fireEvent.pointerDown(preta)
  await tocar('Destravar')
  await screen.findByRole('button', { name: 'Encerrar teste' })
})

test('se o banco falhar, avisa, guarda os pontos e salva depois sem repetir', async () => {
  await gravando()
  const falha = vi.spyOn(banco.pontosGps, 'bulkAdd').mockRejectedValue(new Error('cheio'))
  await andar(1, 5)
  await screen.findByText(/não estão sendo salvos/)
  falha.mockRestore()
  await andar(6, 8)
  await salvos(8)
  await waitFor(() => expect(screen.queryByText(/não estão sendo salvos/)).toBeNull())
  expect(new Set((await banco.pontosGps.toArray()).map((p) => p.t)).size).toBe(8)
})

test('permissão retirada no meio: guarda o que tem e oferece continuar ou encerrar', async () => {
  await gravando()
  await andar(1, 30)
  await act(async () => gps.negar())
  await screen.findByText(/localização foi desligada/i)
  await salvos(30)
  await tocar('Pedir de novo')
  await waitFor(() => expect(gps.ouvintes.size).toBe(1))
  expect(screen.queryByText(/localização foi desligada/i)).toBeNull()
  screen.getByRole('button', { name: 'Encerrar teste' })
})

test('precisão ruim: o relatório avisa que a distância é pouco confiável', async () => {
  await gravando()
  await andar(1, 60, 18)
  await salvos(60)
  await tocar('Encerrar teste')
  await screen.findByText(/pouco confiável/i)
})

test('exporta em GPX só no toque, e apaga o teste com os pontos', async () => {
  const share = vi.fn(async (_: { files: File[] }) => {})
  Object.assign(navigator, { share, canShare: () => true })
  await gravando()
  await andar(1, 20)
  await salvos(20)
  await tocar('Encerrar teste')
  await screen.findByRole('heading', { level: 1, name: 'Relatório' })
  screen.getByText(/mostra onde o percurso começou/)
  expect(share).not.toHaveBeenCalled()
  await tocar('Exportar GPX')
  await waitFor(() => expect(share).toHaveBeenCalledTimes(1))
  expect(await share.mock.calls[0]![0].files[0]!.text()).toMatch(/<trkpt lat="-30/)
  await tocar('Apagar teste')
  await screen.findByRole('heading', { level: 1, name: 'Teste de GPS' })
  expect(await banco.testesGps.count()).toBe(0)
  expect(await banco.pontosGps.count()).toBe(0)
})

test('a lista mostra os testes feitos e abre o relatório de cada um', async () => {
  await gravando()
  await andar(1, 100)
  await salvos(100)
  await tocar('Encerrar teste')
  await screen.findByRole('heading', { level: 1, name: 'Relatório' })
  cleanup()
  abrirApp('#/ajustes/gps')
  await userEvent.click(await screen.findByRole('link', { name: /0,30 km/ }))
  await screen.findByRole('heading', { level: 1, name: 'Relatório' })
})

test('se encerrar falhar, os pontos seguintes continuam sendo salvos', async () => {
  await gravando()
  await andar(1, 20)
  await salvos(20)
  const falha = vi.spyOn(banco.testesGps, 'update').mockRejectedValue(new Error('cheio'))
  await tocar('Encerrar teste')
  await screen.findByText(/Não consegui salvar/)
  falha.mockRestore()
  await andar(21, 60)
  await salvos(60)
  await tocar('Encerrar teste')
  await screen.findByRole('heading', { level: 1, name: 'Relatório' })
})

test('se a volta ao app não for gravada na hora, o app avisa, tenta de novo e não perde o resto', async () => {
  await gravando()
  await andar(1, 60)
  await mostrar('hidden', 60)
  await waitFor(async () => expect((await teste()).eventos).toHaveLength(1))
  const falha = vi.spyOn(banco.testesGps, 'where').mockImplementation(() => {
    throw new Error('conexão perdida')
  })
  await mostrar('visible', 90)
  await screen.findByText(/não estão sendo salvos/)
  falha.mockRestore()
  await andar(91, 200)
  await salvos(170)
  await tocar('Encerrar teste')
  await screen.findByRole('heading', { level: 1, name: 'Relatório' })
  expect((await teste()).eventos.map((e) => [e.tipo, (e.em - INICIO) / 1000])).toEqual([['saiu', 60], ['voltou', 90]])
  expect(valor('Distância')).toBe('0,50 km')
})

test('duas saídas rápidas ficam na ordem certa', async () => {
  await gravando()
  await andar(1, 30)
  await mostrar('hidden', 30)
  await mostrar('visible', 31)
  await mostrar('hidden', 32)
  await mostrar('visible', 33)
  await waitFor(async () => expect((await teste()).eventos.map((e) => e.tipo)).toEqual(['saiu', 'voltou', 'saiu', 'voltou']))
})

test('modo bolso: ao tocar, o aviso do que deu errado aparece', async () => {
  await gravando()
  await andar(1, 3)
  await tocar('Modo bolso')
  const preta = await screen.findByTestId('modo-bolso')
  await act(async () => gps.negar())
  fireEvent.pointerDown(preta)
  await screen.findByText(/localização foi desligada/i)
  expect(screen.queryByText('Gravando no modo bolso')).toBeNull()
})

test('com a permissão retirada, voltar ao app não pede de novo sem toque', async () => {
  await gravando()
  await andar(1, 3)
  await act(async () => gps.negar())
  const antes = gps.pedidos
  await mostrar('hidden', 5)
  await mostrar('visible', 60)
  await new Promise((r) => setTimeout(r, 1200))
  expect(gps.pedidos).toBe(antes)
  screen.getByText(/localização foi desligada/i)
})

test('gravação que nunca responde também avisa', async () => {
  await gravando()
  vi.spyOn(banco.pontosGps, 'bulkAdd').mockReturnValue(new Promise(() => {}) as never)
  await andar(1, 15)
  await screen.findByText(/não estão sendo salvos/)
})
