import { CircleCheck } from 'lucide-react'
import * as m from 'motion/react-m'
import { useState } from 'react'
import { Aviso, BotaoPrincipal, BotaoSecundario, BotaoTexto, Cartao } from '../../components/controles'
import { apagarTreino, marcarFeito } from '../../db/acoes'
import type { Perfil, TreinoFeito } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import { diaDaSemana, hora, type DataLocal } from '../../lib/datas'
import { Ficha, OrientacaoCarga } from '../treino/Ficha'
import { proximoTreino } from '../treino/fila'
import type { Treino } from '../treino/plano'

type Props = { perfil: Perfil; hoje: DataLocal; plano: Treino[]; feitos: TreinoFeito[]; aoMudar: () => void }

export function CartaoTreino({ perfil, hoje, plano, feitos, aoMudar }: Props) {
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
        <BotaoTexto
          aria-label="Desfazer treino"
          className="mt-2 -mb-2 w-full"
          disabled={ocupado}
          onClick={() => mudar(() => apagarTreino(hoje))}
        >
          Desfazer
        </BotaoTexto>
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
      <div className="mt-2 mb-3">
        <OrientacaoCarga treino={proximo} primeiraVolta={feitos.length < plano.length} />
      </div>
      <Ficha treino={proximo} />
      {falha}
      <BotaoPrincipal className="mt-4" disabled={ocupado} onClick={() => mudar(() => marcarFeito(proximo.id))}>
        Marcar como feito
      </BotaoPrincipal>
    </Cartao>
  )
}
