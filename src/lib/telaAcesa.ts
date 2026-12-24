import { useEffect, useState } from 'react'

export type EstadoDaTela = 'desligada' | 'pedindo' | 'acesa' | 'negada' | 'caiu' | 'sem-suporte'

/** Mantém a tela acesa. O iOS solta o pedido ao sair do app, então é preciso refazer ao voltar. */
export function useTelaAcesa(ativa: boolean): EstadoDaTela {
  const [estado, setEstado] = useState<EstadoDaTela>('pedindo')
  const suporte = 'wakeLock' in navigator && !!navigator.wakeLock
  useEffect(() => {
    if (!ativa || !suporte) return
    let trava: WakeLockSentinel | null = null
    let encerrado = false
    const pedir = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const nova = await navigator.wakeLock.request('screen')
        if (encerrado) return void nova.release().catch(() => {})
        const velha = trava
        trava = nova
        nova.addEventListener?.('release', () => {
          // Ao sair do app o iOS sempre solta: queda é só com o app na frente.
          if (!encerrado && trava === nova && document.visibilityState === 'visible') setEstado('caiu')
        })
        void velha?.release().catch(() => {})
        setEstado('acesa')
      } catch {
        // Bateria fraca, por exemplo: o app segue, e a tela apaga no tempo normal.
        if (!encerrado && document.visibilityState === 'visible') setEstado('negada')
      }
    }
    void pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => {
      encerrado = true
      document.removeEventListener('visibilitychange', pedir)
      void trava?.release().catch(() => {})
      setEstado('pedindo')
    }
  }, [ativa, suporte])
  if (!ativa) return 'desligada'
  return suporte ? estado : 'sem-suporte'
}
