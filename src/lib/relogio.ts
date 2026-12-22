import { useEffect, useState } from 'react'

/**
 * O instante atual, relido 4 vezes por segundo e ao voltar para o app. Quem conta
 * tempo compara com um horário guardado: o iOS congela os timers com a tela apagada.
 */
export function useAgora(): number {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const ler = () => setAgora(Date.now())
    ler()
    const timer = setInterval(ler, 250)
    document.addEventListener('visibilitychange', ler)
    window.addEventListener('pageshow', ler)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', ler)
      window.removeEventListener('pageshow', ler)
    }
  }, [])
  return agora
}
