import { useRef, type MouseEvent } from 'react'

const PAUSA_MS = 700

/**
 * Marcar o treino ou a refeição encolhe o card e põe outros botões sob o mesmo dedo. Sem esta
 * pausa, o segundo toque de um toque duplo desfaria o treino, somaria água ou marcaria a próxima refeição.
 */
export function usePausa() {
  const ultima = useRef(-Infinity)
  return {
    pausar: () => {
      ultima.current = Date.now()
    },
    segurar: (e: MouseEvent) => {
      if (Math.abs(Date.now() - ultima.current) < PAUSA_MS) {
        e.preventDefault()
        e.stopPropagation()
      }
    },
  }
}
