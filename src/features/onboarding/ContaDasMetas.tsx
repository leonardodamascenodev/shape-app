import { type DadosPerfil, type Perfil } from '../../db/tipos'
import { PISO_KCAL, subiuAoPiso, type Metas } from '../../lib/metas'
import { formatar } from '../../lib/numeros'

const MOTIVO = {
  ganhar: 'Para ganhar massa com pouca gordura, a meta fica um pouco acima disso.',
  manter: 'Para manter o peso, a meta acompanha o gasto.',
  definir: 'Para definir sem perder músculo, a meta fica 15% abaixo, nunca menor que o gasto em repouso.',
}

/** Cada meta com a conta que levou a ela. */
export function ContaDasMetas({ perfil, metas, gravidez }: { perfil: Pick<DadosPerfil, 'sexo' | 'objetivo' | 'dias'> & Pick<Perfil, 'pausa'>; metas: Metas; gravidez?: boolean }) {
  const { pausa } = perfil
  const motivo = gravidez && metas.kcal >= metas.gasto && perfil.objetivo === 'definir'
    ? 'Na gravidez e na amamentação, a meta não fica abaixo do gasto.'
    : pausa
    ? 'Enquanto você não treina, a meta acompanha o gasto, para manter o peso.'
    : subiuAoPiso(perfil, metas)
    ? `A meta sobe por segurança: abaixo do mínimo de ${formatar(PISO_KCAL[perfil.sexo])} kcal, só com acompanhamento profissional.`
    : MOTIVO[perfil.objetivo]
  const ajustado = metas.proteina < Math.round(2 * metas.pesoBase)
  const porKg = ajustado ? 'por kg de um peso ajustado à sua altura e às calorias' : 'por kg do seu peso'
  const linhas = [
    { valor: formatar(metas.proteina), unidade: 'g', nome: 'Proteína', motivo: `2 g ${porKg}, para construir e manter músculo. Divida em 4 ou 5 refeições.` },
    { valor: formatar(metas.carbo), unidade: 'g', nome: 'Carboidrato', motivo: 'O que falta para fechar as calorias. É o combustível do treino.' },
    { valor: formatar(metas.gordura), unidade: 'g', nome: 'Gordura', motivo: `0,95 g ${porKg}, o suficiente para os hormônios.` },
    { valor: formatar(metas.aguaMl / 1000), unidade: 'L', nome: 'Água', motivo: `37,5 ml ${porKg}, somando o dia todo.` },
  ]
  return (
    <>
      <p className="text-[64px] leading-none font-bold tracking-tighter tabular-nums">
        {formatar(metas.kcal)}
        <span className="ml-2 text-[24px] font-semibold tracking-normal text-texto-2">kcal por dia</span>
      </p>
      <p className="mt-3 text-[17px] leading-snug text-texto-2">
        Com {formatar(metas.pesoBase)} kg, seu corpo gasta cerca de {formatar(metas.tmb)} kcal em repouso e{' '}
        {formatar(metas.gasto)} no dia, {pausa ? 'sem contar treinos' : `contando ${perfil.dias.length} treinos por semana`}. {motivo}
      </p>
      <dl className="mt-5 divide-y divide-linha border-y border-linha">
        {linhas.map((l) => (
          <div key={l.nome} className="grid grid-cols-[96px_1fr] gap-x-3 py-3">
            <dt className="col-start-2 text-[17px] font-semibold">{l.nome}</dt>
            <dd className="col-start-1 row-span-2 row-start-1 text-[28px] leading-tight font-bold tracking-tight tabular-nums">
              {l.valor}
              <span className="ml-1 text-[17px] font-semibold text-texto-2">{l.unidade}</span>
            </dd>
            <dd className="col-start-2 mt-0.5 text-[15px] leading-snug text-texto-2">{l.motivo}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}
