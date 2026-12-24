import type { EventoGps, PontoGps, TesteGps } from '../../db/tipos'

/** Aumente ao mudar qualquer regra daqui: os testes antigos são refeitos com os pontos brutos. */
export const REGRA = 1

// Limites escolhidos pelo app, com a simulação do desenho. Metros, segundos e m/s.
export const PRECISAO_MAXIMA = 30
const PRECISAO_MINIMA = 5
const VELOCIDADE_MAXIMA = 10
const SILENCIO = 10
/** Folga entre o relógio do GPS e o do aparelho. */
const ADIANTADO_MS = 60_000
const PARA_COMECAR = 3
/** Quantas vezes a precisão é preciso se afastar, em até JANELA segundos, para ser movimento. */
const AFASTAMENTO = 4
const JANELA = 120
const PAUSA_CURTA = 15
const TOLERANCIA = 2.8
/** Quantos segundos o ritmo de agora olha para trás. */
const AGORA = 30

export type Motivo = 'horario' | 'precisao' | 'salto' | 'isolado'
export type MotivoFalha = 'sem-ponto' | 'sinal-ruim' | 'salto' | 'fora' | 'fechado' | 'retomada'
export type Falha = { de: number; ate: number; motivo: MotivoFalha }
/** Um pedaço em velocidade constante. */
type Peca = { de: number; ate: number; metros: number }
export type Trecho = { pontos: PontoGps[]; distancia: number }
export type Percurso = {
  /** Metros medidos. Falhas não somam. */
  distancia: number
  trechos: Trecho[]
  falhas: Falha[]
  pecas: Peca[]
  recebidos: number
  usados: number
  descartados: Record<Motivo, number>
  /** Tudo em milissegundos. O total conta do primeiro ponto bom. */
  espera: number
  total: number
  comSinal: number
  semSinal: number
  /** Só com o app na frente: tela apagada ou app fechado não é defeito do GPS. */
  maiorIntervalo: number
  /** O maior tempo que o GPS levou para voltar depois de uma saída do app. */
  maiorRetomada: number
  saidas: { vezes: number; tempo: number }
  fechamentos: number
  precisaoMedia: number | null
  piorPrecisao: number | null
  /** Intervalo típico entre dois pontos bons, em ms. */
  cadencia: number | null
}

const RAIO_DA_TERRA = 6_371_008.8
const rad = (graus: number) => (graus * Math.PI) / 180

type Lugar = { s: number; x: number; y: number }
/** Metros a partir de um ponto. Num percurso a pé, a curvatura da Terra não aparece. */
export function emMetros(pontos: PontoGps[], origem: PontoGps = pontos[0]!): Lugar[] {
  const cos = Math.cos(rad(origem.lat))
  return pontos.map((p) => ({
    s: p.t / 1000,
    x: rad(p.lon - origem.lon) * RAIO_DA_TERRA * cos,
    y: rad(p.lat - origem.lat) * RAIO_DA_TERRA,
  }))
}
const entre = (a: Lugar, b: Lugar) => Math.hypot(a.x - b.x, a.y - b.y)

/** A pessoa conseguiria ir de um ao outro nesse tempo, dado o erro que o próprio GPS informa. */
function possivel(a: PontoGps, b: PontoGps): boolean {
  const [p, q] = emMetros([a, b]) as [Lugar, Lugar]
  return entre(p, q) - Math.max(a.precisao, b.precisao) <= VELOCIDADE_MAXIMA * (q.s - p.s)
}

type Ausencia = { de: number; ate: number; fechado: boolean }
/** Os períodos com o app fora da frente. Um fechamento passa antes por "saiu": é uma ausência só. */
function ausencias(eventos: EventoGps[], fim: number): Ausencia[] {
  const saida: Ausencia[] = []
  let aberta: Ausencia | null = null
  for (const { tipo, em } of eventos) {
    if (tipo === 'saiu' || tipo === 'fechado') {
      if (!aberta) saida.push((aberta = { de: em, ate: Math.max(em, fim), fechado: false }))
      if (tipo === 'fechado') aberta.fechado = true
    } else if (tipo === 'voltou' && aberta) {
      aberta.ate = em
      aberta = null
    }
  }
  return saida
}

function mediana(numeros: number[]): number {
  const n = numeros.toSorted((a, b) => a - b)
  return n[Math.floor(n.length / 2)]!
}

/** Média com os vizinhos de até 3 s, só para decidir se houve movimento. */
function suavizar(p: Lugar[]): Lugar[] {
  return p.map((c, i) => {
    let k = 0
    while (k < 3 && i - k > 0 && i + k + 1 < p.length && c.s - p[i - k - 1]!.s <= 3 && p[i + k + 1]!.s - c.s <= 3) k++
    let [x, y] = [0, 0]
    for (let j = i - k; j <= i + k; j++) {
      x += p[j]!.x
      y += p[j]!.y
    }
    return { s: c.s, x: x / (2 * k + 1), y: y / (2 * k + 1) }
  })
}

/** Os pedaços [de, até] em que a pessoa saiu do lugar. O tremor do GPS não chega a se afastar tanto. */
function movimentos(pontos: Lugar[], precisao: number): [number, number][] {
  const p = suavizar(pontos)
  const saida: [number, number][] = []
  let ultimo = -1
  for (let j = 1; j < p.length; j++) {
    for (let i = j - 1; i > ultimo && p[j]!.s - p[i]!.s <= JANELA; i--) {
      if (entre(p[i]!, p[j]!) <= AFASTAMENTO * precisao) continue
      const anterior = saida.at(-1)
      if (anterior && p[i]!.s - p[anterior[1]]!.s <= PAUSA_CURTA) anterior[1] = j
      else saida.push([i, j])
      ultimo = i
      break
    }
  }
  return saida
}

/**
 * Divide o movimento em pedaços de velocidade constante. A comparação é com o lugar em que a pessoa estaria
 * naquele instante, e não com a linha: assim uma ida e volta pelo mesmo caminho não some.
 */
function dividir(p: Lugar[], de: number, ate: number, tolerancia: number): number[] {
  const cortes = [de, ate]
  const fila: [number, number][] = [[de, ate]]
  for (let par = fila.pop(); par; par = fila.pop()) {
    const [a, b] = [p[par[0]]!, p[par[1]]!]
    let pior = tolerancia
    let onde = -1
    for (let i = par[0] + 1; i < par[1]; i++) {
      const f = (p[i]!.s - a.s) / (b.s - a.s)
      const erro = Math.hypot(p[i]!.x - a.x - f * (b.x - a.x), p[i]!.y - a.y - f * (b.y - a.y))
      if (erro > pior) [pior, onde] = [erro, i]
    }
    if (onde < 0) continue
    cortes.push(onde)
    fila.push([par[0], onde], [onde, par[1]])
  }
  return cortes.sort((a, b) => a - b)
}

/** Velocidade pela reta que melhor passa por todos os pontos do pedaço, e não só pelas pontas. */
function metrosDoPedaco(p: Lugar[], a: number, b: number): number {
  const n = b - a + 1
  if (n < 4) return entre(p[a]!, p[b]!)
  let [ms, mx, my] = [0, 0, 0]
  for (let i = a; i <= b; i++) {
    ms += p[i]!.s / n
    mx += p[i]!.x / n
    my += p[i]!.y / n
  }
  let [v, vx, vy] = [0, 0, 0]
  for (let i = a; i <= b; i++) {
    const s = p[i]!.s - ms
    v += s * s
    vx += s * (p[i]!.x - mx)
    vy += s * (p[i]!.y - my)
  }
  return (Math.hypot(vx, vy) / v) * (p[b]!.s - p[a]!.s)
}

function pecasDe(pontos: PontoGps[]): Peca[] {
  const lugares = emMetros(pontos)
  const precisao = Math.max(PRECISAO_MINIMA, mediana(pontos.map((p) => p.precisao)))
  return movimentos(lugares, precisao).flatMap(([de, ate]) => {
    const cortes = dividir(lugares, de, ate, TOLERANCIA * precisao)
    return cortes.slice(1).map((b, i) => {
      const a = cortes[i]!
      return { de: pontos[a]!.t, ate: pontos[b]!.t, metros: metrosDoPedaco(lugares, a, b) }
    })
  })
}

type Quebra = { salto: boolean; ruim: boolean }

/** Separa os pontos bons em trechos contínuos e conta por que os outros ficaram de fora. */
function separar(pontos: PontoGps[], inicio: number, foras: Ausencia[]) {
  const descartados: Record<Motivo, number> = { horario: 0, precisao: 0, salto: 0, isolado: 0 }
  const trechos: PontoGps[][] = []
  const quebras: Quebra[] = []
  let atual: PontoGps[] | null = null
  let candidatos: PontoGps[] = []
  let quebra: Quebra = { salto: false, ruim: false }
  let relogio = -Infinity
  const separados = (a: PontoGps, b: PontoGps) =>
    b.t - a.t > SILENCIO * 1000 || foras.some((f) => f.de < b.t && f.ate > a.t)

  for (const p of pontos) {
    if (p.t < inicio || p.t <= relogio || p.t > p.em + ADIANTADO_MS) {
      descartados.horario++
      continue
    }
    relogio = p.t
    if (p.precisao > PRECISAO_MAXIMA) {
      descartados.precisao++
      quebra.ruim = true
      continue
    }
    const ultimo: PontoGps | undefined = atual?.at(-1)
    if (atual && ultimo && !separados(ultimo, p)) {
      if (possivel(ultimo, p)) {
        atual.push(p)
        quebra = { salto: false, ruim: false }
        continue
      }
      quebra.salto = true
    }
    atual = null
    const anterior = candidatos.at(-1)
    if (anterior && separados(anterior, p)) {
      descartados.isolado += candidatos.length
      candidatos = []
    } else if (anterior && !possivel(anterior, p)) {
      descartados.salto += candidatos.length
      candidatos = []
    }
    candidatos.push(p)
    if (candidatos.length < PARA_COMECAR) continue
    trechos.push((atual = candidatos))
    quebras.push(quebra)
    candidatos = []
    quebra = { salto: false, ruim: false }
  }
  descartados.isolado += candidatos.length
  return { trechos, quebras, descartados, resto: quebra }
}

/**
 * O que houve entre dois pontos bons. O sinal perdido antes de o app sair da frente é uma falha à parte, e o GPS que
 * demora a voltar depois também: nenhum dos dois se esconde atrás de uma tela apagada de propósito.
 */
function falhasEntre(de: number, ate: number, { salto, ruim }: Quebra, foras: Ausencia[]): Falha[] {
  const falhas: Falha[] = []
  const longo = (a: number, b: number) => b - a > SILENCIO * 1000
  let onde = de
  let motivo: MotivoFalha = salto ? 'salto' : ruim ? 'sinal-ruim' : 'sem-ponto'
  for (const f of foras) {
    if (f.de >= ate || f.ate <= de) continue
    const saida = Math.max(onde, f.de)
    if (longo(onde, saida)) {
      falhas.push({ de: onde, ate: saida, motivo })
      onde = saida
    }
    const volta = Math.min(ate, f.ate)
    falhas.push({ de: onde, ate: volta, motivo: f.fechado ? 'fechado' : 'fora' })
    onde = volta
    motivo = 'retomada'
  }
  const ultima = falhas.at(-1)
  // Poucos segundos até o primeiro ponto fazem parte da própria saída.
  if (ultima && !longo(onde, ate)) ultima.ate = ate
  else falhas.push({ de: onde, ate, motivo })
  return falhas
}

const soma = (numeros: number[]) => numeros.reduce((a, b) => a + b, 0)

/** Pontos brutos e eventos entram; distância e falhas saem. `pontos` na ordem em que chegaram. */
export function calcular(pontos: PontoGps[], { inicio, fim, eventos }: Pick<TesteGps, 'inicio' | 'fim' | 'eventos'>, agora = Date.now()): Percurso {
  const final = fim ?? agora
  const foras = ausencias(eventos, final)
  const { trechos, quebras, descartados, resto } = separar(pontos, inicio, foras)
  const primeiro = trechos[0]?.[0]
  const ultimo = trechos.at(-1)?.at(-1)
  const falhas = trechos.slice(1).flatMap((t, i) => falhasEntre(trechos[i]!.at(-1)!.t, t[0]!.t, quebras[i + 1]!, foras))
  if (ultimo && final - ultimo.t > SILENCIO * 1000) falhas.push(...falhasEntre(ultimo.t, final, resto, foras))
  const porTrecho = trechos.map(pecasDe)
  const precisoes = pontos.filter((p) => p.t >= inicio).map((p) => p.precisao)
  const saidas = foras.filter((f) => !f.fechado)
  const maior = (motivos: MotivoFalha[]) => falhas.reduce((n, f) => (motivos.includes(f.motivo) ? Math.max(n, f.ate - f.de) : n), 0)
  const passos = trechos.flatMap((t) => t.slice(1).map((p, i) => p.t - t[i]!.t))
  const comSinal = soma(trechos.map((t) => t.at(-1)!.t - t[0]!.t))
  return {
    distancia: soma(porTrecho.flat().map((p) => p.metros)),
    trechos: trechos.map((t, i) => ({ pontos: t, distancia: soma(porTrecho[i]!.map((p) => p.metros)) })),
    falhas,
    pecas: porTrecho.flat(),
    recebidos: pontos.length,
    usados: soma(trechos.map((t) => t.length)),
    descartados,
    espera: Math.max(0, (primeiro?.t ?? final) - inicio),
    total: primeiro ? Math.max(0, final - primeiro.t) : 0,
    comSinal,
    semSinal: soma(falhas.map((f) => f.ate - f.de)),
    maiorIntervalo: maior(['sem-ponto', 'sinal-ruim', 'salto']),
    maiorRetomada: maior(['retomada']),
    saidas: { vezes: saidas.length, tempo: soma(saidas.map((f) => f.ate - f.de)) },
    fechamentos: eventos.filter((e) => e.tipo === 'fechado').length,
    precisaoMedia: precisoes.length ? soma(precisoes) / precisoes.length : null,
    piorPrecisao: precisoes.length ? precisoes.reduce((a, b) => Math.max(a, b)) : null,
    cadencia: passos.length ? mediana(passos) : null,
  }
}

/** Segundos por km. null quando ainda não dá para dizer. */
export const ritmoMedio = (p: Percurso): number | null => (p.distancia >= 50 ? p.comSinal / p.distancia : null)

export function ritmoAgora(p: Percurso, agora: number): number | null {
  const ultima = p.pecas.at(-1)
  if (!ultima || agora - ultima.ate > SILENCIO * 1000) return null
  let [tempo, metros] = [0, 0]
  for (const { de, ate, metros: m } of p.pecas) {
    const dentro = ate - Math.max(de, agora - AGORA * 1000)
    if (dentro <= 0) continue
    tempo += dentro
    metros += (m * dentro) / (ate - de)
  }
  return tempo >= 10_000 && metros >= 5 ? tempo / metros : null
}
