import { Undo2 } from 'lucide-react'
import { Aviso, BotaoSecundario, Cartao } from '../../components/controles'
import { beberAgua, desfazerAgua } from '../../db/acoes'
import { useAcao } from '../../lib/acao'
import { formatar } from '../../lib/numeros'

export function CartaoAgua({ goles, meta }: { goles: number[]; meta: number }) {
  const { executar, erro } = useAcao()
  const total = goles.reduce((soma, ml) => soma + ml, 0)
  return (
    <Cartao>
      <h2 className="text-[17px] font-semibold">Água</h2>
      <p className="text-[34px] leading-tight font-bold tracking-tight tabular-nums">
        {formatar(total)} ml<span className="text-[17px] font-medium tracking-normal text-texto-2"> de {formatar(meta)}</span>
      </p>
      <div aria-hidden className="mt-3 h-3 overflow-hidden rounded-full bg-controle">
        <div
          className="h-full origin-left rounded-full bg-peca-1 transition-transform duration-300"
          style={{ transform: `translateX(${Math.min(total / meta, 1) * 100 - 100}%)` }}
        />
      </div>
      <div className="mt-4 flex gap-2">
        {[250, 500].map((ml) => (
          <BotaoSecundario key={ml} aria-label={`Beber ${ml} ml`} className="flex-1" onClick={() => void executar(() => beberAgua(ml))}>
            + {ml} ml
          </BotaoSecundario>
        ))}
        <BotaoSecundario
          aria-label="Desfazer água"
          className="w-14 px-0 disabled:opacity-40"
          disabled={!goles.length}
          onClick={() => void executar(desfazerAgua)}
        >
          <Undo2 aria-hidden size={22} className="mx-auto" />
        </BotaoSecundario>
      </div>
      {erro && (
        <div className="mt-3">
          <Aviso>{erro}</Aviso>
        </div>
      )}
    </Cartao>
  )
}
