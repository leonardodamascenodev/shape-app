import type { Page } from '@playwright/test'
import { info } from '../../src/features/treino/exercicios'
import type { ItemSessao, Serie } from '../../src/features/treino/series'
import { expect, type Aparelho, type Dados, type TreinoFeito } from './aparelho'
import type { Pedido } from './pessoa'

// As contas daqui são refeitas de propósito, sem usar as do app.

const kgs = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const conta = (s: Serie) => !s.aquecimento
const alvo = (reps: string) => reps.match(/\d+/g)!.map(Number)

type Vez = { data: string; reps: string; kg: number; ns: number[]; todas: Serie[]; item: ItemSessao; testou: boolean }

export function vezesDe(feitos: TreinoFeito[], id: string): Vez[] {
  return [...feitos]
    .sort((a, b) => (a.data < b.data ? -1 : 1))
    .flatMap((f) => (f.sessao?.itens ?? []).filter((i) => i.exercicio === id && i.feitas.some(conta)).map((item) => {
      const todas = item.feitas.filter(conta)
      const desde = [item.refazer?.desde ?? '', item.voltar?.desde ?? ''].sort()[1]!
      const novas = desde ? todas.filter((s) => s.em >= desde) : []
      const uteis = novas.length ? novas : todas
      const quantas = (kg: number | null) => uteis.filter((s) => s.kg === kg).length
      const kg = [...uteis].sort((a, b) => quantas(b.kg) - quantas(a.kg) || (b.kg ?? 0) - (a.kg ?? 0))[0]!.kg
      return { data: f.data, reps: item.reps, kg: kg ?? 0, ns: uteis.filter((s) => s.kg === kg).map((s) => s.n), todas, item, testou: item.feitas.some((s) => s.teste) }
    }))
}

export const exerciciosDe = (feitos: TreinoFeito[]): string[] => [...new Set(feitos.flatMap((f) => f.sessao?.itens.map((i) => i.exercicio) ?? []))]

const textoDe = (id: string, s: { kg: number | null; n: number }): string => {
  if (s.kg === null) return id === 'prancha' ? `${s.n} s` : `${s.n} reps`
  const tipo = info(id).carga
  const carga = tipo === 'smith' && !s.kg ? 'Só a barra' : tipo === 'corpo' ? (s.kg ? `+${kgs(s.kg)} kg` : 'Peso do corpo') : `${kgs(s.kg)} kg`
  return `${carga} × ${s.n}`
}

/** A tela de cada exercício: os pontos do gráfico e os recordes têm de sair das séries gravadas. */
export async function conferirEvolucao(a: Aparelho, dados: Dados): Promise<number> {
  const page: Page = a.page
  let graficos = 0
  for (const id of exerciciosDe(dados.treinosFeitos)) {
    const vezes = vezesDe(dados.treinosFeitos, id)
    if (!vezes.length) continue
    await a.ir(`#/treino/exercicio/${id}`)
    await page.locator('h1', { hasText: info(id).nome }).waitFor()
    await page.getByRole('list', { name: 'Recordes' }).waitFor()
    await a.conferir(`tela do exercício: ${id}`)
    const daFaixa = vezes.filter((v) => v.reps === vezes.at(-1)!.reps)
    if (daFaixa.length >= 3) {
      graficos++
      const pontos = await page.getByRole('group', { name: 'Treinos do gráfico' }).getByRole('button').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label')!.replace(/^.*?: /, '')))
      expect(pontos, `gráfico: ${id}`).toEqual(
        daFaixa.slice(-12).map((v) => {
          const media = (v.ns.reduce((x, y) => x + y, 0) / v.ns.length).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
          const semCarga = info(id).carga === 'nenhuma'
          return `${semCarga ? '' : `${textoDe(id, { kg: v.kg, n: 0 }).replace(' × 0', '')}, `}${media} ${id === 'prancha' ? 'segundos' : 'repetições'} por série`
        }),
      )
    }
    const todas = vezes.flatMap((v) => v.todas)
    const maior = (f: (s: Serie) => number, g: (s: Serie) => number) => [...todas].sort((x, y) => f(y) - f(x) || g(y) - g(x))[0]!
    const kg = (s: Serie) => s.kg ?? 0
    const n = (s: Serie) => s.n
    const forca = (s: Serie) => (s.n > 12 ? 0 : kg(s) * (s.n === 1 ? 1 : 1 + s.n / 30))
    const tipo = info(id).carga
    const esperado =
      tipo === 'nenhuma'
        ? [textoDe(id, maior(n, kg))]
        : [
            ...(maior(kg, n).kg ? [textoDe(id, maior(kg, n))] : []),
            textoDe(id, maior(n, kg)),
            ...(tipo !== 'corpo' && forca(maior(forca, kg)) ? [textoDe(id, maior(forca, kg))] : []),
          ]
    const recordes = await page.getByRole('list', { name: 'Recordes' }).locator('li > span:last-child').allInnerTexts()
    expect(recordes, `recordes: ${id}`).toEqual(esperado)
  }
  return graficos
}

export type Achado = { tipo: 'brusco' | 'parada' | 'impossivel' | 'vaivem'; exercicio: string; data: string; texto: string }

/** O que um treinador estranharia na progressão. Não reprova o teste: vira relatório. */
export function auditar(feitos: TreinoFeito[], pedidos: Pedido[]): { achados: Achado[]; tabela: string[] } {
  const achados: Achado[] = []
  const tabela: string[] = []
  for (const id of exerciciosDe(feitos)) {
    const todas = vezesDe(feitos, id)
    for (const reps of new Set(todas.map((v) => v.reps))) {
      const vezes = todas.filter((v) => v.reps === reps)
      tabela.push(`${id} [${reps}]  ` + vezes.map((v) => `${v.testou ? 'T' : ''}${kgs(v.kg)}×${v.ns.join('/')}`).join('  '))
      const [min = 0, max = min] = alvo(reps)
      // Também está parada: treinos seguidos abaixo do mínimo, ou no topo de um exercício sem carga para subir.
      const sequencia = (minimo: number, vale: (v: Vez) => boolean, texto: (seguidas: Vez[]) => string) => {
        let seguidas: Vez[] = []
        const fechar = () => {
          if (seguidas.length >= minimo) achados.push({ tipo: 'parada', exercicio: id, data: seguidas.at(-1)!.data, texto: texto(seguidas) })
          seguidas = []
        }
        for (const v of vezes) {
          if (!vale(v) || (seguidas.length && seguidas.at(-1)!.kg !== v.kg)) fechar()
          if (vale(v)) seguidas.push(v)
        }
        fechar()
      }
      sequencia(4, (v) => Math.max(...v.ns) < min, (s) => `${s.length} treinos com ${kgs(s[0]!.kg)} kg abaixo do mínimo (${min}): de ${s[0]!.ns.join('/')} a ${s.at(-1)!.ns.join('/')}`)
      if (info(id).carga === 'nenhuma') sequencia(3, (v) => Math.min(...v.ns) >= max, (s) => `${s.length} treinos no topo (${max}), sem carga para subir`)
      let igual = 1
      vezes.forEach((v, i) => {
        const antes = vezes[i - 1]
        if (!antes) return
        const aumento = antes.kg ? v.kg / antes.kg - 1 : 0
        if (aumento > 0.101 && !v.testou) achados.push({ tipo: 'brusco', exercicio: id, data: v.data, texto: `${kgs(antes.kg)} → ${kgs(v.kg)} kg (+${Math.round(aumento * 100)}%), depois de ${antes.ns.join('/')}; saiu ${v.ns.join('/')}` })
        // Sem o app pedir mais nada: mesma carga e mesmas repetições, no topo.
        igual = v.kg === antes.kg && v.ns.join() === antes.ns.join() ? igual + 1 : 1
        if (igual >= 3 && Math.min(...v.ns) >= max && info(id).carga !== 'nenhuma') achados.push({ tipo: 'parada', exercicio: id, data: v.data, texto: `${igual} treinos em ${kgs(v.kg)} × ${v.ns.join('/')}, no topo` })
        const penultima = vezes[i - 2]
        if (penultima && penultima.kg === v.kg && antes.kg > v.kg) achados.push({ tipo: 'vaivem', exercicio: id, data: v.data, texto: `subiu para ${kgs(antes.kg)} e voltou a ${kgs(v.kg)} kg` })
      })
    }
  }
  for (const p of pedidos) {
    if (p.limite < p.n - 2) achados.push({ tipo: 'impossivel', exercicio: p.exercicio, data: p.data, texto: `pediu ${p.kg ?? ''}×${p.n}, dava ${p.limite}. ${p.motivo ?? ''}` })
  }
  return { achados, tabela }
}
