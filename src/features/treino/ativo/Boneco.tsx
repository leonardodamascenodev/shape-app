import { useState } from 'react'
import { GUIA } from '../guia'

export const foto = (id: string, i: number) => `${import.meta.env.BASE_URL}exercicios/${id}-${i}.webp`

/** Miniatura, sempre ao lado do nome. Alterna as duas posições do exercício. Com movimento reduzido, mostra as duas lado a lado. */
export function Boneco({ exercicio, className = '' }: { exercicio: string; className?: string }) {
  const [falhou, setFalhou] = useState(false)
  if (falhou) return null
  // A primeira foto da prancha é a pessoa ainda ajoelhada.
  const guia = GUIA[exercicio]
  const posicoes = exercicio === 'prancha' ? [1] : guia?.soInicio ? [guia.comeca ?? 0] : [0, 1]
  return (
    <div aria-hidden className={`boneco relative flex overflow-hidden bg-[#141416] ${className}`}>
      {posicoes.map((i) => (
        <img
          key={i}
          src={foto(exercicio, i)}
          alt=""
          draggable={false}
          onError={() => setFalhou(true)}
          className={`min-w-0 flex-1 object-contain ${posicoes.length > 1 ? 'alterna' : ''}`}
        />
      ))}
    </div>
  )
}
