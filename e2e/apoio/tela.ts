import type { Page } from '@playwright/test'
import { MARGENS } from './servidor'

/** O que a pessoa vê agora no treino. */
export type Tela = {
  tipo: 'serie' | 'teste' | 'aquecimento' | 'pergunta' | 'descanso' | 'resumo' | 'painel' | 'outra'
  /** Título do painel aberto, ou da tela. */
  titulo: string
  /** Na série e no teste: o exercício e a meta, como estão escritos. */
  exercicio: string
  meta: string
  /** "Série 2 de 3". */
  conta: string
  /** A série que acabou de ser gravada, no descanso. */
  feita: string
  /** "Próximo…: Série 2 de 3: 40 kg × 9". */
  proxima: string
  perguntaTecnica: boolean
  /** A barra de arrastar está esperando a gravação anterior. */
  ocupado: boolean
  marca: string
}

export const lerTela = (page: Page): Promise<Tela> =>
  page.evaluate(() => {
    const t = (e: Element | null | undefined) => (e?.textContent ?? '').trim()
    const painel = document.querySelector('[role=dialog]')
    const main = document.querySelector('main')
    const h1 = main?.querySelector('h1')
    const botao = (nome: string) => [...(main?.querySelectorAll('button') ?? [])].find((b) => t(b) === nome)
    const concluir = botao('Concluí a série')
    const pergunta = main?.querySelector('[role=group][aria-label^="Quantas ainda"]')
    const timer = main?.querySelector('[role=timer]')
    const conta = concluir ? t(h1?.nextElementSibling) : ''
    const meta = concluir ? t(main!.querySelector('[data-pergunta][class*=justify-between] p')) || t(h1?.nextElementSibling?.nextElementSibling) : ''
    const tipo = painel
      ? 'painel'
      : pergunta
        ? 'pergunta'
        : timer
          ? 'descanso'
          : concluir
            ? conta.startsWith('Teste')
              ? 'teste'
              : conta === 'Aquecimento'
                ? 'aquecimento'
                : 'serie'
            : t(h1) === 'Resumo do treino'
              ? 'resumo'
              : 'outra'
    const feita = timer || pergunta ? t(main!.querySelector('p.text-\\[21px\\].tabular-nums')) : ''
    const proxima = timer && !pergunta ? [...main!.querySelectorAll('.bg-superficie p')].map(t).join(': ') : ''
    const saida = {
      tipo,
      titulo: painel ? t(painel.querySelector('h2')) : t(h1),
      exercicio: concluir ? t(h1) : '',
      meta,
      conta,
      feita,
      proxima,
      perguntaTecnica: !!main?.querySelector('[role=group][aria-label^="Deu pra"]'),
      ocupado: !!concluir && (concluir as HTMLButtonElement).disabled,
    }
    return { ...saida, marca: JSON.stringify([saida, document.querySelectorAll('[role=dialog]').length]) } as never
  })

/**
 * Procura o que a pessoa não conseguiria ler ou tocar: texto fora da tela, cortado ou vazando do botão,
 * botão coberto ou por baixo do relógio, e tela de treino que não cabe inteira.
 */
export const defeitosDaTela = (page: Page): Promise<string[]> =>
  page.evaluate(({ cima, baixo }) => {
    const erros = new Set<string>()
    const [L, A] = [window.innerWidth, window.innerHeight]
    const raiz = document.documentElement
    if (raiz.scrollWidth > L + 1) erros.add(`a tela anda de lado (${raiz.scrollWidth} de ${L})`)
    const painel = [...document.querySelectorAll('[role=dialog]')].at(-1)
    const nome = (e: Element) => (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 60)
    const visivel = (e: Element) => {
      if (e.closest('.sr-only, svg')) return false
      const fechado = e.closest('details:not([open])')
      if (fechado && !e.closest('summary')) return false
      for (let p: Element | null = e; p; p = p.parentElement) {
        const c = getComputedStyle(p)
        if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.05) return false
      }
      return true
    }
    const fixo = (e: Element) => {
      for (let p: Element | null = e; p; p = p.parentElement) if (getComputedStyle(p).position === 'fixed') return true
      return false
    }

    // Texto: cada linha escrita precisa estar dentro da tela e do botão que a contém.
    const passeio = document.createTreeWalker(painel ?? document.body, NodeFilter.SHOW_TEXT)
    for (let no = passeio.nextNode(); no; no = passeio.nextNode()) {
      const pai = no.parentElement!
      if (!no.textContent!.trim() || pai.closest('script, style, noscript') || !visivel(pai)) continue
      const alcance = document.createRange()
      alcance.selectNodeContents(no)
      const dono = pai.closest('button, a, label')
      const caixa = dono?.getBoundingClientRect()
      for (const r of alcance.getClientRects()) {
        if (!r.width) continue
        if (r.left < -0.5 || r.right > L + 0.5) erros.add(`texto fora da tela: "${nome(pai)}"`)
        const reticencias = pai.closest('.truncate, [class*=line-clamp]')
        if (caixa && !reticencias && (r.left < caixa.left - 1 || r.right > caixa.right + 1 || r.top < caixa.top - 3 || r.bottom > caixa.bottom + 3)) {
          erros.add(`texto vaza do botão: "${nome(dono!)}"`)
        }
      }
      for (let p: Element | null = pai; p && p !== document.body; p = p.parentElement) {
        const c = getComputedStyle(p)
        if (c.overflowX === 'hidden' && p.scrollWidth > p.clientWidth + 1 && !p.closest('.truncate')) erros.add(`texto cortado: "${nome(pai)}"`)
      }
    }

    // Botão: o meio dele precisa receber o toque.
    for (const e of (painel ?? document.body).querySelectorAll('button, a[href], input, textarea, summary')) {
      if (!visivel(e) || getComputedStyle(e).pointerEvents === 'none') continue
      const r = e.getBoundingClientRect()
      if (!r.width || !r.height) continue
      if (r.left < -0.5 || r.right > L + 0.5) erros.add(`botão fora da tela: "${nome(e)}"`)
      // O meio, ou um dos quatro cantos: basta um lugar para o dedo.
      const pontos = [[0.5, 0.5], [0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].map(([i, j]) => [r.left + r.width * i!, r.top + r.height * j!] as const)
      const livre = (alvo: Element | null) => !alvo || e.contains(alvo) || alvo.contains(e) || !!alvo.closest('label')?.contains(e)
      if (pontos.some(([x, y]) => y <= cima || y >= A - baixo || livre(document.elementFromPoint(x, y)))) continue
      const alvo = document.elementFromPoint(...pontos[0]!)!
      // Rolando a página, o botão sai de baixo da barra de abas; o que é fixo não sai.
      if (!painel && fixo(alvo) && !fixo(e) && raiz.scrollHeight > A) continue
      if (painel && !painel.contains(alvo)) continue
      // "Bora!" cobre tudo de propósito, por 6 segundos.
      if (alvo.closest('[role=alert].piscar')) continue
      erros.add(`botão coberto: "${nome(e)}" por "${nome(alvo)}"`)
    }

    // No treino, tudo cabe sem rolar, e a barra de arrastar fica acima da barra de gestos.
    const trilho = document.querySelector('main [data-testid=trilho]')
    if (location.hash === '#/treino/ativo' && trilho && !painel && document.querySelector('main h1')?.textContent !== 'Resumo do treino') {
      if (raiz.scrollHeight > A + 1) erros.add(`a tela do treino não cabe: sobram ${raiz.scrollHeight - A}px`)
      const r = trilho.getBoundingClientRect()
      if (r.bottom > A - baixo + 1) erros.add(`barra de arrastar abaixo do limite (${Math.round(r.bottom)} de ${A - baixo})`)
      const h1 = document.querySelector('main h1')?.getBoundingClientRect()
      const foto = document.querySelector('main [aria-label^="Como fazer"]')?.getBoundingClientRect()
      if (h1 && foto && h1.top < foto.bottom - 1) erros.add('o nome do exercício está por cima da foto')
    }
    if (painel) {
      const r = painel.getBoundingClientRect()
      if (r.top < cima) erros.add(`painel por baixo do relógio: "${nome(painel.querySelector('h2') ?? painel)}"`)
    }
    return [...erros]
  }, MARGENS)
