import type { Respostas } from '../../db/tipos'
import { dataLocal, idadeEm } from '../../lib/datas'
import { calcularMetas } from '../../lib/metas'
import { gerarPlano } from '../treino/plano'
import { ContaDasMetas } from './ContaDasMetas'
import { LIBERACAO } from './perguntas'

export function Resultado({ respostas }: { respostas: Respostas }) {
  const plano = gerarPlano(respostas)
  const metas = calcularMetas({
    ...respostas,
    idade: idadeEm(respostas.nascimento, dataLocal()),
    diasPorSemana: respostas.dias.length,
  })
  return (
    <>
      {respostas.prontidao.length > 0 && (
        <p className="mb-8 rounded-2xl bg-superficie p-5 text-[17px] leading-snug font-medium">{LIBERACAO}</p>
      )}
      <ContaDasMetas perfil={respostas} metas={metas} />
      <h2 className="mt-10 text-[24px] font-bold tracking-tight">Seus treinos</h2>
      <ol className="mt-3 divide-y divide-linha border-y border-linha">
        {plano.map((t) => (
          <li key={t.id} className="flex items-baseline justify-between gap-4 py-3">
            <span className="text-[17px] font-semibold">{t.nome}</span>
            <span className="shrink-0 text-[16px] text-texto-2 tabular-nums">
              {t.itens.length} exercícios, {t.minutos} min
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-[16px] leading-snug text-texto-2">
        A fila completa treina cada músculo cerca de 2 vezes. Termine cada série sentindo que ainda daria para fazer mais{' '}
        {plano[0]!.rir} repetições: perto do limite é onde o músculo cresce.
        {respostas.limitacoes.length > 0 && ' Já troquei os exercícios que forçam as regiões que você marcou.'}
      </p>
      <p className="mt-4 text-[16px] leading-snug text-texto-2">
        O Shape não substitui acompanhamento de médico, nutricionista ou educador físico.
      </p>
    </>
  )
}
