import { fireEvent, screen, waitFor, within, render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { concluirOnboarding, escolherPreferencia, marcarVisto, salvarRegulagem } from '../../../db/acoes'
import { banco } from '../../../db/banco'
import { iniciarTreino, mudarSessao, salvarSessao } from '../../../db/sessao'
import { pessoa } from '../../../db/teste'
import { abrirApp, escrever, prepararApp, tocar } from '../../../testes'
import { GUIA } from '../guia'
import { Boneco } from './Boneco'
import { Demonstracao } from './Demonstracao'
import { concluir, encerrar, fazerAgora, registrar } from '../sessao'

prepararApp()
beforeEach(async () => {
  await concluirOnboarding(pessoa)
})

const passar = (segundos: number) => vi.setSystemTime(Date.now() + segundos * 1000)
const serie = () => mudarSessao((s) => registrar(concluir(s, new Date()), { kg: 40, n: 8 }))
const painel = async (nome: string) => within(await screen.findByRole('dialog', { name: nome }))
const fechado = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))
const maquinas = async (treino: 'upper' | 'legs' = 'upper') => {
  await escolherPreferencia('maquinas')
  await iniciarTreino(treino)
}
const ativo = (p: ReturnType<typeof within>, nome: string) => p.getByRole('button', { name: nome }).getAttribute('aria-pressed')

test('na primeira vez, abre sozinho e guia pelos 4 passos', async () => {
  await maquinas()
  abrirApp()
  const p = await painel('Supino máquina')
  const avancar = () => userEvent.click(p.getByRole('button', { name: 'Próximo' }))
  expect(ativo(p, 'Ajuste')).toBe('true')
  p.getByText('Banco: pegadores no meio do peito')
  p.getByText('Confira o pino antes de começar')
  await avancar()
  p.getByText(/Pronada: palmas para a frente/)
  p.getByText('Um pouco mais aberta que os ombros')
  await avancar()
  expect(ativo(p, 'Movimento')).toBe('true')
  p.getByText('Pegadores no meio do peito')
  await avancar()
  p.getByText('Movimento completo, sem tranco.')
  await avancar()
  p.getByText('Devagar, sem bater o peso.')
  await avancar()
  p.getByRole('img', { name: /Principal: Peito/ })
  p.getByText('Queimação no músculo é normal')
  p.getByText('Dor aguda na articulação: pare')
  await userEvent.click(p.getByRole('button', { name: 'Entendi' }))
  await fechado()
  expect((await banco.guias.get('supino-maquina'))!.visto).toBe(true)
})

test('fechar logo no começo conta como visto; depois a foto abre no Movimento', async () => {
  await maquinas()
  const { unmount } = abrirApp()
  await painel('Supino máquina')
  await tocar('Fechar')
  await fechado()
  await waitFor(async () => expect((await banco.guias.get('supino-maquina'))?.visto).toBe(true))
  unmount()
  abrirApp()
  await screen.findByRole('heading', { name: 'Supino máquina' })
  await esperar(150)
  expect(screen.queryByRole('dialog')).toBeNull()
  await tocar('Como fazer: Supino máquina')
  expect(ativo(await painel('Supino máquina'), 'Movimento')).toBe('true')
})

test('se não conseguir gravar o "visto", não reabre em cima da pessoa', async () => {
  await maquinas()
  vi.spyOn(banco.guias, 'put').mockRejectedValue(new Error('cheio'))
  abrirApp()
  await painel('Supino máquina')
  await tocar('Fechar')
  await esperar(150)
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('com série registrada, hoje ou antes, não abre sozinho: o botão fica em destaque e abre no Ajuste', async () => {
  await maquinas()
  await serie()
  await mudarSessao(encerrar)
  await salvarSessao({ esforco: null, nota: '' })
  passar(2 * 86400)
  await iniciarTreino('upper')
  abrirApp()
  const botao = await screen.findByRole('button', { name: 'Como fazer: Supino máquina' })
  await esperar(150)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(within(botao).getByText('Como fazer').className).toMatch(/ring-white/)
  await userEvent.click(botao)
  expect(ativo(await painel('Supino máquina'), 'Ajuste')).toBe('true')
  await tocar('Fechar')
  await waitFor(() => expect(within(botao).getByText('Como fazer').className).not.toMatch(/ring-white/))
})

test('no descanso não abre; depois dele, espera o "Bora!" sair e abre o do próximo exercício', async () => {
  await maquinas()
  await marcarVisto('supino-maquina')
  for (let i = 0; i < 4; i++) {
    passar(200)
    await serie()
  }
  abrirApp()
  await screen.findByRole('timer')
  await esperar(150)
  expect(screen.queryByRole('dialog')).toBeNull()
  passar(150.2)
  await screen.findByText('Bora!', {}, { timeout: 2000 })
  await esperar(150)
  expect(screen.queryByRole('dialog')).toBeNull()
  await userEvent.click(document.body)
  await painel('Remada máquina')
})

test('começar a registrar logo depois do descanso não é interrompido pelo guia', async () => {
  await maquinas()
  await marcarVisto('supino-maquina')
  for (let i = 0; i < 4; i++) {
    passar(200)
    await serie()
  }
  passar(151)
  abrirApp()
  await tocar('Concluí a série')
  await screen.findByRole('dialog', { name: /Série 1 de/ })
  await esperar(150)
  expect(screen.getAllByRole('dialog')).toHaveLength(1)
})

test('a prancha tem só duas partes no movimento', async () => {
  await maquinas('legs')
  await mudarSessao((s) => fazerAgora(s, s.itens.findIndex((i) => i.exercicio === 'prancha')))
  abrirApp()
  const p = await painel('Prancha')
  await userEvent.click(p.getByRole('button', { name: 'Movimento' }))
  const partes = within(p.getByRole('group', { name: 'Partes do movimento' })).getAllByRole('button')
  expect(partes.map((b) => b.textContent)).toEqual(['1. Início', '2. Segure'])
})

test('erros comuns e vídeo ficam só no Movimento', async () => {
  await maquinas()
  abrirApp()
  const p = await painel('Supino máquina')
  expect(p.queryByText('Erros comuns')).toBeNull()
  await userEvent.click(p.getByRole('button', { name: 'Movimento' }))
  p.getByText('Erros comuns')
  p.getByRole('link', { name: /Ver vídeo/ })
})

test('com limitação no ombro, a elevação lateral diz quando parar e quem procurar', async () => {
  await concluirOnboarding({ ...pessoa, minutos: 75, limitacoes: ['ombro'] })
  await iniciarTreino('push')
  await mudarSessao((s) => fazerAgora(s, s.itens.findIndex((i) => i.exercicio === 'elevacao-lateral-polia')))
  abrirApp()
  const p = await painel('Elevação lateral na polia')
  await userEvent.click(p.getByRole('button', { name: 'Posição' }))
  p.getByText('Braço um pouco à frente do corpo')
  await userEvent.click(p.getByRole('button', { name: 'Movimento' }))
  await userEvent.click(p.getByRole('button', { name: '2. Suba' }))
  p.getByText('Pare na altura do ombro, sem tranco.')
  await userEvent.click(p.getByRole('button', { name: 'Sentir' }))
  p.getByText('Doeu o ombro? Pare, nem com menos carga')
  p.getByText('Se a dor continuar, procure um profissional')
})

// ---- Minha regulagem ----

test('a regulagem é oferecida só depois da 1ª série, e aparece sozinha na próxima vez', async () => {
  await maquinas()
  await marcarVisto('supino-maquina')
  abrirApp()
  await screen.findByText('Série 1 de 4')
  expect(screen.queryByRole('button', { name: 'Anotar regulagem' })).toBeNull()
  await serie()
  await screen.findByRole('timer')
  await tocar('Anotar regulagem')
  await escrever(/Como você deixa o aparelho/, 'banco no 4, encosto no 2')
  await tocar('Salvar regulagem')
  await fechado()
  screen.getByRole('timer') // o descanso seguiu
  expect(screen.queryByRole('button', { name: 'Anotar regulagem' })).toBeNull()
  passar(200)
  await screen.findByRole('button', { name: /banco no 4, encosto no 2/ }, { timeout: 2000 })
})

test('sem anotar, o convite continua na série seguinte e não impede de concluir', async () => {
  await maquinas()
  await marcarVisto('supino-maquina')
  await serie()
  passar(200)
  abrirApp()
  await screen.findByRole('button', { name: 'Anotar regulagem' })
  await tocar('Concluí a série')
  await screen.findByRole('dialog', { name: 'Série 2 de 4' })
})

test('dá para ver e mudar a regulagem no Ajuste; o que não se regula não pergunta', async () => {
  await maquinas()
  await salvarRegulagem('supino-maquina', 'banco no 4')
  abrirApp()
  const p = await painel('Supino máquina')
  await userEvent.click(p.getByRole('button', { name: /banco no 4/ }))
  await escrever(/Como você deixa o aparelho/, 'banco no 5')
  await tocar('Salvar regulagem')
  await p.findByRole('button', { name: /banco no 5/ })
  expect(await banco.guias.get('supino-maquina')).toMatchObject({ regulagem: 'banco no 5' })
})

test('peso livre sem ajuste não oferece regulagem', async () => {
  await iniciarTreino('upper')
  await marcarVisto('remada-curvada')
  await mudarSessao((s) => fazerAgora(s, 1))
  await serie()
  abrirApp()
  await screen.findByRole('timer')
  expect(screen.queryByRole('button', { name: 'Anotar regulagem' })).toBeNull()
})

// ---- Achados da revisão ----

test('com o dedo na tela, o guia espera: não abre no meio do arraste', async () => {
  await maquinas()
  await marcarVisto('supino-maquina')
  for (let i = 0; i < 4; i++) {
    passar(200)
    await serie()
  }
  passar(150 + 5.7)
  abrirApp()
  await screen.findByRole('heading', { name: 'Remada máquina' })
  fireEvent.pointerDown(document.body)
  await esperar(700)
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.pointerUp(document.body)
  await painel('Remada máquina')
})

test('o toque que dispensa o "Bora!" não acerta o guia aberto por baixo', async () => {
  await maquinas()
  await marcarVisto('supino-maquina')
  await serie()
  abrirApp()
  await screen.findByRole('timer')
  await tocar('Opções')
  await tocar('Como fazer')
  await painel('Supino máquina')
  passar(150.2)
  const alerta = (await screen.findByText('Bora!', {}, { timeout: 2000 })).closest('[role=alert]')!
  expect(alerta.className).not.toMatch(/pointer-events-none/)
  await userEvent.click(alerta)
  await waitFor(() => expect(screen.queryByText('Bora!')).toBeNull())
  expect(ativo(await painel('Supino máquina'), 'Movimento')).toBe('true')
})

test('a elevação lateral não mostra a foto em que a mão passa do ombro', async () => {
  for (const id of ['elevacao-lateral-polia', 'elevacao-lateral-halteres']) {
    for (const passo of [1, 2] as const) {
      const { container, unmount } = render(<Demonstracao exercicio={id} passo={passo} marcas={[]} />)
      const fotos = [...container.querySelectorAll('image')].map((i) => i.getAttribute('href'))
      expect(fotos).toEqual([expect.stringContaining(`${id}-${GUIA[id]!.comeca ?? 0}.webp`)])
      unmount()
    }
    const { container, unmount } = render(<Boneco exercicio={id} />)
    expect(container.querySelectorAll('img')).toHaveLength(1)
    unmount()
  }
})
