import { somarDias, type DataLocal } from '../../lib/datas'
import { ingrediente, type IngredienteId } from './ingredientes'
import { PREPAROS, type PreparoId } from './pratos'
import { DIAS_NA_GELADEIRA, type DiaPlano, type Slot } from './semana'

export type Uso = { data: DataLocal; slot: Slot; g: number }
export type Panela = {
  dia: DataLocal
  tipo: 'preparo' | 'base'
  nome: string
  ingrediente: IngredienteId
  g: number
  usos: Uso[]
  /** Usos que passam de 3 dias: porcione e congele. */
  freezer: Uso[]
}

const NOME_DA_BASE: Partial<Record<IngredienteId, string>> = {
  arroz: 'Arroz', 'arroz-integral': 'Arroz integral', feijao: 'Feijão', 'feijao-preto': 'Feijão-preto', fradinho: 'Feijão-fradinho', lentilha: 'Lentilha', 'grao-de-bico': 'Grão-de-bico',
}

function dividir(usos: Uso[], congela: boolean, naHora: boolean): Uso[][] {
  const levas: Uso[][] = []
  for (const uso of usos) {
    const leva = levas.at(-1)
    const cabeNaLeva = leva && !naHora && (congela || uso.data <= somarDias(leva[0]!.data, DIAS_NA_GELADEIRA))
    if (cabeNaLeva) leva.push(uso)
    else levas.push([uso])
  }
  return levas
}

/** O que cozinhar em cada dia: uma panela no primeiro uso, e o resto é sobra. */
export function cozinhar(dias: readonly DiaPlano[]): Panela[] {
  const panelas: Panela[] = []
  const usos = new Map<string, Uso[]>()
  const somar = (chave: string, uso: Uso) => usos.set(chave, [...(usos.get(chave) ?? []), uso])
  // Lentilha que já é o preparo da semana não vira outra panela quando acompanha a carne.
  const comPreparo = new Set(dias.flatMap((d) => d.refeicoes.flatMap((r) => (r.preparo ? [`${d.bloco}|${PREPAROS[r.preparo].ingrediente}|${r.preparo}`] : []))))
  const preparoDe = (bloco: string, id: string) => [...comPreparo].find((x) => x.startsWith(`${bloco}|${id}|`))?.split('|')[2]
  for (const { data, bloco, refeicoes } of dias) {
    for (const { slot, preparo, itens } of refeicoes) {
      const principal = preparo && PREPAROS[preparo].ingrediente
      if (preparo) somar(`${bloco}|preparo|${preparo}`, { data, slot, g: itens.find((i) => i.id === principal)?.g ?? 0 })
      for (const i of itens) {
        if (i.id === principal && preparo) continue
        if (ingrediente(i.id).base) {
          const junto = preparoDe(bloco, i.id)
          somar(junto ? `${bloco}|preparo|${junto}` : `${bloco}|base|${i.id}`, { data, slot, g: i.g })
        }
        // O sanduíche de frango sai da mesma panela.
        if (!preparo && i.id === 'frango') somar(`${bloco}|preparo|frango`, { data, slot, g: i.g })
      }
    }
  }
  for (const [chave, lista] of usos) {
    const [, tipo, id] = chave.split('|') as [string, Panela['tipo'], string]
    const preparo = tipo === 'preparo' ? PREPAROS[id as PreparoId] : null
    const ing = preparo ? preparo.ingrediente : (id as IngredienteId)
    // Arroz congelado perde o ponto: vale fazer de novo. Feijão congela bem.
    const congela = preparo ? preparo.congela : id !== 'arroz' && id !== 'arroz-integral'
    for (const leva of dividir(lista, congela, !!preparo && 'naHora' in preparo)) {
      const dia = leva[0]!.data
      panelas.push({
        dia, tipo, ingrediente: ing, nome: preparo ? preparo.nome : NOME_DA_BASE[ing]!,
        g: leva.reduce((n, u) => n + u.g, 0), usos: leva, freezer: leva.filter((u) => u.data > somarDias(dia, DIAS_NA_GELADEIRA)),
      })
    }
  }
  return panelas.sort((a, b) => a.dia.localeCompare(b.dia) || b.tipo.localeCompare(a.tipo) || a.nome.localeCompare(b.nome))
}
