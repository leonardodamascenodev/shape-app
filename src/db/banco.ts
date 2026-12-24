import Dexie, { type EntityTable } from 'dexie'
import type { DiaPlano } from '../features/dieta/semana'
import type { Treino } from '../features/treino/plano'
import type { Sessao } from '../features/treino/sessao'
import type { Agua, AlimentoProprio, Cintura, Config, Dieta, Guiado, Perfil, Peso, PontoGps, RefeicaoFeita, TesteGps, TreinoFeito } from './tipos'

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
  dieta!: EntityTable<Dieta, 'id'>
  cardapio!: EntityTable<DiaPlano, 'data'>
  refeicoes!: EntityTable<RefeicaoFeita, 'id'>
  alimentos!: EntityTable<AlimentoProprio, 'id'>
  testesGps!: EntityTable<TesteGps, 'id'>
  pontosGps!: EntityTable<PontoGps, 'id'>

  constructor(nome = 'shape') {
    super(nome)
    // Já publicadas: para mudar as tabelas, acrescente version(6) e mantenha estas.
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
    this.version(4).stores({ dieta: 'id', cardapio: 'data', refeicoes: 'id, data', alimentos: 'id' })
    this.version(5).stores({ testesGps: '++id', pontosGps: '++id, teste' })
  }
}

export const banco = new Banco()

/** Localização: nunca entra no backup, nem vem de um. */
const SO_NO_APARELHO = ['testesGps', 'pontosGps']
export const tabelasDoBackup = () => banco.tables.filter((t) => !SO_NO_APARELHO.includes(t.name))
