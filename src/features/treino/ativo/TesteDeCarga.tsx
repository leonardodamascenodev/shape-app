import { Minus, Plus } from 'lucide-react'
import { abaixo, acima } from '../degraus'
import type { Resposta } from '../series'

const botao = 'min-h-14 rounded-2xl bg-controle px-2 text-[20px] font-bold transition-transform active:scale-[0.98] disabled:opacity-50'

/** Sem resposta, a próxima carga não aparece. */
export function PerguntaTeste({ min, ocupado, aoResponder }: { min: number; ocupado: boolean; aoResponder: (r: Resposta) => void }) {
  const opcoes: [Resposta, string][] = [
    ['0-1', '0–1'],
    ['2-3', '2–3'],
    ['4-5', '4–5'],
    ['6+', '6 ou mais'],
    ['nao-cheguei', `Não cheguei a ${min}`],
    ['nao-sei', 'Não sei'],
  ]
  return (
    <div role="group" aria-label="Quantas ainda sairiam com boa técnica?" data-pergunta className="w-full">
      <p aria-hidden className="mb-3 text-center text-[21px] leading-tight font-bold tracking-tight text-balance">
        Quantas ainda sairiam com boa técnica?
      </p>
      <div className="grid grid-cols-2 gap-2">
        {opcoes.map(([resposta, texto]) => (
          <button
            key={resposta}
            type="button"
            disabled={ocupado}
            onClick={() => aoResponder(resposta)}
            className={`${botao} ${resposta.startsWith('nao') ? 'text-[17px] font-semibold tracking-tight whitespace-nowrap' : ''}`}
          >
            {texto}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Um toque troca a carga do teste, de degrau em degrau. */
export function TrocarCarga({ exercicio, kg, degrau, texto, aoMudar }: { exercicio: string; kg: number; degrau?: number; texto: string; aoMudar: (kg: number) => void }) {
  const menor = abaixo(exercicio, kg, degrau)
  const lado = 'grid size-14 shrink-0 place-items-center rounded-2xl bg-controle transition-transform active:scale-95 disabled:opacity-40'
  return (
    <div data-pergunta className="mt-3 flex items-center justify-between gap-2">
      <button type="button" aria-label="Menos carga" disabled={menor === null} onClick={() => menor !== null && aoMudar(menor)} className={lado}>
        <Minus aria-hidden size={28} strokeWidth={3} />
      </button>
      <p className={`text-center leading-none font-bold tracking-tighter tabular-nums ${texto.length > 12 ? 'text-[30px]' : 'text-[44px]'}`}>{texto}</p>
      <button type="button" aria-label="Mais carga" onClick={() => aoMudar(acima(exercicio, kg, degrau))} className={lado}>
        <Plus aria-hidden size={28} strokeWidth={3} />
      </button>
    </div>
  )
}
