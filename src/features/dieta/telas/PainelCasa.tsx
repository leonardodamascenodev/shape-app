import { useMemo, useState } from 'react'
import { Aviso, BotaoPrincipal, BotaoSecundario } from '../../../components/controles'
import { Painel } from '../../../components/Painel'
import { itensDoPlano, registrarComida } from '../../../db/dieta'
import type { Dieta } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import type { DataLocal } from '../../../lib/datas'
import { daCasa, montarPrato } from '../casa'
import { ingrediente, medidaCaseira, rotulo, somar, type IngredienteId } from '../ingredientes'
import { macrosDaRefeicao, type Refeicao } from '../semana'
import { PainelPanela } from './PainelPanela'
import { Ficha, ListaDeItens, Nota, Totais } from './partes'

const GRUPOS: { nome: string; grupos: string[] }[] = [
  { nome: 'Arroz, massa e raízes', grupos: ['amido'] },
  { nome: 'Feijões', grupos: ['feijao'] },
  { nome: 'Carnes, ovos e queijo', grupos: ['proteina', 'queijo'] },
  { nome: 'Legumes e verduras', grupos: ['legume', 'folha'] },
]

/** Marca o que há na panela; o app diz quanto pôr no prato para fechar a refeição. */
export function PainelCasa({ data, refeicao, dieta, aoFechar }: { data: DataLocal; refeicao: Refeicao; dieta: Dieta; aoFechar: () => void }) {
  const [ids, setIds] = useState<IngredienteId[]>([])
  const [comComplemento, setCom] = useState(false)
  const [medindo, setMedindo] = useState<IngredienteId | null>(null)
  const { executar, ocupado, erro } = useAcao()
  const podem = daCasa(dieta)
  const prato = useMemo(() => montarPrato(ids, macrosDaRefeicao(refeicao), dieta), [ids, refeicao, dieta])
  const { complemento } = prato ?? {}
  const itens = (comComplemento && complemento?.itens) || prato?.itens || []
  const cru = itens.find((i) => ingrediente(i.id).cru)

  if (medindo) return <PainelPanela id={medindo} dieta={dieta} aoFechar={() => setMedindo(null)} />

  const extra = complemento?.itens.find((i) => i.id === complemento.id)
  return (
    <Painel protegido titulo="O que tem em casa?" aoFechar={aoFechar}>
      <div className="space-y-5">
        {GRUPOS.map(({ nome, grupos }) => {
          const lista = podem.filter((id) => grupos.includes(ingrediente(id).grupo))
          return (
            lista.length > 0 && (
              <section key={nome}>
                <h3 className="mb-2 text-[17px] font-semibold text-texto-2">{nome}</h3>
                <div className="flex flex-wrap gap-2">
                  {lista.map((id) => (
                    <Ficha key={id} ativa={ids.includes(id)} aoTocar={() => { setCom(false); setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]) }}>
                      {rotulo(id)}
                    </Ficha>
                  ))}
                </div>
              </section>
            )
          )
        })}
      </div>
      {prato && (
        <section aria-label="Quanto pôr no prato" className="mt-6 rounded-[20px] bg-superficie p-4 ring-1 ring-linha ring-inset">
          <h3 className="text-[19px] font-semibold">Ponha no prato</h3>
          <ListaDeItens itens={itens} panelas={dieta.panelas} />
          <Totais m={somar(itens)} />
          {cru && (
            <BotaoSecundario className="mt-3 w-full" onClick={() => setMedindo(cru.id)}>
              Pesar {ingrediente(cru.id).curto} já cozido
            </BotaoSecundario>
          )}
          {complemento && extra && !comComplemento && (
            <div className="mt-3">
              <p className="text-[16px] leading-snug">
                Faltam {Math.abs(prato.falta.prot)} g de proteína. {rotulo(complemento.id)} resolve: {medidaCaseira(extra.id, extra.g) || `${extra.g} g`}.
              </p>
              <BotaoSecundario className="mt-2 w-full" onClick={() => setCom(true)}>
                Juntar {ingrediente(complemento.id).curto}
              </BotaoSecundario>
            </div>
          )}
          {!complemento && prato.falta.prot < -8 && <Nota>Fica com {Math.abs(prato.falta.prot)} g de proteína a menos que a refeição do cardápio.</Nota>}
          {prato.falta.kcal < -80 && !comComplemento && <Nota>Só com isso, faltam {Math.abs(prato.falta.kcal)} kcal. Marque mais alguma coisa, se houver.</Nota>}
        </section>
      )}
      {erro && <Aviso>{erro}</Aviso>}
      <BotaoPrincipal
        disabled={ocupado || !prato}
        className="mt-5 disabled:opacity-50"
        onClick={() => void executar(() => registrarComida(data, refeicao.slot, { nome: 'Comida de casa', origem: 'casa', itens: itensDoPlano({ itens }) })).then((ok) => ok && aoFechar())}
      >
        Comi isso
      </BotaoPrincipal>
    </Painel>
  )
}
