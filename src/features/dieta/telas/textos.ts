import type { Dieta } from '../../../db/tipos'
import { RESTRICOES } from '../marcas'
import { SLOTS, type DiaPlano, type Slot } from '../semana'

export const horaDe = (dieta: Pick<Dieta, 'horarios'>, slot: Slot): string => dieta.horarios[slot] ?? SLOTS[slot].hora
export const horaCurta = (h: string): string => h.replace(':', 'h').replace(/^0/, '')

/** Duas horas depois do horário, a vez passa para a seguinte. Sem bronca: a anterior continua na lista. */
export function proxima<T extends { slot: Slot }>(refeicoes: T[], dieta: Pick<Dieta, 'horarios'>, feitas: { slot: Slot | null }[], agora: Date): T | null {
  const minutos = agora.getHours() * 60 + agora.getMinutes()
  const ate = (s: Slot) => {
    const [h = 0, m = 0] = horaDe(dieta, s).split(':').map(Number)
    return h * 60 + m + 120
  }
  return refeicoes.filter((r) => !feitas.some((f) => f.slot === r.slot) && ate(r.slot) > minutos).sort((a, b) => ate(a.slot) - ate(b.slot))[0] ?? null
}

/** O que não fechou, e o que dá para fazer. Vazio quando o dia fecha. */
export function avisoDoDia({ falta, refeicoes }: Pick<DiaPlano, 'falta' | 'refeicoes'>, dieta: Pick<Dieta, 'quantas' | 'restricoes'>): string {
  if (!refeicoes.length) return ''
  const partes: string[] = []
  if (falta.kcal) partes.push(`${Math.abs(falta.kcal)} kcal ${falta.kcal < 0 ? 'a menos' : 'a mais'}`)
  if (falta.prot) partes.push(`${Math.abs(falta.prot)} g de proteína ${falta.prot < 0 ? 'a menos' : 'a mais'}`)
  if (falta.gord) partes.push(`${falta.gord} g de gordura a mais`)
  if (!partes.length) return ''
  const conta = `Este dia fica com ${partes.join(' e ')} que a meta.`
  if ((falta.kcal < 0 || falta.prot < 0) && dieta.quantas < 5) return `${conta} Com ${dieta.quantas} refeições, os pratos teriam de ser grandes demais. Com ${dieta.quantas === 3 ? '4 ou 5' : '5'}, fica mais fácil fechar.`
  if (falta.prot < 0 && dieta.restricoes.includes('vegana')) return `${conta} Sem carne, ovo e leite, a proteína fica difícil só com comida. Uma pessoa nutricionista pode ajudar.`
  if (falta.prot < 0 && dieta.restricoes.length) return `${conta} Com as suas restrições, não achei combinação melhor em pratos de tamanho normal.`
  return conta
}

export const temAlergia = (d: Pick<Dieta, 'restricoes'>): boolean => d.restricoes.some((r) => RESTRICOES[r].tipo === 'alergia')
export const LEIA_O_ROTULO = 'Confira sempre o rótulo: marcas mudam a receita, e o app não sabe de traços nem de contaminação na cozinha.'
export const B12 = 'Dieta vegana pede orientação sobre vitamina B12: alimentos comuns não trazem o bastante. Fale com médico ou nutricionista.'
export const SUGESTAO = 'Este cardápio é uma sugestão, calculada com tabelas públicas. Não substitui nutricionista.'
export const NUTRICIONISTA = 'Com doença, gravidez ou remédio de uso contínuo, o melhor é falar com nutricionista ou médico antes de mudar a alimentação.'
