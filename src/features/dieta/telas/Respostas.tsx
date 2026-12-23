import { useState } from 'react'
import { Aviso, BotaoSecundario, BotaoTexto } from '../../../components/controles'
import { Painel } from '../../../components/Painel'
import { Tela } from '../../../components/Tela'
import { desfazerTrocas, favoritar, naoGostar } from '../../../db/dieta'
import type { AlimentoProprio, Dieta } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { cabe, rotulo } from '../ingredientes'
import { permitido } from '../marcas'
import { idDaMarmita, PARTES, prepararPrato, PRATO } from '../pratos'
import { NovoAlimento } from './NovoAlimento'
import { Linha, Lista, Nota, Subtitulo } from './partes'
import { perguntasDe } from './Perguntas'

/** Vazio quando as restrições de agora não deixam o prato aparecer. */
const nomeDoPrato = (id: string, dieta: Dieta): string => {
  const prato = PRATO.get(id)
  const proteina = id.startsWith('marmita-') && PARTES.proteina.find((x) => idDaMarmita(x) === id)
  if (proteina) return cabe(proteina, dieta) ? `Marmita de ${rotulo(proteina).toLowerCase()}` : ''
  return (prato && prepararPrato(prato, dieta)?.nome) ?? ''
}

export function Respostas({ dieta, proprios }: { dieta: Dieta; proprios: AlimentoProprio[] }) {
  const [corrigindo, setCorrigindo] = useState<AlimentoProprio | null>(null)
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
          {perguntasDe(dieta).map((p) => (
            <Linha key={p.campo} href={`#/dieta/respostas/${p.campo}`} detalhe={p.resumo(dieta)}>
              {p.nome}
            </Linha>
          ))}
        </Lista>
      </div>
      <Nota>Mudou uma resposta que afeta a comida, o cardápio de hoje em diante é refeito na hora. O que você já registrou fica{dieta.modo === 'marmita' && ', e as marmitas guardadas também'}.</Nota>
      {pratos('Favoritas', dieta.favoritas, (id) => favoritar(id, false))}
      {pratos('Não gosto', dieta.naoGosto, (id) => naoGostar(id, false))}
      {proprios.length > 0 && (
        <>
          <Subtitulo>Alimentos que você criou</Subtitulo>
          <ul className="divide-y divide-linha rounded-[20px] bg-superficie pr-2 pl-5">
            {proprios.map((a) => (
              <li key={a.id} className="flex min-h-14 items-center justify-between gap-3 py-1">
                <span className="text-[17px] leading-snug">
                  {a.nome}
                  {!permitido(a.marcas, dieta.restricoes) && <span className="block text-[15px] text-texto-2">{a.marcas ? 'Contém algo das suas restrições' : 'Falta conferir os ingredientes'}</span>}
                </span>
                <BotaoTexto aria-label={`Corrigir ${a.nome}`} onClick={() => setCorrigindo(a)}>
                  Corrigir
                </BotaoTexto>
              </li>
            ))}
          </ul>
          <Nota>Corrigir ou apagar não muda o que você já registrou.</Nota>
        </>
      )}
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
      {corrigindo && (
        <Painel protegido titulo="Corrigir alimento" aoFechar={() => setCorrigindo(null)}>
          <NovoAlimento alimento={corrigindo} aoSalvar={() => setCorrigindo(null)} aoVoltar={() => setCorrigindo(null)} />
        </Painel>
      )}
    </Tela>
  )
}
