import { readFileSync } from 'node:fs'
import { EXERCICIOS } from '../src/features/treino/exercicios'
import { expect, test, type Aparelho } from './apoio/aparelho'
import { idDe, lerSerie, Pessoa, type Perfil } from './apoio/pessoa'
import { VERSOES } from './apoio/versoes'

const perfil: Perfil = { nome: 'Eva Teste', sexo: 'feminino', altura: '160', pesoKg: 58, minutos: '60 minutos', experiencia: 'Iniciante', equipamento: 'Misto', limitacoes: [] }
const comecar = async (a: Aparelho, p = perfil) => {
  const pessoa = new Pessoa(a, p, { erra: 0, confunde: 0 }, 5)
  await pessoa.responderPerguntas()
  return pessoa
}

const exportar = async (a: Aparelho): Promise<Buffer> => {
  await a.ir('#/ajustes/backup')
  const baixado = a.page.waitForEvent('download')
  await a.tocar('Salvar backup')
  return readFileSync(await (await baixado).path())
}
const escolherArquivo = (a: Aparelho, buffer: Buffer) => a.page.locator('input[type=file]').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer })

test('fechar o app logo depois do arraste não perde a série', async ({ aparelho: a }) => {
  const p = await comecar(a)
  await p.iniciar()
  await p.conduzir([], 6)
  for (let i = 0; i < 4; i++) {
    let t = await a.ler()
    if (t.tipo === 'descanso') await p.descansar(t)
    if (t.tipo === 'pergunta') await p.responderTeste(t)
    t = await p.conduzir([], p.feitas.length).then(() => a.ler())
    if (t.tipo !== 'serie' && t.tipo !== 'teste') continue
    const antes = p.feitas.length
    await a.arrastar('Concluí a série')
    await p.mudar(t.marca)
    // Mostrou o descanso: já está guardada.
    await a.reabrir({ depoisDe: 1 })
    const s = (await a.dados()).emAndamento[0]!
    expect(s.itens.reduce((n, i) => n + i.feitas.length, 0)).toBe(antes + 1)
    p.feitas.push({ exercicio: idDe(t.exercicio), ...lerSerie(t.meta), ...(t.tipo === 'teste' && { teste: 'esperando' }) })
  }
})

test.describe('perto da meia-noite', () => {
  test.use({ inicio: '2026-01-05T23:20:00' })
  test('o treino que passa da meia-noite fica no dia em que começou, e o dia seguinte continua livre', async ({ aparelho: a }) => {
    const p = await comecar(a)
    await p.iniciar()
    await p.conduzir()
    expect(await p.hoje()).toBe('2026-01-06')
    await p.salvar()
    expect(p.treinos.map((t) => t.data)).toEqual(['2026-01-05'])
    await a.abrirEm(new Date('2026-01-06T18:00:00-03:00').getTime())
    await a.page.getByRole('heading', { name: 'Inferiores' }).waitFor()
    await p.iniciar()
    await p.conduzir([], 2)
    expect((await a.dados()).emAndamento[0]!.data).toBe('2026-01-06')
  })
})

test('treino retomado no dia seguinte: a duração não conta a noite', async ({ aparelho: a }) => {
  const p = await comecar(a)
  await p.iniciar()
  await p.conduzir([], 8)
  await a.reabrir({ depoisDe: 22 * 3600 })
  await a.tocar('Continuar treino')
  await a.page.waitForFunction(() => location.hash === '#/treino/ativo')
  await expect(a.page.getByLabel('Tempo de treino')).toHaveText(/^\d+:\d\d$/)
  await p.conduzir()
  const minutos = await a.page.locator('dt:text-is("Duração") + dd').innerText()
  expect(Number(minutos.replace(/\D/g, ''))).toBeLessThan(240)
  await a.conferir('resumo de treino retomado')
})

test('limitações novas com o treino já começado: o aviso cabe na tela, no teste e com carga conhecida', async ({ aparelho: a }) => {
  test.setTimeout(300_000)
  const p = await comecar(a)
  /** Liga ou desliga: a ficha sem edição segue o perfil, mas o treino já começado, não. */
  const limitacoes = async () => {
    await a.ir('#/ajustes/perfil/limitacoes')
    for (const l of ['Ombro', 'Punho ou cotovelo']) await a.page.getByRole('button', { name: l }).click()
    await a.page.getByRole('button', { name: 'Salvar' }).click()
    await a.page.waitForFunction(() => location.hash === '#/ajustes')
  }
  /** O treino todo sem trocar nada: o aviso aparece antes da 1ª série de cada exercício. */
  const treinar = async () => {
    let avisos = 0
    await p.iniciar()
    await p.conduzir([], 2)
    await limitacoes()
    await a.ir('#/treino/ativo')
    await p.conduzir([], Infinity, async (t) => {
      if (t.tipo === 'serie' || t.tipo === 'teste') avisos += await a.page.getByRole('region', { name: 'Limitação' }).count()
      return false
    })
    await p.salvar()
    expect(avisos).toBeGreaterThan(1)
  }
  await treinar()
  await limitacoes()
  // Na semana seguinte, a mesma ficha, agora com carga conhecida.
  await a.abrirEm(new Date('2026-01-12T18:00:00-03:00').getTime())
  await a.ir('#/treino/outro-dia')
  await a.page.getByRole('button', { name: /^Ontem/ }).click()
  await a.page.getByRole('button', { name: 'Pernas' }).click()
  await a.tocar('Salvar treino')
  await a.page.waitForFunction(() => location.hash === '#/treino')
  await a.ir('#/hoje')
  await a.page.getByRole('heading', { name: 'Superiores' }).waitFor()
  await treinar()
})

test('volta de uma pausa: recomeça mais leve em todo exercício, e tudo cabe na tela, até com limitação', async ({ aparelho: a }) => {
  test.setTimeout(400_000)
  const p = await comecar(a)
  await p.iniciar()
  await p.conduzir()
  await p.salvar()
  const voltar = async (dia: string, comLimitacao = false) => {
    const antes = (await a.dados()).treinosFeitos.at(-1)!
    await a.abrirEm(new Date(`${dia}T18:00:00-03:00`).getTime())
    // Lançar o último da fila faz o mesmo treino ser o próximo. Um dia de treino não encerra a pausa dos outros exercícios.
    await a.ir('#/treino/outro-dia')
    await a.page.getByRole('button', { name: /^Ontem/ }).click()
    await a.page.getByRole('button', { name: 'Pernas' }).click()
    await a.tocar('Salvar treino')
    await a.page.waitForFunction(() => location.hash === '#/treino')
    await a.ir('#/hoje')
    await a.page.getByRole('heading', { name: 'Superiores' }).waitFor()
    await p.iniciar()
    if (comLimitacao) {
      await a.ir('#/ajustes/perfil/limitacoes')
      for (const l of ['Ombro', 'Punho ou cotovelo']) await a.page.getByRole('button', { name: l }).click()
      await a.page.getByRole('button', { name: 'Salvar' }).click()
      await a.page.waitForFunction(() => location.hash === '#/ajustes')
      await a.ir('#/treino/ativo')
    }
    let avisos = 0
    await p.conduzir([], Infinity, async (t) => {
      if (t.tipo === 'serie') avisos += await a.page.getByText('semanas sem treinar').count()
      return false
    })
    const hoje = (await a.dados()).emAndamento[0]!
    expect(avisos).toBe(hoje.itens.length)
    for (const i of hoje.itens) {
      const [de, para] = [antes.sessao!.itens.find((x) => x.exercicio === i.exercicio)!.feitas.at(-1)!, i.feitas[0]!]
      expect((para.kg ?? 0) * para.n, `${i.nome}: mais leve que antes da pausa`).toBeLessThan(((de.kg ?? 0) * de.n) + 0.01)
    }
    await p.salvar()
  }
  await voltar('2026-02-02')
  await voltar('2026-04-20', true)
})

test('celular novo: o backup traz tudo, até o treino aberto', async ({ aparelho: a, browser, playwright, browserName }, info) => {
  void browser
  const p = await comecar(a)
  await p.iniciar()
  await p.conduzir([], 7)
  const antes = await a.dados()
  const arquivo = await exportar(a)
  const { Aparelho } = await import('./apoio/aparelho')
  const { servir } = await import('./apoio/servidor')
  const novo = new Aparelho(playwright[browserName] as never, await servir(), info.outputPath('novo'), '2026-01-05T20:00:00')
  try {
    await novo.abrir()
    await escolherArquivo(novo, arquivo)
    await novo.page.getByText('Backup de Eva Teste').waitFor()
    await novo.conferir('restaurar no celular novo')
    await novo.tocar('Restaurar backup')
    await novo.page.waitForFunction(() => location.hash === '#/treino/ativo')
    expect({ ...(await novo.dados()), config: 0 }).toEqual({ ...antes, config: 0 })
    expect(novo.problemas).toEqual([])
  } finally {
    await novo.encerrar()
  }
})

test('arquivo errado, cortado ou de outra versão não mexe em nada', async ({ aparelho: a }) => {
  const p = await comecar(a)
  await p.iniciar()
  await p.conduzir([], 3)
  const arquivo = await exportar(a)
  const antes = await a.dados()
  const bom = JSON.parse(arquivo.toString())
  const casos: [string, RegExp][] = [
    ['foto do gato', /não é um backup/],
    [arquivo.toString().slice(0, -200), /não é um backup/],
    [JSON.stringify({ ...bom, formato: 99 }), /versão mais nova/],
    [JSON.stringify({ ...bom, dados: { ...bom.dados, plano: bom.dados.plano.slice(1) } }), /danificado/],
  ]
  for (const [conteudo, aviso] of casos) {
    await escolherArquivo(a, Buffer.from(conteudo))
    await expect(a.page.getByRole('alert')).toHaveText(aviso)
    expect(await a.dados()).toEqual(antes)
  }
})

test('compartilhar o backup: cancelado não conta, enviado conta', async ({ aparelho: a }) => {
  await comecar(a)
  await a.page.evaluate(() => {
    const n = navigator as unknown as Record<string, unknown>
    n.canShare = () => true
    n.share = () => Promise.reject(new DOMException('', 'AbortError'))
  })
  await a.ir('#/ajustes/backup')
  await a.tocar('Salvar backup')
  await a.page.getByText('Backup cancelado. Nada foi salvo.').waitFor()
  expect((await a.dados()).config[0]!.ultimoBackup).toBeNull()
  await a.page.evaluate(() => void ((navigator as unknown as Record<string, unknown>).share = () => Promise.resolve()))
  await a.tocar('Salvar backup')
  await a.page.getByText('Backup salvo.').waitFor()
  expect((await a.dados()).config[0]!.ultimoBackup).toBe('2026-01-05')
})

test('Wi-Fi sem internet: o app abre, avisa e continua na versão que tem', async ({ aparelho: a }) => {
  await comecar(a)
  a.servidor.publicar('b')
  a.servidor.internet(false)
  await a.reabrir()
  await a.ir('#/ajustes')
  await a.page.getByText(VERSOES.a.texto).waitFor()
  await a.tocar('Procurar atualização')
  await a.page.getByText('Sem internet. Conecte e procure de novo.').waitFor()
  a.servidor.internet(true)
  await a.tocar('Procurar atualização')
  await a.page.getByText('Versão nova pronta.').waitFor({ timeout: 20_000 })
  await a.tocar('Atualizar')
  await a.page.getByText(VERSOES.b.texto).waitFor()
})

for (const onde of ['serie', 'descanso', 'pergunta'] as const) {
  test(`atualizar no primeiro dia, sem nunca ter fechado o app, com o treino aberto: ${onde}`, async ({ aparelho: a }) => {
    const p = await comecar(a)
    await p.iniciar()
    let feito = false
    await p.conduzir([], 12, async (t) => {
      if (feito || t.tipo !== onde || p.feitas.length < 5) return false
      feito = true
      const antes = await a.dados()
      await p.atualizar()
      expect(await a.dados()).toEqual(antes)
      return true
    })
    expect(feito).toBe(true)
    expect((await a.dados()).emAndamento[0]!.itens.flatMap((i) => i.feitas)).toHaveLength(12)
  })
}

test('toques duplos em Hoje e na ficha valem por um', async ({ aparelho: a }) => {
  await comecar(a)
  await a.page.getByRole('button', { name: 'Marcar como feito' }).dblclick({ delay: 5 })
  await a.page.getByText('Feito hoje').waitFor()
  await a.page.waitForTimeout(800)
  const d = await a.dados()
  expect(d.treinosFeitos).toHaveLength(1)
  expect(d.agua).toEqual([])
  await a.ir('#/treino/ficha/lower')
  const lista = a.page.getByRole('list', { name: 'Exercícios da ficha' })
  const series = async () => (await a.dados()).plano.find((t) => t.id === 'lower')!.itens
  const antes = await series()
  await lista.getByRole('button', { name: /^Leg press/ }).dblclick({ delay: 5 })
  await a.page.getByRole('dialog').waitFor()
  await a.page.waitForTimeout(500)
  await a.page.getByRole('dialog').getByRole('button', { name: 'Remover' }).dblclick({ delay: 5 })
  await a.page.getByText('saiu da ficha').waitFor()
  await a.page.waitForTimeout(300)
  expect((await series()).map((i) => i.exercicio)).toEqual(antes.map((i) => i.exercicio).filter((e) => e !== 'leg-press'))
})

test('com o dedo de verdade: arraste completo, incompleto, cancelado e com dois dedos', async ({ aparelho: a, browserName }) => {
  test.skip(browserName !== 'chromium', 'só o Chrome deixa simular o dedo arrastando')
  const p = await comecar(a)
  await p.iniciar()
  await p.comoFazer('supino-reto')
  const cdp = await a.page.context().newCDPSession(a.page)
  const toque = (type: string, pontos: [number, number, number][]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pontos.map(([x, y, id]) => ({ x, y, id })) } as never)
  const caixa = (await a.page.getByTestId('puxador').boundingBox())!
  const [x, y] = [caixa.x + 36, caixa.y + 36]
  const quantas = async () => (await a.dados()).emAndamento[0]!.itens[0]!.feitas.length
  const deslizar = async (ate: number, fim: 'touchEnd' | 'touchCancel') => {
    await toque('touchStart', [[x, y, 1]])
    for (let i = 1; i <= 8; i++) await toque('touchMove', [[x + ((ate - x) * i) / 8, y, 1]])
    await toque(fim, [])
    await a.page.waitForTimeout(300)
  }
  await deslizar(200, 'touchEnd')
  await deslizar(340, 'touchCancel')
  expect(await quantas()).toBe(0)
  // A palma encosta no meio do arraste.
  await toque('touchStart', [[x, y, 1]])
  await toque('touchStart', [[x, y, 1], [300, 500, 2]])
  await toque('touchMove', [[340, y, 1], [300, 500, 2]])
  await toque('touchEnd', [])
  await expect.poll(quantas).toBe(1)
  await a.page.waitForTimeout(300)
  expect(await quantas()).toBe(1)
})

test.describe('fora do ícone', () => {
  test.use({ instalado: false })
  test('ensina a instalar antes de abrir', async ({ aparelho: a }) => {
    await a.conferir('como instalar')
    await a.tocar('Continuar no navegador')
    await a.page.getByRole('button', { name: 'Começar' }).waitFor()
    await a.reabrir()
    await a.page.getByRole('button', { name: 'Começar' }).waitFor()
  })
})

for (const tema of ['dark', 'light'] as const) {
  test(`tudo cabe na tela, tema ${tema === 'dark' ? 'escuro' : 'claro'}`, async ({ aparelho: a }) => {
    a.tema = tema
    await a.reabrir()
    await comecar(a)
    const ids = Object.keys(EXERCICIOS).filter((_, i) => tema === 'dark' || i % 6 === 0)
    for (const id of ids) {
      await a.ir(`#/treino/exercicio/${id}`)
      await a.page.locator('h1', { hasText: EXERCICIOS[id]!.nome }).waitFor()
      await a.conferir(`exercício ${id}`)
      await a.tocar('Como fazer')
      const painel = a.page.getByRole('dialog')
      for (let i = 0; i < 8; i++) {
        await a.conferir(`Como fazer ${id}, tela ${i + 1}`)
        const proximo = painel.getByRole('button', { name: 'Próximo' })
        if (!(await proximo.count())) break
        await proximo.click()
      }
      await painel.getByRole('button', { name: 'Entendi' }).click()
      await expect(painel).toHaveCount(0)
    }
    for (const h of ['hoje', 'treino', 'treino/outro-dia', 'dieta', 'progresso', 'coach', 'ajustes', 'ajustes/backup', ...['nome', 'nascimento', 'altura', 'objetivo', 'dias', 'minutos', 'experiencia', 'preferencia', 'prontidao', 'limitacoes'].map((c) => `ajustes/perfil/${c}`), ...['upper', 'lower', 'push', 'pull', 'legs'].map((f) => `treino/ficha/${f}`)]) {
      await a.ir(`#/${h}`)
      await a.page.waitForTimeout(60)
      await a.conferir(h)
    }
  })
}
