import { act, screen, waitFor, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { concluirOnboarding, verGuiaIniciante } from '../../db/acoes'
import { banco } from '../../db/banco'
import { pessoa } from '../../db/teste'
import { abrirApp, escrever, prepararApp, tocar } from '../../testes'

prepararApp()

const comPerfil = async (mudanca = {}) => {
  await concluirOnboarding({ ...pessoa, ...mudanca })
  abrirApp()
}
/** Passa da pausa que protege contra toque duplo. */
const esperar = () => vi.setSystemTime(Date.now() + 1000)
const mudarPara = (d: Date) => {
  vi.setSystemTime(d)
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
}

test('dia de treino: mostra a ficha, marca como feito e desfaz', async () => {
  await comPerfil()
  await screen.findByRole('heading', { name: 'Superiores' })
  screen.getByText('Supino reto com barra')
  screen.getByText(/começando leve/)
  await tocar('Marcar como feito')
  await screen.findByText('Feito hoje às 18h42')
  screen.getByText(/Inferiores/) // o próximo
  expect(screen.queryByRole('button', { name: 'Marcar como feito' })).toBeNull()
  esperar()
  await tocar('Desfazer treino')
  await screen.findByRole('heading', { name: 'Superiores' })
  expect(await banco.treinosFeitos.count()).toBe(0)
})

test('dia de descanso: foca na recuperação, mas deixa treinar', async () => {
  await comPerfil({ dias: [1, 3, 5] })
  await screen.findByRole('heading', { name: 'Dia de descanso' })
  expect(screen.queryByRole('button', { name: 'Marcar como feito' })).toBeNull()
  await tocar('Treinar hoje mesmo assim')
  await tocar('Marcar como feito')
  await screen.findByText('Feito hoje às 18h42')
})

test('voltar ao app no dia seguinte zera a água e mostra o treino novo', async () => {
  await comPerfil()
  await tocar('Marcar como feito')
  await screen.findByText(/Feito hoje/)
  esperar()
  await tocar('Beber 250 ml')
  await screen.findByText(/^250 ml/)
  mudarPara(new Date(2026, 0, 9, 7))
  await screen.findByRole('heading', { name: 'Inferiores' })
  await screen.findByText(/^0 ml/)
  await tocar('Beber 500 ml')
  await waitFor(async () => expect((await banco.agua.get('2026-01-09'))?.goles).toEqual([500]))
})

test('se a gravação falhar, mostra o erro e não diz que foi feito', async () => {
  await comPerfil()
  await screen.findByRole('button', { name: 'Marcar como feito' })
  vi.spyOn(banco.treinosFeitos, 'add').mockRejectedValue(new Error('cheio'))
  await tocar('Marcar como feito')
  expect((await screen.findByRole('alert')).textContent).toMatch(/Não consegui salvar/)
  expect(screen.queryByText(/Feito hoje/)).toBeNull()
})

test('peso: vem com o último valor, aceita vírgula e corrige no mesmo dia', async () => {
  await comPerfil()
  mudarPara(new Date(2026, 0, 9, 7))
  await waitFor(async () => expect((await screen.findByLabelText<HTMLInputElement>('Peso em quilos')).value).toBe('60'))
  await escrever('Peso em quilos', '60,4')
  await tocar('Salvar peso')
  await screen.findByText('60,4 kg')
  await tocar('Corrigir peso')
  await escrever('Peso em quilos', '6')
  await tocar('Salvar peso')
  expect(screen.getByRole('alert').textContent).toMatch(/entre 35 e 250/)
  await escrever('Peso em quilos', '60.2')
  await tocar('Salvar peso')
  await screen.findByText('60,2 kg')
  expect(await banco.pesos.toArray()).toEqual([{ data: '2026-01-08', kg: 60 }, { data: '2026-01-09', kg: 60.2 }])
})

test('água soma e desfaz', async () => {
  await comPerfil()
  await tocar('Beber 250 ml')
  await tocar('Beber 500 ml')
  await screen.findByText(/^750 ml/)
  await tocar('Desfazer água')
  await screen.findByText(/^250 ml/)
})

test('lembra do backup aos 30 dias, e "Agora não" adia', async () => {
  await comPerfil()
  await verGuiaIniciante()
  await screen.findByRole('heading', { name: 'Superiores' })
  expect(screen.queryByRole('region', { name: 'Backup' })).toBeNull()
  mudarPara(new Date(2026, 1, 7, 9))
  const cartao = await screen.findByRole('region', { name: 'Backup' })
  expect(within(cartao).getByRole('link').getAttribute('href')).toBe('#/ajustes/backup')
  await tocar('Agora não')
  await waitFor(() => expect(screen.queryByRole('region', { name: 'Backup' })).toBeNull())
  mudarPara(new Date(2026, 1, 14, 9))
  await screen.findByRole('region', { name: 'Backup' })
})

test('o segundo toque de um toque duplo não desfaz o treino nem soma água', async () => {
  await comPerfil()
  await tocar('Marcar como feito')
  await screen.findByText(/Feito hoje/)
  vi.setSystemTime(Date.now() + 350)
  await tocar('Desfazer treino')
  await tocar('Beber 250 ml')
  await new Promise((r) => setTimeout(r, 50))
  expect(await banco.treinosFeitos.count()).toBe(1)
  expect(await banco.agua.count()).toBe(0)
})

test('quem já usava o app escolhe máquinas com um toque, e o cartão some', async () => {
  await comPerfil({ preferencia: undefined })
  await screen.findByText('Supino reto com barra')
  await tocar('Prefiro máquinas')
  await screen.findByText('Supino máquina')
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Prefiro máquinas' })).toBeNull())
  expect((await banco.perfil.get('eu'))!.preferencia).toBe('maquinas')
})

test('quem já escolheu não vê o cartão', async () => {
  await comPerfil()
  await screen.findByText('Supino reto com barra')
  expect(screen.queryByRole('button', { name: 'Prefiro máquinas' })).toBeNull()
})
