import { useEffect } from 'react'

/** Mantém a tela acesa. O iOS solta o pedido ao sair do app, então é preciso refazer ao voltar. */
export function useTelaAcesa(ativa: boolean): void {
  useEffect(() => {
    if (!ativa || !('wakeLock' in navigator) || !navigator.wakeLock) return
    let trava: WakeLockSentinel | null = null
    let encerrado = false
    const pedir = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const nova = await navigator.wakeLock.request('screen')
        if (encerrado) return void nova.release().catch(() => {})
        void trava?.release().catch(() => {})
        trava = nova
      } catch {
        // Bateria fraca ou aparelho sem suporte: o treino segue, e a tela apaga no tempo normal.
      }
    }
    void pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => {
      encerrado = true
      document.removeEventListener('visibilitychange', pedir)
      void trava?.release().catch(() => {})
    }
  }, [ativa])
}
