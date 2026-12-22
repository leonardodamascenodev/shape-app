import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, Settings } from 'lucide-react'
import { useRef, type MouseEvent } from 'react'
import { Tela } from '../../components/Tela'
import { banco } from '../../db/banco'
import { precisaLembrar } from '../../db/backup'
import type { Perfil } from '../../db/tipos'
import { dataPorExtenso, useHoje } from '../../lib/datas'
import { CartaoGuia } from '../iniciante/CartaoGuia'
import { GuiaIniciante } from '../iniciante/GuiaIniciante'
import { CartaoAgua } from './CartaoAgua'
import { CartaoMetas } from './CartaoMetas'
import { CartaoPeso } from './CartaoPeso'
import { CartaoPreferencia } from './CartaoPreferencia'
import { CartaoTreino } from './CartaoTreino'
import { LembreteBackup } from './LembreteBackup'

const PAUSA_MS = 700

/**
 * Marcar o treino encolhe o card e põe outros botões sob o mesmo dedo. Sem esta
 * pausa, o segundo toque de um toque duplo desfaria o treino ou somaria água.
 */
function usePausa() {
  const ultima = useRef(-Infinity)
  return {
    pausar: () => {
      ultima.current = Date.now()
    },
    segurar: (e: MouseEvent) => {
      if (Math.abs(Date.now() - ultima.current) < PAUSA_MS) {
        e.preventDefault()
        e.stopPropagation()
      }
    },
  }
}

export function TelaHoje({ perfil, sub }: { perfil: Perfil; sub: string | null }) {
  if (sub === 'guia') return <GuiaIniciante perfil={perfil} voltar={{ href: '#/hoje', nome: 'Hoje' }} />
  return <Hoje perfil={perfil} />
}

function Hoje({ perfil }: { perfil: Perfil }) {
  const hoje = useHoje()
  const { pausar, segurar } = usePausa()
  const dados = useLiveQuery(async () => {
    const [plano, feitos, peso, agua, config, sessao] = await Promise.all([
      banco.plano.toArray(),
      banco.treinosFeitos.toArray(),
      banco.pesos.orderBy('data').last(),
      banco.agua.get(hoje),
      banco.config.get('eu'),
      banco.emAndamento.get('eu'),
    ])
    return { dia: hoje, plano: plano.sort((a, b) => a.ordem - b.ordem), feitos, peso, goles: agua?.goles ?? [], config, sessao }
  }, [hoje])

  return (
    <Tela
      titulo={`Bora, ${perfil.nome}`}
      acao={
        <a href="#/ajustes" aria-label="Ajustes" className="grid size-12 place-items-center text-texto-2">
          <Settings aria-hidden size={26} />
        </a>
      }
    >
      <p className="mt-1 text-[17px] text-texto-2 first-letter:uppercase">{dataPorExtenso(hoje)}</p>
      {/* Na virada do dia, os cards recomeçam com os dados do dia novo. */}
      {dados && dados.dia === hoje && (
        <div key={hoje} className="mt-5 space-y-3" onClickCapture={segurar}>
          {!perfil.preferencia && <CartaoPreferencia emTreino={!!dados.sessao} editadas={dados.plano.some((t) => t.editada)} aoMudar={pausar} />}
          <CartaoTreino perfil={perfil} hoje={hoje} plano={dados.plano} feitos={dados.feitos} sessao={dados.sessao} aoMudar={pausar} />
          {dados.config && !dados.config.guiaIniciante && <CartaoGuia aoMudar={pausar} />}
          {dados.config && precisaLembrar(hoje, perfil, dados.config) && <LembreteBackup />}
          <CartaoPeso hoje={hoje} ultimo={dados.peso} />
          <CartaoAgua goles={dados.goles} meta={perfil.metas.aguaMl} />
          <CartaoMetas metas={perfil.metas} />
          {dados.config?.guiaIniciante && (
            <a href="#/hoje/guia" className="flex min-h-14 items-center justify-between rounded-[20px] bg-superficie pr-3 pl-5 text-[17px] font-semibold active:bg-controle">
              Guia do iniciante
              <ChevronRight aria-hidden size={20} className="text-texto-2" />
            </a>
          )}
        </div>
      )}
    </Tela>
  )
}
