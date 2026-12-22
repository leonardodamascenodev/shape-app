import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { AvisoAtualizacao } from './components/AvisoAtualizacao'
import { observarAtualizacao } from './lib/atualizacao'
import { estaInstalado } from './lib/standalone'

export function App() {
  const [registro, setRegistro] = useState<ServiceWorkerRegistration>()
  const {
    needRefresh: [temVersaoNova],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_url, r) => setRegistro(r) })

  useEffect(() => (registro ? observarAtualizacao(registro) : undefined), [registro])

  return (
    <main className="flex min-h-dvh flex-col justify-center px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <h1 className="text-5xl font-bold tracking-tight">Shape</h1>
      {estaInstalado() ? (
        <p className="mt-4 text-lg text-neutral-300">Instalado. O app está rodando pelo ícone.</p>
      ) : (
        <p className="mt-4 text-lg text-neutral-300">
          Aberto no navegador. Para instalar no iPhone, abra no Safari, toque em Compartilhar e depois em “Adicionar à
          Tela de Início”.
        </p>
      )}
      <AvisoAtualizacao visivel={temVersaoNova} aoAtualizar={() => void updateServiceWorker()} />
    </main>
  )
}
