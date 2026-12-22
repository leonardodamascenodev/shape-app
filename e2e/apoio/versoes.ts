import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { promisify } from 'node:util'

const rodar = promisify(execFile)

/** Outra pasta permite rodar duas levas ao mesmo tempo. */
export const RAIZ = process.env.E2E_PASTA ?? '.e2e'

/** Duas publicações do mesmo código, para testar a troca de versão. */
export const VERSOES = {
  a: { pasta: `${RAIZ}/a`, em: '2026-01-02T12:00:00.000Z', texto: '02/01/2026 às 9h00' },
  b: { pasta: `${RAIZ}/b`, em: '2026-01-03T15:30:00.000Z', texto: '03/01/2026 às 12h30' },
} as const

/** E2E_SEM_BUILD=1 aproveita o que já foi gerado. */
export default async function gerar() {
  const versoes = Object.values(VERSOES)
  if (process.env.E2E_SEM_BUILD && versoes.every((v) => existsSync(v.pasta))) return
  // Um de cada vez: o Vite não aceita dois builds do mesmo projeto juntos.
  for (const v of versoes) {
    await rodar('npx', ['vite', 'build', '--outDir', v.pasta, '--emptyOutDir'], { env: { ...process.env, PUBLICADO_EM: v.em, TZ: 'America/Sao_Paulo' } })
  }
}
