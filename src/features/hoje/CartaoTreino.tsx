import { CircleCheck } from 'lucide-react'
import * as m from 'motion/react-m'
import { useState } from 'react'
import { Arrastar } from '../../components/Arrastar'
import { Aviso, BotaoPrincipal, BotaoSecundario, BotaoTexto, Cartao } from '../../components/controles'
import { apagarTreino, marcarFeito } from '../../db/acoes'
import { descartarSessao, iniciarTreino, mudarSessao } from '../../db/sessao'
import type { Perfil, TreinoFeito } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import { dataPorExtenso, diaDaSemana, hora, type DataLocal } from '../../lib/datas'
import { prepararSom } from '../../lib/som'
import { Ficha, OrientacaoCarga } from '../treino/Ficha'
import { proximoTreino } from '../treino/fila'
import type { Treino } from '../treino/plano'
import { validas } from '../treino/cargas'
import { encerrar, parada, retomar, temSeries, type Sessao } from '../treino/sessao'

type Props = { perfil: Perfil; hoje: DataLocal; plano: Treino[]; feitos: TreinoFeito[]; sessao: Sessao | undefined; aoMudar: () => void }

function EmAndamento({ sessao, hoje }: { sessao: Sessao; hoje: DataLocal }) {
  const { executar, erro, ocupado } = useAcao()
  const feitas = sessao.itens.reduce((n, i) => n + validas(i).length, 0)
  const continuar = async () => {
    prepararSom()
    // Parado, só volta a conduzir o app depois de retomado.
    if (await executar(() => mudarSessao((s) => retomar(s, new Date())))) window.location.hash = '#/treino/ativo'
  }
  return (
    <Cartao>
      <h2 className="text-[28px] leading-tight font-bold tracking-tight">{sessao.ficha.nome}</h2>
      <p className="mt-1 text-[17px] text-texto-2">
        Em andamento{sessao.data !== hoje && ` desde ${dataPorExtenso(sessao.data)}`}, {feitas} {feitas === 1 ? 'série feita' : 'séries feitas'}
      </p>
      {sessao.concluindo && (
        <p className="mt-2 text-[17px] leading-snug font-medium">Há uma série sem confirmar. Continue o treino para registrar.</p>
      )}
      {erro && (
        <div className="mt-4">
          <Aviso>{erro}</Aviso>
        </div>
      )}
      <BotaoPrincipal className="mt-5" disabled={ocupado} onClick={() => void continuar()}>
        Continuar treino
      </BotaoPrincipal>
      {parada(sessao, Date.now()) && (
        <>
          {temSeries(sessao) && (
            <BotaoSecundario
              className="mt-3 min-h-14 w-full rounded-2xl"
              disabled={ocupado}
              onClick={() => void executar(() => mudarSessao((s) => retomar(encerrar(s), new Date())))}
            >
              Encerrar com o que foi feito
            </BotaoSecundario>
          )}
          <div className="-mx-3 mt-3">
            <Arrastar rotulo="Descartar treino" perigo desativado={ocupado} aoConcluir={() => void executar(descartarSessao)} />
          </div>
        </>
      )}
    </Cartao>
  )
}

export function CartaoTreino({ perfil, hoje, plano, feitos, sessao, aoMudar }: Props) {
  const [confirmando, setConfirmando] = useState(false)
  const [mesmoAssim, setMesmoAssim] = useState(false)
  const { executar, erro, ocupado } = useAcao()
  const feito = feitos.find((f) => f.data === hoje)
  const proximo = proximoTreino(plano, feitos)
  const mudar = (acao: () => Promise<void>) =>
    void executar(async () => {
      await acao()
      aoMudar()
    })
  const falha = erro && (
    <div className="mt-4">
      <Aviso>{erro}</Aviso>
    </div>
  )

  if (sessao) return <EmAndamento sessao={sessao} hoje={hoje} />

  if (feito) {
    return (
      <Cartao>
        <div className="flex items-start gap-4">
          <m.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }}>
            <CircleCheck aria-hidden size={44} className="text-acento-texto" />
          </m.span>
          <div>
            <h2 className="text-[24px] leading-tight font-bold tracking-tight">{feito.ficha.nome}</h2>
            <p className="mt-1 text-[17px] font-medium">Feito hoje{feito.feitoEm && ` às ${hora(feito.feitoEm)}`}</p>
            <p className="mt-1 text-[16px] text-texto-2">O próximo é {proximo.nome}.</p>
          </div>
        </div>
        {falha}
        {confirmando ? (
          <div className="mt-4">
            <p className="text-[17px] leading-snug">Isso apaga também as cargas e séries que você registrou.</p>
            <div className="mt-3 flex gap-2">
              <BotaoSecundario className="flex-1 text-erro" disabled={ocupado} onClick={() => mudar(() => apagarTreino(hoje))}>
                Apagar treino e séries
              </BotaoSecundario>
              <BotaoTexto onClick={() => setConfirmando(false)}>Cancelar</BotaoTexto>
            </div>
          </div>
        ) : (
          <BotaoTexto
            aria-label="Desfazer treino"
            className="mt-2 -mb-2 w-full"
            disabled={ocupado}
            onClick={() => (feito.sessao ? setConfirmando(true) : mudar(() => apagarTreino(hoje)))}
          >
            Desfazer
          </BotaoTexto>
        )}
      </Cartao>
    )
  }

  if (!perfil.dias.includes(diaDaSemana(hoje)) && !mesmoAssim) {
    return (
      <Cartao>
        <h2 className="text-[28px] leading-tight font-bold tracking-tight">Dia de descanso</h2>
        <p className="mt-2 text-[17px] leading-snug text-texto-2">
          O músculo cresce agora. Durma de 7 a 9 horas, bata os {perfil.metas.proteina} g de proteína e, se quiser, faça uma
          caminhada leve.
        </p>
        <BotaoSecundario className="mt-5 w-full" onClick={() => setMesmoAssim(true)}>
          Treinar hoje mesmo assim
        </BotaoSecundario>
      </Cartao>
    )
  }

  return (
    <Cartao>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[28px] leading-tight font-bold tracking-tight">{proximo.nome}</h2>
        <p className="shrink-0 text-[17px] text-texto-2 tabular-nums">{proximo.minutos} min</p>
      </div>
      <div className="mt-2">
        <OrientacaoCarga treino={proximo} primeiraVolta={feitos.length < plano.length} />
      </div>
      <BotaoPrincipal
        className="mt-4 mb-2 min-h-[72px] rounded-[24px] text-[24px]"
        disabled={ocupado}
        onClick={() => {
          prepararSom()
          mudar(() => iniciarTreino(proximo.id))
        }}
      >
        Iniciar treino
      </BotaoPrincipal>
      {falha}
      <Ficha treino={proximo} perfil={perfil} origem="hoje" />
      <BotaoTexto className="mt-2 -mb-2 w-full" disabled={ocupado} onClick={() => mudar(() => marcarFeito(proximo.id))}>
        Marcar como feito
      </BotaoTexto>
    </Cartao>
  )
}
