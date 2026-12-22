import { afterEach, expect, test, vi } from 'vitest'
import { observarAtualizacao } from './atualizacao'

function mudarVisibilidade(estado: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(estado)
  document.dispatchEvent(new Event('visibilitychange'))
}

afterEach(() => vi.restoreAllMocks())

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
