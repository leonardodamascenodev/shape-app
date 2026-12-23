import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { banco } from '../../db/banco'
import { abrirApp, tocar } from '../../testes'
import { cartao, comDieta, HOJE, prepararDieta, texto } from './testeTelas'

prepararDieta()

test('alergia marcada nas respostas: a semana inteira já aparece sem o alimento', async () => {
  await comDieta()
  abrirApp('#/dieta/respostas/restricoes')
  await tocar('Ovo')
  await tocar('Leite ou lactose')
  await tocar('Glúten')
  await tocar('Salvar')
  await screen.findByRole('heading', { level: 1, name: 'Respostas' })
  for (const hash of ['#/dieta', '#/dieta/semana', '#/dieta/cozinhar']) {
    window.location.hash = hash
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    await screen.findByText(hash === '#/dieta' ? 'O dia todo' : hash === '#/dieta/semana' ? 'Montar outra semana' : /Peso já pronto/)
    expect(texto().match(/.{0,80}(\bovos?\b|leite de|queijo|iogurte|pão|macarrão|aveia|omelete).{0,40}/gi), hash).toBeNull()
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
