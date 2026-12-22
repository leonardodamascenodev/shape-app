type Props = { visivel: boolean; aoAtualizar: () => void }

export function AvisoAtualizacao({ visivel, aoAtualizar }: Props) {
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+var(--altura-barra)+12px)] z-20 mx-auto max-w-lg"
    >
      {visivel && (
        <div className="flex items-center justify-between gap-4 rounded-[20px] bg-elevada p-3 pl-5 shadow-[0_8px_30px_rgb(0_0_0/0.25)]">
          <span className="text-[17px] leading-snug">Tem versão nova do Shape.</span>
          <button
            type="button"
            onClick={aoAtualizar}
            className="min-h-12 rounded-xl bg-acento px-5 text-[19px] font-bold text-white transition-transform active:scale-95"
          >
            Atualizar
          </button>
        </div>
      )}
    </div>
  )
}
