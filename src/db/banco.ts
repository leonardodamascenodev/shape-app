import Dexie, { type EntityTable } from 'dexie'
import type { Treino } from '../features/treino/plano'
import type { Sessao } from '../features/treino/sessao'
import type { Agua, Cintura, Config, Guiado, Perfil, Peso, TreinoFeito } from './tipos'

export class Banco extends Dexie {
  perfil!: EntityTable<Perfil, 'id'>
  plano!: EntityTable<Treino, 'id'>
  // A data é a chave: o próprio banco impede dois treinos no mesmo dia.
  treinosFeitos!: EntityTable<TreinoFeito, 'data'>
  pesos!: EntityTable<Peso, 'data'>
  cinturas!: EntityTable<Cintura, 'data'>
  agua!: EntityTable<Agua, 'data'>
  config!: EntityTable<Config, 'id'>
  emAndamento!: EntityTable<Sessao, 'id'>
  guias!: EntityTable<Guiado, 'exercicio'>

  constructor(nome = 'shape') {
    super(nome)
    // Já publicadas: para mudar as tabelas, acrescente version(4) e mantenha estas.
    this.version(1).stores({
      perfil: 'id',
      plano: 'id',
      treinosFeitos: 'data',
      pesos: 'data',
      cinturas: 'data',
      agua: 'data',
      config: 'id',
    })
    this.version(2).stores({ emAndamento: 'id' })
    this.version(3).stores({ guias: 'exercicio' })
  }
}

export const banco = new Banco()
