import { Trophy } from 'lucide-react'
import * as m from 'motion/react-m'
import { useEffect, useState } from 'react'
import { Arrastar } from '../../../components/Arrastar'
import { BotaoSecundario } from '../../../components/controles'
import { cronometro } from '../../../lib/datas'
import { useAgora } from '../../../lib/relogio'
import { preencher, recordesDe, validas, type ItemSessao } from '../cargas'
import { ajustarDescanso, desfazer, pularDescanso, ultimaSerie, type posicao, type Sessao } from '../sessao'
import { ROTULO_RECORDE, textoCarga, textoSerie } from '../textos'
import { Boneco } from './Boneco'
import { LinhaRegulagem } from './Regulagem'

const AJUSTE_MS = 8000
const RAIO = 132
const VOLTA = 2 * Math.PI * RAIO

function Anel({ inicio, fim }: { inicio: string; fim: string }) {
  const agora = useAgora()
  const total = Date.parse(fim) - Date.parse(inicio)
  const falta = Math.max(0, Date.parse(fim) - agora)
  return (
    <div className="relative mx-auto aspect-square w-[min(74vw,36dvh,300px)]">
      <svg aria-hidden viewBox="0 0 300 300" className="size-full -rotate-90">
        <circle cx="150" cy="150" r={RAIO} fill="none" strokeWidth="24" className="stroke-controle" />
        <circle
          cx="150"
          cy="150"
          r={RAIO}
          fill="none"
          strokeWidth="24"
          strokeLinecap="round"
          strokeDasharray={VOLTA}
          strokeDashoffset={VOLTA * (1 - Math.min(1, falta / Math.max(1, total)))}
          className="stroke-acento"
        />
      </svg>
      <p
        role="timer"
        aria-label="Descanso"
        className="absolute inset-0 grid place-items-center text-[82px] leading-none font-bold tracking-tighter tabular-nums"
      >
        {cronometro(Math.ceil(falta / 1000))}
      </p>
    </div>
  )
}

type Props = {
  sessao: Sessao
  onde: NonNullable<ReturnType<typeof posicao>>
  /** O que já foi feito antes de cada exercício. */
  anteriores: (exercicio: string) => ItemSessao[]
  ocupado: boolean
  /** Exercícios com regulagem para anotar e ainda sem nada escrito. */
  semRegulagem: (exercicio: string) => boolean
  aoAnotar: (exercicio: string) => void
  mudar: (f: (s: Sessao) => Sessao) => void
}

export function PassoDescanso({ sessao, onde, anteriores, ocupado, semRegulagem, aoAnotar, mudar }: Props) {
  // Some sozinho: se foi o bolso que arrastou, os botões não ficam expostos.
  const [ajusteAte, setAjusteAte] = useState(0)
  useEffect(() => {
    if (!ajusteAte) return
    const timer = setTimeout(() => setAjusteAte(0), AJUSTE_MS)
    return () => clearTimeout(timer)
  }, [ajusteAte])

  const { inicio, fim } = sessao.descanso!
  const ultima = ultimaSerie(sessao)
  const feito = ultima && sessao.itens[ultima.indice]
  const recorde = feito && recordesDe(feito, anteriores(feito.exercicio)).find((r) => r.serie.em === ultima.serie.em)
  const { item, indice, numero, total } = onde
  const mudou = indice !== ultima?.indice
  const { kg } = preencher(item, anteriores(item.exercicio))
  const ajustar = (segundos: number) => {
    setAjusteAte(Date.now())
    mudar((s) => ajustarDescanso(s, segundos, new Date()))
  }
  const botao = 'min-h-20 flex-1 rounded-[24px] bg-controle text-[22px] font-bold transition-transform active:scale-95'

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-2">
        <Anel inicio={inicio} fim={fim} />
        <div className="text-center">
          {recorde && (
            <m.p
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 16 }}
              className="flex items-center justify-center gap-2 text-[24px] font-bold text-acento-texto"
            >
              <Trophy aria-hidden size={26} strokeWidth={2.5} />
              Recorde: {ROTULO_RECORDE[recorde.tipo]}
            </m.p>
          )}
          {feito && <p className="text-[21px] font-semibold tabular-nums">{textoSerie(feito, ultima.serie)}</p>}
          {feito && validas(feito).length === 1 && semRegulagem(feito.exercicio) && (
            <LinhaRegulagem aoTocar={() => aoAnotar(feito.exercicio)} className="justify-center" />
          )}
          {ajusteAte > 0 && ultima && (
            <BotaoSecundario className="mt-3 min-h-14 rounded-2xl px-6" disabled={ocupado} onClick={() => mudar(desfazer)}>
              Desfazer série
            </BotaoSecundario>
          )}
        </div>
      </div>
      <div className="mb-4 flex items-center gap-4 rounded-[24px] bg-superficie p-3 pr-5">
        {mudou && <Boneco exercicio={item.exercicio} className="h-[84px] w-[118px] shrink-0 rounded-2xl" />}
        <div className={mudou ? '' : 'pl-2'}>
          <p className="text-[21px] leading-tight font-bold tracking-tight">{mudou ? `Próximo: ${item.nome}` : item.nome}</p>
          <p className="mt-1 text-[17px] text-texto-2 tabular-nums">
            {sessao.aquecendo ? 'Aquecimento' : `Série ${numero} de ${total}`}
            {!sessao.aquecendo && kg !== null && `, ${textoCarga(item.exercicio, kg)}`}
          </p>
        </div>
      </div>
      {ajusteAte ? (
        <div className="flex gap-2">
          <button type="button" aria-label="Menos 15 segundos" disabled={ocupado} onClick={() => ajustar(-15)} className={botao}>
            −15 s
          </button>
          <button type="button" aria-label="Mais 15 segundos" disabled={ocupado} onClick={() => ajustar(15)} className={botao}>
            +15 s
          </button>
          <button type="button" disabled={ocupado} onClick={() => mudar(pularDescanso)} className={botao}>
            Pular
          </button>
        </div>
      ) : (
        <Arrastar rotulo="Ajustar ou desfazer" aoConcluir={() => setAjusteAte(Date.now())} />
      )}
    </div>
  )
}
