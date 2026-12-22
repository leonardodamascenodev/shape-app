import { useState } from 'react'
import { Aviso, BotaoPrincipal } from '../../components/controles'
import { Tela } from '../../components/Tela'
import { salvarPerfil } from '../../db/acoes'
import type { DadosPerfil, Perfil } from '../../db/tipos'
import { proibido } from '../treino/exercicios'
import type { Treino } from '../treino/plano'
import { useAcao } from '../../lib/acao'
import type { PERGUNTAS } from '../onboarding/perguntas'
import { paraPerfil, rascunhoDe, validacao, type Rascunho } from '../onboarding/rascunho'

/** Só o campo editado muda: os outros passaram por arredondamento para caber na tela. */
function comResposta(perfil: Perfil, campo: keyof Rascunho, r: Rascunho): DadosPerfil {
  const chave = campo === 'altura' ? 'alturaCm' : (campo as keyof DadosPerfil)
  return { ...perfil, [chave]: paraPerfil(r)[chave] }
}

type Props = { perfil: Perfil; pesoKg: number; pergunta: (typeof PERGUNTAS)[number] }

/** As fichas editadas não seguem o perfil novo: a pessoa precisa saber quais, e o que conferir nelas. */
function FichasQueFicaram({ perfil, fichas }: { perfil: Perfil; fichas: Treino[] }) {
  return (
    <Tela titulo="Perfil salvo" voltar={{ href: '#/ajustes', nome: 'Ajustes' }}>
      <div role="status">
        <p className="mt-3 text-[17px] leading-snug">
          Você editou {fichas.length === 1 ? 'esta ficha, e ela ficou como estava' : 'estas fichas, e elas ficaram como estavam'}. As outras seguem o perfil novo.
        </p>
      </div>
      <ul className="mt-4 divide-y divide-linha rounded-[20px] bg-superficie px-5">
        {fichas.map((t) => {
          const evitar = t.itens.filter((i) => proibido(i.exercicio, perfil.limitacoes))
          return (
            <li key={t.id}>
              <a href={`#/treino/ficha/${t.id}`} className="block py-3 active:opacity-60">
                <span className="block text-[19px] font-semibold">{t.nome}</span>
                <span className="block text-[16px] leading-snug text-texto-2">
                  {evitar.length ? `Confira por causa da sua limitação: ${evitar.map((i) => i.nome).join(', ')}` : 'Abrir a ficha'}
                </span>
              </a>
            </li>
          )
        })}
      </ul>
      <BotaoPrincipal className="mt-6" onClick={() => void (window.location.hash = '#/ajustes')}>
        Entendi
      </BotaoPrincipal>
    </Tela>
  )
}

/** Uma pergunta do onboarding, já respondida. */
export function EditarPerfil({ perfil, pesoKg, pergunta }: Props) {
  const [r, setR] = useState(() => rascunhoDe(perfil, pesoKg))
  const [falta, setFalta] = useState<string | null>(null)
  const [ficaram, setFicaram] = useState<Treino[]>([])
  const { executar, erro, ocupado } = useAcao()
  const mensagem = falta ?? erro

  async function salvar() {
    const problema = validacao[pergunta.campo](r)
    setFalta(problema)
    if (problema) return
    let editadas: Treino[] = []
    const salvou = await executar(async () => {
      editadas = await salvarPerfil(comResposta(perfil, pergunta.campo, r))
    })
    if (!salvou) return
    if (editadas.length) setFicaram(editadas)
    else window.location.hash = '#/ajustes'
  }

  if (ficaram.length) return <FichasQueFicaram perfil={perfil} fichas={ficaram} />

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
