import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { banco } from '../../db/banco'
import { guardarMarmitas } from '../../db/dieta'
import { abrirApp, tocar } from '../../testes'
import { MARMITA_PADRAO } from './marmita'
import { cartao, comDieta, doDia, HOJE, painel, prepararDieta, texto } from './testeTelas'

prepararDieta()

// 08/01/2026 é quinta, 18h42. O preparo de hoje serve até sábado.
const comMarmita = () => comDieta({ modo: 'marmita', marmita: MARMITA_PADRAO })
const dieta = async () => (await banco.dieta.get('eu'))!
const regiao = async (name: string | RegExp) => within(await screen.findByRole('region', { name }))

test('primeira vez: marmita já vem marcada, e a escolha sai em um toque', async () => {
  abrirApp('#/dieta')
  await screen.findByText(/Responda 8 perguntas/)
  await tocar('Começar')
  for (let i = 0; i < 6; i++) await tocar(/^Continuar/)
  await screen.findByRole('heading', { level: 1, name: 'Como você quer a semana?' })
  expect(screen.getByRole('button', { name: /^Marmita/ }).getAttribute('aria-pressed')).toBe('true')
  await tocar(/^Mais simples/)
  screen.getByRole('button', { name: 'Montar meu cardápio' })
  await tocar(/^Marmita/)
  await tocar(/^Continuar/)
  await screen.findByRole('heading', { level: 1, name: 'Como serão as marmitas?' })
  await tocar('Carne de panela')
  await tocar('Abóbora')
  await tocar('10')
  await tocar('Quarta')
  await tocar('Montar meu cardápio')
  await cartao()
  // A terceira proteína entra no lugar da mais antiga.
  expect((await dieta()).marmita).toEqual({ carbo: 'arroz', proteinas: ['moida', 'panela'], legumes: ['cenoura', 'abobora'], quantas: 10, dias: [0] })
  expect((await doDia('jantar')).marmita).toEqual({ cozinhar: HOJE })
})

test('quem já usa outro modo vê a oferta; só muda se tocar', async () => {
  await comDieta()
  const antes = await banco.cardapio.toArray()
  abrirApp('#/dieta')
  await userEvent.click(await screen.findByRole('link', { name: 'Mudar para Marmita' }))
  await screen.findByRole('heading', { level: 1, name: 'Marmitas' })
  expect(await banco.cardapio.toArray()).toEqual(antes)
  await tocar('Montar minha semana')
  await screen.findByRole('heading', { level: 1, name: 'Dieta' })
  await waitFor(async () => expect((await dieta()).modo).toBe('marmita'))
  expect(screen.queryByRole('link', { name: 'Mudar para Marmita' })).toBeNull()
})

test('a oferta pode ser dispensada, e o modo continua em Respostas', async () => {
  await comDieta()
  abrirApp('#/dieta')
  await tocar('Agora não')
  await waitFor(() => expect(screen.queryByRole('link', { name: 'Mudar para Marmita' })).toBeNull())
  window.location.hash = '#/dieta/respostas/modo'
  await tocar(/^Marmita/)
  await tocar('Escolher as marmitas')
  await screen.findByRole('heading', { level: 1, name: 'Marmitas' })
  expect((await dieta()).modo).toBe('equilibrado')
})

test('a escolha respeita a alergia, e avisa sobre carne vermelha', async () => {
  await comDieta({ modo: 'marmita', marmita: { ...MARMITA_PADRAO, proteinas: ['moida'] }, restricoes: ['ovo'] })
  abrirApp('#/dieta/respostas/marmita')
  await screen.findByText(/carne vermelha em todas/i)
  expect(screen.queryByRole('button', { name: /Ovo/ })).toBeNull()
  // Sempre fica pelo menos uma.
  await tocar('Carne moída')
  expect(screen.getByRole('button', { name: 'Carne moída' }).getAttribute('aria-pressed')).toBe('true')
})

test('dia de cozinhar: total, cru aproximado, ordem, cada pote e onde guardar', async () => {
  await comMarmita()
  abrirApp('#/dieta')
  await userEvent.click(await screen.findByRole('link', { name: /^Dia de cozinhar/ }))
  await screen.findByRole('heading', { level: 1, name: 'Dia de cozinhar' })
  const jantar = await doDia('jantar')
  const arroz = jantar.itens[0]!.g
  // Só o jantar de hoje, e as duas de sexta e de sábado.
  const total = await regiao('Total pronto')
  expect(total.getByText('Arroz').closest('li')!.textContent).toMatch(new RegExp(`${(5 * arroz).toLocaleString('pt-BR')} g.*cerca de [\\d.]+ g cru`))
  expect(total.getByText('Cenoura').closest('li')!.textContent).not.toMatch(/cru/)
  total.getByText(/TACO/)
  expect((await regiao('Coloque em cada pote')).getByText('arroz').closest('li')!.textContent).toContain(`${arroz}g`)
  expect((await regiao('Onde guardar')).getByText(/Geladeira: 5/)).toBeTruthy()
  await regiao('Ordem do preparo')
  await tocar('Guardei as 5 marmitas')
  ;(await regiao('Marmitas guardadas')).getByText('5')
  await tocar('Tirar uma da geladeira')
  await waitFor(async () => expect((await regiao('Marmitas guardadas')).getByText('4')).toBeTruthy())
})

test('o contador aparece na Dieta e diminui com "Comi"', async () => {
  await comMarmita()
  await guardarMarmitas(HOJE)
  abrirApp('#/dieta')
  ;(await regiao('Marmitas')).getByText(/5 marmitas/)
  await tocar('Comi')
  await waitFor(async () => expect((await regiao('Marmitas')).getByText(/4 marmitas/)).toBeTruthy())
})

test('alergia nova com marmita pronta: aviso para não comer', async () => {
  await comMarmita()
  await guardarMarmitas(HOJE)
  await banco.dieta.update('eu', { restricoes: ['vegetariana'] })
  abrirApp('#/dieta')
  await screen.findByText(/5 marmitas guardadas têm algo que você marcou/)
  await tocar('Entendi')
  await waitFor(() => expect(texto()).not.toMatch(/marmitas guardadas têm/))
})

test('trocar: marmita por prato comum é só desta vez; por outra marmita, pode ser sempre', async () => {
  await comMarmita()
  abrirApp('#/dieta')
  await cartao()
  await tocar('Trocar')
  const p = await painel()
  const opcoes = p.getAllByRole('button').filter((b) => /kcal|Mesma energia/.test(b.textContent!))
  await userEvent.click(opcoes.find((b) => !/^Marmita/.test(b.textContent!))!)
  await screen.findByRole('button', { name: 'Só desta vez' })
  expect(screen.queryByRole('button', { name: 'Trocar sempre' })).toBeNull()
  await tocar('Ver outras opções')
  await tocar(/^Marmita de carne de panela/)
  await screen.findByText(/todas as marmitas que ainda não foram cozinhadas/)
  await tocar('Trocar sempre')
  await waitFor(async () => expect((await dieta()).marmita!.proteinas).toContain('panela'))
})

test('semana: diz os gramas de todas as marmitas uma vez, e mostra 7 dias', async () => {
  await comMarmita()
  abrirApp('#/dieta/semana')
  const g = (await doDia('jantar')).itens.map((i) => i.g)
  expect((await screen.findByRole('region', { name: 'Todas as marmitas' })).textContent).toContain(`${g[0]} g de arroz`)
  expect(screen.getAllByRole('link', { name: /^Almoço/ })).toHaveLength(7)
  await tocar('Trocar café, lanche e ceia')
  await waitFor(async () => expect((await dieta()).semente).toBe(1))
  expect((await doDia('jantar')).itens.map((i) => i.g)).toEqual(g)
})

test('com 7 marmitas, o jantar fora do pote aparece no dia de cozinhar', async () => {
  vi.setSystemTime(new Date(2026, 0, 4, 9))
  await comDieta({ modo: 'marmita', marmita: { ...MARMITA_PADRAO, quantas: 7 } })
  abrirApp('#/dieta/cozinhar')
  await regiao('Fora das marmitas')
  await tocar('Guardei as 3 marmitas')
})

test('em outro modo, os potes prontos continuam à vista', async () => {
  await comMarmita()
  await guardarMarmitas(HOJE)
  await comDieta({ modo: 'equilibrado' })
  abrirApp('#/dieta')
  ;(await regiao('Marmitas')).getByText(/5 marmitas/)
  window.location.hash = '#/dieta/cozinhar'
  await regiao('Marmitas guardadas')
  await tocar('Tirar uma da geladeira')
  await waitFor(async () => (await regiao('Marmitas guardadas')).getByText('4'))
})

test('prato comum no lugar da marmita: a volta está na lista', async () => {
  await comMarmita()
  abrirApp('#/dieta')
  await cartao()
  const antes = await doDia('jantar')
  const escolher = async (marmita: boolean) => {
    await tocar('Trocar')
    const p = await painel()
    const opcoes = p.getAllByRole('button').filter((b) => /kcal|Mesma energia/.test(b.textContent!))
    await userEvent.click(opcoes.find((b) => /^Marmita/.test(b.textContent!) === marmita)!)
    await tocar('Só desta vez')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  }
  await escolher(false)
  expect((await doDia('jantar')).marmita).toBeUndefined()
  await escolher(true)
  expect((await doDia('jantar')).marmita).toEqual({ cozinhar: HOJE })
  expect((await doDia('jantar')).itens.map((i) => i.g)).toEqual(antes.itens.map((i) => i.g))
})

test('comeu antes de guardar: o botão conta só o que vai para a geladeira', async () => {
  await comMarmita()
  abrirApp('#/dieta')
  await cartao()
  await tocar('Comi')
  await waitFor(async () => expect(await banco.refeicoes.count()).toBe(1))
  window.location.hash = '#/dieta/cozinhar'
  await tocar('Guardei as 4 marmitas')
  ;(await regiao('Marmitas guardadas')).getByText('4')
})
