import { useState } from 'react'
import { Tela } from '../../components/Tela'
import type { Config } from '../../db/tipos'
import { dataPorExtenso } from '../../lib/datas'
import { ImportarBackup } from './ImportarBackup'
import { SalvarBackup } from './SalvarBackup'

export function TelaBackup({ config }: { config: Config | undefined }) {
  const [restaurado, setRestaurado] = useState(false)
  return (
    <Tela titulo="Backup" voltar={{ href: '#/ajustes', nome: 'Ajustes' }}>
      <p className="mt-3 text-[17px] leading-snug">
        {config?.ultimoBackup ? `Último backup: ${dataPorExtenso(config.ultimoBackup)}` : 'Nenhum backup ainda'}
      </p>
      <p className="mt-2 mb-6 text-[17px] leading-snug text-texto-2">
        Seus dados existem só neste aparelho. Se você apagar o app ou trocar de iPhone, o backup traz tudo de volta.
      </p>
      <SalvarBackup rotulo="Salvar backup" />
      <p className="mt-3 text-[16px] leading-snug text-texto-2">
        No iPhone, escolha “Salvar em Arquivos”. O arquivo não tem senha e contém dados de saúde: guarde num lugar só seu.
      </p>

      <h2 className="mt-10 text-[22px] font-bold tracking-tight">Restaurar</h2>
      <p className="mt-2 mb-4 text-[17px] leading-snug text-texto-2">
        Antes de trocar qualquer coisa, o Shape confere o arquivo e mostra o que há nele.
      </p>
      <ImportarBackup rotulo="Escolher arquivo de backup" substitui aoTerminar={() => setRestaurado(true)} />
      <div role="status">{restaurado && <p className="mt-3 text-[17px] font-medium">Dados restaurados.</p>}</div>
    </Tela>
  )
}
