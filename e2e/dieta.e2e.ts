import { join } from 'node:path'
import type { DiaPlano } from '../src/features/dieta/semana'
import type { Dieta, RefeicaoFeita } from '../src/db/tipos'
import { expect, test, type Aparelho } from './apoio/aparelho'
import { Pessoa, type Perfil } from './apoio/pessoa'

const perfil: Perfil = { nome: 'Eva Teste', sexo: 'feminino', altura: '160', pesoKg: 58, minutos: '60 minutos', experiencia: 'Iniciante', equipamento: 'Misto', limitacoes: [] }
const comecar = async (a: Aparelho) => {
  await new Pessoa(a, perfil, { erra: 0, confunde: 0 }, 5).responderPerguntas()
}
const dieta = async (a: Aparelho) => (await a.dados()).dieta![0] as Dieta
const cardapio = async (a: Aparelho) => (await a.dados()).cardapio as DiaPlano[]
const feitas = async (a: Aparelho) => (await a.dados()).refeicoes as RefeicaoFeita[]
const titulo = (a: Aparelho, nome: string) => a.page.getByRole('heading', { level: 1, name: nome }).waitFor()

/** `E2E_FOTOS=pasta` guarda uma foto de cada tela. */
const fotografar = async (a: Aparelho, nome: string) => {
  await a.conferir(nome)
  // O painel sobe em 0,18 s e ignora toques por 0,4 s.
  await a.page.waitForTimeout(450)
  if (process.env.E2E_FOTOS) await a.page.screenshot({ path: join(process.env.E2E_FOTOS, `${a.tema}-${nome}.png`), fullPage: !(await a.page.getByRole('dialog').count()) })
}

async function responder(a: Aparelho, { restricoes = [] as string[] } = {}) {
  await a.ir('#/dieta')
  await a.tocar('Começar')
  await fotografar(a, 'pergunta-refeicoes')
  await a.tocar(/^Continuar/)
  for (const r of restricoes) await a.tocar(r)
  await fotografar(a, 'pergunta-restricoes')
  await a.tocar(/^Continuar/)
  await fotografar(a, 'pergunta-nao-como')
  await a.tocar(/^Continuar/)
  await a.tocar('Remédio de uso contínuo')
  await a.tocar(/^Entendi/)
  await fotografar(a, 'pergunta-saude')
  await a.tocar(/^Continuar/)
  await fotografar(a, 'pergunta-cozinha')
  await a.tocar(/^Continuar/)
  await a.tocar(/^Continuar/)
  await fotografar(a, 'pergunta-modo')
  await a.tocar('Montar meu cardápio')
  await titulo(a, 'Dieta')
  await a.page.getByRole('button', { name: 'Comi', exact: true }).waitFor()
}

for (const tema of ['dark', 'light'] as const) {
  test(`um dia de dieta, sem internet, no tema ${tema}`, async ({ aparelho: a }) => {
    a.tema = tema
    await a.reabrir()
    await comecar(a)
    await a.internet(false)
    await responder(a)
    await fotografar(a, 'dia')
    // Às 18h, a vez é do jantar.
    await a.tocar('Comi')
    await expect.poll(async () => (await feitas(a)).length).toBe(1)
    await fotografar(a, 'dia-com-registro')
    await a.reabrir()
    expect((await feitas(a))[0]!.slot).toBe('jantar')

    await a.ir('#/dieta')
    await a.tocar('Trocar')
    await fotografar(a, 'trocar')
    await a.page.getByRole('dialog').getByRole('button', { name: /Mesma energia|kcal/ }).first().click()
    await fotografar(a, 'trocar-confirmar')
    await a.tocar('Trocar sempre')
    await expect(a.page.getByRole('dialog')).toHaveCount(0)
    expect(Object.keys((await dieta(a)).trocasDeRefeicao)).toHaveLength(1)

    await a.tocar('Comi diferente')
    await a.page.getByLabel('Buscar alimento').fill('bolo')
    await fotografar(a, 'comi-diferente')
    await a.tocar('Criar pelo rótulo')
    await fotografar(a, 'rotulo')
    await a.tocar('Fechar')

    const { data } = (await cardapio(a))[1]!
    for (const [h, nome] of [['semana', 'Cardápio da semana'], ['cozinhar', 'O que cozinhar'], ['respostas', 'Respostas'], ['numeros', 'Por que esses números?'], [`refeicao/${data}/almoco`, 'Almoço']] as const) {
      await a.ir(`#/dieta/${h}`)
      await titulo(a, nome)
      await fotografar(a, h.split('/')[0]!)
    }
    await a.ir('#/hoje')
    await a.tocar('Estou sem treinar')
    await fotografar(a, 'sem-treinar')
    await a.tocar('Ajustar as metas')
    await a.page.getByText(/Sem treinar desde/).waitFor()
    await fotografar(a, 'hoje')
  })
}

test.describe('na hora do almoço', () => {
  test.use({ inicio: '2026-01-05T12:00:00' })
  test('comer o que tem em casa fecha a refeição', async ({ aparelho: a }) => {
    await comecar(a)
    await responder(a)
    await a.tocar('Comer o que tem em casa')
    await fotografar(a, 'casa-vazia')
    await a.tocar('Arroz')
    await a.tocar('Feijão')
    await a.page.getByRole('button', { name: /^Juntar/ }).click()
    await fotografar(a, 'casa')
    await a.tocar('Comi isso')
    await expect.poll(async () => (await feitas(a))[0]?.origem).toBe('casa')
  })

  test('alergia nova refaz a semana, e a virada do dia segue o plano', async ({ aparelho: a }) => {
    await comecar(a)
    await responder(a, { restricoes: ['Ovo'] })
    await a.ir('#/dieta/respostas/restricoes')
    await a.tocar('Leite ou lactose')
    await a.tocar('Glúten')
    await a.tocar('Salvar')
    await titulo(a, 'Respostas')
    const proibidos = /^(ovo|ovo-cozido|leite|iogurte|minas|mussarela|tapioca|pao|pao-integral|macarrao|aveia)$/
    const plano = await cardapio(a)
    expect(plano).toHaveLength(7)
    expect(plano.flatMap((d) => d.refeicoes.flatMap((r) => r.itens.map((i) => i.id))).filter((i) => proibidos.test(i))).toEqual([])
    for (const h of ['semana', 'cozinhar']) {
      await a.ir(`#/dieta/${h}`)
      await a.page.waitForTimeout(100)
      expect(await a.page.locator('main').innerText()).not.toMatch(/\bovos?\b|queijo|iogurte|macarrão|\bpão\b|aveia/i)
    }
    await a.abrirEm(new Date('2026-01-07T08:00:00-03:00').getTime())
    await a.ir('#/dieta')
    await a.page.getByText('Café da manhã, às 7h00').waitFor()
    expect((await cardapio(a)).map((d) => d.data)).toEqual(plano.map((d) => d.data))
  })
})
