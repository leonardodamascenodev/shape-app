import { useId, useState } from 'react'
import { Aviso, BotaoPrincipal, Opcao } from '../../components/controles'
import { lancarTreino } from '../../db/acoes'
import type { TreinoFeito } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import { dataPorExtenso, useHoje, type DataLocal } from '../../lib/datas'
import { diasParaLancar, proximoTreino } from './fila'
import type { Treino, TreinoId } from './plano'

export function OutroDia({ plano, feitos }: { plano: Treino[]; feitos: TreinoFeito[] }) {
  const idDia = useId()
  const idTreino = useId()
  const hoje = useHoje()
  const [data, setData] = useState<DataLocal | null>(null)
  const [escolhido, setEscolhido] = useState<TreinoId | null>(null)
  const { executar, erro, ocupado } = useAcao()

  const dias = diasParaLancar(hoje, feitos)
  if (dias.every((d) => d.ocupado)) {
    return (
      <p className="mt-6 text-[17px] leading-snug text-texto-2">
        Os últimos 7 dias já têm treino, e vale um por dia. Se algum estiver errado, apague na aba Treino e marque de novo.
      </p>
    )
  }

  // Na virada do dia, a data escolhida pode sair da lista.
  const valida = dias.some((d) => d.data === data && !d.ocupado) ? data : null
  const sugerido = valida && proximoTreino(plano, feitos, valida).id
  const treino = escolhido ?? sugerido

  return (
    <>
      <h2 id={idDia} className="mt-6 text-[22px] font-bold tracking-tight">
        Que dia foi?
      </h2>
      <div role="group" aria-labelledby={idDia} className="mt-3 space-y-2">
        {dias.map((d, i) => (
          <Opcao
            key={d.data}
            ativa={d.data === valida}
            desativada={d.ocupado}
            aoTocar={() => {
              setData(d.data)
              setEscolhido(null)
            }}
          >
            <span className="block text-[19px] font-semibold first-letter:uppercase">
              {i === 0 ? `Ontem, ${dataPorExtenso(d.data)}` : dataPorExtenso(d.data)}
            </span>
            {d.ocupado && (
              <span className="block text-[16px] text-texto-2">
                Já tem treino: {feitos.find((f) => f.data === d.data)?.ficha.nome}
              </span>
            )}
          </Opcao>
        ))}
      </div>
      {valida && (
        <>
          <h2 id={idTreino} className="mt-9 text-[22px] font-bold tracking-tight">
            Qual treino você fez?
          </h2>
          <div role="group" aria-labelledby={idTreino} className="mt-3 space-y-2">
            {plano.map((t) => (
              <Opcao key={t.id} ativa={t.id === treino} aoTocar={() => setEscolhido(t.id)}>
                <span className="block text-[19px] font-semibold">{t.nome}</span>
                {t.id === sugerido && <span className="block text-[16px] text-texto-2">Era o da fila nesse dia</span>}
              </Opcao>
            ))}
          </div>
          {erro && (
            <div className="mt-4">
              <Aviso>{erro}</Aviso>
            </div>
          )}
          <BotaoPrincipal
            className="mt-6"
            disabled={ocupado}
            onClick={async () => {
              if (treino && (await executar(() => lancarTreino(treino, valida)))) window.location.hash = '#/treino'
            }}
          >
            Salvar treino
          </BotaoPrincipal>
        </>
      )}
    </>
  )
}
