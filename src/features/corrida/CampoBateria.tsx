import { useId } from 'react'
import { lerNumero } from '../../lib/numeros'

export function erroDaBateria(texto: string): string | null {
  if (!texto.trim()) return null
  const n = lerNumero(texto)
  return n === null || n > 100 ? 'A bateria vai de 0 a 100.' : null
}

export function CampoBateria({ rotulo, valor, aoMudar }: { rotulo: string; valor: string; aoMudar: (v: string) => void }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="block text-[16px] leading-snug font-medium text-texto-2">
        {rotulo}
      </label>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        maxLength={3}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        className="mt-2 min-h-14 w-full rounded-2xl bg-superficie px-5 text-[20px] font-semibold tabular-nums ring-1 ring-linha outline-none ring-inset focus:ring-3 focus:ring-acento"
      />
    </div>
  )
}
