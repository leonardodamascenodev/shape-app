import { useState, type ReactNode } from 'react'
import { ComoInstalar } from './ComoInstalar'

const CHAVE = 'shape:continuar-no-navegador'

// O armazenamento pode estar bloqueado; nesse caso a escolha vale só até fechar a página.
function jaEscolheu(): boolean {
  try {
    return localStorage.getItem(CHAVE) === '1'
  } catch {
    return false
  }
}

function lembrarEscolha() {
  try {
    localStorage.setItem(CHAVE, '1')
  } catch {
    // ver jaEscolheu
  }
}

/** Fora do ícone, ensina a instalar antes de mostrar o app. */
export function PortaInstalacao({ instalado, children }: { instalado: boolean; children: ReactNode }) {
  const [liberado, setLiberado] = useState(() => instalado || jaEscolheu())
  if (liberado) return children
  return (
    <ComoInstalar
      aoContinuar={() => {
        lembrarEscolha()
        setLiberado(true)
      }}
    />
  )
}
