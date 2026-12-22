import {
  ChevronRight,
  CircleStop,
  Flame,
  Info,
  ListOrdered,
  PenLine,
  Plus,
  Repeat2,
  SkipForward,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Arrastar } from '../../../components/Arrastar'
import { Aviso, BotaoTexto } from '../../../components/controles'
import { Painel } from '../../../components/Painel'
import { mudarBipe } from '../../../db/acoes'
import { descartarSessao, mudarSessao } from '../../../db/sessao'
import type { Perfil } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { usaCarga, type Serie } from '../cargas'
import { info } from '../exercicios'
import { alternativas, GUIA } from '../guia'
import * as S from '../sessao'
import { textoSerie } from '../textos'
import { Boneco } from './Boneco'
import { FormSerie } from './FormSerie'

type Tela = 'menu' | 'como' | 'trocar' | 'outro' | 'corrigir' | 'pular' | 'encerrar' | 'descartar'

const TITULOS: Record<Tela, string> = {
  menu: 'Opções',
  como: 'Como fazer',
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

export function ComoFazer({ exercicio, nome }: { exercicio: string; nome: string }) {
  const guia = GUIA[exercicio]
  if (!guia) return <p className="text-[17px]">Ainda não há instruções para {nome}.</p>
  return (
    <>
      <Boneco exercicio={exercicio} nome={nome} className="h-56 rounded-[20px]" />
      <h3 className="mt-4 text-[24px] leading-tight font-bold tracking-tight">{nome}</h3>
      <p className="mt-1 text-[17px] text-texto-2">
        {guia.primario}
        {guia.secundarios.length > 0 && `, com ajuda de ${guia.secundarios.join(', ').toLowerCase()}`}
      </p>
      <ul className="mt-4 space-y-2.5 text-[18px] leading-snug">
        {guia.dicas.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ul>
      <h4 className="mt-6 text-[19px] font-bold text-erro">Evite</h4>
      <ul className="mt-2 space-y-2.5 text-[18px] leading-snug">
        {guia.erros.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    </>
  )
}

type Props = { sessao: S.Sessao; perfil: Perfil; comBipe: boolean; aoFechar: () => void }

export function Opcoes({ sessao, perfil, comBipe, aoFechar }: Props) {
  const [tela, setTela] = useState<Tela>('menu')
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
  const falha = erro && (
    <div className="mt-3">
      <Aviso>{erro}</Aviso>
    </div>
  )

  if (serie) {
    const item = sessao.itens.find((i) => i.feitas.some((f) => f.em === serie.em))
    const salvar = async (nova: { kg: number | null; n: number } | null) => {
      if (await executar(() => mudarSessao((s) => S.corrigir(s, serie.em, nova)))) setSerie(null)
    }
    return (
      <Painel titulo={item?.nome ?? 'Corrigir série'} aoFechar={() => setSerie(null)}>
        {item && (
          <FormSerie item={item} inicial={serie} acao="Salvar série" ocupado={ocupado} erro={erro} aoSalvar={(v) => void salvar(v)}>
            <BotaoTexto className="w-full text-erro" disabled={ocupado} onClick={() => void salvar(null)}>
              Apagar série
            </BotaoTexto>
          </FormSerie>
        )}
      </Painel>
    )
  }

  const telas: Record<Tela, () => ReactNode> = {
    menu: () => (
      <>
        <Lista>
          {onde && (
            <>
              <Linha Icone={Info} aoTocar={() => setTela('como')}>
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
          {onde && usaCarga(onde.item.exercicio) && !sessao.aquecendo && (
            <Linha Icone={Flame} aoTocar={() => void mudar(S.aquecer)}>
              Série de aquecimento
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
    como: () => onde && <ComoFazer exercicio={onde.item.exercicio} nome={onde.item.nome} />,
    trocar: () => {
      if (!onde) return null
      const opcoes = alternativas(
        onde.item.exercicio,
        sessao.itens.map((i) => i.exercicio),
        perfil.limitacoes,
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
          <p className="mb-3 text-[17px] text-texto-2">Mesmo músculo, só neste treino.</p>
          <div className="space-y-2">
            {opcoes.map((id) => (
              <button
                key={id}
                type="button"
                disabled={ocupado}
                onClick={() => void mudar((s) => S.trocar(s, id))}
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
                    <Linha key={f.em} detalhe={f.aquecimento && 'Aquecimento'} aoTocar={() => setSerie(f)}>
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
