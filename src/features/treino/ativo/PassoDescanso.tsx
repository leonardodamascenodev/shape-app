import { Trophy } from 'lucide-react'
import * as m from 'motion/react-m'
import { useEffect, useState } from 'react'
import { Arrastar } from '../../../components/Arrastar'
import { BotaoSecundario, BotaoTexto } from '../../../components/controles'
import { cronometro } from '../../../lib/datas'
import { useAgora } from '../../../lib/relogio'
import { faixa, meta, recordesDe, serieDeAquecimento, validas, type ItemSessao, type Regras, type Resposta } from '../cargas'
import { ajustarDescanso, desfazer, pendente, pularDescanso, responderTecnica, responderTeste, ultimaSerie, type posicao, type Sessao } from '../sessao'
import { estadoTeste } from '../teste'
import { ROTULO_RECORDE, textoSerie } from '../textos'
import { Boneco } from './Boneco'
import { DeuPraFazer } from './Conferencia'
import { DescansoAcabou } from './DescansoAcabou'
import { BotaoFizDiferente } from './FizDiferente'
import { LinhaRegulagem } from './Regulagem'
import { PerguntaTeste } from './TesteDeCarga'

const AJUSTE_MS = 8000
const RAIO = 132
const VOLTA = 2 * Math.PI * RAIO

function Anel({ inicio, fim, largura }: { inicio: string; fim: string; largura: string }) {
  const agora = useAgora()
  const total = Date.parse(fim) - Date.parse(inicio)
  const falta = Math.max(0, Date.parse(fim) - agora)
  return (
    <div className={`@container relative mx-auto aspect-square ${largura}`}>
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
        className="absolute inset-0 grid place-items-center text-[27cqw] leading-none font-bold tracking-tighter tabular-nums"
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
  regras: (exercicio: string) => Regras
  conferir: (item: ItemSessao) => ItemSessao
  ocupado: boolean
  /** O descanso acabou, mas falta responder ao teste. */
  vencido: boolean
  /** Exercícios com regulagem para anotar e ainda sem nada escrito. */
  semRegulagem: (exercicio: string) => boolean
  aoAnotar: (exercicio: string) => void
  aoCorrigir: (em: string) => void
  mudar: (f: (s: Sessao) => Sessao) => void
}

export function PassoDescanso({ sessao, onde, anteriores, regras, conferir, ocupado, vencido, semRegulagem, aoAnotar, aoCorrigir, mudar }: Props) {
  // Some sozinho: se foi o bolso que arrastou, os botões não ficam expostos.
  const [ajusteAte, setAjusteAte] = useState(0)
  useEffect(() => {
    if (!ajusteAte) return
    const timer = setTimeout(() => setAjusteAte(0), AJUSTE_MS)
    return () => clearTimeout(timer)
  }, [ajusteAte])

  const { item, indice, numero, total } = onde
  const estado = estadoTeste(item, anteriores(item.exercicio), regras(item.exercicio))
  const testada = estado?.fase === 'perguntar' ? estado.serie : null
  const ultima = testada ? { serie: testada, indice } : ultimaSerie(sessao)
  const feito = ultima && sessao.itens[ultima.indice]
  const recorde = feito && recordesDe(feito, anteriores(feito.exercicio)).find((r) => r.serie.em === ultima.serie.em)
  const mudou = indice !== ultima?.indice
  const proxima = sessao.aquecendo ? serieDeAquecimento(item, anteriores(item.exercicio), regras(item.exercicio)) : meta(item, anteriores(item.exercicio), regras(item.exercicio))
  // Uma vez por exercício, quando ele termina.
  const perguntar = !!feito && !testada && !ultima.serie.aquecimento && !pendente(feito)
  const respondido = !!ultima?.serie.teste && ultima.serie.teste !== 'esperando'
  // Trocado o exercício, a pergunta não teria onde aparecer.
  const mudaResposta = respondido && (feito?.extras ?? 0) >= 0
  const ajustar = (segundos: number) => {
    setAjusteAte(Date.now())
    mudar((s) => ajustarDescanso(s, segundos, new Date()))
  }
  const responder = (em: string, resposta: Resposta) => mudar((s) => responderTeste(s, em, resposta, conferir))
  const botao = 'min-h-20 flex-1 rounded-[24px] bg-controle text-[22px] font-bold transition-transform active:scale-95'
  const largura = testada
    ? 'w-[min(50vw,22dvh)]'
    : !perguntar
      ? 'w-[min(74vw,34dvh,300px)]'
      : ultima.serie.tecnica === 'nao'
        ? 'w-[min(36vw,14dvh)]'
        : 'w-[min(56vw,24dvh)]'

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-2">
        {vencido ? sessao.descanso && <DescansoAcabou fim={sessao.descanso.fim} /> : <Anel {...sessao.descanso!} largura={largura} />}
        <div className="w-full text-center">
          {recorde && (
            <m.p
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 16 }}
              className="flex items-center justify-center gap-2 text-[22px] font-bold text-acento-texto"
            >
              <Trophy aria-hidden size={24} strokeWidth={2.5} />
              Recorde: {ROTULO_RECORDE[recorde.tipo]}
            </m.p>
          )}
          {feito && <p className="text-[21px] font-semibold tabular-nums">{textoSerie(feito, ultima.serie)}</p>}
          {respondido && !ultima.serie.aquecimento && <p className="text-[17px] text-texto-2">Essa é a sua carga. Já conta como série.</p>}
          {ultima && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5">
              <BotaoFizDiferente aoTocar={() => aoCorrigir(ultima.serie.em)} />
              {mudaResposta ? (
                <BotaoTexto disabled={ocupado} onClick={() => responder(ultima.serie.em, 'esperando')}>
                  Mudar resposta
                </BotaoTexto>
              ) : (
                !testada &&
                !respondido &&
                !perguntar &&
                validas(feito!).length === 1 &&
                !ultima.serie.aquecimento &&
                semRegulagem(feito!.exercicio) && <LinhaRegulagem aoTocar={() => aoAnotar(feito!.exercicio)} className="!w-auto" />
              )}
            </div>
          )}
          {ajusteAte > 0 && ultima && (
            <BotaoSecundario className="mt-3 min-h-14 rounded-2xl px-6" disabled={ocupado} onClick={() => mudar(desfazer)}>
              Desfazer série
            </BotaoSecundario>
          )}
        </div>
        {testada && <PerguntaTeste min={faixa(item.reps).min} ocupado={ocupado} aoResponder={(r) => responder(testada.em, r)} />}
        {perguntar && (
          <div className="w-full">
            <DeuPraFazer
              exercicio={feito.exercicio}
              valor={ultima.serie}
              aoMudar={(t) => mudar((s) => responderTecnica(s, ultima.serie.em, t))}
            />
          </div>
        )}
      </div>
      {/* Com a pergunta aberta, a próxima carga ainda não existe. Escolhendo o que faltou, o espaço é da resposta. */}
      {!testada && !(perguntar && ultima.serie.tecnica === 'nao') && (
        <div className="mb-3 flex items-center gap-4 rounded-[24px] bg-superficie p-3 pr-5">
          {mudou && <Boneco exercicio={item.exercicio} className="h-[72px] w-[100px] shrink-0 rounded-2xl" />}
          <div className={mudou ? '' : 'pl-2'}>
            <p className="text-[20px] leading-tight font-bold tracking-tight">{mudou ? `Próximo: ${item.nome}` : item.nome}</p>
            <p className="mt-1 text-[17px] text-texto-2 tabular-nums">
              {sessao.aquecendo ? 'Aquecimento' : estado?.fase === 'testar' ? `Teste de carga ${estado.numero}` : `Série ${numero} de ${total}`}
              {`: ${textoSerie(item, proxima)}`}
            </p>
          </div>
        </div>
      )}
      {vencido ? (
        <Arrastar rotulo="Desfazer série" desativado={ocupado} aoConcluir={() => mudar(desfazer)} />
      ) : ajusteAte ? (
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
