import { diasParaLancar } from '../features/treino/fila'
import { semMarcas } from '../features/treino/edicao'
import { gerarPlano, type Preferencia, type Treino, type TreinoId } from '../features/treino/plano'
import { dataLocal, idadeEm, somarDias, type DataLocal } from '../lib/datas'
import { calcularMetas, podeDefinir, type Metas } from '../lib/metas'
import { banco } from './banco'
import type { Config, DadosPerfil, Guiado, Perfil, Respostas } from './tipos'

/** Falha com mensagem pronta para mostrar na tela. */
export class ErroRegistro extends Error {}

function metasDe(perfil: DadosPerfil, pesoKg: number): Metas {
  const { sexo, objetivo, alturaCm, dias, nascimento } = perfil
  const idade = idadeEm(nascimento, dataLocal())
  if (objetivo === 'definir' && !podeDefinir({ idade, alturaCm, pesoKg })) {
    throw new ErroRegistro('Com esses dados, cortar calorias não é seguro. Troque o objetivo antes.')
  }
  return calcularMetas({ sexo, objetivo, idade, alturaCm, pesoKg, diasPorSemana: dias.length })
}

export async function concluirOnboarding({ pesoKg, cinturaCm, ...dados }: Respostas): Promise<void> {
  const data = dataLocal()
  const metas = metasDe(dados, pesoKg)
  await banco.transaction('rw', banco.tables, async () => {
    await banco.perfil.put({ ...dados, id: 'eu', metas, criadoEm: data })
    await banco.plano.bulkPut(gerarPlano(dados))
    await banco.pesos.put({ data, kg: pesoKg })
    if (cinturaCm !== null) await banco.cinturas.put({ data, cm: cinturaCm })
    await banco.config.put({ id: 'eu', ultimoBackup: null, adiadoAte: null, fichasRevisadas: true })
  })
}

async function perfilAtual(): Promise<Perfil> {
  const perfil = await banco.perfil.get('eu')
  if (!perfil) throw new ErroRegistro('Não encontrei seu perfil. Feche e abra o Shape.')
  return perfil
}

async function ultimoPeso(perfil: Perfil): Promise<number> {
  return (await banco.pesos.orderBy('data').last())?.kg ?? perfil.metas.pesoBase
}

const mudou = (a: DadosPerfil, b: DadosPerfil, campos: (keyof DadosPerfil)[]) =>
  campos.some((c) => JSON.stringify(a[c]) !== JSON.stringify(b[c]))

/** Refaz as fichas, menos as que a pessoa editou. Devolve as que ficaram como estavam. */
async function refazerFichas(perfil: DadosPerfil): Promise<Treino[]> {
  const atuais = await banco.plano.toArray()
  const ficam = atuais.filter((t) => t.editada).sort((a, b) => a.ordem - b.ordem)
  // Quem já treina com a barra fixa não a perde por mudar outra coisa no perfil: a ficha só oferece a troca.
  // A barra que está numa ficha editada foi escolha para aquela ficha.
  const comBarra = atuais.some((t) => !t.editada && t.itens.some((i) => i.exercicio === 'barra-fixa'))
  await banco.plano.bulkPut(gerarPlano(perfil, { comBarra }).filter((t) => !ficam.some((f) => f.id === t.id)))
  return ficam
}

/** Devolve as fichas editadas que não seguiram o perfil novo. */
export async function salvarPerfil(dados: DadosPerfil): Promise<Treino[]> {
  return banco.transaction('rw', banco.perfil, banco.plano, banco.pesos, async () => {
    const atual = await perfilAtual()
    const metas = mudou(atual, dados, ['sexo', 'nascimento', 'alturaCm', 'objetivo', 'dias'])
      ? metasDe(dados, await ultimoPeso(atual))
      : atual.metas
    await banco.perfil.put({ ...dados, id: 'eu', metas, criadoEm: atual.criadoEm, ...(atual.pausa && { pausa: atual.pausa }) })
    if (mudou(atual, dados, ['experiencia', 'minutos', 'limitacoes', 'preferencia'])) return refazerFichas(dados)
    return []
  })
}

/** Refaz as fichas não editadas. Treinos feitos e o treino em andamento têm cópia própria e não mudam. */
export async function escolherPreferencia(preferencia: Preferencia): Promise<void> {
  await banco.transaction('rw', banco.perfil, banco.plano, async () => {
    const perfil = { ...(await perfilAtual()), preferencia }
    await banco.perfil.put(perfil)
    await refazerFichas(perfil)
  })
}

export async function recalcularMetas(): Promise<void> {
  await banco.transaction('rw', banco.perfil, banco.pesos, async () => {
    const perfil = await perfilAtual()
    await banco.perfil.put({ ...perfil, metas: metasDe(perfil, await ultimoPeso(perfil)) })
  })
}

/** A data é a chave da tabela: gravar num dia ocupado falha, e a mensagem precisa dizer isso. */
export async function seDiaLivre(gravar: () => PromiseLike<void>): Promise<void> {
  try {
    await gravar()
  } catch (erro) {
    if (erro instanceof Error && erro.name === 'ConstraintError') {
      throw new ErroRegistro('Esse dia já tem um treino marcado.')
    }
    throw erro
  }
}

async function gravarTreino(treinoId: TreinoId, data: DataLocal, feitoEm: string | null) {
  await seDiaLivre(() =>
    banco.transaction('rw', banco.plano, banco.treinosFeitos, banco.emAndamento, async () => {
      if ((await banco.emAndamento.get('eu'))?.data === data) {
        throw new ErroRegistro('Esse dia tem um treino em andamento. Termine ou descarte antes.')
      }
      const ficha = await banco.plano.get(treinoId)
      if (!ficha) throw new ErroRegistro('Não encontrei essa ficha no seu plano.')
      await banco.treinosFeitos.add({ data, feitoEm, treinoId, ficha: semMarcas(ficha) })
    }),
  )
}

export async function marcarFeito(treinoId: TreinoId): Promise<void> {
  const agora = new Date()
  await gravarTreino(treinoId, dataLocal(agora), agora.toISOString())
}

export async function lancarTreino(treinoId: TreinoId, data: DataLocal): Promise<void> {
  if (!diasParaLancar(dataLocal(), []).some((d) => d.data === data)) {
    throw new ErroRegistro('Só dá para marcar treinos de ontem até 7 dias atrás.')
  }
  await gravarTreino(treinoId, data, null)
}

export async function apagarTreino(data: DataLocal): Promise<void> {
  await banco.treinosFeitos.delete(data)
}

export async function registrarPeso(kg: number): Promise<void> {
  await banco.pesos.put({ data: dataLocal(), kg })
}

async function mudarGoles(mudar: (goles: number[]) => number[]) {
  const data = dataLocal()
  await banco.transaction('rw', banco.agua, async () => {
    const goles = (await banco.agua.get(data))?.goles ?? []
    await banco.agua.put({ data, goles: mudar(goles) })
  })
}

export const beberAgua = (ml: number): Promise<void> => mudarGoles((goles) => [...goles, ml])
export const desfazerAgua = (): Promise<void> => mudarGoles((goles) => goles.slice(0, -1))

async function mudarConfig(mudanca: Partial<Config>) {
  await banco.transaction('rw', banco.config, async () => {
    const atual = await banco.config.get('eu')
    await banco.config.put({ ultimoBackup: null, adiadoAte: null, ...atual, ...mudanca, id: 'eu' })
  })
}

export const mudarBipe = (bipe: boolean): Promise<void> => mudarConfig({ bipe })
export const anotarBackup = (): Promise<void> => mudarConfig({ ultimoBackup: dataLocal(), adiadoAte: null })
export const adiarLembrete = (): Promise<void> => mudarConfig({ adiadoAte: somarDias(dataLocal(), 7) })
export const verGuiaIniciante = (): Promise<void> => mudarConfig({ guiaIniciante: true })

async function mudarGuia(exercicio: string, mudar: (g: Guiado) => Guiado) {
  await banco.transaction('rw', banco.guias, async () => {
    await banco.guias.put(mudar((await banco.guias.get(exercicio)) ?? { exercicio }))
  })
}

export const marcarVisto = (exercicio: string): Promise<void> => mudarGuia(exercicio, (g) => ({ ...g, visto: true }))

/** Texto vazio apaga a regulagem; null apaga o degrau. Sem `degrau`, ele fica como está. */
export const salvarRegulagem = (exercicio: string, texto: string, degrau?: number | null): Promise<void> =>
  mudarGuia(exercicio, ({ regulagem: _, degrau: antes, ...g }) => {
    const novo = degrau === undefined ? antes : degrau
    return { ...g, ...(texto.trim() && { regulagem: texto.trim() }), ...(novo && { degrau: novo }) }
  })

/** "Existe algum peso no meio?" Não: a pergunta não volta. */
export const semIntermediario = (exercicio: string): Promise<void> => mudarGuia(exercicio, (g) => ({ ...g, semIntermediario: true }))

/** O app para de oferecer a troca deste exercício. */
export const naoPerguntarTroca = (exercicio: string): Promise<void> => mudarGuia(exercicio, (g) => ({ ...g, semTroca: true }))

/** Cada explicação aparece uma vez só. */
export const marcarExplicado = (aviso: 'viuCorrecao' | 'viuTeste'): Promise<void> => mudarConfig({ [aviso]: true })
