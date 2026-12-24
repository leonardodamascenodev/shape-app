import Dexie from 'dexie'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { concluir, criar, registrar } from '../features/treino/sessao'
import type { Treino } from '../features/treino/plano'
import { concluirOnboarding, marcarVisto, salvarPerfil, salvarRegulagem } from './acoes'
import { lerBackup, montarBackup, restaurarBackup } from './backup'
import { Banco, banco } from './banco'
import { revisarFichas } from './revisao'
import { pessoa } from './teste'
import type { Config, Perfil } from './tipos'

const ombro = { ...pessoa, limitacoes: ['ombro' as const] }
const elevacao = (exercicio: string, nome: string, series: number) => ({ exercicio, nome, series, reps: '12–15', descanso: 60 })

/** Põe a ficha de empurrar como a versão anterior gravava, com um exercício trocado e séries mudadas à mão. */
function comoAntes(push: Treino): Treino {
  const trocado = { ...push.itens[0]!, exercicio: 'supino-smith', nome: 'Supino reto no Smith', series: 5 }
  return {
    ...push,
    itens: [trocado, elevacao('elevacao-lateral-polia', 'Elevação lateral na polia', 3), elevacao('elevacao-lateral-halteres', 'Elevação lateral com halteres', 4)],
  }
}

const semMarca = async () => {
  const { fichasRevisadas: _, ...config } = (await banco.config.get('eu'))!
  await banco.config.put(config)
}
const tudo = async (b: Dexie = banco): Promise<Record<string, unknown[]>> =>
  Object.fromEntries(await Promise.all(b.tables.map(async (t) => [t.name, await t.toArray()] as const)))

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 8, 18))
  await Promise.all(banco.tables.map((t) => t.clear()))
  await concluirOnboarding(ombro)
  const antiga = comoAntes((await banco.plano.get('push'))!)
  await banco.plano.put(antiga)
  const feita = registrar(concluir(criar(antiga, new Date()), new Date()), { kg: 40, n: 8 })
  await banco.treinosFeitos.put({
    data: '2026-01-06',
    feitoEm: '2026-01-06T20:00:00.000Z',
    treinoId: 'push',
    ficha: antiga,
    sessao: {
      inicio: feita.inicio,
      fim: feita.inicio,
      itens: antiga.itens.map((i) => ({ ...i, feitas: [{ kg: 8, n: 15, em: feita.inicio }] })),
      esforco: null,
      nota: '',
    },
  })
  await banco.emAndamento.put(feita)
  await semMarca()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

test('junta as elevações e preserva troca, séries mudadas, histórico, treino em andamento e regulagens', async () => {
  await salvarRegulagem('supino-smith', 'Banco no 4')
  const antes = await tudo()
  await revisarFichas()
  const depois = await tudo()
  const push = depois.plano!.find((t) => (t as Treino).id === 'push') as Treino
  expect(push.itens).toMatchObject([
    { exercicio: 'supino-smith', series: 5 },
    { exercicio: 'elevacao-lateral-polia', series: 4, porLado: true },
  ])
  expect(push.itens).toHaveLength(2)
  for (const nome of ['perfil', 'treinosFeitos', 'emAndamento', 'guias', 'pesos', 'cinturas', 'agua']) expect(depois[nome], nome).toEqual(antes[nome])
  const outras = (t: typeof antes) => (t.plano as Treino[]).filter((f) => f.id !== 'push')
  expect(outras(depois)).toEqual(outras(antes))
})

test('roda uma vez só', async () => {
  await revisarFichas()
  const antiga = comoAntes((await banco.plano.get('push'))!)
  await banco.plano.put(antiga)
  await revisarFichas()
  expect(await banco.plano.get('push')).toEqual(antiga)
})

test('se falhar no meio, nada muda, e a próxima abertura tenta de novo', async () => {
  const antes = await tudo()
  const falha = vi.spyOn(banco.config, 'put').mockRejectedValueOnce(new Error('cheio'))
  await expect(revisarFichas()).rejects.toThrow()
  expect(await tudo()).toEqual(antes)
  falha.mockRestore()
  await revisarFichas()
  expect((await banco.plano.get('push'))!.itens).toHaveLength(2)
})

test('sem perfil, não faz nada', async () => {
  await Promise.all(banco.tables.map((t) => t.clear()))
  await revisarFichas()
  expect(await banco.config.count()).toBe(0)
})

test('quem começa agora já nasce com a ficha certa', async () => {
  await concluirOnboarding(ombro)
  expect((await banco.config.get('eu'))!.fichasRevisadas).toBe(true)
})

test('um banco real da versão publicada abre na nova com tudo dentro', async () => {
  const nome = 'shape-antigo'
  const velho = new Dexie(nome)
  const tabelas = { perfil: 'id', plano: 'id', treinosFeitos: 'data', pesos: 'data', cinturas: 'data', agua: 'data', config: 'id' }
  velho.version(1).stores(tabelas)
  velho.version(2).stores({ emAndamento: 'id' })
  const { guias: _, dieta: _d, cardapio: _c, refeicoes: _r, alimentos: _a, testesGps: _t, pontosGps: _p, ...dados } = await tudo()
  for (const [tabela, linhas] of Object.entries(dados)) await velho.table(tabela).bulkPut(linhas)
  velho.close()
  const novo = new Banco(nome)
  expect(await tudo(novo)).toEqual({ ...dados, guias: [], dieta: [], cardapio: [], refeicoes: [], alimentos: [], testesGps: [], pontosGps: [] })
  novo.close()
  await Dexie.delete(nome)
})

const comoArquivo = async (formato: 1 | 2 | 3) => {
  const b = JSON.parse(JSON.stringify(await montarBackup()))
  b.formato = formato
  for (const t of ['guias', 'dieta', 'cardapio', 'refeicoes', 'alimentos']) delete b.dados[t]
  if (formato < 3) delete b.dados.perfil[0].preferencia
  if (formato < 2) delete b.dados.emAndamento
  return JSON.stringify(b)
}

test.each([1, 2, 3] as const)('importar o formato %s revisa a ficha e mantém as regulagens do aparelho', async (formato) => {
  const arquivo = await comoArquivo(formato)
  const antes = await tudo()
  await salvarRegulagem('leg-press', 'Encosto no 2')
  await restaurarBackup(lerBackup(arquivo))
  expect((await banco.plano.get('push'))!.itens).toHaveLength(2)
  expect((await banco.config.get('eu'))!.fichasRevisadas).toBe(true)
  expect(await banco.treinosFeitos.toArray()).toEqual(antes.treinosFeitos)
  expect(await banco.emAndamento.toArray()).toEqual(formato === 1 ? [] : antes.emAndamento)
  expect(await banco.guias.toArray()).toEqual([{ exercicio: 'leg-press', regulagem: 'Encosto no 2' }])
})

test('se a revisão falhar durante a importação, os dados do aparelho ficam', async () => {
  const arquivo = lerBackup(await comoArquivo(3))
  await banco.pesos.put({ data: '2026-01-07', kg: 77 })
  const antes = await tudo()
  vi.spyOn(banco.plano, 'bulkPut').mockRejectedValueOnce(new Error('cheio'))
  await expect(restaurarBackup(arquivo)).rejects.toThrow()
  expect(await tudo()).toEqual(antes)
})

test('formato 4: regulagens e guias vistos vão e voltam', async () => {
  await marcarVisto('leg-press')
  await salvarRegulagem('leg-press', '  Encosto no 2  ')
  await marcarVisto('supino-maquina')
  const antes = await banco.guias.toArray()
  expect(antes).toEqual([{ exercicio: 'leg-press', visto: true, regulagem: 'Encosto no 2' }, { exercicio: 'supino-maquina', visto: true }])
  const b = lerBackup(JSON.stringify(await montarBackup()))
  await banco.guias.clear()
  await restaurarBackup(b)
  expect(await banco.guias.toArray()).toEqual(antes)
  const ruim = JSON.parse(JSON.stringify(b))
  ruim.dados.guias[0].regulagem = 4
  expect(() => lerBackup(JSON.stringify(ruim))).toThrow(/danificado/)
})

test('apagar o texto da regulagem não apaga o "visto"; mudar o perfil não apaga regulagens', async () => {
  await marcarVisto('leg-press')
  await salvarRegulagem('leg-press', 'Encosto no 2')
  const { id: _, metas: __, criadoEm: ___, ...perfil } = (await banco.perfil.get('eu')) as Perfil
  await salvarPerfil({ ...perfil, minutos: 75 })
  expect((await banco.guias.get('leg-press'))!.regulagem).toBe('Encosto no 2')
  await salvarRegulagem('leg-press', ' ')
  expect(await banco.guias.get('leg-press')).toEqual({ exercicio: 'leg-press', visto: true })
  expect((await banco.config.get('eu')) as Config).toBeDefined()
})
