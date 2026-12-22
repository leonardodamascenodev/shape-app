import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { concluirOnboarding, registrarPeso } from '../../db/acoes'
import { arquivoDoBackup, montarBackup } from '../../db/backup'
import { banco } from '../../db/banco'
import { pessoa } from '../../db/teste'
import { abrirApp, escrever, prepararApp, tocar } from '../../testes'

prepararApp()

test('edita uma resposta com o campo já preenchido', async () => {
  await concluirOnboarding(pessoa)
  abrirApp('#/ajustes')
  await userEvent.click(await screen.findByRole('link', { name: /^Altura/ }))
  await waitFor(async () => expect((await screen.findByLabelText<HTMLInputElement>('Altura em centímetros')).value).toBe('165'))
  await escrever('Altura em centímetros', '17')
  await tocar('Salvar')
  expect(screen.getByRole('alert').textContent).toMatch(/entre 130 e 220/)
  await escrever('Altura em centímetros', '170')
  await tocar('Salvar')
  await screen.findByRole('link', { name: /^Altura.*170/ })
  expect((await banco.perfil.get('eu'))!.alturaCm).toBe(170)
})

test('recalcula as metas com o peso atual', async () => {
  await concluirOnboarding(pessoa)
  await registrarPeso(62)
  abrirApp('#/ajustes')
  await screen.findByText('120')
  await tocar(/^Recalcular com 62 kg/)
  await screen.findByText('124')
  expect(screen.queryByRole('button', { name: /^Recalcular/ })).toBeNull()
})

const abrirBackup = async () => {
  abrirApp('#/ajustes/backup')
  await waitFor(async () =>
    expect((await screen.findByRole<HTMLButtonElement>('button', { name: 'Salvar backup' })).disabled).toBe(false),
  )
}
const simularShare = (share: () => Promise<void>) => {
  Object.assign(navigator, { share: vi.fn(share), canShare: () => true })
}

test('exportar com sucesso atualiza o último backup; cancelar não', async () => {
  await concluirOnboarding(pessoa)
  simularShare(() => Promise.reject(new DOMException('', 'AbortError')))
  await abrirBackup()
  screen.getByText(/Nenhum backup ainda/)
  await tocar('Salvar backup')
  await screen.findByText(/cancelado/)
  expect((await banco.config.get('eu'))!.ultimoBackup).toBeNull()
  simularShare(async () => {})
  await tocar('Salvar backup')
  await screen.findByText(/Último backup: quinta, 8 de janeiro/)
  expect((await banco.config.get('eu'))!.ultimoBackup).toBe('2026-01-08')
})

test('importar avisa, só troca após confirmar, e recusa arquivo ruim', async () => {
  await concluirOnboarding({ ...pessoa, nome: 'Bia Teste' })
  const bom = arquivoDoBackup(await montarBackup())
  await concluirOnboarding(pessoa)
  await abrirBackup()
  const campo = screen.getByLabelText('Escolher arquivo de backup')
  await userEvent.upload(campo, new File(['{}'], 'ruim.json', { type: 'application/json' }))
  expect((await screen.findByRole('alert')).textContent).toMatch(/não é um backup do Shape/)
  await userEvent.upload(screen.getByLabelText('Escolher arquivo de backup'), bom)
  await screen.findByText(/Backup de Bia Teste/)
  screen.getByText(/substitui tudo/)
  expect((await banco.perfil.get('eu'))!.nome).toBe('Ana Teste')
  await tocar('Substituir meus dados')
  await screen.findByText(/Dados restaurados/)
  expect((await banco.perfil.get('eu'))!.nome).toBe('Bia Teste')
})

test('mudar o nome não mexe em altura nem metas', async () => {
  await concluirOnboarding({ ...pessoa, alturaCm: 165.25 })
  await registrarPeso(70)
  const antes = await banco.perfil.get('eu')
  abrirApp('#/ajustes/perfil/nome')
  await escrever('Nome', 'Bia Teste')
  await tocar('Salvar')
  await screen.findByRole('link', { name: /^Nome.*Bia/ })
  expect(await banco.perfil.get('eu')).toEqual({ ...antes, nome: 'Bia Teste' })
})

test('arquivo baixado só conta como backup depois de confirmado', async () => {
  await concluirOnboarding(pessoa)
  Object.assign(navigator, { canShare: undefined })
  Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL() {} })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  await abrirBackup()
  await tocar('Salvar backup')
  await screen.findByText(/foi para os downloads/)
  expect((await banco.config.get('eu'))!.ultimoBackup).toBeNull()
  await tocar('O arquivo está lá')
  await screen.findByText(/Último backup: quinta, 8 de janeiro/)
})
