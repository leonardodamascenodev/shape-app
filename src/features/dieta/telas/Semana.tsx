import type { ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Aviso, BotaoSecundario, BotaoTexto, Cartao } from '../../../components/controles'
import { Tela } from '../../../components/Tela'
import { banco } from '../../../db/banco'
import { comer, outraSemana } from '../../../db/dieta'
import type { AlimentoProprio, Dieta, RefeicaoFeita } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { dataPorExtenso, somarDias, type DataLocal } from '../../../lib/datas'
import { cozinhar, type Panela, type Uso } from '../cozinhar'
import { ingrediente, medidaCaseira, somar } from '../ingredientes'
import { macrosDoDia, SLOTS, type DiaPlano } from '../semana'
import { PainelDiferente } from './PainelDiferente'
import { kcal, Linha, Lista, Nota, Subtitulo, Totais } from './partes'
import { Registrada } from './Refeicao'
import { MODOS } from './Perguntas'
import { avisoDoDia } from './textos'

const VOLTAR = { href: '#/dieta', nome: 'Dieta' }
export const nomeDoDia = (data: DataLocal, hoje: DataLocal) => {
  if (data === hoje) return 'Hoje'
  if (data === somarDias(hoje, 1)) return 'Amanhã'
  const nome = dataPorExtenso(data)
  return nome.charAt(0).toUpperCase() + nome.slice(1)
}

export function Semana({ dieta, dias, hoje }: { dieta: Dieta; dias: DiaPlano[]; hoje: DataLocal }) {
  const { executar, ocupado, erro } = useAcao()
  const passados = useLiveQuery(() => banco.refeicoes.where('data').between(somarDias(hoje, -7), hoje).toArray(), [hoje])
  const marmita = dieta.modo === 'marmita'
  // No modo Marmita a semana que vem chega antes: aqui, só os próximos 7 dias.
  const visiveis = marmita ? dias.slice(0, 7) : dias
  const potes = [...new Map(visiveis.flatMap((d) => d.refeicoes.filter((r) => r.marmita)).map((r) => [r.itens.map((i) => i.id + i.g).join(), r])).values()]
  const receitas = [...new Set(potes.map((r) => r.itens.map((i) => i.g).join()))].map((g) => potes.filter((r) => r.itens.map((i) => i.g).join() === g))
  return (
    <Tela titulo="Cardápio da semana" voltar={VOLTAR}>
      {receitas.length > 0 && (
        <Cartao aria-label="Todas as marmitas" className="mt-5">
          <h2 className="text-[19px] font-semibold">{receitas.length === 1 ? 'Todas as marmitas têm' : 'Cada marmita tem'}</h2>
          {receitas.map((iguais, n) => (
            <p key={n} className="mt-1 text-[17px] leading-snug">
              {n > 0 && 'As próximas: '}
              {emLista(iguais[0]!.itens.map((i, m) => `${i.g} g de ${[...new Set(iguais.map((r) => ingrediente(r.itens[m]!.id).curto))].join(' ou ')}`))}.
            </p>
          ))}
        </Cartao>
      )}
      {visiveis.map((d) => (
        <section key={d.data} aria-label={nomeDoDia(d.data, hoje)}>
          <Subtitulo>{nomeDoDia(d.data, hoje)}</Subtitulo>
          <Lista>
            {d.refeicoes.map((r) => (
              <Linha key={r.slot} href={`#/dieta/refeicao/${d.data}/${r.slot}`}>
                <span className="block text-[15px] font-normal text-texto-2">{SLOTS[r.slot].nome}</span>
                {r.nome}
              </Linha>
            ))}
          </Lista>
          <div className="mt-2 pl-5">
            <Totais m={macrosDoDia(d)} />
            {avisoDoDia(d, dieta) && <p className="mt-1 text-[16px] leading-snug">{avisoDoDia(d, dieta)}</p>}
          </div>
        </section>
      ))}
      <BotaoSecundario className="mt-8 w-full" disabled={ocupado} onClick={() => void executar(outraSemana)}>
        {potes.length > 0 ? 'Trocar café, lanche e ceia' : 'Montar outra semana'}
      </BotaoSecundario>
      <Nota>{potes.length > 0 ? 'As marmitas e o dia de hoje ficam como estão.' : 'O dia de hoje fica como está. As trocas que valem só um dia se perdem.'}</Nota>
      {erro && <Aviso>{erro}</Aviso>}
      <Nota>
        Modo {MODOS[dieta.modo].nome.toLowerCase()}.{' '}
        {marmita && (
          <>
            <a href="#/dieta/respostas/marmita" className="font-medium text-acento-texto">
              Mudar as marmitas
            </a>
            .{' '}
          </>
        )}
        Para mudar o modo, abra{' '}
        <a href="#/dieta/respostas/modo" className="font-medium text-acento-texto">
          Modo da semana
        </a>
        .
      </Nota>
      {passados && (
        <>
          <Subtitulo>Dias anteriores</Subtitulo>
          <Lista>
            {Array.from({ length: 7 }, (_, i) => somarDias(hoje, -1 - i)).map((data) => {
              const itens = passados.filter((f) => f.data === data).flatMap((f) => f.itens)
              return (
                <Linha key={data} href={`#/dieta/dia/${data}`} detalhe={itens.length ? kcal(somar(itens).kcal) : 'Sem registro'}>
                  <span className="inline-block first-letter:uppercase">{dataPorExtenso(data)}</span>
                </Linha>
              )
            })}
          </Lista>
        </>
      )}
    </Tela>
  )
}

/** Um dia que passou: o que foi registrado, e espaço para o que ficou de fora. */
export function DiaPassado({ data, hoje, plano, dieta, proprios }: { data: DataLocal; hoje: DataLocal; plano: DiaPlano | undefined; dieta: Dieta; proprios: AlimentoProprio[] }) {
  const [extra, setExtra] = useState(false)
  const { executar, ocupado, erro } = useAcao()
  const feitas = useLiveQuery(() => banco.refeicoes.where('data').equals(data).sortBy('em'), [data])
  if (!feitas) return null
  // A ceia depois da meia-noite, ou o que ficou sem marcar ontem.
  const faltam = data === somarDias(hoje, -1) ? (plano?.refeicoes ?? []).filter((r) => !feitas.some((f) => f.slot === r.slot)) : []
  const nome = (f: RefeicaoFeita) => (f.slot ? `${SLOTS[f.slot].nome}: ${f.nome}` : f.nome)
  return (
    <Tela titulo={dataPorExtenso(data).split(',')[0]!.replace(/^./, (x) => x.toUpperCase())} voltar={{ href: '#/dieta/semana', nome: 'Semana' }}>
      <p className="mt-1 mb-5 text-[17px] text-texto-2">{dataPorExtenso(data).split(', ')[1]}</p>
      {feitas.length ? <Totais m={somar(feitas.flatMap((f) => f.itens))} /> : <p className="text-[17px]">Sem registro neste dia.</p>}
      <div className="mt-4 space-y-3">
        {feitas.map((f) => (
          <Registrada key={f.id} data={data} dieta={dieta} proprios={proprios} feita={f} titulo={nome(f)} />
        ))}
      </div>
      {faltam.length > 0 && (
        <>
          <Subtitulo>Estava no cardápio</Subtitulo>
          <ul className="divide-y divide-linha rounded-[20px] bg-superficie pr-2 pl-5">
            {faltam.map((r) => (
              <li key={r.slot} className="flex min-h-16 items-center justify-between gap-3 py-2">
                <span className="text-[17px] leading-snug font-semibold">
                  <span className="block text-[15px] font-normal text-texto-2">{SLOTS[r.slot].nome}</span>
                  {r.nome}
                </span>
                <BotaoTexto aria-label={`Comi: ${SLOTS[r.slot].nome}`} disabled={ocupado} onClick={() => void executar(() => comer(data, r.slot))}>
                  Comi
                </BotaoTexto>
              </li>
            ))}
          </ul>
          {erro && <Aviso>{erro}</Aviso>}
        </>
      )}
      <BotaoSecundario className="mt-3 w-full" onClick={() => setExtra(true)}>
        Acrescentar comida
      </BotaoSecundario>
      {extra && <PainelDiferente data={data} slot={null} titulo="Acrescentar comida" base={{}} dieta={dieta} proprios={proprios} aoFechar={() => setExtra(false)} />}
    </Tela>
  )
}

const DIA_CURTO = (data: DataLocal, hoje: DataLocal) => (data === hoje ? 'hoje' : dataPorExtenso(data).split(',')[0]!)
const usoCurto = (u: Uso, hoje: DataLocal) => `${SLOTS[u.slot].curto.toLowerCase()} de ${DIA_CURTO(u.data, hoje)}`
const emLista = (partes: string[]) => (partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}` : (partes[0] ?? ''))

export function ItemDaPanela({ p, hoje }: { p: Panela; hoje: DataLocal }) {
  const cru = ingrediente(p.ingrediente).cru
  return (
    <li className="py-3">
      <p className="flex items-baseline justify-between gap-3 text-[19px] font-semibold">
        {p.nome}
        <span className="shrink-0 text-[17px] tabular-nums">
          {p.ingrediente === 'ovo' || p.ingrediente === 'ovo-cozido' ? medidaCaseira(p.ingrediente, p.g) : `${p.g} g${cru ? ' (cru)' : ''}`}
        </span>
      </p>
      <p className="text-[16px] leading-snug text-texto-2">Para {emLista(p.usos.map((u) => usoCurto(u, hoje)))}.</p>
      {p.freezer.length > 0 && <p className="text-[16px] leading-snug font-medium">Congele a parte de {emLista([...new Set(p.freezer.map((u) => DIA_CURTO(u.data, hoje)))])}.</p>}
    </li>
  )
}

export function OQueCozinhar({ dias, hoje, children }: { dias: DiaPlano[]; hoje: DataLocal; children?: ReactNode }) {
  const todas = cozinhar(dias)
  const panelas = todas.filter((p) => p.dia >= hoje)
  const prontas = todas.filter((p) => p.dia < hoje).map((p) => ({ ...p, usos: p.usos.filter((u) => u.data >= hoje) })).filter((p) => p.usos.length)
  const datas = [...new Set(panelas.map((p) => p.dia))]
  return (
    <Tela titulo="O que cozinhar" voltar={VOLTAR}>
      <p className="mt-2 text-[17px] leading-snug text-texto-2">Peso já pronto, só a sua parte. O resto da semana é esquentar e montar o prato.</p>
      {children}
      {prontas.length > 0 && (
        <section aria-label="Já cozinhado">
          <Subtitulo>Já cozinhado</Subtitulo>
          <ul className="divide-y divide-linha rounded-[20px] bg-superficie px-5">
            {prontas.map((p) => (
              <li key={`${p.nome}${p.dia}`} className="py-3">
                <p className="text-[19px] font-semibold">{p.nome}</p>
                <p className="text-[16px] leading-snug text-texto-2">
                  Feito {DIA_CURTO(p.dia, hoje)}. Falta usar no {emLista(p.usos.map((u) => usoCurto(u, hoje)))}.
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {datas.map((data) => (
        <section key={data} aria-label={nomeDoDia(data, hoje)}>
          <Subtitulo>{nomeDoDia(data, hoje)}</Subtitulo>
          <ul className="divide-y divide-linha rounded-[20px] bg-superficie px-5">
            {panelas
              .filter((p) => p.dia === data)
              .map((p) => (
                <ItemDaPanela key={`${p.nome}${p.dia}`} p={p} hoje={hoje} />
              ))}
          </ul>
        </section>
      ))}
      <Nota>Guarde na geladeira por até 3 dias, em pote fechado. O que passar disso vai para o freezer no dia em que você cozinhar.</Nota>
      <Nota>Descongele na geladeira, da noite para o dia, e esquente até sair fumaça.</Nota>
    </Tela>
  )
}
