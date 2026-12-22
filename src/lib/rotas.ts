import { useMemo, useSyncExternalStore } from 'react'

export const ABAS = ['hoje', 'treino', 'dieta', 'progresso', 'coach'] as const
export type Aba = (typeof ABAS)[number]
export type Rota = {
  tela: Aba | 'ajustes'
  /** O que vem depois da tela, como "outro-dia" em #/treino/outro-dia. */
  sub: string | null
}

const TELAS = [...ABAS, 'ajustes'] as const

/** Endereço vazio ou desconhecido leva para Hoje. */
export function rotaDoHash(hash: string): Rota {
  const [nome, ...resto] = hash.replace(/^#\//, '').split('/').filter(Boolean)
  const tela = TELAS.find((t) => t === nome)
  return tela ? { tela, sub: resto.join('/') || null } : { tela: 'hoje', sub: null }
}

function assinar(aoMudar: () => void) {
  window.addEventListener('hashchange', aoMudar)
  return () => window.removeEventListener('hashchange', aoMudar)
}

export function useRota(): Rota {
  const hash = useSyncExternalStore(assinar, () => window.location.hash)
  return useMemo(() => rotaDoHash(hash), [hash])
}
