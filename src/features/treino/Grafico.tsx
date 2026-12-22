import { useState } from 'react'
import { dataCurta, dataPorExtenso } from '../../lib/datas'
import { formatar } from '../../lib/numeros'
import type { Ponto } from './evolucao'
import { textoCarga } from './textos'

const LARGURA = 320
const ALTURA = 84
const MARGEM = 12

type PropsLinha = { titulo: string; valor: string; /** Do menor ao maior: a altura do gráfico só mostra a diferença entre os dois. */ escala: string; valores: number[]; x: (i: number) => number; escolhido: number }

/** Uma medida, com a própria escala. Duas medidas nunca dividem o eixo. */
function Linha({ titulo, valor, escala, valores, x, escolhido }: PropsLinha) {
  const menor = Math.min(...valores)
  const maior = Math.max(...valores)
  const y = (v: number) => (maior === menor ? ALTURA / 2 : ALTURA - MARGEM - ((v - menor) / (maior - menor)) * (ALTURA - 2 * MARGEM))
  return (
    <div>
      <p className="flex items-baseline justify-between gap-3">
        <span className="text-[16px] text-texto-2">
          {titulo}
          <span className="block text-[15px] tabular-nums">{escala}</span>
        </span>
        <span className="text-[24px] leading-tight font-bold tracking-tight tabular-nums">{valor}</span>
      </p>
      <svg aria-hidden viewBox={`0 0 ${LARGURA} ${ALTURA}`} className="mt-1 block w-full overflow-visible">
        <line x1="0" x2={LARGURA} y1={ALTURA - 0.5} y2={ALTURA - 0.5} className="stroke-linha" />
        <line x1={x(escolhido)} x2={x(escolhido)} y1="0" y2={ALTURA} className="stroke-texto-2" strokeWidth="1" />
        <polyline
          points={valores.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
          fill="none"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          className="stroke-acento-texto"
        />
        {valores.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r={i === escolhido ? 7 : 4.5} strokeWidth="2" className="fill-acento-texto stroke-superficie" />
        ))}
      </svg>
    </div>
  )
}

/** Carga e repetições nos mesmos treinos, uma embaixo da outra. Tocar num treino mostra os números dele. */
export function Grafico({ exercicio, pontos, segundos }: { exercicio: string; pontos: Ponto[]; segundos: boolean }) {
  const [tocado, setTocado] = useState<number | null>(null)
  const escolhido = tocado ?? pontos.length - 1
  const ponto = pontos[escolhido]!
  const coluna = LARGURA / pontos.length
  const x = (i: number) => coluna * (i + 0.5)
  const medida = segundos ? 'Segundos por série' : 'Repetições por série'
  const escala = (valores: number[]) => {
    const [menor, maior] = [Math.min(...valores), Math.max(...valores)]
    return menor === maior ? 'Sem mudança' : `De ${formatar(menor)} a ${formatar(maior)}`
  }
  const cargas = pontos.map((p) => p.kg ?? 0)
  const reps = pontos.map((p) => p.n)
  const carga = (p: Ponto) => textoCarga(exercicio, p.kg)
  return (
    <div className="relative">
      <p className="mb-3 text-[17px] font-semibold first-letter:uppercase">{dataPorExtenso(ponto.data)}</p>
      <div className="space-y-5">
        {ponto.kg !== null && <Linha titulo="Carga" valor={carga(ponto)} escala={escala(cargas)} valores={cargas} x={x} escolhido={escolhido} />}
        <Linha titulo={medida} valor={formatar(ponto.n)} escala={escala(reps)} valores={reps} x={x} escolhido={escolhido} />
      </div>
      <p aria-hidden className="mt-1.5 flex justify-between text-[15px] text-texto-2 tabular-nums">
        <span>{dataCurta(pontos[0]!.data)}</span>
        <span>{dataCurta(pontos.at(-1)!.data)}</span>
      </p>
      {/* A coluna inteira responde ao toque, e arrastar o dedo de lado passa de um treino a outro. */}
      <div
        role="group"
        aria-label="Treinos do gráfico"
        onPointerMove={(e) => {
          const { left, width } = e.currentTarget.getBoundingClientRect()
          if (width) setTocado(Math.min(pontos.length - 1, Math.max(0, Math.floor(((e.clientX - left) / width) * pontos.length))))
        }}
        className="absolute inset-0 flex touch-pan-y"
      >
        {pontos.map((p, i) => (
          <button
            key={p.data}
            type="button"
            aria-pressed={i === escolhido}
            aria-label={`${dataPorExtenso(p.data)}: ${p.kg === null ? '' : `${carga(p)}, `}${formatar(p.n)} ${segundos ? 'segundos' : 'repetições'} por série`}
            onClick={() => setTocado(i)}
            className="h-full flex-1 touch-pan-y"
          />
        ))}
      </div>
    </div>
  )
}
