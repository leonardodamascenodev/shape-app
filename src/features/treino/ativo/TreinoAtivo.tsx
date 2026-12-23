import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown, Ellipsis } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Aviso } from '../../../components/controles'
import { Painel } from '../../../components/Painel'
import { banco } from '../../../db/banco'
import { marcarExplicado, marcarVisto, naoPerguntarTroca, semIntermediario } from '../../../db/acoes'
import { trocarNoTreino } from '../../../db/ficha'
import { mudarSessao } from '../../../db/sessao'
import type { Config, Guiado, Perfil, TreinoFeito } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { cronometro } from '../../../lib/datas'
import { useAgora } from '../../../lib/relogio'
import { prepararSom } from '../../../lib/som'
import { meta, serieDeAquecimento, validas, vezesAnteriores, type ItemSessao, type Regras } from '../cargas'
import { regrasDe } from '../degraus'
import { info } from '../exercicios'
import { GUIA, sugestaoDeTroca } from '../guia'
import { PREPARO } from '../preparo'
import * as S from '../sessao'
import { estadoTeste, revalidar } from '../teste'
import { avisoDeLimitacao } from '../textos'
import { ComoFazer, type Passo as PassoDoGuia } from './ComoFazer'
import { PainelFizDiferente } from './FizDiferente'
import { FormSerie } from './FormSerie'
import { destinosDaTroca } from '../edicao'
import { Opcoes } from './Opcoes'
import { PassoDescanso } from './PassoDescanso'
import { PassoSerie, type PropsPassoSerie } from './PassoSerie'
import { PainelRegulagem } from './Regulagem'
import { Resumo } from './Resumo'
import { sugestaoDaVez } from './Sugestao'

function Relogio({ sessao }: { sessao: S.Sessao }) {
  const agora = new Date(useAgora()).toISOString()
  const segundos = S.tempoAtivo([...S.instantesDe(sessao), agora]) / 1000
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

type PropsPasso = {
  sessao: S.Sessao
  feitos: TreinoFeito[]
  guias: Guiado[]
  config: Config | undefined
  regras: (exercicio: string) => Regras
  conferir: (item: ItemSessao) => ItemSessao
  ocupado: boolean
  /** Outro painel aberto: o guia espera. */
  coberto: boolean
  mudar: (f: (s: S.Sessao) => S.Sessao) => void
  aoEstrear: (exercicio: string) => void
  /** Começou a registrar: o guia não abre mais por cima. */
  aoComecar: (exercicio: string) => void
  aoVerComo: () => void
  aoAnotar: (exercicio: string) => void
  aoCorrigir: (em: string) => void
  aoTrocar: () => void
  /** Guarda uma resposta que não volta a ser perguntada. */
  aoResponder: (guardar: (exercicio: string) => Promise<void>) => void
  /** A troca para um exercício que a limitação não permite. */
  limitado?: PropsPassoSerie['limitado']
}

/** Vence sozinho: quando o descanso acaba, a tela passa para a próxima série. Só a pergunta do teste a segura. */
function Passo(props: PropsPasso) {
  const { sessao, feitos, guias, config, regras, conferir, ocupado, coberto, mudar, aoEstrear, aoComecar, aoVerComo, aoAnotar, aoCorrigir, aoTrocar, aoResponder, limitado } = props
  const agora = useAgora()
  const onde = S.posicao(sessao)!
  const anteriores = (id: string) => vezesAnteriores(feitos, id)
  const { exercicio, feitas } = onde.item
  const guiado = (id: string) => guias.find((g) => g.exercicio === id)
  const novo = !!GUIA[exercicio] && !guiado(exercicio)?.visto
  // Quem já registrou uma série não é interrompido: só o botão fica em destaque.
  const estreia = novo && !coberto && !feitas.length && !anteriores(exercicio).length
  const estrear = useCallback(() => aoEstrear(exercicio), [aoEstrear, exercicio])
  const descansando = !!sessao.descanso && agora < Date.parse(sessao.descanso.fim)
  if (descansando || estadoTeste(onde.item, anteriores(exercicio), regras(exercicio))?.fase === 'perguntar') {
    return (
      <PassoDescanso
        sessao={sessao}
        onde={onde}
        anteriores={anteriores}
        regras={regras}
        conferir={conferir}
        ocupado={ocupado}
        vencido={!descansando}
        semRegulagem={(id) => !!PREPARO[id]?.regulagem && !guiado(id)?.regulagem}
        aoAnotar={aoAnotar}
        aoCorrigir={aoCorrigir}
        mudar={mudar}
      />
    )
  }
  return (
    <PassoSerie
      // Uma tela por série: a carga escolhida num teste não passa para o seguinte.
      key={`${exercicio} ${feitas.length}`}
      sessao={sessao}
      onde={onde}
      anteriores={anteriores(exercicio)}
      regras={regras(exercicio)}
      ocupado={ocupado}
      novo={novo}
      explicar={{ correcao: !config?.viuCorrecao, teste: !config?.viuTeste }}
      aoEstrear={estreia ? estrear : undefined}
      regulagem={PREPARO[exercicio]?.regulagem ? { texto: guiado(exercicio)?.regulagem, aoAnotar: () => aoAnotar(exercicio) } : undefined}
      aoVerComo={aoVerComo}
      aoCorrigir={aoCorrigir}
      aoTrocar={aoTrocar}
      aoNaoPerguntarTroca={guiado(exercicio)?.semTroca ? undefined : () => aoResponder(naoPerguntarTroca)}
      sugestao={sugestaoDaVez(onde.item, anteriores(exercicio), regras(exercicio), guiado(exercicio), {
        mudar,
        aoTrocar,
        aoAnotarDegrau: () => aoAnotar(exercicio),
        aoSemIntermediario: () => aoResponder(semIntermediario),
      })}
      limitado={limitado}
      aoCancelarAquecimento={() => mudar(S.cancelarAquecimento)}
      aoConcluir={(valores, teste) => {
        aoComecar(exercicio)
        prepararSom()
        const quando = new Date()
        mudar((s) => S.fazer(s, valores, quando, { vistas: feitas.length, exercicio, teste }))
        const aviso = teste ? 'viuTeste' : 'viuCorrecao'
        if (!sessao.aquecendo && !config?.[aviso]) marcarExplicado(aviso).catch(() => {})
      }}
    />
  )
}

export function TreinoAtivo({ perfil, sessao, comBipe }: { perfil: Perfil; sessao: S.Sessao; comBipe: boolean }) {
  const [opcoes, setOpcoes] = useState<false | 'menu' | 'trocar'>(false)
  const [como, setComo] = useState<{ exercicio: string; comecaEm: PassoDoGuia } | null>(null)
  const [anotando, setAnotando] = useState<string | null>(null)
  /** A série aberta em "Fiz diferente". */
  const [corrigindo, setCorrigindo] = useState<string | null>(null)
  // Se gravar o "visto" falhar, o guia não volta a abrir enquanto a tela estiver aberta.
  const estreados = useRef(new Set<string>())
  const passo = useAcao()
  const confirmacao = useAcao()
  const dados = useLiveQuery(async () => {
    const [feitos, guias, peso, config, ficha] = await Promise.all([
      banco.treinosFeitos.toArray(),
      banco.guias.toArray(),
      banco.pesos.orderBy('data').last(),
      banco.config.get('eu'),
      banco.plano.get(sessao.treinoId),
    ])
    return { feitos, guias, peso, config, ficha }
  }, [sessao.treinoId])
  const estrear = useCallback((exercicio: string) => {
    if (estreados.current.has(exercicio)) return
    estreados.current.add(exercicio)
    setComo({ exercicio, comecaEm: 'Ajuste' })
  }, [])
  const onde = S.posicao(sessao)
  if (!dados) return null

  const { feitos, guias, config, ficha } = dados
  const guiado = (id: string) => guias.find((g) => g.exercicio === id)
  const pesoKg = dados.peso?.kg ?? perfil.metas.pesoBase
  const regras = (id: string): Regras => regrasDe(id, { ...perfil, pesoKg }, sessao.ficha.rir, guiado(id)?.degrau)
  const conferir = (item: ItemSessao) => revalidar(item, vezesAnteriores(feitos, item.exercicio), regras(item.exercicio))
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
  const aviso = onde && !validas(onde.item).length ? avisoDeLimitacao(onde.item.exercicio, perfil.limitacoes) : ''
  const sugerido = aviso
    ? sugestaoDeTroca(onde!.item.exercicio, [...sessao.itens, ...(ficha?.itens ?? [])].map((i) => i.exercicio), perfil.limitacoes, perfil.preferencia)
    : undefined
  const limitado = aviso
    ? {
        aviso,
        troca: sugerido ? {
          ...destinosDaTroca(sessao, ficha, sugerido)!,
          nome: info(sugerido).nome,
          aoTrocar: (sempre: boolean) => void passo.executar(() => trocarNoTreino(onde!.item.exercicio, sugerido, sempre)),
        } : undefined,
      }
    : undefined
  // Série aberta na versão antiga, sem histórico: a estimativa do teste não entra como se fosse a carga da pessoa.
  const testando = !!onde && estadoTeste(onde.item, anteriores, regras(onde.item.exercicio))?.fase === 'testar'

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
        <Relogio sessao={sessao} />
        <button
          type="button"
          aria-label="Opções"
          onClick={() => {
            prepararSom()
            setOpcoes('menu')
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
          config={config}
          regras={regras}
          conferir={conferir}
          ocupado={passo.ocupado}
          coberto={!!opcoes || !!como || !!anotando || !!corrigindo || !!sessao.concluindo}
          mudar={mudar}
          aoEstrear={estrear}
          aoComecar={(id) => void estreados.current.add(id)}
          aoVerComo={verComo}
          aoAnotar={setAnotando}
          aoCorrigir={setCorrigindo}
          aoTrocar={() => setOpcoes('trocar')}
          aoResponder={(guardar) => void passo.executar(() => guardar(onde.item.exercicio))}
          limitado={limitado}
        />
      ) : <Resumo sessao={sessao} feitos={feitos} aoCorrigir={setCorrigindo} />}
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
            degrau={regras(onde.item.exercicio).degrau}
            inicial={
              testando
                ? { ...meta(onde.item, anteriores, regras(onde.item.exercicio)), kg: null }
                : (sessao.aquecendo ? serieDeAquecimento : meta)(onde.item, anteriores, regras(onde.item.exercicio))
            }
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
        <PainelRegulagem exercicio={anotando} nome={info(anotando).nome} texto={guiado(anotando)?.regulagem} degrau={guiado(anotando)?.degrau} aoFechar={() => setAnotando(null)} />
      )}
      {corrigindo && (
        <PainelFizDiferente key={corrigindo} sessao={sessao} em={corrigindo} regras={regras} conferir={conferir} aoFechar={() => setCorrigindo(null)} />
      )}
      {opcoes && (
        <Opcoes
          sessao={sessao}
          perfil={perfil}
          comBipe={comBipe}
          comecaEm={opcoes}
          ficha={ficha}
          anteriores={anteriores}
          regras={regras}
          conferir={conferir}
          aoVerComo={verComo}
          aoAnotar={setAnotando}
          aoFechar={() => setOpcoes(false)}
        />
      )}
    </main>
  )
}
