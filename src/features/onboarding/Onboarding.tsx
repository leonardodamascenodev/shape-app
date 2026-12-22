import { ChevronLeft } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Aviso, BotaoPrincipal } from '../../components/controles'
import { concluirOnboarding } from '../../db/acoes'
import { useAcao } from '../../lib/acao'
import { ImportarBackup } from '../ajustes/ImportarBackup'
import { BarraDeAnilhas } from './BarraDeAnilhas'
import { PERGUNTAS } from './perguntas'
import { paraRespostas, rascunhoVazio, revisar, validacao } from './rascunho'
import { Resultado } from './Resultado'

function Abertura({ aoComecar }: { aoComecar: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-6 pt-[calc(env(safe-area-inset-top)+40px)] pb-[calc(env(safe-area-inset-bottom)+20px)]">
      <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" className="size-20 rounded-[18px]" />
      <h1 className="mt-auto text-[44px] leading-[1.05] font-bold tracking-tight text-balance">
        Vamos montar o seu treino
      </h1>
      <p className="mt-4 text-[19px] leading-snug text-texto-2">
        São {PERGUNTAS.length} perguntas rápidas. No fim, você recebe a ficha e as metas do dia, com o motivo de cada número.
        Tudo fica só neste aparelho.
      </p>
      <BotaoPrincipal className="mt-10 mb-3" onClick={aoComecar}>
        Começar
      </BotaoPrincipal>
      <ImportarBackup rotulo="Já tenho um backup" substitui={false} />
    </main>
  )
}

export function Onboarding({ aoResponder }: { aoResponder: (respondendo: boolean) => void }) {
  const [passo, setPasso] = useState(-1)
  const [r, setR] = useState(rascunhoVazio)
  const [falta, setFalta] = useState<string | null>(null)
  const { executar, erro, ocupado } = useAcao()
  const titulo = useRef<HTMLHeadingElement>(null)

  const respondendo = passo >= 0
  useEffect(() => {
    aoResponder(respondendo)
    return () => aoResponder(false)
  }, [respondendo, aoResponder])

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    titulo.current?.focus({ preventScroll: true })
  }, [passo])

  if (!respondendo) return <Abertura aoComecar={() => setPasso(0)} />

  const pergunta = PERGUNTAS[passo]
  const ir = (n: number) => {
    setFalta(null)
    setPasso(n)
  }

  function avancar() {
    if (!pergunta) {
      // O guia abre uma vez, antes da tela Hoje. Se gravar falhar, o endereço volta.
      void executar(async () => {
        window.location.hash = '#/hoje/guia'
        try {
          await concluirOnboarding(paraRespostas(r))
        } catch (erro) {
          window.location.hash = ''
          throw erro
        }
      })
      return
    }
    const problema = validacao[pergunta.campo](r)
    if (problema) return setFalta(problema)
    setR(revisar(r))
    ir(passo + 1)
  }

  const mensagem = falta ?? erro
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        avancar()
      }}
      className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pt-[calc(env(safe-area-inset-top)+8px)]"
    >
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Voltar" onClick={() => ir(passo - 1)} className="-ml-3 grid size-12 place-items-center">
          <ChevronLeft aria-hidden size={28} />
        </button>
        <BarraDeAnilhas feitas={passo} total={PERGUNTAS.length} />
      </div>
      <main className="flex-1 pt-8 pb-6">
        <h1 ref={titulo} tabIndex={-1} className="text-[34px] leading-[1.1] font-bold tracking-tight text-balance outline-none">
          {pergunta ? pergunta.titulo : `Seu plano, ${r.nome.trim()}`}
        </h1>
        {pergunta?.ajuda && <p className="mt-3 text-[17px] leading-snug text-texto-2">{pergunta.ajuda}</p>}
        <div className="mt-8">
          {pergunta ? (
            <pergunta.Resposta
              r={r}
              mudar={(parte) => {
                setFalta(null)
                setR((atual) => ({ ...atual, ...parte }))
              }}
            />
          ) : (
            <Resultado respostas={paraRespostas(r)} />
          )}
        </div>
      </main>
      <div className="sticky bottom-0 bg-fundo pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        {mensagem && (
          <div className="mb-3">
            <Aviso>{mensagem}</Aviso>
          </div>
        )}
        <BotaoPrincipal type="submit" disabled={ocupado}>
          {pergunta ? (pergunta.botao?.(r) ?? 'Continuar') : 'Começar a usar'}
        </BotaoPrincipal>
      </div>
    </form>
  )
}
