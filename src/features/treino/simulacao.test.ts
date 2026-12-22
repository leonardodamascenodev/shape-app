import { expect, test } from 'vitest'
import { meta } from './cargas'
import { cargaInicial, type Regras } from './degraus'
import { info } from './exercicios'
import { validas, type ItemSessao, type Resposta } from './series'
import { estadoTeste, revalidar } from './teste'
import { motivoDaCarga } from './textos'

/** Pessoa fictícia. */
const homem = { pesoKg: 72.5, sexo: 'masculino', experiencia: 'iniciante' } as const

type Treino = { testes: number[]; fechou: boolean; series: string[]; motivos: string[] }

/**
 * Segue o app por vários treinos, só arrastando e respondendo a verdade.
 * As repetições até o limite vêm de Epley, sobre um 1RM que pode crescer a cada treino.
 */
function simular(exercicio: string, reps: string, umRm: number, treinos: number, cresce = 0): Treino[] {
  const regras: Regras = { rir: '3', pesoCorpo: homem.pesoKg, inicial: cargaInicial(exercicio, homem) }
  const historico: ItemSessao[] = []
  const saida: Treino[] = []
  let relogio = 1.7e12
  for (let t = 0; t < treinos; t++) {
    const limite = (kg: number) => Math.floor(30 * ((umRm * (1 + cresce * t)) / kg - 1))
    let item: ItemSessao = { exercicio, nome: info(exercicio).nome, series: 3, reps, descanso: 60, feitas: [] }
    const treino: Treino = { testes: [], fechou: false, series: [], motivos: [] }
    while (validas(item).length < 3) {
      const estado = estadoTeste(item, historico, regras)
      const { kg, n } = meta(item, historico, regras)
      const em = new Date((relogio += 60_000)).toISOString()
      treino.motivos.push(motivoDaCarga(item, historico, regras))
      if (estado?.fase === 'testar') {
        const sobram = limite(kg!) - n
        const teste: Resposta = sobram < 0 ? 'nao-cheguei' : sobram < 2 ? '0-1' : sobram < 4 ? '2-3' : sobram < 6 ? '4-5' : '6+'
        item = revalidar({ ...item, feitas: [...item.feitas, { kg, n, em, aquecimento: true, teste }] }, historico, regras)
        treino.testes.push(kg!)
        treino.fechou = validas(item).length > 0
      } else {
        item = { ...item, feitas: [...item.feitas, { kg, n, em }] }
      }
    }
    treino.series = validas(item).map((s) => `${s.kg} × ${s.n}`)
    saida.push(treino)
    historico.unshift(item)
  }
  return saida
}

test('cadeira extensora: homem iniciante de 72,5 kg e 1RM de 60 kg fecha a carga até o 2º treino', () => {
  const treinos = simular('cadeira-extensora', '12–15', 60, 6)
  expect(treinos[0]!.testes[0]).toBe(15)
  expect(treinos.findIndex((t) => t.fechou)).toBeLessThanOrEqual(1)
  expect(treinos.findIndex((t) => t.fechou)).toBeGreaterThanOrEqual(0)
  expect(treinos[1]!.series).toEqual(['40 × 12', '40 × 12', '40 × 12'])
  // Fechou: dali em diante, só progressão.
  expect(treinos.slice(2).flatMap((t) => t.testes)).toEqual([])
})
