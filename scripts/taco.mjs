// Importa a TACO (4ª edição, NEPA/Unicamp, 2011) e gera src/features/dieta/taco.json.
// Os valores são os publicados no PDF. Cada um é conferido contra a planilha oficial, e qualquer diferença interrompe tudo.
// Uso: node scripts/taco.mjs   (precisa de unzip e pdftotext)
import { execFileSync } from 'node:child_process'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PAGINA = 'https://www.nepa.unicamp.br/publicacoes'
const pasta = await mkdtemp(join(tmpdir(), 'taco-'))
const baixar = async (nome, url) => {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${url}: ${r.status}`)
  await writeFile(join(pasta, nome), Buffer.from(await r.arrayBuffer()))
  return join(pasta, nome)
}
const [xlsx, pdf] = await Promise.all([baixar('taco.xlsx', `${PAGINA}/tabela-taco-excel/`), baixar('taco.pdf', `${PAGINA}/tabela-taco-pdf/`)])
const rodar = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 })

// ---- Planilha ----
const limpo = (s) => s.replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const xml = (nome) => rodar('unzip', ['-p', xlsx, nome])
const textos = [...xml('xl/sharedStrings.xml').matchAll(/<si>(.*?)<\/si>/gs)].map(([, si]) => limpo([...si.matchAll(/<t[^>]*>(.*?)<\/t>/gs)].map((t) => t[1]).join('')))
const planilha = new Map()
for (const [, linha] of xml('xl/worksheets/sheet1.xml').matchAll(/<row[^>]*>(.*?)<\/row>/gs)) {
  const c = {}
  for (const [, coluna, atributos, dentro] of linha.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) {
    const v = dentro?.match(/<v>(.*?)<\/v>/s)?.[1]
    if (v !== undefined) c[coluna] = /t="s"/.test(atributos) ? textos[+v] : v
  }
  if (/^\d+$/.test(c.A ?? '') && c.B && !planilha.has(+c.A)) planilha.set(+c.A, [c.B, c.D, c.F, c.G, c.I])
}

// ---- PDF ----
const publicado = new Map()
for (const l of rodar('pdftotext', ['-layout', pdf, '-']).split('\n')) {
  const m = l.match(/^\s*(\d{1,3})\s+(\S.*?)\s{2,}(.*)$/)
  if (!m || publicado.has(+m[1]) || !planilha.has(+m[1])) continue
  const t = m[3].match(/\*|Tr|NA|\d+(?:,\d+)?/g) ?? []
  // Umidade, kcal, kJ, proteína, lipídeos, colesterol, carboidrato.
  if (t.length >= 7) publicado.set(+m[1], [limpo(m[2]), t[1], t[3], t[4], t[6]])
}
// A aguardente tem colunas vazias no PDF: só a energia foi publicada. A posição das colunas não ajuda.
publicado.set(472, ['Cana, aguardente 1', '216', undefined, undefined, undefined])

const NOMES = { 540: 'Feijoada' }
const saida = []
const erros = []
for (let id = 1; id <= 597; id++) {
  const [p, x] = [publicado.get(id), planilha.get(id)]
  if (!p || !x) {
    erros.push(`${id}: ausente`)
    continue
  }
  // O PDF quebra ou corta nomes longos: basta o começo ser o mesmo.
  const igual = (s) => s.normalize('NFD').toLowerCase().replace(/[^a-z]/g, '')
  if (!NOMES[id] && !igual(x[0]).startsWith(igual(p[0]).slice(0, 25))) erros.push(`${id}: "${p[0]}" e "${x[0]}"`)
  const valores = p.slice(1).map((v, i) => {
    const deX = x[i + 1]
    if (v === undefined || v === '*') {
      if (deX !== undefined && deX.trim() !== '' && deX.trim() !== '*') erros.push(`${id}: "${v}" e "${deX}"`)
      return null
    }
    if (v === 'Tr' || v === 'NA') {
      if (deX?.trim() !== v) erros.push(`${id}: "${v}" e "${deX}"`)
      return v
    }
    const n = Number(v.replace(',', '.'))
    if (!(Math.abs(n - Number(deX)) <= (i ? 0.0501 : 0.501))) erros.push(`${id} ${x[0]}: "${v}" e "${deX}"`)
    return n
  })
  const nome = NOMES[id] ?? x[0].replace(/\s+[12]$/, '')
  saida.push([id, nome, ...valores])
}
if (erros.length) {
  console.error(erros.join('\n'))
  process.exit(1)
}
await writeFile('src/features/dieta/taco.json', `[\n${saida.map((l) => JSON.stringify(l)).join(',\n')}\n]\n`)
console.log(`${saida.length} alimentos, nenhum valor diferente entre o PDF e a planilha.`)
