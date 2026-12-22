import { ChevronRight } from 'lucide-react'
import { Tela } from '../../components/Tela'
import type { TreinoFeito } from '../../db/tipos'
import { dataPorExtenso, hora } from '../../lib/datas'
import { Balanco } from './ativo/Balanco'
import { Ficha } from './Ficha'
import { textoSerie } from './textos'

const voltar = { href: '#/treino', nome: 'Treino' }

export function DetalheFeito({ data, feitos }: { data: string; feitos: TreinoFeito[] }) {
  const treino = feitos.find((f) => f.data === data)
  if (!treino) {
    return (
      <Tela titulo="Treino" voltar={voltar}>
        <p className="mt-6 text-[17px]">Esse treino não está mais no histórico.</p>
      </Tela>
    )
  }
  const { sessao } = treino
  return (
    <Tela titulo={treino.ficha.nome} voltar={voltar}>
      <p className="mt-1 text-[17px] text-texto-2 first-letter:uppercase">
        {dataPorExtenso(data)}
        {treino.feitoEm && `, ${hora(treino.feitoEm)}`}
      </p>
      {sessao ? (
        <>
          <Balanco treino={sessao} treinoId={treino.treinoId} anteriores={feitos.filter((f) => f.data < data)} />
          {sessao.esforco && <p className="mt-6 text-[18px] font-medium">Esforço {sessao.esforco} de 10</p>}
          {sessao.nota && <p className="mt-2 text-[18px] leading-snug whitespace-pre-line">{sessao.nota}</p>}
          <div className="mt-6 divide-y divide-linha rounded-[20px] bg-superficie px-5">
            {sessao.itens.map((item) => (
              <section key={item.exercicio} className="py-4">
                <h2 className="text-[19px] leading-snug font-bold">
                  <a href={`#/treino/exercicio/${item.exercicio}/feito/${data}`} className="-my-2 flex min-h-12 items-center justify-between gap-2 active:opacity-60">
                    {item.nome}
                    <ChevronRight aria-hidden size={20} className="shrink-0 text-texto-2" />
                  </a>
                </h2>
                <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[17px] tabular-nums">
                  {item.feitas.map((f) => (
                    <li key={f.em} className={f.aquecimento && 'text-texto-2'}>
                      <span>{textoSerie(item, f)}</span>
                      {f.aquecimento && <span className="block text-[15px]">{f.teste ? 'teste de carga' : 'aquecimento'}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="mt-5 text-[17px] leading-snug">Marcado como feito, sem registrar as séries. Esta era a ficha:</p>
          <div className="mt-3 rounded-[20px] bg-superficie px-5">
            <Ficha treino={treino.ficha} origem={`feito/${data}`} />
          </div>
        </>
      )}
    </Tela>
  )
}
