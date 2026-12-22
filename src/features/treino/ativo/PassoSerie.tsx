import { Arrastar } from '../../../components/Arrastar'
import { cronometro } from '../../../lib/datas'
import { useAgora } from '../../../lib/relogio'
import { faixa, passo, preencher, usaCarga, type ItemSessao } from '../cargas'
import type { posicao, Sessao } from '../sessao'
import { blocoDaSerie } from '../tecnica'
import { motivoDaCarga, textoCarga } from '../textos'
import { Boneco } from './Boneco'
import { BlocoDaSerie } from './Conferencia'

type Onde = NonNullable<ReturnType<typeof posicao>>

/** Metade da carga, arredondada para baixo no passo do aparelho. */
export function serieDeAquecimento(item: ItemSessao, anteriores: ItemSessao[]): { kg: number | null; n: number } {
  const { kg } = preencher(item, anteriores)
  const p = passo(item.exercicio)
  return { kg: kg ? Math.max(p, Math.floor(kg / 2 / p) * p) : kg, n: faixa(item.reps).min }
}

function DescansoAcabou({ fim }: { fim: string }) {
  const passou = (useAgora() - Date.parse(fim)) / 1000
  return (
    <p className="text-[19px] font-bold text-acento-texto tabular-nums">
      {passou > 3600 ? 'Descanso acabou há mais de 1 h' : `Descanso acabou há ${cronometro(passou)}`}
    </p>
  )
}

type Props = { sessao: Sessao; onde: Onde; anteriores: ItemSessao[]; ocupado: boolean; aoVerComo: () => void; aoConcluir: () => void; aoCancelarAquecimento: () => void }

export function PassoSerie({ sessao, onde, anteriores, ocupado, aoVerComo, aoConcluir, aoCancelarAquecimento }: Props) {
  const { item, numero, total } = onde
  const { aquecendo } = sessao
  const { kg, n } = aquecendo ? serieDeAquecimento(item, anteriores) : preencher(item, anteriores)
  const { segundos } = faixa(item.reps)
  const alvo = aquecendo ? String(n) : item.reps.replace(' s', '')
  const motivo = aquecendo ? 'Leve, só para preparar. Não conta como série.' : motivoDaCarga(item, anteriores)
  const comCarga = usaCarga(item.exercicio)
  const bloco = blocoDaSerie(item, anteriores)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <button
        type="button"
        aria-label={`Como fazer: ${item.nome}`}
        onClick={aoVerComo}
        className="relative flex max-h-[250px] min-h-[110px] flex-[1_1_250px] overflow-hidden rounded-[24px]"
      >
        <Boneco exercicio={item.exercicio} className="flex-1" />
        <span aria-hidden className="absolute right-3 bottom-3 rounded-full bg-black/75 px-4 py-2 text-[16px] font-semibold text-white">
          Como fazer
        </span>
      </button>
      <div className="my-auto flex shrink-0 flex-col py-3">
        {sessao.descanso && <DescansoAcabou fim={sessao.descanso.fim} />}
        <h1 className="text-[30px] leading-[1.1] font-bold tracking-tight">{item.nome}</h1>
        <p className="mt-1 text-[21px] font-semibold text-texto-2">{aquecendo ? 'Aquecimento' : `Série ${numero} de ${total}`}</p>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-5">
          {comCarga && (
            <p className="text-[68px] leading-none font-bold tracking-tighter tabular-nums">
              {kg === null ? '– kg' : textoCarga(item.exercicio, kg)}
            </p>
          )}
          <p className={`${comCarga ? 'text-[32px]' : 'text-[68px]'} leading-none font-bold tracking-tight tabular-nums`}>
            {alvo} {segundos ? 's' : 'reps'}
            {item.porLado && <span className="text-[19px] font-semibold tracking-normal text-texto-2"> cada lado</span>}
          </p>
        </div>
        {motivo && <p className="mt-3 text-[17px] leading-snug">{motivo}</p>}
        {!aquecendo && !segundos && (
          <p className="mt-1 text-[17px] leading-snug text-texto-2">Pare quando ainda sobrarem {sessao.ficha.rir} repetições.</p>
        )}
        {bloco && <BlocoDaSerie bloco={bloco} />}
        {aquecendo && (
          <button type="button" onClick={aoCancelarAquecimento} className="min-h-12 self-start text-[17px] font-medium text-acento-texto">
            Ir direto para a série
          </button>
        )}
      </div>
      <Arrastar rotulo="Concluí a série" desativado={ocupado} aoConcluir={aoConcluir} />
    </div>
  )
}
