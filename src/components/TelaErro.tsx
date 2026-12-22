import { Component, type ReactNode } from 'react'
import { BotaoPrincipal } from './controles'

export function TelaErro() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6">
      <h1 className="text-[34px] leading-[1.1] font-bold tracking-tight text-balance">
        O Shape não conseguiu abrir seus dados
      </h1>
      <p className="mt-4 mb-8 text-[17px] leading-snug text-texto-2">
        Feche o app, confira se o iPhone tem espaço livre e abra de novo. No navegador, a aba anônima pode bloquear o
        armazenamento.
      </p>
      <BotaoPrincipal onClick={() => window.location.reload()}>Tentar de novo</BotaoPrincipal>
    </main>
  )
}

/** Uma leitura que falha no meio do uso mostra a explicação, e não uma tela vazia. */
export class ProtecaoErro extends Component<{ children: ReactNode }, { falhou: boolean }> {
  state = { falhou: false }

  static getDerivedStateFromError() {
    return { falhou: true }
  }

  render() {
    return this.state.falhou ? <TelaErro /> : this.props.children
  }
}
