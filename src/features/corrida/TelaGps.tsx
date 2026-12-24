import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { BotaoPrincipal, Cartao } from '../../components/controles'
import { Tela } from '../../components/Tela'
import { banco } from '../../db/banco'
import { dataCurta, dataLocal, hora } from '../../lib/datas'
import { estaInstalado } from '../../lib/standalone'
import { AntesDeGravar } from './AntesDeGravar'
import { km } from './textos'

export function TelaGps() {
  const [conferindo, setConferindo] = useState(false)
  const dados = useLiveQuery(async () => ({
    testes: (await banco.testesGps.toArray()).filter((t) => t.fim !== null).reverse(),
    treinando: (await banco.emAndamento.count()) > 0,
  }))
  if (!dados) return null
  if (conferindo) return <AntesDeGravar aoCancelar={() => setConferindo(false)} />
  const impedimento = !estaInstalado()
    ? 'Abra o Shape pelo ícone da Tela de Início: o teste vale para o app instalado.'
    : dados.treinando
      ? 'Termine o treino em andamento antes de testar o GPS.'
      : null
  return (
    <Tela titulo="Teste de GPS" voltar={{ href: '#/ajustes', nome: 'Ajustes' }}>
      <p className="mt-3 text-[17px] leading-snug">
        Experimental. Grava um percurso e mostra se o GPS do iPhone serve para uma futura seção de corrida.
      </p>
      <Cartao className="mt-4 space-y-2 text-[17px] leading-snug">
        <p>A localização fica só neste aparelho. O Shape só pede quando você toca em Começar.</p>
        <p className="font-semibold">Os percursos não entram no backup, e apagar o app apaga os percursos.</p>
      </Cartao>
      <div className="mt-5">
        {impedimento ? <p className="text-[17px] leading-snug font-medium">{impedimento}</p> : <BotaoPrincipal onClick={() => setConferindo(true)}>Começar</BotaoPrincipal>}
      </div>
      {dados.testes.length > 0 && (
        <>
          <h2 className="mt-9 mb-3 text-[22px] font-bold tracking-tight">Testes feitos</h2>
          <ul className="overflow-hidden rounded-[20px] bg-superficie">
            {dados.testes.map((t) => {
              const quando = new Date(t.inicio)
              return (
                <li key={t.id} className="border-linha not-last:border-b">
                  <a href={`#/ajustes/gps/${t.id}`} className="flex min-h-14 items-center gap-3 py-2 pr-3 pl-5 active:bg-controle">
                    <span className="flex-1 text-[17px] font-semibold">
                      {dataCurta(dataLocal(quando))}, {hora(quando.toISOString())}
                    </span>{' '}
                    <span className="text-[16px] text-texto-2 tabular-nums">{km(t.resultado?.distancia ?? 0)} km</span>
                    <ChevronRight aria-hidden size={20} className="shrink-0 text-texto-2" />
                  </a>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Tela>
  )
}
