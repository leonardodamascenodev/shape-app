import { DEGRAU_MINIMO } from '../features/treino/degraus'
import { MARCAS, RESTRICAO_IDS } from '../features/dieta/marcas'
import { SLOT_IDS } from '../features/dieta/semana'
import { EXERCICIOS } from '../features/treino/exercicios'
import { TREINO_IDS } from '../features/treino/plano'
import { RESPOSTAS } from '../features/treino/series'
import { MOVIMENTOS } from '../lib/metas'
import { dataLocal, dataValida, somarDias, type DataLocal } from '../lib/datas'
import { banco } from './banco'
import { revisarFichas } from './revisao'
import { SAUDE, SINAIS, type Config, type Dieta, type Perfil } from './tipos'

const FORMATO = 9

type Linha = Record<string, unknown>
export type Backup = {
  app: 'shape'
  formato: typeof FORMATO
  /** O formato do arquivo lido, quando é mais antigo. */
  origem?: number
  exportadoEm: string
  dados: Record<string, Linha[] | undefined>
}

/** Falha com mensagem pronta para mostrar na tela. */
export class ErroBackup extends Error {}

export async function montarBackup(): Promise<Backup> {
  // Uma transação só: o arquivo é um retrato de um único momento.
  const dados = await banco.transaction('r', banco.tables, async () => {
    const saida: Record<string, Linha[]> = {}
    for (const tabela of banco.tables) saida[tabela.name] = await tabela.toArray()
    return saida
  })
  return { app: 'shape', formato: FORMATO, exportadoEm: new Date().toISOString(), dados }
}

export function arquivoDoBackup(b: Backup): File {
  const nome = `shape-backup-${dataLocal(new Date(b.exportadoEm))}.json`
  return new File([JSON.stringify(b)], nome, { type: 'application/json' })
}

// ---- Validação: o arquivo inteiro é conferido antes de tocar no banco. ----

type Regra = (v: unknown) => boolean

const objeto = (v: unknown): v is Linha => typeof v === 'object' && v !== null && !Array.isArray(v)
const texto: Regra = (v) => typeof v === 'string' && v.trim() !== ''
const numero: Regra = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0
const positivo: Regra = (v) => numero(v) && v !== 0
const instante: Regra = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) && !Number.isNaN(Date.parse(v))
const ou =
  (regra: Regra, valor: unknown): Regra =>
  (v) =>
    v === valor || regra(v)
const um =
  (...opcoes: readonly unknown[]): Regra =>
  (v) =>
    opcoes.includes(v)
const lista =
  (regra: Regra, min = 0): Regra =>
  (v) =>
    Array.isArray(v) && v.length >= min && v.every(regra)
const semRepetir =
  (regra: Regra): Regra =>
  (v) =>
    regra(v) && new Set(v as unknown[]).size === (v as unknown[]).length
const forma =
  (campos: Record<string, Regra>): Regra =>
  (v) =>
    objeto(v) && Object.entries(campos).every(([campo, regra]) => regra(v[campo]))

const ITEM = {
  exercicio: texto,
  nome: texto,
  series: positivo,
  reps: texto,
  descanso: numero,
  porLado: um(true, undefined),
  testar: um(true, undefined),
}
// O histórico pode citar exercício que saiu do catálogo; o que ainda vai ser treinado, não.
const conhecido = um(...Object.keys(EXERCICIOS))

const ESFORCO = um(null, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10)
const NOTA: Regra = (v) => typeof v === 'string'

const itemSessao = {
  ...ITEM,
  feitas: lista(
    forma({
      kg: ou(numero, null),
      n: positivo,
      em: instante,
      aquecimento: um(true, undefined),
      tecnica: um('deu', 'nao', undefined),
      faltou: um(0, 1, undefined),
      teste: um(...RESPOSTAS, undefined),
    }),
  ),
  refazer: ou(forma({ kg: numero, desde: instante }), undefined),
  retorno: ou(forma({ dias: positivo, recusado: um(true, undefined) }), undefined),
  voltar: ou(forma({ kg: numero, n: positivo, desde: instante }), undefined),
  tentar: um(true, undefined),
  semTentar: um(true, undefined),
  noLugarDe: ou(texto, undefined),
  extras: ou(Number.isInteger, undefined),
  pulado: um(true, undefined),
}

const treino = forma({
  id: um(...TREINO_IDS),
  ordem: numero,
  nome: texto,
  rir: texto,
  minutos: numero,
  editada: um(true, undefined),
  itens: lista(
    forma(ITEM),
    1,
  ),
})

const sessao: Regra = (v) =>
  forma({
    id: um('eu'),
    data: dataValida,
    inicio: instante,
    retomadaEm: ou(instante, undefined),
    treinoId: um(...TREINO_IDS),
    ficha: treino,
    itens: lista(forma({ ...itemSessao, exercicio: conhecido }), 1),
    atual: ou(numero, null),
    aquecendo: um(true, undefined),
    concluindo: ou(instante, null),
    descanso: ou(forma({ inicio: instante, fim: instante }), null),
    esforco: ou(ESFORCO, undefined),
    nota: ou(NOTA, undefined),
  })(v) &&
  um(null, ...((v as Linha).itens as unknown[]).keys())((v as Linha).atual)

// ---- Dieta ----

const mapa =
  (chave: Regra, valor: Regra): Regra =>
  (v) =>
    objeto(v) && Object.entries(v).every(([c, x]) => chave(c) && valor(x))
const booleano = um(true, undefined)
const hora: Regra = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
const sinal: Regra = (v) => typeof v === 'number' && Number.isFinite(v)
// Alimento que sair do app numa versão futura não estraga o arquivo: o cardápio se refaz sem ele.
const slot = um(...SLOT_IDS)
const MACROS = { kcal: numero, prot: numero, gord: numero, carbo: numero }

const LUGAR = um('geladeira', 'freezer')

const TABELAS_DA_DIETA: Record<string, { chave: string; linha: Regra }> = {
  dieta: {
    chave: 'id',
    linha: forma({
      id: um('eu'),
      quantas: um(3, 4, 5, 6),
      horarios: mapa(slot, hora),
      restricoes: semRepetir(lista(um(...RESTRICAO_IDS))),
      naoComo: semRepetir(lista(texto)),
      saude: semRepetir(lista(um(...SAUDE))),
      orcamento: um('apertado', 'normal'),
      cozinha: um('eu', 'outra'),
      tempo: um(20, 40, 60),
      modo: um('marmita', 'equilibrado', 'variado', 'simples'),
      favoritas: semRepetir(lista(texto)),
      naoGosto: semRepetir(lista(texto)),
      trocasDeAlimento: mapa(texto, mapa(texto, texto)),
      trocasDeRefeicao: mapa(texto, texto),
      semente: numero,
      panelas: mapa(texto, forma({ cru: positivo, cozido: positivo, data: dataValida })),
      marmita: ou(
        forma({ carbo: texto, feijao: ou(texto, undefined), proteinas: semRepetir(lista(texto)), legumes: semRepetir(lista(texto)), quantas: um(14, 10, 7, 5), dias: semRepetir(lista(um(0, 1, 2, 3, 4, 5, 6))) }),
        undefined,
      ),
      levas: ou(
        lista(forma({ dia: dataValida, potes: lista(forma({ data: dataValida, slot, onde: LUGAR, itens: lista(texto) })), tiradas: forma({ geladeira: numero, freezer: numero }) })),
        undefined,
      ),
      vetadas: ou(numero, undefined),
      dispensouMarmita: booleano,
    }),
  },
  cardapio: {
    chave: 'data',
    linha: forma({
      data: dataValida,
      bloco: dataValida,
      refeicoes: lista(
        forma({
          slot,
          prato: texto,
          nome: texto,
          passos: lista(texto),
          preparo: ou(texto, undefined),
          extras: ou(lista(texto), undefined),
          marmita: ou(forma({ cozinhar: ou(dataValida, null) }), undefined),
          itens: lista(forma({ id: texto, g: positivo, ...MACROS }), 1),
        }),
      ),
      alvo: forma({ kcal: positivo, prot: positivo, gord: positivo }),
      falta: forma({ kcal: sinal, prot: sinal, gord: sinal }),
      semOpcao: lista(slot),
    }),
  },
  refeicoes: {
    chave: 'id',
    linha: forma({
      id: texto,
      data: dataValida,
      slot: ou(slot, null),
      em: instante,
      nome: texto,
      prato: ou(texto, undefined),
      origem: um('plano', 'diferente', 'casa'),
      leva: ou(dataValida, undefined),
      itens: lista(forma({ alimento: texto, nome: texto, g: positivo, estimado: booleano, ...MACROS }), 1),
    }),
  },
  alimentos: {
    chave: 'id',
    linha: forma({ id: texto, nome: texto, fonte: um('Rótulo'), por100: forma(MACROS), marcas: ou(semRepetir(lista(um(...MARCAS))), undefined) }),
  },
}

const TABELAS: Record<string, { chave: string; linha: Regra }> = {
  perfil: {
    chave: 'id',
    linha: forma({
      id: um('eu'),
      nome: texto,
      nascimento: dataValida,
      sexo: um('masculino', 'feminino'),
      alturaCm: positivo,
      objetivo: um('ganhar', 'manter', 'definir'),
      dias: semRepetir(lista(um(0, 1, 2, 3, 4, 5, 6), 1)),
      minutos: um(45, 60, 75),
      experiencia: um('iniciante', 'intermediario'),
      preferencia: um('maquinas', 'misto', undefined),
      prontidao: semRepetir(lista(um(...SINAIS))),
      limitacoes: semRepetir(lista(um('ombro', 'joelho', 'lombar', 'punho'))),
      metas: forma({
        pesoBase: positivo,
        tmb: positivo,
        gasto: positivo,
        kcal: positivo,
        proteina: positivo,
        gordura: positivo,
        carbo: numero,
        aguaMl: positivo,
      }),
      criadoEm: dataValida,
      pausa: ou(forma({ desde: dataValida, volta: ou(dataValida, null), movimento: um(...Object.keys(MOVIMENTOS)), adiadaEm: ou(dataValida, undefined) }), undefined),
    }),
  },
  plano: { chave: 'id', linha: treino },
  treinosFeitos: {
    chave: 'data',
    linha: forma({
      data: dataValida,
      feitoEm: ou(instante, null),
      treinoId: um(...TREINO_IDS),
      ficha: treino,
      sessao: ou(
        forma({
          inicio: instante,
          fim: instante,
          itens: lista(forma(itemSessao), 1),
          esforco: ESFORCO,
          nota: NOTA,
        }),
        undefined,
      ),
    }),
  },
  pesos: { chave: 'data', linha: forma({ data: dataValida, kg: positivo }) },
  cinturas: { chave: 'data', linha: forma({ data: dataValida, cm: positivo }) },
  agua: { chave: 'data', linha: forma({ data: dataValida, goles: lista(positivo) }) },
  config: {
    chave: 'id',
    linha: forma({
      id: um('eu'),
      ultimoBackup: ou(dataValida, null),
      adiadoAte: ou(dataValida, null),
      bipe: um(true, false, undefined),
      guiaIniciante: um(true, undefined),
      viuCorrecao: um(true, undefined),
      viuTeste: um(true, undefined),
      fichasRevisadas: um(true, undefined),
    }),
  },
  emAndamento: { chave: 'id', linha: sessao },
  guias: { chave: 'exercicio', linha: forma({ exercicio: texto, visto: um(true, undefined), regulagem: ou(texto, undefined), degrau: ou((v) => numero(v) && (v as number) >= DEGRAU_MINIMO, undefined), semIntermediario: um(true, undefined), semTroca: um(true, undefined) }) },
  ...TABELAS_DA_DIETA,
}

/** A tabela ainda não existia no formato do arquivo. */
const naoTinha = (tabela: string, formato: number): boolean => (tabela === 'guias' && formato < 4) || (tabela in TABELAS_DA_DIETA && formato < 8)

export function lerBackup(conteudo: string): Backup {
  let b: unknown
  try {
    b = JSON.parse(conteudo)
  } catch {
    b = null
  }
  if (!objeto(b) || b.app !== 'shape') throw new ErroBackup('Esse arquivo não é um backup do Shape.')
  if (typeof b.formato === 'number' && b.formato > FORMATO) {
    throw new ErroBackup('Esse backup veio de uma versão mais nova. Atualize o Shape e tente de novo.')
  }

  const danificado = new ErroBackup('Esse backup está incompleto ou danificado. Seus dados não mudaram.')
  const { formato } = b
  // O formato 1 não tinha treino em andamento. O 2 não tinha preferência nem técnica, que são opcionais.
  // Antes do 4 não havia regulagens: a tabela fica de fora, e a importação mantém as do aparelho.
  // Antes do 5 não havia degrau nem teste de carga. Os degraus do aparelho também ficam.
  // Antes do 6 não havia ficha editada: as do arquivo entram sem marca.
  // Antes do 7 não havia pausa, volta de carga nem as respostas que não voltam a ser perguntadas, que são opcionais.
  // Antes do 8 não havia dieta: a do aparelho fica, com as alergias.
  // Antes do 9 não havia o modo Marmita, que só tem campos opcionais.
  const dados = formato === 1 && objeto(b.dados) ? { ...b.dados, emAndamento: [] } : b.dados
  if (!um(1, 2, 3, 4, 5, 6, 7, 8, FORMATO)(formato) || !instante(b.exportadoEm) || !objeto(dados)) throw danificado
  for (const [nome, { chave, linha }] of Object.entries(TABELAS)) {
    if (naoTinha(nome, formato as number)) continue
    const linhas = dados[nome]
    if (!Array.isArray(linhas) || !linhas.every(linha)) throw danificado
    if (new Set(linhas.map((l) => l[chave])).size !== linhas.length) throw danificado
  }
  const quantas = (nome: string) => (dados[nome] as Linha[]).length
  if (quantas('perfil') !== 1 || quantas('plano') !== TREINO_IDS.length) throw danificado
  const conhecidos = Object.fromEntries(Object.entries(dados).filter(([nome]) => !naoTinha(nome, formato as number)))
  return { ...b, formato: FORMATO, ...(formato !== FORMATO && { origem: formato }), dados: conhecidos } as Backup
}

/**
 * O arquivo pode ser de antes de uma alergia, de uma restrição ou da gravidez, ou de antes da dieta.
 * Elas continuam valendo: tirar é decisão da pessoa, nas respostas, e nunca efeito de um backup.
 */
async function manterCuidados(antes: Dieta | undefined): Promise<void> {
  if (!antes) return
  const agora = await banco.dieta.get('eu')
  const juntar = <T,>(a: T[], b: T[]) => [...new Set([...a, ...b])]
  await banco.dieta.put(agora ? { ...agora, restricoes: juntar(agora.restricoes, antes.restricoes), saude: juntar(agora.saude, antes.saude) } : antes)
}

/** Troca tudo o que está no aparelho, menos o que o arquivo não conhece. Se algo falhar, a transação desfaz a troca inteira. */
export async function restaurarBackup(b: Backup): Promise<void> {
  const hoje = dataLocal()
  const exportado = dataLocal(new Date(b.exportadoEm))
  await banco.transaction('rw', banco.tables, async () => {
    const degraus = b.origem === 4 ? (await banco.guias.toArray()).filter((g) => g.degrau) : []
    const [dieta, perfil] = [await banco.dieta.get('eu'), await banco.perfil.get('eu')]
    for (const tabela of banco.tables) {
      const linhas = b.dados[tabela.name]
      if (!linhas) continue
      await tabela.clear()
      await tabela.bulkAdd(linhas)
    }
    for (const { exercicio, degrau } of degraus) {
      await banco.guias.put({ ...((await banco.guias.get(exercicio)) ?? { exercicio }), degrau })
    }
    await manterCuidados(dieta)
    // Um arquivo de antes da pausa não sabe dela.
    if (perfil?.pausa && b.origem && b.origem < 8) await banco.perfil.update('eu', { pausa: perfil.pausa })
    const config = await banco.config.get('eu')
    await banco.config.put({ ...config, id: 'eu', ultimoBackup: exportado < hoje ? exportado : hoje, adiadoAte: null })
    await revisarFichas()
  })
}

function baixar(arquivo: File) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(arquivo)
  link.href = url
  link.download = arquivo.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** Chamar direto no toque: o Safari recusa `share` se houver espera antes dele. */
export async function enviarBackup(arquivo: File): Promise<'enviado' | 'baixado' | 'cancelado'> {
  const dados = { files: [arquivo] }
  if (navigator.canShare?.(dados)) {
    try {
      await navigator.share(dados)
      return 'enviado'
    } catch (erro) {
      if (erro instanceof DOMException && erro.name === 'AbortError') return 'cancelado'
    }
  }
  baixar(arquivo)
  return 'baixado'
}

const DIAS_SEM_BACKUP = 30

export function precisaLembrar(hoje: DataLocal, perfil: Perfil, config: Config): boolean {
  if (config.adiadoAte && hoje < config.adiadoAte) return false
  return hoje >= somarDias(config.ultimoBackup ?? perfil.criadoEm, DIAS_SEM_BACKUP)
}
