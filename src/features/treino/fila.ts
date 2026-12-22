import { somarDias, type DataLocal } from '../../lib/datas'

/**
 * O treino que vem depois do último feito, pela data do treino. Calculado sempre
 * do histórico: apagar ou lançar um dia esquecido corrige a fila sozinho.
 */
export function proximoTreino<T extends { id: string }>(
  plano: T[],
  feitos: { data: DataLocal; treinoId: string }[],
  antesDe?: DataLocal,
): T {
  let ultimo: { data: DataLocal; treinoId: string } | undefined
  for (const f of feitos) {
    if (antesDe && f.data >= antesDe) continue
    if (!ultimo || f.data > ultimo.data) ultimo = f
  }
  const posicao = plano.findIndex((t) => t.id === ultimo?.treinoId)
  return plano[(posicao + 1) % plano.length]!
}

export const DIAS_PARA_LANCAR = 7

export function diasParaLancar(hoje: DataLocal, feitos: { data: DataLocal }[]): { data: DataLocal; ocupado: boolean }[] {
  const ocupados = new Set(feitos.map((f) => f.data))
  return Array.from({ length: DIAS_PARA_LANCAR }, (_, i) => {
    const data = somarDias(hoje, -(i + 1))
    return { data, ocupado: ocupados.has(data) }
  })
}
