import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useLayoutEffect, useState } from 'react'
import { Arrastar } from '../../components/Arrastar'
import { Aviso, BotaoPrincipal, BotaoSecundario } from '../../components/controles'
import { apagarTeste, interromper, pontosDe, retomarTeste } from '../../db/gps'
import type { TesteGps } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import { hora } from '../../lib/datas'
import { Gravando } from './Gravando'
import { calcular } from './percurso'
import { km, tempo } from './textos'
import { Tracado } from './Tracado'
import { nesteAppAberto } from './useGravacao'

function Interrompido({ teste, aoContinuar }: { teste: TesteGps; aoContinuar: () => void }) {
  const id = teste.id!
  const pontos = useLiveQuery(() => pontosDe(id), [id])
  const { executar, erro, ocupado } = useAcao()
  if (!pontos) return null
  const ultimo = pontos.at(-1)
  const percurso = calcular(pontos, { ...teste, fim: ultimo?.t ?? teste.inicio })
  return (
    <main className="mx-auto max-w-xl px-4 pt-[calc(env(safe-area-inset-top)+44px)] pb-[calc(env(safe-area-inset-bottom)+20px)]">
      <h1 className="text-[36px] leading-tight font-bold tracking-tight">Teste interrompido</h1>
      <p className="mt-3 text-[17px] leading-snug">
        O Shape fechou durante o teste de GPS. {ultimo ? `O último ponto salvo é das ${hora(new Date(ultimo.em).toISOString())}.` : 'Nenhum ponto tinha sido salvo.'}
      </p>
      <p className="mt-2 mb-4 text-[17px] leading-snug font-semibold tabular-nums">
        Salvo: {km(percurso.distancia)} km em {tempo(percurso.total)}
      </p>
      <Tracado percurso={percurso} />
      <p className="mt-4 mb-5 text-[16px] leading-snug text-texto-2">Se continuar, o tempo com o app fechado entra como falha e não soma distância.</p>
      {erro && (
        <div className="mb-3">
          <Aviso>{erro}</Aviso>
        </div>
      )}
      <BotaoPrincipal
        disabled={ocupado}
        onClick={async () => {
          if (await executar(() => retomarTeste(id))) aoContinuar()
        }}
      >
        Continuar gravando
      </BotaoPrincipal>
      <BotaoSecundario
        className="mt-3 min-h-14 w-full"
        disabled={ocupado}
        onClick={() =>
          void executar(async () => {
            await interromper(id)
            window.location.hash = `#/ajustes/gps/${id}`
          })
        }
      >
        Encerrar aqui
      </BotaoSecundario>
      <div className="mt-8">
        <Arrastar rotulo="Apagar teste" perigo desativado={ocupado} aoConcluir={() => void executar(() => apagarTeste(id))} />
      </div>
    </main>
  )
}

/** Com um teste aberto, o app inteiro é ele. Depois de fechar e abrir, gravar só recomeça com um toque. */
export function TesteAberto({ teste }: { teste: TesteGps }) {
  const [gravando, setGravando] = useState(nesteAppAberto.gravando)
  useEffect(
    () => () => {
      nesteAppAberto.gravando = false
    },
    [],
  )
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [gravando])
  return gravando ? <Gravando teste={teste} /> : <Interrompido teste={teste} aoContinuar={() => setGravando(true)} />
}
