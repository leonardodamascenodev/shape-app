import { Aviso, BotaoTexto, Cartao } from '../../components/controles'
import { adiarLembrete } from '../../db/acoes'
import { useAcao } from '../../lib/acao'

export function LembreteBackup() {
  const { executar, erro, ocupado } = useAcao()
  return (
    <Cartao aria-label="Backup">
      <h2 className="text-[19px] font-semibold">Hora de fazer um backup</h2>
      <p className="mt-1 text-[16px] leading-snug text-texto-2">
        Seus dados existem só neste aparelho. Guarde uma cópia para não perder o histórico.
      </p>
      <div className="mt-4 flex gap-2">
        <a href="#/ajustes/backup" className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-controle text-[17px] font-semibold">
          Fazer backup
        </a>
        <BotaoTexto className="flex-1" disabled={ocupado} onClick={() => void executar(adiarLembrete)}>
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
