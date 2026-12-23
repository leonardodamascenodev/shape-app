import { mkdirSync, writeFileSync } from 'node:fs'
import { expect, type Aparelho } from './aparelho'
import { auditar, conferirEvolucao } from './auditoria'
import { Pessoa, type Imprevisto, type Jeito, type Perfil } from './pessoa'
import { RAIZ } from './versoes'

/** O que atrapalha cada treino, na ordem. Depois do último, sorteia. */
const IMPREVISTOS: Imprevisto[][] = [
  ['reabrir-teste', 'reabrir-pergunta'],
  ['reabrir-serie', 'reabrir-descanso', 'reabrir-resumo'],
  ['arraste-incompleto', 'arraste-duplo'],
  ['sem-internet'],
  ['aquecimento', 'desfazer', 'mexer-descanso'],
  ['atualizar'],
  ['outra-aba'],
  ['backup'],
]
const TODOS = IMPREVISTOS.flat()

const DIA = 24 * 3600_000
const hoje = (n: number) => new Date('2026-01-05T18:00:00-03:00').getTime() + n * DIA

type Roteiro = {
  perfil: Perfil
  jeito: Jeito
  semente: number
  /** 1 é um homem ou mulher iniciante. */
  forma: number
  /** Antes de iniciar o treino `n`. */
  antes?: (p: Pessoa, n: number) => Promise<void>
  noMeio?: (p: Pessoa, n: number) => ((t: Awaited<ReturnType<Aparelho['ler']>>) => Promise<boolean>) | undefined
  falta?: (p: Pessoa, n: number) => boolean
  /** O treino `n` é abandonado. Devolve true se cuidou de tudo, até salvar ou descartar. */
  abandona?: (p: Pessoa, n: number) => Promise<boolean>
  /** Semanas paradas, e depois de qual semana. */
  pausa?: { depoisDe: number; semanas: number }
}

const jeitoCerto: Jeito = { erra: 0, confunde: 0 }

/** Edita a ficha aberta em `#/treino/ficha/…`. */
async function salvarItem(p: Pessoa, toques: string[]): Promise<void> {
  const painel = p.a.page.getByRole('dialog')
  // O painel ignora os toques logo depois de abrir.
  await p.a.page.waitForTimeout(450)
  for (const t of toques) await painel.getByRole('button', { name: t, exact: true }).click()
  await p.a.conferir('ajustar exercício da ficha')
  await painel.getByRole('button', { name: 'Salvar' }).click()
  await expect(painel).toHaveCount(0)
}

export const ROTEIROS: Record<string, Roteiro> = {
  ana: {
    perfil: { nome: 'Ana Teste', sexo: 'feminino', altura: '165', pesoKg: 62, minutos: '60 minutos', experiencia: 'Iniciante', equipamento: 'Misto', limitacoes: [] },
    jeito: jeitoCerto,
    semente: 11,
    forma: 1,
  },
  bruno: {
    perfil: { nome: 'Bruno Teste', sexo: 'masculino', altura: '178', pesoKg: 80.5, minutos: '60 minutos', experiencia: 'Iniciante', equipamento: 'Prefiro máquinas', limitacoes: [] },
    jeito: { erra: 0.35, confunde: 0.2, meio: '2,5' },
    semente: 22,
    forma: 1,
  },
  caio: {
    perfil: { nome: 'Caio Teste', sexo: 'masculino', altura: '183', pesoKg: 84, minutos: '45 minutos', experiencia: 'Já treino', equipamento: 'Misto', limitacoes: [] },
    jeito: { erra: 0.1, confunde: 0.05 },
    semente: 33,
    forma: 1.35,
    pausa: { depoisDe: 4, semanas: 3 },
    falta: (p, n) => n > 2 && p.sorte() < 0.2,
    async abandona(p, n) {
      if (n % 4 !== 3) return false
      const { a } = p
      await p.iniciar()
      const t = await p.conduzir([], 4 + (n % 5))
      if (t.tipo === 'resumo') return p.salvar().then(() => true)
      const jeito = Math.floor(n / 4) % 5
      const continuar = async () => {
        await a.conferir('Hoje, treino parado')
        await a.tocar('Continuar treino')
        await a.page.waitForFunction(() => location.hash === '#/treino/ativo')
      }
      if (jeito === 0) {
        // Foi embora: 4 horas depois, guarda o que fez.
        await a.reabrir({ depoisDe: 4 * 3600 })
        await a.conferir('Hoje, treino parado')
        await a.tocar('Encerrar com o que foi feito')
      } else if (jeito === 1) {
        // Só volta no dia seguinte, e termina.
        await a.reabrir({ depoisDe: 23 * 3600 })
        await continuar()
        await p.conduzir()
      } else if (jeito === 2) {
        await a.reabrir({ depoisDe: 23 * 3600 })
        await a.arrastar('Descartar treino', { ate: 0.6 })
        expect(await p.sessao(), 'arraste incompleto não descarta').toBeTruthy()
        await a.arrastar('Descartar treino')
        await expect.poll(() => p.sessao()).toBeUndefined()
        p.feitas = []
        return true
      } else if (jeito === 3) {
        await a.tocar('Opções')
        await a.tocar('Encerrar treino')
        await a.conferir('encerrar treino')
        await a.arrastar('Encerrar treino')
      } else {
        await a.reabrir({ depoisDe: 2 * 3600 })
        await p.conduzir()
      }
      await a.page.locator('h1', { hasText: 'Resumo do treino' }).waitFor()
      await p.salvar()
      return true
    },
  },
  dora: {
    perfil: { nome: 'Dora Teste', sexo: 'feminino', altura: '170', pesoKg: 70, minutos: '60 minutos', experiencia: 'Iniciante', equipamento: 'Misto', limitacoes: ['Ombro'] },
    jeito: { erra: 0.08, confunde: 0.05 },
    semente: 44,
    forma: 1,
    async antes(p, n) {
      const { a } = p
      const { page } = a
      const abrir = (nome: string) => page.getByRole('list', { name: 'Exercícios da ficha' }).getByRole('button', { name: new RegExp(`^${nome}`) }).click()
      const ficha = async (id: string) => {
        await a.ir(`#/treino/ficha/${id}`)
        await page.getByRole('list', { name: 'Exercícios da ficha' }).waitFor()
        await a.conferir(`editar ficha ${id}`)
      }
      if (n === 5) {
        // Segunda semana: mexe na ficha do dia.
        await ficha('upper')
        await abrir('Puxada frontal')
        await salvarItem(p, ['Mais: Séries', 'Menos: Descanso'])
        await abrir('Rosca direta')
        await page.waitForTimeout(450)
        await page.getByRole('dialog').getByRole('button', { name: 'Trocar' }).click()
        await page.getByRole('dialog', { name: 'Trocar por' }).waitFor()
        await a.conferir('trocar por')
        await page.waitForTimeout(450)
        await page.getByRole('dialog').getByRole('button', { name: 'Rosca na polia' }).click()
        await expect(page.getByRole('dialog')).toHaveCount(0)
        await a.tocar('Descer Remada curvada com barra')
        await a.tocar('Adicionar exercício')
        await page.waitForTimeout(450)
        await a.conferir('adicionar exercício')
        await page.getByRole('dialog').getByRole('button', { name: 'Crucifixo inverso' }).first().click()
        await expect(page.getByRole('dialog')).toHaveCount(0)
        await a.conferir('ficha editada')
      }
      if (n === 12) {
        await ficha('push')
        await abrir('Tríceps na polia com corda')
        // Faixa bem mais pesada: o app avisa e oferece o teste.
        await salvarItem(p, ['Menos: Repetições, mínimo', 'Menos: Repetições, mínimo', 'Menos: Repetições, mínimo', 'Menos: Repetições, mínimo', 'Menos: Repetições, máximo', 'Menos: Repetições, máximo', 'Menos: Repetições, máximo', 'Menos: Repetições, máximo', 'Refazer teste no próximo treino'].slice(0, 8))
        await abrir('Crucifixo máquina')
        await page.waitForTimeout(450)
        await page.getByRole('dialog').getByRole('button', { name: 'Remover' }).click()
        await a.tocar('Desfazer')
        await expect(page.getByText('saiu da ficha')).toHaveCount(0)
      }
      if (n === 20) {
        // O punho também começa a incomodar: as fichas editadas ficam, e o app diz quais.
        await a.ir('#/ajustes/perfil/limitacoes')
        await page.getByRole('button', { name: 'Punho ou cotovelo' }).click()
        await a.conferir('editar limitações')
        await page.getByRole('button', { name: 'Salvar' }).click()
        await page.getByText('Você editou').waitFor()
        await a.conferir('perfil salvo, fichas editadas')
        await a.tocar('Entendi')
      }
      if (n === 30) {
        await ficha('upper')
        await a.tocar('Voltar à ficha original')
        await page.waitForTimeout(450)
        await a.conferir('voltar à ficha original')
        await page.getByRole('dialog').getByRole('button', { name: 'Voltar à original' }).click()
        await expect(page.getByRole('dialog')).toHaveCount(0)
      }
      await a.ir('#/hoje')
      await page.getByRole('button', { name: 'Iniciar treino' }).waitFor()
    },
    noMeio(p, n) {
      const { a } = p
      // Troca no meio, depois de uma série; "Só hoje" e "Sempre".
      const troca = ({ 2: 'Só hoje', 9: 'Sempre', 16: 'Só hoje' } as Record<number, string>)[n]
      let feito = false
      return async (t) => {
        const limitado = a.page.getByRole('region', { name: 'Limitação' })
        if (t.tipo !== 'descanso' && t.tipo !== 'pergunta' && (await limitado.count())) {
          // Uma vez "Só hoje"; na semana seguinte, "Sempre".
          await a.conferir(`limitação: ${t.exercicio}`)
          await limitado.getByRole('button', { name: n < 25 ? 'Só hoje' : 'Sempre' }).click()
          await p.mudar(t.marca)
          return true
        }
        // A menor carga da polia ainda pesa: na segunda oferta, ela aceita e troca de vez.
        const pesado = a.page.getByRole('button', { name: 'Ainda pesado? Trocar exercício' })
        if (n >= 2 && t.tipo === 'serie' && t.exercicio === 'Elevação lateral na polia' && (await pesado.count())) {
          await pesado.click()
          const lista = a.page.getByRole('dialog', { name: 'Trocar por' })
          await lista.getByRole('button', { name: 'Elevação lateral com halteres' }).click()
          await a.page.waitForTimeout(450)
          const destino = a.page.getByRole('dialog', { name: 'Elevação lateral com halteres' })
          const sempre = destino.getByRole('button', { name: /^Sempre/ })
          await ((await sempre.count()) ? sempre : destino.getByRole('button', { name: /^Só hoje/ })).click()
          // Exercício novo: o "Como fazer" pode abrir em seguida, e tem o mesmo nome.
          await expect(a.page.getByText('No lugar de')).toHaveCount(0)
          p.sugestoes.push({ data: await p.hoje(), exercicio: 'elevacao-lateral-polia', texto: 'Ainda pesado?', resposta: 'Trocou por halteres' })
          return true
        }
        if (!troca || feito || t.tipo !== 'serie' || p.feitas.length < 5) return false
        feito = true
        await a.tocar('Opções')
        await a.tocar('Trocar exercício')
        const painel = a.page.getByRole('dialog', { name: 'Trocar por' })
        await painel.waitFor()
        await a.conferir('trocar no treino')
        const primeira = painel.locator('button.w-full').first()
        if (!(await primeira.count())) {
          await painel.getByRole('button', { name: 'Fechar' }).click()
          return true
        }
        await primeira.click()
        await a.page.waitForTimeout(450)
        await a.conferir('só hoje ou sempre')
        // Toque duplo na opção: não pode trocar o substituto também.
        await a.page.getByRole('dialog').getByRole('button', { name: new RegExp(`^${troca}`) }).dblclick({ delay: 5 })
        await expect(a.page.getByRole('dialog', { name: /./ }).filter({ hasText: 'No lugar de' })).toHaveCount(0)
        return true
      }
    },
  },
}

/** A vida da pessoa com o app, 5 treinos por semana. */
export async function viver(nome: keyof typeof ROTEIROS, a: Aparelho, semanas: number, navegador: string): Promise<void> {
  const r = ROTEIROS[nome]!
  const p = new Pessoa(a, r.perfil, r.jeito, r.semente)
  p.forma = r.forma
  await p.responderPerguntas()
  let faltas = 0
  let abandonos = 0
  let graficos = 0
  const erro = await (async () => {
    for (let n = 0; n < semanas * 5; n++) {
      const semana = Math.floor(n / 5)
      const parou = r.pausa && semana >= r.pausa.depoisDe ? r.pausa.semanas : 0
      // Iniciante ganha cerca de 2,5% por semana; parado, perde 8%.
      p.forma = r.forma * (1 + 0.005 * n) * (parou && n < r.pausa!.depoisDe * 5 + 5 ? 0.92 : 1)
      if (r.falta?.(p, n)) {
        faltas++
        continue
      }
      await a.abrirEm(hoje((semana + parou) * 7 + (n % 5)))
      if ((await p.sessao()) !== undefined) throw new Error('sobrou um treino aberto')
      await r.antes?.(p, n)
      if (await r.abandona?.(p, n)) {
        abandonos++
        continue
      }
      await p.iniciar()
      const extras = n < IMPREVISTOS.length ? IMPREVISTOS[n]! : p.sorte() < 0.5 ? [TODOS[Math.floor(p.sorte() * TODOS.length)]!] : []
      await p.conduzir(extras, Infinity, r.noMeio?.(p, n))
      const sessao = (await a.dados()).emAndamento[0]!
      for (const i of sessao.itens) {
        expect(i.feitas.filter((f) => !f.aquecimento).length, `${i.nome}: séries previstas`).toBe(i.series + (i.extras ?? 0))
      }
      await p.salvar()
      await a.internet(true)
      if (n % 20 === 14 || n === semanas * 5 - 1) {
        graficos += await conferirEvolucao(a, await a.dados())
        for (const h of ['#/treino', '#/progresso', '#/ajustes', `#/treino/feito/${p.treinos.at(-1)!.data}`]) {
          await a.ir(h)
          await a.page.locator('h1').waitFor()
          await a.conferir(h)
        }
      }
    }
  })().then(
    () => null,
    (e: unknown) => e,
  )
  const dados = await a.dados().catch(() => null)
  const auditoria = dados && auditar(dados.treinosFeitos, p.pedidos)
  mkdirSync(`${RAIZ}/relatorio`, { recursive: true })
  writeFileSync(
    `${RAIZ}/relatorio/${nome}-${navegador}.json`,
    JSON.stringify({ nome, navegador, treinos: p.treinos.length, faltas, abandonos, graficos, series: p.treinos.reduce((s, t) => s + t.series.length, 0), imprevistos: p.imprevistos, sugestoes: p.sugestoes, problemas: a.problemas, ...auditoria, feitos: dados?.treinosFeitos, erro: erro && String(erro) }, null, 1),
  )
  if (erro) throw erro
}
