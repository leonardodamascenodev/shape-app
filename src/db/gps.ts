import { calcular, REGRA } from '../features/corrida/percurso'
import { ErroRegistro } from './acoes'
import { banco } from './banco'
import type { EventoGps, PontoGps, TesteGps } from './tipos'

/** Na ordem em que chegaram. */
export const pontosDe = (teste: number): Promise<PontoGps[]> => banco.pontosGps.where('teste').equals(teste).sortBy('id')

export const testeAberto = async (): Promise<TesteGps | undefined> => (await banco.testesGps.toArray()).find((t) => t.fim === null)

export function iniciarTeste({ bateriaInicio }: { bateriaInicio: number | null }, em = Date.now()): Promise<number> {
  return banco.transaction('rw', banco.testesGps, banco.emAndamento, async () => {
    if (await testeAberto()) throw new ErroRegistro('Já existe um teste de GPS aberto.')
    if (await banco.emAndamento.get('eu')) throw new ErroRegistro('Termine o treino antes de começar o teste de GPS.')
    return (await banco.testesGps.add({ inicio: em, fim: null, eventos: [], bateriaInicio, bateriaFim: null }))!
  })
}

/** Todos ou nenhum: quem chama pode repetir a mesma lista sem duplicar. */
export const gravarPontos = (pontos: PontoGps[]): Promise<void> =>
  banco.transaction('rw', banco.pontosGps, async () => {
    await banco.pontosGps.bulkAdd(pontos.map(({ id: _, ...p }) => p))
  })

const anexar = (id: number, ...novos: EventoGps[]) =>
  banco.testesGps
    .where(':id')
    .equals(id)
    .modify((t) => {
      if (t.fim === null) t.eventos.push(...novos)
    })

export async function registrarEvento(id: number, tipo: EventoGps['tipo'], em = Date.now()): Promise<void> {
  await anexar(id, { tipo, em })
}

export function encerrarTeste(id: number, em = Date.now()): Promise<void> {
  return banco.transaction('rw', banco.testesGps, banco.pontosGps, async () => {
    const teste = await banco.testesGps.get(id)
    if (!teste || teste.fim !== null) return
    const { distancia } = calcular(await pontosDe(id), { ...teste, fim: em })
    await banco.testesGps.update(id, { fim: em, resultado: { regra: REGRA, distancia } })
  })
}

/** O último sinal de vida antes de o app fechar. */
async function ultimoRegistro(id: number): Promise<number> {
  const teste = (await banco.testesGps.get(id))!
  const ponto = (await pontosDe(id)).at(-1)
  return Math.max(teste.inicio, ponto?.em ?? 0, ...teste.eventos.map((e) => e.em))
}

/** O app fechou no meio, e a pessoa decidiu parar: vale até o último registro. */
export function interromper(id: number): Promise<void> {
  return banco.transaction('rw', banco.testesGps, banco.pontosGps, async () => {
    const em = await ultimoRegistro(id)
    await anexar(id, { tipo: 'fechado', em })
    await encerrarTeste(id, em)
  })
}

/** O app fechou no meio, e a pessoa quer seguir: o intervalo entra como falha. */
export function retomarTeste(id: number, agora = Date.now()): Promise<void> {
  return banco.transaction('rw', banco.testesGps, banco.pontosGps, async () => {
    await anexar(id, { tipo: 'fechado', em: await ultimoRegistro(id) }, { tipo: 'voltou', em: agora })
  })
}

export async function anotarTeste(id: number, campos: Partial<Pick<TesteGps, 'bateriaInicio' | 'bateriaFim' | 'esquentou'>>): Promise<void> {
  await banco.testesGps.update(id, campos)
}

export function apagarTeste(id: number): Promise<void> {
  return banco.transaction('rw', banco.testesGps, banco.pontosGps, async () => {
    await banco.pontosGps.where('teste').equals(id).delete()
    await banco.testesGps.delete(id)
  })
}
