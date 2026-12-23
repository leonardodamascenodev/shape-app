import { alimentoDe, ingrediente, macrosDe, somar, type Macros } from './ingredientes'
import type { ItemPronto, PratoPronto, TipoPrato } from './pratos'

/** `gord` é um teto, não uma meta a bater. */
export type Alvo = { kcal: number; prot: number; gord: number }

export const TOLERANCIA = { kcal: 0.05, prot: 0.1 }

/** O teto da gordura: 1,2 g por quilo ou 35% das calorias, o que for menor. */
export const tetoDeGordura = (kcal: number, pesoKg: number): number => Math.round(Math.min(1.2 * pesoKg, (0.35 * kcal) / 9))

/** Gramas de comida que cabem numa refeição, sem virar prato gigante. */
export const MAXIMO_NO_PRATO: Record<TipoPrato, number> = { principal: 750, cafe: 650, lanche: 550, ceia: 450 }

export type Falta = { kcal: number; prot: number; gord: number }

/** O que sai da tolerância, com sinal. Zero no que fechou. */
export function falta(total: Macros, alvo: Alvo): Falta {
  const fora = (tem: number, quer: number, tol: number) => (Math.abs(tem / quer - 1) <= tol + 1e-9 ? 0 : Math.round(tem - quer))
  return { kcal: fora(total.kcal, alvo.kcal, TOLERANCIA.kcal), prot: fora(total.prot, alvo.prot, TOLERANCIA.prot), gord: total.gord > alvo.gord + 0.5 ? Math.round(total.gord - alvo.gord) : 0 }
}
export const fechou = (f: Falta): boolean => !f.kcal && !f.prot && !f.gord

export const pesoDoPrato = (itens: readonly { id: ItemPronto['id']; g: number }[]): number =>
  itens.reduce((n, i) => n + (ingrediente(i.id).grupo === 'cafe' ? 0 : ingrediente(i.id).cru ? i.g * 2.4 : i.g), 0)

export const macrosDosItens = (itens: readonly { id: ItemPronto['id']; g: number }[]): Macros => somar(itens.map((i) => macrosDe(alimentoDe(i.id).por100, i.g)))

type Parte = {
  prato: Pick<PratoPronto, 'itens' | 'proporcoes'>
  tipo: TipoPrato
  /** Fatia do dia que cabe a esta refeição. */
  cota: number
}

const quadrado = (n: number) => n * n
const acima = (n: number, limite: number) => Math.max(0, n - limite)

/**
 * Ajusta os gramas, um passo por vez, até a soma ficar o mais perto possível do alvo.
 * Pesos: primeiro o dia fechar, depois o tamanho e a proporção do prato, por fim a semelhança com a receita.
 */
export function resolver(partes: Parte[], alvo: Alvo): number[][] {
  const valores = partes.map((p) => p.prato.itens.map((i) => macrosDe(alimentoDe(i.id).por100, 1)))
  const pesos = partes.map((p) => p.prato.itens.map((i) => pesoDoPrato([{ id: i.id, g: 1 }])))
  const gramas = partes.map((p) => p.prato.itens.map((i) => i.g))
  // A receita inteira cresce ou encolhe junto: é dela que os gramas devem se afastar pouco.
  const base = partes.map((p, r) => {
    const kcal = p.prato.itens.reduce((n, i, j) => n + i.g * valores[r]![j]!.kcal, 0)
    const escala = kcal ? (alvo.kcal * p.cota) / kcal : 1
    return p.prato.itens.map((i) => Math.min(i.max, Math.max(i.min, i.g * escala)))
  })
  const principais = partes.filter((p) => p.tipo === 'principal').length || 1

  const daParte = (r: number): [number, number, number, number] => {
    const g = gramas[r]!
    const { prato, tipo, cota } = partes[r]!
    let [kcal, prot, gord, peso, desvio] = [0, 0, 0, 0, 0]
    for (let j = 0; j < g.length; j++) {
      const v = valores[r]![j]!
      kcal += v.kcal * g[j]!
      prot += v.prot * g[j]!
      gord += v.gord * g[j]!
      peso += pesos[r]![j]! * g[j]!
      if (!prato.itens[j]!.fixo) desvio += quadrado((g[j]! - base[r]![j]!) / base[r]![j]!)
    }
    let custo = desvio * 1.2 + quadrado((kcal / alvo.kcal - cota) * 100) * 0.25 + quadrado(acima(peso, MAXIMO_NO_PRATO[tipo])) * 200
    for (const [a, b, vezes] of prato.proporcoes) custo += quadrado(acima(vezes * g[b]!, g[a]!) / 10) * 30
    // Proteína dividida no dia: nem um jantar com quase tudo, nem um almoço sem.
    const [min, max] = tipo === 'principal' ? [(alvo.prot * 0.42) / principais, Math.max(45, (alvo.prot * 0.72) / principais)] : [alvo.prot * cota * 0.4, alvo.prot * 0.28]
    custo += quadrado(acima(min, prot)) * 0.08 + quadrado(acima(prot, max)) * 1
    return [kcal, prot, gord, custo]
  }
  const partesAgora = partes.map((_, r) => daParte(r))
  const custoDe = (kcal: number, prot: number, gord: number, custo: number) => {
    const [k, p, f] = [kcal / alvo.kcal - 1, prot / alvo.prot - 1, gord / alvo.gord - 1]
    return custo + quadrado(k * 100) * 1.5 + quadrado(acima(Math.abs(k), TOLERANCIA.kcal * 0.9) * 100) * 200 +
      quadrado(p * 100) * 0.5 + quadrado(acima(Math.abs(p), TOLERANCIA.prot * 0.9) * 100) * 20 + quadrado(acima(f, -0.01) * 100) * 12
  }
  const somaAgora = () => {
    const soma: [number, number, number, number] = [0, 0, 0, 0]
    for (const p of partesAgora) for (let i = 0; i < 4; i++) soma[i]! += p[i]!
    return soma
  }

  const movimentos: [number, number, number][] = partes.flatMap((p, r) =>
    p.prato.itens.flatMap((i, j): [number, number, number][] => (i.fixo ? [] : [[r, j, i.passo], [r, j, -i.passo]])),
  )
  const livre = ([r, j, d]: [number, number, number]) => {
    const { min, max } = partes[r]!.prato.itens[j]!
    const g = gramas[r]![j]! + d
    return g >= min && g <= max
  }
  /** O que muda nas somas da refeição com estes passos. Todos na mesma refeição. */
  const mudanca = (...passos: [number, number, number][]): [number, number, number, number] => {
    const r = passos[0]![0]
    for (const [, j, d] of passos) gramas[r]![j]! += d
    const nova = daParte(r)
    for (const [, j, d] of passos) gramas[r]![j]! -= d
    const antes = partesAgora[r]!
    return [nova[0] - antes[0], nova[1] - antes[1], nova[2] - antes[2], nova[3] - antes[3]]
  }

  let melhor = custoDe(...somaAgora())
  for (let volta = 0; volta < 120; volta++) {
    let escolha: [number, number, number][] | null = null
    const [K, P, G, C] = somaAgora()
    const possiveis = movimentos.filter(livre)
    const mudancas = possiveis.map((m) => mudanca(m))
    for (const [n, m] of possiveis.entries()) {
      const x = mudancas[n]!
      const c = custoDe(K + x[0], P + x[1], G + x[2], C + x[3])
      if (c < melhor - 1e-6) [melhor, escolha] = [c, [m]]
    }
    // Um passo só não melhora mais: tenta trocar um pouco de um alimento por outro.
    if (!escolha) {
      for (let a = 0; a < possiveis.length; a++) {
        for (let b = a + 1; b < possiveis.length; b++) {
          const [x, y] = [possiveis[a]!, possiveis[b]!]
          if (x[0] === y[0] && x[1] === y[1]) continue
          let c: number
          if (x[0] === y[0]) {
            const d = mudanca(x, y)
            c = custoDe(K + d[0], P + d[1], G + d[2], C + d[3])
          } else {
            // Em refeições diferentes, as mudanças só se somam.
            const [d, e] = [mudancas[a]!, mudancas[b]!]
            c = custoDe(K + d[0] + e[0], P + d[1] + e[1], G + d[2] + e[2], C + d[3] + e[3])
          }
          if (c < melhor - 1e-6) [melhor, escolha] = [c, [x, y]]
        }
      }
    }
    if (!escolha) break
    for (const [r, j, d] of escolha) gramas[r]![j]! += d
    for (const [r] of escolha) partesAgora[r] = daParte(r)
  }
  return gramas
}
