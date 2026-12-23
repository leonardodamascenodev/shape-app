import { ChevronDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Arrastar } from '../../../components/Arrastar'
import { BotaoSecundario, BotaoTexto } from '../../../components/controles'
import { faixa, meta, pedeTroca, serieDeAquecimento, type ItemSessao, type Meta, type Regras } from '../cargas'
import type { posicao, Sessao } from '../sessao'
import { blocoDaSerie } from '../tecnica'
import { estadoTeste } from '../teste'
import { motivoDaCarga, mudancaDaCarga, ORIGEM_DO_TESTE, semanasParado, textoSerie } from '../textos'
import { voltou } from '../volta'
import { DURACAO_MS } from './AlertaDescanso'
import { Boneco } from './Boneco'
import { BlocoDaSerie } from './Conferencia'
import { DescansoAcabou } from './DescansoAcabou'
import { UltimaSerie } from './FizDiferente'
import { EtiquetaRegulagem } from './Regulagem'
import { CartaoSugestao, type Sugestao } from './Sugestao'
import { TrocarCarga } from './TesteDeCarga'

type Onde = NonNullable<ReturnType<typeof posicao>>

/** O alerta "Bora!" cobre a tela e deixa os toques passarem: só dá para abrir algo depois que ele sai. */
function useSemAlerta(fim: string | undefined): boolean {
  const [livre, setLivre] = useState(() => !fim || Date.now() - Date.parse(fim) >= DURACAO_MS)
  useEffect(() => {
    if (livre || !fim) return
    let tocando = false
    let venceu = false
    const liberar = () => setLivre(true)
    const vencer = () => {
      venceu = true
      if (!tocando) liberar()
    }
    const descer = () => void (tocando = true)
    // Quem está arrastando "Concluí a série" não é interrompido: espera soltar.
    const subir = () => {
      tocando = false
      if (venceu) liberar()
    }
    const timer = setTimeout(vencer, Math.max(0, Date.parse(fim) + DURACAO_MS - Date.now()))
    window.addEventListener('click', liberar)
    window.addEventListener('pointerdown', descer)
    window.addEventListener('pointerup', subir)
    window.addEventListener('pointercancel', subir)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('click', liberar)
      window.removeEventListener('pointerdown', descer)
      window.removeEventListener('pointerup', subir)
      window.removeEventListener('pointercancel', subir)
    }
  }, [livre, fim])
  return livre
}

export type PropsPassoSerie = {
  sessao: Sessao
  onde: Onde
  anteriores: ItemSessao[]
  regras: Regras
  ocupado: boolean
  /** Ainda não viu o guia deste exercício. */
  novo: boolean
  /** Explicações que aparecem uma vez só. */
  explicar: { correcao: boolean; teste: boolean }
  /** Presente quando o guia deve abrir sozinho. */
  aoEstrear?: () => void
  /** undefined quando o exercício não tem o que regular. */
  regulagem?: { texto?: string; aoAnotar: () => void }
  aoVerComo: () => void
  aoConcluir: (meta: Meta, teste: boolean) => void
  aoCorrigir: (em: string) => void
  aoTrocar: () => void
  /** undefined quando a pessoa pediu para não perguntar mais. */
  aoNaoPerguntarTroca?: () => void
  /** O app sugere algo antes desta série. */
  sugestao: Sugestao | null
  /** O exercício não combina com uma limitação: aparece antes da 1ª série, e a pessoa decide. */
  limitado?: { aviso: string; troca?: { nome: string; hoje: string; sempre: string | null; aoTrocar: (sempre: boolean) => void } }
  aoCancelarAquecimento: () => void
}

const tamanho = (texto: string) => (texto.length > 14 ? 'text-[36px]' : texto.length > 10 ? 'text-[52px]' : 'text-[64px]')
const nota = 'mt-1 text-[17px] leading-snug text-texto-2'

export function PassoSerie(props: PropsPassoSerie) {
  const { sessao, onde, anteriores, regras, ocupado, novo, explicar, aoEstrear, regulagem, aoVerComo, aoConcluir, aoCorrigir, aoTrocar, aoNaoPerguntarTroca, limitado, aoCancelarAquecimento } = props
  const semAlerta = useSemAlerta(sessao.descanso?.fim)
  useEffect(() => {
    if (semAlerta) aoEstrear?.()
  }, [semAlerta, aoEstrear])
  const [porque, setPorque] = useState(false)
  const [escolhida, setEscolhida] = useState<number | null>(null)
  const { item, numero, total } = onde
  const { aquecendo } = sessao
  const estado = aquecendo ? null : estadoTeste(item, anteriores, regras)
  const teste = estado?.fase === 'testar' ? estado : null
  const alvo = aquecendo ? serieDeAquecimento(item, anteriores, regras) : meta(item, anteriores, regras)
  if (teste && escolhida !== null) alvo.kg = escolhida
  const { segundos } = faixa(item.reps)
  const bloco = blocoDaSerie(item, anteriores, regras)
  const texto = textoSerie(item, alvo)
  const sugestao = aquecendo || limitado ? null : props.sugestao
  // O aviso de limitação e a sugestão ocupam meia tela. Com um deles, só fica o que a série precisa:
  // o resto empurrava a barra de concluir para fora da tela.
  const cartao = !!limitado || !!sugestao
  const parado = !aquecendo && numero === 1 && limitado && voltou(item) ? semanasParado(item) : ''
  const mudanca = !aquecendo && !cartao && mudancaDaCarga(item, anteriores, regras)
  const trocar = !aquecendo && !sugestao && !limitado?.troca && !!aoNaoPerguntarTroca && pedeTroca(item, anteriores, regras)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative flex max-h-[250px] min-h-[72px] flex-[1_1_250px]">
        <button
          type="button"
          aria-label={`Como fazer: ${item.nome}`}
          onClick={aoVerComo}
          className="relative flex flex-1 overflow-hidden rounded-[24px]"
        >
          <Boneco exercicio={item.exercicio} className="flex-1" />
          <span aria-hidden className={`absolute right-3 bottom-3 rounded-full px-4 py-2 text-[16px] font-semibold text-white ${novo ? 'bg-[#c23a00] ring-2 ring-white' : 'bg-black/75'}`}>
            Como fazer
          </span>
        </button>
        {/* Sobre a foto: não empurra o botão de concluir, seja qual for o tamanho do texto. */}
        {regulagem && (regulagem.texto || numero > 1) && <EtiquetaRegulagem texto={regulagem.texto} aoTocar={regulagem.aoAnotar} />}
      </div>
      <div className="my-auto flex shrink-0 flex-col py-2">
        {sessao.descanso && <DescansoAcabou fim={sessao.descanso.fim} />}
        <h1 className="text-[28px] leading-[1.1] font-bold tracking-tight">{item.nome}</h1>
        <p className="mt-1 text-[20px] font-semibold text-texto-2">
          {aquecendo ? 'Aquecimento' : teste ? `Teste de carga ${teste.numero}` : `Série ${numero} de ${total}`}
        </p>
        {teste ? (
          <TrocarCarga exercicio={item.exercicio} kg={alvo.kg ?? 0} degrau={regras.degrau} texto={texto} aoMudar={setEscolhida} />
        ) : (
          <p className={`mt-2 leading-none font-bold tracking-tighter tabular-nums ${tamanho(texto)}`}>{texto}</p>
        )}
        {teste ? (
          <>
            {!limitado && (
              <p className="mt-3 text-[17px] leading-snug font-semibold">
                {escolhida === null || escolhida === teste.kg ? ORIGEM_DO_TESTE[teste.origem] : 'Carga escolhida por você.'}
              </p>
            )}
            <p className={nota}>
              Faça {alvo.n} repetições{item.porLado && ' de cada lado'} e pare. Se a técnica falhar antes, pare também.
            </p>
            {explicar.teste && !limitado && <p className={nota}>Testar a carga alonga este primeiro treino. Nenhum exercício sai por causa disso.</p>}
          </>
        ) : (
          <>
            {/* Voltando de uma pausa, com o aviso de limitação: uma linha só para os dois assuntos. */}
            {parado ? (
              <p className="mt-1 text-[17px] leading-snug font-semibold">{parado}: mais leve que antes.</p>
            ) : (
              <p className="mt-2.5 text-[17px] leading-snug text-texto-2">
                Faixa: {item.reps}
                {!segundos && ' repetições'}
                {item.porLado && ', cada lado'}
              </p>
            )}
            {mudanca && <p className="mt-1 text-[17px] leading-snug font-semibold">{mudanca}</p>}
            {aquecendo && <p className={nota}>Leve, só para preparar. Não conta como série.</p>}
            {!aquecendo && !segundos && <p className={nota}>Pare quando ainda sobrarem {sessao.ficha.rir} repetições.</p>}
            {!aquecendo && explicar.correcao && !cartao && <p className={nota}>Parou antes da meta? Depois da série, toque em "Fiz diferente".</p>}
            {!aquecendo && !cartao && (
              <button
                type="button"
                aria-expanded={porque}
                onClick={() => setPorque(!porque)}
                className="flex min-h-12 items-center gap-1 self-start text-[17px] font-medium text-acento-texto"
              >
                {alvo.kg === null ? 'Por que essa meta?' : 'Por que essa carga?'}
                <ChevronDown aria-hidden size={20} className={porque ? 'rotate-180' : ''} />
              </button>
            )}
            {porque && !aquecendo && !cartao && <p className="-mt-1 mb-1 text-[17px] leading-snug">{motivoDaCarga(item, anteriores, regras)}</p>}
          </>
        )}
        {limitado && (
          <section aria-label="Limitação" data-pergunta className="mt-2 rounded-[20px] bg-superficie px-4 py-2.5">
            <p className="text-[17px] leading-snug font-semibold text-erro">{limitado.aviso}</p>
            {limitado.troca && (
              <>
                <p className="mt-1 text-[17px] leading-snug">
                  Trocar por <span className="font-semibold">{limitado.troca.nome}</span>, {limitado.troca.hoje}?
                  {limitado.troca.sempre && limitado.troca.sempre !== limitado.troca.hoje && (
                    <span className="block text-[16px] text-texto-2">Na ficha, entra com {limitado.troca.sempre}.</span>
                  )}
                </p>
                <div className="mt-2 flex gap-2">
                  <BotaoSecundario className="flex-1" disabled={ocupado} onClick={() => limitado.troca!.aoTrocar(false)}>
                    Só hoje
                  </BotaoSecundario>
                  {limitado.troca.sempre && (
                    <BotaoSecundario className="flex-1" disabled={ocupado} onClick={() => limitado.troca!.aoTrocar(true)}>
                      Sempre
                    </BotaoSecundario>
                  )}
                </div>
              </>
            )}
          </section>
        )}
        {sugestao && <CartaoSugestao sugestao={sugestao} ocupado={ocupado} />}
        {trocar && (
          <div className="mt-1 mb-2 flex items-center gap-2">
            <BotaoSecundario className="flex-1 py-1 leading-tight" onClick={aoTrocar}>
              Ainda pesado? Trocar exercício
            </BotaoSecundario>
            <BotaoTexto className="flex-1 leading-tight" onClick={aoNaoPerguntarTroca}>
              Não perguntar mais
            </BotaoTexto>
          </div>
        )}
        {/* O motivo aberto e a oferta de troca tomam o lugar da dica: juntos, não cabem. */}
        {bloco && !porque && !cartao && !trocar && <BlocoDaSerie bloco={bloco} />}
        {aquecendo && (
          <button type="button" onClick={aoCancelarAquecimento} className="min-h-12 self-start text-[17px] font-medium text-acento-texto">
            Ir direto para a série
          </button>
        )}
        <div className="mt-2 empty:hidden">
          <UltimaSerie sessao={sessao} exercicio={item.exercicio} aoCorrigir={aoCorrigir} />
        </div>
      </div>
      <Arrastar rotulo="Concluí a série" desativado={ocupado} aoConcluir={() => aoConcluir(alvo, !!teste)} />
    </div>
  )
}
