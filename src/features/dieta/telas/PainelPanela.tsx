import { useState } from 'react'
import { Aviso, BotaoPrincipal } from '../../../components/controles'
import { Painel } from '../../../components/Painel'
import { medirPanela } from '../../../db/dieta'
import type { Dieta } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { lerNumero } from '../../../lib/numeros'
import { ingrediente, type IngredienteId } from '../ingredientes'
import { Campo, Nota } from './partes'

/** A tabela só traz o valor cru. Com os dois pesos da panela, dá para servir já cozido. */
export function PainelPanela({ id, dieta, aoFechar }: { id: IngredienteId; dieta: Dieta; aoFechar: () => void }) {
  const antes = dieta.panelas[id]
  const [cru, setCru] = useState(antes ? String(antes.cru) : '')
  const [cozido, setCozido] = useState('')
  const { executar, ocupado, erro } = useAcao()
  return (
    <Painel protegido titulo={`Pesar ${ingrediente(id).curto} já cozido`} aoFechar={aoFechar}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void executar(() => medirPanela(id, lerNumero(cru) ?? 0, lerNumero(cozido) ?? 0)).then((ok) => ok && aoFechar())
        }}
      >
        <Campo rotulo="Peso cru de tudo o que foi para a panela" unidade="g" valor={cru} aoMudar={setCru} />
        <Campo rotulo="Peso de tudo depois de cozido e escorrido" unidade="g" valor={cozido} aoMudar={setCozido} />
        {erro && <Aviso>{erro}</Aviso>}
        <BotaoPrincipal type="submit" disabled={ocupado}>
          Usar o peso cozido
        </BotaoPrincipal>
      </form>
      <Nota>A tabela só traz o valor cru. O app faz a conta e mostra quanto servir já cozido. Vale até você medir outra panela.</Nota>
    </Painel>
  )
}
