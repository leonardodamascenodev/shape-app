import { Check, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { BotaoSecundario, BotaoTexto, Cartao } from '../../../components/controles'
import { Tela } from '../../../components/Tela'
import { dispensarMarmita, metasVigentes } from '../../../db/dieta'
import type { Perfil } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { useMinuto } from '../../../lib/relogio'
import { dataPorExtenso } from '../../../lib/datas'
import { formatar } from '../../../lib/numeros'
import { usePausa } from '../../../lib/pausa'
import { somar } from '../ingredientes'
import { semMarmita } from '../marmita'
import { preparosAbertos } from '../preparo'
import { macrosDaRefeicao, SLOTS } from '../semana'
import { AvisoVetadas, ondeEstao } from './DiaDeCozinhar'
import { PainelDiferente } from './PainelDiferente'
import { kcal, Linha, Lista, ListaDeItens, Nota, Subtitulo, Totais } from './partes'
import { AcoesDaRefeicao, Registrada } from './Refeicao'
import { avisoDoDia, B12, horaCurta, horaDe, LEIA_O_ROTULO, proxima, SUGESTAO, temAlergia } from './textos'
import type { Cardapio } from './useCardapio'

function Medidor({ nome, tem, meta, unidade }: { nome: string; tem: number; meta: number; unidade: string }) {
  return (
    <div className="flex-1">
      <p className="text-[15px] text-texto-2">{nome}</p>
      <p className="text-[28px] leading-tight font-bold tracking-tight tabular-nums">
        {formatar(Math.round(tem))}
        <span className="text-[16px] font-medium tracking-normal text-texto-2">
          {' '}
          de {formatar(meta)} {unidade}
        </span>
      </p>
      <div aria-hidden className="mt-1 h-1.5 overflow-hidden rounded-full bg-controle">
        <div className="h-full rounded-full bg-acento" style={{ width: `${Math.min(100, (tem / meta) * 100)}%` }} />
      </div>
    </div>
  )
}

/** Quem já tinha uma semana decide se quer trocar: o app não troca sozinho. */
function OfertaMarmita() {
  const { executar, ocupado } = useAcao()
  return (
    <Cartao aria-label="Modo Marmita" className="mt-5">
      <h2 className="text-[21px] leading-tight font-bold tracking-tight">Quer cozinhar menos?</h2>
      <p className="mt-1 text-[17px] leading-snug text-texto-2">No modo Marmita, os potes são todos iguais e saem em um ou dois dias de cozinha. Sua semana só muda se você quiser.</p>
      <a href="#/dieta/respostas/marmita" className="mt-4 flex min-h-12 items-center justify-center rounded-xl bg-controle px-4 text-[17px] font-semibold active:scale-95">
        Mudar para Marmita
      </a>
      <BotaoTexto className="mt-1 w-full" disabled={ocupado} onClick={() => void executar(dispensarMarmita)}>
        Agora não
      </BotaoTexto>
    </Cartao>
  )
}

export function Dia({ perfil, cardapio }: { perfil: Perfil; cardapio: Cardapio & { dieta: NonNullable<Cardapio['dieta']> } }) {
  const { hoje, dieta, dias, feitas, proprios, erro, passados, guardadas } = cardapio
  const [extra, setExtra] = useState(false)
  const { pausar, segurar } = usePausa()
  const agora = useMinuto()
  const metas = metasVigentes(perfil, dieta)
  const dia = dias[0]?.data === hoje ? dias[0] : undefined
  const vez = dia && proxima(dia.refeicoes, dieta, feitas, new Date(agora))
  const comido = somar(feitas.flatMap((f) => f.itens))
  const aviso = dia ? avisoDoDia(dia, dieta) : ''
  const marmita = dieta.modo === 'marmita' && !semMarmita(dias)
  const prontas = guardadas.geladeira + guardadas.freezer
  const proximo = marmita ? preparosAbertos([...passados, ...dias], hoje, dieta, feitas)[0] : undefined
  const quando = proximo && (proximo.dia <= hoje ? 'Hoje' : dataPorExtenso(proximo.dia).split(',')[0]!)
  const base = { data: hoje, hoje, dieta, proprios }
  return (
    <Tela titulo="Dieta">
      <p className="mt-1 text-[17px] text-texto-2 first-letter:uppercase">{dataPorExtenso(hoje)}</p>
      <div onClickCapture={segurar}>
        <section aria-label="Total de hoje" className="mt-5">
          <div className="flex gap-6">
            <Medidor nome="Calorias" tem={comido.kcal} meta={metas.kcal} unidade="kcal" />
            <Medidor nome="Proteína" tem={comido.prot} meta={metas.proteina} unidade="g" />
          </div>
          <p className="mt-2 text-[15px] text-texto-2">{feitas.length ? 'Soma só o que você marcou.' : 'Sem registro ainda.'}</p>
        </section>

        <AvisoVetadas dieta={dieta} />
        {!dia && <Nota>{erro ? 'Não consegui montar o cardápio. Feche e abra o Shape.' : 'Montando seu cardápio…'}</Nota>}
        {vez && (
          <Cartao aria-label="Próxima refeição" className="mt-5">
            <p className="text-[16px] font-medium text-texto-2">
              {SLOTS[vez.slot].nome}, às {horaCurta(horaDe(dieta, vez.slot))}
            </p>
            <a href={`#/dieta/refeicao/${hoje}/${vez.slot}`} className="flex items-start gap-2 active:opacity-60">
              <h2 className="flex-1 text-[24px] leading-tight font-bold tracking-tight">{vez.nome}</h2>
              <ChevronRight aria-hidden size={24} className="mt-1 shrink-0 text-texto-2" />
            </a>
            <Totais m={macrosDaRefeicao(vez)} />
            <div className="mt-2">
              <ListaDeItens itens={vez.itens} panelas={dieta.panelas} />
            </div>
            <AcoesDaRefeicao key={vez.slot} {...base} refeicao={vez} aoComer={pausar} />
          </Cartao>
        )}

        {prontas > 0 && (
          <Cartao aria-label="Marmitas" className="mt-3 py-4">
            <p className="text-[19px] font-semibold">
              {prontas === 1 ? 'Resta 1 marmita' : `Restam ${prontas} marmitas`}
            </p>
            <p className="text-[16px] leading-snug text-texto-2">{ondeEstao(guardadas)}</p>
          </Cartao>
        )}

        {dia && (
          <>
            <Subtitulo>O dia todo</Subtitulo>
            <ul aria-label="Refeições de hoje" className="overflow-hidden rounded-[20px] bg-superficie">
              {dia.refeicoes.map((r) => {
                const feita = feitas.find((f) => f.slot === r.slot)
                return (
                  <li key={r.slot} className="border-linha not-last:border-b">
                    <a href={`#/dieta/refeicao/${hoje}/${r.slot}`} className="flex min-h-16 items-center gap-3 py-2 pr-3 pl-5 active:bg-controle">
                      <span className="flex-1">
                        <span className="block text-[15px] text-texto-2">
                          {SLOTS[r.slot].nome}, {horaCurta(horaDe(dieta, r.slot))}
                        </span>
                        <span className="block text-[17px] leading-snug font-semibold">{feita?.nome ?? r.nome}</span>
                      </span>
                      {feita ? (
                        <span className="flex items-center gap-1 text-[16px] font-semibold text-certo">
                          <Check aria-hidden size={20} strokeWidth={3} /> Comi
                        </span>
                      ) : (
                        <span className="text-[15px] text-texto-2 tabular-nums">{kcal(macrosDaRefeicao(r).kcal)}</span>
                      )}
                      <ChevronRight aria-hidden size={20} className="shrink-0 text-texto-2" />
                    </a>
                  </li>
                )
              })}
              {dia.semOpcao.map((s) => (
                <Linha key={s} href={`#/dieta/refeicao/${hoje}/${s}`} detalhe="Sem opção com as suas restrições">
                  {SLOTS[s].nome}
                </Linha>
              ))}
            </ul>
          </>
        )}
        {feitas
          .filter((f) => !f.slot || !dia?.refeicoes.some((r) => r.slot === f.slot))
          .map((f) => (
            <div key={f.id} className="mt-3">
              <Registrada {...base} feita={f} />
            </div>
          ))}
        <BotaoSecundario className="mt-3 w-full" onClick={() => setExtra(true)}>
          Acrescentar comida
        </BotaoSecundario>
      </div>

      {aviso && (
        <p role="status" className="mt-5 text-[16px] leading-snug">
          {aviso}{' '}
          <a href={dieta.quantas < 5 ? '#/dieta/respostas/refeicoes' : '#/dieta/semana'} className="font-medium text-acento-texto">
            {dieta.quantas < 5 ? 'Mudar o número de refeições' : 'Ver a semana ou montar outra'}
          </a>
        </p>
      )}
      {dieta.modo !== 'marmita' && !dieta.dispensouMarmita && <OfertaMarmita />}
      <Subtitulo>Sua semana</Subtitulo>
      <Lista>
        <Linha href="#/dieta/cozinhar" detalhe={quando && <span className="inline-block first-letter:uppercase">{quando}</span>}>
          {marmita ? 'Dia de cozinhar' : 'O que cozinhar'}
        </Linha>
        <Linha href="#/dieta/semana">Cardápio da semana</Linha>
        <Linha href="#/dieta/respostas">Respostas</Linha>
        <Linha href="#/dieta/numeros">Por que esses números?</Linha>
      </Lista>
      {dieta.restricoes.includes('vegana') && <Nota>{B12}</Nota>}
      {temAlergia(dieta) && <Nota>{LEIA_O_ROTULO}</Nota>}
      <Nota>{SUGESTAO}</Nota>
      {extra && <PainelDiferente data={hoje} slot={null} titulo="Acrescentar comida" base={{}} dieta={dieta} proprios={proprios} aoFechar={() => setExtra(false)} />}
    </Tela>
  )
}
