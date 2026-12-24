import { readFileSync } from 'node:fs'
import { EXERCICIOS } from '../../src/features/treino/exercicios'
import type { Serie } from '../../src/features/treino/series'
import { expect, type Aparelho, type Dados } from './aparelho'
import { limite, sorteio } from './forca'
import type { Tela } from './tela'
import { VERSOES } from './versoes'

export type Perfil = {
  nome: string
  sexo: 'feminino' | 'masculino'
  altura: string
  pesoKg: number
  minutos: '45 minutos' | '60 minutos' | '75 minutos ou mais'
  experiencia: 'Iniciante' | 'Já treino'
  equipamento: 'Prefiro máquinas' | 'Misto'
  limitacoes: string[]
}

/** Uma série como a pessoa a fez, anotada fora do app. */
export type Anotada = { exercicio: string; kg: number | null; n: number; teste?: string }
/** O que o app pediu em cada série, e o que a pessoa conseguiria. */
export type Pedido = { data: string; exercicio: string; kg: number | null; n: number; limite: number; motivo?: string }

const ID = Object.fromEntries(Object.entries(EXERCICIOS).map(([id, e]) => [e.nome, id]))
export const idDe = (nome: string): string => {
  const id = ID[nome]
  if (!id) throw new Error(`exercício desconhecido na tela: "${nome}"`)
  return id
}

/** Lê "40 kg × 12", "+5 kg × 6", "Peso do corpo × 6", "Só a barra × 10", "45 s" ou "12 reps". */
export function lerSerie(texto: string): { kg: number | null; n: number } {
  const sem = /^(\d+) (s|reps)$/.exec(texto)
  if (sem) return { kg: null, n: Number(sem[1]) }
  const com = /^(?:\+?([\d.]+(?:,\d+)?) kg|Peso do corpo|Só a barra)(?: × (\d+)|, não chegou a (\d+))$/.exec(texto)
  if (!com) throw new Error(`série ilegível: "${texto}"`)
  return { kg: com[1] ? Number(com[1].replaceAll('.', '').replace(',', '.')) : 0, n: Number(com[2] ?? com[3]) }
}

const naTela = (n: number) => String(n).replace('.', ',')

/** O que pode dar errado no meio do treino, e em que tela. */
export type Imprevisto =
  | 'reabrir-serie' | 'reabrir-descanso' | 'reabrir-teste' | 'reabrir-pergunta' | 'reabrir-resumo'
  | 'arraste-incompleto' | 'arraste-duplo' | 'sem-internet' | 'atualizar' | 'backup' | 'aquecimento' | 'desfazer' | 'mexer-descanso' | 'outra-aba'

const QUANDO: Record<Imprevisto, Tela['tipo'][]> = {
  'reabrir-serie': ['serie'],
  'reabrir-descanso': ['descanso'],
  'reabrir-teste': ['teste'],
  'reabrir-pergunta': ['pergunta'],
  'reabrir-resumo': ['resumo'],
  'arraste-incompleto': ['serie', 'teste'],
  'arraste-duplo': ['serie'],
  'sem-internet': ['serie', 'teste'],
  atualizar: ['serie', 'descanso'],
  backup: ['serie', 'descanso'],
  aquecimento: ['serie'],
  desfazer: ['descanso'],
  'mexer-descanso': ['descanso'],
  'outra-aba': ['serie', 'descanso'],
}

export type Jeito = {
  /** Chance de errar a meta de propósito, e quanto. */
  erra: number
  /** Chance de responder "Não sei" ou uma faixa ao lado. */
  confunde: number
  /** Os aparelhos da academia dela têm peso no meio: de quanto em quanto sobem. */
  meio?: string
}

export class Pessoa {
  readonly pedidos: Pedido[] = []
  readonly imprevistos: Record<string, number> = {}
  /** O que o app sugeriu e o que ela respondeu. */
  readonly sugestoes: { data: string; exercicio: string; texto: string; resposta: string }[] = []
  readonly treinos: { data: string; series: Anotada[] }[] = []
  feitas: Anotada[] = []
  forma = 1
  sorte: () => number
  #vistos = new Set<string>()
  #versao: 'a' | 'b' = 'a'

  constructor(
    readonly a: Aparelho,
    readonly perfil: Perfil,
    readonly jeito: Jeito,
    semente: number,
  ) {
    this.sorte = sorteio(semente)
  }

  // ---- Começo ----

  async responderPerguntas(): Promise<void> {
    const { a, perfil: p } = this
    const { page } = a
    const seguir = async () => {
      await a.conferir('onboarding')
      const antes = await page.locator('h1').innerText()
      await page.locator('button[type=submit]').click()
      await expect(page.locator('h1')).not.toHaveText(antes)
    }
    const escolher = (nome: string) => page.getByRole('button', { name: new RegExp(`^${nome}`) }).click()
    await a.conferir('abertura')
    await a.tocar('Começar')
    await page.getByLabel('Nome').fill(p.nome)
    await seguir()
    await page.getByLabel('Data de nascimento').fill('1996-04-10')
    await seguir()
    await escolher(p.sexo === 'feminino' ? 'Feminino' : 'Masculino')
    await seguir()
    await page.getByLabel('Altura em centímetros').fill(p.altura)
    await seguir()
    await page.getByLabel('Peso em quilos').fill(naTela(p.pesoKg))
    await seguir()
    await seguir()
    await escolher('Ganhar massa')
    await seguir()
    for (const dia of ['segunda', 'terça', 'quarta', 'quinta', 'sexta']) await escolher(dia)
    await seguir()
    await escolher(p.minutos)
    await seguir()
    await escolher(p.experiencia)
    await seguir()
    await escolher(p.equipamento)
    await seguir()
    await seguir()
    for (const l of p.limitacoes) await escolher(l)
    await seguir()
    await seguir()
    for (let n = 1; n <= 6; n++) {
      await page.getByRole('img', { name: `Card ${n} de 6` }).waitFor()
      await a.conferir(`guia do iniciante, card ${n}`)
      await a.tocar(n < 6 ? 'Próximo' : 'Pronto')
    }
    await page.getByRole('button', { name: 'Iniciar treino' }).waitFor()
    await a.conferir('Hoje, primeiro dia')
  }

  // ---- Uma série ----

  /** Espera a tela mudar depois de um gesto. */
  async mudar(antes: string): Promise<Tela> {
    let t!: Tela
    await expect.poll(async () => (t = await this.a.ler()).marca !== antes && !t.ocupado, { intervals: [15, 30, 60, 120], timeout: 6000 }).toBe(true)
    return t
  }

  numeroDaSerie = (id: string): number => this.feitas.filter((f) => f.exercicio === id).length
  limite = (id: string, kg: number | null): number => limite(id, kg, this.perfil, this.forma, this.numeroDaSerie(id))

  async comoFazer(id: string): Promise<void> {
    this.#vistos.add(id)
    const painel = this.a.page.getByRole('dialog')
    if (!(await painel.waitFor({ timeout: 1500 }).then(() => true, () => false))) return
    for (let i = 0; i < 8; i++) {
      await this.a.conferir(`Como fazer: ${id}, tela ${i + 1}`)
      const proximo = painel.getByRole('button', { name: 'Próximo' })
      if (!(await proximo.count())) break
      await proximo.click()
    }
    await painel.getByRole('button', { name: 'Entendi' }).click()
    await expect(painel).toHaveCount(0)
  }

  /** "Fiz diferente": abre, corrige e confirma. */
  async corrigir(nova: { kg: number | null; n: number }): Promise<void> {
    const { page } = this.a
    await this.a.tocar('Fiz diferente')
    const painel = page.getByRole('dialog', { name: 'Fiz diferente' })
    const campos = painel.locator('input')
    if (nova.kg !== null) await campos.first().fill(naTela(nova.kg))
    await campos.last().fill(String(nova.n))
    await this.a.conferir('Fiz diferente')
    await painel.getByRole('button', { name: 'Confirmar' }).click()
    await expect(painel).toHaveCount(0)
    Object.assign(this.feitas.at(-1)!, nova)
  }

  /** Responde à sugestão do app, se houver. Devolve true quando a tela mudou. */
  async decidir(t: Tela): Promise<boolean> {
    const { page } = this.a
    const cartao = page.getByRole('region', { name: 'Sugestão' })
    if (t.tipo !== 'serie' || !(await cartao.count())) return false
    const texto = await cartao.locator('p').innerText()
    const id = idDe(t.exercicio)
    const anotar = async (resposta: string) => void this.sugestoes.push({ data: await this.hoje(), exercicio: id, texto, resposta })
    const voltar = cartao.getByRole('button', { name: /^Voltar a/ })
    if (await voltar.count()) {
      await anotar(await voltar.innerText())
      await voltar.click()
    } else if (await cartao.getByRole('button', { name: 'Não tem' }).count()) {
      await anotar(this.jeito.meio ? `Tem, de ${this.jeito.meio} em ${this.jeito.meio}` : 'Não tem')
      await cartao.getByRole('button', { name: this.jeito.meio ? 'Tem' : 'Não tem', exact: true }).click()
      if (this.jeito.meio) {
        await page.getByLabel(/De quanto em quanto a carga sobe/).fill(this.jeito.meio)
        await this.a.conferir('degrau da carga')
        await page.getByRole('dialog').getByRole('button', { name: /^Salvar/ }).click()
      }
    } else {
      // A volta mais leve e o limite de repetições: segue o que o app sugeriu.
      if (this.sugestoes.at(-1)?.exercicio !== id) await anotar('Segue a sugestão')
      return false
    }
    await expect(cartao).toHaveCount(0)
    return true
  }

  async fazerSerie(t: Tela): Promise<void> {
    const { a } = this
    const id = idDe(t.exercicio)
    const alvo = lerSerie(t.meta)
    const pode = this.limite(id, alvo.kg)
    const pedido: Pedido = { data: await this.hoje(), exercicio: id, ...alvo, limite: pode }
    // Com o aviso de limitação ou uma sugestão, o motivo da carga sai para a barra caber.
    const limitado = await a.page.getByRole('region', { name: /^(Limitação|Sugestão)$/ }).count()
    if (t.tipo === 'serie' && !limitado && !this.numeroDaSerie(id)) {
      const porque = a.page.getByRole('button', { name: /^Por que essa/ })
      await porque.click()
      pedido.motivo = await a.page.locator('button[aria-expanded=true] + p').innerText()
      await a.conferir(`motivo aberto: ${t.exercicio}`)
      await porque.click()
    }
    if (t.tipo !== 'aquecimento') this.pedidos.push(pedido)
    await a.passar(40)
    await a.arrastar('Concluí a série')
    if (t.tipo === 'aquecimento') {
      await this.mudar(t.marca)
      return
    }
    this.feitas.push({ exercicio: id, ...alvo, ...(t.tipo === 'teste' && { teste: 'esperando' }) })
    const depois = await this.mudar(t.marca)
    if (depois.tipo !== 'resumo') expect(depois.feita, 'a série gravada é a que estava na tela').toBe(t.meta)
    if (t.tipo === 'teste') return

    let n = Math.min(alvo.n, Math.max(1, pode))
    let kg = alvo.kg
    if (this.sorte() < this.jeito.erra) {
      const erro = this.sorte()
      if (erro < 0.6) n = Math.max(1, n - 1 - Math.floor(this.sorte() * 3))
      else if (erro < 0.8) n = Math.min(Math.max(n, pode), n + 2)
      else if (kg) {
        // Pegou o peso errado: um degrau a menos, e saíram mais repetições.
        kg = Math.max(1, kg - (kg > 10 ? 5 : 1))
        n = Math.min(this.limite(id, kg), n + 2) || 1
      }
    }
    if (n === alvo.n && kg === alvo.kg) return
    // Metade das vezes corrige só na série seguinte, se ainda for do mesmo exercício.
    if (this.sorte() < 0.5 && depois.tipo === 'descanso' && !depois.perguntaTecnica) await a.passar(400)
    if (this.#vistos.size && (await a.ler()).tipo === 'painel') await this.comoFazer('')
    await this.corrigir({ kg, n })
  }

  async responderTeste(t: Tela): Promise<void> {
    const ultima = this.feitas.at(-1)!
    // A série já foi anotada: o limite é o de antes dela.
    const sobram = limite(ultima.exercicio, ultima.kg, this.perfil, this.forma, this.numeroDaSerie(ultima.exercicio) - 1) - ultima.n
    let resposta = sobram < 0 ? 'Não cheguei' : sobram < 2 ? '0–1' : sobram < 4 ? '2–3' : sobram < 6 ? '4–5' : '6 ou mais'
    if (this.sorte() < this.jeito.confunde) resposta = this.sorte() < 0.5 ? 'Não sei' : resposta === '2–3' ? '4–5' : resposta === '4–5' ? '6 ou mais' : resposta
    ultima.teste = resposta
    await this.a.passar(4)
    await this.a.tocar(new RegExp(`^${resposta}`), false)
    await this.mudar(t.marca)
  }

  async descansar(t: Tela): Promise<void> {
    const { a } = this
    if (t.perguntaTecnica && this.sorte() < 0.4) {
      const deu = this.sorte() < 0.85
      await a.tocar(deu ? 'Deu' : 'Não deu')
      await a.page.getByRole('button', { name: deu ? 'Deu' : 'Não deu', exact: true, pressed: true }).waitFor()
      await a.conferir(`descanso, técnica "${deu ? 'deu' : 'não deu'}"`)
    }
    const [min = 0, s = 0] = (await a.page.getByRole('timer').innerText()).split(':').map(Number)
    // Às vezes está olhando a tela quando o descanso acaba; às vezes demora mais.
    if (this.sorte() < 0.1) {
      await a.passar(min * 60 + s - 1)
      await a.page.getByRole('alert').filter({ hasText: 'Bora!' }).waitFor()
      await a.conferir('Bora!')
      await a.passar(7)
    } else await a.passar(min * 60 + s + 7 + this.sorte() * 40)
    await this.mudar(t.marca)
  }

  // ---- Imprevistos ----

  async sessao(): Promise<unknown> {
    return (await this.a.dados()).emAndamento[0]
  }

  /** O app volta igual: mesma tela, mesmos dados. No descanso, o relógio andou. */
  async #volta(t: Tela, antes: unknown): Promise<void> {
    const depois = await expect
      .poll(async () => (await this.a.ler()).tipo, { timeout: 6000, message: `voltar para ${t.tipo}` })
      .toBe(t.tipo)
      .then(() => this.a.ler())
    expect({ ...depois, marca: '' }).toEqual({ ...t, marca: '' })
    expect(await this.sessao()).toEqual(antes)
  }

  async imprevisto(qual: Imprevisto, t: Tela): Promise<void> {
    const { a } = this
    this.imprevistos[qual] = (this.imprevistos[qual] ?? 0) + 1
    const antes = await this.sessao()
    switch (qual) {
      case 'reabrir-serie':
      case 'reabrir-descanso':
      case 'reabrir-teste':
      case 'reabrir-pergunta':
      case 'reabrir-resumo':
        await a.reabrir()
        return this.#volta(t, antes)
      case 'arraste-incompleto':
        await a.arrastar('Concluí a série', { ate: 0.3 })
        await a.arrastar('Concluí a série', { ate: 0.8 })
        await a.arrastar('Concluí a série', { ate: 1, desvio: -120 })
        await a.page.getByTestId('trilho').click()
        return this.#volta(t, antes)
      case 'sem-internet':
        await a.internet(false)
        await a.reabrir()
        // O contexto novo nasce com internet: desliga de novo.
        await a.internet(false)
        return this.#volta(t, antes)
      case 'atualizar':
        await this.atualizar()
        return this.#volta(t, antes)
      case 'backup':
        await this.backup()
        await a.ir('#/treino/ativo')
        return this.#volta(t, antes)
      case 'outra-aba':
        await a.page.getByRole('link', { name: 'Voltar às abas' }).click()
        for (const aba of ['Hoje', 'Treino', 'Dieta', 'Progresso', 'Coach']) {
          await a.page.getByRole('link', { name: aba, exact: true }).click()
          await a.page.locator('h1').waitFor()
          await a.conferir(`aba ${aba}, com treino em andamento`)
        }
        await a.page.locator('a[href="#/treino/ativo"]').click()
        return this.#volta(t, antes)
      case 'aquecimento': {
        await a.tocar('Opções')
        await a.conferir('Opções')
        await a.tocar('Série de aquecimento')
        await expect(a.page.getByRole('dialog')).toHaveCount(0)
        const aq = await this.mudar(t.marca)
        if (aq.tipo !== 'aquecimento') throw new Error(`esperava aquecimento, veio ${aq.tipo}`)
        await a.conferir('aquecimento')
        await this.fazerSerie(aq)
        return
      }
      case 'desfazer': {
        const ultima = this.feitas.at(-1)!
        await a.arrastar('Pular ou ajustar')
        await a.tocar('Desfazer série')
        const volta = await this.mudar(t.marca)
        expect(idDe(volta.exercicio)).toBe(ultima.exercicio)
        this.feitas.pop()
        return
      }
      case 'mexer-descanso':
        await a.arrastar('Pular ou ajustar')
        await a.tocar('Mais 15 segundos')
        await a.tocar('Mais 15 segundos')
        await a.tocar('Menos 15 segundos')
        await a.conferir('ajuste do descanso')
        await a.tocar('Pular')
        await this.mudar(t.marca)
        return
      case 'arraste-duplo': {
        // Dois arrastes seguidos, sem esperar a tela: só um pode valer.
        const quantas = (s: unknown) => (s as Dados['emAndamento'][0]).itens.reduce((n, i) => n + i.feitas.length, 0)
        await a.passar(40)
        await a.arrastar('Concluí a série')
        await a.arrastar('Concluí a série', { semEsperar: true }).catch(() => {})
        this.feitas.push({ exercicio: idDe(t.exercicio), ...lerSerie(t.meta) })
        await this.mudar(t.marca)
        expect(quantas(await this.sessao()), 'dois arrastes, uma série').toBe(quantas(antes) + 1)
      }
    }
  }

  /** Procura a versão nova em Ajustes e atualiza, com o que estiver aberto. */
  async atualizar(): Promise<void> {
    const { a } = this
    this.#versao = this.#versao === 'a' ? 'b' : 'a'
    a.servidor.publicar(this.#versao)
    await a.ir('#/ajustes')
    await a.page.getByText('Versão instalada').waitFor()
    await a.tocar('Procurar atualização')
    await a.page.getByText('Versão nova pronta.').waitFor({ timeout: 20_000 })
    await a.conferir('Ajustes, versão pronta')
    await a.tocar('Atualizar')
    await a.page.waitForFunction((v) => location.hash === '#/treino/ativo' || document.body.innerText.includes(v), VERSOES[this.#versao].texto)
    await a.ir('#/ajustes')
    await a.page.getByText(VERSOES[this.#versao].texto).waitFor()
    await a.ir('#/treino/ativo')
  }

  /** Exporta, confere o arquivo, estraga o aparelho e importa: tudo tem de voltar. */
  async backup(): Promise<void> {
    const { a } = this
    const antes = await a.dados()
    await a.ir('#/ajustes/backup')
    const baixado = a.page.waitForEvent('download')
    await a.tocar('Salvar backup')
    const arquivo = await (await baixado).path()
    await a.tocar('O arquivo está lá')
    await a.page.getByText('Backup salvo.').waitFor()
    await a.conferir('backup salvo')
    // Tudo entra no backup, menos os percursos do teste de GPS.
    const { testesGps: _t, pontosGps: _p, ...noBackup } = antes
    expect(JSON.parse(readFileSync(arquivo, 'utf8')).dados).toEqual(noBackup)
    // Uma mudança depois do backup: a importação precisa desfazê-la.
    await a.ir('#/hoje')
    await a.tocar('Beber 500 ml')
    await expect.poll(async () => (await a.dados()).agua).not.toEqual(antes.agua)
    await a.ir('#/ajustes/backup')
    await a.page.locator('input[type=file]').setInputFiles({ name: 'shape.json', mimeType: 'application/json', buffer: readFileSync(arquivo) })
    await a.page.getByText(/^Backup de /).waitFor()
    await a.conferir('importar backup')
    await a.tocar('Substituir meus dados')
    await expect.poll(async () => (await a.dados()).agua).toEqual(antes.agua)
    expect({ ...(await a.dados()), config: 0 }).toEqual({ ...antes, config: 0 })
  }

  // ---- Um treino ----

  hoje = (): Promise<string> => this.a.page.evaluate(() => new Date().toLocaleDateString('sv'))

  async iniciar(): Promise<void> {
    const { page } = this.a
    const mesmo = page.getByRole('button', { name: 'Treinar hoje mesmo assim' })
    if (await mesmo.count()) await mesmo.click()
    await this.a.conferir('Hoje')
    // Toque duplo: não pode começar dois.
    await page.getByRole('button', { name: 'Iniciar treino' }).dblclick({ delay: 5 })
    await page.waitForFunction(() => location.hash === '#/treino/ativo')
    this.feitas = []
  }

  /**
   * Conduz o treino até o resumo, ou até `pararEm` séries. `noMeio` decide o que fazer em cada tela;
   * devolve true quando já agiu.
   */
  async conduzir(imprevistos: Imprevisto[] = [], pararEm = Infinity, noMeio?: (t: Tela) => Promise<boolean>): Promise<Tela> {
    const fila = [...imprevistos]
    for (let voltas = 0; voltas < 400; voltas++) {
      let t = await this.a.ler()
      if (t.ocupado || t.tipo === 'outra') {
        await this.a.page.waitForTimeout(20)
        continue
      }
      if (t.exercicio && !this.#vistos.has(idDe(t.exercicio))) {
        await this.comoFazer(idDe(t.exercicio))
        continue
      }
      if (t.tipo === 'painel') throw new Error(`painel inesperado: ${t.titulo}`)
      await this.a.conferir(`${t.tipo}: ${t.exercicio || t.proxima || t.titulo}`)
      if (this.feitas.length >= pararEm) return t
      const i = fila.findIndex((q) => QUANDO[q].includes(t.tipo))
      if (i >= 0) {
        await this.imprevisto(fila.splice(i, 1)[0]!, t)
        continue
      }
      if (noMeio && (await noMeio(t))) continue
      if (await this.decidir(t)) continue
      t = await this.a.ler()
      if (t.tipo === 'resumo') return t
      if (t.tipo === 'pergunta') await this.responderTeste(t)
      else if (t.tipo === 'descanso') await this.descansar(t)
      else await this.fazerSerie(t)
    }
    throw new Error('o treino não termina')
  }

  async salvar(): Promise<void> {
    const { a } = this
    const { page } = a
    const esforco = 5 + Math.floor(this.sorte() * 4)
    await a.tocar(`Esforço ${esforco}`)
    if (this.sorte() < 0.3) await page.getByLabel('Nota').fill('Treino de teste, dados fictícios.')
    const data = ((await this.sessao()) as { data: string }).data
    await a.conferir('resumo')
    await page.getByRole('button', { name: 'Salvar treino' }).dblclick({ delay: 5 })
    await expect.poll(async () => (await a.dados()).treinosFeitos.some((f) => f.data === data)).toBe(true)
    this.treinos.push({ data, series: this.feitas })
    this.feitas = []
    await this.conferirDados()
  }

  /** O caderno da pessoa contra o banco do app: mesmas séries, na mesma ordem, sem sobra nem falta. */
  async conferirDados(): Promise<Dados> {
    const dados = await this.a.dados()
    const comSeries = dados.treinosFeitos.filter((f) => f.sessao)
    expect(comSeries.map((f) => f.data)).toEqual(this.treinos.map((t) => t.data).sort())
    for (const { data, series } of this.treinos) {
      const { sessao } = comSeries.find((f) => f.data === data)!
      const gravadas = sessao!.itens
        .flatMap((i) => i.feitas.map((s: Serie) => ({ ...s, exercicio: i.exercicio })))
        .filter((s) => !s.aquecimento || s.teste)
        .sort((x, y) => (x.em < y.em ? -1 : 1))
      expect(gravadas.map(({ exercicio, kg, n }) => ({ exercicio, kg, n })), `séries de ${data}`).toEqual(
        series.map(({ exercicio, kg, n }) => ({ exercicio, kg, n })),
      )
      expect(new Set(gravadas.map((s) => s.em)).size, 'horários repetidos').toBe(gravadas.length)
    }
    return dados
  }
}
