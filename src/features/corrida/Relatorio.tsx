import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Arrastar } from '../../components/Arrastar'
import { Aviso, BotaoPrincipal, BotaoSecundario, Opcao } from '../../components/controles'
import { Tela } from '../../components/Tela'
import { ErroRegistro } from '../../db/acoes'
import { banco } from '../../db/banco'
import { anotarTeste, apagarTeste, pontosDe } from '../../db/gps'
import type { PontoGps, TesteGps } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import { enviarArquivo } from '../../lib/arquivo'
import { dataLocal, dataPorExtenso, hora } from '../../lib/datas'
import { formatar, lerNumero } from '../../lib/numeros'
import { CampoBateria, erroDaBateria } from './CampoBateria'
import { arquivoGpx } from './gpx'
import { Linha, Lista } from './Lista'
import { calcular, ritmoMedio } from './percurso'
import { km, MOTIVOS, PRECISAO_CONFIAVEL, raio, ritmo, tempo, vezes } from './textos'
import { Tracado } from './Tracado'

const VOLTAR = { href: '#/ajustes/gps', nome: 'Testes' }
const CALOR = { nao: 'Não', pouco: 'Um pouco', demais: 'Demais' } as const
const ENVIO = { enviado: 'Percurso exportado.', baixado: 'O arquivo foi para os downloads.', cancelado: 'Nada foi exportado.' }

function Bateria({ teste }: { teste: TesteGps }) {
  const [inicio, setInicio] = useState(String(teste.bateriaInicio ?? ''))
  const [fim, setFim] = useState(String(teste.bateriaFim ?? ''))
  const { executar, erro, ocupado } = useAcao()
  const { bateriaInicio: a, bateriaFim: b } = teste
  return (
    <>
      <div className="grid grid-cols-2 items-end gap-3">
        <CampoBateria rotulo="Bateria no começo (%)" valor={inicio} aoMudar={setInicio} />
        <CampoBateria rotulo="Bateria no fim (%)" valor={fim} aoMudar={setFim} />
      </div>
      <BotaoSecundario
        className="mt-3 w-full"
        disabled={ocupado}
        onClick={() =>
          void executar(async () => {
            const problema = erroDaBateria(inicio) ?? erroDaBateria(fim)
            if (problema) throw new ErroRegistro(problema)
            await anotarTeste(teste.id!, { bateriaInicio: lerNumero(inicio), bateriaFim: lerNumero(fim) })
          })
        }
      >
        Salvar bateria
      </BotaoSecundario>
      {erro && (
        <div className="mt-3">
          <Aviso>{erro}</Aviso>
        </div>
      )}
      <p role="status" className="mt-3 text-[17px] font-semibold empty:hidden">
        {a !== null && b !== null && (b > a ? 'A bateria subiu: o iPhone estava carregando' : `Gastou ${formatar(a - b)}%`)}
      </p>
    </>
  )
}

function Conteudo({ teste, pontos }: { teste: TesteGps; pontos: PontoGps[] }) {
  const { inicio, fim, eventos } = teste
  const p = useMemo(() => calcular(pontos, { inicio, fim, eventos }), [pontos, inicio, fim, eventos])
  // Pronto antes do toque: o Safari recusa o Compartilhar se houver espera.
  const gpx = useMemo(() => arquivoGpx(p, inicio), [p, inicio])
  const [envio, setEnvio] = useState<string | null>(null)
  const { executar, erro, ocupado } = useAcao()
  const telaFalhou = eventos.some((e) => e.tipo === 'tela-negada' || e.tipo === 'tela-caiu')
  const { horario, precisao, salto, isolado } = p.descartados
  const quando = new Date(inicio)
  return (
    <>
      <p className="mt-2 mb-4 text-[17px] text-texto-2">
        {dataPorExtenso(dataLocal(quando))}, {hora(quando.toISOString())}
      </p>
      <Tracado percurso={p} altura={220} />
      {p.precisaoMedia !== null && p.precisaoMedia > PRECISAO_CONFIAVEL && (
        <div className="mt-3">
          <Aviso>Distância pouco confiável: a precisão média passou de {PRECISAO_CONFIAVEL} m.</Aviso>
        </div>
      )}
      <div className="mt-4">
        <Lista>
          <Linha nome="Distância">{km(p.distancia)} km</Linha>
          <Linha nome="Tempo total">{tempo(p.total)}</Linha>
          <Linha nome="Tempo com sinal">{tempo(p.comSinal)}</Linha>
          <Linha nome="Ritmo médio">{ritmo(ritmoMedio(p))}</Linha>
        </Lista>
      </div>

      <h2 className="mt-8 mb-3 text-[22px] font-bold tracking-tight">Sinal</h2>
      <Lista>
        <Linha nome="Maior intervalo sem sinal, com o app na frente">{p.maiorIntervalo ? tempo(p.maiorIntervalo) : 'Nenhum'}</Linha>
        <Linha nome="GPS demorou a voltar depois de uma saída">{p.maiorRetomada ? tempo(p.maiorRetomada) : 'Não'}</Linha>
        <Linha nome="Precisão média">{p.precisaoMedia === null ? '–' : raio(p.precisaoMedia)}</Linha>
        <Linha nome="Pior precisão">{p.piorPrecisao === null ? '–' : raio(p.piorPrecisao)}</Linha>
        <Linha nome="Um ponto a cada">{p.cadencia === null ? '–' : `${formatar(p.cadencia / 1000)} s`}</Linha>
        <Linha nome="Espera pelo primeiro sinal">{tempo(p.espera)}</Linha>
        <Linha nome="Pontos gravados">{p.recebidos}</Linha>
        <Linha nome="Pontos usados">{p.usados}</Linha>
        <Linha nome="Descartados: precisão ruim">{precisao}</Linha>
        <Linha nome="Descartados: salto impossível">{salto}</Linha>
        <Linha nome="Descartados: isolado ou fora de hora">{isolado + horario}</Linha>
      </Lista>

      <h2 className="mt-8 mb-3 text-[22px] font-bold tracking-tight">Tela e app</h2>
      <Lista>
        <Linha nome="Tela apagou ou o app saiu da frente">{p.saidas.vezes ? `${vezes(p.saidas.vezes)}, ${tempo(p.saidas.tempo)}` : 'Nenhuma vez'}</Linha>
        <Linha nome="App fechado">{vezes(p.fechamentos)}</Linha>
        <Linha nome="Pedido de tela acesa">{telaFalhou ? 'Negado ou caiu' : 'Funcionou'}</Linha>
      </Lista>
      <p className="mt-2 px-1 text-[15px] leading-snug text-texto-2">O iPhone não diz ao app se a tela apagou ou se você trocou de app.</p>

      <h2 className="mt-8 mb-3 text-[22px] font-bold tracking-tight">Falhas</h2>
      {p.falhas.length ? (
        <>
          <Lista>
            {p.falhas.map((f) => (
              <Linha key={f.de} nome={`${hora(new Date(f.de).toISOString())}: ${MOTIVOS[f.motivo]}`}>
                {tempo(f.ate - f.de)}
              </Linha>
            ))}
          </Lista>
          <p className="mt-2 px-1 text-[15px] leading-snug text-texto-2">
            {vezes(p.falhas.length)}, {tempo(p.semSinal)} no total. Nenhuma soma distância.
          </p>
        </>
      ) : (
        <p className="text-[17px]">Nenhuma falha.</p>
      )}

      <h2 className="mt-8 mb-3 text-[22px] font-bold tracking-tight">Bateria</h2>
      <Bateria teste={teste} />

      <h2 className="mt-8 mb-3 text-[22px] font-bold tracking-tight">O celular esquentou demais?</h2>
      <div className="space-y-3">
        {(Object.keys(CALOR) as (keyof typeof CALOR)[]).map((c) => (
          <Opcao key={c} ativa={teste.esquentou === c} desativada={ocupado} aoTocar={() => void executar(() => anotarTeste(teste.id!, { esquentou: c }))}>
            <span className="text-[19px] font-semibold">{CALOR[c]}</span>
          </Opcao>
        ))}
      </div>

      <h2 className="mt-8 mb-2 text-[22px] font-bold tracking-tight">Exportar</h2>
      <p className="mb-3 text-[16px] leading-snug text-texto-2">
        O arquivo mostra onde o percurso começou e terminou. Se foi perto de casa, pense antes de mandar para alguém.
      </p>
      <BotaoPrincipal
        disabled={ocupado || !p.usados}
        onClick={() => {
          setEnvio(null)
          void executar(async () => setEnvio(ENVIO[await enviarArquivo(gpx)]))
        }}
      >
        Exportar GPX
      </BotaoPrincipal>
      <p role="status" className="mt-3 text-[17px] font-medium empty:hidden">
        {envio}
      </p>
      {erro && (
        <div className="mt-3">
          <Aviso>{erro}</Aviso>
        </div>
      )}
      <div className="mt-8">
        <Arrastar
          rotulo="Apagar teste"
          perigo
          desativado={ocupado}
          aoConcluir={() =>
            void executar(async () => {
              await apagarTeste(teste.id!)
              window.location.replace('#/ajustes/gps')
            })
          }
        />
      </div>
    </>
  )
}

export function Relatorio({ id }: { id: number }) {
  const teste = useLiveQuery(async () => (await banco.testesGps.get(id)) ?? null, [id])
  const pontos = useLiveQuery(() => pontosDe(id), [id])
  if (teste === undefined || !pontos) return null
  return (
    <Tela titulo="Relatório" voltar={VOLTAR}>
      {teste ? <Conteudo teste={teste} pontos={pontos} /> : <p className="mt-5 text-[17px]">Esse teste foi apagado.</p>}
    </Tela>
  )
}
