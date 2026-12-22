import { createContext } from 'react'
import { hora } from './datas'

declare const __PUBLICADO_EM__: string

/** "22/12/2026 às 19h05", no fuso do aparelho. */
export const VERSAO = `${new Date(__PUBLICADO_EM__).toLocaleDateString('pt-BR')} às ${hora(__PUBLICADO_EM__)}`

type Atualizacao = {
  registro: ServiceWorkerRegistration | undefined
  /** A versão nova já baixou e espera o toque em "Atualizar". */
  pronta: boolean
  atualizar: () => void
}
export const ContextoAtualizacao = createContext<Atualizacao>({ registro: undefined, pronta: false, atualizar: () => {} })

export type Busca = 'procurando' | 'mais-nova' | 'baixando' | 'sem-internet' | 'falhou'

/** Com sinal ruim, a busca pode ficar um minuto sem resposta. */
const LIMITE_MS = 20_000
/** O Safari pode avisar da versão nova um instante depois de terminar a busca. */
const FOLGA_MS = 500

const esperar = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))

/** Procura versão nova e conta cada passo. Quem avisa que ela está pronta é `pronta`, do contexto. */
export async function procurarVersao(
  registro: ServiceWorkerRegistration | undefined,
  aoMudar: (busca: Busca) => void,
): Promise<void> {
  // Offline, a busca faria o iOS pedir para desativar o modo avião.
  if (!navigator.onLine) return aoMudar('sem-internet')
  if (!registro) return aoMudar('falhou')
  aoMudar('procurando')
  try {
    await Promise.race([registro.update(), esperar(LIMITE_MS).then(() => Promise.reject(new Error('sem resposta')))])
  } catch {
    return aoMudar('sem-internet')
  }
  if (!registro.installing && !registro.waiting) await esperar(FOLGA_MS)
  const nova = registro.installing ?? registro.waiting
  if (!nova) return aoMudar('mais-nova')
  aoMudar('baixando')
  // "redundant" antes de instalar: o download não terminou.
  nova.addEventListener('statechange', () => {
    if (nova.state === 'redundant') aoMudar('falhou')
  })
}

/**
 * "Atualizar" espera o navegador avisar que a versão nova assumiu a página. Na primeira abertura depois de instalar,
 * nenhuma versão cuida da página ainda (`atual` é null): a nova assume sozinha, sem aviso, e só falta recarregar.
 */
export function recarregarAoTrocar(
  registro: ServiceWorkerRegistration | undefined,
  atual: ServiceWorker | null = navigator.serviceWorker?.controller ?? null,
  recarregar: () => void = () => window.location.reload(),
): void {
  const nova = registro?.waiting
  if (atual) return
  if (!nova) return recarregar()
  nova.addEventListener('statechange', () => {
    if (nova.state === 'activated') recarregar()
  })
}

/**
 * No iOS, o app instalado volta do segundo plano sem navegar, então o navegador
 * não procura versão nova sozinho. Devolve a função que encerra a observação.
 */
export function observarAtualizacao(
  registro: { update(): Promise<unknown> },
  doc: Document = document,
): () => void {
  const procurar = () => {
    // Offline, a busca faria o iOS pedir para desativar o modo avião.
    if (doc.visibilityState !== 'visible' || !navigator.onLine) return
    // onLine pode errar (Wi-Fi sem internet); a próxima volta ao app tenta de novo.
    registro.update().catch(() => {})
  }
  doc.addEventListener('visibilitychange', procurar)
  return () => doc.removeEventListener('visibilitychange', procurar)
}
