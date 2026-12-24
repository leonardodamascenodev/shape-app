import { join } from 'node:path'
import type { PontoGps, TesteGps } from '../src/db/tipos'
import { expect, test, type Aparelho } from './apoio/aparelho'
import { Pessoa, type Perfil } from './apoio/pessoa'

const perfil: Perfil = { nome: 'Rui Teste', sexo: 'masculino', altura: '175', pesoKg: 74, minutos: '60 minutos', experiencia: 'Iniciante', equipamento: 'Misto', limitacoes: [] }

type Janela = Window & { gps: { pedidos: number; emitir(x: number, y: number, precisao: number): void; negar(): void }; visivel(sim: boolean): void }

/** Um GPS e uma tela acesa de mentira. Os percursos ficam no meio do oceano. */
function aparelhoFalso() {
  const ouvintes = new Map<number, [PositionCallback, PositionErrorCallback | undefined]>()
  const gps = {
    pedidos: 0,
    emitir(x: number, y: number, accuracy: number) {
      const coords = { latitude: -30 + y / 111195, longitude: -25 + x / (111195 * Math.cos(Math.PI / 6)), accuracy, altitude: 2, altitudeAccuracy: 4, speed: 3, heading: 90 }
      for (const [ok] of [...ouvintes.values()]) ok({ coords, timestamp: Date.now() } as GeolocationPosition)
    },
    negar() {
      for (const [, erro] of [...ouvintes.values()]) erro?.({ code: 1, message: '' } as GeolocationPositionError)
    },
  }
  const geolocation = {
    watchPosition: (ok: PositionCallback, erro?: PositionErrorCallback) => (ouvintes.set(++gps.pedidos, [ok, erro]), gps.pedidos),
    clearWatch: (id: number) => void ouvintes.delete(id),
  }
  Object.defineProperty(navigator, 'geolocation', { value: geolocation, configurable: true })
  Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => Object.assign(new EventTarget(), { release: async () => {} }) }, configurable: true })
  const visivel = (sim: boolean) => {
    Object.defineProperty(document, 'visibilityState', { value: sim ? 'visible' : 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }
  Object.assign(window, { gps, visivel })
}

const fotografar = async (a: Aparelho, nome: string) => {
  await a.conferir(nome)
  if (process.env.E2E_FOTOS) await a.page.screenshot({ path: join(process.env.E2E_FOTOS, `${a.tema}-gps-${nome}.png`), fullPage: true })
}
const titulo = (a: Aparelho, nome: string) => a.page.getByRole('heading', { level: 1, name: nome }).waitFor()
const pontos = async (a: Aparelho) => (await a.dados()).pontosGps as PontoGps[]
const testes = async (a: Aparelho) => (await a.dados()).testesGps as TesteGps[]
const emitir = (a: Aparelho, x: number, y: number, precisao = 5) =>
  a.page.evaluate(([x, y, p]) => (window as unknown as Janela).gps.emitir(x!, y!, p!), [x, y, precisao])
/** Um quarteirão de 60 m de lado, a 3 m/s. */
async function andar(a: Aparelho, de: number, ate: number) {
  for (let s = de; s <= ate; s++) {
    await a.passar(1)
    const m = (3 * s) % 240
    const [x, y] = m < 60 ? [m, 0] : m < 120 ? [60, m - 60] : m < 180 ? [180 - m, 60] : [0, 240 - m]
    await emitir(a, x!, y!)
  }
}
const linha = (a: Aparelho, nome: string | RegExp) => a.page.locator('dl > div', { has: a.page.locator('dt', { hasText: nome }) }).locator('dd').first()

async function chegar(a: Aparelho) {
  a.preparo = aparelhoFalso
  await a.reabrir()
  await new Pessoa(a, perfil, { erra: 0, confunde: 0 }, 5).responderPerguntas()
  await a.ir('#/ajustes')
  await a.page.getByRole('link', { name: /Teste de GPS/ }).click()
  await titulo(a, 'Teste de GPS')
}

for (const tema of ['dark', 'light'] as const) {
  test(`teste de GPS do começo ao fim, com o app fechado no meio, no tema ${tema}`, async ({ aparelho: a }) => {
    a.tema = tema
    await chegar(a)
    await fotografar(a, 'inicio')
    await a.internet(false)
    await a.tocar('Começar')
    await titulo(a, 'Antes de gravar')
    await fotografar(a, 'conferindo')
    await emitir(a, 0, 0, 45)
    await fotografar(a, 'sinal-ruim')
    await emitir(a, 0, 0)
    await a.tocar('Começar a gravar')
    await a.page.getByText('Esperando sinal bom').waitFor()
    await andar(a, 1, 60)
    await fotografar(a, 'gravando')

    // Bolso: toque não destrava, arraste pela metade também não.
    await a.tocar('Modo bolso')
    const preta = a.page.getByTestId('modo-bolso')
    await fotografar(a, 'bolso')
    await andar(a, 61, 70)
    await preta.click({ position: { x: 190, y: 200 } })
    await a.page.getByText('Destravar').first().waitFor()
    await fotografar(a, 'bolso-destravar')
    await a.arrastar('Destravar', { ate: 0.5 })
    await expect(preta).toBeVisible()
    await a.arrastar('Destravar')
    await expect(preta).toHaveCount(0)

    // Tela apagada por 30 s.
    await a.page.evaluate(() => (window as unknown as Janela).visivel(false))
    await a.passar(30)
    await a.page.evaluate(() => (window as unknown as Janela).visivel(true))
    await andar(a, 101, 130)
    await expect.poll(async () => (await pontos(a)).length).toBe(100)
    await fotografar(a, 'com-falha')

    // O app fecha de verdade, sem aviso.
    await a.reabrir({ depoisDe: 120 })
    await titulo(a, 'Teste interrompido')
    expect(await a.page.evaluate(() => (window as unknown as Janela).gps.pedidos)).toBe(0)
    await fotografar(a, 'interrompido')
    await a.tocar('Continuar gravando')
    await a.page.getByText('Encerrar teste').first().waitFor()
    await andar(a, 251, 290)
    await expect.poll(async () => (await pontos(a)).length).toBe(140)
    await a.arrastar('Encerrar teste')
    await titulo(a, 'Relatório')

    // Três trechos com sinal: 69 s, 29 s e 39 s, a 3 m/s.
    const [feito] = await testes(a)
    expect(feito!.eventos.map((e) => e.tipo)).toEqual(['saiu', 'voltou', 'fechado', 'voltou'])
    expect(Math.abs(feito!.resultado!.distancia / (137 * 3) - 1)).toBeLessThan(0.05)
    await expect(linha(a, 'Tela apagou')).toHaveText(/^1 vez, 0:3\d$/)
    await expect(linha(a, /^App fechado$/)).toHaveText('1 vez')
    await expect(linha(a, 'Maior intervalo sem sinal')).toHaveText('Nenhum')
    await expect(linha(a, 'Pontos gravados')).toHaveText('140')
    await expect(a.page.getByTestId('falha')).toHaveCount(2)
    await a.page.getByLabel('Bateria no começo (%)').fill('80')
    await a.page.getByLabel('Bateria no fim (%)').fill('74')
    await a.tocar('Salvar bateria')
    await a.page.getByText('Gastou 6%').waitFor()
    await a.tocar('Não')
    await fotografar(a, 'relatorio')

    await a.page.evaluate(() => Object.assign(navigator, { canShare: () => false }))
    const baixado = a.page.waitForEvent('download')
    await a.tocar('Exportar GPX')
    expect((await baixado).suggestedFilename()).toMatch(/^shape-gps-2026-01-05-.*\.gpx$/)

    await a.ir('#/ajustes/gps')
    await titulo(a, 'Teste de GPS')
    await fotografar(a, 'lista')
    await a.page.getByRole('link', { name: /km/ }).click()
    await titulo(a, 'Relatório')
    await a.page.getByTestId('puxador').scrollIntoViewIfNeeded()
    await a.arrastar('Apagar teste')
    await titulo(a, 'Teste de GPS')
    expect(await pontos(a)).toEqual([])
    expect(await testes(a)).toEqual([])
  })
}

test('permissão negada: explica como liberar e não cria teste', async ({ aparelho: a }) => {
  await chegar(a)
  await a.tocar('Começar')
  await titulo(a, 'Antes de gravar')
  await a.page.evaluate(() => (window as unknown as Janela).gps.negar())
  await titulo(a, 'Localização negada')
  await fotografar(a, 'negada')
  await a.tocar('Voltar')
  await titulo(a, 'Teste de GPS')
  expect(await testes(a)).toEqual([])
})
