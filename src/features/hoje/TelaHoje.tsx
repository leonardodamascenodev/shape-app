import { Peca } from '../../components/Peca'
import { TelaEmBreve } from '../../components/TelaEmBreve'

const anilhas = [
  { x: 72, altura: 236, cor: 'fill-acento' },
  { x: 116, altura: 236, cor: 'fill-acento' },
  { x: 160, altura: 176, cor: 'fill-peca-1' },
  { x: 204, altura: 120, cor: 'fill-peca-2' },
]

export function TelaHoje() {
  return (
    <TelaEmBreve titulo="Hoje" frase="Seu treino do dia, as metas de comida e o peso numa tela só.">
      <rect x="-10" y="143" width="300" height="14" rx="7" className="fill-peca-2" />
      <rect x="46" y="124" width="18" height="52" rx="6" className="fill-peca-2" />
      {anilhas.map(({ x, altura, cor }, i) => (
        <Peca key={x} ordem={i} de={{ x: 140 }}>
          <rect x={x} y={150 - altura / 2} width="36" height={altura} rx="12" className={cor} />
        </Peca>
      ))}
    </TelaEmBreve>
  )
}
