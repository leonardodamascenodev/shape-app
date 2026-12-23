import { X } from 'lucide-react'
import { useState } from 'react'
import { Aviso, BotaoPrincipal, BotaoSecundario, BotaoTexto } from '../../../components/controles'
import { Painel } from '../../../components/Painel'
import { ErroRegistro } from '../../../db/acoes'
import { itensDoPlano, registrarComida } from '../../../db/dieta'
import type { AlimentoProprio, Dieta, ItemComido, RefeicaoFeita } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import type { DataLocal } from '../../../lib/datas'
import { formatar, lerNumero } from '../../../lib/numeros'
import { cozidoDe, cruDe } from '../casa'
import { buscar, FONTES, INGREDIENTES, INGREDIENTE_IDS, macrosDe, somar, type Alimento, type Macros } from '../ingredientes'
import { permitido } from '../marcas'
import { type Refeicao, type Slot } from '../semana'
import { NovoAlimento } from './NovoAlimento'
import { Campo, Ficha, Nota, Totais } from './partes'

type Linha = { alimento: string; nome: string; por100: Macros; texto: string; estimado: boolean; /** Digita cozido, conta cru. */ panela?: { cru: number; cozido: number } }

const MAXIMO_G = 3000

function linhaDe(i: ItemComido, dieta: Dieta): Linha {
  const id = INGREDIENTE_IDS.find((x) => INGREDIENTES[x].alimento === i.alimento)
  const panela = id && dieta.panelas[id]
  const cem = (n: number) => (n / i.g) * 100
  // Os valores são os da cópia: editar os gramas não troca a tabela por baixo.
  const por100 = { kcal: cem(i.kcal), prot: cem(i.prot), gord: cem(i.gord), carbo: cem(i.carbo) }
  return { alimento: i.alimento, nome: panela ? i.nome.replace('(peso cru)', 'já cozido') : i.nome, por100, texto: String(panela ? cozidoDe(i.g, panela) : i.g).replace('.', ','), estimado: !!i.estimado, ...(panela && { panela }) }
}

const gramasDe = (l: Linha): number => {
  const g = lerNumero(l.texto) ?? 0
  return Math.round((l.panela ? cruDe(g, l.panela) : g) * 10) / 10
}

type Props = {
  data: DataLocal
  /** null: comida além do plano. */
  slot: Slot | null
  titulo: string
  base: { plano?: Refeicao; feita?: RefeicaoFeita }
  dieta: Dieta
  proprios: AlimentoProprio[]
  aoFechar: () => void
}

export function PainelDiferente({ data, slot, titulo, base, dieta, proprios, aoFechar }: Props) {
  const [linhas, setLinhas] = useState<Linha[]>(() => (base.feita?.itens ?? (base.plano ? itensDoPlano(base.plano) : [])).map((i) => linhaDe(i, dieta)))
  const [busca, setBusca] = useState('')
  const [criando, setCriando] = useState(false)
  const [recado, setRecado] = useState('')
  const { executar, ocupado, erro } = useAcao()
  const achados = buscar(busca, dieta.restricoes, proprios, 20)
  const mudar = (n: number, p: Partial<Linha>) => setLinhas((a) => a.map((l, i) => (i === n ? { ...l, ...p } : l)))
  const acrescentar = (a: Alimento) => {
    setLinhas((l) => [...l, { alimento: a.id, nome: a.nome, por100: a.por100, texto: '', estimado: false }])
    setBusca('')
    setRecado('')
  }

  if (criando) {
    return (
      <Painel key="novo" titulo="Alimento pelo rótulo" aoFechar={aoFechar}>
        <NovoAlimento
          nome={busca}
          aoVoltar={() => setCriando(false)}
          aoSalvar={(a) => {
            setCriando(false)
            if (permitido(a.marcas, dieta.restricoes)) return acrescentar(a)
            setBusca('')
            setRecado(a.marcas ? `${a.nome} foi salvo, mas contém algo das suas restrições e não entra aqui.` : `${a.nome} foi salvo, mas não aparece enquanto ninguém conferir os ingredientes.`)
          }}
        />
      </Painel>
    )
  }

  const itens = linhas.map((l): ItemComido => ({ alimento: l.alimento, nome: l.nome.replace(' já cozido', ' (peso cru)'), g: gramasDe(l), ...macrosDe(l.por100, gramasDe(l)), ...(l.estimado && { estimado: true as const }) }))
  const salvar = () =>
    void executar(async () => {
      if (linhas.some((l) => l.texto.trim() && lerNumero(l.texto) === null)) throw new ErroRegistro('Confira os gramas: só números.')
      if (linhas.some((l) => !l.texto.trim())) throw new ErroRegistro('Coloque os gramas de todos, ou tire o que não comeu.')
      if (itens.some((i) => i.g > MAXIMO_G)) throw new ErroRegistro(`Confira os gramas: o máximo por alimento é ${formatar(MAXIMO_G)} g.`)
      const nome = base.plano?.nome ?? base.feita?.nome
      await registrarComida(data, slot, { nome: nome && slot ? nome : (itens[0]?.nome ?? 'Comida'), origem: 'diferente', itens })
    }).then((ok) => ok && aoFechar())

  return (
    <Painel key="lista" protegido titulo={titulo} aoFechar={aoFechar}>
      {linhas.length > 0 && (
        <ul aria-label="O que você comeu" className="divide-y divide-linha">
          {linhas.map((l, n) => (
            <li key={n} className="py-2">
              <div className="flex items-center gap-2">
                <span className="flex-1 text-[17px] leading-snug">{l.nome}</span>
                <label className="flex items-baseline gap-1 border-b-2 border-linha focus-within:border-acento">
                  <input aria-label={`Gramas de ${l.nome}`} inputMode="decimal" autoComplete="off" maxLength={6} value={l.texto} onFocus={(e) => e.target.select()} onChange={(e) => mudar(n, { texto: e.target.value })} className="min-h-11 w-16 bg-transparent text-right text-[20px] font-bold tabular-nums outline-none" />
                  <span aria-hidden className="text-[16px] text-texto-2">
                    g
                  </span>
                </label>
                <button type="button" aria-label={`Tirar ${l.nome}`} onClick={() => setLinhas((a) => a.filter((_, i) => i !== n))} className="grid size-12 shrink-0 place-items-center text-texto-2">
                  <X aria-hidden size={22} />
                </button>
              </div>
              <Ficha ativa={l.estimado} aoTocar={() => mudar(n, { estimado: !l.estimado })}>
                Não pesei: é estimativa
              </Ficha>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        <Campo tipo="texto" rotulo="Buscar alimento" valor={busca} aoMudar={setBusca} />
      </div>
      {recado && <p role="status" className="mt-3 text-[16px] leading-snug">{recado}</p>}
      {busca.trim().length > 1 && (
        <div className="mt-3 space-y-2">
          {achados.map((a) => (
            <button key={a.id} type="button" onClick={() => acrescentar(a)} className="block min-h-14 w-full rounded-[16px] bg-superficie px-4 py-2 text-left ring-1 ring-linha ring-inset active:scale-[0.98]">
              <span className="block text-[17px] leading-snug font-semibold">{a.nome}</span>
              <span className="block text-[15px] text-texto-2">
                {formatar(Math.round(a.por100.kcal))} kcal em 100 g. {FONTES[a.fonte]}.
              </span>
            </button>
          ))}
          {!achados.length && <Nota>Nada com esse nome{dieta.restricoes.length > 0 && ' que combine com as suas restrições'}.</Nota>}
          <BotaoSecundario className="w-full" onClick={() => setCriando(true)}>
            Criar pelo rótulo
          </BotaoSecundario>
        </div>
      )}
      <div className="mt-5 space-y-3">
        {linhas.length > 0 && <Totais m={somar(itens)} />}
        {erro && <Aviso>{erro}</Aviso>}
        <BotaoPrincipal disabled={ocupado || !linhas.length} className="disabled:opacity-50" onClick={salvar}>
          Salvar o que comi
        </BotaoPrincipal>
        {!busca && !linhas.length && <BotaoTexto className="w-full" onClick={() => setCriando(true)}>Criar pelo rótulo</BotaoTexto>}
      </div>
    </Painel>
  )
}
