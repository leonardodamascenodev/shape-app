import { useSyncExternalStore } from 'react'

export const ABAS = ['hoje', 'treino', 'dieta', 'progresso', 'coach'] as const
export type Aba = (typeof ABAS)[number]

/** Endereço vazio ou desconhecido leva para Hoje. */
export function abaDoHash(hash: string): Aba {
  const nome = hash.replace(/^#\//, '').split('/')[0]
  return ABAS.find((aba) => aba === nome) ?? 'hoje'
}

function assinar(aoMudar: () => void) {
  window.addEventListener('hashchange', aoMudar)
  return () => window.removeEventListener('hashchange', aoMudar)
}

export function useAba(): Aba {
  return useSyncExternalStore(assinar, () => abaDoHash(window.location.hash))
}
