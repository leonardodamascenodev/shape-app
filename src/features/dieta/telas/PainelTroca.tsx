import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Aviso, BotaoSecundario, BotaoTexto } from '../../../components/controles'
import { Painel } from '../../../components/Painel'
import { banco } from '../../../db/banco'
import { trocarRefeicao, trocarUmAlimento } from '../../../db/dieta'
import type { Dieta } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { useHoje, type DataLocal } from '../../../lib/datas'
import { ingrediente, rotulo, type IngredienteId } from '../ingredientes'
import { marmitasPara } from '../marmita'
import type { Refeicao } from '../semana'
import { diferencaDe, opcoesDeAlimento, opcoesDeTroca, pratosPerto, trocarAlimento } from '../trocas'
import { ListaDeItens, Nota } from './partes'

const comSinal = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`)
const comparar = (nova: Refeicao, atual: Refeicao): string => {
  const { kcal, prot } = diferencaDe(nova, atual)
  if (Math.abs(kcal) < 25 && Math.abs(prot) < 3) return 'Mesma energia e proteína'
  return `${comSinal(kcal)} kcal, ${comSinal(prot)} g de proteína`
}

type Escolha = { nova: Refeicao; titulo: string; /** Prato comum no lugar da marmita, ou a volta: a semana continua igual. */ soUma?: boolean; gravar: (sempre: boolean) => Promise<void> }

const BOTAO = 'block min-h-14 w-full rounded-[20px] bg-superficie px-4 py-3 text-left ring-1 ring-linha transition-transform ring-inset active:scale-[0.98]'

export function PainelTroca({ data, refeicao, dieta, aoFechar }: { data: DataLocal; refeicao: Refeicao; dieta: Dieta; aoFechar: () => void }) {
  const [de, setDe] = useState<IngredienteId | null>(null)
  const [escolha, setEscolha] = useState<Escolha | null>(null)
  const { executar, ocupado, erro } = useAcao()
  const hoje = useHoje()
  const dias = useLiveQuery(() => banco.cardapio.toArray(), [])
  const refeicoes = useMemo(
    () => dias && opcoesDeTroca(refeicao, dieta, 10, pratosPerto(dias, data, refeicao.slot), dieta.modo === 'marmita' ? marmitasPara(dias.filter((d) => d.data >= hoje), data, refeicao.slot, dieta, hoje) : []),
    [refeicao, dieta, dias, data, hoje],
  )
  const trocaveis = refeicao.itens.filter((i) => opcoesDeAlimento(refeicao, i.id, dieta).length)

  const gravar = (sempre: boolean) =>
    void executar(() => escolha!.gravar(sempre)).then((ok) => ok && aoFechar())

  // Os pratos de perto chegam num instante: sem eles, a lista mudaria sob o dedo.
  if (!refeicoes) return null

  if (escolha) {
    return (
      <Painel key="confirmar" protegido titulo={escolha.titulo} aoFechar={aoFechar}>
        <p className="mb-2 text-[16px] text-texto-2">{comparar(escolha.nova, refeicao)}</p>
        <ListaDeItens itens={escolha.nova.itens} panelas={dieta.panelas} />
        {erro && <Aviso>{erro}</Aviso>}
        <div className="mt-5 flex gap-2">
          <BotaoSecundario className="flex-1" disabled={ocupado} onClick={() => gravar(false)}>
            Só desta vez
          </BotaoSecundario>
          {!escolha.soUma && (
            <BotaoSecundario className="flex-1" disabled={ocupado} onClick={() => gravar(true)}>
              Trocar sempre
            </BotaoSecundario>
          )}
        </div>
        {refeicao.marmita && !escolha.soUma && <Nota>"Trocar sempre" muda todas as marmitas que ainda não foram cozinhadas.</Nota>}
        <BotaoTexto className="mt-2 w-full" onClick={() => setEscolha(null)}>
          Ver outras opções
        </BotaoTexto>
      </Painel>
    )
  }

  if (de) {
    return (
      <Painel key="alimento" protegido titulo={`No lugar de ${ingrediente(de).curto}`} aoFechar={aoFechar}>
        <div className="space-y-2">
          {opcoesDeAlimento(refeicao, de, dieta).map((para) => {
            const nova = trocarAlimento(refeicao, de, para, dieta.modo === 'marmita')
            const g = nova.itens.find((i) => i.id === para)!.g
            return (
              <button key={para} type="button" className={BOTAO} onClick={() => setEscolha({ nova, titulo: nova.nome, gravar: (sempre) => trocarUmAlimento(data, refeicao.slot, de, para, sempre) })}>
                <span className="block text-[18px] font-semibold">
                  {rotulo(para)}, {g} {ingrediente(para).ml ? 'ml' : 'g'}
                </span>
                <span className="block text-[15px] text-texto-2">{comparar(nova, refeicao)}</span>
              </button>
            )
          })}
        </div>
        <BotaoTexto className="mt-2 w-full" onClick={() => setDe(null)}>
          Voltar
        </BotaoTexto>
      </Painel>
    )
  }

  return (
    <Painel protegido titulo="Trocar" aoFechar={aoFechar}>
      <h3 className="mb-2 text-[17px] font-semibold text-texto-2">Outra refeição</h3>
      {refeicoes.length ? (
        <div className="space-y-2">
          {refeicoes.map((nova) => (
            <button key={nova.prato} type="button" className={BOTAO} onClick={() => setEscolha({ nova, titulo: nova.nome, soUma: !!refeicao.marmita !== !!nova.marmita, gravar: (sempre) => trocarRefeicao(data, refeicao.slot, nova.prato, sempre) })}>
              <span className="block text-[18px] leading-snug font-semibold">{nova.nome}</span>
              <span className="block text-[15px] text-texto-2">{comparar(nova, refeicao)}</span>
            </button>
          ))}
        </div>
      ) : (
        <Nota>Com as suas restrições, não há outra refeição para este horário.</Nota>
      )}
      {trocaveis.length > 0 && (
        <>
          <h3 className="mt-6 mb-2 text-[17px] font-semibold text-texto-2">Só um alimento</h3>
          <div className="flex flex-wrap gap-2">
            {trocaveis.map((i) => (
              <BotaoSecundario key={i.id} onClick={() => setDe(i.id)}>
                {rotulo(i.id)}
              </BotaoSecundario>
            ))}
          </div>
        </>
      )}
    </Painel>
  )
}
