import { Aviso, BotaoPrincipal, BotaoSecundario, BotaoTexto, Cartao } from '../../../components/controles'
import type { ReactNode } from 'react'
import { Tela } from '../../../components/Tela'
import { entendiVetadas, esquecerPreparo, guardarMarmitas, tirarMarmita } from '../../../db/dieta'
import type { Dieta, Lugar } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { dataPorExtenso, somarDias, type DataLocal } from '../../../lib/datas'
import { formatar } from '../../../lib/numeros'
import { cozinhar } from '../cozinhar'
import { ingrediente, medidaCaseira, rotulo } from '../ingredientes'
import { diasDePreparo, preparoDoDia, type Pote, type Preparo } from '../preparo'
import { DIAS_NA_GELADEIRA, SLOTS, type DiaPlano } from '../semana'
import { Linha, ListaDeItens, Lista, Nota, Subtitulo } from './partes'
import { ItemDaPanela, nomeDoDia } from './Semana'
import type { Cardapio } from './useCardapio'

const plural = (n: number) => `${n} ${n === 1 ? 'marmita' : 'marmitas'}`
const ONDE: Record<Lugar, string> = { geladeira: 'na geladeira', freezer: 'no freezer' }
export const ondeEstao = (g: Record<Lugar, number>): string => (['geladeira', 'freezer'] as const).filter((x) => g[x]).map((x) => `${g[x]} ${ONDE[x]}`).join(' e ')

/** O preparo que interessa agora: o que ainda não foi guardado, ou o próximo. */
export function preparosAbertos(todos: DiaPlano[], hoje: DataLocal, dieta: Dieta): Preparo[] {
  const feitos = new Set((dieta.levas ?? []).map((l) => l.dia))
  // Ficou para trás sem guardar: só conta o que ainda dá para comer.
  return diasDePreparo(todos).flatMap((dia) => (feitos.has(dia) ? [] : (preparoDoDia(dia < hoje ? todos.filter((d) => d.data >= hoje) : todos, dia) ?? [])))
}

function Secao({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <section aria-label={nome}>
      <Subtitulo>{nome}</Subtitulo>
      {children}
    </section>
  )
}

const QUADRO = 'divide-y divide-linha rounded-[20px] bg-superficie px-5'

function Total({ p }: { p: Preparo }) {
  return (
    <Secao nome="Total pronto">
      <ul className={QUADRO}>
        {p.total.map(({ id, g, cru }) => (
          <li key={id} className="flex items-baseline justify-between gap-3 py-3">
            <span className="text-[19px] font-semibold">{id === 'frango' ? 'Frango' : rotulo(id)}</span>
            <span className="text-right">
              <span className="block text-[19px] font-semibold tabular-nums">{id === 'ovo-cozido' ? medidaCaseira(id, g) || `${formatar(g)} g` : `${formatar(g)} g`}</span>
              {cru && <span className="block text-[15px] text-texto-2 tabular-nums">cerca de {formatar(cru)} g cru</span>}
            </span>
          </li>
        ))}
      </ul>
      <Nota>O peso cru é aproximado: sai da TACO, que tem o mesmo alimento cru e cozido. Onde ele não aparece, a tabela não permite a conta: cozinhe um pouco a mais.</Nota>
    </Secao>
  )
}

/** Os potes só diferem na proteína: uma lista serve para todos. */
function CadaPote({ p }: { p: Preparo }) {
  const [primeiro, ...outros] = p.grupos
  const mudam = primeiro!.itens.flatMap((_, n) => (outros.some((x) => x.itens[n]?.id !== primeiro!.itens[n]!.id) ? [n] : []))
  const iguais = p.grupos.every((x) => x.itens.length === primeiro!.itens.length && x.itens.every((i, n) => i.g === primeiro!.itens[n]!.g))
  const unico = iguais && mudam.length <= 1
  return (
    <Secao nome="Coloque em cada pote">
      {unico ? (
        <Cartao className="py-3">
          <ul className="divide-y divide-linha">
            {primeiro!.itens.map(({ id, g }, n) => (
              <li key={id} className="grid grid-cols-[92px_1fr] items-baseline gap-3 py-2">
                <span className="text-right text-[24px] leading-tight font-bold tracking-tight tabular-nums">
                  {formatar(g)}
                  <span className="ml-1 text-[16px] font-semibold text-texto-2">g</span>
                </span>
                {mudam.includes(n) ? (
                  <span className="text-[17px] leading-snug">
                    {p.grupos.map((x) => (
                      <span key={x.itens[n]!.id} className="block">
                        {ingrediente(x.itens[n]!.id).curto} <span className="text-texto-2">({x.n === 1 ? '1 pote' : `${x.n} potes`})</span>
                      </span>
                    ))}
                  </span>
                ) : (
                  <span className="text-[17px] leading-snug">{ingrediente(id).curto}</span>
                )}
              </li>
            ))}
          </ul>
        </Cartao>
      ) : (
        <div className="space-y-3">
          {p.grupos.map((x) => (
            <Cartao key={x.itens.map((i) => i.id + i.g).join()} className="py-3">
              <h3 className="pt-1 text-[19px] font-semibold">
                {x.n === 1 ? '1 pote' : `${x.n} potes`}: {x.nome.toLowerCase()}
              </h3>
              <ListaDeItens itens={x.itens} />
            </Cartao>
          ))}
        </div>
      )}
      {p.naHora.length > 0 && (
        <Nota>
          {p.naHora.includes('ovo-cozido') && 'Ovo cozido não congela: o pote do freezer vai sem ele, e você cozinha no dia. '}
          {p.naHora.includes('sardinha') && 'A sardinha fica fora do pote: abra a lata na hora de comer.'}
        </Nota>
      )}
    </Secao>
  )
}

const DIA_CURTO = (data: DataLocal, hoje: DataLocal) => (data === hoje ? 'hoje' : dataPorExtenso(data).split(',')[0]!)

function OndeGuardar({ p, hoje }: { p: Preparo; hoje: DataLocal }) {
  const lugar = (onde: Lugar, titulo: string) => {
    const potes = p.potes.filter((x) => x.onde === onde)
    const porDia = [...new Set(potes.map((x) => x.data))].map((data): [DataLocal, Pote[]] => [data, potes.filter((x) => x.data === data)])
    return (
      potes.length > 0 && (
        <li className="py-3">
          <p className="text-[19px] font-semibold">
            {titulo}: {potes.length}
          </p>
          {porDia.map(([data, doDia]) => (
            <p key={data} className="text-[16px] leading-snug text-texto-2">
              <span className="inline-block first-letter:uppercase">{DIA_CURTO(data, hoje)}</span>: {doDia.map((x) => `${SLOTS[x.slot].curto.toLowerCase()} (${x.nome.replace(/^Marmita de /, '')})`).join(' e ')}
            </p>
          ))}
        </li>
      )
    )
  }
  return (
    <Secao nome="Onde guardar">
      <ul className={QUADRO}>
        {lugar('geladeira', 'Geladeira')}
        {lugar('freezer', 'Freezer')}
      </ul>
      <Nota>Escreva o dia na tampa. Descongele na geladeira, da noite para o dia, e esquente até sair fumaça.</Nota>
    </Secao>
  )
}

export function AvisoVetadas({ dieta }: { dieta: Dieta }) {
  const { executar, ocupado } = useAcao()
  if (!dieta.vetadas) return null
  return (
    <Cartao className="mt-5">
      <Aviso>
        {plural(dieta.vetadas)} {dieta.vetadas === 1 ? 'guardada tem' : 'guardadas têm'} algo que você marcou nas respostas. {dieta.vetadas === 1 ? 'Ela saiu' : 'Elas saíram'} do cardápio e da conta. Se for alergia, não coma.
      </Aviso>
      <BotaoSecundario className="mt-3 w-full" disabled={ocupado} onClick={() => void executar(entendiVetadas)}>
        Entendi
      </BotaoSecundario>
    </Cartao>
  )
}

function Guardadas({ guardadas, hoje }: { guardadas: Cardapio['guardadas']; hoje: DataLocal }) {
  const { executar, ocupado, erro } = useAcao()
  const total = guardadas.geladeira + guardadas.freezer
  if (!total) return null
  return (
    <Cartao aria-label="Marmitas guardadas" className="mt-5">
      <p className="flex items-baseline gap-2">
        <span className="text-[40px] leading-none font-bold tracking-tight tabular-nums">{total}</span>
        <span className="text-[17px] font-semibold">{total === 1 ? 'marmita guardada' : 'marmitas guardadas'}</span>
      </p>
      {guardadas.levas.map((l) => {
        const ate = somarDias(l.dia, DIAS_NA_GELADEIRA)
        return (
          <div key={l.dia} className="mt-3">
            <p className="text-[16px] leading-snug text-texto-2">
              Feitas {l.dia === hoje ? 'hoje' : `em ${dataPorExtenso(l.dia).split(', ')[1]}`}: {ondeEstao(l)}.{l.geladeira > 0 && ate >= hoje && ` As da geladeira valem até ${DIA_CURTO(ate, hoje)}.`}
            </p>
            {l.geladeira > 0 && ate < hoje && <Aviso>As da geladeira passaram de 3 dias. Não coma, e tire da conta.</Aviso>}
            <div className="mt-2 flex flex-wrap gap-2">
              {(['geladeira', 'freezer'] as const).map(
                (onde) =>
                  l[onde] > 0 && (
                    <BotaoSecundario key={onde} disabled={ocupado} onClick={() => void executar(() => tirarMarmita(l.dia, onde))}>
                      Tirar uma {onde === 'geladeira' ? 'da geladeira' : 'do freezer'}
                    </BotaoSecundario>
                  ),
              )}
              {l.dia === hoje && (
                <BotaoTexto disabled={ocupado} onClick={() => void executar(() => esquecerPreparo(l.dia))}>
                  Ainda não cozinhei
                </BotaoTexto>
              )}
            </div>
          </div>
        )
      })}
      <Nota>"Comi" já tira uma. Use "Tirar uma" se deu ou jogou fora.</Nota>
      {erro && <Aviso>{erro}</Aviso>}
    </Cartao>
  )
}

export function DiaDeCozinhar({ cardapio, qual }: { cardapio: Cardapio & { dieta: Dieta }; qual: string }) {
  const { dieta, dias, passados, hoje, guardadas } = cardapio
  const { executar, ocupado, erro } = useAcao()
  const abertos = preparosAbertos([...passados, ...dias], hoje, dieta)
  const p = abertos.find((x) => x.dia === qual) ?? abertos[0]
  const outros = abertos.filter((x) => x !== p)
  // Prato comum trocado, ou marmita que a pessoa prefere fazer na hora.
  const fora = cozinhar(dias.slice(0, 7).map((d) => ({ ...d, refeicoes: d.refeicoes.filter((r) => SLOTS[r.slot].tipo === 'principal' && !r.marmita?.cozinhar) })))
  return (
    <Tela titulo="Dia de cozinhar" voltar={{ href: '#/dieta', nome: 'Dieta' }}>
      <AvisoVetadas dieta={dieta} />
      <Guardadas guardadas={guardadas} hoje={hoje} />
      {p ? (
        <>
          <p className="mt-5 text-[21px] leading-snug font-semibold">
            {p.dia < hoje ? `Era ${dataPorExtenso(p.dia)}` : nomeDoDia(p.dia, hoje)}: {plural(p.potes.length)}
          </p>
          <Total p={p} />
          <Secao nome="Ordem do preparo">
            <ol className="list-decimal space-y-2 pl-6 text-[17px] leading-snug marker:font-semibold marker:text-texto-2">
              {p.ordem.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
          </Secao>
          <CadaPote p={p} />
          <OndeGuardar p={p} hoje={hoje} />
          {p.dia <= hoje ? (
            <BotaoPrincipal className="mt-6" disabled={ocupado} onClick={() => void executar(() => guardarMarmitas(p.dia))}>
              Guardei {p.potes.length === 1 ? 'a marmita' : `as ${p.potes.length} marmitas`}
            </BotaoPrincipal>
          ) : (
            <Nota>No dia, toque aqui em "Guardei" para o app contar quantas restam.</Nota>
          )}
          {erro && <Aviso>{erro}</Aviso>}
        </>
      ) : (
        <Nota>Nada para cozinhar por agora. A próxima semana aparece dois dias antes de começar.</Nota>
      )}
      {outros.length > 0 && (
        <>
          <Subtitulo>Outros dias</Subtitulo>
          <Lista>
            {outros.map((x) => (
              <Linha key={x.dia} href={`#/dieta/cozinhar/${x.dia}`} detalhe={plural(x.potes.length)}>
                {nomeDoDia(x.dia, hoje)}
              </Linha>
            ))}
          </Lista>
        </>
      )}
      {fora.length > 0 && (
        <Secao nome="Fora das marmitas">
          <ul className={QUADRO}>
            {fora.map((x) => (
              <ItemDaPanela key={`${x.nome}${x.dia}`} p={x} hoje={hoje} />
            ))}
          </ul>
          <Nota>Almoços e jantares feitos na hora, nos próximos 7 dias.</Nota>
        </Secao>
      )}
    </Tela>
  )
}
