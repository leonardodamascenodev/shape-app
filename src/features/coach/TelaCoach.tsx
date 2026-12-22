import { Peca } from '../../components/Peca'
import { TelaEmBreve } from '../../components/TelaEmBreve'

export function TelaCoach() {
  return (
    <TelaEmBreve titulo="Coach" frase="Um personal com IA que lê a sua semana e sugere o próximo ajuste.">
      <Peca de={{ x: 60 }}>
        <path
          d="M166 36H302A28 28 0 0 1 330 64V130H166A28 28 0 0 1 138 102V64A28 28 0 0 1 166 36Z"
          className="fill-peca-2"
        />
        <rect x="168" y="62" width="130" height="12" rx="6" className="fill-superficie" />
        <rect x="168" y="90" width="84" height="12" rx="6" className="fill-superficie" />
      </Peca>
      <Peca ordem={3} de={{ x: -60 }}>
        <path
          d="M28 146H210A28 28 0 0 1 238 174V240A28 28 0 0 1 210 268H56A28 28 0 0 1 28 240Z"
          className="fill-acento"
        />
        <g className="fill-superficie">
          <rect x="82" y="201" width="102" height="12" rx="4" />
          <rect x="92" y="175" width="18" height="64" rx="7" />
          <rect x="156" y="175" width="18" height="64" rx="7" />
          <rect x="74" y="186" width="13" height="42" rx="5" />
          <rect x="179" y="186" width="13" height="42" rx="5" />
        </g>
      </Peca>
    </TelaEmBreve>
  )
}
