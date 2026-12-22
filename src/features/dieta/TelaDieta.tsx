import { Peca } from '../../components/Peca'
import { TelaEmBreve } from '../../components/TelaEmBreve'

export function TelaDieta() {
  return (
    <TelaEmBreve titulo="Dieta" frase="Pese a comida, digite os gramas e veja as calorias e os macros na hora.">
      <rect x="69" y="212" width="220" height="60" rx="18" className="fill-peca-2" />
      <rect x="134" y="228" width="90" height="28" rx="8" className="fill-superficie" />
      <rect x="49" y="192" width="260" height="14" rx="7" className="fill-peca-1" />
      <Peca de={{ y: -70 }}>
        <path d="M79 100H279A100 86 0 0 1 79 100Z" className="fill-acento" />
      </Peca>
      <Peca ordem={2} de={{ y: -90 }}>
        <path d="M100 92A36 36 0 0 1 172 92Z" className="fill-peca-1" />
      </Peca>
      <Peca ordem={3} de={{ y: -90 }}>
        <path d="M180 92A40 52 0 0 1 260 92Z" className="fill-peca-2" />
      </Peca>
    </TelaEmBreve>
  )
}
