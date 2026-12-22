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
