import { useLiveQuery } from 'dexie-react-hooks'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { useEffect, useLayoutEffect, useState, type ComponentType } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { AvisoAtualizacao } from './components/AvisoAtualizacao'
import { BarraAbas } from './components/BarraAbas'
import { ProtecaoErro, TelaErro } from './components/TelaErro'
import { banco } from './db/banco'
import type { Perfil } from './db/tipos'
import { TelaAjustes } from './features/ajustes/TelaAjustes'
import { TelaCoach } from './features/coach/TelaCoach'
import { TelaDieta } from './features/dieta/TelaDieta'
import { TelaHoje } from './features/hoje/TelaHoje'
import { PortaInstalacao } from './features/instalar/PortaInstalacao'
import { Onboarding } from './features/onboarding/Onboarding'
import { TelaProgresso } from './features/progresso/TelaProgresso'
import { TelaTreino } from './features/treino/TelaTreino'
import { observarAtualizacao } from './lib/atualizacao'
import { useRota, type Rota } from './lib/rotas'
import { estaInstalado } from './lib/standalone'

const telas: Record<Rota['tela'], ComponentType<{ perfil: Perfil; sub: string | null }>> = {
  hoje: TelaHoje,
  treino: TelaTreino,
  dieta: TelaDieta,
  progresso: TelaProgresso,
  coach: TelaCoach,
  ajustes: TelaAjustes,
}

function Abas({ perfil }: { perfil: Perfil }) {
  const { tela, sub } = useRota()
  const Tela = telas[tela]
  useLayoutEffect(() => {
    // Com chaves: scrollTo pode devolver uma Promise, e o React a chamaria como limpeza.
    window.scrollTo(0, 0)
  }, [tela, sub])

  return (
    <>
      <Tela perfil={perfil} sub={sub} />
      <BarraAbas ativa={tela === 'ajustes' ? 'hoje' : tela} />
    </>
  )
}

/** undefined enquanto o banco abre; null quando ainda não há perfil. */
const usePerfil = () =>
  useLiveQuery(() =>
    banco.perfil.get('eu').then(
      (p) => p ?? null,
      () => 'erro' as const,
    ),
  )

function Conteudo({ perfil, aoResponder }: { perfil: ReturnType<typeof usePerfil>; aoResponder: (r: boolean) => void }) {
  if (perfil === undefined) return null
  if (perfil === 'erro') return <TelaErro />
  return perfil ? (
    <ProtecaoErro>
      <Abas perfil={perfil} />
    </ProtecaoErro>
  ) : (
    <Onboarding aoResponder={aoResponder} />
  )
}

export function App() {
  const [registro, setRegistro] = useState<ServiceWorkerRegistration>()
  // Atualizar recarrega o app e apagaria as respostas do onboarding.
  const [respondendo, setRespondendo] = useState(false)
  const perfil = usePerfil()
  const {
    needRefresh: [temVersaoNova],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_url, r) => setRegistro(r) })

  useEffect(() => (registro ? observarAtualizacao(registro) : undefined), [registro])

  useEffect(() => {
    // Pede ao iOS para não apagar os dados quando faltar espaço. Pode recusar.
    navigator.storage?.persist?.().catch(() => {})
  }, [])

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        {/* O relógio do iPhone é sempre branco: precisa de fundo escuro nos dois temas. */}
        <div aria-hidden className="fixed inset-x-0 top-0 z-30 h-[env(safe-area-inset-top)] bg-black" />
        <PortaInstalacao instalado={estaInstalado()}>
          <Conteudo perfil={perfil} aoResponder={setRespondendo} />
        </PortaInstalacao>
        <AvisoAtualizacao
          visivel={temVersaoNova && !respondendo}
          noTopo={perfil === null}
          aoAtualizar={() => void updateServiceWorker()}
        />
      </MotionConfig>
    </LazyMotion>
  )
}
