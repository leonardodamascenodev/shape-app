import { existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'
import { VERSOES } from './versoes'

const TIPOS: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
}

/** Relógio em cima e barra de gestos embaixo, no iPhone 13. O navegador de teste não tem nenhum dos dois. */
export const MARGENS = { cima: 47, baixo: 34 }

const FONTE = readFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2').toString('base64')

/**
 * A letra do iPhone não existe fora dele. A Inter tem quase as mesmas medidas, e é um pouco mais larga.
 * Vai dentro do CSS: num arquivo à parte, ela sumiria quando o teste corta a internet.
 */
function comoNoIphone(css: string): string {
  const fonte = `@font-face{font-family:"SF Pro Display";font-weight:100 900;src:url(data:font/woff2;base64,${FONTE}) format("woff2")}`
  return (
    fonte +
    css
      .replaceAll('env(safe-area-inset-top)', `${MARGENS.cima}px`)
      .replaceAll('env(safe-area-inset-bottom)', `${MARGENS.baixo}px`)
      .replaceAll('-apple-system,', '')
  )
}

/** Faz o papel do GitHub Pages, com troca de versão e queda de internet. */
export async function servir() {
  let pasta: string = VERSOES.a.pasta
  let noAr = true
  const servidor = createServer((pedido, resposta) => {
    if (!noAr) return void pedido.socket.destroy()
    const caminho = decodeURI((pedido.url ?? '/').split('?')[0]!)
    const arquivo = join(pasta, caminho.replace(/^\/shape-app\//, '') || 'index.html')
    if (!existsSync(arquivo) || !statSync(arquivo).isFile()) return void resposta.writeHead(404).end()
    const tipo = extname(arquivo)
    resposta.writeHead(200, { 'content-type': TIPOS[tipo] ?? 'text/plain', 'cache-control': 'no-cache' })
    resposta.end(tipo === '.css' ? comoNoIphone(readFileSync(arquivo, 'utf8')) : readFileSync(arquivo))
  })
  await new Promise<void>((ok) => servidor.listen(0, ok))
  return {
    url: `http://localhost:${(servidor.address() as AddressInfo).port}/shape-app/`,
    publicar: (versao: keyof typeof VERSOES) => void (pasta = VERSOES[versao].pasta),
    internet: (ligada: boolean) => {
      noAr = ligada
      if (!ligada) servidor.closeAllConnections()
    },
    fechar: () => {
      servidor.closeAllConnections()
      servidor.close()
    },
  }
}
export type Servidor = Awaited<ReturnType<typeof servir>>
