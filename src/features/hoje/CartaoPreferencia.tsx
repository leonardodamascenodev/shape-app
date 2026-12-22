import { Aviso, BotaoSecundario, Cartao } from '../../components/controles'
import { escolherPreferencia } from '../../db/acoes'
import { useAcao } from '../../lib/acao'
import type { Preferencia } from '../treino/plano'

/** Para quem fez o onboarding antes de a pergunta existir. Some depois da escolha. */
export function CartaoPreferencia({ emTreino, editadas, aoMudar }: { emTreino: boolean; /** Alguma ficha foi editada. */ editadas: boolean; aoMudar: () => void }) {
  const { executar, erro, ocupado } = useAcao()
  const escolher = (p: Preferencia) =>
    void executar(async () => {
      await escolherPreferencia(p)
      aoMudar()
    })
  return (
    <Cartao aria-label="Equipamento">
      <h2 className="text-[19px] font-semibold">Máquinas ou peso livre?</h2>
      <p className="mt-1 text-[16px] leading-snug text-texto-2">
        Posso trocar barra e halteres por máquina ou polia, com as mesmas séries e repetições. Para ganhar músculo, os dois dão
        resultado parecido. Seu histórico fica guardado.
        {editadas && ' As fichas que você editou ficam como estão.'}
        {emTreino && ' O treino de agora não muda.'}
      </p>
      <div className="mt-4 flex gap-2">
        <BotaoSecundario className="flex-1" disabled={ocupado} onClick={() => escolher('maquinas')}>
          Prefiro máquinas
        </BotaoSecundario>
        <BotaoSecundario className="flex-1" disabled={ocupado} onClick={() => escolher('misto')}>
          Misto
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
