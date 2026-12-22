import { useState } from 'react'
import { Arrastar } from '../../../components/Arrastar'
import { Aviso, BotaoPrincipal } from '../../../components/controles'
import { descartarSessao, mudarSessao, salvarSessao } from '../../../db/sessao'
import type { TreinoFeito } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { fazerAgora, responderTecnica, temSeries, ultimaSerie, type Sessao } from '../sessao'
import { Balanco } from './Balanco'
import { DeuPraFazer } from './Conferencia'
import { UltimaSerie } from './FizDiferente'

const ESFORCO = ['', 'Muito leve', 'Muito leve', 'Leve', 'Leve', 'Moderado', 'Moderado', 'Puxado', 'Puxado', 'Muito puxado', 'No limite']

export function Resumo({ sessao, feitos, aoCorrigir }: { sessao: Sessao; feitos: TreinoFeito[]; aoCorrigir: (em: string) => void }) {
  const [esforco, setEsforco] = useState(sessao.esforco ?? null)
  const [nota, setNota] = useState(sessao.nota ?? '')
  const { executar, erro, ocupado } = useAcao()
  // Guarda na hora, para não se perder se o app fechar. Se falhar, "Salvar treino" grava de novo e avisa.
  const anotar = (mudanca: Pick<Sessao, 'esforco' | 'nota'>) => void mudarSessao((s) => ({ ...s, ...mudanca })).catch(() => {})

  if (!temSeries(sessao)) {
    return (
      <div className="flex flex-1 flex-col justify-center gap-5">
        <h1 className="text-[34px] leading-tight font-bold tracking-tight">Resumo do treino</h1>
        <p className="text-[19px] leading-snug">Você não registrou nenhuma série, então não há o que salvar.</p>
        <BotaoPrincipal disabled={ocupado} onClick={() => void executar(() => mudarSessao((s) => fazerAgora(s, 0)))}>
          Voltar ao treino
        </BotaoPrincipal>
        <Arrastar rotulo="Descartar treino" perigo desativado={ocupado} aoConcluir={() => void executar(descartarSessao)} />
        {erro && <Aviso>{erro}</Aviso>}
      </div>
    )
  }

  const { serie, indice } = ultimaSerie(sessao)!
  return (
    <div className="pt-2">
      <h1 className="text-[34px] leading-tight font-bold tracking-tight">Resumo do treino</h1>
      <p className="mt-1 text-[19px] text-texto-2">{sessao.ficha.nome}</p>
      <Balanco
        treino={{ inicio: sessao.inicio, fim: serie.em, itens: sessao.itens }}
        treinoId={sessao.treinoId}
        anteriores={feitos}
      />
      <section aria-label="Última série" className="mt-6 space-y-4 rounded-[20px] bg-superficie p-4">
        <UltimaSerie sessao={sessao} aoCorrigir={aoCorrigir} />
        {!serie.aquecimento && (
          <DeuPraFazer
            exercicio={sessao.itens[indice]!.exercicio}
            valor={serie}
            aoMudar={(t) => void executar(() => mudarSessao((s) => responderTecnica(s, serie.em, t)))}
          />
        )}
      </section>
      <h2 className="mt-7 text-[21px] font-bold tracking-tight">Quanto foi puxado?</h2>
      <div className="mt-3 grid grid-cols-5 gap-2">
        {ESFORCO.slice(1).map((nome, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Esforço ${i + 1}`}
            aria-pressed={esforco === i + 1}
            title={nome}
            onClick={() => {
              const novo = esforco === i + 1 ? null : i + 1
              setEsforco(novo)
              anotar({ esforco: novo })
            }}
            className={`min-h-14 rounded-2xl text-[22px] font-bold tabular-nums transition-transform active:scale-95 ${
              esforco === i + 1 ? 'bg-acento text-white' : 'bg-superficie'
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <p className="mt-2 min-h-6 text-[17px] text-texto-2">{esforco ? ESFORCO[esforco] : 'De 1, muito leve, a 10, no limite.'}</p>
      <label className="mt-5 block text-[21px] font-bold tracking-tight">
        Nota
        <textarea
          rows={2}
          maxLength={500}
          value={nota}
          onChange={(e) => {
            setNota(e.target.value)
            anotar({ nota: e.target.value })
          }}
          placeholder="Sono, dores, o que ajustar"
          className="mt-3 block w-full rounded-2xl bg-superficie p-4 text-[18px] leading-snug font-normal tracking-normal outline-none placeholder:text-texto-2 focus:ring-3 focus:ring-acento"
        />
      </label>
      {erro && (
        <div className="mt-4">
          <Aviso>{erro}</Aviso>
        </div>
      )}
      <BotaoPrincipal
        className="mt-6 min-h-[72px] rounded-[24px] text-[24px]"
        disabled={ocupado}
        onClick={() => void executar(() => salvarSessao({ esforco, nota }))}
      >
        Salvar treino
      </BotaoPrincipal>
    </div>
  )
}
