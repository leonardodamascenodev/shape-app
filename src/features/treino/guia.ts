import { EXERCICIOS, info, proibido, type Limitacao } from './exercicios'

export type Musculo =
  | 'Peito'
  | 'Ombros'
  | 'Ombro posterior'
  | 'Costas'
  | 'Bíceps'
  | 'Tríceps'
  | 'Antebraço'
  | 'Quadríceps'
  | 'Posterior de coxa'
  | 'Glúteos'
  | 'Panturrilhas'
  | 'Abdômen'
  | 'Lombar'

type Guia = { primario: Musculo; secundarios: Musculo[]; dicas: string[]; erros: string[] }

export const GUIA: Record<string, Guia> = {
  'supino-reto': {
    primario: 'Peito',
    secundarios: ['Tríceps', 'Ombros'],
    dicas: [
      'Pés firmes no chão e escápulas juntas, apertadas no banco.',
      'Pegue um pouco além da largura dos ombros.',
      'Desça a barra controlada até a linha dos mamilos.',
      'Cotovelos a mais ou menos 45° a 70° do tronco.',
      'Treine com alguém por perto ou com as travas de segurança.',
    ],
    erros: ['Quicar a barra no peito.', 'Tirar o quadril do banco.', 'Abrir os cotovelos na linha dos ombros.'],
  },
  'supino-halteres': {
    primario: 'Peito',
    secundarios: ['Tríceps', 'Ombros'],
    dicas: [
      'Leve os halteres ao banco apoiados nas coxas.',
      'Escápulas juntas e pés firmes no chão.',
      'Desça até os halteres ficarem ao lado do peito.',
      'Suba aproximando os halteres, sem bater um no outro.',
    ],
    erros: ['Descer rápido demais.', 'Deixar os punhos dobrarem para trás.'],
  },
  'supino-inclinado-halteres': {
    primario: 'Peito',
    secundarios: ['Ombros', 'Tríceps'],
    dicas: [
      'Banco entre 30° e 45°.',
      'Escápulas juntas do começo ao fim.',
      'Desça até a parte de cima do peito alongar.',
      'Suba com os punhos retos, acima dos cotovelos.',
    ],
    erros: ['Inclinar demais o banco: vira exercício de ombro.', 'Encurtar a descida.'],
  },
  'supino-inclinado-maquina': {
    primario: 'Peito',
    secundarios: ['Ombros', 'Tríceps'],
    dicas: [
      'Ajuste o banco para os pegadores ficarem na parte de cima do peito.',
      'Costas e cabeça apoiadas.',
      'Empurre sem travar os cotovelos com força.',
      'Volte devagar até alongar o peito.',
    ],
    erros: ['Subir os ombros em direção às orelhas.', 'Soltar o peso na volta.'],
  },
  'supino-maquina': {
    primario: 'Peito',
    secundarios: ['Tríceps', 'Ombros'],
    dicas: [
      'Ajuste o banco para os pegadores ficarem no meio do peito.',
      'Escápulas juntas e costas apoiadas.',
      'Empurre até quase esticar os braços.',
      'Volte em 2 segundos, sem encostar as placas.',
    ],
    erros: ['Desencostar as costas.', 'Fazer meia repetição com carga demais.'],
  },
  'crucifixo-maquina': {
    primario: 'Peito',
    secundarios: ['Ombros'],
    dicas: [
      'Pegadores na altura do peito.',
      'Cotovelos levemente dobrados e parados nesse ângulo.',
      'Feche como num abraço e segure 1 segundo.',
      'Abra devagar até sentir alongar, sem dor no ombro.',
    ],
    erros: ['Empurrar com as mãos em vez de fechar os braços.', 'Abrir além do confortável.'],
  },
  'desenvolvimento-halteres': {
    primario: 'Ombros',
    secundarios: ['Tríceps'],
    dicas: [
      'Encosto quase reto e abdômen firme.',
      'Comece com os halteres na altura das orelhas.',
      'Cotovelos um pouco à frente do corpo.',
      'Suba até quase esticar os braços.',
    ],
    erros: ['Arquear a lombar para empurrar.', 'Descer só até a metade.'],
  },
  'desenvolvimento-maquina': {
    primario: 'Ombros',
    secundarios: ['Tríceps'],
    dicas: [
      'Ajuste o banco para os pegadores ficarem na altura dos ombros.',
      'Costas apoiadas e abdômen firme.',
      'Empurre para cima sem travar os cotovelos.',
      'Volte devagar até a altura das orelhas.',
    ],
    erros: ['Encolher os ombros ao subir.', 'Desencostar a lombar.'],
  },
  'elevacao-lateral-halteres': {
    primario: 'Ombros',
    secundarios: [],
    dicas: [
      'Cotovelos levemente dobrados.',
      'Suba os braços para os lados até a altura dos ombros.',
      'Pense em levar os cotovelos, não as mãos.',
      'Desça em 2 segundos.',
    ],
    erros: ['Balançar o corpo para subir.', 'Usar carga demais e encolher os ombros.'],
  },
  'elevacao-lateral-polia': {
    primario: 'Ombros',
    secundarios: [],
    dicas: [
      'Polias na posição mais baixa, cabos cruzados.',
      'Tronco firme e cotovelos levemente dobrados.',
      'Abra os braços até a altura dos ombros.',
      'Volte devagar, mantendo o cabo esticado.',
    ],
    erros: ['Subir acima dos ombros com dor.', 'Puxar com impulso.'],
  },
  'remada-curvada': {
    primario: 'Costas',
    secundarios: ['Bíceps', 'Ombro posterior', 'Lombar'],
    dicas: [
      'Incline o tronco com a coluna reta e os joelhos levemente dobrados.',
      'Abdômen firme do começo ao fim.',
      'Puxe a barra em direção ao umbigo.',
      'Junte as escápulas no alto e desça controlando.',
    ],
    erros: ['Arredondar as costas.', 'Levantar o tronco para ajudar a puxar.'],
  },
  'remada-unilateral': {
    primario: 'Costas',
    secundarios: ['Bíceps', 'Ombro posterior'],
    dicas: [
      'Apoie um joelho e uma mão no banco, costas retas.',
      'Deixe o braço esticar embaixo.',
      'Puxe o cotovelo para trás, perto do corpo.',
      'Faça todas as repetições de um lado e depois do outro.',
    ],
    erros: ['Girar o tronco para subir o halter.', 'Puxar só com o braço.'],
  },
  'remada-peito-apoiado': {
    primario: 'Costas',
    secundarios: ['Bíceps', 'Ombro posterior'],
    dicas: [
      'Peito firme no apoio o tempo todo.',
      'Estique os braços embaixo.',
      'Puxe os cotovelos para trás e junte as escápulas.',
      'Desça em 2 segundos.',
    ],
    erros: ['Tirar o peito do apoio.', 'Encolher os ombros.'],
  },
  'remada-baixa': {
    primario: 'Costas',
    secundarios: ['Bíceps', 'Ombro posterior'],
    dicas: [
      'Joelhos levemente dobrados e tronco reto.',
      'Puxe o pegador até o abdômen.',
      'Junte as escápulas e segure 1 segundo.',
      'Volte até os braços esticarem, sem curvar a lombar.',
    ],
    erros: ['Balançar o tronco para frente e para trás.', 'Puxar com os ombros encolhidos.'],
  },
  'puxada-frontal': {
    primario: 'Costas',
    secundarios: ['Bíceps'],
    dicas: [
      'Trave as coxas no apoio.',
      'Pegue além da largura dos ombros.',
      'Puxe a barra até a parte de cima do peito.',
      'Pense em levar os cotovelos para baixo.',
      'Suba devagar até esticar os braços.',
    ],
    erros: ['Puxar por trás da nuca.', 'Deitar o tronco para trás.'],
  },
  'barra-fixa': {
    primario: 'Costas',
    secundarios: ['Bíceps'],
    dicas: [
      'Pegue além da largura dos ombros.',
      'Comece com os braços esticados e os ombros firmes.',
      'Suba até o queixo passar da barra.',
      'Desça controlando até o fim.',
      'Se não sair o mínimo de repetições, troque pela puxada.',
    ],
    erros: ['Dar impulso com as pernas.', 'Descer só até a metade.'],
  },
  'puxada-neutra': {
    primario: 'Costas',
    secundarios: ['Bíceps'],
    dicas: [
      'Use o triângulo, com as palmas se olhando.',
      'Trave as coxas no apoio.',
      'Puxe até a parte de cima do peito.',
      'Suba devagar até alongar as costas.',
    ],
    erros: ['Jogar o corpo para trás.', 'Soltar o peso na subida.'],
  },
  'face-pull': {
    primario: 'Ombro posterior',
    secundarios: ['Costas'],
    dicas: [
      'Polia na altura do rosto, com a corda.',
      'Puxe em direção à testa, abrindo a corda.',
      'Cotovelos altos, na linha dos ombros.',
      'Segure 1 segundo com as escápulas juntas.',
    ],
    erros: ['Usar carga demais e puxar com o corpo.', 'Baixar os cotovelos.'],
  },
  'crucifixo-inverso': {
    primario: 'Ombro posterior',
    secundarios: ['Costas'],
    dicas: [
      'Peito apoiado e pegadores na altura dos ombros.',
      'Cotovelos levemente dobrados.',
      'Abra os braços para trás até a linha do corpo.',
      'Volte devagar, sem encostar as placas.',
    ],
    erros: ['Encolher os ombros.', 'Dar impulso para abrir.'],
  },
  'rosca-direta': {
    primario: 'Bíceps',
    secundarios: ['Antebraço'],
    dicas: [
      'Mãos na largura dos ombros, palmas para cima.',
      'Cotovelos parados ao lado do corpo.',
      'Suba até contrair o bíceps.',
      'Desça em 2 segundos até quase esticar.',
    ],
    erros: ['Balançar o tronco.', 'Levar os cotovelos para frente.'],
  },
  'rosca-martelo': {
    primario: 'Bíceps',
    secundarios: ['Antebraço'],
    dicas: [
      'Palmas viradas uma para a outra.',
      'Cotovelos parados ao lado do corpo.',
      'Suba até o halter chegar perto do ombro.',
      'Desça controlando.',
    ],
    erros: ['Balançar o corpo.', 'Girar o punho no meio do caminho.'],
  },
  'rosca-inclinada': {
    primario: 'Bíceps',
    secundarios: ['Antebraço'],
    dicas: [
      'Banco entre 45° e 60°, costas apoiadas.',
      'Deixe os braços caírem atrás do corpo.',
      'Suba sem levar os cotovelos para frente.',
      'Desça até esticar: o alongamento é o ponto forte.',
    ],
    erros: ['Usar a mesma carga da rosca em pé.', 'Encurtar a descida.'],
  },
  'triceps-testa': {
    primario: 'Tríceps',
    secundarios: [],
    dicas: [
      'Deitado, braços esticados acima dos ombros.',
      'Dobre só os cotovelos e leve a barra perto da testa.',
      'Cotovelos apontados para cima, sem abrir.',
      'Estique os braços sem mover os ombros.',
    ],
    erros: ['Abrir os cotovelos.', 'Descer rápido em direção ao rosto.'],
  },
  'triceps-corda': {
    primario: 'Tríceps',
    secundarios: [],
    dicas: [
      'Cotovelos colados no corpo.',
      'Empurre a corda para baixo até esticar os braços.',
      'Abra a corda no final e segure 1 segundo.',
      'Volte até os antebraços passarem da horizontal.',
    ],
    erros: ['Deixar os cotovelos subirem.', 'Empurrar com o peso do corpo.'],
  },
  'agachamento-livre': {
    primario: 'Quadríceps',
    secundarios: ['Glúteos', 'Posterior de coxa', 'Lombar'],
    dicas: [
      'Barra apoiada no trapézio, não no pescoço.',
      'Pés na largura dos ombros, pontas levemente para fora.',
      'Desça até a coxa ficar paralela ao chão, ou até onde a coluna ficar reta.',
      'Joelhos na direção dos pés.',
      'Use o suporte com as barras de segurança.',
    ],
    erros: ['Deixar os joelhos caírem para dentro.', 'Tirar os calcanhares do chão.', 'Arredondar a lombar no fundo.'],
  },
  'agachamento-hack': {
    primario: 'Quadríceps',
    secundarios: ['Glúteos'],
    dicas: [
      'Costas e ombros apoiados na máquina.',
      'Pés no meio da plataforma, na largura dos ombros.',
      'Desça controlando até onde o quadril ficar apoiado.',
      'Suba empurrando com o pé inteiro.',
    ],
    erros: ['Travar os joelhos com força no alto.', 'Descer solto.'],
  },
  'agachamento-bulgaro': {
    primario: 'Quadríceps',
    secundarios: ['Glúteos', 'Posterior de coxa'],
    dicas: [
      'Peito do pé de trás apoiado no banco.',
      'O pé da frente fica longe o bastante para o calcanhar não subir.',
      'Desça reto, com o tronco firme.',
      'Faça todas as repetições de uma perna e depois da outra.',
    ],
    erros: ['Empurrar com a perna de trás.', 'Deixar o joelho da frente cair para dentro.'],
  },
  'leg-press': {
    primario: 'Quadríceps',
    secundarios: ['Glúteos', 'Posterior de coxa'],
    dicas: [
      'Costas e quadril colados no banco.',
      'Pés na largura dos ombros, no meio da plataforma.',
      'Desça até os joelhos chegarem perto de 90°.',
      'Empurre com o pé inteiro, sem travar os joelhos.',
    ],
    erros: ['Descer tanto que o quadril sai do banco.', 'Apoiar as mãos nos joelhos.'],
  },
  stiff: {
    primario: 'Posterior de coxa',
    secundarios: ['Glúteos', 'Lombar'],
    dicas: [
      'Barra perto das coxas e joelhos levemente dobrados.',
      'Leve o quadril para trás, com a coluna reta.',
      'Desça até sentir alongar atrás da coxa.',
      'Suba levando o quadril para frente.',
    ],
    erros: ['Arredondar as costas.', 'Transformar em agachamento.', 'Afastar a barra do corpo.'],
  },
  'mesa-flexora': {
    primario: 'Posterior de coxa',
    secundarios: ['Panturrilhas'],
    dicas: [
      'O rolo fica logo acima dos calcanhares.',
      'Joelhos alinhados com o eixo da máquina.',
      'Dobre até o rolo chegar perto do glúteo.',
      'Desça em 2 a 3 segundos.',
    ],
    erros: ['Levantar o quadril do banco.', 'Soltar o peso na volta.'],
  },
  'cadeira-flexora': {
    primario: 'Posterior de coxa',
    secundarios: ['Panturrilhas'],
    dicas: [
      'Joelhos alinhados com o eixo da máquina.',
      'Trave bem o apoio sobre as coxas.',
      'Puxe os calcanhares para baixo e para trás.',
      'Volte devagar até quase esticar.',
    ],
    erros: ['Desencostar as costas.', 'Fazer meia repetição.'],
  },
  'elevacao-pelvica': {
    primario: 'Glúteos',
    secundarios: ['Posterior de coxa'],
    dicas: [
      'Parte de cima das costas apoiada no banco.',
      'Barra sobre o quadril, com a almofada.',
      'Suba até o corpo ficar reto dos ombros aos joelhos.',
      'Aperte o glúteo por 1 segundo no alto.',
    ],
    erros: ['Arquear a lombar para subir mais.', 'Empurrar com a ponta dos pés.'],
  },
  'cadeira-abdutora': {
    primario: 'Glúteos',
    secundarios: [],
    dicas: [
      'Costas apoiadas e joelhos no apoio.',
      'Abra as pernas até onde conseguir sem impulso.',
      'Segure 1 segundo aberto.',
      'Feche devagar, sem bater as placas.',
    ],
    erros: ['Dar impulso com o tronco.', 'Fechar rápido.'],
  },
  'gluteo-polia': {
    primario: 'Glúteos',
    secundarios: ['Posterior de coxa'],
    dicas: [
      'Tornozeleira presa na polia baixa.',
      'Segure no aparelho e deixe o tronco firme.',
      'Leve a perna para trás apertando o glúteo.',
      'Faça todas as repetições de um lado e depois do outro.',
    ],
    erros: ['Arquear a lombar para subir mais.', 'Balançar a perna.'],
  },
  'cadeira-extensora': {
    primario: 'Quadríceps',
    secundarios: [],
    dicas: [
      'Joelhos alinhados com o eixo da máquina.',
      'O rolo fica logo acima dos pés.',
      'Suba até esticar e segure 1 segundo.',
      'Desça em 2 a 3 segundos.',
    ],
    erros: ['Chutar o peso com impulso.', 'Tirar o quadril do banco.'],
  },
  'panturrilha-em-pe': {
    primario: 'Panturrilhas',
    secundarios: [],
    dicas: [
      'Ponta dos pés no apoio, calcanhares livres.',
      'Desça até alongar bem.',
      'Suba o máximo que conseguir e segure 1 segundo.',
      'Joelhos quase esticados.',
    ],
    erros: ['Quicar embaixo.', 'Fazer o movimento curto.'],
  },
  'panturrilha-sentado': {
    primario: 'Panturrilhas',
    secundarios: [],
    dicas: [
      'Apoio firme logo acima dos joelhos.',
      'Desça os calcanhares até alongar.',
      'Suba o máximo e segure 1 segundo.',
      'Mantenha o ritmo lento.',
    ],
    erros: ['Quicar embaixo.', 'Usar carga que encurta o movimento.'],
  },
  'elevacao-pernas': {
    primario: 'Abdômen',
    secundarios: [],
    dicas: [
      'Pendurado ou apoiado nos antebraços, corpo parado.',
      'Suba as pernas enrolando o quadril para cima.',
      'Desça devagar, sem balançar.',
      'Se ficar difícil, dobre os joelhos.',
    ],
    erros: ['Balançar o corpo.', 'Subir só as pernas, sem enrolar o quadril.'],
  },
  'abdominal-polia': {
    primario: 'Abdômen',
    secundarios: [],
    dicas: [
      'De joelhos, com a corda ao lado da cabeça.',
      'Enrole a coluna levando os cotovelos às coxas.',
      'O quadril fica parado.',
      'Volte devagar até alongar o abdômen.',
    ],
    erros: ['Puxar com os braços.', 'Sentar para trás em vez de enrolar.'],
  },
  prancha: {
    primario: 'Abdômen',
    secundarios: ['Lombar'],
    dicas: [
      'Cotovelos embaixo dos ombros.',
      'Corpo reto da cabeça aos calcanhares.',
      'Aperte o abdômen e o glúteo.',
      'Respire normalmente e pare quando o quadril cair.',
    ],
    erros: ['Deixar o quadril cair.', 'Subir demais o quadril.', 'Prender a respiração.'],
  },
}

/** Trocas para quando o aparelho está ocupado: mesmo músculo, fora da ficha, com compostos no lugar de compostos. */
export function alternativas(id: string, naFicha: string[], limitacoes: Limitacao[]): string[] {
  const natureza = (outro: string) => (info(outro).composto === info(id).composto ? 0 : 1)
  return Object.keys(EXERCICIOS)
    .filter(
      (outro) =>
        outro !== id &&
        !naFicha.includes(outro) &&
        !proibido(outro, limitacoes) &&
        GUIA[outro]?.primario === GUIA[id]?.primario,
    )
    .sort((a, b) => natureza(a) - natureza(b))
}
