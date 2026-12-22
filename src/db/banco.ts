import Dexie, { type EntityTable } from 'dexie'
import type { Treino } from '../features/treino/plano'
import type { Agua, Cintura, Config, Perfil, Peso, TreinoFeito } from './tipos'

class Banco extends Dexie {
  perfil!: EntityTable<Perfil, 'id'>
  plano!: EntityTable<Treino, 'id'>
  // A data é a chave: o próprio banco impede dois treinos no mesmo dia.
  treinosFeitos!: EntityTable<TreinoFeito, 'data'>
  pesos!: EntityTable<Peso, 'data'>
  cinturas!: EntityTable<Cintura, 'data'>
  agua!: EntityTable<Agua, 'data'>
  config!: EntityTable<Config, 'id'>

  constructor() {
    super('shape')
    // Já publicado: para mudar as tabelas, acrescente version(2) e mantenha esta.
    this.version(1).stores({
      perfil: 'id',
      plano: 'id',
      treinosFeitos: 'data',
      pesos: 'data',
      cinturas: 'data',
      agua: 'data',
      config: 'id',
    })
  }
}

export const banco = new Banco()
