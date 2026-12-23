import { BotaoSecundario } from '../../../components/controles'
import type { Guiado } from '../../../db/tipos'
import { daMesmaFaixa, estimativa, meta, ofereceVoltar, perguntaIntermediario, POUCAS_NA_TENTATIVA, sugerir, validas, type ItemSessao, type Regras } from '../cargas'
import { subida } from '../degraus'
import { info } from '../exercicios'
import { naoTentar, recusarVolta, refazerTeste, tentar, voltarCarga, type Sessao } from '../sessao'
import { cargaDeTrabalho } from '../series'
import { inicioDoNovoTeste } from '../teste'
import { motivoDaCarga, textoCarga, textoDaVolta, textoSerie } from '../textos'
import { pausaMuitoLonga, voltou } from '../volta'

/** O app sugere, a pessoa decide. Sem tocar em nada, vale a meta que está na tela. */
export type Sugestao = { texto: string; acoes: { rotulo: string; aoTocar: () => void }[] }

type Acoes = {
  mudar: (f: (s: Sessao) => Sessao) => void
  aoTrocar: () => void
  aoAnotarDegrau: () => void
  aoSemIntermediario: () => void
}

/** No máximo uma por vez, na ordem do que mais muda a série. */
export function sugestaoDaVez(item: ItemSessao, anteriores: ItemSessao[], regras: Regras, guiado: Guiado | undefined, { mudar, aoTrocar, aoAnotarDegrau, aoSemIntermediario }: Acoes): Sugestao | null {
  const id = item.exercicio
  const carga = (kg: number) => textoCarga(id, kg)
  const voltar = ofereceVoltar(item, anteriores, regras)
  if (voltar) {
    const faltaram = meta({ ...item, feitas: [] }, anteriores, regras).n - validas(item)[0]!.n
    return {
      texto: faltaram >= 3 ? `A carga nova pesou: saíram ${faltaram} repetições a menos que a meta.` : 'Como foi com a carga nova? Se pesou, dá para voltar à anterior.',
      acoes: [{ rotulo: `Voltar a ${carga(voltar.kg)}`, aoTocar: () => mudar((s) => voltarCarga(s, voltar.kg, voltar.n, new Date())) }],
    }
  }
  const ultima = daMesmaFaixa(item, anteriores)[0]
  if (validas(item).length || !ultima) return null
  const { motivo } = sugerir(item, anteriores, regras)
  if (motivo === 'teste') return null
  if (voltou(item)) {
    const normal = meta({ ...item, retorno: undefined }, anteriores, regras)
    const temTeste = pausaMuitoLonga(item) && regras.inicial !== undefined && !['corpo', 'nenhuma'].includes(info(id).carga)
    return {
      texto: textoDaVolta(item, anteriores, regras),
      acoes: [
        ...(temTeste ? [{ rotulo: 'Refazer teste', aoTocar: () => mudar((s) => refazerTeste(s, inicioDoNovoTeste(id, cargaDeTrabalho(ultima), regras.degrau), new Date())) }] : []),
        { rotulo: `Seguir com ${textoSerie(item, normal)}`, aoTocar: () => mudar(recusarVolta) },
      ],
    }
  }
  const meio = !guiado?.semIntermediario && perguntaIntermediario(item, anteriores, regras)
  if (meio) {
    return {
      texto: `O próximo passo é grande. Existe algum peso entre ${carga(meio.de)} e ${carga(meio.para)}?`,
      acoes: [
        { rotulo: 'Tem', aoTocar: aoAnotarDegrau },
        { rotulo: 'Não tem', aoTocar: aoSemIntermediario },
      ],
    }
  }
  if (motivo === 'limite') {
    if (item.semTentar) return null
    const pesada = estimativa(ultima, subida(id, cargaDeTrabalho(ultima), regras), regras) < POUCAS_NA_TENTATIVA
    return {
      texto: motivoDaCarga(item, anteriores, regras),
      acoes: [
        { rotulo: 'Trocar exercício', aoTocar: aoTrocar },
        ...(pesada ? [{ rotulo: `Continuar com ${carga(cargaDeTrabalho(ultima))}`, aoTocar: () => mudar(naoTentar) }] : []),
        { rotulo: `Tentar ${carga(subida(id, cargaDeTrabalho(ultima), regras).kg)}`, aoTocar: () => mudar(tentar) },
      ],
    }
  }
  return null
}

export function CartaoSugestao({ sugestao, ocupado }: { sugestao: Sugestao; ocupado: boolean }) {
  return (
    <section aria-label="Sugestão" data-pergunta className="mt-3 rounded-[20px] bg-superficie px-4 py-3">
      <p className="text-[17px] leading-snug font-semibold">{sugestao.texto}</p>
      <div className={`mt-2 flex gap-2 ${sugestao.acoes.length > 2 ? 'flex-col' : ''}`}>
        {sugestao.acoes.map(({ rotulo, aoTocar }) => (
          <BotaoSecundario key={rotulo} className="flex-1 py-1 leading-tight" disabled={ocupado} onClick={aoTocar}>
            {rotulo}
          </BotaoSecundario>
        ))}
      </div>
    </section>
  )
}
