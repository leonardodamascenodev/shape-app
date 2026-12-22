import { GUIA } from '../guia'
import type { Bloco, Tecnica } from '../tecnica'

/** O bloco da tela da série: o que conferir antes, a dica do dia ou o que acertar agora. */
export function BlocoDaSerie({ bloco }: { bloco: Bloco }) {
  const titulo = { conferir: 'Confira antes de começar', dica: 'Pense nisto', acertar: 'Acerte nesta série' }[bloco.tipo]
  return (
    <section aria-label={titulo} className="mt-4 rounded-[20px] bg-superficie px-4 py-3">
      <h2 className="text-[16px] font-medium text-texto-2">{titulo}</h2>
      {bloco.tipo === 'conferir' ? (
        <ul className="mt-1 space-y-1">
          {bloco.pontos.map((p) => (
            <li key={p} className="flex gap-2.5 text-[19px] leading-snug font-semibold">
              <span aria-hidden className="mt-[9px] size-2 shrink-0 rounded-full bg-acento" />
              {p}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-[19px] leading-snug font-semibold">{bloco.texto}</p>
      )}
    </section>
  )
}

const botao = (ativo: boolean) =>
  `min-h-13 rounded-2xl px-4 text-[18px] font-semibold ring-inset transition-transform active:scale-[0.98] ${
    ativo ? 'bg-superficie ring-3 ring-acento' : 'bg-controle'
  }`

/** Opcional: confirmar sem responder grava a série do mesmo jeito. Tocar de novo desfaz a resposta. */
export function DeuPraFazer({ exercicio, valor, aoMudar }: { exercicio: string; valor: Tecnica; aoMudar: (t: Tecnica) => void }) {
  const guia = GUIA[exercicio]
  if (!guia) return null
  const responder = (tecnica: 'deu' | 'nao') => aoMudar(valor.tecnica === tecnica ? {} : { tecnica })
  return (
    <div role="group" aria-label="Deu pra fazer assim?">
      <p aria-hidden className="mb-2 text-center text-[17px] font-medium text-texto-2">
        Deu pra fazer assim?
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" aria-pressed={valor.tecnica === 'deu'} onClick={() => responder('deu')} className={botao(valor.tecnica === 'deu')}>
          Deu
        </button>
        <button type="button" aria-pressed={valor.tecnica === 'nao'} onClick={() => responder('nao')} className={botao(valor.tecnica === 'nao')}>
          Não deu
        </button>
      </div>
      {valor.tecnica === 'nao' && (
        <div role="group" aria-label="Qual faltou?" className="mt-3">
          <p aria-hidden className="mb-2 text-center text-[17px] font-medium text-texto-2">
            Qual faltou?
          </p>
          <div className="grid gap-2">
            {guia.confere.map(({ texto }, i) => (
              <button
                key={texto}
                type="button"
                aria-pressed={valor.faltou === i}
                onClick={() => aoMudar(valor.faltou === i ? { tecnica: 'nao' } : { tecnica: 'nao', faltou: i as 0 | 1 })}
                className={botao(valor.faltou === i)}
              >
                {texto}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
