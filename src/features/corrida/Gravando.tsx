import { useMemo, useState } from 'react'
import { Arrastar } from '../../components/Arrastar'
import { Aviso, BotaoSecundario, Cartao } from '../../components/controles'
import type { PontoGps, TesteGps } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import { ComoLiberar } from './ComoLiberar'
import { ModoBolso } from './ModoBolso'
import { calcular, ritmoAgora, ritmoMedio } from './percurso'
import { km, raio, ritmo, tempo, vezes } from './textos'
import { Tracado } from './Tracado'
import { useGravacao } from './useGravacao'

/** Depois disso sem ponto bom, a pessoa precisa saber. */
const SEM_SINAL_MS = 10_000

function Numero({ rotulo, children }: { rotulo: string; children: string }) {
  return (
    <div className="text-center">
      <p className="text-[28px] leading-tight font-bold tracking-tight tabular-nums">{children}</p>
      <p className="text-[15px] text-texto-2">{rotulo}</p>
    </div>
  )
}

function Numeros({ teste, pontos, agora }: { teste: TesteGps; pontos: PontoGps[]; agora: number }) {
  // Entre um ponto e outro só o relógio anda; a falha em aberto pode esperar 5 segundos.
  const passo = Math.floor(agora / 5000)
  const percurso = useMemo(() => calcular(pontos, teste, Date.now()), [pontos, teste, passo])
  const primeiro = percurso.trechos[0]?.pontos[0]
  const ultimo = percurso.trechos.at(-1)?.pontos.at(-1)
  const calado = ultimo ? agora - ultimo.t : 0
  const semSinal = calado > SEM_SINAL_MS
  const precisao = pontos.at(-1)?.precisao
  return (
    <>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h1 className="text-[20px] font-bold">Gravando</h1>
        <p className="text-[17px] font-semibold text-texto-2 tabular-nums">{precisao === undefined ? 'GPS…' : `GPS ${raio(precisao)}`}</p>
      </div>
      <p className="mt-1 text-center text-[76px] leading-none font-bold tracking-tighter tabular-nums">
        <span>{km(percurso.distancia)}</span>
        <span className="ml-1.5 text-[24px] tracking-normal text-texto-2">km</span>
      </p>
      <div className="mt-4 grid grid-cols-3 gap-2">
        <Numero rotulo="tempo">{tempo(primeiro ? agora - primeiro.t : 0)}</Numero>
        <Numero rotulo="ritmo agora">{semSinal ? '–' : ritmo(ritmoAgora(percurso, agora))}</Numero>
        <Numero rotulo="ritmo médio">{ritmo(ritmoMedio(percurso))}</Numero>
      </div>
      <div className="mt-4">
        <Tracado percurso={percurso} altura={190} />
      </div>
      <p role="status" className="mt-3 min-h-6 text-center text-[17px] leading-snug font-semibold">
        {!primeiro
          ? 'Esperando sinal bom para começar a contar'
          : semSinal
            ? `Sem sinal há ${calado < 60_000 ? `${Math.floor(calado / 1000)} s` : tempo(calado)}`
            : percurso.falhas.length > 0 && `Sem sinal: ${vezes(percurso.falhas.length)}, ${tempo(percurso.semSinal)} no total`}
      </p>
    </>
  )
}

export function Gravando({ teste }: { teste: TesteGps }) {
  const { pontos, agora, naoSalvos, negada, tela, encerrar, pedirDeNovo } = useGravacao(teste)
  const [bolso, setBolso] = useState(false)
  const { executar, erro, ocupado } = useAcao()

  const telaRuim = tela === 'negada' || tela === 'caiu' || tela === 'sem-suporte'
  if (bolso) {
    const aviso = negada
      ? 'A localização foi desligada. O teste parou de gravar.'
      : naoSalvos
        ? 'Os pontos não estão sendo salvos. Não feche o Shape.'
        : telaRuim
          ? 'A tela pode apagar e interromper o teste.'
          : null
    return <ModoBolso aviso={aviso} aoDestravar={() => setBolso(false)} />
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+12px)]">
      <Numeros teste={teste} pontos={pontos} agora={agora} />
      <div className="mt-2 space-y-2 empty:hidden">
        {telaRuim && <Aviso>A tela pode apagar e interromper o teste. Desligue o Modo Pouca Energia. O Shape tenta de novo quando você sair e voltar.</Aviso>}
        {naoSalvos && <Aviso>Os pontos não estão sendo salvos. Libere espaço no iPhone e não feche o Shape: ele continua tentando.</Aviso>}
        {erro && <Aviso>{erro}</Aviso>}
      </div>
      {negada && (
        <Cartao className="mt-3">
          <p className="mb-3 text-[19px] font-bold">A localização foi desligada</p>
          <ComoLiberar />
          <BotaoSecundario className="mt-4 w-full" onClick={pedirDeNovo}>
            Pedir de novo
          </BotaoSecundario>
        </Cartao>
      )}
      <div className="mt-auto space-y-3 pt-4">
        <BotaoSecundario className="min-h-14 w-full" onClick={() => setBolso(true)}>
          Modo bolso
        </BotaoSecundario>
        <Arrastar
          rotulo="Encerrar teste"
          perigo
          desativado={ocupado}
          aoConcluir={() =>
            void executar(async () => {
              await encerrar()
              window.location.hash = `#/ajustes/gps/${teste.id}`
            })
          }
        />
      </div>
    </main>
  )
}
