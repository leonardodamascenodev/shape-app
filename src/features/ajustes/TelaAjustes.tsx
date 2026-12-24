import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Aviso, BotaoSecundario } from '../../components/controles'
import { Tela } from '../../components/Tela'
import { recalcularMetas } from '../../db/acoes'
import { banco } from '../../db/banco'
import { metasVigentes } from '../../db/dieta'
import type { Perfil } from '../../db/tipos'
import { useAcao } from '../../lib/acao'
import { dataPorExtenso, paraDate } from '../../lib/datas'
import { formatar } from '../../lib/numeros'
import { Relatorio } from '../corrida/Relatorio'
import { TelaGps } from '../corrida/TelaGps'
import { GuiaIniciante } from '../iniciante/GuiaIniciante'
import { ContaDasMetas } from '../onboarding/ContaDasMetas'
import { DIAS, LIBERACAO, LIMITACOES_TEXTO, OBJETIVOS, PERGUNTAS, PREFERENCIAS, SINAIS_TEXTO } from '../onboarding/perguntas'
import { EditarPerfil } from './EditarPerfil'
import { TelaBackup } from './TelaBackup'
import { VersaoInstalada } from './VersaoInstalada'

// Peso e cintura têm histórico próprio: não são editados aqui.
const EDITAVEIS = PERGUNTAS.filter((p) => p.campo !== 'peso' && p.campo !== 'cintura')

const junto = (nomes: string[]) => nomes.join(', ') || 'Nenhuma'

function resumos(p: Perfil): Record<string, string> {
  return {
    nome: p.nome,
    nascimento: paraDate(p.nascimento).toLocaleDateString('pt-BR'),
    sexo: p.sexo === 'feminino' ? 'Feminino' : 'Masculino',
    altura: `${formatar(p.alturaCm)} cm`,
    objetivo: OBJETIVOS[p.objetivo].nome,
    dias: DIAS.filter((d) => p.dias.includes(d.n)).map((d) => d.curto).join(', '),
    minutos: p.minutos === 75 ? '75 min ou mais' : `${p.minutos} min`,
    experiencia: p.experiencia === 'iniciante' ? 'Iniciante' : 'Já treina',
    preferencia: PREFERENCIAS[p.preferencia ?? 'misto'].nome,
    prontidao: p.prontidao.length ? junto(p.prontidao.map((s) => SINAIS_TEXTO[s])) : 'Nada marcado',
    limitacoes: junto(p.limitacoes.map((l) => LIMITACOES_TEXTO[l])),
  }
}

function Linha({ href, nome, children }: { href: string; nome: string; children: ReactNode }) {
  return (
    <li className="border-linha not-last:border-b">
      <a href={href} className="flex min-h-14 items-center gap-3 py-2 pr-3 pl-5 active:bg-controle">
        <span className="text-[17px] font-semibold">{nome}</span>{' '}
        <span className="flex-1 text-right text-[16px] leading-snug text-texto-2">{children}</span>
        <ChevronRight aria-hidden size={20} className="shrink-0 text-texto-2" />
      </a>
    </li>
  )
}

export function TelaAjustes({ perfil, sub }: { perfil: Perfil; sub: string | null }) {
  const { executar, erro, ocupado } = useAcao()
  const dados = useLiveQuery(async () => ({
    pesoKg: (await banco.pesos.orderBy('data').last())?.kg ?? perfil.metas.pesoBase,
    config: await banco.config.get('eu'),
    dieta: await banco.dieta.get('eu'),
  }))
  if (!dados) return null
  const { pesoKg, config, dieta } = dados

  if (sub === 'guia') return <GuiaIniciante perfil={perfil} voltar={{ href: '#/ajustes', nome: 'Ajustes' }} />
  if (sub === 'backup') return <TelaBackup config={config} />
  if (sub === 'gps') return <TelaGps />
  const testeGps = /^gps\/(\d+)$/.exec(sub ?? '')
  if (testeGps) return <Relatorio key={sub} id={Number(testeGps[1])} />
  const pergunta = EDITAVEIS.find((p) => sub === `perfil/${p.campo}`)
  if (pergunta) return <EditarPerfil key={pergunta.campo} perfil={perfil} pesoKg={pesoKg} pergunta={pergunta} />

  const resumo = resumos(perfil)
  return (
    <Tela titulo="Ajustes" voltar={{ href: '#/hoje', nome: 'Hoje' }}>
      <ul className="mt-5 overflow-hidden rounded-[20px] bg-superficie">
        <Linha href="#/ajustes/backup" nome="Backup">
          {config?.ultimoBackup ? dataPorExtenso(config.ultimoBackup) : 'Nenhum ainda'}
        </Linha>
        <Linha href="#/ajustes/guia" nome="Guia do iniciante">
          6 cards
        </Linha>
        <Linha href="#/ajustes/gps" nome="Teste de GPS">
          Experimental
        </Linha>
      </ul>
      <VersaoInstalada />

      <h2 className="mt-9 text-[22px] font-bold tracking-tight">Seu perfil</h2>
      <ul className="mt-3 overflow-hidden rounded-[20px] bg-superficie">
        {EDITAVEIS.map((p) => (
          <Linha key={p.campo} href={`#/ajustes/perfil/${p.campo}`} nome={p.nome}>
            {resumo[p.campo]}
          </Linha>
        ))}
      </ul>

      <h2 className="mt-9 mb-4 text-[22px] font-bold tracking-tight">Suas metas</h2>
      <ContaDasMetas perfil={perfil} metas={metasVigentes(perfil, dieta)} gravidez={dieta?.saude.includes('gravidez')} />
      {pesoKg !== perfil.metas.pesoBase && (
        <BotaoSecundario className="mt-4 w-full" disabled={ocupado} onClick={() => void executar(recalcularMetas)}>
          Recalcular com {formatar(pesoKg)} kg
        </BotaoSecundario>
      )}
      {erro && (
        <div className="mt-3">
          <Aviso>{erro}</Aviso>
        </div>
      )}

      <p className="mt-9 text-[16px] leading-snug text-texto-2">
        {perfil.prontidao.length > 0 && `${LIBERACAO} `}O Shape não substitui acompanhamento de médico, nutricionista ou
        educador físico.
      </p>
    </Tela>
  )
}
