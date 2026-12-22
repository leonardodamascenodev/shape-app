import { useState } from 'react'
import { Aviso, BotaoPrincipal } from '../../components/controles'
import { Tela } from '../../components/Tela'
import { salvarPerfil } from '../../db/acoes'
import type { Perfil } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import type { PERGUNTAS } from '../onboarding/perguntas'
import { paraPerfil, rascunhoDe, validacao } from '../onboarding/rascunho'

type Props = { perfil: Perfil; pesoKg: number; pergunta: (typeof PERGUNTAS)[number] }

/** Uma pergunta do onboarding, já respondida. */
export function EditarPerfil({ perfil, pesoKg, pergunta }: Props) {
  const [r, setR] = useState(() => rascunhoDe(perfil, pesoKg))
  const [falta, setFalta] = useState<string | null>(null)
  const { executar, erro, ocupado } = useAcao()
  const mensagem = falta ?? erro

  async function salvar() {
    const problema = validacao[pergunta.campo](r)
    setFalta(problema)
    if (!problema && (await executar(() => salvarPerfil(paraPerfil(r))))) window.location.hash = '#/ajustes'
  }

  return (
    <Tela titulo={pergunta.nome} voltar={{ href: '#/ajustes', nome: 'Ajustes' }}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void salvar()
        }}
      >
        {pergunta.ajuda && <p className="mt-2 text-[17px] leading-snug text-texto-2">{pergunta.ajuda}</p>}
        <div className="mt-7 mb-8">
          <pergunta.Resposta r={r} mudar={(parte) => setR((atual) => ({ ...atual, ...parte }))} />
        </div>
        {mensagem && (
          <div className="mb-3">
            <Aviso>{mensagem}</Aviso>
          </div>
        )}
        <BotaoPrincipal type="submit" disabled={ocupado}>
          Salvar
        </BotaoPrincipal>
      </form>
    </Tela>
  )
}
