import { sugerir, validas, type ItemSessao, type Regras, type Serie } from './cargas'
import { GUIA } from './guia'

export type Tecnica = Pick<Serie, 'tecnica' | 'faltou'>

/** O que a tela da série mostra, um por vez: os pontos antes de começar, a dica do dia ou o que não saiu bem. */
export type Bloco = { tipo: 'conferir'; pontos: string[] } | { tipo: 'dica' | 'acertar'; texto: string }

/** A última resposta dada, nesse treino ou nos anteriores (da vez mais nova para a mais antiga). */
function ultimaResposta(item: ItemSessao, anteriores: ItemSessao[]): Serie | undefined {
  for (const vez of [item, ...anteriores]) {
    const resposta = validas(vez).findLast((s) => s.tecnica)
    if (resposta) return resposta
  }
}

export function blocoDaSerie(item: ItemSessao, anteriores: ItemSessao[], regras: Regras = {}): Bloco | null {
  const guia = GUIA[item.exercicio]
  if (!guia) return null
  // Se a carga sobe, o último treino saiu bem: um "Não deu" mais antigo já não vale.
  const ultima = ultimaResposta(item, sugerir(item, anteriores, regras).motivo === 'subir' ? [] : anteriores)
  const pontos = guia.confere.map((c) => c.texto)
  if (ultima?.tecnica === 'nao') {
    return ultima.faltou === undefined ? { tipo: 'conferir', pontos } : { tipo: 'acertar', texto: guia.confere[ultima.faltou].dica }
  }
  if (!validas(item).length) return { tipo: 'conferir', pontos }
  return { tipo: 'dica', texto: guia.dicas[anteriores.length % guia.dicas.length]! }
}
