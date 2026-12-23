import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { banco } from '../../../db/banco'
import { alvoDe, garantirCardapio, restantes } from '../../../db/dieta'
import type { AlimentoProprio, Dieta, Perfil, RefeicaoFeita } from '../../../db/tipos'
import { somarDias, type DataLocal } from '../../../lib/datas'
import { refeicaoPermitida, type DiaPlano } from '../semana'

export type Cardapio = {
  hoje: DataLocal
  /** null: ainda não respondeu às perguntas. */
  dieta: Dieta | null
  dias: DiaPlano[]
  /** Os dias que passaram, da mesma semana: o que já foi cozinhado neles ainda serve. */
  passados: DiaPlano[]
  /** As de hoje. */
  feitas: RefeicaoFeita[]
  proprios: AlimentoProprio[]
  /** As marmitas prontas que ainda não foram comidas. */
  guardadas: ReturnType<typeof restantes>
  erro: boolean
}

/** O cardápio de hoje em diante. O que não passa pelas restrições de agora nunca chega à tela: o app refaz a semana. */
export function useCardapio(perfil: Perfil, hoje: DataLocal): Cardapio | undefined {
  const [erro, setErro] = useState(false)
  const dados = useLiveQuery(async () => {
    const [dieta, guardados, feitas, proprios] = await Promise.all([
      banco.dieta.get('eu'),
      banco.cardapio.where('data').aboveOrEqual(somarDias(hoje, -6)).sortBy('data'),
      banco.refeicoes.where('data').equals(hoje).sortBy('em'),
      banco.alimentos.toArray(),
    ])
    const primeira = dieta?.levas?.map((l) => l.dia).sort()[0]
    const saidas = primeira ? await banco.refeicoes.where('data').aboveOrEqual(primeira).toArray() : []
    const guardadas = restantes(dieta?.levas, saidas)
    const seguros = dieta ? guardados.map((d) => ({ ...d, refeicoes: d.refeicoes.filter((r) => refeicaoPermitida(r, dieta)) })) : []
    const escondeu = seguros.some((d, i) => d.data >= hoje && d.refeicoes.length < guardados[i]!.refeicoes.length)
    return { hoje, dieta: dieta ?? null, dias: seguros.filter((d) => d.data >= hoje), passados: seguros.filter((d) => d.data < hoje), feitas, proprios, guardadas, escondeu }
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
