import type { Ponto } from './guia'

export type Item = {
  texto: string
  /** Onde fica na foto inicial. Sem ele, a peça não aparece, e o item sai sem número. */
  em?: Ponto
}

export type Pegada = { tipo: 'pronada' | 'supinada' | 'neutra'; palmas: string; largura: string }

/** O que vem antes do movimento. No máximo 3 itens por passo, contando a pegada. */
export type Preparo = {
  ajuste: Item[]
  pegada?: Pegada
  posicao: Item[]
  /** Exemplo para "Minha regulagem". Ausente quando não há o que regular. */
  regulagem?: string
}

const pino = (em?: Ponto): Item => ({ texto: 'Confira o pino antes de começar', ...(em && { em }) })
const anilhas = (em?: Ponto): Item => ({ texto: 'Anilhas iguais dos dois lados', ...(em && { em }) })
const barra = (em?: Ponto): Item => ({ texto: 'Anilhas iguais, presas com a presilha', ...(em && { em }) })
const halteres: Item = { texto: 'Comece com halteres leves' }

const BANCO = 'banco no 4'
const BANCO_E_ENCOSTO = 'banco no 4, encosto no 2'
const POLIA = 'polia no 1, pino no 3'

export const PREPARO: Record<string, Preparo> = {
  // Peito e ombro
  'supino-reto': {
    ajuste: [{ texto: 'Travas de segurança na altura do peito', em: [385, 325] }, { texto: 'Suporte ao alcance dos braços', em: [245, 75] }, barra([445, 65])],
    pegada: { tipo: 'pronada', palmas: 'Palmas para os pés', largura: 'Um pouco mais aberta que os ombros' },
    posicao: [{ texto: 'Costas e quadril colados no banco', em: [265, 195] }, { texto: 'Pés firmes no chão', em: [215, 382] }],
    regulagem: 'suporte no 8, travas no 4',
  },
  'supino-halteres': {
    ajuste: [{ texto: 'Banco reto e firme', em: [330, 270] }, halteres],
    pegada: { tipo: 'pronada', palmas: 'Palmas para os pés', largura: 'Halteres acima dos ombros' },
    posicao: [{ texto: 'Costas e quadril colados no banco', em: [345, 225] }, { texto: 'Pés firmes no chão', em: [500, 305] }],
  },
  'supino-smith': {
    ajuste: [
      { texto: 'Travas logo abaixo da altura do peito', em: [428, 170] },
      { texto: 'Banco: barra cai no meio do peito', em: [345, 265] },
      { texto: 'Gire a barra para soltar e para prender', em: [265, 72] },
    ],
    pegada: { tipo: 'pronada', palmas: 'Palmas para os pés', largura: 'Um pouco mais aberta que os ombros' },
    posicao: [{ texto: 'Costas e quadril colados no banco', em: [325, 185] }, { texto: 'Pés firmes no chão', em: [285, 365] }],
    regulagem: 'travas no 5, banco na 2ª marca',
  },
  'supino-inclinado-halteres': {
    ajuste: [{ texto: 'Encosto entre 30° e 45°', em: [435, 150] }, halteres],
    pegada: { tipo: 'pronada', palmas: 'Palmas para os pés', largura: 'Halteres acima dos ombros' },
    posicao: [{ texto: 'Costas coladas no encosto', em: [360, 190] }, { texto: 'Pés firmes no chão', em: [310, 385] }],
    regulagem: 'encosto no 3',
  },
  'supino-inclinado-maquina': {
    ajuste: [{ texto: 'Banco: pegadores no alto do peito', em: [230, 230] }, anilhas([165, 330])],
    pegada: { tipo: 'pronada', palmas: 'Palmas para a frente', largura: 'Um pouco mais aberta que os ombros' },
    posicao: [{ texto: 'Costas e cabeça no encosto', em: [325, 290] }, { texto: 'Pés firmes no chão' }],
    regulagem: BANCO,
  },
  'supino-maquina': {
    ajuste: [{ texto: 'Banco: pegadores no meio do peito', em: [180, 145] }, pino()],
    pegada: { tipo: 'pronada', palmas: 'Palmas para a frente', largura: 'Um pouco mais aberta que os ombros' },
    posicao: [{ texto: 'Costas coladas no encosto', em: [265, 190] }, { texto: 'Pés firmes no chão', em: [300, 380] }],
    regulagem: BANCO_E_ENCOSTO,
  },
  'crucifixo-maquina': {
    ajuste: [{ texto: 'Banco: pegadores na altura do peito', em: [190, 140] }, pino()],
    pegada: { tipo: 'neutra', palmas: 'Palmas uma para a outra', largura: 'Braços abertos, meio dobrados' },
    posicao: [{ texto: 'Costas coladas no encosto', em: [330, 180] }, { texto: 'Pés firmes no chão', em: [265, 380] }],
    regulagem: 'banco no 4, braços no 2',
  },
  'desenvolvimento-halteres': {
    ajuste: [{ texto: 'Encosto quase reto', em: [365, 230] }, halteres],
    pegada: { tipo: 'pronada', palmas: 'Palmas para a frente', largura: 'Halteres ao lado da orelha' },
    posicao: [{ texto: 'Costas coladas no encosto', em: [325, 205] }, { texto: 'Pés firmes no chão', em: [275, 385] }],
    regulagem: 'encosto no 6',
  },
  'desenvolvimento-maquina': {
    ajuste: [{ texto: 'Banco: pegadores na altura do ombro', em: [225, 118] }, pino()],
    pegada: { tipo: 'neutra', palmas: 'Palmas uma para a outra', largura: 'Mãos na linha dos ombros' },
    posicao: [{ texto: 'Costas coladas no encosto', em: [300, 190] }, { texto: 'Pés firmes no chão', em: [235, 380] }],
    regulagem: BANCO,
  },
  'elevacao-lateral-halteres': {
    ajuste: [halteres, { texto: 'Espaço livre dos dois lados' }],
    pegada: { tipo: 'neutra', palmas: 'Palmas para o corpo', largura: 'Halteres ao lado das coxas' },
    posicao: [{ texto: 'Braços um pouco à frente do corpo', em: [350, 165] }, { texto: 'Pés na largura do quadril', em: [300, 335] }],
  },
  'elevacao-lateral-polia': {
    ajuste: [{ texto: 'Polia embaixo, do lado oposto ao braço', em: [492, 355] }, pino()],
    pegada: { tipo: 'pronada', palmas: 'Palma para o corpo', largura: 'Uma mão por vez' },
    posicao: [{ texto: 'Braço um pouco à frente do corpo', em: [318, 195] }, { texto: 'Pés na largura do quadril', em: [360, 392] }],
    regulagem: POLIA,
  },
  // Costas
  'remada-curvada': {
    ajuste: [barra([235, 250]), { texto: 'Tire a barra do suporte, não do chão' }],
    pegada: { tipo: 'pronada', palmas: 'Palmas para o corpo', largura: 'Um pouco mais aberta que os ombros' },
    posicao: [{ texto: 'Tronco inclinado, costas retas', em: [360, 110] }, { texto: 'Joelhos meio dobrados', em: [325, 315] }],
  },
  'remada-unilateral': {
    ajuste: [{ texto: 'Banco reto e firme', em: [250, 265] }, halteres],
    pegada: { tipo: 'neutra', palmas: 'Palma para o corpo', largura: 'Mão embaixo do ombro' },
    posicao: [{ texto: 'Mão e joelho apoiados no banco', em: [200, 220] }, { texto: 'Costas retas, como uma mesa', em: [380, 100] }],
  },
  'remada-maquina': {
    ajuste: [{ texto: 'Banco: pegadores na altura do peito', em: [355, 205] }, { texto: 'Apoio: braços quase esticados' }, anilhas()],
    pegada: { tipo: 'neutra', palmas: 'Palmas uma para a outra', largura: 'Na linha dos ombros' },
    posicao: [{ texto: 'Peito colado no apoio', em: [215, 190] }, { texto: 'Pés firmes no chão' }],
    regulagem: 'banco no 4, apoio no 3',
  },
  'remada-peito-apoiado': {
    ajuste: [{ texto: 'Apoio: a borda fica no alto do peito', em: [320, 135] }, { texto: 'Presilha fechando as anilhas', em: [460, 245] }],
    pegada: { tipo: 'pronada', palmas: 'Palmas para o chão', largura: 'Mais aberta que os ombros' },
    posicao: [{ texto: 'Peito colado no apoio', em: [270, 105] }, { texto: 'Pés firmes na plataforma', em: [240, 325] }],
    regulagem: 'plataforma no 2',
  },
  'remada-baixa': {
    ajuste: [{ texto: 'Pegador em triângulo no cabo', em: [300, 190] }, pino()],
    pegada: { tipo: 'neutra', palmas: 'Palmas uma para a outra', largura: 'Mãos juntas no triângulo' },
    posicao: [{ texto: 'Costas retas', em: [160, 215] }, { texto: 'Pés no apoio, joelhos meio dobrados', em: [365, 255] }],
    regulagem: 'pino no 5, triângulo',
  },
  'puxada-frontal': {
    ajuste: [{ texto: 'Rolo firme sobre as coxas', em: [385, 285] }, pino([322, 260])],
    pegada: { tipo: 'pronada', palmas: 'Palmas para a frente', largura: 'Um palmo além dos ombros' },
    posicao: [{ texto: 'Peito aberto, tronco quase reto', em: [440, 225] }, { texto: 'Pés firmes no chão', em: [385, 360] }],
    regulagem: 'rolo no 3',
  },
  'barra-fixa': {
    ajuste: [{ texto: 'Suba com um apoio, sem pular' }, { texto: 'Difícil? Use elástico ou o graviton' }],
    pegada: { tipo: 'pronada', palmas: 'Palmas para a frente', largura: 'Um palmo além dos ombros' },
    posicao: [{ texto: 'Peito aberto, ombros longe da orelha', em: [315, 160] }, { texto: 'Corpo parado antes de puxar', em: [320, 310] }],
  },
  'puxada-neutra': {
    ajuste: [{ texto: 'Rolo firme sobre as coxas', em: [375, 265] }, { texto: 'Pegador em triângulo no cabo', em: [418, 85] }, pino()],
    pegada: { tipo: 'neutra', palmas: 'Palmas uma para a outra', largura: 'Mãos juntas no triângulo' },
    posicao: [{ texto: 'Peito aberto, tronco quase reto', em: [425, 235] }, { texto: 'Pés firmes no chão', em: [370, 355] }],
    regulagem: 'rolo no 3, triângulo',
  },
  'face-pull': {
    ajuste: [{ texto: 'Polia entre o peito e o rosto', em: [495, 165] }, { texto: 'Corda presa no cabo', em: [420, 160] }, pino()],
    pegada: { tipo: 'neutra', palmas: 'Palmas uma para a outra', largura: 'Uma mão em cada ponta da corda' },
    posicao: [{ texto: 'Um passo atrás, cabo esticado', em: [180, 385] }, { texto: 'Peito aberto, tronco parado', em: [165, 200] }],
    regulagem: 'polia no 9',
  },
  'crucifixo-inverso': {
    ajuste: [{ texto: 'Banco: pegadores na altura do ombro', em: [220, 175] }, pino()],
    pegada: { tipo: 'neutra', palmas: 'Palmas uma para a outra', largura: 'Braços à frente, meio dobrados' },
    posicao: [{ texto: 'Peito colado no encosto', em: [330, 215] }, { texto: 'Pés firmes no chão' }],
    regulagem: 'banco no 4, braços no 1',
  },
  // Braços
  'rosca-direta': {
    ajuste: [barra([215, 220]), { texto: 'Espaço livre na sua frente' }],
    pegada: { tipo: 'supinada', palmas: 'Palmas para a frente', largura: 'Na linha dos ombros' },
    posicao: [{ texto: 'Cotovelos ao lado do corpo', em: [262, 155] }, { texto: 'Pés na largura do quadril', em: [310, 385] }],
  },
  'rosca-martelo': {
    ajuste: [halteres, { texto: 'Espaço livre na sua frente' }],
    pegada: { tipo: 'neutra', palmas: 'Palmas para o corpo', largura: 'Halteres ao lado das coxas' },
    posicao: [{ texto: 'Cotovelos ao lado do corpo', em: [268, 160] }, { texto: 'Pés na largura do quadril', em: [310, 378] }],
  },
  'rosca-inclinada': {
    ajuste: [{ texto: 'Encosto deitado para trás, uns 45°', em: [490, 110] }, halteres],
    pegada: { tipo: 'supinada', palmas: 'Palmas para a frente', largura: 'Braços soltos ao lado do banco' },
    posicao: [{ texto: 'Costas coladas no encosto', em: [400, 150] }, { texto: 'Pés firmes no chão', em: [330, 375] }],
    regulagem: 'encosto no 3',
  },
  'rosca-polia': {
    ajuste: [{ texto: 'Polia embaixo', em: [420, 355] }, { texto: 'Barra curta presa no cabo', em: [355, 245] }, pino()],
    pegada: { tipo: 'supinada', palmas: 'Palmas para cima', largura: 'Na linha dos ombros' },
    posicao: [{ texto: 'Cotovelos ao lado do corpo', em: [305, 190] }, { texto: 'Um passo longe da polia', em: [335, 380] }],
    regulagem: POLIA,
  },
  'rosca-martelo-polia': {
    ajuste: [{ texto: 'Polia embaixo', em: [455, 345] }, { texto: 'Corda presa no cabo', em: [395, 245] }, pino()],
    pegada: { tipo: 'neutra', palmas: 'Palmas uma para a outra', largura: 'Uma mão em cada ponta da corda' },
    posicao: [{ texto: 'Cotovelos ao lado do corpo', em: [315, 155] }, { texto: 'Um passo longe da polia', em: [350, 370] }],
    regulagem: POLIA,
  },
  'rosca-scott-maquina': {
    ajuste: [{ texto: 'Banco: axila no topo da almofada', em: [395, 170] }, { texto: 'Cotovelo na linha do eixo da máquina', em: [345, 180] }, pino()],
    pegada: { tipo: 'supinada', palmas: 'Palmas para cima', largura: 'Na linha dos ombros' },
    posicao: [{ texto: 'Peito encostado na almofada', em: [380, 125] }, { texto: 'Pés firmes no chão', em: [365, 385] }],
    regulagem: BANCO,
  },
  'triceps-testa': {
    ajuste: [{ texto: 'Banco reto e firme', em: [350, 275] }, barra([285, 45])],
    pegada: { tipo: 'pronada', palmas: 'Palmas para os pés', largura: 'Um pouco menor que os ombros' },
    posicao: [{ texto: 'Braços apontados para o teto', em: [325, 130] }, { texto: 'Pés firmes no chão', em: [185, 330] }],
  },
  'triceps-corda': {
    ajuste: [{ texto: 'Polia no alto', em: [365, 65] }, { texto: 'Corda presa no cabo', em: [368, 125] }, pino()],
    pegada: { tipo: 'neutra', palmas: 'Palmas uma para a outra', largura: 'Uma mão em cada ponta da corda' },
    posicao: [{ texto: 'Cotovelos ao lado do corpo', em: [322, 190] }, { texto: 'Pés na largura do quadril', em: [325, 370] }],
    regulagem: 'polia no 12, pino no 4',
  },
  // Pernas
  'agachamento-livre': {
    ajuste: [{ texto: 'Travas abaixo do ponto mais baixo', em: [475, 240] }, { texto: 'Suporte na altura do peito' }, barra([255, 85])],
    pegada: { tipo: 'pronada', palmas: 'Palmas para a frente', largura: 'Um palmo além dos ombros' },
    posicao: [{ texto: 'Barra no alto das costas, não no pescoço', em: [345, 75] }, { texto: 'Pés na largura dos ombros', em: [365, 395] }],
    regulagem: 'suporte no 12, travas no 5',
  },
  'agachamento-hack': {
    ajuste: [
      { texto: 'Trava: abra ao começar, feche ao sair', em: [355, 105] },
      { texto: 'Ombros encaixados nas almofadas', em: [420, 135] },
      anilhas([540, 285]),
    ],
    posicao: [{ texto: 'Costas coladas no encosto', em: [385, 215] }, { texto: 'Pés no meio, na largura dos ombros', em: [250, 455] }],
    regulagem: 'pés no meio da plataforma',
  },
  'agachamento-bulgaro': {
    ajuste: [{ texto: 'Banco reto e firme, atrás de você', em: [60, 440] }, halteres],
    pegada: { tipo: 'neutra', palmas: 'Palmas para o corpo', largura: 'Halteres ao lado do corpo' },
    posicao: [{ texto: 'Peito do pé de trás no banco', em: [105, 395] }, { texto: 'Pé da frente longe do banco', em: [265, 595] }],
  },
  'leg-press': {
    ajuste: [{ texto: 'Encosto: quadril não sai do banco', em: [175, 300] }, { texto: 'Trava: abra ao começar, feche ao sair', em: [330, 275] }, anilhas([455, 85])],
    posicao: [{ texto: 'Costas e quadril colados no banco', em: [235, 285] }, { texto: 'Pés no meio, na largura dos ombros', em: [320, 115] }],
    regulagem: 'encosto no 2',
  },
  stiff: {
    ajuste: [barra([190, 235]), { texto: 'Tire a barra do suporte, não do chão' }],
    pegada: { tipo: 'pronada', palmas: 'Palmas para o corpo', largura: 'Logo ao lado das coxas' },
    posicao: [{ texto: 'Costas retas, peito aberto', em: [305, 130] }, { texto: 'Pés na largura do quadril', em: [300, 375] }],
  },
  'stiff-smith': {
    ajuste: [
      { texto: 'Travas logo abaixo do joelho' },
      { texto: 'Gire a barra para soltar e para prender', em: [250, 245] },
      anilhas([385, 325]),
    ],
    pegada: { tipo: 'pronada', palmas: 'Palmas para o corpo', largura: 'Logo ao lado das coxas' },
    posicao: [{ texto: 'Costas retas, peito aberto', em: [265, 135] }, { texto: 'Pés na largura do quadril', em: [280, 385] }],
    regulagem: 'barra no 6, travas no 2',
  },
  'mesa-flexora': {
    ajuste: [{ texto: 'Joelho na linha do eixo da máquina', em: [325, 245] }, { texto: 'Rolo logo acima do calcanhar', em: [240, 290] }, pino()],
    posicao: [{ texto: 'Joelhos logo depois da borda do banco', em: [348, 228] }, { texto: 'Quadril colado no banco', em: [405, 130] }],
    regulagem: 'rolo no 3',
  },
  'cadeira-flexora': {
    ajuste: [{ texto: 'Encosto: joelho na linha do eixo', em: [325, 225] }, { texto: 'Rolo logo acima do calcanhar', em: [260, 335] }, pino()],
    posicao: [{ texto: 'Costas coladas no encosto', em: [440, 150] }, { texto: 'Apoio firme sobre as coxas', em: [350, 200] }],
    regulagem: 'encosto no 3, rolo no 2',
  },
  'elevacao-pelvica': {
    ajuste: [{ texto: 'Banco firme, que não escorregue', em: [530, 235] }, { texto: 'Almofada entre a barra e o quadril' }, barra([350, 330])],
    pegada: { tipo: 'pronada', palmas: 'Palmas para baixo', largura: 'Barra firme sobre o quadril' },
    posicao: [{ texto: 'Escápulas na borda do banco', em: [465, 190] }, { texto: 'Pés firmes, na linha do joelho', em: [205, 375] }],
  },
  'cadeira-abdutora': {
    ajuste: [{ texto: 'Pernas: comece com os joelhos juntos', em: [285, 250] }, pino()],
    posicao: [{ texto: 'Costas coladas no encosto', em: [390, 150] }, { texto: 'Joelhos encostados nos apoios', em: [340, 235] }, { texto: 'Mãos nas alças', em: [415, 275] }],
    regulagem: 'abertura no 1, encosto no 2',
  },
  'gluteo-polia': {
    ajuste: [{ texto: 'Polia embaixo', em: [475, 340] }, { texto: 'Tornozeleira presa acima do tênis', em: [325, 340] }, pino()],
    posicao: [{ texto: 'Mãos firmes no aparelho', em: [490, 85] }, { texto: 'Tronco um pouco inclinado', em: [365, 150] }],
    regulagem: POLIA,
  },
  'cadeira-extensora': {
    ajuste: [{ texto: 'Encosto: joelho na linha do eixo', em: [362, 235] }, { texto: 'Rolo logo acima do pé', em: [425, 325] }, pino()],
    posicao: [{ texto: 'Costas coladas no encosto', em: [215, 160] }, { texto: 'Mãos nas alças', em: [270, 300] }],
    regulagem: 'encosto no 4, rolo no 2',
  },
  'panturrilha-em-pe': {
    ajuste: [{ texto: 'Apoio: ombros firmes, joelhos retos', em: [300, 150] }, pino([357, 290])],
    posicao: [{ texto: 'Só a ponta dos pés no degrau', em: [325, 352] }, { texto: 'Joelhos quase esticados', em: [345, 305] }],
    regulagem: 'apoio no 7',
  },
  'panturrilha-sentado': {
    ajuste: [{ texto: 'Almofada firme sobre os joelhos', em: [250, 225] }, { texto: 'Trava: abra ao começar, feche ao sair', em: [205, 260] }, { texto: 'Confira as anilhas antes de começar', em: [125, 295] }],
    posicao: [{ texto: 'Só a ponta dos pés no degrau', em: [255, 345] }, { texto: 'Tronco reto', em: [310, 160] }],
    regulagem: 'almofada no 3',
  },
  // Abdômen
  'elevacao-pernas': {
    ajuste: [{ texto: 'Suba com um apoio, sem pular' }, { texto: 'Difícil? Suba com os joelhos dobrados' }],
    pegada: { tipo: 'pronada', palmas: 'Palmas para a frente', largura: 'Na linha dos ombros' },
    posicao: [{ texto: 'Corpo parado antes de subir', em: [330, 220] }],
  },
  'abdominal-polia': {
    ajuste: [{ texto: 'Polia no alto, com a corda', em: [355, 125] }, { texto: 'Colchonete embaixo dos joelhos', em: [215, 330] }, pino()],
    pegada: { tipo: 'neutra', palmas: 'Palmas uma para a outra', largura: 'Corda ao lado da cabeça' },
    posicao: [{ texto: 'Joelhos firmes, um pouco afastados', em: [290, 320] }, { texto: 'Quadril parado', em: [265, 265] }],
    regulagem: 'polia no alto, pino no 5',
  },
  'abdominal-maquina': {
    ajuste: [{ texto: 'Banco: apoios na altura dos ombros', em: [355, 150] }, { texto: 'Pés presos embaixo do rolo', em: [365, 330] }, pino([475, 250])],
    posicao: [{ texto: 'Costas encostadas no apoio', em: [285, 215] }, { texto: 'Mãos nos pegadores, sem puxar', em: [308, 110] }],
    regulagem: BANCO,
  },
  prancha: {
    ajuste: [{ texto: 'Chão firme, com colchonete se precisar' }],
    posicao: [{ texto: 'Cotovelos embaixo dos ombros', em: [405, 340] }, { texto: 'Corpo reto como uma tábua', em: [270, 275] }, { texto: 'Pés na largura do quadril', em: [75, 325] }],
  },
}
