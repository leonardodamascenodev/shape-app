import { useLiveQuery } from 'dexie-react-hooks'
import { Settings } from 'lucide-react'
import { Tela } from '../../components/Tela'
import { banco } from '../../db/banco'
import { precisaLembrar } from '../../db/backup'
import type { Perfil } from '../../db/tipos'
import { dataPorExtenso, useHoje } from '../../lib/datas'
import { CartaoAgua } from './CartaoAgua'
import { CartaoMetas } from './CartaoMetas'
import { CartaoPeso } from './CartaoPeso'
import { CartaoTreino } from './CartaoTreino'
import { LembreteBackup } from './LembreteBackup'

export function TelaHoje({ perfil }: { perfil: Perfil }) {
  const hoje = useHoje()
  const dados = useLiveQuery(async () => {
    const [plano, feitos, peso, agua, config] = await Promise.all([
      banco.plano.toArray(),
      banco.treinosFeitos.toArray(),
      banco.pesos.orderBy('data').last(),
      banco.agua.get(hoje),
      banco.config.get('eu'),
    ])
    return { dia: hoje, plano: plano.sort((a, b) => a.ordem - b.ordem), feitos, peso, goles: agua?.goles ?? [], config }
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
        <div key={hoje} className="mt-5 space-y-3">
          <CartaoTreino perfil={perfil} hoje={hoje} plano={dados.plano} feitos={dados.feitos} />
          {dados.config && precisaLembrar(hoje, perfil, dados.config) && <LembreteBackup />}
          <CartaoPeso hoje={hoje} ultimo={dados.peso} />
          <CartaoAgua goles={dados.goles} meta={perfil.metas.aguaMl} />
          <CartaoMetas metas={perfil.metas} />
        </div>
      )}
    </Tela>
  )
}
