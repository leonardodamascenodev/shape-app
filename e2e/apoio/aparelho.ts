import { test as base, expect, type BrowserContext, type Page } from '@playwright/test'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { SessaoFeita, TreinoFeito, Config, Guiado, Perfil } from '../../src/db/tipos'
import type { Treino } from '../../src/features/treino/plano'
import type { Sessao } from '../../src/features/treino/sessao'
import { servir, type Servidor } from './servidor'
import { defeitosDaTela, lerTela, type Tela } from './tela'

export { expect }
export type { SessaoFeita, TreinoFeito }

export type Dados = {
  perfil: Perfil[]
  plano: Treino[]
  treinosFeitos: TreinoFeito[]
  emAndamento: Sessao[]
  guias: Guiado[]
  config: Config[]
  [tabela: string]: unknown[]
}

type Navegador = { launchPersistentContext: (pasta: string, opcoes: object) => Promise<BrowserContext> }

/**
 * Um iPhone 13 com o Shape na tela de início. Fechar encerra o navegador inteiro, e abrir lê os dados do disco:
 * é o mesmo que tirar o app da memória.
 */
export class Aparelho {
  page!: Page
  /** Erros de programa e telas com defeito, com a foto de cada uma. */
  readonly problemas: string[] = []
  #contexto: BrowserContext | null = null
  #vistos = new Set<string>()
  #pasta = mkdtempSync(join(tmpdir(), 'shape-e2e-'))
  #agora: number
  tema: 'dark' | 'light' = 'dark'
  /** Roda na página antes do app, a cada abertura. */
  preparo: (() => void) | null = null

  constructor(
    private navegador: Navegador,
    readonly servidor: Servidor,
    private fotos: string,
    inicio: string,
    private instalado = true,
  ) {
    this.#agora = new Date(`${inicio}-03:00`).getTime()
  }

  async abrir(hash = ''): Promise<void> {
    // O WebKit de teste às vezes cai sozinho ao abrir. Só isso vale outra tentativa; uma falha do app, não.
    for (let vez = 1; ; vez++) {
      try {
        return await this.#abrir(hash)
      } catch (e) {
        await this.#contexto?.close().catch(() => {})
        this.#contexto = null
        if (vez === 4 || !String(e).includes('has been closed')) throw e
      }
    }
  }

  async #abrir(hash: string): Promise<void> {
    const c = await this.navegador.launchPersistentContext(this.#pasta, {
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      locale: 'pt-BR',
      timezoneId: 'America/Sao_Paulo',
      colorScheme: this.tema,
      acceptDownloads: true,
      // Sem conversa com a área de trabalho do computador.
      env: { ...process.env, DBUS_SESSION_BUS_ADDRESS: 'disabled:', DBUS_SYSTEM_BUS_ADDRESS: 'disabled:' },
    })
    this.#contexto = c
    await c.clock.install({ time: this.#agora })
    if (this.instalado) await c.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
    if (this.preparo) await c.addInitScript(this.preparo)
    this.page = c.pages()[0] ?? (await c.newPage())
    this.page.setDefaultTimeout(10_000)
    if (process.env.E2E_CONSOLE) this.page.on('console', (m) => console.log('console:', m.text()))
    this.page.on('pageerror', (e) => this.problemas.push(`erro no app: ${e.message}`))
    await this.page.goto(this.servidor.url + hash)
    await this.page.locator('main').first().waitFor()
  }

  async fechar(): Promise<void> {
    if (!this.#contexto) return
    this.#agora = await this.page.evaluate(() => Date.now())
    await this.#contexto.close()
    this.#contexto = null
  }

  async reabrir({ depoisDe = 5 }: { depoisDe?: number } = {}): Promise<void> {
    await this.fechar()
    this.#agora += depoisDe * 1000
    await this.abrir()
  }

  /** Com o app fechado, pula para outro dia. */
  async abrirEm(quando: number): Promise<void> {
    await this.fechar()
    this.#agora = quando
    await this.abrir()
  }

  agora = (): Promise<number> => this.page.evaluate(() => Date.now())

  /** O tempo passa com o app aberto. */
  passar = (segundos: number): Promise<void> => this.page.clock.fastForward(Math.round(segundos * 1000))

  async internet(ligada: boolean): Promise<void> {
    this.servidor.internet(ligada)
    await this.#contexto?.setOffline(!ligada)
  }

  ler = (): Promise<Tela> => lerTela(this.page)

  async ir(hash: string): Promise<void> {
    await this.page.evaluate((h) => void (location.hash = h), hash)
  }

  /** Confere a tela de agora. Cada defeito entra uma vez só. */
  async conferir(onde: string): Promise<void> {
    const defeitos = await defeitosDaTela(this.page)
    for (const d of defeitos) {
      if (this.#vistos.has(d)) continue
      // Uma animação no meio do caminho não é defeito: precisa continuar lá.
      await new Promise((ok) => setTimeout(ok, 350))
      if (!(await defeitosDaTela(this.page)).includes(d)) continue
      this.#vistos.add(d)
      const foto = join(this.fotos, `defeito-${this.#vistos.size}.png`)
      await this.foto(foto)
      this.problemas.push(`${onde}: ${d} [${foto}]`)
    }
  }

  async foto(caminho: string): Promise<void> {
    mkdirSync(this.fotos, { recursive: true })
    await this.page.screenshot({ path: caminho })
  }

  /** O banco inteiro, lido por fora do app. */
  dados = (): Promise<Dados> =>
    this.page.evaluate(
      () =>
        new Promise((ok, falhou) => {
          const pedido = indexedDB.open('shape')
          pedido.onerror = () => falhou(pedido.error)
          pedido.onsuccess = () => {
            const db = pedido.result
            const nomes = [...db.objectStoreNames]
            const t = db.transaction(nomes)
            const saida: Record<string, unknown[]> = {}
            for (const n of nomes) t.objectStore(n).getAll().onsuccess = (e) => void (saida[n] = (e.target as IDBRequest<unknown[]>).result)
            t.oncomplete = () => {
              db.close()
              ok(saida as never)
            }
          }
        }),
    )

  // ---- Gestos ----

  tocar = (nome: string | RegExp, exato = true): Promise<void> => this.page.getByRole('button', { name: nome, exact: exato }).first().click()

  /** `ate` é a parte do curso que o dedo percorre: abaixo de 0,85, não vale. */
  async arrastar(rotulo: string, { ate = 1, desvio = 0, semEsperar = false } = {}): Promise<void> {
    const barra = this.page.locator('div.relative', { has: this.page.locator(`button:text-is("${rotulo}")`) }).last()
    await expect(barra.locator('button')).toBeEnabled()
    // Solto antes do fim, o puxador volta deslizando.
    if (!semEsperar) await expect.poll(() => barra.getByTestId('puxador').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).e), { intervals: [20] }).toBe(0)
    const puxador = (await barra.getByTestId('puxador').boundingBox())!
    const trilho = (await barra.getByTestId('trilho').boundingBox())!
    const [x, y] = [puxador.x + puxador.width / 2, puxador.y + puxador.height / 2]
    const curso = trilho.width - puxador.width - 8
    const { mouse } = this.page
    await mouse.move(x, y)
    await mouse.down()
    await mouse.move(x + (curso * ate) / 2, y + desvio / 2)
    await mouse.move(x + curso * ate, y + desvio)
    await mouse.up()
  }

  async encerrar(): Promise<void> {
    await this.#contexto?.close()
    this.servidor.fechar()
    rmSync(this.#pasta, { recursive: true, force: true })
  }
}

type Extras = { inicio: string; instalado: boolean; aparelho: Aparelho }

export const test = base.extend<Extras>({
  /** Segunda-feira, 05/01/2026. */
  inicio: ['2026-01-05T18:00:00', { option: true }],
  instalado: [true, { option: true }],
  aparelho: async ({ playwright, browserName, inicio, instalado }, usar, info) => {
    const servidor = await servir()
    const a = new Aparelho(playwright[browserName] as Navegador, servidor, info.outputDir, inicio, instalado)
    await a.abrir()
    await usar(a)
    await a.encerrar()
    expect(a.problemas, 'erros e telas com defeito').toEqual([])
  },
})
