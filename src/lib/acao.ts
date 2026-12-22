import { useCallback, useRef, useState } from 'react'
import { ErroRegistro } from '../db/acoes'
import { ErroBackup } from '../db/backup'

const mensagem = (erro: unknown): string =>
  erro instanceof ErroRegistro || erro instanceof ErroBackup
    ? erro.message
    : 'Não consegui salvar. Confira se o iPhone tem espaço livre e tente de novo.'

/** Roda uma gravação por vez. Devolve true só quando ela terminou de verdade. */
export function useAcao() {
  const rodando = useRef(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const executar = useCallback(async (acao: () => Promise<void>): Promise<boolean> => {
    if (rodando.current) return false
    rodando.current = true
    setOcupado(true)
    setErro(null)
    try {
      await acao()
      return true
    } catch (e) {
      setErro(mensagem(e))
      return false
    } finally {
      rodando.current = false
      setOcupado(false)
    }
  }, [])

  return { executar, ocupado, erro }
}
