import type { ItemSessao } from '../features/treino/cargas'
import type { Experiencia, Limitacao, Minutos, Preferencia, Treino, TreinoId } from '../features/treino/plano'
import type { DataLocal } from '../lib/datas'
import type { Metas, Objetivo, Sexo } from '../lib/metas'

export const SINAIS = ['coracao', 'dor-no-peito', 'tontura', 'lesao', 'cirurgia', 'remedio'] as const
export type Sinal = (typeof SINAIS)[number]

export type DadosPerfil = {
  nome: string
  nascimento: DataLocal
  sexo: Sexo
  alturaCm: number
  objetivo: Objetivo
  /** 0 = domingo. */
  dias: number[]
  minutos: Minutos
  experiencia: Experiencia
  /** Ausente em quem começou antes de a pergunta existir: vale como misto, e Hoje pergunta. */
  preferencia?: Preferencia
  prontidao: Sinal[]
  limitacoes: Limitacao[]
}

export type Respostas = DadosPerfil & { pesoKg: number; cinturaCm: number | null }

export type Perfil = DadosPerfil & { id: 'eu'; metas: Metas; criadoEm: DataLocal }

export type TreinoFeito = {
  data: DataLocal
  /** Instante exato, ou null quando foi lançado depois. */
  feitoEm: string | null
  treinoId: TreinoId
  /** Cópia da ficha daquele dia: mudar o plano não altera o histórico. */
  ficha: Treino
  /** Ausente quando o treino foi marcado sem registrar as séries. */
  sessao?: SessaoFeita
}

export type SessaoFeita = {
  inicio: string
  /** Fim da última série. */
  fim: string
  /** Só os exercícios que tiveram série. */
  itens: ItemSessao[]
  /** De 1 a 10. */
  esforco: number | null
  nota: string
}

export type Peso = { data: DataLocal; kg: number }
export type Cintura = { data: DataLocal; cm: number }
/** Cada toque em separado, para desfazer mesmo depois de reabrir o app. */
export type Agua = { data: DataLocal; goles: number[] }
/** O que a pessoa já viu e anotou sobre cada exercício. */
export type Guiado = {
  exercicio: string
  /** Já fechou o "Como fazer": ele não abre mais sozinho. */
  visto?: true
  /** Como a pessoa deixa o aparelho: "banco no 4, encosto no 2". */
  regulagem?: string
  /** De quantos em quantos quilos esse aparelho sobe, quando não é o de costume. */
  degrau?: number
  /** Não há peso entre os dois degraus: a pergunta não volta. */
  semIntermediario?: true
  /** "Não perguntar mais" se quer trocar este exercício. */
  semTroca?: true
}
export type Config = {
  id: 'eu'
  ultimoBackup: DataLocal | null
  adiadoAte: DataLocal | null
  bipe?: boolean
  /** Já abriu ou dispensou o guia do iniciante. */
  guiaIniciante?: true
  /** Já leu como corrigir uma série que saiu diferente da meta. */
  viuCorrecao?: true
  /** Já soube que os testes de carga alongam o treino. */
  viuTeste?: true
  /** As fichas salvas já passaram por `revisarFichas`. */
  fichasRevisadas?: true
}

export const LIMITES = {
  idade: [16, 100],
  alturaCm: [130, 220],
  pesoKg: [35, 250],
  cinturaCm: [40, 200],
  dias: [2, 6],
} as const satisfies Record<string, readonly [number, number]>

export const dentro = (n: number, [min, max]: readonly [number, number]): boolean => n >= min && n <= max
