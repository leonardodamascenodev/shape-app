import { expect, test } from 'vitest'
import { daCasa, montarPrato } from './casa'
import { cozinhar } from './cozinhar'
import { alimentoDe, buscar, ingrediente, INGREDIENTE_IDS, type IngredienteId } from './ingredientes'
import { RESTRICAO_IDS, type Restricao } from './marcas'
import { escolhaPossivel, gerarMarmitas, MARMITA_PADRAO, opcoesDaEscolha, reporcionarMarmitas } from './marmita'
import { PRATOS, TODOS_OS_PRATOS } from './pratos'
import { preparoDoDia } from './preparo'
import { gerarBloco, macrosDaRefeicao, opcoes, refeicaoPermitida, reporcionar, type Refeicao } from './semana'
import { GANHAR, MANTER, parte, preferencias } from './teste'
import { opcoesDeAlimento, opcoesDeTroca, trocarAlimento } from './trocas'

/**
 * A segunda conferência: pelo nome, sem usar as marcas. Se uma marca estiver errada ou faltar,
 * o cardápio mostraria o alimento, e este teste acusa.
 */
const PALAVRAS: Record<Restricao, RegExp> = {
  gluten: /p[ãa]o|macarr|trigo|aveia|centeio|cevada|biscoito|bolo|lasanha|farinha de rosca|torrada|massa|cerveja|quibe|milanesa|empada|coxinha|pastel|croquete|nhoque|yakisoba|tabule/i,
  leite: /leite|queijo|iogurte|manteiga|mu[çs]+arela|mozarela|ricota|requeij|coalhada|creme de leite|chantilly|l[áa]ctea|petit|capuccino|estrogonofe|forma, integral|forma integral|p[ãa]o integral/i,
  ovo: /\bovos?\b|omelete|gema|clara|maionese|quindim|milanesa|macarr|lasanha|massa/i,
  peixe: /peixe|sardinha|atum|merluza|pescad|bacalhau|salm|tilápia|cação|corvina|lambari|manjuba|pintado|tucunar|corimba|abadejo|dourada|porquinho/i,
  crustaceo: /camar|caranguejo|lagosta|siri|marisco|mexilh|acaraj|vatap|tacac/i,
  amendoim: /amendoim|paçoca|pé-de-moleque/i,
  castanha: /castanha|\bnoz(es)?\b|amêndoa|avel|pistache/i,
  soja: /p[ãa]o|soja|tofu|shoyu|óleo, de soja|conserva em óleo|sardinha em óleo|forma, integral|forma integral|yakisoba/i,
  'sem-carne-vermelha': /carne|bovin|porco|lombo|bife|patinho|lingü|presunto|mortadela|salame|toucinho|hamb|quibe|feijoada/i,
  'sem-porco': /porco|lombo|lingü|presunto|mortadela|salame|toucinho|feijoada|apresuntado/i,
  vegetariana: /carne|bovin|porco|lombo|bife|patinho|frango|peru|sobrecoxa|lingü|presunto|peixe|sardinha|atum|merluza|pescad|bacalhau|salm|camar|caranguejo|cação|corvina/i,
  vegana: /carne|bovin|porco|lombo|bife|patinho|frango|peru|sobrecoxa|lingü|presunto|peixe|sardinha|atum|merluza|pescad|bacalhau|salm|camar|caranguejo|leite|queijo|iogurte|manteiga|mu[çs]+arela|mozarela|ricota|\bovos?\b|\bmel(?![\p{L}])|omelete|macarr|forma, integral|forma integral|p[ãa]o integral/iu,
}
/** Nomes inteiros que enganam as palavras acima. Só o trecho sai: o resto do nome continua valendo. */
const ENGANOS = /couve[, -]+manteiga|queijo \(tofu\)|(castanha-de-caju|farinha, de mandioca|amêndoa), torrada|fruta-pão|castanha-de-caju torrada|cuscuz, de milho/gi
const semEnganos = (nome: string) => nome.replace(ENGANOS, (x) => x.replace(/manteiga|queijo|torrada|-pão/gi, ''))
const proibidoPeloNome = (nome: string, r: Restricao) => PALAVRAS[r].test(semEnganos(nome))

function conferirItens(itens: readonly { id: IngredienteId }[], rs: readonly Restricao[], onde: string) {
  for (const { id } of itens) {
    const nomes = [ingrediente(id).nome, alimentoDe(id).nome]
    for (const r of rs) for (const nome of nomes) if (proibidoPeloNome(nome, r)) expect.fail(`${r}: "${nome}" em ${onde}`)
  }
}
const nomeLimpo = (r: Refeicao, rs: readonly Restricao[]) => {
  for (const x of rs) for (const texto of [r.nome, ...r.passos]) if (proibidoPeloNome(texto, x)) expect.fail(`${x}: "${texto}" em ${r.prato}`)
}

/** Tudo o que o app pode mostrar a alguém com estas restrições. */
export function conferirTudo(rs: Restricao[]) {
  // Antes da alergia, a pessoa favoritou tudo e pediu trocas para tudo: nada disso pode furar.
  const favoritas = TODOS_OS_PRATOS.map((p) => p.id)
  const trocasDeAlimento = Object.fromEntries(PRATOS.map((p) => [p.id, Object.fromEntries(p.itens.flatMap((i) => i.de.map((d) => [d, INGREDIENTE_IDS.find((o) => ingrediente(o).grupo === ingrediente(d).grupo && o !== d) ?? d])))]))
  const trocasDeRefeicao = Object.fromEntries(PRATOS.map((p, i) => [p.id, PRATOS.filter((q) => q.tipo === p.tipo)[(i + 3) % 5]!.id]))
  for (const p of [preferencias({ restricoes: rs, quantas: 6 }), preferencias({ restricoes: rs, quantas: 5, favoritas, trocasDeAlimento, trocasDeRefeicao, modo: 'variado' }),
    // A escolha das marmitas foi feita antes da alergia, com o que agora é proibido.
    preferencias({ restricoes: rs, quantas: 6, favoritas, trocasDeAlimento, trocasDeRefeicao, modo: 'marmita', marmita: { ...MARMITA_PADRAO, proteinas: rs.length % 2 ? ['ovo-cozido', 'sardinha'] : ['frango', 'panela'] } })]) {
    const marmita = p.modo === 'marmita'
    const dias = marmita ? gerarMarmitas('2026-01-08', p, MANTER) : gerarBloco('2026-01-05', p, MANTER)
    if (marmita) {
      const e = escolhaPossivel(p)
      if (e) conferirItens([e.carbo, ...e.proteinas, ...e.legumes].map((id) => ({ id })), rs, 'escolha da marmita')
      conferirItens(Object.values(opcoesDaEscolha(p)).flat().map((id) => ({ id })), rs, 'opções da marmita')
      for (const d of dias) {
        const x = preparoDoDia(dias, d.data)
        conferirItens(x?.total ?? [], rs, 'dia de cozinhar')
        for (const s of [...(x?.ordem ?? []), ...(x?.grupos.map((g) => g.nome) ?? [])]) for (const r of rs) if (proibidoPeloNome(s, r)) expect.fail(`${r}: "${s}" no dia de cozinhar`)
      }
    }
    for (const d of dias) {
      expect(d.refeicoes.length + d.semOpcao.length).toBe(p.quantas)
      for (const r of d.refeicoes) {
        conferirItens(r.itens, rs, `cardápio, ${r.prato}`)
        nomeLimpo(r, rs)
        expect(refeicaoPermitida(r, p)).toBe(true)
      }
    }
    for (const x of cozinhar(dias)) conferirItens([{ id: x.ingrediente }], rs, `o que cozinhar, ${x.nome}`)
    for (const d of dias.slice(0, 3)) {
      for (const r of (marmita ? reporcionarMarmitas([d], p, GANHAR)?.[0] : reporcionar(d, p, GANHAR))?.refeicoes ?? []) conferirItens(r.itens, rs, 'porções refeitas')
      for (const r of d.refeicoes) {
        for (const t of opcoesDeTroca(r, p)) {
          conferirItens(t.itens, rs, `troca de ${r.prato}`)
          nomeLimpo(t, rs)
        }
        for (const i of r.itens) for (const para of opcoesDeAlimento(r, i.id, p)) {
          const nova = trocarAlimento(r, i.id, para)
          conferirItens(nova.itens, rs, `troca de ${i.id}`)
          nomeLimpo(nova, rs)
        }
      }
    }
    for (const tipo of ['cafe', 'principal', 'lanche', 'ceia'] as const) for (const o of opcoes(tipo, p)) conferirItens(o.itens, rs, `opção ${o.prato.id}`)
    // Em casa: mesmo pedindo tudo, o proibido não entra, nem como complemento.
    conferirItens(daCasa(p).map((id) => ({ id })), rs, 'lista do que há em casa')
    const meta = dias[0]!.refeicoes[0] ? macrosDaRefeicao(dias[0]!.refeicoes[0]) : { kcal: 600, prot: 40, gord: 20, carbo: 60 }
    for (const ids of [INGREDIENTE_IDS.filter((_, n) => n % 7 === 0), ['arroz'], ['arroz', 'feijao'], ['alface'], ['moida', 'arroz']] as IngredienteId[][]) {
      const prato = montarPrato(ids, { ...meta, prot: 45 }, p)
      conferirItens(prato?.itens ?? [], rs, 'prato de casa')
      conferirItens(prato?.complemento?.itens ?? [], rs, 'complemento')
    }
  }
  // Na busca, todo alimento da tabela que aparece passa pelas duas conferências.
  for (const letra of ['a', 'e', 'o']) {
    for (const a of buscar(letra, rs, [{ id: 'meu:1', nome: 'Granola sem marcação', fonte: 'Rótulo', por100: { kcal: 1, prot: 1, gord: 1, carbo: 1 } }], Infinity)) {
      expect(a.marcas, a.nome).toBeDefined()
      for (const r of rs) if (proibidoPeloNome(a.nome, r)) expect.fail(`${r}: "${a.nome}" na busca`)
    }
  }
}

const pares = RESTRICAO_IDS.flatMap((a, i) => RESTRICAO_IDS.slice(i + 1).map((b): Restricao[] => [a, b]))
const ALERGIAS: Restricao[] = ['gluten', 'leite', 'ovo', 'peixe', 'crustaceo', 'amendoim', 'castanha', 'soja']
const GRUPOS: Restricao[][] = [
  ...RESTRICAO_IDS.map((r) => [r]),
  ...pares,
  ALERGIAS,
  ...ALERGIAS.map((a) => ALERGIAS.filter((b) => b !== a)),
  ['gluten', 'leite', 'ovo'],
  ['gluten', 'leite', 'soja', 'vegetariana'],
  ['vegana', 'gluten', 'soja'],
  ['vegana', ...ALERGIAS],
  RESTRICAO_IDS,
]

export function testarAlergias(qual: number, de: number) {
  test.each(parte(GRUPOS.map((g) => [g.join(' + '), g] as const), qual, de))('nada proibido aparece: %s', (_nome, rs) => conferirTudo([...rs]), 60_000)
}

