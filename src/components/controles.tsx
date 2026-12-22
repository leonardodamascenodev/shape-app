import { Check } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'

/** Ação principal da tela: no máximo uma por vez. */
export function BotaoPrincipal({ className = '', ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className={`min-h-14 w-full rounded-2xl bg-acento px-5 text-[20px] font-bold text-white transition-transform active:scale-[0.98] ${className}`}
    />
  )
}

export function BotaoSecundario({ className = '', ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className={`min-h-12 rounded-xl bg-controle px-4 text-[17px] font-semibold transition-transform active:scale-95 ${className}`}
    />
  )
}

export function BotaoTexto({ className = '', ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className={`min-h-12 px-2 text-[17px] font-medium text-acento-texto active:opacity-60 ${className}`}
    />
  )
}

export function Aviso({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-[16px] leading-snug font-medium text-erro">
      {children}
    </p>
  )
}

export function Cartao({ className = '', ...props }: ComponentProps<'section'>) {
  return <section {...props} className={`rounded-[20px] bg-superficie p-5 ${className}`} />
}

type PropsOpcao = { ativa: boolean; desativada?: boolean; aoTocar: () => void; children: ReactNode }

export function Opcao({ ativa, desativada, aoTocar, children }: PropsOpcao) {
  return (
    <button
      type="button"
      aria-pressed={ativa}
      disabled={desativada}
      onClick={aoTocar}
      className={`flex min-h-16 w-full items-center gap-4 rounded-2xl bg-superficie px-5 py-3 text-left ring-inset transition-transform active:scale-[0.98] disabled:opacity-50 ${
        ativa ? 'ring-3 ring-acento' : 'ring-1 ring-linha'
      }`}
    >
      <span className="flex-1">{children}</span>
      <Check aria-hidden size={24} strokeWidth={3} className={ativa ? 'text-acento-texto' : 'invisible'} />
    </button>
  )
}
