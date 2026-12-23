import type { ReactNode } from 'react'
import { Cartao } from '../../components/controles'
import type { Metas } from '../../lib/metas'
import { formatar } from '../../lib/numeros'

export function CartaoMetas({ metas, children }: { metas: Metas; children?: ReactNode }) {
  const macros = [
    { nome: 'Proteína', g: metas.proteina },
    { nome: 'Carboidrato', g: metas.carbo },
    { nome: 'Gordura', g: metas.gordura },
  ]
  return (
    <Cartao>
      <h2 className="text-[17px] font-semibold">Metas de comida</h2>
      <p className="text-[34px] leading-tight font-bold tracking-tight tabular-nums">
        {formatar(metas.kcal)}
        <span className="text-[17px] font-medium tracking-normal text-texto-2"> kcal por dia</span>
      </p>
      <dl className="mt-3 flex justify-between gap-3 border-t border-linha pt-3">
        {macros.map(({ nome, g }) => (
          <div key={nome} className="flex flex-col-reverse">
            <dt className="text-[15px] text-texto-2">{nome}</dt>
            <dd className="text-[22px] font-bold tracking-tight tabular-nums">{g} g</dd>
          </div>
        ))}
      </dl>
      {children}
    </Cartao>
  )
}
