import { cronometro } from '../../../lib/datas'
import { useAgora } from '../../../lib/relogio'

export function DescansoAcabou({ fim }: { fim: string }) {
  const passou = (useAgora() - Date.parse(fim)) / 1000
  return (
    <p className="text-[19px] font-bold text-acento-texto tabular-nums">
      {passou > 3600 ? 'Descanso acabou há mais de 1 h' : `Descanso acabou há ${cronometro(passou)}`}
    </p>
  )
}
