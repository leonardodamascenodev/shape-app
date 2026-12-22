import { Trophy } from 'lucide-react'
import type { SessaoFeita, TreinoFeito } from '../../../db/tipos'
import { formatar } from '../../../lib/numeros'
import { recordesDe, validas, vezesAnteriores, volume } from '../cargas'
import type { TreinoId } from '../plano'
import { instantesDe, tempoAtivo } from '../sessao'
import { ROTULO_RECORDE, textoSerie } from '../textos'

type Props = {
  treino: Pick<SessaoFeita, 'inicio' | 'itens'>
  treinoId: TreinoId
  /** Só os treinos de antes deste. */
  anteriores: TreinoFeito[]
}

function comparar(volumeAtual: number, treinoId: TreinoId, anteriores: TreinoFeito[]): string | null {
  const ultimo = [...anteriores].sort((a, b) => (a.data < b.data ? 1 : -1)).find((f) => f.treinoId === treinoId && f.sessao)
  const antes = ultimo?.sessao ? volume(ultimo.sessao.itens) : 0
  if (!antes || !volumeAtual) return null
  const diferenca = Math.round(volumeAtual - antes)
  if (!diferenca) return 'O mesmo volume da última vez.'
  return `${formatar(Math.abs(diferenca))} kg a ${diferenca > 0 ? 'mais' : 'menos'} que da última vez.`
}

/** Números do treino: duração, séries, volume, comparação e recordes. */
export function Balanco({ treino, treinoId, anteriores }: Props) {
  const { itens } = treino
  const minutos = Math.max(1, Math.round(tempoAtivo(instantesDe(treino)) / 60_000))
  const total = volume(itens)
  const comparacao = comparar(total, treinoId, anteriores)
  // Um por exercício: o último é o melhor, porque cada um supera o anterior.
  const recordes = itens.flatMap((item) => {
    const melhor = recordesDe(item, vezesAnteriores(anteriores, item.exercicio)).at(-1)
    return melhor ? [{ item, ...melhor }] : []
  })
  const numeros: [string, string][] = [
    ['Duração', `${formatar(minutos)} min`],
    ['Séries', String(itens.reduce((n, i) => n + validas(i).length, 0))],
  ]
  return (
    <>
      {total > 0 && (
        <div className="mt-5">
          <p className="text-[17px] text-texto-2">Peso levantado</p>
          <p className="text-[56px] leading-none font-bold tracking-tighter tabular-nums">{formatar(Math.round(total))} kg</p>
          {comparacao && <p className="mt-2 text-[18px] font-medium">{comparacao}</p>}
        </div>
      )}
      <dl className="mt-5 flex gap-10">
        {numeros.map(([nome, valor]) => (
          <div key={nome}>
            <dt className="text-[17px] text-texto-2">{nome}</dt>
            <dd className="text-[28px] leading-tight font-bold tracking-tight tabular-nums">{valor}</dd>
          </div>
        ))}
      </dl>
      {recordes.length > 0 && (
        <ul aria-label="Recordes" className="mt-6 divide-y divide-linha rounded-[20px] bg-superficie">
          {recordes.map(({ item, serie, tipo }) => (
            <li key={item.exercicio} className="flex items-center gap-4 px-4 py-3">
              <Trophy aria-hidden size={26} strokeWidth={2.4} className="shrink-0 text-acento-texto" />
              <div>
                <p className="text-[18px] leading-snug font-semibold">{item.nome}</p>
                <p className="text-[16px] text-texto-2 tabular-nums">
                  {textoSerie(item, serie)}, {ROTULO_RECORDE[tipo]}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
