import { useState } from 'react'
import { BotaoSecundario } from '../../components/controles'
import type { Perfil } from '../../db/tipos'
import { Boneco } from './ativo/Boneco'
import { info } from './exercicios'
import { alternativas, catalogo } from './guia'

type Props = {
  /** O exercício que sai. Sem ele, é uma adição. */
  de?: string
  naFicha: string[]
  perfil: Perfil
  ocupado: boolean
  aoEscolher: (id: string) => void
}

/** Na troca, o mesmo músculo primeiro; o resto só com "Ver todos". O que a limitação proíbe não aparece. */
export function EscolherExercicio({ de, naFicha, perfil, ocupado, aoEscolher }: Props) {
  const [todos, setTodos] = useState(!de)
  const mesmos = de ? alternativas(de, naFicha, perfil.limitacoes, perfil.preferencia) : []
  const grupos = catalogo(naFicha, perfil.limitacoes, perfil.preferencia)
    .map((g) => ({ ...g, ids: g.ids.filter((id) => !mesmos.includes(id)) }))
    .filter((g) => g.ids.length)
  const lista = (ids: string[]) => (
    <div className="space-y-2">
      {ids.map((id) => (
        <button
          key={id}
          type="button"
          disabled={ocupado}
          onClick={() => aoEscolher(id)}
          className="flex w-full items-center gap-4 rounded-[20px] bg-superficie p-2 text-left ring-1 ring-linha transition-transform active:scale-[0.98]"
        >
          <Boneco exercicio={id} className="h-16 w-24 shrink-0 rounded-[14px]" />
          <span className="text-[18px] leading-snug font-semibold">{info(id).nome}</span>
        </button>
      ))}
    </div>
  )
  return (
    <div className="space-y-5">
      {de && (
        <section>
          <h3 className="mb-2 text-[17px] font-semibold text-texto-2">Mesmo músculo</h3>
          {mesmos.length ? lista(mesmos) : <p className="text-[17px] leading-snug">Não há outro para esse músculo fora da ficha e dentro das suas limitações.</p>}
        </section>
      )}
      {todos
        ? grupos.map((g) => (
            <section key={g.musculo}>
              <h3 className="mb-2 text-[17px] font-semibold text-texto-2">{g.musculo}</h3>
              {lista(g.ids)}
            </section>
          ))
        : grupos.length > 0 && (
            <BotaoSecundario className="w-full" onClick={() => setTodos(true)}>
              Ver todos
            </BotaoSecundario>
          )}
    </div>
  )
}
