import { configure } from '@testing-library/react'
import 'fake-indexeddb/auto'
import { useEffect } from 'react'
import { vi } from 'vitest'

/** O que cada teste pode trocar com `vi.stubGlobal`. */
type Dubles = { versaoNova?: boolean; registroSW?: ServiceWorkerRegistration; aoAtualizar?: () => void }
const dubles = globalThis as Dubles

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: ({ onRegisteredSW }: { onRegisteredSW?: (url: string, r?: ServiceWorkerRegistration) => void } = {}) => {
    useEffect(() => {
      if (dubles.registroSW) onRegisteredSW?.('sw.js', dubles.registroSW)
    }, [])
    return { needRefresh: [dubles.versaoNova ?? false, () => {}], updateServiceWorker: async () => dubles.aoAtualizar?.() }
  },
}))

// O tempo que uma tela tem para aparecer, com a máquina ocupada pelas simulações.
configure({ asyncUtilTimeout: 15_000 })
