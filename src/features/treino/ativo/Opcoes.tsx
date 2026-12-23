import {
  ChevronRight,
  CircleStop,
  Flame,
  Gauge,
  History,
  Info,
  ListOrdered,
  PenLine,
  Plus,
  Repeat2,
  SkipForward,
  SlidersHorizontal,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Arrastar } from '../../../components/Arrastar'
import { Aviso, BotaoTexto } from '../../../components/controles'
import { Painel } from '../../../components/Painel'
import { mudarBipe } from '../../../db/acoes'
import { trocarNoTreino } from '../../../db/ficha'
import { descartarSessao, mudarSessao } from '../../../db/sessao'
import type { Perfil } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { meta, usaCarga, type ItemSessao, type Regras, validas, type Serie } from '../cargas'
import { info } from '../exercicios'
import { destinosDaTroca } from '../edicao'
import { alternativas } from '../guia'
import type { Treino } from '../plano'
import * as S from '../sessao'
import { estadoTeste, inicioDoNovoTeste } from '../teste'
import { textoSerie } from '../textos'
import { voltou } from '../volta'
import { Boneco } from './Boneco'
import { FormSerie } from './FormSerie'

type Tela = 'menu' | 'trocar' | 'outro' | 'corrigir' | 'pular' | 'encerrar' | 'descartar'

const TITULOS: Record<Tela, string> = {
  menu: 'Opções',
  trocar: 'Trocar por',
  outro: 'Fazer agora',
  corrigir: 'Corrigir série',
  pular: 'Pular exercício?',
  encerrar: 'Encerrar treino?',
  descartar: 'Descartar treino?',
}

const linha = 'flex min-h-16 w-full items-center gap-4 px-4 py-3 text-left text-[19px] font-semibold active:bg-controle'

function Lista({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-linha overflow-hidden rounded-[20px] bg-superficie ring-1 ring-linha">{children}</div>
}

function Linha({ Icone, children, aoTocar, detalhe }: { Icone?: LucideIcon; children: ReactNode; aoTocar: () => void; detalhe?: string }) {
  return (
    <button type="button" onClick={aoTocar} className={linha}>
      {Icone && <Icone aria-hidden size={24} className="shrink-0 text-acento-texto" />}
      <span className="flex-1">
        <span className="block leading-snug">{children}</span>
        {detalhe && <span className="block text-[16px] font-normal text-texto-2">{detalhe}</span>}
      </span>
      <ChevronRight aria-hidden size={22} className="shrink-0 text-texto-2" />
    </button>
  )
}

type Props = {
  sessao: S.Sessao
  perfil: Perfil
  comBipe: boolean
  comecaEm?: 'menu' | 'trocar'
  /** A ficha salva, que pode ter mudado depois de o treino começar. */
  ficha: Treino | undefined
  anteriores: ItemSessao[]
  regras: (exercicio: string) => Regras
  conferir: (item: ItemSessao) => ItemSessao
  aoVerComo: () => void
  aoAnotar: (exercicio: string) => void
  aoFechar: () => void
}

export function Opcoes({ sessao, perfil, comBipe, comecaEm = 'menu', ficha, anteriores, regras, conferir, aoVerComo, aoAnotar, aoFechar }: Props) {
  const [tela, setTela] = useState<Tela>(comecaEm)
  /** O substituto escolhido, à espera de "Só hoje" ou "Sempre". */
  const [para, setPara] = useState<string | null>(null)
  const [serie, setSerie] = useState<Serie | null>(null)
  const { executar, erro, ocupado } = useAcao()
  const onde = S.posicao(sessao)
  const ultima = S.ultimaSerie(sessao)

  const mudar = async (f: (s: S.Sessao) => S.Sessao) => {
    if (await executar(() => mudarSessao(f))) aoFechar()
  }
  // Quem acabou de terminar um exercício e quer mais uma série fala dele, não do próximo.
  const descansando = sessao.descanso && Date.now() < Date.parse(sessao.descanso.fim)
  const alvoExtra = descansando || !onde ? ultima?.indice : onde.indice
  const doItem = onde && regras(onde.item.exercicio)
  const teste = onde && estadoTeste(onde.item, anteriores, doItem!)
  const testando = teste?.fase === 'testar' || teste?.fase === 'perguntar'
  const kgAtual = onde && doItem!.inicial !== undefined && !testando ? meta(onde.item, anteriores, doItem!).kg : null
  const falha = erro && (
    <div className="mt-3">
      <Aviso>{erro}</Aviso>
    </div>
  )

  if (serie) {
    const item = sessao.itens.find((i) => i.feitas.some((f) => f.em === serie.em))
    const salvar = async (nova: S.Valores | null) => {
      if (await executar(() => mudarSessao((s) => S.corrigir(s, serie.em, nova, conferir)))) setSerie(null)
    }
    return (
      <Painel titulo={item?.nome ?? 'Corrigir série'} aoFechar={() => setSerie(null)}>
        {item && (
          <FormSerie item={item} inicial={serie} degrau={regras(item.exercicio).degrau} perguntar={!serie.aquecimento} acao="Salvar série" ocupado={ocupado} erro={erro} aoSalvar={(v) => void salvar(v)}>
            <BotaoTexto className="w-full text-erro" disabled={ocupado} onClick={() => void salvar(null)}>
              Apagar série
            </BotaoTexto>
          </FormSerie>
        )}
      </Painel>
    )
  }

  const destinos = para && destinosDaTroca(sessao, ficha, para)
  if (para && onde && destinos) {
    const trocar = async (sempre: boolean) => {
      if (await executar(() => trocarNoTreino(onde.item.exercicio, para, sempre))) aoFechar()
    }
    return (
      <Painel key={para} protegido titulo={info(para).nome} aoFechar={() => setPara(null)}>
        <p className="mb-3 text-[17px] leading-snug text-texto-2">No lugar de {onde.item.nome}.</p>
        <Lista>
          <Linha detalhe={destinos.hoje} aoTocar={() => void trocar(false)}>
            Só hoje
          </Linha>
          {destinos.sempre && (
            <Linha detalhe={`Na ficha: ${destinos.sempre}`} aoTocar={() => void trocar(true)}>
              Sempre
            </Linha>
          )}
        </Lista>
        {!destinos.sempre && <p className="mt-3 text-[16px] leading-snug text-texto-2">Para trocar sempre, edite a ficha na aba Treino.</p>}
        {falha}
      </Painel>
    )
  }

  const telas: Record<Tela, () => ReactNode> = {
    menu: () => (
      <>
        <Lista>
          {onde && (
            <>
              <Linha Icone={Info} aoTocar={aoVerComo}>
                Como fazer
              </Linha>
              <Linha Icone={Repeat2} aoTocar={() => setTela('trocar')}>
                Trocar exercício
              </Linha>
            </>
          )}
          <Linha Icone={ListOrdered} aoTocar={() => setTela('outro')}>
            Fazer outro agora
          </Linha>
          {onde && usaCarga(onde.item.exercicio) && !sessao.aquecendo && !testando && (
            <Linha Icone={Flame} aoTocar={() => void mudar(S.aquecer)}>
              Série de aquecimento
            </Linha>
          )}
          {onde && !validas(onde.item).length && voltou(onde.item) && (
            <Linha Icone={History} aoTocar={() => void mudar(S.recusarVolta)}>
              Usar a carga de antes da pausa
            </Linha>
          )}
          {onde && kgAtual !== null && (
            <Linha
              Icone={Gauge}
              aoTocar={() => void mudar((s) => S.refazerTeste(s, inicioDoNovoTeste(onde.item.exercicio, kgAtual, doItem!.degrau), new Date()))}
            >
              Refazer teste de carga
            </Linha>
          )}
          {onde && usaCarga(onde.item.exercicio) && (
            <Linha
              Icone={SlidersHorizontal}
              aoTocar={() => {
                aoFechar()
                aoAnotar(onde.item.exercicio)
              }}
            >
              Regulagem e degrau da carga
            </Linha>
          )}
          {alvoExtra !== undefined && (
            <Linha Icone={Plus} aoTocar={() => void mudar((s) => S.maisUmaSerie(s, alvoExtra))}>
              Mais uma série de {sessao.itens[alvoExtra]!.nome}
            </Linha>
          )}
          {ultima && (
            <Linha Icone={PenLine} aoTocar={() => setTela('corrigir')}>
              Corrigir série
            </Linha>
          )}
        </Lista>
        <div className="mt-4">
          <Lista>
            <button
              type="button"
              role="switch"
              aria-checked={comBipe}
              onClick={() => void executar(() => mudarBipe(!comBipe))}
              className={linha}
            >
              <span className="flex-1">
                <span className="block">Bipe no fim do descanso</span>
                <span className="block text-[16px] font-normal text-texto-2">Toca por cima da música. O silencioso cala o bipe.</span>
              </span>
              <span className={`flex h-9 w-15 shrink-0 items-center rounded-full p-1 ${comBipe ? 'justify-end bg-acento' : 'bg-controle'}`}>
                <span className="size-7 rounded-full bg-white shadow" />
              </span>
            </button>
          </Lista>
        </div>
        <div className="mt-4">
          <Lista>
            {onde && (
              <>
                <Linha Icone={SkipForward} aoTocar={() => setTela('pular')}>
                  Pular exercício
                </Linha>
                <Linha Icone={CircleStop} aoTocar={() => setTela('encerrar')}>
                  Encerrar treino
                </Linha>
              </>
            )}
            <Linha Icone={Trash2} aoTocar={() => setTela('descartar')}>
              Descartar treino
            </Linha>
          </Lista>
        </div>
      </>
    ),
    trocar: () => {
      if (!onde) return null
      const opcoes = alternativas(
        onde.item.exercicio,
        sessao.itens.map((i) => i.exercicio),
        perfil.limitacoes,
        perfil.preferencia,
      )
      if (!opcoes.length) {
        return (
          <p className="text-[18px] leading-snug">
            Não há outro exercício para esse músculo dentro das suas limitações. Você pode fazer outro agora e voltar a este depois.
          </p>
        )
      }
      return (
        <>
          <p className="mb-3 text-[17px] text-texto-2">Mesmo músculo. Depois você escolhe se vale só hoje ou sempre.</p>
          <div className="space-y-2">
            {opcoes.map((id) => (
              <button
                key={id}
                type="button"
                disabled={ocupado}
                onClick={() => setPara(id)}
                className="flex w-full items-center gap-4 rounded-[20px] bg-superficie p-2 text-left ring-1 ring-linha transition-transform active:scale-[0.98]"
              >
                <Boneco exercicio={id} className="h-20 w-28 shrink-0 rounded-[14px]" />
                <span className="text-[19px] leading-snug font-semibold">{info(id).nome}</span>
              </button>
            ))}
          </div>
        </>
      )
    },
    outro: () => {
      const outros = sessao.itens
        .map((item, indice) => ({ item, indice }))
        .filter(({ item, indice }) => indice !== sessao.atual && (item.pulado || S.pendente(item)))
      if (!outros.length) return <p className="text-[18px]">Não sobrou outro exercício nesse treino.</p>
      return (
        <Lista>
          {outros.map(({ item, indice }) => (
            <Linha
              key={indice}
              detalhe={item.pulado ? 'Pulado' : `${item.series} séries`}
              aoTocar={() => void mudar((s) => S.fazerAgora(s, indice))}
            >
              {item.nome}
            </Linha>
          ))}
        </Lista>
      )
    },
    corrigir: () =>
      ultima ? (
        <div className="space-y-5">
          {sessao.itens
            .filter((i) => i.feitas.length)
            .map((item) => (
              <section key={item.exercicio}>
                <h3 className="mb-2 text-[17px] font-semibold text-texto-2">{item.nome}</h3>
                <Lista>
                  {item.feitas.map((f) => (
                    <Linha key={f.em} detalhe={f.teste ? 'Teste de carga' : f.aquecimento && 'Aquecimento'} aoTocar={() => setSerie(f)}>
                      {textoSerie(item, f)}
                    </Linha>
                  ))}
                </Lista>
              </section>
            ))}
        </div>
      ) : (
        <p className="text-[18px]">Nenhuma série registrada ainda.</p>
      ),
    pular: () => (
      <>
        <p className="mb-5 text-[18px] leading-snug">
          {onde?.item.nome} sai da vez. Você ainda pode voltar a ele em "Fazer outro agora".
        </p>
        <Arrastar rotulo="Pular exercício" desativado={ocupado} aoConcluir={() => void mudar(S.pularExercicio)} />
      </>
    ),
    encerrar: () => (
      <>
        <p className="mb-5 text-[18px] leading-snug">
          {S.temSeries(sessao)
            ? 'As séries feitas ficam guardadas, e você vai para o resumo.'
            : 'Você ainda não registrou nenhuma série, então não há o que guardar.'}
        </p>
        <Arrastar
          rotulo="Encerrar treino"
          desativado={ocupado}
          aoConcluir={() => void (S.temSeries(sessao) ? mudar(S.encerrar) : executar(descartarSessao))}
        />
      </>
    ),
    descartar: () => (
      <>
        <p className="mb-5 text-[18px] leading-snug">
          Apaga tudo o que você registrou nesse treino, sem volta. Para guardar as séries, use "Encerrar treino".
        </p>
        <Arrastar rotulo="Descartar treino" perigo desativado={ocupado} aoConcluir={() => void executar(descartarSessao)} />
      </>
    ),
  }

  return (
    <Painel key={tela} titulo={TITULOS[tela]} aoFechar={aoFechar}>
      {telas[tela]()}
      {falha}
    </Painel>
  )
}
