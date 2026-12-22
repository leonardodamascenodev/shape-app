import { ChevronRight } from 'lucide-react'
import { Aviso, BotaoSecundario } from '../../components/controles'
import { mudarFicha } from '../../db/ficha'
import type { Perfil } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import { duracao } from '../../lib/datas'
import { info } from './exercicios'
import { substituto, textoAlvo, trocarNaFicha } from './edicao'
import { sugestaoDeTroca } from './guia'
import type { ItemFicha, Treino } from './plano'
import { avisoDeLimitacao } from './textos'

/** O exercício não combina com uma limitação. Continua na ficha até a pessoa decidir. */
export function ItemLimitado({ treino, item, perfil }: { treino: Treino; item: ItemFicha; perfil: Perfil }) {
  const { executar, erro, ocupado } = useAcao()
  const aviso = avisoDeLimitacao(item.exercicio, perfil.limitacoes)
  if (!aviso) return null
  const troca = sugestaoDeTroca(item.exercicio, treino.itens.map((i) => i.exercicio), perfil.limitacoes, perfil.preferencia)
  return (
    <div className="pb-3">
      <p className="text-[16px] leading-snug font-semibold text-erro">{aviso}</p>
      {troca && (
        <BotaoSecundario
          className="mt-2 w-full py-2 text-left leading-snug"
          disabled={ocupado}
          onClick={() => void executar(() => mudarFicha(treino.id, (t) => trocarNaFicha(t, item.exercicio, troca)))}
        >
          Trocar por {info(troca).nome}
          <span className="block text-[15px] font-normal text-texto-2">{textoAlvo(substituto(item, troca))}</span>
        </BotaoSecundario>
      )}
      {erro && <Aviso>{erro}</Aviso>}
    </div>
  )
}

type Props = {
  treino: Treino
  /** Presente na ficha que ainda vai ser treinada: marca o que a limitação não permite. */
  perfil?: Perfil
  /** De onde a tela do exercício foi aberta, para o "voltar". */
  origem?: string
}

export function Ficha({ treino, perfil, origem }: Props) {
  return (
    <ul className="divide-y divide-linha">
      {treino.itens.map((i) => (
        <li key={i.exercicio}>
          <a
            href={`#/treino/exercicio/${i.exercicio}${origem ? `/${origem}` : ''}`}
            className="flex items-center gap-2 py-3 active:opacity-60"
          >
            <span className="flex-1">
              <span className="block text-[17px] leading-snug font-semibold">{i.nome}</span>
              <span className="mt-0.5 block text-[15px] text-texto-2">
                Descanso de {duracao(i.descanso)}
                {i.porLado && ', cada lado'}
                {perfil && i.testar && <span className="block font-semibold text-acento-texto">Teste de carga no próximo treino</span>}
              </span>
            </span>
            <span className="shrink-0 text-[19px] font-bold tracking-tight tabular-nums">
              {i.series} × {i.reps}
            </span>
            <ChevronRight aria-hidden size={18} className="-mr-1 shrink-0 text-texto-2" />
          </a>
          {perfil && <ItemLimitado treino={treino} item={i} perfil={perfil} />}
        </li>
      ))}
    </ul>
  )
}

/** Quando parar cada série. */
export function OrientacaoCarga({ treino, primeiraVolta }: { treino: Treino; primeiraVolta: boolean }) {
  return (
    <p className="text-[16px] leading-snug text-texto-2">
      {primeiraVolta
        ? `O app testa a carga com você, começando leve. No fim de cada série devem sobrar ${treino.rir} repetições.`
        : `Pare cada série quando ainda sobrar ${treino.rir} repetições.`}
    </p>
  )
}
