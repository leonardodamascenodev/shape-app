import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown, Ellipsis } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Aviso } from '../../../components/controles'
import { Painel } from '../../../components/Painel'
import { banco } from '../../../db/banco'
import { marcarVisto } from '../../../db/acoes'
import { mudarSessao } from '../../../db/sessao'
import type { Guiado, Perfil, TreinoFeito } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { cronometro } from '../../../lib/datas'
import { useAgora } from '../../../lib/relogio'
import { prepararSom } from '../../../lib/som'
import { preencher, serieDeAquecimento, validas, vezesAnteriores } from '../cargas'
import { info } from '../exercicios'
import { GUIA } from '../guia'
import { PREPARO } from '../preparo'
import * as S from '../sessao'
import { ComoFazer, type Passo as PassoDoGuia } from './ComoFazer'
import { FormSerie } from './FormSerie'
import { Opcoes } from './Opcoes'
import { PassoDescanso } from './PassoDescanso'
import { PassoSerie } from './PassoSerie'
import { PainelRegulagem } from './Regulagem'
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
type PropsPasso = {
  sessao: S.Sessao
  feitos: TreinoFeito[]
  guias: Guiado[]
  ocupado: boolean
  /** Outro painel aberto: o guia espera. */
  coberto: boolean
  mudar: (f: (s: S.Sessao) => S.Sessao) => void
  aoEstrear: (exercicio: string) => void
  /** Começou a registrar: o guia não abre mais por cima. */
  aoComecar: (exercicio: string) => void
  aoVerComo: () => void
  aoAnotar: (exercicio: string) => void
}

function Passo({ sessao, feitos, guias, ocupado, coberto, mudar, aoEstrear, aoComecar, aoVerComo, aoAnotar }: PropsPasso) {
  const agora = useAgora()
  const onde = S.posicao(sessao)!
  const anteriores = (id: string) => vezesAnteriores(feitos, id)
  const { exercicio, feitas } = onde.item
  const guiado = (id: string) => guias.find((g) => g.exercicio === id)
  const novo = !!GUIA[exercicio] && !guiado(exercicio)?.visto
  // Quem já registrou uma série não é interrompido: só o botão fica em destaque.
  const estreia = novo && !coberto && !feitas.length && !anteriores(exercicio).length
  const estrear = useCallback(() => aoEstrear(exercicio), [aoEstrear, exercicio])
  if (sessao.descanso && agora < Date.parse(sessao.descanso.fim)) {
    return <PassoDescanso sessao={sessao} onde={onde} anteriores={anteriores} ocupado={ocupado} semRegulagem={(id) => !!PREPARO[id]?.regulagem && !guiado(id)?.regulagem} aoAnotar={aoAnotar} mudar={mudar} />
  }
  return (
    <PassoSerie
      sessao={sessao}
      onde={onde}
      anteriores={anteriores(exercicio)}
      ocupado={ocupado}
      novo={novo}
      aoEstrear={estreia ? estrear : undefined}
      regulagem={PREPARO[exercicio]?.regulagem ? { texto: guiado(exercicio)?.regulagem, aoAnotar: () => aoAnotar(exercicio) } : undefined}
      aoVerComo={aoVerComo}
      aoCancelarAquecimento={() => mudar(S.cancelarAquecimento)}
      aoConcluir={() => {
        aoComecar(exercicio)
        prepararSom()
        const quando = new Date()
        mudar((s) => S.concluir(s, quando))
      }}
    />
  )
}

export function TreinoAtivo({ perfil, sessao, comBipe }: { perfil: Perfil; sessao: S.Sessao; comBipe: boolean }) {
  const [opcoes, setOpcoes] = useState(false)
  const [como, setComo] = useState<{ exercicio: string; comecaEm: PassoDoGuia } | null>(null)
  const [anotando, setAnotando] = useState<string | null>(null)
  // Se gravar o "visto" falhar, o guia não volta a abrir enquanto a tela estiver aberta.
  const estreados = useRef(new Set<string>())
  const passo = useAcao()
  const confirmacao = useAcao()
  const feitos = useLiveQuery(() => banco.treinosFeitos.toArray())
  const guias = useLiveQuery(() => banco.guias.toArray())
  const estrear = useCallback((exercicio: string) => {
    if (estreados.current.has(exercicio)) return
    estreados.current.add(exercicio)
    setComo({ exercicio, comecaEm: 'Ajuste' })
  }, [])
  const onde = S.posicao(sessao)
  if (!feitos || !guias) return null

  const guiado = (id: string) => guias.find((g) => g.exercicio === id)
  const verComo = () => {
    if (!onde) return
    const { exercicio } = onde.item
    setOpcoes(false)
    setComo({ exercicio, comecaEm: guiado(exercicio)?.visto ? 'Movimento' : 'Ajuste' })
  }
  const fecharComo = () => {
    if (!como) return
    estreados.current.add(como.exercicio)
    marcarVisto(como.exercicio).catch(() => {})
    setComo(null)
  }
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
      {onde ? (
        <Passo
          sessao={sessao}
          feitos={feitos}
          guias={guias}
          ocupado={passo.ocupado}
          coberto={opcoes || !!como || !!anotando || !!sessao.concluindo}
          mudar={mudar}
          aoEstrear={estrear}
          aoComecar={(id) => void estreados.current.add(id)}
          aoVerComo={verComo}
          aoAnotar={setAnotando}
        />
      ) : <Resumo sessao={sessao} feitos={feitos} />}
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
      {como && (
        <Painel titulo={info(como.exercicio).nome} aoFechar={fecharComo}>
          <ComoFazer
            key={como.exercicio}
            exercicio={como.exercicio}
            nome={info(como.exercicio).nome}
            limitacoes={perfil.limitacoes}
            regulagem={guiado(como.exercicio)?.regulagem}
            comecaEm={como.comecaEm}
            aoAnotar={() => setAnotando(como.exercicio)}
            aoFechar={fecharComo}
          />
        </Painel>
      )}
      {anotando && (
        <PainelRegulagem exercicio={anotando} nome={info(anotando).nome} texto={guiado(anotando)?.regulagem} aoFechar={() => setAnotando(null)} />
      )}
      {opcoes && <Opcoes sessao={sessao} perfil={perfil} comBipe={comBipe} aoVerComo={verComo} aoFechar={() => setOpcoes(false)} />}
    </main>
  )
}
