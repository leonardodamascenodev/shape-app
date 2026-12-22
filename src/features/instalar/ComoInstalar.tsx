import { Compass, Share, SquarePlus, type LucideIcon } from 'lucide-react'

const passos: { Icone: LucideIcon; titulo: string; detalhe: string }[] = [
  {
    Icone: Compass,
    titulo: 'Abra esta página no Safari',
    detalhe: 'Dentro do Instagram ou do WhatsApp não dá para instalar.',
  },
  {
    Icone: Share,
    titulo: 'Toque em Compartilhar',
    detalhe: 'Se o botão não aparecer, toque antes nos três pontinhos.',
  },
  {
    Icone: SquarePlus,
    titulo: 'Escolha “Adicionar à Tela de Início”',
    detalhe: 'Depois, abra o Shape pelo ícone.',
  },
]

export function ComoInstalar({ aoContinuar }: { aoContinuar: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-6 pt-[calc(env(safe-area-inset-top)+40px)] pb-[calc(env(safe-area-inset-bottom)+20px)]">
      <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" className="size-20 rounded-[18px]" />
      <h1 className="mt-6 text-[34px] leading-[1.1] font-bold tracking-tight text-balance">
        Coloque o Shape na tela do seu iPhone
      </h1>
      <ol className="mt-9 space-y-7">
        {passos.map(({ Icone, titulo, detalhe }) => (
          <li key={titulo} className="flex gap-4">
            <Icone aria-hidden size={28} className="mt-0.5 shrink-0 text-acento-texto" />
            <div>
              <p className="text-[19px] leading-snug font-semibold">{titulo}</p>
              <p className="mt-1 text-[16px] leading-snug text-texto-2">{detalhe}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-auto pt-9">
        <p className="text-[15px] leading-snug text-texto-2">
          Use sempre pelo ícone: o que você registrar aqui no navegador não passa para o app instalado.
        </p>
        <button
          type="button"
          onClick={aoContinuar}
          className="mt-4 min-h-13 w-full rounded-2xl bg-superficie text-[17px] font-semibold transition-transform active:scale-[0.98]"
        >
          Continuar no navegador
        </button>
      </div>
    </main>
  )
}
