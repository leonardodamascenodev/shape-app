import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Aviso, BotaoPrincipal, BotaoSecundario } from '../../components/controles'
import { Tela } from '../../components/Tela'
import { anotarBackup } from '../../db/acoes'
import { arquivoDoBackup, enviarBackup, montarBackup } from '../../db/backup'
import type { Config } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import { dataPorExtenso, useHoje } from '../../lib/datas'
import { ImportarBackup } from './ImportarBackup'

const RESULTADO = {
  enviado: 'Backup salvo.',
  baixado: 'O arquivo foi para os downloads. Abra a pasta e confira.',
  cancelado: 'Backup cancelado. Nada foi salvo.',
}

export function TelaBackup({ config }: { config: Config | undefined }) {
  const hoje = useHoje()
  // Pronto antes do toque: o Safari recusa o Compartilhar se houver espera.
  const arquivo = useLiveQuery(async () => arquivoDoBackup(await montarBackup()), [hoje])
  const [mensagem, setMensagem] = useState<string | null>(null)
  // Num download, o navegador não diz se o arquivo foi mesmo salvo.
  const [conferir, setConferir] = useState(false)
  const { executar, erro, ocupado } = useAcao()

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
    <Tela titulo="Backup" voltar={{ href: '#/ajustes', nome: 'Ajustes' }}>
      <p className="mt-3 text-[17px] leading-snug">
        {config?.ultimoBackup ? `Último backup: ${dataPorExtenso(config.ultimoBackup)}` : 'Nenhum backup ainda'}
      </p>
      <p className="mt-2 text-[17px] leading-snug text-texto-2">
        Seus dados existem só neste aparelho. Se você apagar o app ou trocar de iPhone, o backup traz tudo de volta.
      </p>
      <BotaoPrincipal className="mt-6" disabled={!arquivo || ocupado} onClick={() => arquivo && exportar(arquivo)}>
        Salvar backup
      </BotaoPrincipal>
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
      <p className="mt-3 text-[16px] leading-snug text-texto-2">
        No iPhone, escolha “Salvar em Arquivos”. O arquivo não tem senha e contém dados de saúde: guarde num lugar só seu.
      </p>

      <h2 className="mt-10 text-[22px] font-bold tracking-tight">Restaurar</h2>
      <p className="mt-2 mb-4 text-[17px] leading-snug text-texto-2">
        Antes de trocar qualquer coisa, o Shape confere o arquivo e mostra o que há nele.
      </p>
      <ImportarBackup rotulo="Escolher arquivo de backup" substitui aoTerminar={() => setMensagem('Dados restaurados.')} />
    </Tela>
  )
}
