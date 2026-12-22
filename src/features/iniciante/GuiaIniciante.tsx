import { ArrowDown, ArrowUp, BicepsFlexed, Check, ChevronLeft, Clock, HandHelping, Info, Pin, Repeat2, Sparkles, SprayCan, TrendingUp, Users, Weight, Wind, type LucideIcon } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { BotaoPrincipal } from '../../components/controles'
import { verGuiaIniciante } from '../../db/acoes'
import type { Perfil } from '../../db/tipos'
import { rirDe } from '../treino/plano'

const quadro = 'grid h-[156px] place-items-center rounded-[24px] bg-superficie px-4'

/** Uma série de 12: as feitas cheias, as que sobram vazias. */
function EscalaDeReps({ sobram }: { sobram: number }) {
  const feitas = 12 - sobram
  return (
    <div className={quadro}>
      <div className="w-full">
        <div className="flex h-24 items-end gap-1.5">
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              className={`flex-1 rounded-md ${i < feitas ? 'bg-acento' : 'border-2 border-dashed border-texto-2'}`}
              // O esforço cresce a cada repetição.
              style={{ height: `${30 + i * 6.3}%` }}
            />
          ))}
        </div>
        <div className="mt-3 flex text-[16px] font-semibold">
          <span style={{ flex: feitas }}>Você faz</span>
          <span className="text-right text-texto-2" style={{ flex: sobram + 1.5 }}>
            Sobram
          </span>
        </div>
      </div>
    </div>
  )
}

/** Da carga leve à pesada, com quantas repetições sobram em cada uma. */
function Cargas({ rir }: { rir: string }) {
  return (
    <div className={quadro}>
      <div className="flex w-full items-end justify-around">
        {[
          { tamanho: 40, nome: 'Leve', nota: 'sobram 6' },
          { tamanho: 64, nome: 'Certa', nota: `sobram ${rir}` },
          { tamanho: 88, nome: 'Pesada', nota: 'sobra 0' },
        ].map(({ tamanho, nome, nota }, i) => (
          <div key={nome} className="text-center">
            <span
              className={`mx-auto grid place-items-center rounded-full ${i === 1 ? 'bg-acento' : 'bg-peca-2'}`}
              style={{ width: tamanho, height: tamanho }}
            >
              <span className="rounded-full bg-superficie" style={{ width: tamanho * 0.26, height: tamanho * 0.26 }} />
            </span>
            <p className="mt-2 text-[17px] leading-tight font-bold">{nome}</p>
            <p className="text-[16px] text-texto-2">{nota}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function Ar() {
  return (
    <div className={quadro}>
      <div className="flex w-full justify-around text-center">
        {[
          { Icone: ArrowUp, nome: 'Solta o ar', nota: 'no esforço', cor: 'text-acento-texto' },
          { Icone: ArrowDown, nome: 'Puxa o ar', nota: 'na volta', cor: 'text-texto-2' },
        ].map(({ Icone, nome, nota, cor }) => (
          <div key={nome}>
            <Icone aria-hidden size={72} strokeWidth={3} className={`mx-auto ${cor}`} />
            <p className="mt-1 text-[20px] leading-tight font-bold">{nome}</p>
            <p className="text-[17px] text-texto-2">{nota}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Uma ficha de 8–10 com todas as séries no topo: é o que libera a carga. */
const TopoDaFaixa = () => (
  <div className={quadro}>
    <div className="w-full">
      <p className="text-center text-[17px] font-medium text-texto-2">Ficha de 8–10 repetições</p>
      <div className="mt-3 flex gap-2">
        {[1, 2, 3].map((n) => (
          <div key={n} className="flex flex-1 items-center justify-center gap-1 rounded-2xl bg-controle py-3 text-[30px] leading-none font-bold tabular-nums">
            10
            <Check aria-hidden size={24} strokeWidth={3.5} className="text-certo" />
          </div>
        ))}
      </div>
    </div>
  </div>
)

/** Uma frase pronta para dizer em voz alta. */
const Fala = ({ children }: { children: string }) => (
  <div className={quadro}>
    <p className="rounded-[24px] rounded-bl-md bg-[#c23a00] px-5 py-4 text-[24px] leading-tight font-bold text-balance text-white">{children}</p>
  </div>
)

type Card = { titulo: string; visual: ReactNode; itens: [LucideIcon, string][] }

function cards(perfil: Perfil): Card[] {
  const rir = rirDe(perfil.experiencia)
  return [
    {
      titulo: 'Como escolher a carga',
      visual: <Cargas rir={rir} />,
      itens: [
        [Sparkles, 'O app sugere uma carga leve para testar.'],
        [Weight, 'Faça o que ele pede e diga quantas ainda sairiam.'],
        [TrendingUp, 'Em poucos testes ele acha a sua carga, sem ir ao limite.'],
      ],
    },
    {
      titulo: 'Repetições sobrando',
      visual: <EscalaDeReps sobram={Number(rir.at(-1))} />,
      itens: [
        [BicepsFlexed, `Sua ficha: pare com ${rir} sobrando`],
        [Info, 'Costuma sobrar mais do que parece, ainda mais no começo.'],
      ],
    },
    {
      titulo: 'Quando subir a carga',
      visual: <TopoDaFaixa />,
      itens: [
        [TrendingUp, 'No topo da faixa em todas as séries, com técnica boa? O app sobe a carga: "Hora de subir". Se o salto for grande, pede 2 repetições a mais antes.'],
        [BicepsFlexed, 'Iniciante não precisa ir até o limite.'],
        [Pin, 'É opcional: última série, em pino ou polia, já dominando o movimento.'],
      ],
    },
    {
      titulo: 'Respiração',
      visual: <Ar />,
      itens: [
        [Wind, 'Não prenda o ar. Se ficar tonto, pare e sente.'],
        [Repeat2, 'Perdeu o ritmo? Respire normal e continue.'],
      ],
    },
    {
      titulo: 'Regras da academia',
      visual: <Fala>Posso revezar com você?</Fala>,
      itens: [
        [Users, 'Aparelho ocupado? É só perguntar assim.'],
        [SprayCan, 'Devolva o pino e as anilhas, e limpe o banco.'],
        [Clock, 'No descanso, deixe outra pessoa usar.'],
      ],
    },
    {
      titulo: 'Vergonha de treinar',
      visual: <Fala>Pode me mostrar como regula?</Fala>,
      itens: [
        [Users, 'Ninguém está olhando tanto quanto parece.'],
        [Clock, 'No começo, prefira um horário vazio.'],
        [HandHelping, 'Não conhece o aparelho? Pergunte a um professor.'],
      ],
    },
  ]
}

/** Um card por vez, no ritmo da pessoa. */
export function GuiaIniciante({ perfil, voltar }: { perfil: Perfil; voltar: { href: string; nome: string } }) {
  const [n, setN] = useState(0)
  const titulo = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    // Se não gravar, o cartão só continua em Hoje.
    verGuiaIniciante().catch(() => {})
  }, [])
  useLayoutEffect(() => {
    titulo.current?.focus({ preventScroll: true })
  }, [n])
  const todos = cards(perfil)
  const card = todos[n]!
  const ultimo = n === todos.length - 1
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+var(--altura-barra)+var(--altura-faixa,0px)+16px)]">
      <a href={voltar.href} className="-ml-3 flex min-h-12 items-center self-start pr-3 text-[17px] font-medium text-acento-texto">
        <ChevronLeft aria-hidden size={26} />
        {voltar.nome}
      </a>
      <div role="img" aria-label={`Card ${n + 1} de ${todos.length}`} className="mt-1 mb-5 flex gap-1">
        {todos.map((c, i) => (
          <span key={c.titulo} className={`h-1.5 flex-1 rounded-full ${i <= n ? 'bg-acento' : 'bg-controle'}`} />
        ))}
      </div>
      {card.visual}
      <h1 ref={titulo} tabIndex={-1} className="mt-5 text-[30px] leading-[1.1] font-bold tracking-tight text-balance outline-none">
        {card.titulo}
      </h1>
      <ul className="mt-4 mb-4 space-y-3">
        {card.itens.map(([Icone, texto]) => (
          <li key={texto} className="flex items-start gap-3 text-[19px] leading-snug">
            <Icone aria-hidden size={26} className="shrink-0 text-acento-texto" />
            {texto}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex gap-2">
        {n > 0 && (
          <button type="button" aria-label="Voltar um card" onClick={() => setN(n - 1)} className="grid size-14 shrink-0 place-items-center rounded-2xl bg-controle">
            <ChevronLeft aria-hidden size={28} />
          </button>
        )}
        <BotaoPrincipal onClick={() => (ultimo ? void (window.location.hash = voltar.href) : setN(n + 1))}>{ultimo ? 'Pronto' : 'Próximo'}</BotaoPrincipal>
      </div>
    </main>
  )
}
