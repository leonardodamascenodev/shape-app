import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { beberAgua, concluirOnboarding, lancarTreino, marcarFeito } from './acoes'
import { arquivoDoBackup, enviarBackup, ErroBackup, lerBackup, montarBackup, precisaLembrar, restaurarBackup } from './backup'
import { banco } from './banco'
import { pessoa } from './teste'
import type { Config, Perfil } from './tipos'

const tudo = async () => Object.fromEntries(await Promise.all(banco.tables.map(async (t) => [t.name, await t.toArray()])))

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 8, 22, 30))
  await Promise.all(banco.tables.map((t) => t.clear()))
  await concluirOnboarding(pessoa)
  await marcarFeito('lower')
  await lancarTreino('upper', '2026-01-06')
  await beberAgua(250)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('exportar, apagar tudo e importar devolve os mesmos dados', async () => {
  const antes = await tudo()
  const texto = await arquivoDoBackup(await montarBackup()).text()
  await Promise.all(banco.tables.map((t) => t.clear()))
  await restaurarBackup(lerBackup(texto))
  expect(await tudo()).toEqual({ ...antes, config: [{ id: 'eu', ultimoBackup: '2026-01-08', adiadoAte: null }] })
})

test('importar substitui, sem misturar com o que havia', async () => {
  const backup = await montarBackup()
  await banco.pesos.put({ data: '2026-01-02', kg: 99 })
  await restaurarBackup(backup)
  expect(await banco.pesos.count()).toBe(1)
})

test('o arquivo tem a data local no nome', async () => {
  const arquivo = arquivoDoBackup(await montarBackup())
  expect(arquivo.name).toBe('shape-backup-2026-01-08.json')
  expect(arquivo.type).toBe('application/json')
})

type Solto = { [k: string]: any }
const estragos: [string, (b: Solto) => void][] = [
  ['outro app', (b) => (b.app = 'outro')],
  ['tabela ausente', (b) => delete b.dados.agua],
  ['data impossível', (b) => (b.dados.pesos[0].data = '2026-02-30')],
  ['peso em texto', (b) => (b.dados.pesos[0].kg = '60')],
  ['chave repetida', (b) => b.dados.pesos.push(b.dados.pesos[0])],
  ['sem perfil', (b) => (b.dados.perfil = [])],
  ['sem plano', (b) => (b.dados.plano = [])],
  ['plano incompleto', (b) => b.dados.plano.pop()],
  ['ficha sem itens', (b) => delete b.dados.treinosFeitos[0].ficha.itens],
  ['treino desconhecido', (b) => (b.dados.treinosFeitos[0].treinoId = 'yoga')],
  ['hora inválida', (b) => (b.dados.treinosFeitos[0].feitoEm = 'ontem')],
  ['meta ausente', (b) => delete b.dados.perfil[0].metas.kcal],
  ['dia da semana inexistente', (b) => (b.dados.perfil[0].dias = [1, 9])],
  ['água negativa', (b) => (b.dados.agua[0].goles = [-1])],
  ['data de exportação inválida', (b) => (b.exportadoEm = 'x')],
]
test.each(estragos)('recusa arquivo com %s', async (_nome, estragar) => {
  const b = JSON.parse(JSON.stringify(await montarBackup()))
  estragar(b)
  expect(() => lerBackup(JSON.stringify(b))).toThrow(ErroBackup)
})

test.each(['', '{', 'null', '[]', '42'])('recusa o texto "%s"', (texto) => {
  expect(() => lerBackup(texto)).toThrow(ErroBackup)
})

test('arquivo de versão mais nova pede para atualizar', () => {
  expect(() => lerBackup('{"app":"shape","formato":2}')).toThrow(/Atualize o Shape/)
})

test('falha no meio da importação mantém os dados anteriores', async () => {
  const antes = await tudo()
  const backup = await montarBackup()
  backup.dados.agua = [{ goles: [250] }] // sem a chave, o banco recusa a linha
  await expect(restaurarBackup(backup)).rejects.toThrow()
  expect(await tudo()).toEqual(antes)
})

const arquivo = new File(['{}'], 'shape-backup-2026-01-08.json', { type: 'application/json' })
const comShare = (share: () => Promise<void>, canShare = () => true) =>
  vi.stubGlobal('navigator', { share, canShare })

test('compartilhar com sucesso conta como enviado; cancelar, não', async () => {
  comShare(async () => {})
  expect(await enviarBackup(arquivo)).toBe('enviado')
  comShare(() => Promise.reject(new DOMException('', 'AbortError')))
  expect(await enviarBackup(arquivo)).toBe('cancelado')
})

test('sem compartilhar, ou se ele falhar, baixa o arquivo', async () => {
  const clicar = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL() {} })
  vi.stubGlobal('navigator', {})
  expect(await enviarBackup(arquivo)).toBe('baixado')
  comShare(() => Promise.reject(new DOMException('', 'NotAllowedError')))
  expect(await enviarBackup(arquivo)).toBe('baixado')
  expect(clicar).toHaveBeenCalledTimes(2)
})

test('lembra aos 30 dias e respeita o adiamento', () => {
  const perfil = { criadoEm: '2026-01-01' } as Perfil
  const config = (c: Partial<Config> = {}): Config => ({ id: 'eu', ultimoBackup: null, adiadoAte: null, ...c })
  expect(precisaLembrar('2026-01-30', perfil, config())).toBe(false)
  expect(precisaLembrar('2026-01-31', perfil, config())).toBe(true)
  expect(precisaLembrar('2026-01-31', perfil, config({ ultimoBackup: '2026-01-02' }))).toBe(false)
  expect(precisaLembrar('2026-01-31', perfil, config({ adiadoAte: '2026-02-07' }))).toBe(false)
  expect(precisaLembrar('2026-02-07', perfil, config({ adiadoAte: '2026-02-07' }))).toBe(true)
})
