import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, Settings } from 'lucide-react'
import { Tela } from '../../components/Tela'
import { banco } from '../../db/banco'
import { precisaLembrar } from '../../db/backup'
import { metasVigentes } from '../../db/dieta'
import type { Perfil } from '../../db/tipos'
import { dataPorExtenso, useHoje } from '../../lib/datas'
import { usePausa } from '../../lib/pausa'
import { CartaoGuia } from '../iniciante/CartaoGuia'
import { GuiaIniciante } from '../iniciante/GuiaIniciante'
import { CartaoAgua } from './CartaoAgua'
import { CartaoMetas } from './CartaoMetas'
import { CartaoPeso } from './CartaoPeso'
import { CartaoPreferencia } from './CartaoPreferencia'
import { CartaoRefeicao } from './CartaoRefeicao'
import { CartaoTreino } from './CartaoTreino'
import { LembreteBackup } from './LembreteBackup'
import { PausaNoTreino } from './PausaNoTreino'

export function TelaHoje({ perfil, sub }: { perfil: Perfil; sub: string | null }) {
  if (sub === 'guia') return <GuiaIniciante perfil={perfil} voltar={{ href: '#/hoje', nome: 'Hoje' }} />
  return <Hoje perfil={perfil} />
}

function Hoje({ perfil }: { perfil: Perfil }) {
  const hoje = useHoje()
  const { pausar, segurar } = usePausa()
  const dados = useLiveQuery(async () => {
    const [plano, feitos, peso, agua, config, sessao, dieta] = await Promise.all([
      banco.plano.toArray(),
      banco.treinosFeitos.toArray(),
      banco.pesos.orderBy('data').last(),
      banco.agua.get(hoje),
      banco.config.get('eu'),
      banco.emAndamento.get('eu'),
      banco.dieta.get('eu'),
    ])
    return { dia: hoje, plano: plano.sort((a, b) => a.ordem - b.ordem), feitos, peso, goles: agua?.goles ?? [], config, sessao, dieta }
  }, [hoje])

  // Sem treinar, as metas mudam, e tudo em Hoje acompanha.
  const atual = { ...perfil, metas: metasVigentes(perfil, dados?.dieta) }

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
          <CartaoTreino perfil={atual} hoje={hoje} plano={dados.plano} feitos={dados.feitos} sessao={dados.sessao} aoMudar={pausar} />
          <CartaoRefeicao perfil={perfil} hoje={hoje} aoMudar={pausar} />
          {dados.config && !dados.config.guiaIniciante && <CartaoGuia aoMudar={pausar} />}
          {dados.config && precisaLembrar(hoje, perfil, dados.config) && <LembreteBackup />}
          <CartaoPeso hoje={hoje} ultimo={dados.peso} />
          <CartaoAgua goles={dados.goles} meta={atual.metas.aguaMl} />
          <CartaoMetas metas={atual.metas}>
            <PausaNoTreino perfil={perfil} hoje={hoje} ultimoTreino={dados.feitos.map((f) => f.data).sort().at(-1)} />
          </CartaoMetas>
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
