import { useState } from 'react'
import { Aviso, BotaoPrincipal, BotaoSecundario } from '../../components/controles'
import { Painel } from '../../components/Painel'
import { adiarVolta, pausar, perguntarVolta, voltarATreinar } from '../../db/dieta'
import type { Perfil } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import { dataCurta, dataValida, somarDias, type DataLocal } from '../../lib/datas'
import { MOVIMENTOS, type Movimento } from '../../lib/metas'
import { Escolha } from '../onboarding/perguntas'

function PainelPausa({ hoje, aoFechar }: { hoje: DataLocal; aoFechar: () => void }) {
  const [movimento, setMovimento] = useState<Movimento>('anda')
  const [volta, setVolta] = useState('')
  const [falta, setFalta] = useState(false)
  const { executar, ocupado, erro } = useAcao()
  return (
    <Painel protegido titulo="Estou sem treinar" aoFechar={aoFechar}>
      <p className="mb-5 text-[17px] leading-snug text-texto-2">As calorias passam a manter o seu peso, sem contar os treinos. A proteína continua, para segurar o músculo.</p>
      <h3 className="mb-3 text-[19px] font-semibold">Como é o seu dia?</h3>
      <Escolha valor={movimento} aoEscolher={setMovimento} opcoes={(Object.keys(MOVIMENTOS) as Movimento[]).map((valor) => ({ valor, ...MOVIMENTOS[valor] }))} />
      <label className="mt-6 flex min-h-14 items-center justify-between gap-3 text-[17px] font-semibold">
        Quando volta, se souber
        <input type="date" min={somarDias(hoje, 1)} value={volta} onChange={(e) => setVolta(e.target.value)} className="min-h-12 rounded-xl bg-controle px-3 text-[17px]" />
      </label>
      {(falta || erro) && <Aviso>{erro ?? 'Escolha uma data depois de hoje, ou deixe em branco.'}</Aviso>}
      <BotaoPrincipal
        className="mt-5"
        disabled={ocupado}
        onClick={() => {
          if (volta && (!dataValida(volta) || volta <= hoje)) return setFalta(true)
          void executar(() => pausar(movimento, volta || null)).then((ok) => ok && aoFechar())
        }}
      >
        Ajustar as metas
      </BotaoPrincipal>
    </Painel>
  )
}

/** Fica dentro do card de metas: é nele que a mudança aparece. */
export function PausaNoTreino({ perfil, hoje, ultimoTreino }: { perfil: Perfil; hoje: DataLocal; ultimoTreino: DataLocal | undefined }) {
  const [aberto, setAberto] = useState(false)
  const { executar, ocupado, erro } = useAcao()
  const { pausa } = perfil
  const pergunta = perguntarVolta(perfil, hoje, ultimoTreino)
  return (
    <div className="mt-4 border-t border-linha pt-3">
      {!pausa ? (
        <BotaoSecundario className="w-full" onClick={() => setAberto(true)}>
          Estou sem treinar
        </BotaoSecundario>
      ) : (
        <>
          <p role={pergunta ? 'status' : undefined} className="mb-3 text-[16px] leading-snug">
            {pergunta ? 'Voltou a treinar? As metas de treino voltam junto.' : `Sem treinar desde ${dataCurta(pausa.desde)}: a meta mantém o peso.${pausa.volta ? ` Pergunto de novo em ${dataCurta(pausa.volta)}.` : ''}`}
          </p>
          <div className="flex gap-2">
            <BotaoSecundario className="flex-1" disabled={ocupado} onClick={() => void executar(voltarATreinar)}>
              Voltei a treinar
            </BotaoSecundario>
            {pergunta && (
              <BotaoSecundario className="flex-1" disabled={ocupado} onClick={() => void executar(adiarVolta)}>
                Ainda não
              </BotaoSecundario>
            )}
          </div>
          {erro && <Aviso>{erro}</Aviso>}
        </>
      )}
      {aberto && <PainelPausa hoje={hoje} aoFechar={() => setAberto(false)} />}
    </div>
  )
}
