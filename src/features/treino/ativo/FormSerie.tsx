import { Minus, Plus } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { Aviso, BotaoPrincipal } from '../../../components/controles'
import { lerNumero } from '../../../lib/numeros'
import { aceitaZero, faixa, passo, usaCarga, type ItemSessao } from '../cargas'
import { info } from '../exercicios'
import type { Valores } from '../sessao'
import type { Tecnica } from '../tecnica'
import { ROTULO_CARGA, unidade } from '../textos'
import { DeuPraFazer } from './Conferencia'

const KG_MAXIMO = 500
const REPS_MAXIMO = 100
const SEGUNDOS_MAXIMO = 900

const escrever = (n: number) => String(n).replace('.', ',')

type PropsNumero = { rotulo: string; nome: string; valor: string; passo: number; min: number; aoMudar: (v: string) => void }

function Numero({ rotulo, nome, valor, passo, min, aoMudar }: PropsNumero) {
  const id = useId()
  const somar = (n: number) => aoMudar(escrever(Math.max(min, Math.round(((lerNumero(valor) ?? 0) + n) * 100) / 100)))
  const botao = 'grid size-[72px] shrink-0 place-items-center rounded-[20px] bg-controle transition-transform active:scale-95'
  return (
    <div>
      <label htmlFor={id} className="block text-center text-[17px] font-medium text-texto-2">
        {rotulo}
      </label>
      <div className="mt-1 flex items-center gap-3">
        <button type="button" aria-label={`Menos ${nome}`} onClick={() => somar(-passo)} className={botao}>
          <Minus aria-hidden size={32} strokeWidth={3} />
        </button>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          maxLength={6}
          size={4}
          placeholder="–"
          value={valor}
          onFocus={(e) => e.target.select()}
          onChange={(e) => aoMudar(e.target.value)}
          className="h-[72px] w-full min-w-0 rounded-[20px] bg-transparent text-center text-[52px] font-bold tracking-tight tabular-nums outline-none placeholder:text-texto-2 focus:ring-3 focus:ring-acento"
        />
        <button type="button" aria-label={`Mais ${nome}`} onClick={() => somar(passo)} className={botao}>
          <Plus aria-hidden size={32} strokeWidth={3} />
        </button>
      </div>
    </div>
  )
}

type Props = {
  item: ItemSessao
  inicial: Valores
  /** Quanto − e + andam, quando a pessoa anotou o degrau do aparelho. */
  degrau?: number
  /** Pergunta se deu para manter a técnica. No aquecimento, não. */
  perguntar: boolean
  acao: string
  ocupado: boolean
  erro: string | null
  aoSalvar: (serie: Valores) => void
  children?: ReactNode
}

/** Carga e repetições de uma série, já preenchidas. */
export function FormSerie({ item, inicial, degrau, perguntar, acao, ocupado, erro, aoSalvar, children }: Props) {
  const [kg, setKg] = useState(inicial.kg === null ? '' : escrever(inicial.kg))
  const [n, setN] = useState(escrever(inicial.n))
  const [tecnica, setTecnica] = useState<Tecnica>({
    ...(inicial.tecnica && { tecnica: inicial.tecnica }),
    ...(inicial.faltou !== undefined && { faltou: inicial.faltou }),
  })
  const [falta, setFalta] = useState<string | null>(null)
  const { carga } = info(item.exercicio)
  const comCarga = usaCarga(item.exercicio)
  const zero = aceitaZero(item.exercicio)
  const { segundos } = faixa(item.reps)

  function salvar() {
    const valorKg = comCarga ? lerNumero(kg) : null
    const valorN = lerNumero(n)
    if (comCarga && (valorKg === null || valorKg > KG_MAXIMO || (valorKg === 0 && !zero))) {
      return setFalta(
        zero ? `Digite ${carga === 'corpo' ? 'o peso extra. Sem peso extra' : 'a soma das anilhas. Só com a barra'}, use 0.` : `Digite a carga, entre 0,5 e ${KG_MAXIMO} kg.`,
      )
    }
    const maximo = segundos ? SEGUNDOS_MAXIMO : REPS_MAXIMO
    if (valorN === null || !Number.isInteger(valorN) || valorN < 1 || valorN > maximo) {
      return setFalta(segundos ? `Digite o tempo em segundos, até ${maximo}.` : `Digite as repetições, de 1 a ${maximo}.`)
    }
    setFalta(null)
    aoSalvar({ kg: valorKg, n: valorN, ...tecnica })
  }

  const mensagem = falta ?? erro
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        salvar()
      }}
      className="space-y-5"
    >
      {comCarga && (
        <Numero
          rotulo={`${ROTULO_CARGA[carga]} (kg)`}
          nome="carga"
          valor={kg}
          passo={passo(item.exercicio, degrau)}
          min={zero ? 0 : Math.min(1, passo(item.exercicio, degrau))}
          aoMudar={setKg}
        />
      )}
      <Numero
        rotulo={`${segundos ? 'Segundos' : 'Repetições'}${item.porLado ? ' de cada lado' : ''}`}
        nome={unidade(item)}
        valor={n}
        passo={segundos ? 5 : 1}
        min={1}
        aoMudar={setN}
      />
      {perguntar && <DeuPraFazer exercicio={item.exercicio} valor={tecnica} aoMudar={setTecnica} />}
      {mensagem && <Aviso>{mensagem}</Aviso>}
      <BotaoPrincipal type="submit" disabled={ocupado} className="min-h-[72px] rounded-[24px] text-[24px]">
        {acao}
      </BotaoPrincipal>
      {children}
    </form>
  )
}
