import { somarDias } from '../../lib/datas'
import { cozinhar } from './cozinhar'
import { tetoDeGordura, type Alvo } from './porcoes'
import { gerarBloco, type DiaPlano, type Preferencias } from './semana'

/** Pessoas inventadas, usadas só nos testes. */
export const preferencias = (p: Partial<Preferencias> = {}): Preferencias => ({
  restricoes: [], naoComo: [], quantas: 5, modo: 'equilibrado', tempo: 60, orcamento: 'normal', favoritas: [], naoGosto: [], trocasDeAlimento: {}, trocasDeRefeicao: {}, ...p,
})
export const alvo = (kcal: number, prot: number, kg: number): Alvo => ({ kcal, prot, gord: tetoDeGordura(kcal, kg) })
export const MANTER = alvo(2400, 145, 73)
export const GANHAR = alvo(2900, 145, 73)

export const principais = (dias: DiaPlano[]) => dias.flatMap((d) => d.refeicoes.filter((r) => r.slot === 'almoco' || r.slot === 'jantar'))
export const panelasDe = (dias: DiaPlano[]) => cozinhar(dias).filter((x) => x.tipo === 'preparo')

export function semanas(quantas: number, p: Preferencias, a: Alvo, inicio = '2026-01-05'): DiaPlano[][] {
  const blocos: DiaPlano[][] = []
  for (let i = 0; i < quantas; i++) {
    blocos.push(gerarBloco(somarDias(inicio, 7 * i), p, a, { antes: principais(blocos.at(-1) ?? []).map((r) => r.prato) }))
  }
  return blocos
}

/** Uma parte dos casos por arquivo: o Vitest roda os arquivos ao mesmo tempo. */
export const parte = <T,>(lista: readonly T[], qual: number, de: number): T[] => lista.filter((_, i) => i % de === qual)
