import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { beberAgua, concluirOnboarding, escolherPreferencia, lancarTreino, marcarExplicado, marcarFeito, salvarRegulagem } from './acoes'
import { refeicaoPermitida } from '../features/dieta/semana'
import { concluir, fazer, refazerTeste, registrar, trocar } from '../features/treino/sessao'
import { arquivoDoBackup, enviarBackup, ErroBackup, lerBackup, montarBackup, precisaLembrar, restaurarBackup } from './backup'
import { banco } from './banco'
import { comer, criarAlimento, garantirCardapio, medirPanela, pausar, registrarComida, salvarRespostas } from './dieta'
import { iniciarTreino, mudarSessao, salvarSessao } from './sessao'
import { pessoa } from './teste'
import type { Config, Perfil, RespostasDieta } from './tipos'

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
  expect(await tudo()).toEqual({ ...antes, config: [{ id: 'eu', ultimoBackup: '2026-01-08', adiadoAte: null, fichasRevisadas: true }] })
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
  expect(() => lerBackup('{"app":"shape","formato":10}')).toThrow(/Atualize o Shape/)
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

// ---- Formato 2: treinos com cargas e treino em andamento ----

const umaSerie = (kg: number | null) => mudarSessao((s) => registrar(concluir(s, new Date()), { kg, n: 8 }))

async function comCargas() {
  await banco.treinosFeitos.clear()
  await iniciarTreino('upper')
  await umaSerie(60)
  await salvarSessao({ esforco: 7, nota: 'ok' })
  vi.setSystemTime(new Date(2026, 0, 9, 18))
  await iniciarTreino('lower')
  await mudarSessao((s) => trocar(s, 'prancha'))
  await umaSerie(null)
  await mudarSessao((s) => concluir(s, new Date()))
}

test('ida e volta com cargas, treino em andamento e preferência do bipe', async () => {
  await comCargas()
  await banco.config.update('eu', { bipe: false })
  const antes = await tudo()
  expect(antes.emAndamento).toHaveLength(1)
  const backup = lerBackup(JSON.stringify(await montarBackup()))
  await Promise.all(banco.tables.map((t) => t.clear()))
  await restaurarBackup(backup)
  expect(await tudo()).toEqual({ ...antes, config: [{ id: 'eu', ultimoBackup: '2026-01-09', adiadoAte: null, bipe: false, fichasRevisadas: true }] })
})

test('importa o backup da etapa 2 e troca o treino em andamento', async () => {
  const antigo = JSON.parse(JSON.stringify(await montarBackup()))
  antigo.formato = 1
  delete antigo.dados.emAndamento
  await comCargas()
  await restaurarBackup(lerBackup(JSON.stringify(antigo)))
  expect(await banco.treinosFeitos.count()).toBe(2)
  expect(await banco.emAndamento.count()).toBe(0)
})

test('ida e volta com preferência e técnica; o formato 2, sem elas, continua valendo', async () => {
  await escolherPreferencia('maquinas')
  await banco.treinosFeitos.clear()
  await iniciarTreino('upper')
  await mudarSessao((s) => registrar(concluir(s, new Date()), { kg: 40, n: 8, tecnica: 'nao', faltou: 1 }))
  const antes = await tudo()
  const b = JSON.parse(JSON.stringify(await montarBackup()))
  await restaurarBackup(lerBackup(JSON.stringify(b)))
  expect(await tudo()).toMatchObject({ perfil: antes.perfil!, plano: antes.plano!, emAndamento: antes.emAndamento! })

  b.formato = 2
  delete b.dados.perfil[0].preferencia
  delete b.dados.emAndamento[0].itens[0].feitas[0].tecnica
  delete b.dados.emAndamento[0].itens[0].feitas[0].faltou
  await restaurarBackup(lerBackup(JSON.stringify(b)))
  expect((await banco.perfil.get('eu'))!.preferencia).toBeUndefined()
})

test.each<[string, (b: Solto) => void]>([
  ['técnica desconhecida', (b) => (b.dados.treinosFeitos[0].sessao.itens[0].feitas[0].tecnica = 'talvez')],
  ['ponto que não existe', (b) => (b.dados.treinosFeitos[0].sessao.itens[0].feitas[0].faltou = 2)],
  ['preferência desconhecida', (b) => (b.dados.perfil[0].preferencia = 'elástico')],
  ['repetições em texto', (b) => (b.dados.treinosFeitos[0].sessao.itens[0].feitas[0].n = '8')],
  ['carga negativa', (b) => (b.dados.treinosFeitos[0].sessao.itens[0].feitas[0].kg = -1)],
  ['esforço fora da escala', (b) => (b.dados.treinosFeitos[0].sessao.esforco = 11)],
  ['posição fora da lista', (b) => (b.dados.emAndamento[0].atual = 99)],
  ['resposta de teste desconhecida', (b) => (b.dados.treinosFeitos[0].sessao.itens[0].feitas[0].teste = 'talvez')],
  ['teste refeito sem carga', (b) => (b.dados.emAndamento[0].itens[0].refazer = { desde: b.exportadoEm })],
  ['degrau zero', (b) => (b.dados.guias = [{ exercicio: 'leg-press', degrau: 0 }])],
  ['degrau minúsculo', (b) => (b.dados.guias = [{ exercicio: 'leg-press', degrau: 0.001 }])],
  ['exercício desconhecido em andamento', (b) => (b.dados.emAndamento[0].itens[0].exercicio = 'voar')],
  ['descanso sem fim', (b) => (b.dados.emAndamento[0].descanso = { inicio: b.exportadoEm })],
  ['em andamento sem ficha', (b) => delete b.dados.emAndamento[0].ficha],
])('recusa backup com %s', async (_nome, estragar) => {
  await comCargas()
  const b = JSON.parse(JSON.stringify(await montarBackup()))
  expect(() => lerBackup(JSON.stringify(b))).not.toThrow()
  estragar(b)
  expect(() => lerBackup(JSON.stringify(b))).toThrow(ErroBackup)
})

test('backup feito depois de trocar um exercício no meio volta a valer', async () => {
  await banco.treinosFeitos.clear()
  await iniciarTreino('upper')
  await umaSerie(60)
  await mudarSessao((s) => trocar(s, 'supino-maquina'))
  lerBackup(JSON.stringify(await montarBackup()))
})

test('formato 5: teste aberto, teste refeito, degrau e avisos vão e voltam', async () => {
  await banco.treinosFeitos.clear()
  await iniciarTreino('upper')
  await mudarSessao((s) => fazer(s, { kg: 20, n: 6 }, new Date(), { vistas: 0, exercicio: 'supino-reto', teste: true }))
  await mudarSessao((s) => refazerTeste(s, 17.5, new Date()))
  await salvarRegulagem('leg-press', 'Encosto no 2', 5)
  await marcarExplicado('viuTeste')
  const antes = await tudo()
  const b = lerBackup(JSON.stringify(await montarBackup()))
  await Promise.all(banco.tables.map((t) => t.clear()))
  await restaurarBackup(b)
  const depois = await tudo()
  expect(depois.emAndamento).toEqual(antes.emAndamento)
  expect(depois.guias).toEqual([{ exercicio: 'leg-press', regulagem: 'Encosto no 2', degrau: 5 }])
  expect(depois.config![0]).toMatchObject({ viuTeste: true })
})

test('formato 4: traz as regulagens do arquivo e mantém os degraus do aparelho', async () => {
  await salvarRegulagem('leg-press', 'do arquivo')
  const b = JSON.parse(JSON.stringify(await montarBackup()))
  b.formato = 4
  await salvarRegulagem('leg-press', 'do aparelho', 5)
  await salvarRegulagem('mesa-flexora', '', 7)
  await restaurarBackup(lerBackup(JSON.stringify(b)))
  expect(await banco.guias.toArray()).toEqual([
    { exercicio: 'leg-press', regulagem: 'do arquivo', degrau: 5 },
    { exercicio: 'mesa-flexora', degrau: 7 },
  ])
})

test('salvar só o texto mantém o degrau; null apaga', async () => {
  await salvarRegulagem('leg-press', 'a', 5)
  await salvarRegulagem('leg-press', 'b')
  expect(await banco.guias.get('leg-press')).toEqual({ exercicio: 'leg-press', regulagem: 'b', degrau: 5 })
  await salvarRegulagem('leg-press', 'b', null)
  expect(await banco.guias.get('leg-press')).toEqual({ exercicio: 'leg-press', regulagem: 'b' })
})

// ---- Formato 8: dieta ----

const respostas: RespostasDieta = {
  quantas: 5, horarios: { almoco: '12:00' }, restricoes: ['leite'], naoComo: ['lombo'], saude: [], orcamento: 'normal', cozinha: 'eu', tempo: 60, modo: 'equilibrado',
}

async function comDieta() {
  await salvarRespostas(respostas)
  await comer('2026-01-08', 'almoco')
  await registrarComida('2026-01-08', null, { nome: 'Bolo', origem: 'diferente', itens: [{ alimento: 'meu:1', nome: 'Bolo', g: 80, kcal: 300, prot: 4, gord: 12, carbo: 44, estimado: true }] })
  await criarAlimento({ nome: 'Granola', por100: { kcal: 400, prot: 10, gord: 12, carbo: 60 }, marcas: ['gluten'] })
  await medirPanela('macarrao', 500, 1200)
  await pausar('anda', '2026-02-02')
}

test('formato 8: dieta, cardápio, registros, alimentos criados e pausa vão e voltam', async () => {
  await comDieta()
  const antes = await tudo()
  const b = lerBackup(JSON.stringify(await montarBackup()))
  await Promise.all(banco.tables.map((t) => t.clear()))
  await restaurarBackup(b)
  const depois = await tudo()
  for (const t of ['perfil', 'dieta', 'cardapio', 'refeicoes', 'alimentos']) expect(depois[t], t).toEqual(antes[t])
  expect(antes.cardapio).toHaveLength(7)
})

test('formato 7: a dieta do aparelho fica, com as alergias, os registros e a pausa', async () => {
  const antigo = JSON.parse(JSON.stringify(await montarBackup()))
  antigo.formato = 7
  for (const t of ['dieta', 'cardapio', 'refeicoes', 'alimentos']) delete antigo.dados[t]
  await comDieta()
  await restaurarBackup(lerBackup(JSON.stringify(antigo)))
  expect((await banco.dieta.get('eu'))!.restricoes).toEqual(['leite'])
  expect(await banco.refeicoes.count()).toBe(2)
  expect((await banco.perfil.get('eu'))!.pausa).toMatchObject({ movimento: 'anda' })
})

test('backup de antes da alergia: ela continua valendo, e o cardápio se refaz sem o alimento', async () => {
  await salvarRespostas({ ...respostas, restricoes: ['sem-porco'] })
  const b = await montarBackup()
  await salvarRespostas({ ...respostas, restricoes: ['leite', 'ovo'] })
  await restaurarBackup(lerBackup(JSON.stringify(b)))
  expect((await banco.dieta.get('eu'))!.restricoes).toEqual(['sem-porco', 'leite', 'ovo'])
  await garantirCardapio()
  for (const d of await banco.cardapio.toArray()) for (const r of d.refeicoes) expect(refeicaoPermitida(r, { restricoes: ['leite', 'ovo'], naoComo: [] }), r.nome).toBe(true)
})

test.each<[string, (b: Solto) => void]>([
  ['alergia desconhecida', (b) => (b.dados.dieta[0].restricoes = ['kiwi'])],
  ['número de refeições', (b) => (b.dados.dieta[0].quantas = 9)],
  ['marcação desconhecida', (b) => (b.dados.alimentos[0].marcas = ['nada'])],
  ['gramas em texto', (b) => (b.dados.refeicoes[0].itens[0].g = '80')],
  ['tabela da dieta ausente', (b) => delete b.dados.refeicoes],
  ['pausa sem início', (b) => delete b.dados.perfil[0].pausa.desde],
])('dieta estragada não entra: %s', async (_nome, estragar) => {
  await comDieta()
  const b = JSON.parse(JSON.stringify(await montarBackup()))
  estragar(b)
  expect(() => lerBackup(JSON.stringify(b))).toThrow(ErroBackup)
})

test('backup de antes da dieta ou das restrições: escolhas e gravidez também continuam', async () => {
  const vazio = await montarBackup()
  await salvarRespostas(respostas)
  const semNada = await montarBackup()
  await salvarRespostas({ ...respostas, restricoes: ['leite', 'vegana', 'sem-porco'], saude: ['gravidez'] })
  for (const b of [vazio, semNada]) {
    await restaurarBackup(lerBackup(JSON.stringify(b)))
    expect(await banco.dieta.get('eu')).toMatchObject({ restricoes: ['leite', 'vegana', 'sem-porco'], saude: ['gravidez'] })
  }
})
