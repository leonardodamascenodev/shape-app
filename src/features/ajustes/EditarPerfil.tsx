import { useState } from 'react'
import { Aviso, BotaoPrincipal } from '../../components/controles'
import { Tela } from '../../components/Tela'
import { salvarPerfil } from '../../db/acoes'
import type { DadosPerfil, Perfil } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import type { PERGUNTAS } from '../onboarding/perguntas'
import { paraPerfil, rascunhoDe, validacao, type Rascunho } from '../onboarding/rascunho'

/** Só o campo editado muda: os outros passaram por arredondamento para caber na tela. */
function comResposta(perfil: Perfil, campo: keyof Rascunho, r: Rascunho): DadosPerfil {
  const chave = campo === 'altura' ? 'alturaCm' : (campo as keyof DadosPerfil)
  return { ...perfil, [chave]: paraPerfil(r)[chave] }
}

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
    if (!problema && (await executar(() => salvarPerfil(comResposta(perfil, pergunta.campo, r))))) window.location.hash = '#/ajustes'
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
