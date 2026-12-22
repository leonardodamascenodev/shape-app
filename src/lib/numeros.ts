/** Lê o que foi digitado no teclado do iPhone, com vírgula ou ponto. */
export function lerNumero(texto: string): number | null {
  const limpo = texto.trim().replace(',', '.')
  return /^\d+(\.\d+)?$/.test(limpo) ? Number(limpo) : null
}

export const formatar = (n: number): string => n.toLocaleString('pt-BR', { maximumFractionDigits: 1, useGrouping: 'always' })
