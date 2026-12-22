import { test } from './apoio/aparelho'
import { ROTEIROS, viver } from './apoio/roteiros'

/** Antes de publicar, 2 semanas. `SEMANAS=8 npm run e2e simulacao` faz a simulação inteira, em uns 15 minutos. */
const semanas = Number(process.env.SEMANAS ?? 2)

for (const nome of Object.keys(ROTEIROS)) {
  test(`${nome}: ${semanas} semanas`, async ({ aparelho, browserName }) => {
    test.setTimeout(semanas * 300_000)
    await viver(nome, aparelho, semanas, browserName)
  })
}
