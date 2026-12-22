import { useSyncExternalStore } from 'react'

function ouvir(mudou: () => void) {
  window.addEventListener('online', mudou)
  window.addEventListener('offline', mudou)
  return () => {
    window.removeEventListener('online', mudou)
    window.removeEventListener('offline', mudou)
  }
}

export const useOnline = (): boolean => useSyncExternalStore(ouvir, () => navigator.onLine)
