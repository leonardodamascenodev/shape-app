import { expect, test } from 'vitest'
import { gerarPlano } from './plano'
import type { ItemSessao } from './series'
import * as S from './sessao'
import { revalidar } from './teste'

const upper = gerarPlano({ experiencia: 'intermediario', minutos: 60, limitacoes: [] })[0]!
/** Duas séries de supino, duas de remada. */
const ficha = { ...upper, itens: upper.itens.slice(0, 2).map((i) => ({ ...i, series: 2 })) }
const t0 = new Date(2026, 0, 8, 18, 0).getTime()
const aos = (seg: number) => new Date(t0 + seg * 1000)
const nova = () => S.criar(ficha, aos(0))
/** Arrasta aos `seg` e confirma 10 s depois. */
const fazer = (s: S.Sessao, seg: number, kg = 60, n = 8) => S.registrar(S.concluir(s, aos(seg)), { kg, n })
const completa = () => [60, 300, 600, 900].reduce((s, seg) => fazer(s, seg), nova())

test('começa no primeiro exercício, no dia de hoje', () => {
  expect(nova()).toMatchObject({ data: '2026-01-08', atual: 0, descanso: null, treinoId: 'upper' })
  expect(S.posicao(nova())).toMatchObject({ numero: 1, total: 2, item: { exercicio: 'supino-reto' } })
})

test('o descanso conta desde o arraste, com o tempo do exercício', () => {
  const s = fazer(nova(), 60)
  expect(s.descanso).toEqual({ inicio: aos(60).toISOString(), fim: aos(60 + 150).toISOString() })
  expect(s.concluindo).toBeNull()
  expect(S.posicao(s)).toMatchObject({ numero: 2 })
})

test('arrastar de novo antes de confirmar mantém a hora do primeiro', () => {
  expect(S.concluir(S.concluir(nova(), aos(60)), aos(90)).concluindo).toBe(aos(60).toISOString())
  expect(S.cancelarConclusao(S.concluir(nova(), aos(60))).concluindo).toBeNull()
})

test('confirmar duas vezes registra uma série só', () => {
  const uma = fazer(nova(), 60)
  expect(S.registrar(uma, { kg: 60, n: 8 })).toEqual(uma)
})

test('terminado o exercício, passa ao próximo; terminado o último, vai ao resumo sem descanso', () => {
  const s = fazer(fazer(nova(), 60), 300)
  expect(S.posicao(s)).toMatchObject({ numero: 1, item: { exercicio: 'remada-curvada' } })
  expect(s.descanso).not.toBeNull()
  expect(completa()).toMatchObject({ atual: null, descanso: null })
})

test('desfazer tira a última série e volta ao exercício dela, mesmo do resumo', () => {
  const s = S.desfazer(completa())
  expect(S.posicao(s)).toMatchObject({ numero: 2, item: { exercicio: 'remada-curvada' } })
  const naTroca = S.desfazer(fazer(fazer(nova(), 60), 300))
  expect(S.posicao(naTroca)).toMatchObject({ numero: 2, item: { exercicio: 'supino-reto' } })
  expect(naTroca.descanso).toBeNull()
  expect(S.desfazer(nova())).toEqual(nova())
})

test('aquecimento não conta como série e descansa 60 s', () => {
  const s = S.registrar(S.concluir(S.aquecer(nova()), aos(60)), { kg: 30, n: 8 })
  expect(s.itens[0]!.feitas[0]).toMatchObject({ kg: 30, aquecimento: true })
  expect(S.posicao(s)).toMatchObject({ numero: 1 })
  expect(s.descanso!.fim).toBe(aos(120).toISOString())
  expect(s.aquecendo).toBeUndefined()
})

test('ajustar o descanso não passa de agora, e pular encerra', () => {
  const s = fazer(nova(), 60) // termina aos 210
  expect(S.ajustarDescanso(s, 15, aos(100)).descanso!.fim).toBe(aos(225).toISOString())
  expect(S.ajustarDescanso(s, -15, aos(200)).descanso!.fim).toBe(aos(200).toISOString())
  expect(S.pularDescanso(s).descanso).toBeNull()
})

test('pular exercício passa adiante; dá para voltar a ele', () => {
  const s = S.pularExercicio(fazer(nova(), 60))
  expect(S.posicao(s)!.item.exercicio).toBe('remada-curvada')
  expect(S.posicao(S.fazerAgora(s, 0))).toMatchObject({ numero: 2, item: { exercicio: 'supino-reto' } })
  expect(S.pularExercicio(s)).toMatchObject({ atual: null, descanso: null })
})

test('fazer outro agora deixa o atual para depois', () => {
  const s = S.fazerAgora(nova(), 1)
  expect(S.posicao(s)!.item.exercicio).toBe('remada-curvada')
  expect(S.posicao(fazer(fazer(s, 60), 300))!.item.exercicio).toBe('supino-reto')
})

test('trocar antes de começar substitui; no meio, divide as séries', () => {
  const limpa = S.trocar(nova(), 'supino-maquina')
  expect(limpa.itens.map((i) => i.exercicio)).toEqual(['supino-maquina', 'remada-curvada'])
  expect(limpa.itens[0]).toMatchObject({ nome: 'Supino máquina', series: 2, reps: '6–8', descanso: 150 })
  const meio = S.trocar(fazer(nova(), 60), 'supino-maquina')
  expect(meio.itens.map((i) => [i.exercicio, i.feitas.length, i.series])).toEqual([
    ['supino-reto', 1, 2],
    ['supino-maquina', 0, 1],
    ['remada-curvada', 0, 2],
  ])
  expect(S.posicao(meio)).toMatchObject({ numero: 1, total: 1, item: { exercicio: 'supino-maquina' } })
  // O antigo não volta sozinho à fila.
  expect(S.posicao(fazer(meio, 300))!.item.exercicio).toBe('remada-curvada')
})

test('a troca ajusta repetições quando muda o tipo de exercício', () => {
  expect(S.trocar(nova(), 'crucifixo-maquina').itens[0]).toMatchObject({ reps: '12–15', descanso: 60 })
  expect(S.trocar(nova(), 'prancha').itens[0]).toMatchObject({ reps: '40–60 s', descanso: 45 })
  expect(S.trocar(S.trocar(nova(), 'prancha'), 'abdominal-polia').itens[0]).toMatchObject({ reps: '10–15', descanso: 60 })
  expect(S.trocar(nova(), 'agachamento-bulgaro').itens[0]!.porLado).toBe(true)
  expect(S.trocar(S.trocar(nova(), 'agachamento-bulgaro'), 'leg-press').itens[0]).not.toHaveProperty('porLado')
})

test('mais uma série reabre o exercício, sem mexer nas previstas', () => {
  const s = S.maisUmaSerie(completa(), 1)
  expect(S.posicao(s)).toMatchObject({ numero: 3, total: 3, item: { series: 2, extras: 1 } })
})

test('corrigir muda ou apaga uma série; apagar no resumo reabre o exercício', () => {
  const s = completa()
  const alvo = s.itens[0]!.feitas[1]!.em
  expect(S.corrigir(s, alvo, { kg: 62.5, n: 7 }).itens[0]!.feitas[1]).toEqual({ kg: 62.5, n: 7, em: alvo })
  const sem = S.corrigir(s, alvo, null)
  expect(sem.itens[0]!.feitas).toHaveLength(1)
  expect(S.posicao(sem)!.item.exercicio).toBe('supino-reto')
})

test('encerrar vai ao resumo com o que foi feito', () => {
  const s = S.encerrar(fazer(nova(), 60))
  expect(s).toMatchObject({ atual: null, descanso: null, concluindo: null })
  expect(s.itens[0]!.feitas).toHaveLength(1)
})

test('fica parada depois de 3 horas sem registro; continuar renova', () => {
  const s = fazer(nova(), 600)
  const limite = 600 + 3 * 3600
  expect(S.parada(s, aos(limite - 1).getTime())).toBe(false)
  expect(S.parada(s, aos(limite).getTime())).toBe(true)
  expect(S.parada(S.retomar(s, aos(limite)), aos(limite + 60).getTime())).toBe(false)
})

test('nenhuma transição altera o objeto recebido', () => {
  const s = fazer(nova(), 60)
  const copia = structuredClone(s)
  for (const f of [S.desfazer, S.pularExercicio, S.encerrar, S.aquecer, (x: S.Sessao) => S.trocar(x, 'prancha'), (x: S.Sessao) => fazer(x, 90)]) f(s)
  expect(s).toEqual(copia)
})

// ---- Achados da revisão independente ----

test('apagar a série que abriu o descanso encerra o descanso; apagar outra, não', () => {
  const s = fazer(fazer(nova(), 60), 300)
  const [primeira, segunda] = s.itens[0]!.feitas
  expect(S.corrigir(s, segunda!.em, null).descanso).toBeNull()
  expect(S.corrigir(s, primeira!.em, null).descanso).toEqual(s.descanso)
  expect(S.corrigir(s, segunda!.em, { kg: 50, n: 5 }).descanso).toEqual(s.descanso)
})

test('pedir aquecimento não encerra o descanso', () => {
  const s = fazer(nova(), 60)
  expect(S.aquecer(s)).toMatchObject({ aquecendo: true, descanso: s.descanso })
})

test('depois de uma troca, desfazer e "mais uma série" mantêm o total de séries', () => {
  const faltam = (s: S.Sessao) => s.itens.slice(0, 2).reduce((n, i) => n + (i.series + (i.extras ?? 0)), 0)
  const quatro = { ...ficha, itens: ficha.itens.map((i) => ({ ...i, series: 4 })) }
  const s = S.trocar(fazer(fazer(S.criar(quatro, aos(0)), 60), 300), 'supino-maquina')
  expect(faltam(s)).toBe(4)
  expect(S.posicao(S.desfazer(s))).toMatchObject({ numero: 2, total: 2, item: { exercicio: 'supino-reto' } })
  expect(faltam(S.maisUmaSerie(s, 0))).toBe(5)
  expect(S.pendente(s.itens[0]!)).toBe(false)
})

// ---- Meta exata e teste de carga ----

const meta = { kg: 60, n: 7 }
const supino = (vistas: number, teste?: boolean) => ({ vistas, exercicio: 'supino-reto', teste })

test('arrastar grava a meta e inicia o descanso; o segundo arraste não grava de novo', () => {
  const s = S.fazer(nova(), meta, aos(60), supino(0))
  expect(s.itens[0]!.feitas).toEqual([{ ...meta, em: aos(60).toISOString() }])
  expect(s.descanso).toEqual({ inicio: aos(60).toISOString(), fim: aos(210).toISOString() })
  expect(S.fazer(s, meta, aos(61), supino(0))).toBe(s)
  expect(S.fazer(nova(), meta, aos(60), { vistas: 0, exercicio: 'remada-curvada' })).toEqual(nova())
  const quente = S.fazer(S.aquecer(nova()), meta, aos(60), supino(0, true))
  expect(quente.itens[0]!.feitas[0]).toStrictEqual({ ...meta, em: aos(60).toISOString(), aquecimento: true })
})

const regras = { rir: '1–2', inicial: 60 }
const conferir = (i: ItemSessao) => revalidar(i, [], regras)

test('teste: espera a resposta, descansa 60 s depois de "6 ou mais" e conta quando acerta', () => {
  const testado = S.fazer(nova(), meta, aos(60), supino(0, true))
  const em = aos(60).toISOString()
  expect(testado.itens[0]!.feitas[0]).toMatchObject({ aquecimento: true, teste: 'esperando' })
  expect(testado.descanso!.fim).toBe(aos(210).toISOString())
  expect(S.posicao(testado)).toMatchObject({ numero: 1 })

  const leve = S.responderTeste(testado, em, '6+', conferir)
  expect(leve.descanso!.fim).toBe(aos(120).toISOString())
  expect(S.posicao(leve)).toMatchObject({ numero: 1 })

  const certa = S.responderTeste(testado, em, '2-3', conferir)
  expect(S.posicao(certa)).toMatchObject({ numero: 2 })
  expect(certa.descanso).toEqual(testado.descanso)
  // Mudou de ideia: volta a perguntar, e a série deixa de contar.
  expect(S.posicao(S.responderTeste(certa, em, 'esperando', conferir))).toMatchObject({ numero: 1 })
  expect(S.desfazer(testado)).not.toHaveProperty('aquecendo')
})

test('acertar o teste numa ficha de uma série passa ao próximo, e mudar a resposta volta', () => {
  const uma = { ...ficha, itens: ficha.itens.map((i) => ({ ...i, series: 1 })) }
  const testado = S.fazer(S.criar(uma, aos(0)), meta, aos(60), supino(0, true))
  const em = aos(60).toISOString()
  const certa = S.responderTeste(testado, em, '2-3', conferir)
  expect(S.posicao(certa)!.item.exercicio).toBe('remada-curvada')
  expect(S.posicao(S.responderTeste(certa, em, 'esperando', conferir))!.item.exercicio).toBe('supino-reto')
  // Corrigir para menos que o mínimo diz que a carga pesou: o exercício reabre.
  const pesou = S.corrigir(certa, em, { kg: 60, n: 4 }, conferir)
  expect(S.posicao(pesou)).toMatchObject({ numero: 1, item: { exercicio: 'supino-reto' } })
  expect(pesou.descanso).toEqual(certa.descanso)
})

test('responder da técnica não mexe em mais nada', () => {
  const s = S.fazer(nova(), meta, aos(60), supino(0))
  const em = aos(60).toISOString()
  const nao = S.responderTecnica(s, em, { tecnica: 'nao', faltou: 1 })
  expect(nao.itens[0]!.feitas[0]).toEqual({ ...meta, em, tecnica: 'nao', faltou: 1 })
  expect(S.responderTecnica(nao, em, {})).toEqual(s)
})

test('mudar a resposta "6 ou mais" devolve o descanso do exercício', () => {
  const em = aos(60).toISOString()
  const leve = S.responderTeste(S.fazer(nova(), meta, aos(60), supino(0, true)), em, '6+', conferir)
  expect(S.responderTeste(leve, em, 'esperando', conferir).descanso!.fim).toBe(aos(210).toISOString())
})

test('trocar depois de um teste e desfazer devolve as séries ao exercício', () => {
  const testado = S.responderTeste(S.fazer(nova(), meta, aos(60), supino(0, true)), aos(60).toISOString(), '6+', conferir)
  const s = S.desfazer(S.trocar(testado, 'supino-maquina'))
  expect(s.itens.map((i) => i.exercicio)).toEqual(['supino-reto', 'remada-curvada'])
  expect(S.posicao(s)).toMatchObject({ numero: 1, total: 2, item: { exercicio: 'supino-reto' } })
})

const h = (hora: string) => `2026-01-08T${hora}:00.000Z`

test('a duração vai do início até o fim, em qualquer ordem', () => {
  expect(S.tempoAtivo([h('18:00'), h('18:20'), h('19:05')])).toBe(65 * 60_000)
  expect(S.tempoAtivo([h('19:05'), h('18:00'), h('18:20')])).toBe(65 * 60_000)
})

test('três horas ou mais sem registro não entram na duração: a pessoa foi embora', () => {
  expect(S.tempoAtivo([h('08:00'), h('08:30'), h('19:00'), h('19:10')])).toBe(40 * 60_000)
})
