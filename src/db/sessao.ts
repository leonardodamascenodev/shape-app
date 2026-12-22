import type { TreinoId } from '../features/treino/plano'
import { criar, temSeries, ultimaSerie, type Sessao } from '../features/treino/sessao'
import { dataLocal } from '../lib/datas'
import { ErroRegistro, seDiaLivre } from './acoes'
import { banco } from './banco'

const ENCERRADO = 'Esse treino já foi encerrado.'

/** Tocar duas vezes em "Iniciar" não recomeça o treino. */
export async function iniciarTreino(treinoId: TreinoId): Promise<void> {
  await banco.transaction('rw', banco.emAndamento, banco.plano, banco.treinosFeitos, async () => {
    if (await banco.emAndamento.get('eu')) return
    if (await banco.treinosFeitos.get(dataLocal())) throw new ErroRegistro('Você já treinou hoje. Vale um treino por dia.')
    const ficha = await banco.plano.get(treinoId)
    if (!ficha) throw new ErroRegistro('Não encontrei essa ficha no seu plano.')
    await banco.emAndamento.add(criar(ficha, new Date()))
  })
}

export async function mudarSessao(mudar: (s: Sessao) => Sessao): Promise<void> {
  await banco.transaction('rw', banco.emAndamento, async () => {
    const atual = await banco.emAndamento.get('eu')
    if (!atual) throw new ErroRegistro(ENCERRADO)
    await banco.emAndamento.put(mudar(atual))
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
        sessao: { inicio: s.inicio, fim, itens: s.itens.filter((i) => i.feitas.length > 0), esforco, nota: nota.trim() },
      })
      await banco.emAndamento.delete('eu')
    }),
  )
}

export async function descartarSessao(): Promise<void> {
  await banco.emAndamento.delete('eu')
}
