import { useState } from 'react'
import { BotaoPrincipal } from '../../components/controles'
import { Tela } from '../../components/Tela'
import type { Perfil } from '../../db/tipos'
import { dataValida, useHoje } from '../../lib/datas'
import { semMarmita } from './marmita'
import { SLOT_IDS } from './semana'
import { Dia } from './telas/Dia'
import { DiaDeCozinhar, Guardadas } from './telas/DiaDeCozinhar'
import { Numeros } from './telas/Numeros'
import { EditarResposta, PERGUNTAS_DIETA, perguntasDe, PrimeirasPerguntas, RESPOSTAS_INICIAIS } from './telas/Perguntas'
import { TelaRefeicao } from './telas/Refeicao'
import { Respostas } from './telas/Respostas'
import { DiaPassado, OQueCozinhar, Semana } from './telas/Semana'
import { SUGESTAO } from './telas/textos'
import { useCardapio } from './telas/useCardapio'

function Abertura({ aoComecar }: { aoComecar: () => void }) {
  return (
    <Tela titulo="Dieta">
      <p className="mt-4 text-[28px] leading-tight font-bold tracking-tight text-balance">Você não monta nada: o cardápio já vem calculado.</p>
      <p className="mt-4 text-[19px] leading-snug text-texto-2">
        Responda {perguntasDe(RESPOSTAS_INICIAIS).length} perguntas. O app monta a semana com comida comum, diz os gramas de cada prato e o que cozinhar em cada dia. Você segue e marca o que comeu.
      </p>
      <BotaoPrincipal className="mt-8" onClick={aoComecar}>
        Começar
      </BotaoPrincipal>
      <p className="mt-4 text-[16px] leading-snug text-texto-2">{SUGESTAO}</p>
    </Tela>
  )
}

export function TelaDieta({ perfil, sub }: { perfil: Perfil; sub: string | null }) {
  const hoje = useHoje()
  const [respondendo, setRespondendo] = useState(false)
  const cardapio = useCardapio(perfil, hoje)
  if (!cardapio) return null
  const { dieta, dias, passados, feitas, proprios } = cardapio
  if (!dieta) return respondendo ? <PrimeirasPerguntas aoSair={() => setRespondendo(false)} /> : <Abertura aoComecar={() => setRespondendo(true)} />

  const [tela, a = '', b = ''] = sub?.split('/') ?? []
  if (tela === 'respostas') {
    const pergunta = PERGUNTAS_DIETA.find((p) => p.campo === a)
    return pergunta ? <EditarResposta key={a} dieta={dieta} campo={pergunta.campo} /> : <Respostas dieta={dieta} proprios={proprios} />
  }
  if (tela === 'semana') return <Semana dieta={dieta} dias={dias} hoje={hoje} />
  if (tela === 'cozinhar' && dieta.modo === 'marmita' && !semMarmita(dias)) return <DiaDeCozinhar key={a} cardapio={{ ...cardapio, dieta }} qual={a} />
  if (tela === 'cozinhar') return (
    <OQueCozinhar dias={[...passados, ...dias]} hoje={hoje}>
      <Guardadas guardadas={cardapio.guardadas} hoje={hoje} />
    </OQueCozinhar>
  )
  if (tela === 'numeros') return <Numeros perfil={perfil} dieta={dieta} />
  if (tela === 'dia' && dataValida(a) && a < hoje) return <DiaPassado key={a} data={a} hoje={hoje} plano={passados.find((d) => d.data === a)} dieta={dieta} proprios={proprios} />
  const slot = SLOT_IDS.find((s) => s === b)
  const dia = tela === 'refeicao' && dias.find((d) => d.data === a)
  if (dia && slot) {
    return (
      <TelaRefeicao
        key={`${a}${b}`}
        data={dia.data}
        hoje={hoje}
        slot={slot}
        dieta={dieta}
        proprios={proprios}
        refeicao={dia.refeicoes.find((r) => r.slot === slot)}
        feita={dia.data === hoje ? feitas.find((f) => f.slot === slot) : undefined}
        voltar={dia.data === hoje ? { href: '#/dieta', nome: 'Dieta' } : { href: '#/dieta/semana', nome: 'Semana' }}
      />
    )
  }
  return <Dia perfil={perfil} cardapio={{ ...cardapio, dieta }} />
}
