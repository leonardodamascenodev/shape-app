import type { MedidaDaPanela } from '../features/dieta/casa'
import type { Alimento, IngredienteId, Macros } from '../features/dieta/ingredientes'
import type { TrocasDeAlimento } from '../features/dieta/pratos'
import type { Restricao } from '../features/dieta/marcas'
import type { EscolhaMarmita, Modo, Preferencias, Quantas, Refeicao, Slot } from '../features/dieta/semana'
import type { ItemSessao } from '../features/treino/cargas'
import type { Experiencia, Limitacao, Minutos, Preferencia, Treino, TreinoId } from '../features/treino/plano'
import type { DataLocal } from '../lib/datas'
import type { Metas, Movimento, Objetivo, Sexo } from '../lib/metas'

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

/** "Estou sem treinar". Na data de volta, o app pergunta; ele não muda a meta sozinho. */
export type Pausa = { desde: DataLocal; volta: DataLocal | null; movimento: Movimento; /** O último "Ainda não". */ adiadaEm?: DataLocal }

export type Perfil = DadosPerfil & {
  id: 'eu'
  /** As metas de quem treina. Na pausa, use `metasVigentes`. */
  metas: Metas
  criadoEm: DataLocal
  pausa?: Pausa
}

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

export const SAUDE = ['doenca', 'gravidez', 'remedio'] as const
export type Saude = (typeof SAUDE)[number]

/** As respostas da dieta. */
export type RespostasDieta = {
  quantas: Quantas
  horarios: Partial<Record<Slot, string>>
  restricoes: Restricao[]
  naoComo: IngredienteId[]
  saude: Saude[]
  orcamento: Preferencias['orcamento']
  cozinha: 'eu' | 'outra'
  tempo: Preferencias['tempo']
  modo: Modo
  /** Ausente em quem nunca escolheu: vale a escolha padrão. */
  marmita?: EscolhaMarmita
}

export type Lugar = 'geladeira' | 'freezer'
/** As marmitas feitas num dia. As que restam são os potes menos os registros que saíram deles. */
export type Leva = {
  dia: DataLocal
  /** O que há de verdade em cada pote: mudar o cardápio não muda a comida pronta. */
  potes: { data: DataLocal; slot: Slot; onde: Lugar; refeicao: Refeicao }[]
}
export type Dieta = RespostasDieta & {
  id: 'eu'
  favoritas: string[]
  naoGosto: string[]
  trocasDeAlimento: TrocasDeAlimento
  trocasDeRefeicao: Record<string, string>
  /** Muda quando a pessoa pede outra semana. */
  semente: number
  /** Peso cru e cozido da última panela de macarrão ou de grão-de-bico. */
  panelas: Partial<Record<IngredienteId, MedidaDaPanela>>
  levas?: Leva[]
  /** Marmitas guardadas que passaram a ter algo proibido nas respostas. A tela avisa. */
  vetadas?: number
  /** "Agora não" para a oferta do modo Marmita. */
  dispensouMarmita?: true
}

/** Cópia dos valores daquele dia: uma tabela nova não muda o que já foi comido. */
export type ItemComido = Macros & { alimento: string; nome: string; g: number; estimado?: true }
export type RefeicaoFeita = {
  /** "2026-01-08:almoco", ou "2026-01-08:extra:<instante>" para o que foi além do plano. */
  id: string
  data: DataLocal
  slot: Slot | null
  em: string
  nome: string
  prato?: string
  origem: 'plano' | 'diferente' | 'casa'
  /** Saiu de um pote feito neste dia. */
  leva?: DataLocal
  itens: ItemComido[]
}
/** Criado pelo rótulo. */
export type AlimentoProprio = Alimento & { fonte: 'Rótulo' }

// ---- Teste de GPS: fica só neste aparelho, fora do backup. ----

/** Um ponto como o aparelho entregou, sem filtro. Horários em milissegundos. */
export type PontoGps = {
  id?: number
  teste: number
  /** Quando a posição foi medida. */
  t: number
  /** Quando ela chegou ao app. */
  em: number
  lat: number
  lon: number
  /** Raio de erro informado, em metros. */
  precisao: number
  altitude: number | null
  precisaoAltitude: number | null
  velocidade: number | null
  rumo: number | null
}
export type EventoGps = {
  /** "saiu": a tela apagou ou outro app entrou na frente. "fechado": o app foi encerrado; `em` é o último registro. */
  tipo: 'saiu' | 'voltou' | 'fechado' | 'tela-negada' | 'tela-caiu'
  em: number
}
export type TesteGps = {
  id?: number
  inicio: number
  fim: number | null
  eventos: EventoGps[]
  bateriaInicio: number | null
  bateriaFim: number | null
  esquentou?: 'nao' | 'pouco' | 'demais'
  /** A conta feita ao encerrar. Os pontos ficam, para refazer se a regra mudar. */
  resultado?: { regra: number; distancia: number }
}

export const LIMITES = {
  idade: [16, 100],
  alturaCm: [130, 220],
  pesoKg: [35, 250],
  cinturaCm: [40, 200],
  dias: [2, 6],
} as const satisfies Record<string, readonly [number, number]>

export const dentro = (n: number, [min, max]: readonly [number, number]): boolean => n >= min && n <= max
