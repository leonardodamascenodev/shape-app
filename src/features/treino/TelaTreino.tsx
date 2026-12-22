import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown, ChevronRight, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Aviso, BotaoSecundario, BotaoTexto } from '../../components/controles'
import { Tela } from '../../components/Tela'
import { apagarTreino } from '../../db/acoes'
import { banco } from '../../db/banco'
import type { Perfil, TreinoFeito } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import { dataPorExtenso, hora } from '../../lib/datas'
import { DetalheFeito } from './DetalheFeito'
import { EditarFicha } from './EditarFicha'
import { Ficha, OrientacaoCarga } from './Ficha'
import { TelaExercicio } from './TelaExercicio'
import { proximoTreino } from './fila'
import { OutroDia } from './OutroDia'
import type { Treino } from './plano'

function Fila({ perfil, plano, feitos }: { perfil: Perfil; plano: Treino[]; feitos: TreinoFeito[] }) {
  const proximo = proximoTreino(plano, feitos)
  return (
    <div className="mt-3 overflow-hidden rounded-[20px] bg-superficie">
      {plano.map((t) => (
        // A chave muda com o próximo: a ficha da vez abre sozinha.
        <details key={`${t.id}-${t.id === proximo.id}`} open={t.id === proximo.id} className="group border-linha not-last:border-b">
          <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
            <span className="flex-1 text-[19px] leading-snug font-semibold">
              {t.nome}
              {t.editada && <span className="block text-[15px] font-normal text-texto-2">Editada por você</span>}
            </span>
            {t.id === proximo.id ? (
              <span className="text-[16px] font-semibold text-acento-texto">Próximo</span>
            ) : (
              <span className="text-[16px] text-texto-2 tabular-nums">{t.minutos} min</span>
            )}
            <ChevronDown aria-hidden size={22} className="text-texto-2 transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-5 pb-3">
            <OrientacaoCarga treino={t} primeiraVolta={feitos.length < plano.length} />
            <Ficha treino={t} perfil={perfil} />
            <a
              href={`#/treino/ficha/${t.id}`}
              className="mt-1 mb-2 flex min-h-12 items-center justify-center rounded-xl bg-controle text-[17px] font-semibold transition-transform active:scale-[0.98]"
            >
              Editar ficha
            </a>
          </div>
        </details>
      ))}
    </div>
  )
}

function Feito({ treino }: { treino: TreinoFeito }) {
  const [confirmando, setConfirmando] = useState(false)
  const { executar, erro, ocupado } = useAcao()
  const data = dataPorExtenso(treino.data)
  return (
    <li className="border-linha py-1 pl-5 not-last:border-b">
      <div className="flex items-center gap-3">
        <a href={`#/treino/feito/${treino.data}`} className="flex flex-1 items-center gap-2 py-2 active:opacity-60">
          <span className="flex-1">
            <span className="block text-[17px] leading-snug font-semibold">{treino.ficha.nome}</span>
            <span className="mt-0.5 block text-[15px] text-texto-2">
              {data}
              {treino.feitoEm && `, ${hora(treino.feitoEm)}`}
            </span>
          </span>
          <ChevronRight aria-hidden size={20} className="text-texto-2" />
        </a>
        {!confirmando && (
          <button
            type="button"
            aria-label={`Apagar treino de ${data}`}
            onClick={() => setConfirmando(true)}
            className="mr-1 grid size-12 place-items-center text-texto-2"
          >
            <Trash2 aria-hidden size={20} />
          </button>
        )}
      </div>
      {confirmando && (
        <div className="flex gap-2 pr-5 pb-3">
          <BotaoSecundario className="flex-1 text-erro" disabled={ocupado} onClick={() => void executar(() => apagarTreino(treino.data))}>
            Apagar
          </BotaoSecundario>
          <BotaoTexto className="flex-1" onClick={() => setConfirmando(false)}>
            Cancelar
          </BotaoTexto>
        </div>
      )}
      {erro && <Aviso>{erro}</Aviso>}
    </li>
  )
}

export function TelaTreino({ perfil, sub }: { perfil: Perfil; sub: string | null }) {
  const dados = useLiveQuery(async () => {
    const [plano, feitos] = await Promise.all([banco.plano.toArray(), banco.treinosFeitos.orderBy('data').reverse().toArray()])
    return { plano: plano.sort((a, b) => a.ordem - b.ordem), feitos }
  })

  if (sub?.startsWith('feito/')) {
    return dados ? <DetalheFeito data={sub.slice('feito/'.length)} feitos={dados.feitos} /> : null
  }
  if (sub?.startsWith('exercicio/')) {
    const [, id = '', ...origem] = sub.split('/')
    return dados ? <TelaExercicio key={id} id={id} origem={origem.join('/')} perfil={perfil} feitos={dados.feitos} /> : null
  }
  if (sub?.startsWith('ficha/')) {
    const id = sub.slice('ficha/'.length)
    return dados ? <EditarFicha key={id} id={id} perfil={perfil} plano={dados.plano} feitos={dados.feitos} /> : null
  }
  if (sub === 'outro-dia') {
    return (
      <Tela titulo="Outro dia" voltar={{ href: '#/treino', nome: 'Treino' }}>
        {dados && <OutroDia {...dados} />}
      </Tela>
    )
  }
  return (
    <Tela titulo="Treino">
      {dados && (
        <>
          <h2 className="mt-6 text-[22px] font-bold tracking-tight">Sua fila</h2>
          <Fila perfil={perfil} {...dados} />
          <h2 className="mt-9 text-[22px] font-bold tracking-tight">Treinos feitos</h2>
          <a
            href="#/treino/outro-dia"
            className="mt-3 flex min-h-13 items-center justify-center rounded-2xl bg-controle text-[17px] font-semibold transition-transform active:scale-[0.98]"
          >
            Marcar treino de outro dia
          </a>
          {dados.feitos.length ? (
            <ul aria-label="Treinos feitos" className="mt-3 rounded-[20px] bg-superficie">
              {dados.feitos.map((f) => (
                <Feito key={f.data} treino={f} />
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[17px] leading-snug text-texto-2">
              Nenhum treino marcado ainda. Inicie o de hoje na aba Hoje e, no fim, ele aparece aqui.
            </p>
          )}
        </>
      )}
    </Tela>
  )
}
