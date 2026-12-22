import { useState } from 'react'
import { Aviso, BotaoSecundario, BotaoTexto, Cartao } from '../../components/controles'
import { registrarPeso } from '../../db/acoes'
import { dentro, LIMITES, type Peso } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import type { DataLocal } from '../../lib/datas'
import { formatar, lerNumero } from '../../lib/numeros'

export function CartaoPeso({ hoje, ultimo }: { hoje: DataLocal; ultimo: Peso | undefined }) {
  const [texto, setTexto] = useState(ultimo ? formatar(ultimo.kg) : '')
  const [corrigindo, setCorrigindo] = useState(false)
  const [falta, setFalta] = useState<string | null>(null)
  const { executar, erro, ocupado } = useAcao()

  if (ultimo?.data === hoje && !corrigindo) {
    return (
      <Cartao className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-semibold">Peso de hoje</h2>
          <p className="text-[34px] leading-tight font-bold tracking-tight tabular-nums">{formatar(ultimo.kg)} kg</p>
        </div>
        <BotaoTexto
          aria-label="Corrigir peso"
          onClick={() => {
            setTexto(formatar(ultimo.kg))
            setCorrigindo(true)
          }}
        >
          Corrigir
        </BotaoTexto>
      </Cartao>
    )
  }

  async function salvar() {
    const kg = lerNumero(texto)
    const [min, max] = LIMITES.pesoKg
    if (kg === null || !dentro(kg, LIMITES.pesoKg)) return setFalta(`Digite o peso entre ${min} e ${max} kg.`)
    setFalta(null)
    if (await executar(() => registrarPeso(kg))) setCorrigindo(false)
  }

  const mensagem = falta ?? erro
  return (
    <Cartao>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void salvar()
        }}
      >
        <h2 className="text-[17px] font-semibold">Peso de hoje</h2>
        <div className="mt-1 flex items-center gap-4">
          <label className="flex min-w-0 flex-1 items-baseline gap-2 border-b-2 border-linha focus-within:border-acento">
            <input
              aria-label="Peso em quilos"
              inputMode="decimal"
              autoComplete="off"
              maxLength={6}
              size={4}
              value={texto}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setTexto(e.target.value)}
              className="min-h-12 w-full min-w-0 bg-transparent text-[34px] font-bold tracking-tight tabular-nums outline-none"
            />
            <span aria-hidden className="text-[20px] font-semibold text-texto-2">
              kg
            </span>
          </label>
          <BotaoSecundario type="submit" aria-label="Salvar peso" disabled={ocupado}>
            Salvar
          </BotaoSecundario>
        </div>
        <p className="mt-3 text-[15px] leading-snug text-texto-2">De manhã, em jejum e depois do banheiro.</p>
        {mensagem && (
          <div className="mt-3">
            <Aviso>{mensagem}</Aviso>
          </div>
        )}
      </form>
    </Cartao>
  )
}
