import type { ComponentType } from 'react'
import { Opcao } from '../../components/controles'
import type { Sinal } from '../../db/tipos'
import { dataLocal } from '../../lib/datas'
import type { Objetivo } from '../../lib/metas'
import type { Limitacao, Preferencia } from '../treino/plano'
import { definirLiberado, type Campo, type Rascunho } from './rascunho'

type PropsCampo = { r: Rascunho; mudar: (parte: Partial<Rascunho>) => void }

export const LIBERACAO =
  'Antes de começar, peça a liberação de um médico. Se sentir dor no peito, tontura ou falta de ar no treino, pare e procure atendimento.'

export const DIAS = [
  { n: 1, nome: 'segunda', curto: 'seg' },
  { n: 2, nome: 'terça', curto: 'ter' },
  { n: 3, nome: 'quarta', curto: 'qua' },
  { n: 4, nome: 'quinta', curto: 'qui' },
  { n: 5, nome: 'sexta', curto: 'sex' },
  { n: 6, nome: 'sábado', curto: 'sáb' },
  { n: 0, nome: 'domingo', curto: 'dom' },
]

export const OBJETIVOS: Record<Objetivo, { nome: string; detalhe: string }> = {
  ganhar: { nome: 'Ganhar massa', detalhe: 'Come um pouco acima do gasto, para crescer com pouca gordura.' },
  manter: { nome: 'Manter o peso', detalhe: 'Come o que gasta e melhora força e composição.' },
  definir: { nome: 'Definir', detalhe: 'Come um pouco abaixo do gasto, sem perder músculo.' },
}

export const SINAIS_TEXTO: Record<Sinal, string> = {
  coracao: 'Problema no coração',
  'dor-no-peito': 'Dor no peito',
  tontura: 'Tontura ou desmaio',
  lesao: 'Lesão em tratamento',
  cirurgia: 'Cirurgia nos últimos 6 meses',
  remedio: 'Remédio de uso contínuo',
}

export const LIMITACOES_TEXTO: Record<Limitacao, string> = {
  ombro: 'Ombro',
  joelho: 'Joelho',
  lombar: 'Lombar',
  punho: 'Punho ou cotovelo',
}

export const PREFERENCIAS: Record<Preferencia, { nome: string; detalhe: string }> = {
  maquinas: { nome: 'Prefiro máquinas', detalhe: 'Só máquina e polia, quando houver uma para o mesmo músculo.' },
  misto: { nome: 'Misto', detalhe: 'Barra, halteres e máquinas.' },
}

export function Escolha<T extends string | number>(p: {
  opcoes: { valor: T; nome: string; detalhe?: string }[]
  valor: T | null
  aoEscolher: (v: T) => void
}) {
  return (
    <div className="space-y-3">
      {p.opcoes.map(({ valor, nome, detalhe }) => (
        <Opcao key={valor} ativa={p.valor === valor} aoTocar={() => p.aoEscolher(valor)}>
          <span className="block text-[19px] leading-snug font-semibold">{nome}</span>
          {detalhe && <span className="mt-0.5 block text-[16px] leading-snug text-texto-2">{detalhe}</span>}
        </Opcao>
      ))}
    </div>
  )
}

export function Varias<T extends string>(p: { textos: Record<T, string>; valor: T[]; aoMudar: (v: T[]) => void }) {
  return (
    <div className="space-y-3">
      {(Object.keys(p.textos) as T[]).map((v) => {
        const ativa = p.valor.includes(v)
        return (
          <Opcao key={v} ativa={ativa} aoTocar={() => p.aoMudar(ativa ? p.valor.filter((x) => x !== v) : [...p.valor, v])}>
            <span className="text-[19px] font-semibold">{p.textos[v]}</span>
          </Opcao>
        )
      })}
    </div>
  )
}

export function CampoNumero(p: { rotulo: string; unidade: string; valor: string; aoMudar: (v: string) => void }) {
  return (
    <label className="flex items-baseline gap-3 border-b-2 border-linha pb-1 focus-within:border-acento">
      <input
        aria-label={p.rotulo}
        inputMode="decimal"
        autoComplete="off"
        maxLength={6}
        size={4}
        value={p.valor}
        onChange={(e) => p.aoMudar(e.target.value)}
        className="w-full min-w-0 bg-transparent text-[72px] leading-none font-bold tracking-tighter tabular-nums outline-none"
      />
      <span aria-hidden className="text-[28px] font-semibold text-texto-2">
        {p.unidade}
      </span>
    </label>
  )
}

type Pergunta = {
  campo: Campo
  /** Nome curto, para a lista de Ajustes. */
  nome: string
  titulo: string
  ajuda?: string
  botao?: (r: Rascunho) => string
  Resposta: ComponentType<PropsCampo>
}

const semNada = (campo: 'prontidao' | 'limitacoes') => (r: Rascunho) => (r[campo].length ? 'Continuar' : 'Nenhum, continuar')

export const PERGUNTAS: Pergunta[] = [
  {
    campo: 'nome',
    nome: 'Nome',
    titulo: 'Como posso te chamar?',
    Resposta: ({ r, mudar }) => (
      <input
        aria-label="Nome"
        autoComplete="given-name"
        maxLength={40}
        value={r.nome}
        onChange={(e) => mudar({ nome: e.target.value })}
        className="w-full border-b-2 border-linha bg-transparent pb-2 text-[40px] font-bold tracking-tight outline-none focus:border-acento"
      />
    ),
  },
  {
    campo: 'nascimento',
    nome: 'Nascimento',
    titulo: 'Quando você nasceu?',
    ajuda: 'A idade entra na conta das suas calorias.',
    Resposta: ({ r, mudar }) => (
      <input
        type="date"
        aria-label="Data de nascimento"
        max={dataLocal()}
        value={r.nascimento}
        onChange={(e) => mudar({ nascimento: e.target.value })}
        className="block min-h-16 w-full min-w-0 appearance-none rounded-2xl bg-superficie px-5 text-left text-[24px] font-semibold ring-1 ring-linha outline-none ring-inset focus:ring-3 focus:ring-acento"
      />
    ),
  },
  {
    campo: 'sexo',
    nome: 'Sexo',
    titulo: 'Qual é o seu sexo?',
    ajuda: 'A fórmula do gasto de energia usa o sexo biológico.',
    Resposta: ({ r, mudar }) => (
      <Escolha
        valor={r.sexo}
        aoEscolher={(sexo) => mudar({ sexo })}
        opcoes={[
          { valor: 'feminino', nome: 'Feminino' },
          { valor: 'masculino', nome: 'Masculino' },
        ]}
      />
    ),
  },
  {
    campo: 'altura',
    nome: 'Altura',
    titulo: 'Qual é a sua altura?',
    Resposta: ({ r, mudar }) => (
      <CampoNumero rotulo="Altura em centímetros" unidade="cm" valor={r.altura} aoMudar={(altura) => mudar({ altura })} />
    ),
  },
  {
    campo: 'peso',
    nome: 'Peso',
    titulo: 'Quanto você pesa hoje?',
    ajuda: 'O ideal é pesar de manhã, em jejum e depois do banheiro.',
    Resposta: ({ r, mudar }) => (
      <CampoNumero rotulo="Peso em quilos" unidade="kg" valor={r.peso} aoMudar={(peso) => mudar({ peso })} />
    ),
  },
  {
    campo: 'cintura',
    nome: 'Cintura',
    titulo: 'E a cintura?',
    ajuda: 'Meça na altura do umbigo, sem encolher a barriga. Se não tiver fita agora, pode pular.',
    botao: (r) => (r.cintura.trim() ? 'Continuar' : 'Pular e continuar'),
    Resposta: ({ r, mudar }) => (
      <CampoNumero rotulo="Cintura em centímetros" unidade="cm" valor={r.cintura} aoMudar={(cintura) => mudar({ cintura })} />
    ),
  },
  {
    campo: 'objetivo',
    nome: 'Objetivo',
    titulo: 'Qual é o seu objetivo agora?',
    ajuda: 'Ele define suas calorias. Dá para mudar depois.',
    Resposta: ({ r, mudar }) => (
      <Escolha
        valor={r.objetivo}
        aoEscolher={(objetivo) => mudar({ objetivo })}
        opcoes={(['ganhar', 'manter', 'definir'] as const)
          .filter((o) => o !== 'definir' || definirLiberado(r))
          .map((valor) => ({ valor, ...OBJETIVOS[valor] }))}
      />
    ),
  },
  {
    campo: 'dias',
    nome: 'Dias de treino',
    titulo: 'Em quais dias você treina?',
    ajuda: 'São 5 treinos em fila. Se faltar um dia, o próximo continua de onde parou.',
    Resposta: ({ r, mudar }) => (
      <>
        <div className="-mx-2 grid grid-cols-7 gap-[3px]">
          {DIAS.map(({ n, nome, curto }) => {
            const ativo = r.dias.includes(n)
            return (
              <button
                key={n}
                type="button"
                aria-label={nome}
                aria-pressed={ativo}
                onClick={() => mudar({ dias: ativo ? r.dias.filter((d) => d !== n) : [...r.dias, n] })}
                className={`min-h-20 rounded-xl text-[19px] font-bold tracking-tight transition-transform active:scale-90 ${
                  ativo ? 'bg-acento text-white' : 'bg-superficie text-texto-2'
                }`}
              >
                {curto}
              </button>
            )
          })}
        </div>
        {r.dias.length >= 2 && r.dias.length < 5 && (
          <p className="mt-5 text-[16px] leading-snug text-texto-2">
            Com {r.dias.length} dias, cada músculo será treinado menos de 2 vezes por semana. Funciona, só que mais devagar.
            Com 5 dias, a fila fecha na semana.
          </p>
        )}
      </>
    ),
  },
  {
    campo: 'minutos',
    nome: 'Tempo por treino',
    titulo: 'Quanto tempo você tem por treino?',
    ajuda: 'Com pouco tempo, saem os exercícios menores do fim da ficha. Os principais ficam.',
    Resposta: ({ r, mudar }) => (
      <Escolha
        valor={r.minutos}
        aoEscolher={(minutos) => mudar({ minutos })}
        opcoes={[
          { valor: 45, nome: '45 minutos', detalhe: 'Só o essencial. O abdômen costuma ficar de fora.' },
          { valor: 60, nome: '60 minutos', detalhe: 'A ficha completa.' },
          { valor: 75, nome: '75 minutos ou mais', detalhe: 'A ficha completa, com folga.' },
        ]}
      />
    ),
  },
  {
    campo: 'experiencia',
    nome: 'Experiência',
    titulo: 'Há quanto tempo você treina?',
    Resposta: ({ r, mudar }) => (
      <Escolha
        valor={r.experiencia}
        aoEscolher={(experiencia) => mudar({ experiencia })}
        opcoes={[
          { valor: 'iniciante', nome: 'Iniciante', detalhe: 'Menos de 6 meses seguidos, ou voltando de uma pausa longa.' },
          { valor: 'intermediario', nome: 'Já treino', detalhe: 'Mais de 6 meses seguidos e à vontade com os exercícios.' },
        ]}
      />
    ),
  },
  {
    campo: 'preferencia',
    nome: 'Equipamento',
    titulo: 'Máquinas ou peso livre?',
    ajuda: 'Para ganhar músculo, os dois dão resultado parecido. Dá para mudar depois.',
    Resposta: ({ r, mudar }) => (
      <Escolha
        valor={r.preferencia}
        aoEscolher={(preferencia) => mudar({ preferencia })}
        opcoes={(['maquinas', 'misto'] as const).map((valor) => ({ valor, ...PREFERENCIAS[valor] }))}
      />
    ),
  },
  {
    campo: 'prontidao',
    nome: 'Saúde',
    titulo: 'Você tem ou teve algum destes?',
    ajuda: 'Toque em todos que valem para você.',
    botao: semNada('prontidao'),
    Resposta: ({ r, mudar }) => (
      <>
        <Varias textos={SINAIS_TEXTO} valor={r.prontidao} aoMudar={(prontidao) => mudar({ prontidao })} />
        <div role="status">
          {r.prontidao.length > 0 && <p className="mt-5 text-[17px] leading-snug font-medium">{LIBERACAO}</p>}
        </div>
      </>
    ),
  },
  {
    campo: 'limitacoes',
    nome: 'Limitações',
    titulo: 'Alguma parte do corpo incomoda?',
    ajuda: 'Troco os exercícios que mais forçam a região. Isso não trata lesão: dor que não passa pede médico ou fisioterapeuta.',
    botao: semNada('limitacoes'),
    Resposta: ({ r, mudar }) => (
      <Varias textos={LIMITACOES_TEXTO} valor={r.limitacoes} aoMudar={(limitacoes) => mudar({ limitacoes })} />
    ),
  },
]
