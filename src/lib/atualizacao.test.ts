import { afterEach, expect, test, vi } from 'vitest'
import { observarAtualizacao, procurarVersao, recarregarAoTrocar, VERSAO, type Busca } from './atualizacao'

function mudarVisibilidade(estado: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(estado)
  document.dispatchEvent(new Event('visibilitychange'))
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

test('procura versão nova ao voltar para o app, não ao sair', () => {
  const update = vi.fn().mockResolvedValue(undefined)
  const parar = observarAtualizacao({ update })
  mudarVisibilidade('hidden')
  expect(update).not.toHaveBeenCalled()
  mudarVisibilidade('visible')
  expect(update).toHaveBeenCalledTimes(1)
  parar()
})

// O Vitest reprova a execução se sobrar uma promessa rejeitada sem tratamento.
test('ficar sem internet não gera erro', async () => {
  const update = vi.fn().mockRejectedValue(new TypeError('offline'))
  const parar = observarAtualizacao({ update })
  mudarVisibilidade('visible')
  await new Promise((r) => setTimeout(r))
  expect(update).toHaveBeenCalledTimes(1)
  parar()
})

test('para de procurar depois da limpeza', () => {
  const update = vi.fn().mockResolvedValue(undefined)
  observarAtualizacao({ update })()
  mudarVisibilidade('visible')
  expect(update).not.toHaveBeenCalled()
})

// Procurar offline faz o iOS mostrar "Desative o modo avião para acessar dados".
test('não procura versão nova sem internet', () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  const update = vi.fn().mockResolvedValue(undefined)
  const parar = observarAtualizacao({ update })
  mudarVisibilidade('visible')
  expect(update).not.toHaveBeenCalled()
  parar()
})

/** Um registro falso; `achar` faz a busca encontrar uma versão nova. */
function registroFalso(update: () => Promise<unknown> = async () => {}) {
  const nova = Object.assign(new EventTarget(), { state: 'installing' })
  const registro = { installing: null as unknown, waiting: null as unknown, update: vi.fn(update) }
  const mudar = (state: string) => {
    nova.state = state
    nova.dispatchEvent(new Event('statechange'))
  }
  return { registro: registro as unknown as ServiceWorkerRegistration, achar: () => Object.assign(registro, { installing: nova }), mudar }
}
async function procurar(registro: ServiceWorkerRegistration | undefined) {
  const passos: Busca[] = []
  await procurarVersao(registro, (b) => passos.push(b))
  return passos
}

test('a versão é a data e a hora da publicação, no fuso do aparelho', () => {
  expect(VERSAO).toBe('07/01/2026 às 19h05')
})

test('sem versão nova, diz que já está na mais nova', async () => {
  expect(await procurar(registroFalso().registro)).toEqual(['procurando', 'mais-nova'])
})

test('versão nova: baixando; se o download quebra, avisa', async () => {
  const f = registroFalso(async () => f.achar())
  const passos = await procurar(f.registro)
  expect(passos).toEqual(['procurando', 'baixando'])
  f.mudar('installed')
  expect(passos).toHaveLength(2)
  f.mudar('redundant')
  expect(passos.at(-1)).toBe('falhou')
})

test('o navegador avisa da versão nova um pouco depois da busca', async () => {
  const f = registroFalso(async () => void setTimeout(f.achar, 100))
  expect(await procurar(f.registro)).toEqual(['procurando', 'baixando'])
})

test('sem internet: modo avião nem procura; Wi-Fi sem internet falha na busca', async () => {
  const f = registroFalso(() => Promise.reject(new TypeError('offline')))
  expect(await procurar(f.registro)).toEqual(['procurando', 'sem-internet'])
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  expect(await procurar(f.registro)).toEqual(['sem-internet'])
  expect(f.registro.update).toHaveBeenCalledTimes(1)
})

test('sinal ruim não deixa "Procurando…" para sempre', async () => {
  vi.useFakeTimers()
  const passos = procurar(registroFalso(() => new Promise(() => {})).registro)
  await vi.advanceTimersByTimeAsync(20_000)
  expect(await passos).toEqual(['procurando', 'sem-internet'])
})

test('sem service worker, não finge que está atualizado', async () => {
  expect(await procurar(undefined)).toEqual(['falhou'])
})

/** Uma versão baixada, à espera do toque. */
function versaoEsperando() {
  const nova = Object.assign(new EventTarget(), { state: 'installed' })
  const mudar = (state: string) => {
    nova.state = state
    nova.dispatchEvent(new Event('statechange'))
  }
  return { registro: { waiting: nova } as unknown as ServiceWorkerRegistration, mudar }
}

test('na primeira abertura, a versão nova assume sozinha e ninguém avisa: o toque recarrega na hora', () => {
  const recarregar = vi.fn()
  recarregarAoTrocar({ waiting: null } as ServiceWorkerRegistration, null, recarregar)
  expect(recarregar).toHaveBeenCalledTimes(1)
})

test('na primeira abertura, com outra aba segurando a troca, recarrega quando a versão nova assume', () => {
  const recarregar = vi.fn()
  const { registro, mudar } = versaoEsperando()
  recarregarAoTrocar(registro, null, recarregar)
  mudar('activating')
  expect(recarregar).not.toHaveBeenCalled()
  mudar('activated')
  expect(recarregar).toHaveBeenCalledTimes(1)
})

test('nas outras aberturas, quem recarrega é o aviso do navegador', () => {
  const recarregar = vi.fn()
  const { registro, mudar } = versaoEsperando()
  recarregarAoTrocar(registro, {} as ServiceWorker, recarregar)
  mudar('activated')
  expect(recarregar).not.toHaveBeenCalled()
})
