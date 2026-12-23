import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { concluirOnboarding } from '../../db/acoes'
import { banco } from '../../db/banco'
import { criarAlimento, salvarRespostas } from '../../db/dieta'
import { pessoa } from '../../db/teste'
import type { RespostasDieta } from '../../db/tipos'
import { abrirApp, escrever, prepararApp, tocar } from '../../testes'
import { TOQUE_DUPLO } from '../../components/Painel'
import { macrosDaRefeicao } from './semana'

prepararApp()
TOQUE_DUPLO.ms = 0
const respostas: RespostasDieta = { quantas: 5, horarios: {}, restricoes: [], naoComo: [], saude: [], orcamento: 'normal', cozinha: 'eu', tempo: 60, modo: 'equilibrado' }
const HOJE = '2026-01-08'
beforeEach(() => concluirOnboarding(pessoa))

const comDieta = (r: Partial<RespostasDieta> = {}) => salvarRespostas({ ...respostas, ...r })
const doDia = async (slot: string) => (await banco.cardapio.get(HOJE))!.refeicoes.find((r) => r.slot === slot)!
const cartao = async () => within(await screen.findByRole('region', { name: 'Próxima refeição' }))
const painel = async () => within(await screen.findByRole('dialog'))
const texto = () => document.querySelector('main')!.textContent!

test('as perguntas, uma vez: com remédio, pede a confirmação antes de seguir', async () => {
  abrirApp('#/dieta')
  await tocar('Começar')
  await screen.findByRole('heading', { level: 1, name: 'Quantas refeições por dia?' })
  await tocar('4 refeições')
  await tocar(/^Continuar/)
  await tocar('Leite ou lactose')
  await tocar(/^Continuar/)
  await tocar('Beterraba')
  await tocar(/^Continuar/)
  await tocar('Remédio de uso contínuo')
  await screen.findByText(/falar com nutricionista/)
  await tocar(/^Continuar/)
  expect((await screen.findByRole('alert')).textContent).toMatch(/Confirme/)
  await tocar(/^Entendi/)
  await tocar(/^Continuar/)
  await tocar(/^Outra pessoa cozinha/)
  await tocar(/^Continuar/)
  await tocar(/^Continuar/)
  await tocar('Montar meu cardápio')
  await screen.findByRole('heading', { level: 1, name: 'Dieta' })
  await cartao()
  expect(await banco.dieta.get('eu')).toMatchObject({ quantas: 4, restricoes: ['leite'], naoComo: ['beterraba'], saude: ['remedio'], cozinha: 'outra' })
  expect(texto()).toMatch(/não sabe de traços/)
  expect(texto()).toMatch(/Não substitui nutricionista/)
})

test('"Comi" soma só o que foi marcado, e desfazer volta', async () => {
  await comDieta()
  abrirApp('#/dieta')
  // 18h42: a vez é do jantar. O que passou fica na lista, sem cobrança.
  ;(await cartao()).getByText(/Jantar, às 19h30/)
  screen.getByText('Sem registro ainda.')
  const jantar = macrosDaRefeicao(await doDia('jantar'))
  await tocar('Comi')
  await screen.findByText('Soma só o que você marcou.')
  const total = screen.getByRole('region', { name: 'Total de hoje' })
  await waitFor(() => expect(total.textContent).toContain(`${Math.round(jantar.kcal).toLocaleString('pt-BR')} de`))
  expect(await banco.refeicoes.count()).toBe(1)
  // Passa a pausa contra toque duplo.
  vi.setSystemTime(Date.now() + 1000)
  await userEvent.click(screen.getByRole('link', { name: /^Jantar/ }))
  await tocar('Desfazer')
  await screen.findByRole('button', { name: 'Comi' })
  expect(await banco.refeicoes.count()).toBe(0)
})

test('toque duplo em "Comi" não registra a refeição seguinte', async () => {
  await comDieta()
  abrirApp('#/dieta')
  await cartao()
  const botao = screen.getByRole('button', { name: 'Comi' })
  fireEvent.click(botao)
  fireEvent.click(botao)
  await waitFor(async () => expect(await banco.refeicoes.count()).toBe(1))
  // A ceia já está sob o dedo.
  ;(await cartao()).getByText(/Ceia/)
  fireEvent.click(screen.getByRole('button', { name: 'Comi' }))
  await new Promise((r) => setTimeout(r, 50))
  expect(await banco.refeicoes.count()).toBe(1)
})

test('trocar a refeição só desta vez', async () => {
  await comDieta()
  abrirApp('#/dieta')
  await cartao()
  const antes = await doDia('jantar')
  await tocar('Trocar')
  const p = await painel()
  const opcoes = p.getAllByRole('button').filter((b) => /kcal|Mesma energia/.test(b.textContent!))
  expect(opcoes.length).toBeGreaterThan(3)
  await userEvent.click(opcoes[0]!)
  await tocar('Só desta vez')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect((await doDia('jantar')).prato).not.toBe(antes.prato)
  expect((await banco.dieta.get('eu'))!.trocasDeRefeicao).toEqual({})
})

test('comi diferente: muda gramas, tira, acha na busca e marca a estimativa', async () => {
  await comDieta()
  abrirApp('#/dieta')
  await cartao()
  await tocar('Comi diferente')
  const [primeiro, segundo] = (await doDia('jantar')).itens
  const p = await painel()
  const gramas = p.getAllByLabelText(/^Gramas de/)
  await userEvent.clear(gramas[0]!)
  await userEvent.type(gramas[0]!, '55')
  await userEvent.click(p.getAllByRole('button', { name: /^Tirar/ })[1]!)
  await escrever('Buscar alimento', 'pizza')
  p.getByText(/Nada com esse nome/)
  await escrever('Buscar alimento', 'chocolate ao leite')
  await userEvent.click(p.getAllByRole('button', { name: /TACO, 4ª edição/ })[0]!)
  await tocar('Salvar o que comi')
  expect((await screen.findByRole('alert')).textContent).toMatch(/gramas de todos/)
  await escrever(/^Gramas de .*[Cc]hocolate/, '40')
  await userEvent.click(p.getAllByRole('button', { name: /estimativa/ }).at(-1)!)
  await tocar('Salvar o que comi')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  const feita = (await banco.refeicoes.get(`${HOJE}:jantar`))!
  expect(feita.itens[0]).toMatchObject({ g: 55 })
  expect(feita.itens[0]!.kcal).toBeCloseTo((primeiro!.kcal / primeiro!.g) * 55)
  expect(feita.itens.some((i) => i.g === segundo!.g && i.kcal === segundo!.kcal)).toBe(false)
  expect(feita.itens.at(-1)).toMatchObject({ g: 40, estimado: true })
})

test('alimento pelo rótulo: valores por porção viram 100 g; sem conferir, some para quem tem alergia', async () => {
  await comDieta({ restricoes: ['leite'] })
  await criarAlimento({ nome: 'Barra velha', por100: { kcal: 400, prot: 20, gord: 10, carbo: 50 } })
  abrirApp('#/dieta')
  await tocar('Acrescentar comida')
  await escrever('Buscar alimento', 'barra velha')
  await screen.findByText(/Nada com esse nome que combine/)
  await tocar('Criar pelo rótulo')
  await escrever('Nome', 'Barra nova')
  for (const [c, v] of [['Porção do rótulo', '25'], ['Calorias', '100'], ['Proteína', '5'], ['Carboidrato', '12,5'], ['Gordura total', '2,5']] as const) await escrever(new RegExp(`^${c}`), v)
  await tocar('Amendoim')
  await tocar('Salvar alimento')
  expect((await screen.findByRole('alert')).textContent).toMatch(/lista de ingredientes/)
  await tocar(/^Li a lista/)
  await tocar('Salvar alimento')
  await escrever(/^Gramas de Barra nova/, '25')
  await tocar('Salvar o que comi')
  await waitFor(async () => expect(await banco.refeicoes.count()).toBe(1))
  const criado = (await banco.alimentos.toArray()).find((a) => a.nome === 'Barra nova')!
  expect(criado).toMatchObject({ por100: { kcal: 400, prot: 20, carbo: 50, gord: 10 }, marcas: ['amendoim'] })
  expect((await banco.refeicoes.toArray())[0]!.itens[0]!.kcal).toBe(100)
})

test('comer o que tem em casa: diz quanto pôr e sugere o complemento', async () => {
  await comDieta({ cozinha: 'outra' })
  abrirApp('#/dieta')
  await cartao()
  await tocar('Comer o que tem em casa')
  await tocar('Arroz')
  await tocar('Feijão')
  const prato = within(await screen.findByRole('region', { name: 'Quanto pôr no prato' }))
  prato.getByText(/Faltam \d+ g de proteína/)
  await userEvent.click(prato.getByRole('button', { name: /^Juntar/ }))
  await tocar('Comi isso')
  await waitFor(async () => expect((await banco.refeicoes.toArray())[0]).toMatchObject({ slot: 'jantar', origem: 'casa' }))
  expect((await banco.refeicoes.toArray())[0]!.itens).toHaveLength(3)
})

test('alergia marcada nas respostas: a semana inteira já aparece sem o alimento', async () => {
  await comDieta()
  abrirApp('#/dieta/respostas/restricoes')
  await tocar('Ovo')
  await tocar('Leite ou lactose')
  await tocar('Glúten')
  await tocar('Salvar')
  await userEvent.click(await screen.findByRole('link', { name: 'Dieta' }).catch(() => screen.getAllByRole('link', { name: 'Dieta' })[0]!))
  for (const hash of ['#/dieta', '#/dieta/semana', '#/dieta/cozinhar']) {
    window.location.hash = hash
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    await screen.findByText(hash === '#/dieta' ? 'O dia todo' : hash === '#/dieta/semana' ? 'Montar outra semana' : /Peso já pronto/)
    expect(texto()).not.toMatch(/\bovos?\b|leite de|queijo|iogurte|pão|macarrão|aveia|omelete/i)
  }
})

test('cardápio guardado com algo proibido nunca chega à tela', async () => {
  await comDieta()
  await banco.dieta.update('eu', { restricoes: ['vegana'] })
  const vistos: string[] = []
  const olho = new MutationObserver(() => vistos.push(document.querySelector('main')?.textContent ?? ''))
  olho.observe(document.body, { childList: true, subtree: true, characterData: true })
  abrirApp('#/dieta')
  await cartao()
  await screen.findByText('O dia todo')
  await waitFor(async () => expect((await banco.cardapio.get(HOJE))!.refeicoes).toHaveLength(5))
  olho.disconnect()
  for (const v of vistos) expect(v).not.toMatch(/frango|bife|lombo|sobrecoxa|carne moída|sardinha|peixe|queijo|iogurte|\bovos?\b/i)
  expect(texto()).toMatch(/vitamina B12/)
})

test('3 refeições com muitas calorias: explica e sugere 4 ou 5', async () => {
  await banco.perfil.toCollection().modify((p) => {
    p.metas = { ...p.metas, kcal: 3400, proteina: 180, pesoBase: 90 }
  })
  await comDieta({ quantas: 3 })
  abrirApp('#/dieta')
  await screen.findByText(/Com 4 ou 5, fica mais fácil fechar/)
  await userEvent.click(screen.getByRole('link', { name: 'Mudar o número de refeições' }))
  await screen.findByRole('button', { name: '5 refeições' })
})

test('Hoje: próxima refeição com "Comi", e "Estou sem treinar" muda metas e porções', async () => {
  await comDieta()
  abrirApp()
  ;(await cartao()).getByText(/Jantar/)
  const antes = (await banco.cardapio.get(HOJE))!.alvo.kcal
  await tocar('Estou sem treinar')
  await tocar(/^Quase todo sentado/)
  await tocar('Ajustar as metas')
  await screen.findByText(/Sem treinar desde 08\/01/)
  await waitFor(async () => expect((await banco.cardapio.get(HOJE))!.alvo.kcal).toBeLessThan(antes))
  await tocar('Voltei a treinar')
  await screen.findByRole('button', { name: 'Estou sem treinar' })
  await waitFor(async () => expect((await banco.cardapio.get(HOJE))!.alvo.kcal).toBe(antes))
})

test('na data de volta, o app pergunta; "Ainda não" adia', async () => {
  await comDieta()
  await banco.perfil.update('eu', { pausa: { desde: '2026-01-01', volta: '2026-01-08', movimento: 'anda' } })
  abrirApp()
  await screen.findByText(/Voltou a treinar\?/)
  await tocar('Ainda não')
  await screen.findByText(/Pergunto de novo em 15\/01/)
})

test('dia que passou: sem registro não vira zero', async () => {
  await comDieta()
  abrirApp('#/dieta/semana')
  const ontem = await screen.findByRole('link', { name: /quarta, 7 de janeiro/ })
  expect(ontem.textContent).toMatch(/Sem registro/)
  expect(ontem.textContent).not.toMatch(/kcal/)
  await userEvent.click(ontem)
  await screen.findByText('Sem registro neste dia.')
})

test('macarrão pesado já cozido', async () => {
  await comDieta()
  vi.setSystemTime(new Date(2026, 0, 8, 9))
  const dia = (await banco.cardapio.get(HOJE))!
  const { montarRefeicao } = await import('./semana')
  const { prepararPrato, PRATO } = await import('./pratos')
  const pronto = prepararPrato(PRATO.get('bolonhesa')!, { restricoes: [], naoComo: [] })!
  const nova = montarRefeicao('almoco', pronto, pronto.itens.map((i) => (i.id === 'macarrao' ? 80 : i.g)))
  await banco.cardapio.put({ ...dia, refeicoes: dia.refeicoes.map((r) => (r.slot === 'almoco' ? nova : r)) })
  abrirApp(`#/dieta/refeicao/${HOJE}/almoco`)
  await tocar('Pesar macarrão já cozido')
  await escrever(/^Peso cru/, '500')
  await escrever(/^Peso de tudo/, '1200')
  await tocar('Usar o peso cozido')
  const lista = await screen.findByRole('list', { name: 'Alimentos' })
  await waitFor(() => expect(lista.textContent).toMatch(/190g.*macarrão já cozido/))
  await tocar('Comi')
  await waitFor(async () => expect((await banco.refeicoes.toArray())[0]!.itens[0]).toMatchObject({ g: 80 }))
})

test('o que foi cozinhado ontem aparece como pronto, e não como panela de hoje', async () => {
  await comDieta()
  const { cozinhar } = await import('./cozinhar')
  const panela = cozinhar(await banco.cardapio.orderBy('data').toArray()).find((p) => p.tipo === 'preparo' && p.dia === HOJE && p.usos.some((u) => u.data > '2026-01-08'))!
  vi.setSystemTime(new Date(2026, 0, 9, 9))
  abrirApp('#/dieta/cozinhar')
  const prontas = within(await screen.findByRole('region', { name: 'Já cozinhado' }))
  prontas.getByText(panela.nome)
  expect(texto().split(panela.nome)).toHaveLength(2)
})
