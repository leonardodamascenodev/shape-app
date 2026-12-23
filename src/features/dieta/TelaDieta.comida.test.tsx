import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { banco } from '../../db/banco'
import { criarAlimento } from '../../db/dieta'
import { abrirApp, escrever, tocar } from '../../testes'
import { cartao, comDieta, doDia, HOJE, painel, prepararDieta } from './testeTelas'

prepararDieta()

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

test('rótulo em kJ: o app desconfia, e só aceita se a pessoa confirmar', async () => {
  await comDieta()
  abrirApp('#/dieta')
  await tocar('Acrescentar comida')
  await tocar('Criar pelo rótulo')
  await escrever('Nome', 'Iogurte da feira')
  for (const [c, v] of [['Porção do rótulo', '170'], ['Calorias', '427'], ['Proteína', '6'], ['Carboidrato', '8'], ['Gordura total', '5']] as const) await escrever(new RegExp(`^${c}`), v)
  await tocar('Salvar alimento')
  await screen.findByText(/parece ser o valor em kJ: em kcal, dá 102/)
  expect(await banco.alimentos.count()).toBe(0)
  await tocar(/^Conferi: é kcal mesmo/)
  await tocar('Salvar alimento')
  await waitFor(async () => expect(await banco.alimentos.count()).toBe(1))
})

test('corrigir e apagar um alimento criado', async () => {
  await comDieta({ restricoes: ['amendoim'] })
  await criarAlimento({ nome: 'Barra', por100: { kcal: 400, prot: 20, gord: 10, carbo: 50 }, marcas: [] })
  abrirApp('#/dieta/respostas')
  await tocar('Corrigir Barra')
  await tocar('Amendoim')
  await tocar('Salvar alimento')
  await screen.findByText('Contém algo das suas restrições')
  expect((await banco.alimentos.toArray())[0]).toMatchObject({ marcas: ['amendoim'], por100: { kcal: 400 } })
  await tocar('Corrigir Barra')
  await tocar('Apagar alimento')
  await waitFor(async () => expect(await banco.alimentos.count()).toBe(0))
})

test('toque duplo em "Comi" na tela da refeição não desfaz', async () => {
  await comDieta()
  abrirApp(`#/dieta/refeicao/${HOJE}/jantar`)
  await tocar('Comi')
  fireEvent.click(await screen.findByRole('button', { name: 'Desfazer' }))
  expect(await banco.refeicoes.count()).toBe(1)
})
