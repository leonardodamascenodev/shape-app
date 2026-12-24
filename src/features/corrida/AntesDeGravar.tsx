import { useEffect, useState } from 'react'
import { Aviso, BotaoPrincipal, BotaoSecundario, Cartao } from '../../components/controles'
import { Tela } from '../../components/Tela'
import { ErroRegistro } from '../../db/acoes'
import { iniciarTeste } from '../../db/gps'
import { useAcao } from '../../lib/acao'
import { lerNumero } from '../../lib/numeros'
import { useTelaAcesa, type EstadoDaTela } from '../../lib/telaAcesa'
import { CampoBateria, erroDaBateria } from './CampoBateria'
import { ComoLiberar } from './ComoLiberar'
import { Linha, Lista } from './Lista'
import { qualidade, raio } from './textos'
import { acompanhar, nesteAppAberto } from './useGravacao'

const TELA: Record<EstadoDaTela, string> = {
  desligada: 'Pedindo…',
  pedindo: 'Pedindo…',
  acesa: 'Ativada',
  negada: 'Negada pelo iPhone',
  caiu: 'Desativada pelo iPhone',
  'sem-suporte': 'Sem suporte',
}

/** Confere localização, tela e sinal. O teste só passa a existir no "Começar a gravar". */
export function AntesDeGravar({ aoCancelar }: { aoCancelar: () => void }) {
  const [precisao, setPrecisao] = useState<number | null>(null)
  const [negada, setNegada] = useState(false)
  const [bateria, setBateria] = useState('')
  const tela = useTelaAcesa(true)
  const { executar, erro, ocupado } = useAcao()

  useEffect(() => {
    if (negada) return
    const desligar = acompanhar((p) => setPrecisao(p.coords.accuracy), () => setNegada(true))
    return desligar
  }, [negada])

  if (negada) {
    return (
      <Tela titulo="Localização negada">
        <Cartao className="mt-5">
          <ComoLiberar />
        </Cartao>
        <BotaoPrincipal className="mt-5" onClick={() => setNegada(false)}>
          Tentar de novo
        </BotaoPrincipal>
        <BotaoSecundario className="mt-3 w-full" onClick={aoCancelar}>
          Voltar
        </BotaoSecundario>
      </Tela>
    )
  }

  const comecar = () =>
    void executar(async () => {
      const problema = erroDaBateria(bateria)
      if (problema) throw new ErroRegistro(problema)
      nesteAppAberto.gravando = true
      try {
        await iniciarTeste({ bateriaInicio: lerNumero(bateria) })
      } catch (e) {
        nesteAppAberto.gravando = false
        throw e
      }
    })
  const telaRuim = tela === 'negada' || tela === 'caiu' || tela === 'sem-suporte'

  return (
    <Tela titulo="Antes de gravar">
      <div className="mt-5" aria-live="polite">
        <Lista>
          <Linha nome="Localização">{precisao === null ? 'Esperando você permitir' : 'Liberada'}</Linha>
          <Linha nome="Tela acesa">{TELA[tela]}</Linha>
          <Linha nome="Sinal">{precisao === null ? 'Procurando…' : `${raio(precisao)}, ${qualidade(precisao)}`}</Linha>
        </Lista>
      </div>
      <div className="mt-4 space-y-3 empty:hidden">
        {telaRuim && (
          <Aviso>A tela pode apagar e interromper o teste. Desligue o Modo Pouca Energia, carregue o iPhone e volte para cá.</Aviso>
        )}
        {precisao !== null && precisao > 1000 && (
          <Aviso>O iPhone está dando só a região. Ligue a Localização Precisa em Ajustes → Privacidade e Segurança → Serviços de Localização → Sites do Safari.</Aviso>
        )}
        {precisao !== null && precisao > 30 && precisao <= 1000 && <Aviso>Sinal ruim. Vá para um lugar aberto e espere melhorar.</Aviso>}
      </div>
      <Cartao className="mt-4 text-[17px] leading-snug">
        <ul className="list-disc space-y-2 pl-5">
          <li>Desligue o Modo Pouca Energia: ele pode apagar a tela.</li>
          <li>Não aperte o botão lateral: com a tela apagada, o iPhone para de gravar.</li>
          <li>Não troque de app durante o teste.</li>
        </ul>
      </Cartao>
      <div className="mt-5">
        <CampoBateria rotulo="Bateria agora (%), se quiser medir o gasto" valor={bateria} aoMudar={setBateria} />
      </div>
      {erro && (
        <div className="mt-3">
          <Aviso>{erro}</Aviso>
        </div>
      )}
      {precisao !== null && (
        <BotaoPrincipal className="mt-5" disabled={ocupado} onClick={comecar}>
          Começar a gravar
        </BotaoPrincipal>
      )}
      <BotaoSecundario className="mt-3 w-full" disabled={ocupado} onClick={aoCancelar}>
        Cancelar
      </BotaoSecundario>
    </Tela>
  )
}
