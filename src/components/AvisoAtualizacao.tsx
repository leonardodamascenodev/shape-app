type Props = { visivel: boolean; aoAtualizar: () => void }

export function AvisoAtualizacao({ visivel, aoAtualizar }: Props) {
  return (
    <div role="status" className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+16px)]">
      {visivel && (
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-neutral-800 p-3 pl-5 text-white">
          <span>Tem versão nova do Shape.</span>
          <button
            type="button"
            onClick={aoAtualizar}
            className="min-h-12 rounded-xl bg-[#FC4C02] px-5 text-lg font-bold text-white"
          >
            Atualizar
          </button>
        </div>
      )}
    </div>
  )
}
