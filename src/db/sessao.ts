import { meta, vezesAnteriores } from '../features/treino/cargas'
import { regrasDe } from '../features/treino/degraus'
import { testeComecou } from '../features/treino/edicao'
import type { Treino, TreinoId } from '../features/treino/plano'
import type { ItemSessao } from '../features/treino/series'
import { criar, temSeries, ultimaSerie, type Sessao } from '../features/treino/sessao'
import { estadoTeste, inicioDoNovoTeste } from '../features/treino/teste'
import { dataLocal } from '../lib/datas'
import { ErroRegistro, seDiaLivre } from './acoes'
import { banco } from './banco'

const ENCERRADO = 'Esse treino já foi encerrado.'

/** Onde começa um teste marcado na ficha: um pouco abaixo da última carga. null quando não há carga, ou já há um teste aberto. */
async function inicioDosTestes(ficha: Treino): Promise<(item: ItemSessao) => number | null> {
  const [perfil, peso, feitos, guias] = await Promise.all([
    banco.perfil.get('eu'),
    banco.pesos.orderBy('data').last(),
    banco.treinosFeitos.toArray(),
    banco.guias.toArray(),
  ])
  return (item) => {
    if (!perfil) return null
    const id = item.exercicio
    const degrau = guias.find((g) => g.exercicio === id)?.degrau
    const regras = regrasDe(id, { ...perfil, pesoKg: peso?.kg ?? perfil.metas.pesoBase }, ficha.rir, degrau)
    const anteriores = vezesAnteriores(feitos, id)
    if (estadoTeste(item, anteriores, regras)) return null
    const { kg } = meta(item, anteriores, regras)
    return kg === null ? null : inicioDoNovoTeste(id, kg, degrau)
  }
}

/** Tocar duas vezes em "Iniciar" não recomeça o treino. */
export async function iniciarTreino(treinoId: TreinoId): Promise<void> {
  await banco.transaction('rw', banco.tables, async () => {
    if (await banco.emAndamento.get('eu')) return
    if (await banco.treinosFeitos.get(dataLocal())) throw new ErroRegistro('Você já treinou hoje. Vale um treino por dia.')
    const ficha = await banco.plano.get(treinoId)
    if (!ficha) throw new ErroRegistro('Não encontrei essa ficha no seu plano.')
    await banco.emAndamento.add(criar(ficha, new Date(), await inicioDosTestes(ficha)))
  })
}

export async function mudarSessao(mudar: (s: Sessao) => Sessao): Promise<void> {
  await banco.transaction('rw', banco.emAndamento, banco.plano, async () => {
    const atual = await banco.emAndamento.get('eu')
    if (!atual) throw new ErroRegistro(ENCERRADO)
    const nova = mudar(atual)
    await banco.emAndamento.put(nova)
    // A primeira série do teste marcado apaga a marca na ficha. Editada depois, com outra faixa, a marca é de outro teste.
    const testou = (s: Sessao, id: string) => !!s.itens.find((i) => i.exercicio === id)?.feitas.some((f) => f.teste)
    const comecou = nova.itens.filter((i) => i.testar && testou(nova, i.exercicio) && !testou(atual, i.exercicio))
    const ficha = comecou.length ? await banco.plano.get(nova.treinoId) : undefined
    if (ficha) await banco.plano.put(comecou.reduce((f, i) => testeComecou(f, i.exercicio, i.reps), ficha))
  })
}

/** Passa o treino para o histórico. Ou as duas tabelas mudam, ou nenhuma. */
export async function salvarSessao({ esforco, nota }: { esforco: number | null; nota: string }): Promise<void> {
  await seDiaLivre(() =>
    banco.transaction('rw', banco.emAndamento, banco.treinosFeitos, async () => {
      const s = await banco.emAndamento.get('eu')
      if (!s) throw new ErroRegistro(ENCERRADO)
      const ultima = ultimaSerie(s)
      if (!ultima || !temSeries(s)) throw new ErroRegistro('Esse treino ainda não tem nenhuma série.')
      const fim = ultima.serie.em
      await banco.treinosFeitos.add({
        data: s.data,
        feitoEm: fim,
        treinoId: s.treinoId,
        ficha: s.ficha,
        sessao: { inicio: s.inicio, fim, itens: s.itens.filter((i) => i.feitas.length > 0).map(({ testar: _, noLugarDe: __, ...i }) => i), esforco, nota: nota.trim() },
      })
      await banco.emAndamento.delete('eu')
    }),
  )
}

export async function descartarSessao(): Promise<void> {
  await banco.emAndamento.delete('eu')
}
