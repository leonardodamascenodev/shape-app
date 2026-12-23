import { Tela } from '../../../components/Tela'
import { alvoDe, metasVigentes } from '../../../db/dieta'
import type { Dieta, Perfil } from '../../../db/tipos'
import { ContaDasMetas } from '../../onboarding/ContaDasMetas'
import { FONTES } from '../ingredientes'
import { Nota, Subtitulo } from './partes'
import { LEIA_O_ROTULO, NUTRICIONISTA, SUGESTAO } from './textos'

export function Numeros({ perfil, dieta }: { perfil: Perfil; dieta: Dieta }) {
  return (
    <Tela titulo="Por que esses números?" voltar={{ href: '#/dieta', nome: 'Dieta' }}>
      <div className="mt-5">
        <ContaDasMetas perfil={perfil} metas={metasVigentes(perfil, dieta)} gravidez={dieta.saude.includes('gravidez')} />
      </div>
      <Subtitulo>Como o cardápio é montado</Subtitulo>
      <div className="space-y-3 text-[17px] leading-snug">
        <p>O app escolhe receitas prontas e ajusta os gramas até o dia ficar a menos de 5% da meta de calorias e a menos de 10% da de proteína.</p>
        <p>A gordura pode passar da meta, até {alvoDe(perfil, dieta).gord} g: 1,2 g por quilo ou 35% das calorias, o que for menor.</p>
        {dieta.modo === 'marmita' && <p>No modo Marmita, os potes têm todos os mesmos gramas. Café, lanches e ceia fecham a conta de cada dia. Se não bastar, a marmita muda, igual em todas.</p>}
        <p>Almoço e jantar têm legume ou verdura, todo dia tem fruta, e carne vermelha fica em até 4 das 14 refeições principais, como no Guia Alimentar para a População Brasileira.{dieta.modo === 'marmita' && ' Nas marmitas, isso vale quando o frango está entre as proteínas: sem ele, segue a sua escolha.'}</p>
        <p>Quando um dia não fecha, o app diz o que falta. Ele não corta comida para compensar o que passou.</p>
      </div>
      <Subtitulo>De onde vêm os valores</Subtitulo>
      <ul className="list-disc space-y-2 pl-5 text-[17px] leading-snug">
        <li>{FONTES.TACO}: quase todos os alimentos.</li>
        <li>{FONTES.IBGE}: leite e pasta de amendoim, que a TACO não traz com valores, e as medidas caseiras.</li>
        <li>Rótulo: só o que você digitar.</li>
      </ul>
      <Nota>Cada alimento diz se o peso é cru ou cozido. Pese do jeito que está escrito.</Nota>
      <Nota>{LEIA_O_ROTULO}</Nota>
      <Nota>
        {SUGESTAO} {dieta.saude.length > 0 && NUTRICIONISTA}
      </Nota>
    </Tela>
  )
}
