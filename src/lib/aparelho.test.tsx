import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const definir = (nome: string, value: unknown) => Object.defineProperty(navigator, nome, { value, configurable: true })
const voltar = () => act(() => void document.dispatchEvent(new Event('visibilitychange')))

const osciladores: string[] = []
class Contexto {
  static criados: string[] = []
  state = 'running'
  currentTime = 0
  destination = {}
  constructor() {
    Contexto.criados.push((navigator as { audioSession?: { type: string } }).audioSession?.type ?? 'nenhum')
  }
  resume = vi.fn(async () => {})
  createGain = () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: () => ({}) })
  createOscillator = () => ({ frequency: { value: 0 }, connect: (x: unknown) => x, start: () => osciladores.push('toque'), stop() {} })
}

beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('AudioContext', Contexto)
  Contexto.criados = []
  osciladores.length = 0
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  definir('audioSession', undefined)
  definir('wakeLock', undefined)
})

test('sem o modo ambiente não existe som nenhum: a música nunca pode parar', async () => {
  const { prepararSom, bipe } = await import('./som')
  prepararSom()
  bipe()
  expect(Contexto.criados).toEqual([])
  definir('audioSession', Object.freeze({ type: 'auto' })) // aceita ler, recusa mudar
  prepararSom()
  bipe()
  expect(Contexto.criados).toEqual([])
})

test('com o modo ambiente, escolhe antes de criar o som, e o bipe toca', async () => {
  definir('audioSession', { type: 'auto' })
  const { prepararSom, bipe } = await import('./som')
  bipe() // sem toque da pessoa antes, o iPhone não deixa
  expect(Contexto.criados).toEqual([])
  prepararSom()
  prepararSom()
  expect(Contexto.criados).toEqual(['ambient'])
  bipe()
  await waitFor(() => expect(osciladores.length).toBeGreaterThan(0))
})

test('pede a tela acesa, pede de novo ao voltar e solta no fim', async () => {
  const release = vi.fn(async () => {})
  const request = vi.fn(async () => ({ release, released: false }))
  definir('wakeLock', { request })
  const { useTelaAcesa } = await import('./telaAcesa')
  const { rerender } = renderHook(({ ativa }) => useTelaAcesa(ativa), { initialProps: { ativa: true } })
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1))
  voltar()
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2))
  rerender({ ativa: false })
  await waitFor(() => expect(release).toHaveBeenCalled())
  voltar()
  expect(request).toHaveBeenCalledTimes(2)
})

test('se o aparelho recusar a tela acesa, nada quebra', async () => {
  definir('wakeLock', { request: vi.fn().mockRejectedValue(new Error('bateria fraca')) })
  const { useTelaAcesa } = await import('./telaAcesa')
  renderHook(() => useTelaAcesa(true))
  await new Promise((r) => setTimeout(r, 10))
})

/** Uma tela acesa como a do Safari: avisa quando o sistema solta o pedido. */
function travas() {
  const feitas: (EventTarget & { released: boolean; release: () => Promise<void> })[] = []
  const request = vi.fn(async () => {
    const t = Object.assign(new EventTarget(), {
      released: false,
      release: async () => {
        t.released = true
        t.dispatchEvent(new Event('release'))
      },
    })
    feitas.push(t)
    return t
  })
  definir('wakeLock', { request })
  return { feitas, request }
}
const visivel = (valor: 'visible' | 'hidden') => Object.defineProperty(document, 'visibilityState', { value: valor, configurable: true })

test('a tela acesa conta quando foi negada, e volta a tentar quando o app volta à frente', async () => {
  const { useTelaAcesa } = await import('./telaAcesa')
  definir('wakeLock', { request: vi.fn().mockRejectedValue(new Error('bateria fraca')) })
  const { result } = renderHook(() => useTelaAcesa(true))
  await waitFor(() => expect(result.current).toBe('negada'))
  travas()
  voltar()
  await waitFor(() => expect(result.current).toBe('acesa'))
})

test('a tela acesa conta quando o sistema a derruba com o app na frente', async () => {
  const { useTelaAcesa } = await import('./telaAcesa')
  const { feitas } = travas()
  const { result } = renderHook(() => useTelaAcesa(true))
  await waitFor(() => expect(result.current).toBe('acesa'))
  await act(() => feitas[0]!.release())
  expect(result.current).toBe('caiu')
  voltar()
  await waitFor(() => expect(result.current).toBe('acesa'))
})

test('sair do app ou refazer o pedido não conta como queda', async () => {
  const { useTelaAcesa } = await import('./telaAcesa')
  const { feitas, request } = travas()
  const vistos: string[] = []
  renderHook(() => vistos.push(useTelaAcesa(true)))
  await waitFor(() => expect(vistos.at(-1)).toBe('acesa'))
  try {
    visivel('hidden')
    await act(() => feitas[0]!.release())
  } finally {
    visivel('visible')
  }
  voltar()
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2))
  voltar() // ainda acesa: o pedido novo substitui o velho
  await waitFor(() => expect(request).toHaveBeenCalledTimes(3))
  await waitFor(() => expect(vistos.at(-1)).toBe('acesa'))
  expect(vistos).not.toContain('caiu')
})

test('sem suporte e desligada têm nome próprio', async () => {
  const { useTelaAcesa } = await import('./telaAcesa')
  expect(renderHook(() => useTelaAcesa(true)).result.current).toBe('sem-suporte')
  expect(renderHook(() => useTelaAcesa(false)).result.current).toBe('desligada')
})

test('o relógio se acerta sozinho ao voltar para o app', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(1000)
  const { useAgora } = await import('./relogio')
  const { result } = renderHook(() => useAgora())
  expect(result.current).toBe(1000)
  vi.setSystemTime(91_000) // tela bloqueada: nenhum timer rodou
  voltar()
  expect(result.current).toBe(91_000)
  act(() => void vi.advanceTimersByTime(1000))
  expect(result.current).toBeGreaterThan(91_500)
})
