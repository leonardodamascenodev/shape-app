import { BotaoPrincipal } from './controles'

export function TelaErro() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6">
      <h1 className="text-[34px] leading-[1.1] font-bold tracking-tight text-balance">
        O Shape não conseguiu abrir seus dados
      </h1>
      <p className="mt-4 mb-8 text-[17px] leading-snug text-texto-2">
        Eles continuam no aparelho. Feche o app, confira se o iPhone tem espaço livre e abra de novo. No navegador, a aba
        anônima pode bloquear o armazenamento.
      </p>
      <BotaoPrincipal onClick={() => window.location.reload()}>Tentar de novo</BotaoPrincipal>
    </main>
  )
}
