import { expect, test } from 'vitest'
import { fechou, MAXIMO_NO_PRATO, pesoDoPrato, type Alvo } from './porcoes'
import { ingrediente } from './ingredientes'
import { carneVermelha, PRATO, temFruta, temLegume } from './pratos'
import { macrosDaRefeicao, macrosDoDia, OVOS_NO_DIA, SLOTS, type Preferencias } from './semana'
import { alvo, GANHAR, MANTER, panelasDe, parte, preferencias, principais, semanas } from './teste'

type Caso = [nome: string, alvo: Alvo, p: Partial<Preferencias>]
const CASOS: Caso[] = [
  ['manutenção, 5 refeições', MANTER, {}],
  ['ganho, 5 refeições', GANHAR, {}],
  ['manutenção, 5, mais variado', MANTER, { modo: 'variado' }],
  ['ganho, 5, mais simples', GANHAR, { modo: 'simples' }],
  ['manutenção, 4 refeições', MANTER, { quantas: 4 }],
  ['ganho, 4 refeições', GANHAR, { quantas: 4 }],
  ['ganho, 6 refeições', GANHAR, { quantas: 6 }],
  ['manutenção, 3 refeições', MANTER, { quantas: 3 }],
  ['1.200 kcal, 4 refeições', alvo(1200, 84, 60), { quantas: 4 }],
  ['1.200 kcal, 3 refeições', alvo(1200, 84, 60), { quantas: 3 }],
  ['1.500 kcal, 5 refeições', alvo(1500, 105, 55), {}],
  ['3.400 kcal, 5 refeições', alvo(3400, 180, 90), {}],
  ['vegetariana', MANTER, { restricoes: ['vegetariana'] }],
  ['sem glúten', MANTER, { restricoes: ['gluten'] }],
  ['sem leite', MANTER, { restricoes: ['leite'] }],
  ['sem ovo, leite e glúten', MANTER, { restricoes: ['ovo', 'leite', 'gluten'] }],
  ['tempo curto e orçamento apertado', GANHAR, { tempo: 20, orcamento: 'apertado' }],
  ['sem carne vermelha', GANHAR, { restricoes: ['sem-carne-vermelha'] }],
]

const LIMITE_DE_PREPAROS = { equilibrado: 5, simples: 4, variado: 14, marmita: 4 }

export function testarOitoSemanas(qual: number, de: number) {
  for (const [nome, a, x] of parte(CASOS, qual, de)) {
    test(`8 semanas: ${nome}`, () => {
      const p = preferencias(x)
      const blocos = semanas(8, p, a)
      const dias = blocos.flat()
      expect(dias).toHaveLength(56)

      for (const d of dias) {
        const quando = `${d.data} ${JSON.stringify(d.falta)}`
        expect(fechou(d.falta), quando).toBe(true)
        // A conta refeita por fora, sem usar `falta`.
        const m = macrosDoDia(d)
        expect(Math.abs(m.kcal / a.kcal - 1), quando).toBeLessThanOrEqual(0.05 + 1e-9)
        expect(Math.abs(m.prot / a.prot - 1), quando).toBeLessThanOrEqual(0.1 + 1e-9)
        expect(m.gord, quando).toBeLessThanOrEqual(a.gord + 0.5)
        expect(d.semOpcao).toEqual([])

        const itens = d.refeicoes.flatMap((r) => r.itens)
        expect(temFruta(itens), `${d.data}: fruta`).toBe(true)
        expect(itens.filter((i) => i.id.startsWith('ovo')).reduce((n, i) => n + i.g / 45, 0), `${d.data}: ovos`).toBeLessThanOrEqual(OVOS_NO_DIA)
        for (const r of d.refeicoes) {
          const { tipo } = SLOTS[r.slot]
          expect(pesoDoPrato(r.itens), `${d.data} ${r.nome}`).toBeLessThanOrEqual(MAXIMO_NO_PRATO[tipo] + 2)
          for (const i of r.itens) expect(i.g, `${r.nome}: ${i.id}`).toBeGreaterThan(0)
          if (tipo === 'principal') {
            expect(temLegume(r.itens), r.nome).toBe(true)
            // Nem um prato com quase toda a proteína, nem um sem.
            const { prot } = macrosDaRefeicao(r)
            expect(prot, r.nome).toBeGreaterThan(a.prot * 0.1)
            expect(prot, r.nome).toBeLessThan(Math.max(55, a.prot * (p.quantas === 3 || p.restricoes.length > 2 ? 0.5 : 0.46)))
          }
          // Nada de 160 g de frango para 100 g de arroz.
          const g = (id: string) => r.itens.find((i) => i.id === id)?.g ?? 0
          if (r.prato === 'galinhada' && g('arroz')) expect(g('arroz'), r.nome).toBeGreaterThanOrEqual(1.35 * g('frango'))
          for (const i of r.itens) if (ingrediente(i.id).grupo === 'proteina' && !i.id.startsWith('ovo') && i.id !== 'tofu' && !r.extras?.includes(i.id) && g('arroz') && !r.prato.startsWith('panela')) expect(g('arroz') * 1.1, r.nome).toBeGreaterThanOrEqual(i.g)
        }
      }

      const almocos = dias.map((d) => d.refeicoes.find((r) => r.slot === 'almoco')!.prato)
      for (let i = 1; i < almocos.length; i++) expect(almocos[i], `almoço repetido em ${dias[i]!.data}`).not.toBe(almocos[i - 1])
      for (const b of blocos) {
        expect(principais(b).filter((r) => carneVermelha(r.itens)).length).toBeLessThanOrEqual(4)
        for (const d of b) expect(d.refeicoes.find((r) => r.slot === 'jantar')!.prato).not.toBe(d.refeicoes.find((r) => r.slot === 'almoco')!.prato)
        const panelas = panelasDe(b)
        expect(panelas.length, `${b[0]!.data}: ${panelas.map((x) => `${x.nome} ${x.usos.map((u) => u.data.slice(8) + u.slot)}`).join(' | ')}`).toBeLessThanOrEqual(LIMITE_DE_PREPAROS[p.modo])
        if (p.modo !== 'variado') for (const x of panelas) expect(x.usos.length, `${x.nome} em ${x.dia}`).toBeGreaterThanOrEqual(2)
      }
      // Variedade no período todo, contando só pratos que existem.
      const diferentes = new Set(principais(dias).map((r) => r.prato))
      expect([...diferentes].every((id) => PRATO.has(id))).toBe(true)
      expect(diferentes.size).toBeGreaterThanOrEqual(x.restricoes?.includes('vegetariana') ? 7 : 15)
    }, 60_000)
  }
}
