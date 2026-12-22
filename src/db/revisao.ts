import { revisarFicha } from '../features/treino/plano'
import { banco } from './banco'

/**
 * Acerta as fichas salvas por uma versão anterior, uma vez só, menos as que a pessoa editou. As fichas e a marca mudam na mesma
 * transação: se algo falhar, tudo fica como estava. Não faz parte da troca de versão do banco
 * porque ali uma falha impediria o app de abrir.
 */
export async function revisarFichas(): Promise<void> {
  await banco.transaction('rw', banco.perfil, banco.plano, banco.config, async () => {
    const [perfil, config] = await Promise.all([banco.perfil.get('eu'), banco.config.get('eu')])
    if (!perfil || config?.fichasRevisadas) return
    const fichas = await banco.plano.toArray()
    await banco.plano.bulkPut(fichas.map((f) => revisarFicha(f, perfil.limitacoes)))
    await banco.config.put({ ultimoBackup: null, adiadoAte: null, ...config, id: 'eu', fichasRevisadas: true })
  })
}
