import { trocarNaFicha } from '../features/treino/edicao'
import { gerarPlano, type Treino, type TreinoId } from '../features/treino/plano'
import { posicao, trocar } from '../features/treino/sessao'
import { comPausa, diasParado } from '../features/treino/volta'
import { ErroRegistro } from './acoes'
import { banco } from './banco'

async function fichaAtual(id: TreinoId): Promise<Treino> {
  const ficha = await banco.plano.get(id)
  if (!ficha) throw new ErroRegistro('Não encontrei essa ficha no seu plano.')
  return ficha
}

/** Só a ficha muda: histórico, recordes, cargas, regulagens e o treino em andamento ficam como estão. */
export async function mudarFicha(id: TreinoId, mudar: (t: Treino) => Treino): Promise<void> {
  await banco.transaction('rw', banco.plano, async () => {
    const atual = await fichaAtual(id)
    const nova = mudar(atual)
    if (nova !== atual) await banco.plano.put(nova)
  })
}

/** A ficha que o app monta com o perfil de hoje. */
export async function voltarAoOriginal(id: TreinoId): Promise<void> {
  await banco.transaction('rw', banco.perfil, banco.plano, async () => {
    const perfil = await banco.perfil.get('eu')
    const original = perfil && gerarPlano(perfil).find((t) => t.id === id)
    if (!original) throw new ErroRegistro('Não encontrei seu perfil. Feche e abra o Shape.')
    await banco.plano.put(original)
  })
}

/** Troca o exercício da vez. "sempre" muda também a ficha, no lugar que ele ocupa nela. Ou os dois mudam, ou nenhum. */
export async function trocarNoTreino(de: string, para: string, sempre: boolean): Promise<void> {
  await banco.transaction('rw', banco.emAndamento, banco.plano, banco.treinosFeitos, async () => {
    const s = await banco.emAndamento.get('eu')
    if (!s) throw new ErroRegistro('Esse treino já foi encerrado.')
    const item = posicao(s)?.item
    // Um segundo toque não troca o substituto.
    if (item?.exercicio !== de) return
    if (sempre) {
      const ficha = await fichaAtual(s.treinoId)
      const nova = trocarNaFicha(ficha, item.noLugarDe ?? de, para)
      if (nova === ficha) throw new ErroRegistro('A ficha mudou. Troque só hoje, ou edite a ficha na aba Treino.')
      await banco.plano.put(nova)
    }
    const nova = trocar(s, para, sempre)
    const feitos = await banco.treinosFeitos.toArray()
    const itens = nova.itens.map((i) => (i.exercicio === para && !i.feitas.length && !i.retorno ? comPausa(i, diasParado(feitos, i, s.data)) : i))
    await banco.emAndamento.put({ ...nova, itens })
  })
}
