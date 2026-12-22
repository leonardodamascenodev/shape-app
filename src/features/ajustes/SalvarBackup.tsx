import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Aviso, BotaoPrincipal, BotaoSecundario } from '../../components/controles'
import { anotarBackup } from '../../db/acoes'
import { arquivoDoBackup, enviarBackup, montarBackup } from '../../db/backup'
import { useAcao } from '../../lib/acao'
import { useHoje } from '../../lib/datas'

const RESULTADO = {
  enviado: 'Backup salvo.',
  baixado: 'O arquivo foi para os downloads. Abra a pasta e confira.',
  cancelado: 'Backup cancelado. Nada foi salvo.',
}

/** Exporta os dados do aparelho e diz o que aconteceu. */
export function SalvarBackup({ rotulo, secundario }: { rotulo: string; secundario?: boolean }) {
  const hoje = useHoje()
  // Pronto antes do toque: o Safari recusa o Compartilhar se houver espera.
  const arquivo = useLiveQuery(async () => arquivoDoBackup(await montarBackup()), [hoje])
  const [mensagem, setMensagem] = useState<string | null>(null)
  // Num download, o navegador não diz se o arquivo foi mesmo salvo.
  const [conferir, setConferir] = useState(false)
  const { executar, erro, ocupado } = useAcao()
  const Botao = secundario ? BotaoSecundario : BotaoPrincipal

  function exportar(pronto: File) {
    setMensagem(null)
    setConferir(false)
    void executar(async () => {
      const resultado = await enviarBackup(pronto)
      if (resultado === 'enviado') await anotarBackup()
      setConferir(resultado === 'baixado')
      setMensagem(RESULTADO[resultado])
    })
  }

  return (
    <>
      <Botao className={secundario ? 'w-full' : ''} disabled={!arquivo || ocupado} onClick={() => arquivo && exportar(arquivo)}>
        {rotulo}
      </Botao>
      <div role="status">{mensagem && <p className="mt-3 text-[17px] font-medium">{mensagem}</p>}</div>
      {conferir && (
        <BotaoSecundario
          className="mt-3 w-full"
          disabled={ocupado}
          onClick={async () => {
            if (await executar(anotarBackup)) {
              setConferir(false)
              setMensagem('Backup salvo.')
            }
          }}
        >
          O arquivo está lá
        </BotaoSecundario>
      )}
      {erro && (
        <div className="mt-3">
          <Aviso>{erro}</Aviso>
        </div>
      )}
    </>
  )
}
