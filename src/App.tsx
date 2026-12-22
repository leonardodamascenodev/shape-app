import { useLiveQuery } from 'dexie-react-hooks'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { useEffect, useLayoutEffect, useState, type ComponentType, type CSSProperties } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { AvisoAtualizacao } from './components/AvisoAtualizacao'
import { BarraAbas } from './components/BarraAbas'
import { ProtecaoErro, TelaErro } from './components/TelaErro'
import { banco } from './db/banco'
import { revisarFichas } from './db/revisao'
import type { Perfil } from './db/tipos'
import { TelaAjustes } from './features/ajustes/TelaAjustes'
import { TelaCoach } from './features/coach/TelaCoach'
import { TelaDieta } from './features/dieta/TelaDieta'
import { TelaHoje } from './features/hoje/TelaHoje'
import { PortaInstalacao } from './features/instalar/PortaInstalacao'
import { Onboarding } from './features/onboarding/Onboarding'
import { TelaProgresso } from './features/progresso/TelaProgresso'
import { AlertaDescanso } from './features/treino/ativo/AlertaDescanso'
import { FaixaAtivo } from './features/treino/ativo/FaixaAtivo'
import { TreinoAtivo } from './features/treino/ativo/TreinoAtivo'
import { parada, type Sessao } from './features/treino/sessao'
import { TelaTreino } from './features/treino/TelaTreino'
import { observarAtualizacao } from './lib/atualizacao'
import { useRota, type Rota } from './lib/rotas'
import { estaInstalado } from './lib/standalone'
import { useTelaAcesa } from './lib/telaAcesa'

const telas: Record<Rota['tela'], ComponentType<{ perfil: Perfil; sub: string | null }>> = {
  hoje: TelaHoje,
  treino: TelaTreino,
  dieta: TelaDieta,
  progresso: TelaProgresso,
  coach: TelaCoach,
  ajustes: TelaAjustes,
}

/** Depois de 3 horas sem registro, o treino para de conduzir o app e vira uma pergunta em Hoje. */
function useViva(sessao: Sessao | undefined): boolean {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const ler = () => setAgora(Date.now())
    document.addEventListener('visibilitychange', ler)
    return () => document.removeEventListener('visibilitychange', ler)
  }, [])
  return sessao !== undefined && !parada(sessao, agora)
}

function Abas({ perfil, sessao, comBipe }: { perfil: Perfil; sessao: Sessao | undefined; comBipe: boolean }) {
  const { tela, sub } = useRota()
  const viva = useViva(sessao)
  const noAtivo = tela === 'treino' && sub === 'ativo'
  useTelaAcesa(viva)
  // Iniciar, continuar ou reabrir o app no meio do treino: tudo leva à mesma tela.
  useLayoutEffect(() => {
    if (viva) window.location.hash = '#/treino/ativo'
  }, [viva])
  useLayoutEffect(() => {
    if (noAtivo && !viva) window.location.replace('#/hoje')
  }, [noAtivo, viva])
  const Tela = telas[tela]
  useLayoutEffect(() => {
    // Com chaves: scrollTo pode devolver uma Promise, e o React a chamaria como limpeza.
    window.scrollTo(0, 0)
  }, [tela, sub])

  const alerta = viva && sessao && <AlertaDescanso sessao={sessao} comBipe={comBipe} />
  if (noAtivo) {
    return viva && sessao ? (
      <>
        <TreinoAtivo perfil={perfil} sessao={sessao} comBipe={comBipe} />
        {alerta}
      </>
    ) : null
  }
  return (
    <div style={(viva ? { '--altura-faixa': '80px' } : {}) as CSSProperties}>
      <Tela perfil={perfil} sub={sub} />
      {viva && sessao && <FaixaAtivo sessao={sessao} />}
      <BarraAbas ativa={tela === 'ajustes' ? 'hoje' : tela} />
      {alerta}
    </div>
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

type PropsConteudo = {
  perfil: ReturnType<typeof usePerfil>
  treino: { sessao: Sessao | undefined; comBipe: boolean } | undefined
  aoResponder: (r: boolean) => void
}

function Conteudo({ perfil, treino, aoResponder }: PropsConteudo) {
  if (perfil === undefined || (perfil && perfil !== 'erro' && !treino)) return null
  if (perfil === 'erro') return <TelaErro />
  return perfil ? (
    <ProtecaoErro>
      <Abas perfil={perfil} {...treino!} />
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
  const treino = useLiveQuery(async () => {
    const [sessao, config] = await Promise.all([banco.emAndamento.get('eu'), banco.config.get('eu')])
    return { sessao, comBipe: config?.bipe !== false }
  })
  const {
    needRefresh: [temVersaoNova],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_url, r) => setRegistro(r) })

  useEffect(() => (registro ? observarAtualizacao(registro) : undefined), [registro])

  useEffect(() => {
    // Pede ao iOS para não apagar os dados quando faltar espaço. Pode recusar.
    navigator.storage?.persist?.().catch(() => {})
    // Se falhar, nada mudou: a próxima abertura tenta de novo.
    revisarFichas().catch(() => {})
  }, [])

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        {/* O relógio do iPhone é sempre branco: precisa de fundo escuro nos dois temas. */}
        <div aria-hidden className="fixed inset-x-0 top-0 z-30 h-[env(safe-area-inset-top)] bg-black" />
        <PortaInstalacao instalado={estaInstalado()}>
          <Conteudo perfil={perfil} treino={treino} aoResponder={setRespondendo} />
        </PortaInstalacao>
        <AvisoAtualizacao
          visivel={temVersaoNova && !respondendo && !treino?.sessao}
          noTopo={perfil === null}
          aoAtualizar={() => void updateServiceWorker()}
        />
      </MotionConfig>
    </LazyMotion>
  )
}
