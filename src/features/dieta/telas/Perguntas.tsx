import { useState, type ComponentType } from 'react'
import { Aviso, BotaoPrincipal, BotaoTexto, Opcao } from '../../../components/controles'
import { Tela } from '../../../components/Tela'
import { salvarRespostas } from '../../../db/dieta'
import type { Dieta, RespostasDieta, Saude } from '../../../db/tipos'
import { useAcao } from '../../../lib/acao'
import { Escolha, Varias } from '../../onboarding/perguntas'
import { INGREDIENTE_IDS, ingrediente, rotulo, type IngredienteId } from '../ingredientes'
import { RESTRICAO_IDS, RESTRICOES, type Restricao } from '../marcas'
import { escolhaPossivel, MARMITA_PADRAO } from '../marmita'
import { slotsDe, SLOTS, type Modo } from '../semana'
import { DIAS, EscolhaDasMarmitas } from './EscolhaMarmita'
import { Ficha } from './partes'
import { B12, horaDe, LEIA_O_ROTULO, NUTRICIONISTA } from './textos'

export const RESPOSTAS_INICIAIS: RespostasDieta = {
  quantas: 5, horarios: {}, restricoes: [], naoComo: [], saude: [], orcamento: 'normal', cozinha: 'eu', tempo: 40, modo: 'marmita', marmita: MARMITA_PADRAO,
}
export const SAUDE_TEXTO: Record<Saude, string> = { doenca: 'Doença em tratamento', gravidez: 'Gravidez ou amamentação', remedio: 'Remédio de uso contínuo' }
export const MODOS: Record<Modo, { nome: string; detalhe: string }> = {
  marmita: { nome: 'Marmita', detalhe: 'Potes iguais para a semana, feitos em um ou dois dias. Café, lanche e ceia rápidos.' },
  equilibrado: { nome: 'Equilibrado', detalhe: 'Até 5 preparos por semana. Cada panela serve 2 refeições ou mais.' },
  variado: { nome: 'Mais variado', detalhe: 'Mais pratos diferentes, e mais vezes no fogão.' },
  simples: { nome: 'Mais simples', detalhe: 'Até 4 preparos. Os pratos se repetem mais.' },
}

/** Um toque tira o alimento em todas as formas em que ele aparece. */
const JUNTOS: IngredienteId[][] = [['ovo', 'ovo-cozido'], ['frango', 'frango-grelhado', 'sobrecoxa'], ['tomate', 'pure-tomate'], ['goma', 'tapioca'], ['minas', 'mussarela'], ['amendoim', 'pasta-amendoim'], ['feijao', 'feijao-preto', 'fradinho'], ['arroz', 'arroz-integral'], ['pao', 'pao-integral']]
const NOMES_JUNTOS = ['Ovos', 'Frango', 'Tomate', 'Tapioca', 'Queijo', 'Amendoim', 'Feijão', 'Arroz', 'Pão']
const FORA: readonly string[] = ['gordura']
export const ALIMENTOS_DE_ESCOLHA: { nome: string; ids: IngredienteId[] }[] = [
  ...JUNTOS.map((ids, i) => ({ nome: NOMES_JUNTOS[i]!, ids })),
  ...INGREDIENTE_IDS.filter((id) => !JUNTOS.flat().includes(id) && !FORA.includes(ingrediente(id).grupo)).map((id) => ({ nome: rotulo(id), ids: [id] })),
].sort((a, b) => a.nome.localeCompare(b.nome))

type Props = { r: RespostasDieta; mudar: (p: Partial<RespostasDieta>) => void }
export type CampoDieta = 'refeicoes' | 'restricoes' | 'nao-como' | 'saude' | 'modo' | 'cozinha' | 'orcamento' | 'marmita'

function Restricoes({ r, mudar }: Props) {
  const tocar = (x: Restricao) => mudar({ restricoes: r.restricoes.includes(x) ? r.restricoes.filter((y) => y !== x) : [...r.restricoes, x] })
  const grupo = (titulo: string, tipo: 'alergia' | 'escolha') => (
    <section>
      <h2 className="mb-3 text-[19px] font-semibold">{titulo}</h2>
      <div className="flex flex-wrap gap-2">
        {RESTRICAO_IDS.filter((x) => RESTRICOES[x].tipo === tipo).map((x) => (
          <Ficha key={x} ativa={r.restricoes.includes(x)} aoTocar={() => tocar(x)}>
            {RESTRICOES[x].nome}
          </Ficha>
        ))}
      </div>
    </section>
  )
  return (
    <div className="space-y-7">
      {grupo('Alergia ou intolerância', 'alergia')}
      {grupo('Por escolha', 'escolha')}
      <div role="status" className="space-y-3 text-[16px] leading-snug text-texto-2">
        {r.restricoes.length > 0 && <p>O que você marcou não aparece no cardápio, nas trocas nem na busca. {LEIA_O_ROTULO}</p>}
        {r.restricoes.includes('vegana') && <p>{B12}</p>}
      </div>
    </div>
  )
}

export const PERGUNTAS_DIETA: { campo: CampoDieta; nome: string; titulo: string; ajuda?: string; resumo: (d: RespostasDieta) => string; Resposta: ComponentType<Props> }[] = [
  {
    campo: 'refeicoes',
    nome: 'Refeições',
    titulo: 'Quantas refeições por dia?',
    ajuda: 'Com 4 ou 5, os pratos ficam menores e a proteína se divide melhor.',
    resumo: (d) => `${d.quantas} por dia`,
    Resposta: ({ r, mudar }) => (
      <>
        <div className="grid grid-cols-4 gap-2">
          {([3, 4, 5, 6] as const).map((n) => (
            <button key={n} type="button" aria-label={`${n} refeições`} aria-pressed={r.quantas === n} onClick={() => mudar({ quantas: n })} className={`min-h-20 rounded-2xl text-[34px] font-bold tabular-nums transition-transform active:scale-95 ${r.quantas === n ? 'bg-acento text-white' : 'bg-superficie text-texto-2'}`}>
              {n}
            </button>
          ))}
        </div>
        <h2 className="mt-8 mb-1 text-[19px] font-semibold">Horários</h2>
        <ul className="divide-y divide-linha">
          {slotsDe(r.quantas).map((s) => (
            <li key={s}>
              <label className="flex min-h-14 items-center justify-between gap-3 text-[17px]">
                {SLOTS[s].nome}
                <input type="time" value={horaDe(r, s)} onChange={(e) => e.target.value && mudar({ horarios: { ...r.horarios, [s]: e.target.value } })} className="min-h-11 rounded-xl bg-controle px-3 text-[19px] font-semibold tabular-nums" />
              </label>
            </li>
          ))}
        </ul>
      </>
    ),
  },
  {
    campo: 'restricoes',
    nome: 'Alergias e restrições',
    titulo: 'Tem alergia ou restrição?',
    ajuda: 'Se não tiver, siga em frente.',
    resumo: (d) => d.restricoes.map((x) => RESTRICOES[x].nome).join(', ') || 'Nenhuma',
    Resposta: Restricoes,
  },
  {
    campo: 'nao-como',
    nome: 'O que não como',
    titulo: 'O que você não come?',
    ajuda: 'Toque no que não quer ver no cardápio.',
    resumo: (d) => ALIMENTOS_DE_ESCOLHA.filter((a) => a.ids.every((i) => d.naoComo.includes(i))).map((a) => a.nome).join(', ') || 'Como de tudo',
    Resposta: ({ r, mudar }) => (
      <div className="flex flex-wrap gap-2">
        {ALIMENTOS_DE_ESCOLHA.map(({ nome, ids }) => {
          const ativa = ids.every((i) => r.naoComo.includes(i))
          return (
            <Ficha key={nome} ativa={ativa} aoTocar={() => mudar({ naoComo: ativa ? r.naoComo.filter((i) => !ids.includes(i)) : [...new Set([...r.naoComo, ...ids])] })}>
              {nome}
            </Ficha>
          )
        })}
      </div>
    ),
  },
  {
    campo: 'saude',
    nome: 'Saúde',
    titulo: 'Algum destes vale para você?',
    ajuda: 'Se nenhum valer, siga em frente.',
    resumo: (d) => d.saude.map((s) => SAUDE_TEXTO[s]).join(', ') || 'Nada marcado',
    Resposta: ({ r, mudar }) => <Varias textos={SAUDE_TEXTO} valor={r.saude} aoMudar={(saude) => mudar({ saude })} />,
  },
  {
    campo: 'cozinha',
    nome: 'Quem cozinha',
    titulo: 'Quem cozinha, e com quanto tempo?',
    resumo: (d) => `${d.cozinha === 'eu' ? 'Eu' : 'Outra pessoa'}, até ${d.tempo} min`,
    Resposta: ({ r, mudar }) => (
      <>
        <Escolha
          valor={r.cozinha}
          aoEscolher={(cozinha) => mudar({ cozinha })}
          opcoes={[
            { valor: 'eu', nome: 'Eu cozinho' },
            { valor: 'outra', nome: 'Outra pessoa cozinha', detalhe: 'Você marca o que tem na panela, e o app diz quanto pôr no prato.' },
          ]}
        />
        <h2 className="mt-8 mb-3 text-[19px] font-semibold">Tempo para cozinhar num dia comum</h2>
        <div className="grid grid-cols-3 gap-2">
          {([20, 40, 60] as const).map((t) => (
            <Ficha key={t} ativa={r.tempo === t} aoTocar={() => mudar({ tempo: t })}>
              {t === 60 ? '1 hora' : `${t} min`}
            </Ficha>
          ))}
        </div>
      </>
    ),
  },
  {
    campo: 'orcamento',
    nome: 'Orçamento',
    titulo: 'Como está o orçamento?',
    resumo: (d) => (d.orcamento === 'apertado' ? 'Apertado' : 'Normal'),
    Resposta: ({ r, mudar }) => (
      <Escolha
        valor={r.orcamento}
        aoEscolher={(orcamento) => mudar({ orcamento })}
        opcoes={[
          { valor: 'normal', nome: 'Normal' },
          { valor: 'apertado', nome: 'Apertado', detalhe: 'Evita bife, filé de peixe, castanha e tofu quando há outra opção.' },
        ]}
      />
    ),
  },
  {
    campo: 'modo',
    nome: 'Modo da semana',
    titulo: 'Como você quer a semana?',
    resumo: (d) => MODOS[d.modo].nome,
    Resposta: ({ r, mudar }) => (
      <Escolha valor={r.modo} aoEscolher={(modo) => mudar({ modo })} opcoes={(['marmita', 'equilibrado', 'variado', 'simples'] as const).map((valor) => ({ valor, ...MODOS[valor] }))} />
    ),
  },
  {
    campo: 'marmita',
    nome: 'Marmitas',
    titulo: 'Como serão as marmitas?',
    ajuda: 'Todas levam os mesmos gramas, no almoço e no jantar. Só muda a proteína.',
    resumo: (d) => {
      const e = escolhaPossivel(d)
      return e ? `${e.quantas} por semana, ${e.dias.map((x) => DIAS[x]!.toLowerCase()).join(' e ')}` : 'Sem opção com as suas respostas'
    },
    Resposta: EscolhaDasMarmitas,
  },
]
/** A escolha das marmitas só interessa a quem usa esse modo. */
export const perguntasDe = (r: Pick<RespostasDieta, 'modo'>) => PERGUNTAS_DIETA.filter((p) => p.campo !== 'marmita' || r.modo === 'marmita')

type PropsPagina = { titulo: string; voltar?: { href: string; nome: string }; campo: CampoDieta; inicial: RespostasDieta; botao: (r: RespostasDieta) => string; aoSalvar: (r: RespostasDieta) => Promise<void>; aoVoltar?: () => void }

function Pagina({ titulo, voltar, campo, inicial, botao, aoSalvar, aoVoltar }: PropsPagina) {
  const pergunta = PERGUNTAS_DIETA.find((p) => p.campo === campo)!
  const [r, setR] = useState(inicial)
  // Quem já tinha confirmado e só reabre a pergunta não precisa confirmar de novo.
  const [ciente, setCiente] = useState(inicial.saude.length > 0 && !!voltar)
  const [falta, setFalta] = useState(false)
  const { executar, ocupado, erro } = useAcao()
  const pedeCiente = campo === 'saude' && r.saude.length > 0
  return (
    <Tela titulo={titulo} voltar={voltar}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (pedeCiente && !ciente) return setFalta(true)
          void executar(() => aoSalvar(r))
        }}
      >
        {pergunta.ajuda && <p className="mt-2 text-[17px] leading-snug text-texto-2">{pergunta.ajuda}</p>}
        <div className="mt-7 mb-8">
          <pergunta.Resposta
            r={r}
            mudar={(p) => {
              // Marcou outra coisa: a confirmação vale para o que está na tela.
              if (p.saude) setCiente(false)
              setR((a) => ({ ...a, ...p }))
            }}
          />
          {pedeCiente && (
            <div role="status" className="mt-6">
              <p className="mb-4 text-[17px] leading-snug font-medium">{NUTRICIONISTA}</p>
              <Opcao ativa={ciente} aoTocar={() => { setCiente(!ciente); setFalta(false) }}>
                <span className="text-[17px] font-semibold">Entendi e quero ver a sugestão mesmo assim</span>
              </Opcao>
            </div>
          )}
        </div>
        {(falta || erro) && (
          <div className="mb-3">
            <Aviso>{erro ?? 'Confirme que leu a recomendação para seguir.'}</Aviso>
          </div>
        )}
        <BotaoPrincipal type="submit" disabled={ocupado}>
          {botao(r)}
        </BotaoPrincipal>
        {aoVoltar && (
          <BotaoTexto className="mt-2 w-full" onClick={aoVoltar}>
            Voltar
          </BotaoTexto>
        )}
      </form>
    </Tela>
  )
}

/** Da primeira vez, uma pergunta de cada vez. */
export function PrimeirasPerguntas({ aoSair }: { aoSair: () => void }) {
  const [passo, setPasso] = useState(0)
  const [r, setR] = useState(RESPOSTAS_INICIAIS)
  const { campo, titulo } = PERGUNTAS_DIETA[passo]!
  const ultima = (x: RespostasDieta) => passo === perguntasDe(x).length - 1
  const ir = (n: number) => {
    window.scrollTo(0, 0)
    setPasso(n)
  }
  return (
    <Pagina
      key={campo}
      campo={campo}
      titulo={titulo}
      inicial={r}
      botao={(x) => (ultima(x) ? 'Montar meu cardápio' : `Continuar (${passo + 1} de ${perguntasDe(x).length})`)}
      aoVoltar={() => (passo ? ir(passo - 1) : aoSair())}
      aoSalvar={async (novas) => {
        setR(novas)
        if (ultima(novas)) await salvarRespostas(novas)
        else ir(passo + 1)
      }}
    />
  )
}

const DAS_RESPOSTAS = Object.keys(RESPOSTAS_INICIAIS) as (keyof RespostasDieta)[]

export function EditarResposta({ dieta, campo }: { dieta: Dieta; campo: CampoDieta }) {
  const { nome } = PERGUNTAS_DIETA.find((p) => p.campo === campo)!
  const salvas = Object.fromEntries(DAS_RESPOSTAS.map((c) => [c, dieta[c]])) as RespostasDieta
  const daMarmita = campo === 'marmita'
  // O que saiu por alergia ou "não gosto" já não aparece marcado.
  const inicial = daMarmita ? { ...salvas, modo: 'marmita' as const, marmita: escolhaPossivel(dieta) ?? MARMITA_PADRAO } : salvas
  // Antes de trocar a semana, a pessoa escolhe o que vai nela.
  const faltaEscolher = (r: RespostasDieta) => campo === 'modo' && r.modo === 'marmita' && dieta.modo !== 'marmita'
  return (
    <Pagina
      campo={campo}
      titulo={nome}
      voltar={daMarmita && dieta.modo !== 'marmita' ? { href: '#/dieta', nome: 'Dieta' } : { href: '#/dieta/respostas', nome: 'Respostas' }}
      inicial={inicial}
      botao={(r) => (faltaEscolher(r) ? 'Escolher as marmitas' : daMarmita ? 'Montar minha semana' : 'Salvar')}
      aoSalvar={async (r) => {
        if (faltaEscolher(r)) {
          window.location.hash = '#/dieta/respostas/marmita'
          return
        }
        await salvarRespostas(r)
        // Quem já foi para outra tela não é puxado de volta.
        if (window.location.hash === `#/dieta/respostas/${campo}`) window.location.hash = daMarmita ? '#/dieta' : '#/dieta/respostas'
      }}
    />
  )
}
