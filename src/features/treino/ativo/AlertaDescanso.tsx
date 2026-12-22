import { useEffect, useRef, useState } from 'react'
import { bipe } from '../../../lib/som'
import { useAgora } from '../../../lib/relogio'
import { emTeste, posicao, type Sessao } from '../sessao'

export const DURACAO_MS = 6000
/** Mais atrasado que isso, a tela estava apagada: quem conta é o "acabou há". */
const ATRASO_MAXIMO_MS = 1500

/** Tela laranja e bipe quando o descanso acaba, em qualquer aba. Os toques passam por ele, a não ser que haja um painel ou a pergunta do teste por baixo. */
export function AlertaDescanso({ sessao, comBipe }: { sessao: Sessao; comBipe: boolean }) {
  const agora = useAgora()
  const antes = useRef(agora)
  const [desde, setDesde] = useState<number | null>(null)
  const fim = sessao.descanso ? Date.parse(sessao.descanso.fim) : null

  useEffect(() => {
    const anterior = antes.current
    antes.current = agora
    if (fim === null || anterior >= fim || agora < fim || agora - fim > ATRASO_MAXIMO_MS) return
    if (document.visibilityState !== 'visible') return
    setDesde(fim)
    if (comBipe) bipe()
  }, [agora, fim, comBipe])

  const visivel = desde !== null && desde === fim && agora - desde < DURACAO_MS
  const sobrePainel = visivel && (emTeste(sessao) !== null || !!document.querySelector('[role=dialog], [data-pergunta]'))
  useEffect(() => {
    if (!visivel || sobrePainel) return
    const dispensar = () => setDesde(null)
    window.addEventListener('pointerdown', dispensar)
    return () => window.removeEventListener('pointerdown', dispensar)
  }, [visivel, sobrePainel])

  const onde = posicao(sessao)
  if (!visivel || !onde) return null
  const teste = emTeste(sessao)
  return (
    <div
      role="alert"
      onClick={() => setDesde(null)}
      className={`piscar ${sobrePainel ? '' : 'pointer-events-none'} fixed inset-0 z-50 grid place-items-center bg-acento px-6 text-center text-white`}
    >
      <div>
        <p className="text-[88px] leading-none font-black tracking-tighter">Bora!</p>
        <p className="mt-4 text-[34px] leading-tight font-bold">{onde.item.nome}</p>
        {/* O histórico diz se vem outro teste ou a 1ª série; aqui, só o que é certo. */}
        {teste !== 'testando' && (
          <p className="text-[34px] leading-tight font-bold">{teste ? 'falta responder ao teste' : `série ${onde.numero} de ${onde.total}`}</p>
        )}
      </div>
    </div>
  )
}
