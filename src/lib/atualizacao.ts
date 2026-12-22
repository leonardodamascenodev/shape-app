/**
 * No iOS, o app instalado volta do segundo plano sem navegar, então o navegador
 * não procura versão nova sozinho. Devolve a função que encerra a observação.
 */
export function observarAtualizacao(
  registro: { update(): Promise<unknown> },
  doc: Document = document,
): () => void {
  const procurar = () => {
    if (doc.visibilityState !== 'visible') return
    // Sem internet a busca falha; a próxima volta ao app tenta de novo.
    registro.update().catch(() => {})
  }
  doc.addEventListener('visibilitychange', procurar)
  return () => doc.removeEventListener('visibilitychange', procurar)
}
