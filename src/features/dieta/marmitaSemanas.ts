import { expect, test } from 'vitest'
import { somarDias } from '../../lib/datas'
import { ingrediente } from './ingredientes'
import { gerarMarmitas, MARMITA_PADRAO, reporcionarMarmitas } from './marmita'
import { fechou, MAXIMO_NO_PRATO, pesoDoPrato, type Alvo } from './porcoes'
import { PRATO, temFruta } from './pratos'
import { macrosDoDia, OVOS_NO_DIA, SLOTS, type DiaPlano, type EscolhaMarmita, type Preferencias, type Refeicao } from './semana'
import { alvo, GANHAR, MANTER, parte, preferencias } from './teste'

export const comMarmita = (e: Partial<EscolhaMarmita> = {}, p: Partial<Preferencias> = {}): Preferencias => preferencias({ modo: 'marmita', marmita: { ...MARMITA_PADRAO, ...e }, ...p })
export const daReceita = (dias: readonly DiaPlano[]): Refeicao[] => dias.flatMap((d) => d.refeicoes.filter((r) => r.marmita))

/** As regras do pedido, num bloco de 7 dias. */
export function conferirSemana(dias: DiaPlano[], p: Preferencias) {
  const marmitas = daReceita(dias)
  expect(marmitas).toHaveLength(dias.length * 2)
  // Os mesmos gramas de cada parte, no almoço e no jantar.
  const formas = new Set(marmitas.map((r) => r.itens.map((i) => i.g).join('/')))
  expect([...formas]).toHaveLength(1)
  const usados = (grupo: string) => new Set(marmitas.flatMap((r) => r.itens.map((i) => i.id).filter((id) => ingrediente(id).grupo === grupo)))
  expect([usados('amido').size, usados('feijao').size]).toEqual([1, 1])
  expect(usados('proteina').size).toBeLessThanOrEqual(2)
  expect(usados('legume').size).toBeLessThanOrEqual(2)
  for (const tipo of ['cafe', 'lanche', 'ceia']) {
    const pratos = new Set(dias.flatMap((d) => d.refeicoes.filter((r) => SLOTS[r.slot].tipo === tipo).map((r) => r.prato)))
    expect(pratos.size, `${tipo}: ${[...pratos]}`).toBeLessThanOrEqual(2)
    for (const id of pratos) expect(PRATO.get(id)!.minutos, id).toBeLessThanOrEqual(10)
  }
  for (const d of dias) {
    const itens = d.refeicoes.flatMap((r) => r.itens)
    for (const i of itens) expect(i.g % 10, `${d.data} ${i.id} ${i.g}`).toBe(0)
    for (const r of d.refeicoes) expect(pesoDoPrato(r.itens), r.nome).toBeLessThanOrEqual(MAXIMO_NO_PRATO[SLOTS[r.slot].tipo] + 2)
    expect(temFruta(itens), `${d.data}: fruta`).toBe(true)
    expect(itens.filter((i) => i.id.startsWith('ovo')).reduce((n, i) => n + Math.round(i.g / 45), 0), `${d.data}: ovos`).toBeLessThanOrEqual(OVOS_NO_DIA)
    expect(d.refeicoes).toHaveLength(p.quantas)
  }
}

const conferirMetas = (dias: DiaPlano[], a: Alvo) => {
  for (const d of dias) {
    const m = macrosDoDia(d)
    const quando = `${d.data} ${JSON.stringify(d.falta)} ${d.refeicoes.map((r) => `${r.nome} ${r.itens.map((i) => i.g)}`).join(' | ')}`
    expect(fechou(d.falta), quando).toBe(true)
    expect(Math.abs(m.kcal / a.kcal - 1), quando).toBeLessThanOrEqual(0.05 + 1e-9)
    expect(Math.abs(m.prot / a.prot - 1), quando).toBeLessThanOrEqual(0.1 + 1e-9)
    expect(m.gord, quando).toBeLessThanOrEqual(a.gord + 0.5)
  }
}

const CASOS: [nome: string, a: Alvo, e: Partial<EscolhaMarmita>, p?: Partial<Preferencias>][] = [
  ['padrão, sem treinar', MANTER, {}],
  ['padrão, treinando', GANHAR, {}],
  ['padrão, quase todo sentado', alvo(2100, 145, 73), {}],
  ['só frango', GANHAR, { proteinas: ['frango'] }],
  ['só carne moída, sem treinar', MANTER, { proteinas: ['moida'] }],
  ['carne de panela e ovo', GANHAR, { proteinas: ['panela', 'ovo-cozido'] }],
  ['frango e ovo, sem treinar', MANTER, { proteinas: ['frango', 'ovo-cozido'] }],
  ['frango e sardinha', GANHAR, { proteinas: ['frango', 'sardinha'] }],
  ['carne moída e sardinha, sem treinar', MANTER, { proteinas: ['moida', 'sardinha'] }],
  ['batata-doce, 2 legumes', GANHAR, { carbo: 'batata-doce', legumes: ['cenoura', 'abobora'] }],
  ['mandioca, 10 marmitas', MANTER, { carbo: 'mandioca', quantas: 10 }],
  ['4 refeições, treinando', GANHAR, {}, { quantas: 4 }],
  ['4 refeições, sem treinar', MANTER, {}, { quantas: 4 }],
  ['3 refeições, sem treinar', MANTER, {}, { quantas: 3 }],
  ['6 refeições, treinando', GANHAR, {}, { quantas: 6 }],
  ['1.500 kcal', alvo(1500, 105, 55), {}],
  ['1.200 kcal, 4 refeições', alvo(1200, 84, 60), {}, { quantas: 4 }],
  ['3.400 kcal', alvo(3400, 180, 90), {}],
  ['sem leite', MANTER, {}, { restricoes: ['leite'] }],
  ['sem glúten', GANHAR, {}, { restricoes: ['gluten'] }],
]

export function testarMarmitas(qual: number, de: number) {
  for (const [nome, a, e, x] of parte(CASOS, qual, de)) {
    test(`8 semanas de marmita: ${nome}`, () => {
      const p = comMarmita(e, x)
      const cafes = new Set<string>()
      // 04/01/2026 é domingo, o primeiro dia de cozinhar.
      for (let s = 0; s < 8; s++) {
        const dias = gerarMarmitas(somarDias('2026-01-04', 7 * s), p, a)
        expect(dias).toHaveLength(7)
        conferirSemana(dias, p)
        conferirMetas(dias, a)
        for (const d of dias) cafes.add(d.refeicoes[0]!.prato)
      }
      if (!x?.restricoes) expect(cafes.size).toBeGreaterThan(2)
    }, 60_000)
  }
  if (qual === 0) {
    test('parou ou voltou a treinar: os pratos ficam, e a conta fecha com marmitas iguais', () => {
      const p = comMarmita()
      const antes = gerarMarmitas('2026-01-04', p, GANHAR)
      const depois = reporcionarMarmitas(antes, p, MANTER)!
      expect(depois.map((d) => d.refeicoes.map((r) => r.prato))).toEqual(antes.map((d) => d.refeicoes.map((r) => r.prato)))
      conferirSemana(depois, p)
      conferirMetas(depois, MANTER)
      const volta = reporcionarMarmitas(depois, p, GANHAR)!
      conferirSemana(volta, p)
      conferirMetas(volta, GANHAR)
    })
  }
}
