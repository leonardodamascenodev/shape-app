import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDown, ArrowUp, Minus, Plus, Repeat2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Aviso, BotaoPrincipal, BotaoSecundario, BotaoTexto, Opcao } from '../../components/controles'
import { Painel } from '../../components/Painel'
import { Tela } from '../../components/Tela'
import { banco } from '../../db/banco'
import { mudarFicha, voltarAoOriginal } from '../../db/ficha'
import type { Perfil, TreinoFeito } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import { duracao, useHoje } from '../../lib/datas'
import { vezesAnteriores, type ItemSessao, type Regras } from './cargas'
import { regrasDe } from './degraus'
import { EscolherExercicio } from './EscolherExercicio'
import { info } from './exercicios'
import * as F from './edicao'
import { ItemLimitado, OfertaDaPuxada } from './Ficha'
import { gerarPlano, type ItemFicha, type Treino } from './plano'
import { faixa } from './series'
import { proximaMeta, textoDaFaixa } from './textos'
import { diasParado } from './volta'

type PropsPasso = { rotulo: string; texto: string; menos: (() => void) | null; mais: (() => void) | null }

function Ajuste({ rotulo, texto, menos, mais }: PropsPasso) {
  const botao = 'grid size-13 shrink-0 place-items-center rounded-2xl bg-controle transition-transform active:scale-95 disabled:opacity-40'
  return (
    <div role="group" aria-label={rotulo} className="flex items-center gap-2 py-1.5">
      <span className="flex-1 text-[17px] leading-tight font-medium">{rotulo}</span>
      <button type="button" aria-label={`Menos: ${rotulo}`} disabled={!menos} onClick={() => menos?.()} className={botao}>
        <Minus aria-hidden size={24} strokeWidth={3} />
      </button>
      <output className="w-20 text-center text-[21px] font-bold tracking-tight tabular-nums">{texto}</output>
      <button type="button" aria-label={`Mais: ${rotulo}`} disabled={!mais} onClick={() => mais?.()} className={botao}>
        <Plus aria-hidden size={24} strokeWidth={3} />
      </button>
    </div>
  )
}

type Ajustes = Parameters<typeof F.ajustar>[2]

type PropsItem = {
  item: ItemFicha
  unico: boolean
  anteriores: ItemSessao[]
  regras: Regras
  /** Há quantos dias a pessoa está sem treinar, na faixa escolhida. */
  parado: (item: ItemFicha) => number | null
  ocupado: boolean
  erro: string | null
  aoSalvar: (novo: Ajustes) => void
  /** Leva o que foi ajustado e ainda não salvo. */
  aoTrocar: (ajustes: Ajustes) => void
  aoRemover: () => void
}

function EditarItem({ item, unico, anteriores, regras, parado, ocupado, erro, aoSalvar, aoTrocar, aoRemover }: PropsItem) {
  const { segundos, ...inicial } = faixa(item.reps)
  const [series, setSeries] = useState(item.series)
  const [min, setMin] = useState(inicial.min)
  const [max, setMax] = useState(inicial.max)
  const [descanso, setDescanso] = useState(item.descanso)
  const [testar, setTestar] = useState(!!item.testar)
  const [menor, maior] = segundos ? F.LIMITES_FICHA.segundos : F.LIMITES_FICHA.reps
  const passo = segundos ? 5 : 1
  // Sem mexer na faixa, o texto fica igual ao da ficha.
  const reps = min === inicial.min && max === inicial.max ? item.reps : F.textoReps(min, max, segundos)
  const novo: ItemFicha = { ...item, series, reps, descanso, testar: testar || undefined }
  const aviso = textoDaFaixa(novo, anteriores)
  const temTeste = !['corpo', 'nenhuma'].includes(info(item.exercicio).carga)
  /** Null quando sairia do limite: o botão se apaga. */
  const ate = (valor: number, de: number, a: number, mudar: (n: number) => void) => (valor < de || valor > a ? null : () => mudar(valor))
  const mudarMin = (n: number) => {
    setMin(n)
    if (n > max) setMax(n)
  }
  const mudarMax = (n: number) => {
    setMax(n)
    if (n < min) setMin(n)
  }
  const unidade = segundos ? 's' : ''
  const [umaSerie, dezSeries] = F.LIMITES_FICHA.series
  const [curto, longo] = F.LIMITES_FICHA.descanso
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        aoSalvar({ series, reps, descanso, testar })
      }}
    >
      <Ajuste rotulo="Séries" texto={String(series)} menos={ate(series - 1, umaSerie, dezSeries, setSeries)} mais={ate(series + 1, umaSerie, dezSeries, setSeries)} />
      <Ajuste
        rotulo={segundos ? 'Tempo mínimo' : 'Repetições, mínimo'}
        texto={`${min} ${unidade}`.trim()}
        menos={ate(min - passo, menor, maior, mudarMin)}
        mais={ate(min + passo, menor, maior, mudarMin)}
      />
      <Ajuste
        rotulo={segundos ? 'Tempo máximo' : 'Repetições, máximo'}
        texto={`${max} ${unidade}`.trim()}
        menos={ate(max - passo, menor, maior, mudarMax)}
        mais={ate(max + passo, menor, maior, mudarMax)}
      />
      <Ajuste rotulo="Descanso" texto={duracao(descanso)} menos={ate(descanso - 15, curto, longo, setDescanso)} mais={ate(descanso + 15, curto, longo, setDescanso)} />
      <div role="status" className="mt-3 rounded-2xl bg-superficie px-4 py-3 ring-1 ring-linha">
        <p className="text-[17px] leading-snug">
          Próxima meta: <span className="font-semibold">{proximaMeta(novo, anteriores, regras, parado(novo))}</span>
        </p>
        {aviso && <p className="mt-1.5 text-[17px] leading-snug font-semibold">{aviso}</p>}
      </div>
      {((aviso && temTeste) || testar) && (
        <div className="mt-2">
          <Opcao ativa={testar} aoTocar={() => setTestar(!testar)}>
            <span className="text-[17px] leading-snug font-semibold">Refazer teste no próximo treino</span>
          </Opcao>
        </div>
      )}
      {erro && (
        <div className="mt-3">
          <Aviso>{erro}</Aviso>
        </div>
      )}
      <BotaoPrincipal type="submit" className="mt-4" disabled={ocupado}>
        Salvar
      </BotaoPrincipal>
      <div className="mt-3 flex gap-2">
        <BotaoSecundario className="flex flex-1 items-center justify-center gap-2" onClick={() => aoTrocar({ series, reps, descanso, testar })}>
          <Repeat2 aria-hidden size={20} /> Trocar
        </BotaoSecundario>
        <BotaoSecundario className="flex flex-1 items-center justify-center gap-2 text-erro disabled:opacity-50" disabled={ocupado || unico} onClick={aoRemover}>
          <Trash2 aria-hidden size={20} /> Remover
        </BotaoSecundario>
      </div>
      {unico && <p className="mt-2 text-[16px] text-texto-2">A ficha precisa de pelo menos um exercício.</p>}
    </form>
  )
}

/** O que muda na troca, antes de gravar. */
function ConfirmarTroca({ de, para, ocupado, aoTrocar }: { de: ItemFicha; para: string; ocupado: boolean; aoTrocar: () => void }) {
  const novo = F.substituto(de, para)
  return (
    <>
      <p className="text-[17px] leading-snug text-texto-2">No lugar de {de.nome}. São {de.series === 1 ? 'uma série' : `as mesmas ${de.series} séries`}, mas muda:</p>
      <ul className="mt-3 divide-y divide-linha rounded-[20px] bg-superficie px-4 text-[18px] ring-1 ring-linha">
        {de.reps !== novo.reps && (
          <li className="py-3">
            Faixa: {de.reps} → <span className="font-bold">{novo.reps}</span>
          </li>
        )}
        {de.descanso !== novo.descanso && (
          <li className="py-3">
            Descanso: {duracao(de.descanso)} → <span className="font-bold">{duracao(novo.descanso)}</span>
          </li>
        )}
      </ul>
      <BotaoPrincipal className="mt-4" disabled={ocupado} onClick={aoTrocar}>
        Trocar
      </BotaoPrincipal>
    </>
  )
}

type Aberto =
  | { tipo: 'item'; id: string }
  | { tipo: 'trocar'; id: string; ajustes: Ajustes }
  | { tipo: 'confirmar'; id: string; ajustes: Ajustes; para: string }
  | { tipo: 'adicionar' | 'original' }

type Props = { id: string; perfil: Perfil; plano: Treino[]; feitos: TreinoFeito[] }

const voltar = { href: '#/treino', nome: 'Treino' }

export function EditarFicha({ id, perfil, plano, feitos }: Props) {
  const [aberto, setAberto] = useState<Aberto | null>(null)
  const [removido, setRemovido] = useState<{ item: ItemFicha; indice: number } | null>(null)
  const { executar, erro, ocupado } = useAcao()
  const hoje = useHoje()
  const dados = useLiveQuery(async () => {
    const [peso, guias, sessao] = await Promise.all([banco.pesos.orderBy('data').last(), banco.guias.toArray(), banco.emAndamento.get('eu')])
    return { pesoKg: peso?.kg ?? perfil.metas.pesoBase, guias, sessao }
  }, [perfil])
  const treino = plano.find((t) => t.id === id)
  if (!treino) {
    return (
      <Tela titulo="Ficha" voltar={voltar}>
        <p className="mt-6 text-[17px]">Não encontrei essa ficha.</p>
      </Tela>
    )
  }
  if (!dados) return null

  const regras = (ex: string) => regrasDe(ex, { ...perfil, pesoKg: dados.pesoKg }, treino.rir, dados.guias.find((g) => g.exercicio === ex)?.degrau)
  const mudar = async (f: (t: Treino) => Treino) => {
    const salvou = await executar(() => mudarFicha(treino.id, f))
    if (salvou) {
      setRemovido(null)
      setAberto(null)
    }
    return salvou
  }
  const naFicha = treino.itens.map((i) => i.exercicio)
  const doPainel = aberto && 'id' in aberto ? treino.itens.find((i) => i.exercicio === aberto.id) : undefined
  const trocar = (de: string, ajustes: Ajustes, para: string) => void mudar((t) => F.trocarNaFicha(F.ajustar(t, de, ajustes), de, para))
  const escolher = (item: ItemFicha, ajustes: Ajustes, para: string) => {
    const novo = F.substituto({ ...item, ...ajustes, testar: undefined }, para)
    if (novo.reps === ajustes.reps && novo.descanso === ajustes.descanso) trocar(item.exercicio, ajustes, para)
    else setAberto({ tipo: 'confirmar', id: item.exercicio, ajustes, para })
  }
  const remover = async (item: ItemFicha) => {
    const indice = naFicha.indexOf(item.exercicio)
    if (await mudar((t) => F.remover(t, item.exercicio))) setRemovido({ item, indice })
  }
  const falha = erro && (
    <div className="mt-3">
      <Aviso>{erro}</Aviso>
    </div>
  )
  const seta = 'grid size-12 shrink-0 place-items-center rounded-xl text-acento-texto active:bg-controle disabled:text-texto-2 disabled:opacity-40'

  return (
    <Tela titulo={treino.nome} voltar={voltar}>
      <p className="mt-1 text-[17px] text-texto-2">
        Cerca de {treino.minutos} min{treino.editada && ', editada por você'}
      </p>
      {F.passaDoLimite(treino, perfil.minutos) && (
        <p role="status" className="mt-1 text-[17px] leading-snug font-semibold">
          Passa do seu limite de {perfil.minutos} min.
        </p>
      )}
      {dados.sessao?.treinoId === treino.id && (
        <p className="mt-2 text-[17px] leading-snug">O treino em andamento não muda. O que você editar vale a partir do próximo.</p>
      )}
      <ul aria-label="Exercícios da ficha" className="mt-4 divide-y divide-linha rounded-[20px] bg-superficie pr-1 pl-4">
        {treino.itens.map((i, n) => (
          <li key={i.exercicio}>
            <div className="flex items-center">
              <button type="button" onClick={() => setAberto({ tipo: 'item', id: i.exercicio })} className="min-h-16 flex-1 py-2.5 pr-2 text-left active:opacity-60">
                <span className="block text-[17px] leading-snug font-semibold">{i.nome}</span>
                <span className="block text-[15px] leading-snug text-texto-2 tabular-nums">{F.textoAlvo(i)}</span>
                {i.testar && <span className="block text-[15px] font-semibold text-acento-texto">Teste de carga no próximo treino</span>}
              </button>
              <button type="button" aria-label={`Subir ${i.nome}`} disabled={ocupado || n === 0} onClick={() => void mudar((t) => F.mover(t, i.exercicio, -1))} className={seta}>
                <ArrowUp aria-hidden size={24} />
              </button>
              <button
                type="button"
                aria-label={`Descer ${i.nome}`}
                disabled={ocupado || n === treino.itens.length - 1}
                onClick={() => void mudar((t) => F.mover(t, i.exercicio, 1))}
                className={seta}
              >
                <ArrowDown aria-hidden size={24} />
              </button>
            </div>
            <div className="pr-3">
              <ItemLimitado treino={treino} item={i} perfil={perfil} />
              <OfertaDaPuxada treino={treino} item={i} perfil={perfil} />
            </div>
          </li>
        ))}
      </ul>
      {removido && (
        <div role="status" className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-superficie py-1 pr-2 pl-4">
          <span className="text-[17px] leading-snug">{removido.item.nome} saiu da ficha.</span>
          <BotaoTexto disabled={ocupado} onClick={() => void mudar((t) => F.devolver(t, removido.item, removido.indice))}>
            Desfazer
          </BotaoTexto>
        </div>
      )}
      <BotaoSecundario className="mt-3 flex w-full items-center justify-center gap-2" onClick={() => setAberto({ tipo: 'adicionar' })}>
        <Plus aria-hidden size={20} strokeWidth={3} /> Adicionar exercício
      </BotaoSecundario>
      {!aberto && falha}
      <p className="mt-4 text-[16px] leading-snug text-texto-2">Editar não muda seu histórico, recordes, cargas nem regulagens.</p>
      {treino.editada && (
        <BotaoTexto className="mt-2 w-full" onClick={() => setAberto({ tipo: 'original' })}>
          Voltar à ficha original
        </BotaoTexto>
      )}

      {aberto?.tipo === 'item' && doPainel && (
        <Painel protegido titulo={doPainel.nome} aoFechar={() => setAberto(null)}>
          <EditarItem
            item={doPainel}
            unico={treino.itens.length === 1}
            anteriores={vezesAnteriores(feitos, doPainel.exercicio)}
            regras={regras(doPainel.exercicio)}
            parado={(i) => diasParado(feitos, i, hoje)}
            ocupado={ocupado}
            erro={erro}
            aoSalvar={(novo) => void mudar((t) => F.ajustar(t, doPainel.exercicio, novo))}
            aoTrocar={(ajustes) => setAberto({ tipo: 'trocar', id: doPainel.exercicio, ajustes })}
            aoRemover={() => void remover(doPainel)}
          />
        </Painel>
      )}
      {aberto?.tipo === 'trocar' && doPainel && (
        <Painel key="trocar" protegido titulo="Trocar por" aoFechar={() => setAberto(null)}>
          <EscolherExercicio de={doPainel.exercicio} naFicha={naFicha} perfil={perfil} ocupado={ocupado} aoEscolher={(para) => escolher(doPainel, aberto.ajustes, para)} />
          {falha}
        </Painel>
      )}
      {aberto?.tipo === 'confirmar' && doPainel && (
        <Painel key="confirmar" protegido titulo={info(aberto.para).nome} aoFechar={() => setAberto({ tipo: 'trocar', id: aberto.id, ajustes: aberto.ajustes })}>
          <ConfirmarTroca de={{ ...doPainel, ...aberto.ajustes, testar: undefined }} para={aberto.para} ocupado={ocupado} aoTrocar={() => trocar(aberto.id, aberto.ajustes, aberto.para)} />
          {falha}
        </Painel>
      )}
      {aberto?.tipo === 'adicionar' && (
        <Painel key="adicionar" protegido titulo="Adicionar" aoFechar={() => setAberto(null)}>
          <EscolherExercicio naFicha={naFicha} perfil={perfil} ocupado={ocupado} aoEscolher={(novo) => void mudar((t) => F.adicionar(t, novo))} />
          {falha}
        </Painel>
      )}
      {aberto?.tipo === 'original' && (
        <Painel key="original" protegido titulo="Voltar à ficha original?" aoFechar={() => setAberto(null)}>
          <Original
            atual={treino}
            original={gerarPlano(perfil).find((t) => t.id === treino.id)!}
            ocupado={ocupado}
            aoVoltar={async () => {
              if (await executar(() => voltarAoOriginal(treino.id))) {
                setRemovido(null)
                setAberto(null)
              }
            }}
          />
          {falha}
        </Painel>
      )}
    </Tela>
  )
}

function Original({ atual, original, ocupado, aoVoltar }: { atual: Treino; original: Treino; ocupado: boolean; aoVoltar: () => Promise<void> }) {
  const perdas = F.diferencas(atual, original)
  return (
    <>
      {perdas.length ? (
        <>
          <p className="text-[17px] leading-snug">Você perde estas edições:</p>
          <ul aria-label="O que você perde" className="mt-3 divide-y divide-linha rounded-[20px] bg-superficie px-4 ring-1 ring-linha">
            {perdas.map((p) => (
              <li key={p} className="py-2.5 text-[17px] leading-snug">
                {p}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-[17px] leading-snug">A ficha já está igual à original. Ela só deixa de ser marcada como editada.</p>
      )}
      <p className="mt-3 text-[17px] leading-snug text-texto-2">
        A original segue o seu perfil de hoje. Histórico, recordes, cargas e regulagens ficam.
      </p>
      <BotaoPrincipal className="mt-4" disabled={ocupado} onClick={() => void aoVoltar()}>
        Voltar à original
      </BotaoPrincipal>
    </>
  )
}
