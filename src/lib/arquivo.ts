function baixar(arquivo: File) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(arquivo)
  link.href = url
  link.download = arquivo.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** Chamar direto no toque: o Safari recusa `share` se houver espera antes dele. */
export async function enviarArquivo(arquivo: File): Promise<'enviado' | 'baixado' | 'cancelado'> {
  const dados = { files: [arquivo] }
  if (navigator.canShare?.(dados)) {
    try {
      await navigator.share(dados)
      return 'enviado'
    } catch (erro) {
      if (erro instanceof DOMException && erro.name === 'AbortError') return 'cancelado'
    }
  }
  baixar(arquivo)
  return 'baixado'
}
