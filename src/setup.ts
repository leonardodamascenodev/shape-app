import 'fake-indexeddb/auto'
import { vi } from 'vitest'

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [(globalThis as { versaoNova?: boolean }).versaoNova ?? false, () => {}],
    updateServiceWorker: async () => {},
  }),
}))
