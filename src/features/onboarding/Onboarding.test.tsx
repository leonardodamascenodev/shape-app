import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { concluirOnboarding } from '../../db/acoes'
import { arquivoDoBackup, montarBackup } from '../../db/backup'
import { banco } from '../../db/banco'
import { pessoa } from '../../db/teste'
import { abrirApp, escrever, prepararApp, tocar } from '../../testes'

prepararApp()

const continuar = () => tocar(/Continuar|continuar/)

async function ateObjetivo({ nascimento = '1990-03-15', peso = '60,5' } = {}) {
  abrirApp()
  await tocar('Começar')
  await escrever('Nome', 'Ana Teste')
  await continuar()
  await escrever('Data de nascimento', nascimento)
  await continuar()
  await tocar('Feminino')
  await continuar()
  await escrever('Altura em centímetros', '165')
  await continuar()
  await escrever('Peso em quilos', peso)
  await continuar()
  await continuar() // cintura é opcional
  await screen.findByRole('heading', { name: /objetivo/ })
}

test('fluxo completo grava só no fim e cai em Hoje', async () => {
  await ateObjetivo()
  await tocar(/^Ganhar massa/)
  await continuar()
  for (const dia of ['segunda', 'quarta', 'sexta']) await tocar(dia)
  screen.getByText(/menos de 2 vezes por semana/)
  await continuar()
  await tocar(/^60 minutos/)
  await continuar()
  await tocar(/^Iniciante/)
  await continuar()
  await continuar()
  expect(screen.getByRole('alert').textContent).toMatch(/Escolha/)
  await tocar(/^Prefiro máquinas/)
  await continuar()
  await tocar('Tontura ou desmaio')
  screen.getByText(/liberação de um médico/)
  await continuar()
  await tocar('Ombro')
  await continuar()
  await screen.findByRole('heading', { name: /plano, Ana/ })
  expect(await banco.perfil.count()).toBe(0)
  await tocar('Começar a usar')
  await screen.findByRole('heading', { name: 'Como escolher a carga' }) // o guia abre uma vez
  await screen.findByRole('navigation')
  expect(await banco.perfil.get('eu')).toMatchObject({
    nome: 'Ana Teste', nascimento: '1990-03-15', sexo: 'feminino', alturaCm: 165, objetivo: 'ganhar', dias: [1, 3, 5],
    minutos: 60, experiencia: 'iniciante', preferencia: 'maquinas', prontidao: ['tontura'], limitacoes: ['ombro'], metas: { pesoBase: 60.5 },
  })
  expect(await banco.cinturas.count()).toBe(0)
})

test('os campos começam vazios e não avançam sem resposta', async () => {
  abrirApp()
  await tocar('Começar')
  expect((await screen.findByLabelText<HTMLInputElement>('Nome')).value).toBe('')
  await continuar()
  expect(screen.getByRole('alert').textContent).toMatch(/nome/i)
})

test('voltar preserva a resposta', async () => {
  abrirApp()
  await tocar('Começar')
  await escrever('Nome', 'Ana Teste')
  await continuar()
  await screen.findByLabelText('Data de nascimento')
  await tocar('Voltar')
  expect((await screen.findByLabelText<HTMLInputElement>('Nome')).value).toBe('Ana Teste')
})

test('menor de 16 anos não avança', async () => {
  abrirApp()
  await tocar('Começar')
  await escrever('Nome', 'Ana Teste')
  await continuar()
  await escrever('Data de nascimento', '2010-01-09') // faz 16 amanhã
  await continuar()
  expect(screen.getByRole('alert').textContent).toMatch(/16 anos/)
})

test('1 ou 7 dias por semana não avançam', async () => {
  await ateObjetivo()
  await tocar(/^Manter/)
  await continuar()
  await tocar('segunda')
  await continuar()
  expect(screen.getByRole('alert').textContent).toMatch(/2 a 6 dias/)
  for (const d of ['terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']) await tocar(d)
  await continuar()
  expect(screen.getByRole('alert').textContent).toMatch(/2 a 6 dias/)
})

test('aos 17, definir não aparece', async () => {
  await ateObjetivo({ nascimento: '2008-06-01' })
  expect(screen.queryByRole('button', { name: /^Definir/ })).toBeNull()
  screen.getByRole('button', { name: /^Ganhar massa/ })
})

test('voltar e mudar o peso descarta um "definir" que deixou de ser seguro', async () => {
  await ateObjetivo()
  await tocar(/^Definir/)
  await tocar('Voltar')
  await tocar('Voltar')
  await escrever('Peso em quilos', '45')
  await continuar()
  await continuar()
  await screen.findByRole('heading', { name: /objetivo/ })
  await continuar()
  expect(screen.getByRole('alert').textContent).toMatch(/Escolha/)
})

test('falha ao gravar mostra o erro e deixa tentar de novo', async () => {
  await ateObjetivo()
  await tocar(/^Manter/)
  await continuar()
  await tocar('segunda')
  await tocar('quinta')
  await continuar()
  await tocar(/^45 minutos/)
  await continuar()
  await tocar(/^Já treino/)
  await continuar()
  await tocar(/^Misto/)
  await continuar()
  await continuar()
  await continuar()
  const falha = vi.spyOn(banco.perfil, 'put').mockRejectedValueOnce(new Error('cheio'))
  await tocar('Começar a usar')
  expect((await screen.findByRole('alert')).textContent).toMatch(/Não consegui salvar/)
  falha.mockRestore()
  await tocar('Começar a usar')
  await screen.findByRole('navigation')
})

test('quem tem backup restaura sem responder nada', async () => {
  await concluirOnboarding(pessoa)
  const arquivo = arquivoDoBackup(await montarBackup())
  await Promise.all(banco.tables.map((t) => t.clear()))
  abrirApp()
  await userEvent.upload(await screen.findByLabelText('Já tenho um backup'), arquivo)
  await screen.findByText(/8 de janeiro de 2026/)
  await tocar('Restaurar backup')
  await screen.findByRole('navigation')
  expect(await banco.perfil.get('eu')).toMatchObject({ nome: 'Ana Teste' })
})
