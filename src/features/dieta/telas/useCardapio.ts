import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { banco } from '../../../db/banco'
import { alvoDe, garantirCardapio } from '../../../db/dieta'
import type { AlimentoProprio, Dieta, Perfil, RefeicaoFeita } from '../../../db/tipos'
import type { DataLocal } from '../../../lib/datas'
import { refeicaoPermitida, type DiaPlano } from '../semana'

export type Cardapio = {
  hoje: DataLocal
  /** null: ainda não respondeu às perguntas. */
  dieta: Dieta | null
  dias: DiaPlano[]
  /** As de hoje. */
  feitas: RefeicaoFeita[]
  proprios: AlimentoProprio[]
  erro: boolean
}

/** O cardápio de hoje em diante. O que não passa pelas restrições de agora nunca chega à tela: o app refaz a semana. */
export function useCardapio(perfil: Perfil, hoje: DataLocal): Cardapio | undefined {
  const [erro, setErro] = useState(false)
  const dados = useLiveQuery(async () => {
    const [dieta, guardados, feitas, proprios] = await Promise.all([
      banco.dieta.get('eu'),
      banco.cardapio.where('data').aboveOrEqual(hoje).sortBy('data'),
      banco.refeicoes.where('data').equals(hoje).sortBy('em'),
      banco.alimentos.toArray(),
    ])
    const dias = dieta ? guardados.map((d) => ({ ...d, refeicoes: d.refeicoes.filter((r) => refeicaoPermitida(r, dieta)) })) : []
    return { hoje, dieta: dieta ?? null, dias, feitas, proprios, escondeu: dias.some((d, i) => d.refeicoes.length < guardados[i]!.refeicoes.length) }
  }, [hoje])
  const alvo = dados?.dieta ? JSON.stringify(alvoDe(perfil, dados.dieta)) : null
  const escondeu = dados?.escondeu
  useEffect(() => {
    if (!alvo) return
    garantirCardapio(hoje).then(
      () => setErro(false),
      () => setErro(true),
    )
  }, [hoje, alvo, escondeu])
  return dados && dados.hoje === hoje ? { ...dados, erro } : undefined
}
