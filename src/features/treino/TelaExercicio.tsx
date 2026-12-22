import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { BotaoSecundario } from '../../components/controles'
import { Painel } from '../../components/Painel'
import { Tela } from '../../components/Tela'
import { marcarVisto } from '../../db/acoes'
import { banco } from '../../db/banco'
import type { Perfil, TreinoFeito } from '../../db/tipos'
import { dataCurta, dataPorExtenso } from '../../lib/datas'
import { ComoFazer } from './ativo/ComoFazer'
import { PainelRegulagem } from './ativo/Regulagem'
import { usaCarga } from './cargas'
import { degrauPadrao } from './degraus'
import { evolucao, marcas, vezes, type Marca, type Vez } from './evolucao'
import { EXERCICIOS, info } from './exercicios'
import { Grafico } from './Grafico'
import { GUIA } from './guia'
import { PREPARO } from './preparo'
import { faixa, validas } from './series'
import { quilos, textoCarga, textoSerie, unidade } from './textos'

const PONTOS = 12
const MINIMO = 3
const SESSOES = 5

const TITULO_MARCA: Record<Marca['tipo'], string> = {
  carga: 'Maior carga',
  reps: 'Mais repetições',
  tempo: 'Maior tempo',
  '1rm': 'Maior força estimada',
}

/** "40 kg × 10, 9, 9", ou série por série quando a carga mudou. */
function textoVez({ item }: Vez): string {
  const feitas = validas(item)
  const { kg } = feitas[0]!
  if (feitas.some((s) => s.kg !== kg)) return feitas.map((s) => textoSerie(item, s)).join(' · ')
  const reps = feitas.map((s) => s.n).join(', ')
  return kg === null ? `${reps} ${unidade(item)}` : `${textoCarga(item.exercicio, kg)} × ${reps}`
}

const titulo = 'mt-9 text-[22px] font-bold tracking-tight'
const cartao = 'mt-3 rounded-[20px] bg-superficie'

function Evolucao({ id, feitos }: { id: string; feitos: TreinoFeito[] }) {
  const faixas = evolucao(feitos, id)
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const atual = faixas.find((f) => f.reps === escolhida) ?? faixas[0]
  if (!atual) return <p className="mt-3 text-[17px] leading-snug text-texto-2">Você ainda não tem séries deste exercício. Depois do primeiro treino, elas aparecem aqui.</p>
  const { reps, pontos } = atual
  const { segundos } = faixa(reps)
  const faltam = MINIMO - pontos.length
  return (
    <>
      {faixas.length > 1 && (
        <div role="group" aria-label="Faixa de repetições" className="mt-3 flex flex-wrap gap-2">
          {faixas.map((f) => (
            <button
              key={f.reps}
              type="button"
              aria-pressed={f === atual}
              onClick={() => setEscolhida(f.reps)}
              className={`min-h-12 rounded-xl px-4 text-[17px] font-semibold tabular-nums ring-inset ${f === atual ? 'bg-superficie ring-3 ring-acento' : 'bg-controle'}`}
            >
              {f.reps}
            </button>
          ))}
        </div>
      )}
      <div className={`${cartao} p-5`}>
        <p className="mb-2 text-[16px] text-texto-2">Faixa: {reps}{!segundos && ' repetições'}</p>
        {faltam > 0 ? (
          <>
            <ul className="space-y-1.5">
              {pontos.map((p) => (
                <li key={p.data} className="flex items-baseline justify-between gap-3 text-[17px] tabular-nums">
                  <span className="text-texto-2">{dataCurta(p.data)}</span>
                  <span className="text-[19px] font-bold">
                    {textoVez(vezes(feitos, id).find((v) => v.data === p.data && v.item.reps === reps)!)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[17px] leading-snug">
              {pontos.length === 1 ? 'Um treino só ainda não mostra evolução.' : 'Dois treinos ainda dizem pouco.'} Com mais {faltam === 1 ? 'um' : 'dois'} nesta faixa, aparece o gráfico.
            </p>
          </>
        ) : (
          // Outra faixa é outro gráfico: o ponto tocado não passa de uma para a outra.
          <Grafico key={reps} exercicio={id} pontos={pontos.slice(-PONTOS)} segundos={segundos} />
        )}
      </div>
    </>
  )
}

/** Para onde o "voltar" leva: a tela de onde a pessoa veio. */
function voltarPara(origem: string): { href: string; nome: string } {
  if (origem === 'hoje') return { href: '#/hoje', nome: 'Hoje' }
  if (origem.startsWith('feito/')) return { href: `#/treino/${origem}`, nome: 'Treino feito' }
  return { href: '#/treino', nome: 'Treino' }
}

type Props = { id: string; origem: string; perfil: Perfil; feitos: TreinoFeito[] }

export function TelaExercicio({ id, origem, perfil, feitos }: Props) {
  const [painel, setPainel] = useState<'como' | 'regulagem' | null>(null)
  const guiado = useLiveQuery(async () => (await banco.guias.get(id)) ?? null, [id])
  const historico = vezes(feitos, id)
  const voltar = voltarPara(origem)
  if (!EXERCICIOS[id] && !historico.length) {
    return (
      <Tela titulo="Exercício" voltar={voltar}>
        <p className="mt-6 text-[17px]">Não encontrei esse exercício.</p>
      </Tela>
    )
  }
  // Fora do catálogo, vale o nome guardado no treino.
  const nome = EXERCICIOS[id] ? info(id).nome : historico[0]!.item.nome
  const recordes = marcas(feitos, id)
  const temRegulagem = !!PREPARO[id]?.regulagem
  const temAjuste = !!EXERCICIOS[id] && (temRegulagem || usaCarga(id))
  const degrau = guiado?.degrau
  const fecharComo = () => {
    marcarVisto(id).catch(() => {})
    setPainel(null)
  }
  return (
    <Tela titulo={nome} voltar={voltar}>
      {GUIA[id] && (
        <>
          <p className="mt-1 text-[17px] text-texto-2">{GUIA[id].primario}</p>
          <BotaoSecundario className="mt-4 w-full" onClick={() => setPainel('como')}>
            Como fazer
          </BotaoSecundario>
        </>
      )}
      <h2 className={titulo}>Evolução</h2>
      <Evolucao id={id} feitos={feitos} />

      {recordes.length > 0 && (
        <>
          <h2 className={titulo}>Recordes</h2>
          <ul aria-label="Recordes" className={`${cartao} divide-y divide-linha px-5`}>
            {recordes.map(({ tipo, data, item, serie }) => (
              <li key={tipo} className="flex items-center justify-between gap-3 py-3">
                <span>
                  <span className="block text-[17px] leading-snug font-semibold">{TITULO_MARCA[tipo]}</span>
                  <span className="block text-[15px] text-texto-2">{dataPorExtenso(data)}</span>
                </span>
                <span className="shrink-0 text-[19px] font-bold tracking-tight tabular-nums">{textoSerie(item, serie)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {historico.length > 0 && (
        <>
          <h2 className={titulo}>Últimas sessões</h2>
          <ul aria-label="Últimas sessões" className={`${cartao} divide-y divide-linha`}>
            {historico.slice(0, SESSOES).map((v) => (
              <li key={v.data}>
                <a href={`#/treino/feito/${v.data}`} className="flex items-center gap-2 py-3 pr-3 pl-5 active:opacity-60">
                  <span className="flex-1">
                    <span className="block text-[17px] leading-snug font-semibold tabular-nums">{textoVez(v)}</span>
                    <span className="block text-[15px] text-texto-2">
                      {dataPorExtenso(v.data)}, {v.treino}
                    </span>
                  </span>
                  <ChevronRight aria-hidden size={20} className="shrink-0 text-texto-2" />
                </a>
              </li>
            ))}
          </ul>
        </>
      )}

      {temAjuste && guiado !== undefined && (
        <>
          <h2 className={titulo}>{temRegulagem ? 'Regulagem e degrau' : 'Degrau da carga'}</h2>
          <button type="button" onClick={() => setPainel('regulagem')} className={`${cartao} flex w-full items-center gap-2 py-3 pr-3 pl-5 text-left active:opacity-60`}>
            <span className="flex-1 space-y-1 text-[17px] leading-snug">
              {temRegulagem && (
                <span className="block">
                  <span className="text-texto-2">Minha regulagem:</span>{' '}
                  <span className="font-semibold">{guiado?.regulagem ?? 'nada anotado'}</span>
                </span>
              )}
              {usaCarga(id) && (
                <span className="block">
                  <span className="text-texto-2">Degrau:</span>{' '}
                  <span className="font-semibold">{degrau ? quilos(degrau) : `${quilos(degrauPadrao(id))}, o de costume`}</span>
                </span>
              )}
            </span>
            <ChevronRight aria-hidden size={20} className="shrink-0 text-texto-2" />
          </button>
        </>
      )}

      {painel === 'como' && (
        <Painel titulo={nome} aoFechar={fecharComo}>
          <ComoFazer
            exercicio={id}
            nome={nome}
            limitacoes={perfil.limitacoes}
            regulagem={guiado?.regulagem}
            comecaEm="Ajuste"
            aoAnotar={() => setPainel('regulagem')}
            aoFechar={fecharComo}
          />
        </Painel>
      )}
      {painel === 'regulagem' && <PainelRegulagem exercicio={id} nome={nome} texto={guiado?.regulagem} degrau={degrau} aoFechar={() => setPainel(null)} />}
    </Tela>
  )
}
