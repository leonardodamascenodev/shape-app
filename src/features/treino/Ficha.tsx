import { duracao } from '../../lib/datas'
import type { Treino } from './plano'

export function Ficha({ treino }: { treino: Treino }) {
  return (
    <ul className="divide-y divide-linha">
      {treino.itens.map((i) => (
        <li key={i.exercicio} className="flex items-center justify-between gap-4 py-3">
          <div>
            <p className="text-[17px] leading-snug font-semibold">{i.nome}</p>
            <p className="mt-0.5 text-[15px] text-texto-2">
              Descanso de {duracao(i.descanso)}
              {i.porLado && ', cada lado'}
            </p>
          </div>
          <p className="shrink-0 text-[19px] font-bold tracking-tight tabular-nums">
            {i.series} × {i.reps}
          </p>
        </li>
      ))}
    </ul>
  )
}

/** Como escolher a carga, já que o app ainda não registra pesos. */
export function OrientacaoCarga({ treino, primeiraVolta }: { treino: Treino; primeiraVolta: boolean }) {
  return (
    <p className="text-[16px] leading-snug text-texto-2">
      {primeiraVolta
        ? `Comece leve e vá ajustando a carga até sobrar ${treino.rir} repetições no fim de cada série.`
        : `Pare cada série quando ainda sobrar ${treino.rir} repetições.`}
    </p>
  )
}
