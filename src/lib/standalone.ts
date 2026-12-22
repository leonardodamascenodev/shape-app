/** true quando o app foi aberto pelo ícone, e não numa aba do navegador. */
export function estaInstalado(janela: Window = window): boolean {
  // navigator.standalone só existe no Safari do iOS.
  const { standalone } = janela.navigator as Navigator & { standalone?: boolean }
  return standalone === true || janela.matchMedia('(display-mode: standalone)').matches
}
