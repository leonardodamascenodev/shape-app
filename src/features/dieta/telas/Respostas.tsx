import { Aviso, BotaoSecundario, BotaoTexto } from '../../../components/controles'
import { Tela } from '../../../components/Tela'
import { desfazerTrocas, favoritar, naoGostar } from '../../../db/dieta'
import type { Dieta } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { prepararPrato, PRATO } from '../pratos'
import { Linha, Lista, Nota, Subtitulo } from './partes'
import { PERGUNTAS_DIETA } from './Perguntas'

/** Vazio quando as restrições de agora não deixam o prato aparecer. */
const nomeDoPrato = (id: string, dieta: Dieta): string => {
  const prato = PRATO.get(id)
  return (prato && prepararPrato(prato, dieta)?.nome) ?? ''
}

export function Respostas({ dieta }: { dieta: Dieta }) {
  const { executar, ocupado, erro } = useAcao()
  const trocas = Object.keys(dieta.trocasDeAlimento).length + Object.keys(dieta.trocasDeRefeicao).length
  const pratos = (titulo: string, ids: string[], tirar: (id: string) => Promise<void>) => {
    const visiveis = ids.map((id) => ({ id, nome: nomeDoPrato(id, dieta) })).filter((x) => x.nome)
    return (
      visiveis.length > 0 && (
        <>
          <Subtitulo>{titulo}</Subtitulo>
          <ul className="divide-y divide-linha rounded-[20px] bg-superficie pr-2 pl-5">
            {visiveis.map(({ id, nome }) => (
              <li key={id} className="flex min-h-14 items-center justify-between gap-3 py-1">
                <span className="text-[17px] leading-snug">{nome}</span>
                <BotaoTexto aria-label={`Tirar ${nome}`} disabled={ocupado} onClick={() => void executar(() => tirar(id))}>
                  Tirar
                </BotaoTexto>
              </li>
            ))}
          </ul>
        </>
      )
    )
  }
  return (
    <Tela titulo="Respostas" voltar={{ href: '#/dieta', nome: 'Dieta' }}>
      <div className="mt-5">
        <Lista>
          {PERGUNTAS_DIETA.map((p) => (
            <Linha key={p.campo} href={`#/dieta/respostas/${p.campo}`} detalhe={p.resumo(dieta)}>
              {p.nome}
            </Linha>
          ))}
        </Lista>
      </div>
      <Nota>Mudou uma resposta que afeta a comida, o cardápio de hoje em diante é refeito na hora. O que você já registrou fica.</Nota>
      {pratos('Favoritas', dieta.favoritas, (id) => favoritar(id, false))}
      {pratos('Não gosto', dieta.naoGosto, (id) => naoGostar(id, false))}
      {trocas > 0 && (
        <>
          <Subtitulo>Trocas que valem sempre</Subtitulo>
          <BotaoSecundario className="w-full" disabled={ocupado} onClick={() => void executar(desfazerTrocas)}>
            {trocas === 1 ? 'Desfazer a troca' : `Desfazer as ${trocas} trocas`}
          </BotaoSecundario>
          <Nota>Vale para as próximas semanas.</Nota>
        </>
      )}
      {erro && <Aviso>{erro}</Aviso>}
    </Tela>
  )
}
