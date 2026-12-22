import { Peca } from '../../components/Peca'
import { TelaEmBreve } from '../../components/TelaEmBreve'

export function TelaTreino() {
  return (
    <TelaEmBreve
      titulo="Treino"
      frase="Série por série, com o boneco mostrando o exercício e o descanso no tempo certo."
    >
      <Peca de={{ x: 120, rotate: 90 }}>
        <circle cx="222" cy="176" r="164" className="fill-acento" />
        <circle cx="222" cy="176" r="142" strokeWidth="5" className="fill-none stroke-superficie" />
        {[0, 120, 240].map((giro) => (
          <rect
            key={giro}
            x="180"
            y="64"
            width="84"
            height="30"
            rx="15"
            transform={`rotate(${giro} 222 176)`}
            className="fill-superficie"
          />
        ))}
        <circle cx="222" cy="176" r="50" className="fill-peca-1" />
        <circle cx="222" cy="176" r="22" className="fill-superficie" />
      </Peca>
    </TelaEmBreve>
  )
}
