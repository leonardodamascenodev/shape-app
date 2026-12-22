import { Aviso, BotaoTexto, Cartao } from '../../components/controles'
import { verGuiaIniciante } from '../../db/acoes'
import { useAcao } from '../../lib/acao'

/** Para quem começou antes de o guia existir. Some ao abrir ou dispensar; o atalho no fim de Hoje fica. */
export function CartaoGuia({ aoMudar }: { aoMudar: () => void }) {
  const { executar, erro, ocupado } = useAcao()
  const dispensar = () =>
    void executar(async () => {
      await verGuiaIniciante()
      aoMudar()
    })
  return (
    <Cartao aria-label="Guia do iniciante">
      <h2 className="text-[19px] font-semibold">Novo na academia?</h2>
      <p className="mt-1 text-[16px] leading-snug text-texto-2">Como escolher a carga, respirar, revezar aparelho e perder a vergonha, em 6 cards curtos.</p>
      <div className="mt-4 flex gap-2">
        <a href="#/hoje/guia" className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-controle text-[17px] font-semibold">
          Abrir o guia
        </a>
        <BotaoTexto className="flex-1" disabled={ocupado} onClick={dispensar}>
          Agora não
        </BotaoTexto>
      </div>
      {erro && (
        <div className="mt-3">
          <Aviso>{erro}</Aviso>
        </div>
      )}
    </Cartao>
  )
}
