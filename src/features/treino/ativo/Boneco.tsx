import { useState } from 'react'

const foto = (id: string, i: 0 | 1) => `${import.meta.env.BASE_URL}exercicios/${id}-${i}.webp`

/** Alterna as duas posições do exercício. Com movimento reduzido, mostra as duas lado a lado. */
export function Boneco({ exercicio, nome, className = '' }: { exercicio: string; /** Sem nome, a foto é só enfeite ao lado de um texto. */ nome?: string; className?: string }) {
  const [falhou, setFalhou] = useState(false)
  if (falhou) return null
  // A primeira foto da prancha é a pessoa ainda ajoelhada.
  const posicoes = exercicio === 'prancha' ? ([1] as const) : ([0, 1] as const)
  return (
    <div {...(nome ? { role: 'img', 'aria-label': `Como fazer: ${nome}` } : { 'aria-hidden': true })} className={`boneco relative flex overflow-hidden bg-[#141416] ${className}`}>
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
