import { Peca } from '../../components/Peca'
import { TelaEmBreve } from '../../components/TelaEmBreve'

export function TelaProgresso() {
  return (
    <TelaEmBreve titulo="Progresso" frase="Peso, medidas, fotos e cargas para você ver a evolução semana a semana.">
      <Peca de={{ x: -180 }}>
        <rect x="120" y="190" width="260" height="56" className="fill-peca-1" />
        {Array.from({ length: 14 }, (_, i) => (
          <rect
            key={i}
            x={218 + i * 13}
            y="190"
            width="4"
            height={i % 4 === 0 ? 34 : 18}
            className="fill-superficie"
          />
        ))}
      </Peca>
      <circle cx="122" cy="150" r="96" className="fill-acento" />
      <circle cx="122" cy="150" r="42" className="fill-superficie" />
      <circle cx="122" cy="150" r="20" className="fill-peca-2" />
    </TelaEmBreve>
  )
}
