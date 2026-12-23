import { Heart } from 'lucide-react'
import { useState } from 'react'
import { Aviso, BotaoPrincipal, BotaoSecundario, BotaoTexto, Cartao } from '../../../components/controles'
import { Tela } from '../../../components/Tela'
import { apagarRegistro, comer, favoritar, naoGostar } from '../../../db/dieta'
import type { AlimentoProprio, Dieta, RefeicaoFeita } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { dataPorExtenso, type DataLocal } from '../../../lib/datas'
import { usePausa } from '../../../lib/pausa'
import { ingrediente, somar, type IngredienteId } from '../ingredientes'
import { macrosDaRefeicao, SLOTS, type Refeicao, type Slot } from '../semana'
import { PainelCasa } from './PainelCasa'
import { PainelDiferente } from './PainelDiferente'
import { PainelPanela } from './PainelPanela'
import { PainelTroca } from './PainelTroca'
import { ListaComida, ListaDeItens, Nota, Totais } from './partes'
import { horaCurta, horaDe } from './textos'

type Aberto = 'trocar' | 'diferente' | 'casa' | { panela: IngredienteId } | null
type Base = { data: DataLocal; hoje: DataLocal; dieta: Dieta; proprios: AlimentoProprio[] }

/** Tudo o que dá para fazer com uma refeição ainda não registrada. */
export function AcoesDaRefeicao({ data, hoje, dieta, proprios, refeicao, aoComer }: Base & { refeicao: Refeicao; aoComer?: () => void }) {
  const [aberto, setAberto] = useState<Aberto>(null)
  const { executar, ocupado, erro } = useAcao()
  const fechar = () => setAberto(null)
  const principal = SLOTS[refeicao.slot].tipo === 'principal'
  const deHoje = data === hoje
  const cru = refeicao.itens.find((i) => ingrediente(i.id).cru)
  const casa = deHoje && principal && (
    <BotaoSecundario className="w-full" onClick={() => setAberto('casa')}>
      Comer o que tem em casa
    </BotaoSecundario>
  )
  return (
    <div className="mt-4 space-y-2">
      {deHoje && dieta.cozinha === 'outra' && casa}
      {deHoje && (
        <BotaoPrincipal
          disabled={ocupado}
          onClick={() =>
            void executar(async () => {
              await comer(data, refeicao.slot)
              aoComer?.()
            })
          }
        >
          Comi
        </BotaoPrincipal>
      )}
      <div className="flex gap-2">
        <BotaoSecundario className="flex-1" onClick={() => setAberto('trocar')}>
          Trocar
        </BotaoSecundario>
        {deHoje && (
          <BotaoSecundario className="flex-1" onClick={() => setAberto('diferente')}>
            Comi diferente
          </BotaoSecundario>
        )}
      </div>
      {dieta.cozinha === 'eu' && casa}
      {cru && (
        <BotaoTexto className="w-full" onClick={() => setAberto({ panela: cru.id })}>
          {dieta.panelas[cru.id] ? `Medir outra panela de ${ingrediente(cru.id).curto}` : `Pesar ${ingrediente(cru.id).curto} já cozido`}
        </BotaoTexto>
      )}
      {erro && <Aviso>{erro}</Aviso>}
      {aberto === 'trocar' && <PainelTroca data={data} refeicao={refeicao} dieta={dieta} aoFechar={fechar} />}
      {aberto === 'casa' && <PainelCasa data={data} refeicao={refeicao} dieta={dieta} aoFechar={fechar} />}
      {aberto === 'diferente' && <PainelDiferente data={data} slot={refeicao.slot} titulo="O que você comeu?" base={{ plano: refeicao }} dieta={dieta} proprios={proprios} aoFechar={fechar} />}
      {aberto && typeof aberto === 'object' && <PainelPanela id={aberto.panela} dieta={dieta} aoFechar={fechar} />}
    </div>
  )
}

/** Uma refeição já registrada: dá para corrigir ou desfazer. */
export function Registrada({ data, dieta, proprios, feita, titulo }: Omit<Base, 'hoje'> & { feita: RefeicaoFeita; titulo?: string }) {
  const [corrigindo, setCorrigindo] = useState(false)
  const { executar, ocupado, erro } = useAcao()
  return (
    <Cartao aria-label={titulo ?? feita.nome}>
      <h2 className="text-[19px] leading-snug font-semibold">{titulo ?? feita.nome}</h2>
      <Totais m={somar(feita.itens)} />
      <div className="mt-2">
        <ListaComida itens={feita.itens} />
      </div>
      <div className="mt-2 flex justify-between">
        <BotaoTexto disabled={ocupado} onClick={() => void executar(() => apagarRegistro(feita.id))}>
          Desfazer
        </BotaoTexto>
        {feita.slot && <BotaoTexto onClick={() => setCorrigindo(true)}>Corrigir</BotaoTexto>}
      </div>
      {erro && <Aviso>{erro}</Aviso>}
      {corrigindo && <PainelDiferente data={data} slot={feita.slot} titulo="O que você comeu?" base={{ feita }} dieta={dieta} proprios={proprios} aoFechar={() => setCorrigindo(false)} />}
    </Cartao>
  )
}

export function TelaRefeicao({ slot, refeicao, feita, voltar, ...base }: Base & { slot: Slot; refeicao: Refeicao | undefined; feita: RefeicaoFeita | undefined; voltar: { href: string; nome: string } }) {
  const { executar, ocupado, erro } = useAcao()
  const { pausar, segurar } = usePausa()
  const { dieta, data, hoje } = base
  const favorita = !!refeicao && dieta.favoritas.includes(refeicao.prato)
  const fora = !!refeicao && dieta.naoGosto.includes(refeicao.prato)
  return (
    <Tela titulo={SLOTS[slot].nome} voltar={voltar}>
      <p className="mt-1 mb-5 text-[17px] text-texto-2">
        <span className="inline-block first-letter:uppercase">{data === hoje ? 'Hoje' : dataPorExtenso(data)}</span>, às {horaCurta(horaDe(dieta, slot))}
      </p>
      <div onClickCapture={segurar}>
        {feita ? (
          <Registrada {...base} feita={feita} />
        ) : refeicao ? (
          <Cartao aria-label={refeicao.nome}>
            <h2 className="text-[24px] leading-tight font-bold tracking-tight">{refeicao.nome}</h2>
            <Totais m={macrosDaRefeicao(refeicao)} />
            <div className="mt-3">
              <ListaDeItens itens={refeicao.itens} panelas={dieta.panelas} />
            </div>
            <AcoesDaRefeicao {...base} refeicao={refeicao} aoComer={pausar} />
          </Cartao>
        ) : (
          <Nota>Com as suas restrições, nenhuma receita do app serve para este horário. Em Dieta, use "Acrescentar comida" para registrar o que comer.</Nota>
        )}
      </div>
      {refeicao && !feita && (
        <>
          <h2 className="mt-8 mb-2 text-[22px] font-bold tracking-tight">Como fazer</h2>
          <ol className="list-decimal space-y-2 pl-6 text-[17px] leading-snug marker:font-semibold marker:text-texto-2">
            {refeicao.passos.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
          <div className="mt-7 flex gap-2">
            {!refeicao.prato.startsWith('marmita-') && <BotaoSecundario aria-pressed={favorita} className="flex flex-1 items-center justify-center gap-2" disabled={ocupado} onClick={() => void executar(() => favoritar(refeicao.prato, !favorita))}>
              <Heart aria-hidden size={20} className={favorita ? 'fill-acento text-acento' : ''} />
              Favorita
            </BotaoSecundario>}
            <BotaoSecundario aria-pressed={fora} className={`flex-1 ${fora ? 'ring-3 ring-acento ring-inset' : ''}`} disabled={ocupado} onClick={() => void executar(() => naoGostar(refeicao.prato, !fora))}>
              Não gosto
            </BotaoSecundario>
          </div>
          <div role="status">
            {favorita && <Nota>Vai aparecer mais nas próximas semanas.</Nota>}
            {fora && <Nota>Sai das próximas semanas. Para mudar esta, use Trocar.</Nota>}
          </div>
          {erro && <Aviso>{erro}</Aviso>}
        </>
      )}
    </Tela>
  )
}
