import { cabe, ingrediente, INGREDIENTE_IDS, type Filtro, type IngredienteId, type Macros } from './ingredientes'
import { macrosDosItens, resolver, type Alvo } from './porcoes'
import { itemPronto, type ItemPronto } from './pratos'
import { itemPlano, type ItemPlano } from './semana'

/** O que costuma estar na panela ou na geladeira. */
const GRUPOS_DA_CASA = ['amido', 'feijao', 'proteina', 'legume', 'folha', 'queijo', 'gordura'] as const
export const daCasa = (f: Filtro): IngredienteId[] => INGREDIENTE_IDS.filter((id) => (GRUPOS_DA_CASA as readonly string[]).includes(ingrediente(id).grupo) && cabe(id, f))

/** Do mais simples de juntar ao que dá mais trabalho. */
const COMPLEMENTOS: IngredienteId[] = ['ovo-cozido', 'sardinha', 'frango', 'minas', 'tofu', 'lentilha', 'feijao']

const PORCAO: Partial<Record<string, number>> = { amido: 150, feijao: 140, proteina: 100, legume: 80, folha: 40, queijo: 30, gordura: 4 }

function repartir(ids: readonly IngredienteId[], alvo: Alvo): ItemPlano[] {
  const itens: ItemPronto[] = ids.map((id) => {
    const { grupo, cru } = ingrediente(id)
    return itemPronto(id, cru ? 60 : (PORCAO[grupo] ?? 60), { fixo: grupo === 'legume' || grupo === 'folha' || undefined })
  })
  const amido = itens.findIndex((i) => ingrediente(i.id).grupo === 'amido' && !ingrediente(i.id).cru)
  const carne = itens.findIndex((i) => ingrediente(i.id).grupo === 'proteina')
  const proporcoes: [number, number, number][] = amido >= 0 && carne >= 0 ? [[amido, carne, 1.1]] : []
  const [gramas] = resolver([{ prato: { itens, proporcoes }, tipo: 'principal', cota: 1 }], alvo)
  return itens.map((i, n) => itemPlano(i.id, gramas![n]!))
}

export type PratoDeCasa = {
  itens: ItemPlano[]
  /** Quanto falta (negativo) ou sobra para fechar a refeição. */
  falta: { kcal: number; prot: number }
  complemento: { id: IngredienteId; itens: ItemPlano[] } | null
}

/** Quanto pôr no prato do que há em casa. O que a pessoa não pode comer é ignorado, mesmo se vier na lista. */
export function montarPrato(ids: readonly IngredienteId[], meta: Macros, f: Filtro): PratoDeCasa | null {
  const podem = ids.filter((id, i) => cabe(id, f) && ids.indexOf(id) === i)
  if (!podem.length) return null
  const alvo: Alvo = { kcal: meta.kcal, prot: Math.max(1, meta.prot), gord: Math.max(meta.gord, (meta.kcal * 0.35) / 9) }
  const itens = repartir(podem, alvo)
  const tem = macrosDosItens(itens)
  let complemento: PratoDeCasa['complemento'] = null
  if (tem.prot < alvo.prot * 0.85) {
    let melhor = tem.prot
    for (const id of COMPLEMENTOS) {
      if (podem.includes(id) || !cabe(id, f)) continue
      const com = repartir([...podem, id], alvo)
      const { prot } = macrosDosItens(com)
      if (prot > melhor + 3) [melhor, complemento] = [prot, { id, itens: com }]
      if (melhor >= alvo.prot * 0.88) break
    }
  }
  return { itens, falta: { kcal: Math.round(tem.kcal - alvo.kcal), prot: Math.round(tem.prot - alvo.prot) }, complemento }
}

// ---- Macarrão e grão-de-bico: a tabela só tem o cru, e na hora de comer está cozido. ----

export type MedidaDaPanela = { cru: number; cozido: number; data: string }

/** De 1,2 a 5 vezes: fora disso, algum número foi digitado errado. */
export const panelaValida = ({ cru, cozido }: Pick<MedidaDaPanela, 'cru' | 'cozido'>): boolean => cru > 0 && cozido / cru >= 1.2 && cozido / cru <= 5
export const cozidoDe = (gCru: number, p: Pick<MedidaDaPanela, 'cru' | 'cozido'>): number => Math.round((gCru * p.cozido) / p.cru / 5) * 5
export const cruDe = (gCozido: number, p: Pick<MedidaDaPanela, 'cru' | 'cozido'>): number => (gCozido * p.cru) / p.cozido
