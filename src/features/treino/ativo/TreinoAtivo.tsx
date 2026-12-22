import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown, Ellipsis } from 'lucide-react'
import { useState } from 'react'
import { Aviso } from '../../../components/controles'
import { Painel } from '../../../components/Painel'
import { banco } from '../../../db/banco'
import { mudarSessao } from '../../../db/sessao'
import type { Perfil, TreinoFeito } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { cronometro } from '../../../lib/datas'
import { useAgora } from '../../../lib/relogio'
import { prepararSom } from '../../../lib/som'
import { preencher, validas, vezesAnteriores } from '../cargas'
import * as S from '../sessao'
import { ComoFazer } from './ComoFazer'
import { FormSerie } from './FormSerie'
import { Opcoes } from './Opcoes'
import { PassoDescanso } from './PassoDescanso'
import { PassoSerie, serieDeAquecimento } from './PassoSerie'
import { Resumo } from './Resumo'

function Relogio({ inicio }: { inicio: string }) {
  const segundos = (useAgora() - Date.parse(inicio)) / 1000
  return (
    <p aria-label="Tempo de treino" className="text-[19px] font-semibold text-texto-2 tabular-nums">
      {cronometro(segundos)}
    </p>
  )
}

/** Um trecho por exercício, que enche a cada série. */
function Andamento({ sessao }: { sessao: S.Sessao }) {
  return (
    <div aria-hidden className="flex gap-1">
      {sessao.itens.map((item, i) => {
        const feito = Math.min(1, validas(item).length / Math.max(1, item.series + (item.extras ?? 0)))
        return (
          <span key={i} className={`h-1.5 flex-1 overflow-hidden rounded-full bg-controle ${item.pulado ? 'opacity-50' : ''}`}>
            <span className="block h-full rounded-full bg-acento transition-[width] duration-300" style={{ width: `${feito * 100}%` }} />
          </span>
        )
      })}
    </div>
  )
}

/** Vence sozinho: quando o descanso acaba, a tela passa para a próxima série. */
function Passo(props: { sessao: S.Sessao; feitos: TreinoFeito[]; ocupado: boolean; mudar: (f: (s: S.Sessao) => S.Sessao) => void; aoVerComo: () => void }) {
  const { sessao, feitos, ocupado, mudar, aoVerComo } = props
  const agora = useAgora()
  const onde = S.posicao(sessao)!
  const anteriores = (id: string) => vezesAnteriores(feitos, id)
  if (sessao.descanso && agora < Date.parse(sessao.descanso.fim)) {
    return <PassoDescanso sessao={sessao} onde={onde} anteriores={anteriores} ocupado={ocupado} mudar={mudar} />
  }
  return (
    <PassoSerie
      sessao={sessao}
      onde={onde}
      anteriores={anteriores(onde.item.exercicio)}
      ocupado={ocupado}
      aoVerComo={aoVerComo}
      aoCancelarAquecimento={() => mudar(S.cancelarAquecimento)}
      aoConcluir={() => {
        prepararSom()
        const quando = new Date()
        mudar((s) => S.concluir(s, quando))
      }}
    />
  )
}

export function TreinoAtivo({ perfil, sessao, comBipe }: { perfil: Perfil; sessao: S.Sessao; comBipe: boolean }) {
  const [opcoes, setOpcoes] = useState(false)
  const [como, setComo] = useState(false)
  const passo = useAcao()
  const confirmacao = useAcao()
  const feitos = useLiveQuery(() => banco.treinosFeitos.toArray())
  const onde = S.posicao(sessao)
  if (!feitos) return null

  const mudar = (f: (s: S.Sessao) => S.Sessao) => void passo.executar(() => mudarSessao(f))
  const anteriores = onde ? vezesAnteriores(feitos, onde.item.exercicio) : []

  return (
    <main
      // Altura fixa durante as séries: se o texto crescer, a foto encolhe e o botão continua na tela.
      className={`mx-auto flex max-w-xl flex-col px-4 pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+16px)] ${
        onde ? 'h-dvh' : 'min-h-dvh'
      }`}
    >
      <header className="flex h-14 shrink-0 items-center justify-between">
        <a href="#/hoje" aria-label="Voltar às abas" className="-ml-2 grid size-14 place-items-center text-texto-2">
          <ChevronDown aria-hidden size={32} />
        </a>
        <Relogio inicio={sessao.inicio} />
        <button
          type="button"
          aria-label="Opções"
          onClick={() => {
            prepararSom()
            setOpcoes(true)
          }}
          className="-mr-2 grid size-14 place-items-center text-texto-2"
        >
          <Ellipsis aria-hidden size={32} />
        </button>
      </header>
      <div className="mb-3">
        <Andamento sessao={sessao} />
      </div>
      {onde ? <Passo sessao={sessao} feitos={feitos} ocupado={passo.ocupado} mudar={mudar} aoVerComo={() => setComo(true)} /> : <Resumo sessao={sessao} feitos={feitos} />}
      {passo.erro && (
        <div className="mt-3">
          <Aviso>{passo.erro}</Aviso>
        </div>
      )}
      {onde && sessao.concluindo && (
        <Painel
          titulo={sessao.aquecendo ? 'Aquecimento' : `Série ${onde.numero} de ${onde.total}`}
          aoFechar={() => void confirmacao.executar(() => mudarSessao(S.cancelarConclusao))}
        >
          <FormSerie
            // Uma série por formulário: a próxima começa com os valores dela.
            key={sessao.concluindo}
            item={onde.item}
            inicial={sessao.aquecendo ? serieDeAquecimento(onde.item, anteriores) : preencher(onde.item, anteriores)}
            perguntar={!sessao.aquecendo}
            acao="Confirmar"
            ocupado={confirmacao.ocupado}
            erro={confirmacao.erro}
            aoSalvar={(serie) => {
              prepararSom()
              void confirmacao.executar(() => mudarSessao((s) => S.registrar(s, serie)))
            }}
          />
        </Painel>
      )}
      {como && onde && (
        <Painel titulo="Como fazer" aoFechar={() => setComo(false)}>
          <ComoFazer key={onde.item.exercicio} exercicio={onde.item.exercicio} nome={onde.item.nome} />
        </Painel>
      )}
      {opcoes && <Opcoes sessao={sessao} perfil={perfil} comBipe={comBipe} aoFechar={() => setOpcoes(false)} />}
    </main>
  )
}
