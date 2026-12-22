import { useContext, useState } from 'react'
import { BotaoSecundario, Cartao } from '../../components/controles'
import { ContextoAtualizacao, procurarVersao, VERSAO, type Busca } from '../../lib/atualizacao'

const RESULTADO: Record<Busca, string> = {
  procurando: 'Procurando…',
  'mais-nova': 'Você já está na versão mais nova.',
  baixando: 'Baixando…',
  'sem-internet': 'Sem internet. Conecte e procure de novo.',
  falhou: 'Não deu para baixar agora. Feche o app, abra e procure de novo.',
}

export function VersaoInstalada() {
  const { registro, pronta, atualizar } = useContext(ContextoAtualizacao)
  const [busca, setBusca] = useState<Busca | null>(null)
  const ocupado = busca === 'procurando' || busca === 'baixando'
  const resultado = pronta ? 'Versão nova pronta.' : busca && RESULTADO[busca]
  return (
    <Cartao className="mt-3">
      <div className="flex items-center justify-between gap-4">
        <p className="whitespace-nowrap">
          <span className="block text-[17px] font-semibold">Versão instalada</span>
          <span className="block text-[16px] leading-snug text-texto-2">{VERSAO}</span>
        </p>
        {pronta ? (
          <button
            type="button"
            onClick={atualizar}
            className="min-h-12 rounded-xl bg-acento px-5 text-[19px] font-bold text-white transition-transform active:scale-95"
          >
            Atualizar
          </button>
        ) : (
          <BotaoSecundario
            className="w-32 shrink-0 py-2 leading-tight disabled:opacity-50"
            disabled={ocupado}
            onClick={() => void procurarVersao(registro, setBusca)}
          >
            Procurar atualização
          </BotaoSecundario>
        )}
      </div>
      <p role="status" className="text-[16px] leading-snug font-medium">
        {resultado && <span className="block pt-3">{resultado}</span>}
      </p>
    </Cartao>
  )
}
