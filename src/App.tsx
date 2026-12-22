import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { useEffect, useLayoutEffect, useState, type ComponentType } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { AvisoAtualizacao } from './components/AvisoAtualizacao'
import { BarraAbas } from './components/BarraAbas'
import { TelaCoach } from './features/coach/TelaCoach'
import { TelaDieta } from './features/dieta/TelaDieta'
import { TelaHoje } from './features/hoje/TelaHoje'
import { PortaInstalacao } from './features/instalar/PortaInstalacao'
import { TelaProgresso } from './features/progresso/TelaProgresso'
import { TelaTreino } from './features/treino/TelaTreino'
import { observarAtualizacao } from './lib/atualizacao'
import { useAba, type Aba } from './lib/rotas'
import { estaInstalado } from './lib/standalone'

const telas: Record<Aba, ComponentType> = {
  hoje: TelaHoje,
  treino: TelaTreino,
  dieta: TelaDieta,
  progresso: TelaProgresso,
  coach: TelaCoach,
}

function Abas() {
  const aba = useAba()
  const Tela = telas[aba]
  useLayoutEffect(() => {
    // Com chaves: scrollTo pode devolver uma Promise, e o React a chamaria como limpeza.
    window.scrollTo(0, 0)
  }, [aba])

  return (
    <>
      <Tela />
      <BarraAbas ativa={aba} />
    </>
  )
}

export function App() {
  const [registro, setRegistro] = useState<ServiceWorkerRegistration>()
  const {
    needRefresh: [temVersaoNova],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_url, r) => setRegistro(r) })

  useEffect(() => (registro ? observarAtualizacao(registro) : undefined), [registro])

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        {/* O relógio do iPhone é sempre branco: precisa de fundo escuro nos dois temas. */}
        <div aria-hidden className="fixed inset-x-0 top-0 z-30 h-[env(safe-area-inset-top)] bg-black" />
        <PortaInstalacao instalado={estaInstalado()}>
          <Abas />
        </PortaInstalacao>
        <AvisoAtualizacao visivel={temVersaoNova} aoAtualizar={() => void updateServiceWorker()} />
      </MotionConfig>
    </LazyMotion>
  )
}
