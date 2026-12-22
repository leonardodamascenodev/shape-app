import { EXERCICIOS, info, livre, proibido, type Limitacao, type Preferencia } from './exercicios'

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

/** Pixels da foto, que tem 640 no lado maior. */
export type Ponto = [x: number, y: number]
export type Fase = { nome: string; frase: string; /** A parte que levanta o peso: 1 s. A outra leva 2 s. */ forca?: true }
type Conferir = { /** Dá para ver no espelho ou sentir no corpo. */ texto: string; /** O que fazer quando não deu. */ dica: string; em: Ponto }

export type Guia = {
  primario: Musculo
  secundarios: Musculo[]
  /** Foto da posição inicial. O padrão é a 0. */
  comeca?: 1
  /** A outra foto mostra o que não se deve copiar, como a mão acima do ombro: fica só a seta. */
  soInicio?: true
  /** Parte da foto que interessa: x, y, largura e altura. */
  recorte: [x: number, y: number, largura: number, altura: number]
  /** Trajeto da posição inicial até a final, na foto inicial. A volta é o mesmo caminho ao contrário. */
  setas: [de: Ponto, ate: Ponto, curva?: Ponto][]
  ida: Fase
  /** A prancha não tem volta. */
  volta?: Fase
  /** Dois pontos para acertar antes de começar, marcados na foto inicial. */
  confere: [Conferir, Conferir]
  /** Sobre o efeito do movimento, não sobre a parte do corpo. Uma por treino. */
  dicas: string[]
  erros: [errado: string, certo: string][]
}

export const GUIA: Record<string, Guia> = {
  'supino-reto': {
    primario: 'Peito',
    secundarios: ['Tríceps', 'Ombros'],
    recorte: [40, 10, 460, 400],
    setas: [[[305, 90], [305, 165]]],
    ida: { nome: 'Desça', frase: 'Leve a barra até o meio do peito.' },
    volta: { nome: 'Suba', frase: 'Empurre o banco para longe da barra.', forca: true },
    confere: [
      { texto: 'Travas de segurança no lugar', dica: 'Ajuste as travas logo abaixo da altura do peito.', em: [440, 215] },
      { texto: 'Pés firmes no chão', dica: 'Pressione o chão com os dois pés.', em: [215, 382] },
    ],
    dicas: ['Empurre a barra em direção ao teto.', 'Afunde as costas no banco.', 'Desça como se a barra fosse de vidro.'],
    erros: [
      ['Quicar a barra no peito', 'Encostar de leve e subir'],
      ['Quadril fora do banco', 'Quadril apoiado o tempo todo'],
    ],
  },
  'supino-halteres': {
    primario: 'Peito',
    secundarios: ['Tríceps', 'Ombros'],
    comeca: 1,
    recorte: [170, 0, 380, 340],
    setas: [[[225, 60], [190, 140]], [[350, 60], [385, 140]]],
    ida: { nome: 'Desça', frase: 'Leve os halteres até a linha do peito.' },
    volta: { nome: 'Suba', frase: 'Empurre os halteres em direção ao teto.', forca: true },
    confere: [
      { texto: 'Costas apoiadas no banco', dica: 'Afunde as costas no banco.', em: [330, 235] },
      { texto: 'Pés firmes no chão', dica: 'Pressione o chão com os dois pés.', em: [500, 310] },
    ],
    dicas: ['Empurre os halteres para o teto.', 'Desça como se eles fossem de vidro.', 'Mantenha os halteres alinhados com o peito.'],
    erros: [
      ['Descer solto', 'Descer em 2 segundos'],
      ['Punho dobrado para trás', 'Punho reto, em cima do cotovelo'],
    ],
  },
  'supino-smith': {
    primario: 'Peito',
    secundarios: ['Tríceps', 'Ombros'],
    comeca: 1,
    recorte: [150, 0, 360, 390],
    setas: [[[320, 85], [320, 150]]],
    ida: { nome: 'Desça', frase: 'Leve a barra até o meio do peito.' },
    volta: { nome: 'Suba', frase: 'Empurre a barra para o teto.', forca: true },
    confere: [
      { texto: 'Travas de segurança no lugar', dica: 'Ajuste as travas logo abaixo da altura do peito.', em: [428, 170] },
      { texto: 'Pés firmes no chão', dica: 'Pressione o chão com os dois pés.', em: [285, 365] },
    ],
    dicas: ['Empurre a barra em direção ao teto.', 'Afunde as costas no banco.', 'Desça sem deixar a barra bater.'],
    erros: [
      ['Banco longe da linha da barra', 'Barra em cima do meio do peito'],
      ['Descer solto', 'Descer em 2 segundos'],
      ['Soltar a barra fora do gancho', 'Girar para soltar e para prender'],
    ],
  },
  'supino-inclinado-halteres': {
    primario: 'Peito',
    secundarios: ['Ombros', 'Tríceps'],
    comeca: 1,
    recorte: [150, 0, 380, 427],
    setas: [[[300, 45], [285, 120]], [[455, 45], [480, 130]]],
    ida: { nome: 'Desça', frase: 'Leve os halteres até o alto do peito.' },
    volta: { nome: 'Suba', frase: 'Empurre os halteres em direção ao teto.', forca: true },
    confere: [
      { texto: 'Banco entre 30° e 45°', dica: 'Baixe o encosto se sentir só o ombro.', em: [430, 160] },
      { texto: 'Costas apoiadas no banco', dica: 'Afunde as costas no encosto.', em: [345, 190] },
    ],
    dicas: ['Empurre os halteres para o teto.', 'Desça como se eles fossem de vidro.', 'Mantenha o encosto colado nas costas.'],
    erros: [
      ['Banco quase em pé', 'Encosto entre 30° e 45°'],
      ['Descer só até a metade', 'Descer até o alto do peito'],
    ],
  },
  'supino-inclinado-maquina': {
    primario: 'Peito',
    secundarios: ['Ombros', 'Tríceps'],
    recorte: [130, 70, 390, 350],
    setas: [[[200, 215], [225, 115]], [[450, 215], [425, 115]]],
    ida: { nome: 'Empurre', frase: 'Leve os pegadores para cima e para a frente.', forca: true },
    volta: { nome: 'Volte', frase: 'Deixe os pegadores voltarem devagar ao peito.' },
    confere: [
      { texto: 'Pegadores no alto do peito', dica: 'Suba ou desça o banco até acertar a altura.', em: [230, 230] },
      { texto: 'Costas encostadas no banco', dica: 'Afunde as costas no encosto.', em: [325, 290] },
    ],
    dicas: ['Empurre os pegadores para longe.', 'Segure o peso na volta.', 'Afunde as costas no encosto.'],
    erros: [
      ['Ombro perto da orelha', 'Ombro longe da orelha'],
      ['Peso solto na volta', 'Volta em 2 segundos'],
    ],
  },
  'supino-maquina': {
    primario: 'Peito',
    secundarios: ['Tríceps', 'Ombros'],
    recorte: [120, 10, 360, 400],
    setas: [[[350, 165], [430, 162]], [[165, 178], [245, 175]]],
    ida: { nome: 'Empurre', frase: 'Leve os pegadores para longe do peito.', forca: true },
    volta: { nome: 'Volte', frase: 'Deixe os pegadores voltarem devagar.' },
    confere: [
      { texto: 'Pegadores no meio do peito', dica: 'Suba ou desça o banco até acertar a altura.', em: [180, 145] },
      { texto: 'Costas encostadas no banco', dica: 'Afunde as costas no encosto.', em: [265, 190] },
    ],
    dicas: ['Empurre os pegadores para longe.', 'Pare antes de as placas encostarem.', 'Afunde as costas no encosto.'],
    erros: [
      ['Costas saindo do banco', 'Costas coladas no encosto'],
      ['Volta curta', 'Voltar até perto do peito'],
    ],
  },
  'crucifixo-maquina': {
    primario: 'Peito',
    secundarios: ['Ombros'],
    comeca: 1,
    recorte: [140, 30, 370, 390],
    setas: [[[205, 165], [300, 165], [250, 200]], [[450, 145], [360, 165], [405, 190]]],
    ida: { nome: 'Feche', frase: 'Junte os pegadores, como num abraço.', forca: true },
    volta: { nome: 'Abra', frase: 'Abra devagar, até sentir o peito alongar.' },
    confere: [
      { texto: 'Pegadores na altura do peito', dica: 'Suba ou desça o banco até acertar a altura.', em: [190, 140] },
      { texto: 'Costas encostadas no banco', dica: 'Mantenha o encosto colado nas costas.', em: [330, 180] },
    ],
    dicas: ['Abrace uma árvore grossa.', 'Junte os pegadores na frente do peito.', 'Segure o peso na abertura.'],
    erros: [
      ['Braço dobrando e esticando', 'Cotovelo parado, meio dobrado'],
      ['Abrir até doer o ombro', 'Parar quando o peito alongar'],
    ],
  },
  'desenvolvimento-halteres': {
    primario: 'Ombros',
    secundarios: ['Tríceps'],
    recorte: [140, 0, 340, 420],
    setas: [[[235, 130], [255, 30]], [[420, 130], [395, 30]]],
    ida: { nome: 'Empurre', frase: 'Leve os halteres em direção ao teto.', forca: true },
    volta: { nome: 'Desça', frase: 'Traga os halteres até a altura da orelha.' },
    confere: [
      { texto: 'Costas encostadas no banco', dica: 'Mantenha o encosto colado nas costas.', em: [345, 220] },
      { texto: 'Halteres na altura da orelha', dica: 'Comece com os halteres ao lado da orelha.', em: [280, 115] },
    ],
    dicas: ['Empurre o teto.', 'Afunde as costas no encosto.', 'Desça como se eles fossem de vidro.'],
    erros: [
      ['Costas arqueadas', 'Costas coladas no encosto'],
      ['Descer só até a metade', 'Descer até a orelha'],
    ],
  },
  'desenvolvimento-maquina': {
    primario: 'Ombros',
    secundarios: ['Tríceps'],
    recorte: [130, 0, 340, 420],
    setas: [[[190, 115], [200, 25]], [[400, 115], [390, 25]]],
    ida: { nome: 'Empurre', frase: 'Leve os pegadores em direção ao teto.', forca: true },
    volta: { nome: 'Desça', frase: 'Traga os pegadores até a altura da orelha.' },
    confere: [
      { texto: 'Pegadores na altura do ombro', dica: 'Suba ou desça o banco até acertar a altura.', em: [225, 118] },
      { texto: 'Costas encostadas no banco', dica: 'Afunde as costas no encosto.', em: [300, 190] },
    ],
    dicas: ['Empurre o teto.', 'Afunde as costas no encosto.', 'Segure o peso na descida.'],
    erros: [
      ['Ombro perto da orelha', 'Ombro longe da orelha'],
      ['Costas arqueadas', 'Costas coladas no encosto'],
    ],
  },
  'elevacao-lateral-halteres': {
    primario: 'Ombros',
    secundarios: [],
    soInicio: true,
    recorte: [130, 50, 350, 310],
    setas: [[[235, 215], [190, 110], [190, 170]], [[365, 215], [415, 110], [412, 170]]],
    ida: { nome: 'Suba', frase: 'Afaste os halteres até a altura do ombro.', forca: true },
    volta: { nome: 'Desça', frase: 'Traga os halteres devagar para o lado do corpo.' },
    confere: [
      { texto: 'Pés na largura do quadril', dica: 'Afaste os pés e divida o peso entre os dois.', em: [300, 340] },
      { texto: 'Braços meio dobrados', dica: 'Dobre um pouco os braços e mantenha assim.', em: [350, 165] },
    ],
    dicas: ['Suba com os braços um pouco à frente do corpo.', 'Pare na altura do ombro.', 'Desça mais devagar do que subiu.'],
    erros: [
      ['Tronco balançando', 'Tronco parado'],
      ['Passar da altura do ombro', 'Parar na linha do ombro'],
    ],
  },
  'elevacao-lateral-polia': {
    primario: 'Ombros',
    secundarios: [],
    comeca: 1,
    soInicio: true,
    recorte: [170, 30, 360, 380],
    setas: [[[350, 240], [205, 126], [218, 222]]],
    ida: { nome: 'Suba', frase: 'Suba a mão até a altura do ombro.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe o cabo trazer a mão devagar.' },
    confere: [
      { texto: 'Polia embaixo, do outro lado', dica: 'Pegue o cabo do lado oposto ao braço.', em: [492, 355] },
      { texto: 'Braço meio dobrado', dica: 'Dobre um pouco o braço e mantenha assim.', em: [318, 195] },
    ],
    dicas: ['Suba com o braço um pouco à frente do corpo.', 'Pare na altura do ombro.', 'Desça mais devagar do que subiu.'],
    erros: [
      ['Puxar com impulso', 'Tronco parado'],
      ['Passar da altura do ombro', 'Parar na linha do ombro'],
    ],
  },
  'remada-curvada': {
    primario: 'Costas',
    secundarios: ['Bíceps', 'Ombro posterior', 'Lombar'],
    recorte: [140, 10, 430, 410],
    setas: [[[370, 290], [370, 195]]],
    ida: { nome: 'Puxe', frase: 'Traga a barra até o umbigo.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe a barra descer devagar, sem soltar.' },
    confere: [
      { texto: 'Costas retas', dica: 'Aponte o peito um pouco para a frente.', em: [360, 110] },
      { texto: 'Joelhos meio dobrados', dica: 'Destrave os joelhos antes de puxar.', em: [325, 315] },
    ],
    dicas: ['Traga a barra até o cinto.', 'Mantenha o peito apontado para a frente.', 'Desça a barra perto das pernas.'],
    erros: [
      ['Costas curvadas', 'Costas retas'],
      ['Tronco subindo junto', 'Só a barra se move'],
    ],
  },
  'remada-unilateral': {
    primario: 'Costas',
    secundarios: ['Bíceps', 'Ombro posterior'],
    recorte: [140, 60, 400, 360],
    setas: [[[375, 330], [395, 205]]],
    ida: { nome: 'Puxe', frase: 'Leve o halter até o bolso da calça.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe o halter descer até o braço esticar.' },
    confere: [
      { texto: 'Mão e joelho no banco', dica: 'Pressione o banco com a mão de apoio.', em: [200, 235] },
      { texto: 'Costas retas', dica: 'Deixe as costas planas, como uma mesa.', em: [380, 100] },
    ],
    dicas: ['Leve o halter até o bolso.', 'Pressione o banco com a mão de apoio.', 'Desça sem deixar o halter cair.'],
    erros: [
      ['Tronco girando', 'Tronco virado para o chão'],
      ['Puxar para o ombro', 'Puxar para o quadril'],
    ],
  },
  'remada-maquina': {
    primario: 'Costas',
    secundarios: ['Bíceps', 'Ombro posterior'],
    recorte: [80, 10, 400, 410],
    setas: [[[355, 165], [245, 160]]],
    ida: { nome: 'Puxe', frase: 'Traga os pegadores até a barriga.', forca: true },
    volta: { nome: 'Volte', frase: 'Deixe os pegadores irem devagar para a frente.' },
    confere: [
      { texto: 'Peito no apoio', dica: 'Ajuste o banco para o peito encostar no apoio.', em: [215, 190] },
      { texto: 'Braços quase esticados', dica: 'Chegue o banco até alcançar os pegadores.', em: [355, 205] },
    ],
    dicas: ['Leve os cotovelos para a parede de trás.', 'Mantenha o peito colado no apoio.', 'Segure o peso na volta.'],
    erros: [
      ['Peito saindo do apoio', 'Peito colado no apoio'],
      ['Ombro perto da orelha', 'Ombro longe da orelha'],
    ],
  },
  'remada-peito-apoiado': {
    primario: 'Costas',
    secundarios: ['Bíceps', 'Ombro posterior'],
    recorte: [150, 0, 360, 400],
    setas: [[[445, 165], [385, 95]]],
    ida: { nome: 'Puxe', frase: 'Traga os pegadores até o peito.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe o peso descer até o braço esticar.' },
    confere: [
      { texto: 'Peito colado no apoio', dica: 'Pressione o apoio com o peito.', em: [320, 135] },
      { texto: 'Pés firmes na plataforma', dica: 'Pressione a plataforma com os dois pés.', em: [240, 325] },
    ],
    dicas: ['Leve os cotovelos para o teto.', 'Pressione o apoio com o peito.', 'Desça o peso sem deixar bater.'],
    erros: [
      ['Peito saindo do apoio', 'Peito colado no apoio'],
      ['Ombro perto da orelha', 'Ombro longe da orelha'],
    ],
  },
  'remada-baixa': {
    primario: 'Costas',
    secundarios: ['Bíceps', 'Ombro posterior'],
    recorte: [90, 60, 370, 330],
    setas: [[[310, 150], [215, 150]]],
    ida: { nome: 'Puxe', frase: 'Traga o pegador até a barriga.', forca: true },
    volta: { nome: 'Volte', frase: 'Deixe o cabo esticar os braços devagar.' },
    confere: [
      { texto: 'Costas retas', dica: 'Cresça, como se puxassem você para o teto.', em: [160, 215] },
      { texto: 'Joelhos meio dobrados', dica: 'Destrave os joelhos antes de puxar.', em: [280, 240] },
    ],
    dicas: ['Traga o pegador até o cinto.', 'Mantenha o tronco parado, como uma parede.', 'Segure o cabo na volta.'],
    erros: [
      ['Tronco balançando', 'Tronco parado'],
      ['Costas curvadas na volta', 'Costas retas o tempo todo'],
    ],
  },
  'puxada-frontal': {
    primario: 'Costas',
    secundarios: ['Bíceps'],
    recorte: [270, 60, 280, 340],
    setas: [[[345, 145], [352, 235]], [[498, 150], [492, 235]]],
    ida: { nome: 'Puxe', frase: 'Traga a barra até o alto do peito.', forca: true },
    volta: { nome: 'Suba', frase: 'Deixe a barra subir devagar até esticar.' },
    confere: [
      { texto: 'Coxas presas no apoio', dica: 'Baixe o rolo até ele prender as coxas.', em: [385, 285] },
      { texto: 'Mãos além dos ombros', dica: 'Afaste as mãos um palmo além dos ombros.', em: [370, 128] },
    ],
    dicas: ['Leve os cotovelos para o bolso de trás.', 'Traga a barra até o peito, não o peito à barra.', 'Segure a barra na subida.'],
    erros: [
      ['Barra atrás da nuca', 'Barra na frente do rosto'],
      ['Tronco deitando para trás', 'Tronco quase parado'],
    ],
  },
  'barra-fixa': {
    primario: 'Costas',
    secundarios: ['Bíceps'],
    recorte: [150, 10, 320, 410],
    setas: [[[310, 265], [310, 150]]],
    ida: { nome: 'Suba', frase: 'Traga o peito em direção à barra.', forca: true },
    volta: { nome: 'Desça', frase: 'Desça devagar até esticar os braços.' },
    confere: [
      { texto: 'Mãos além dos ombros', dica: 'Afaste as mãos um palmo além dos ombros.', em: [260, 40] },
      { texto: 'Corpo parado antes de puxar', dica: 'Espere o corpo parar de balançar.', em: [320, 310] },
    ],
    dicas: ['Leve os cotovelos para o bolso de trás.', 'Leve o peito até a barra.', 'Desça como se pisasse em ovos.'],
    erros: [
      ['Impulso com as pernas', 'Pernas paradas'],
      ['Descer só até a metade', 'Descer até esticar os braços'],
    ],
  },
  'puxada-neutra': {
    primario: 'Costas',
    secundarios: ['Bíceps'],
    comeca: 1,
    recorte: [290, 40, 250, 340],
    setas: [[[382, 95], [382, 190]]],
    ida: { nome: 'Puxe', frase: 'Traga o pegador até o alto do peito.', forca: true },
    volta: { nome: 'Suba', frase: 'Deixe o pegador subir devagar até esticar.' },
    confere: [
      { texto: 'Coxas presas no apoio', dica: 'Baixe o rolo até ele prender as coxas.', em: [375, 265] },
      { texto: 'Palmas viradas uma para a outra', dica: 'Use o pegador em triângulo.', em: [418, 85] },
    ],
    dicas: ['Leve os cotovelos para o bolso de trás.', 'Traga o pegador até o peito.', 'Segure o pegador na subida.'],
    erros: [
      ['Tronco jogado para trás', 'Tronco quase parado'],
      ['Soltar na subida', 'Subir em 2 segundos'],
    ],
  },
  'face-pull': {
    primario: 'Ombro posterior',
    secundarios: ['Costas'],
    recorte: [50, 0, 480, 420],
    setas: [[[335, 122], [205, 65]]],
    ida: { nome: 'Puxe', frase: 'Traga a corda até a testa, abrindo as pontas.', forca: true },
    volta: { nome: 'Volte', frase: 'Deixe a corda voltar devagar.' },
    confere: [
      { texto: 'Polia entre o peito e o rosto', dica: 'Suba ou desça a polia até ficar nessa altura.', em: [495, 165] },
      { texto: 'Pés firmes, um passo atrás', dica: 'Dê um passo atrás até o cabo esticar.', em: [180, 385] },
    ],
    dicas: ['Separe as pontas da corda.', 'Leve as mãos para o lado das orelhas.', 'Segure a corda na volta.'],
    erros: [
      ['Corpo indo para trás', 'Corpo parado'],
      ['Cotovelo caindo', 'Cotovelo na linha do ombro'],
    ],
  },
  'crucifixo-inverso': {
    primario: 'Ombro posterior',
    secundarios: ['Costas'],
    recorte: [110, 50, 480, 377],
    setas: [[[275, 115], [150, 150], [200, 95]], [[400, 115], [530, 150], [470, 95]]],
    ida: { nome: 'Abra', frase: 'Leve os pegadores para as paredes.', forca: true },
    volta: { nome: 'Volte', frase: 'Deixe os pegadores voltarem devagar.' },
    confere: [
      { texto: 'Peito colado no encosto', dica: 'Pressione o encosto com o peito.', em: [330, 215] },
      { texto: 'Pegadores na altura do ombro', dica: 'Suba ou desça o banco até acertar a altura.', em: [220, 175] },
    ],
    dicas: ['Empurre as paredes com as mãos.', 'Pressione o encosto com o peito.', 'Volte sem deixar as placas baterem.'],
    erros: [
      ['Abrir no impulso', 'Abrir devagar e parar'],
      ['Ombro perto da orelha', 'Ombro longe da orelha'],
    ],
  },
  'rosca-direta': {
    primario: 'Bíceps',
    secundarios: ['Antebraço'],
    recorte: [140, 10, 320, 410],
    setas: [[[222, 185], [222, 108]], [[372, 185], [372, 108]]],
    ida: { nome: 'Suba', frase: 'Leve a barra em direção ao queixo.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe a barra descer devagar até as coxas.' },
    confere: [
      { texto: 'Cotovelos ao lado do corpo', dica: 'Imagine os cotovelos presos na camiseta.', em: [262, 155] },
      { texto: 'Pés firmes no chão', dica: 'Divida o peso entre os dois pés.', em: [300, 385] },
    ],
    dicas: ['Leve a barra em direção ao queixo.', 'Desça mais devagar do que subiu.', 'Mantenha a camiseta parada.'],
    erros: [
      ['Tronco balançando', 'Tronco parado'],
      ['Cotovelo indo para a frente', 'Cotovelo ao lado do corpo'],
    ],
  },
  'rosca-martelo': {
    primario: 'Bíceps',
    secundarios: ['Antebraço'],
    recorte: [140, 10, 330, 400],
    setas: [[[212, 215], [222, 125]], [[398, 215], [390, 125]]],
    ida: { nome: 'Suba', frase: 'Leve os halteres em direção ao ombro.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe os halteres descerem devagar.' },
    confere: [
      { texto: 'Palmas viradas para o corpo', dica: 'Segure o halter como um martelo.', em: [270, 230] },
      { texto: 'Cotovelos ao lado do corpo', dica: 'Imagine os cotovelos presos na camiseta.', em: [268, 160] },
    ],
    dicas: ['Bata um martelo em câmera lenta.', 'Leve os halteres em direção ao ombro.', 'Desça mais devagar do que subiu.'],
    erros: [
      ['Tronco balançando', 'Tronco parado'],
      ['Punho girando', 'Palmas uma para a outra'],
    ],
  },
  'rosca-inclinada': {
    primario: 'Bíceps',
    secundarios: ['Antebraço'],
    recorte: [130, 20, 420, 400],
    setas: [[[492, 260], [482, 115], [525, 190]]],
    ida: { nome: 'Suba', frase: 'Leve o halter em direção ao ombro.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe o halter descer até o braço esticar.' },
    confere: [
      { texto: 'Costas encostadas no banco', dica: 'Afunde as costas no encosto.', em: [400, 150] },
      { texto: 'Braços soltos, atrás do corpo', dica: 'Deixe os halteres penderem antes de subir.', em: [455, 190] },
    ],
    dicas: ['Leve os halteres em direção ao ombro.', 'Deixe o halter pesar no fim da descida.', 'Afunde as costas no encosto.'],
    erros: [
      ['Cotovelo indo para a frente', 'Cotovelo parado, atrás do corpo'],
      ['Parar antes do fim', 'Descer até esticar'],
    ],
  },
  'rosca-polia': {
    primario: 'Bíceps',
    secundarios: ['Antebraço'],
    recorte: [210, 40, 270, 360],
    setas: [[[385, 240], [385, 135], [415, 188]]],
    ida: { nome: 'Suba', frase: 'Leve a barra em direção ao queixo.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe o cabo puxar a barra devagar para baixo.' },
    confere: [
      { texto: 'Cotovelos ao lado do corpo', dica: 'Imagine os cotovelos presos na camiseta.', em: [305, 190] },
      { texto: 'Um passo longe da polia', dica: 'Dê um passo atrás até o cabo esticar.', em: [330, 380] },
    ],
    dicas: ['Leve a barra em direção ao queixo.', 'Mantenha o cabo sempre esticado.', 'Desça mais devagar do que subiu.'],
    erros: [
      ['Tronco indo para trás', 'Tronco parado'],
      ['Cotovelo indo para a frente', 'Cotovelo ao lado do corpo'],
    ],
  },
  'rosca-martelo-polia': {
    primario: 'Bíceps',
    secundarios: ['Antebraço'],
    recorte: [220, 10, 290, 390],
    setas: [[[408, 195], [388, 92], [430, 140]]],
    ida: { nome: 'Suba', frase: 'Leve a corda em direção ao ombro.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe o cabo puxar a corda devagar para baixo.' },
    confere: [
      { texto: 'Palmas viradas uma para a outra', dica: 'Segure a corda como dois martelos.', em: [375, 200] },
      { texto: 'Cotovelos ao lado do corpo', dica: 'Imagine os cotovelos presos na camiseta.', em: [315, 155] },
    ],
    dicas: ['Leve a corda em direção ao ombro.', 'Mantenha o cabo sempre esticado.', 'Desça mais devagar do que subiu.'],
    erros: [
      ['Tronco indo para trás', 'Tronco parado'],
      ['Punho girando', 'Palmas uma para a outra'],
    ],
  },
  'rosca-scott-maquina': {
    primario: 'Bíceps',
    secundarios: ['Antebraço'],
    recorte: [190, 30, 290, 390],
    setas: [[[225, 170], [292, 82], [222, 105]]],
    ida: { nome: 'Suba', frase: 'Leve os pegadores em direção ao rosto.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe os pegadores descerem até quase esticar.' },
    confere: [
      { texto: 'Braços apoiados na almofada', dica: 'Pressione a almofada com os braços.', em: [350, 165] },
      { texto: 'Axilas no topo da almofada', dica: 'Ajuste o banco até a axila encostar no apoio.', em: [395, 170] },
    ],
    dicas: ['Pressione a almofada com os braços.', 'Leve os pegadores em direção ao rosto.', 'Segure o peso na descida.'],
    erros: [
      ['Braço saindo da almofada', 'Braço colado na almofada'],
      ['Peso solto na descida', 'Descida em 2 segundos'],
    ],
  },
  'triceps-testa': {
    primario: 'Tríceps',
    secundarios: [],
    recorte: [130, 0, 390, 420],
    setas: [[[445, 65], [475, 165], [490, 110]]],
    ida: { nome: 'Desça', frase: 'Leve a barra devagar até perto da testa.' },
    volta: { nome: 'Suba', frase: 'Empurre a barra de volta para o teto.', forca: true },
    confere: [
      { texto: 'Pés firmes no chão', dica: 'Pressione o chão com os dois pés.', em: [185, 330] },
      { texto: 'Braços apontados para o teto', dica: 'Deixe os cotovelos virados para o teto.', em: [325, 130] },
    ],
    dicas: ['Empurre a barra para o teto.', 'Mantenha os cotovelos apontados para o teto.', 'Desça como se a barra fosse de vidro.'],
    erros: [
      ['Cotovelos abrindo', 'Cotovelos apontados para o teto'],
      ['Descer rápido', 'Descer em 2 segundos'],
    ],
  },
  'triceps-corda': {
    primario: 'Tríceps',
    secundarios: [],
    recorte: [230, 50, 270, 350],
    setas: [[[400, 185], [385, 275], [418, 235]]],
    ida: { nome: 'Empurre', frase: 'Leve a corda em direção ao chão.', forca: true },
    volta: { nome: 'Volte', frase: 'Deixe a corda subir até a altura do peito.' },
    confere: [
      { texto: 'Cotovelos ao lado do corpo', dica: 'Imagine os cotovelos presos na camiseta.', em: [322, 190] },
      { texto: 'Tronco parado e reto', dica: 'Divida o peso entre os dois pés.', em: [330, 235] },
    ],
    dicas: ['Leve a corda em direção ao chão.', 'Separe as pontas da corda no final.', 'Segure a corda na subida.'],
    erros: [
      ['Cotovelo subindo', 'Cotovelo ao lado do corpo'],
      ['Peso do corpo na corda', 'Só o antebraço se move'],
    ],
  },
  'agachamento-livre': {
    primario: 'Quadríceps',
    secundarios: ['Glúteos', 'Posterior de coxa', 'Lombar'],
    recorte: [180, 0, 400, 427],
    setas: [[[500, 95], [500, 225]]],
    ida: { nome: 'Desça', frase: 'Sente numa cadeira atrás de você.' },
    volta: { nome: 'Suba', frase: 'Empurre o chão para longe.', forca: true },
    confere: [
      { texto: 'Travas de segurança no lugar', dica: 'Ajuste as travas abaixo do ponto mais baixo.', em: [460, 240] },
      { texto: 'Pés na largura dos ombros', dica: 'Afaste os pés e aponte um pouco para fora.', em: [365, 395] },
    ],
    dicas: ['Empurre o chão para longe.', 'Abra o chão com os pés.', 'Sente numa cadeira atrás de você.'],
    erros: [
      ['Joelhos caindo para dentro', 'Joelhos na direção dos pés'],
      ['Calcanhar saindo do chão', 'Pé inteiro no chão'],
    ],
  },
  'agachamento-hack': {
    primario: 'Quadríceps',
    secundarios: ['Glúteos'],
    recorte: [110, 40, 530, 500],
    setas: [[[515, 180], [440, 340]]],
    ida: { nome: 'Desça', frase: 'Deslize devagar, com as costas no encosto.' },
    volta: { nome: 'Suba', frase: 'Empurre a plataforma para longe.', forca: true },
    confere: [
      { texto: 'Costas encostadas na máquina', dica: 'Afunde as costas no encosto.', em: [385, 215] },
      { texto: 'Pés no meio da plataforma', dica: 'Ponha os pés no meio, na largura dos ombros.', em: [250, 455] },
    ],
    dicas: ['Empurre a plataforma para longe.', 'Afunde as costas no encosto.', 'Empurre com o pé inteiro.'],
    erros: [
      ['Joelho travado no alto', 'Joelho quase esticado'],
      ['Descer solto', 'Descer em 2 segundos'],
      ['Sair sem fechar a trava', 'Abrir ao começar, fechar ao sair'],
    ],
  },
  'agachamento-bulgaro': {
    primario: 'Quadríceps',
    secundarios: ['Glúteos', 'Posterior de coxa'],
    recorte: [0, 50, 427, 590],
    setas: [[[365, 170], [365, 300]]],
    ida: { nome: 'Desça', frase: 'Desça reto, como um elevador.' },
    volta: { nome: 'Suba', frase: 'Empurre o chão com o pé da frente.', forca: true },
    confere: [
      { texto: 'Pé de trás apoiado no banco', dica: 'Apoie só o peito do pé, sem empurrar.', em: [105, 420] },
      { texto: 'Pé da frente longe do banco', dica: 'Dê um passo à frente até o calcanhar firmar.', em: [265, 595] },
    ],
    dicas: ['Empurre o chão com o pé da frente.', 'Desça reto, como um elevador.', 'Mantenha os halteres parados ao lado do corpo.'],
    erros: [
      ['Empurrar com o pé de trás', 'Força no pé da frente'],
      ['Joelho caindo para dentro', 'Joelho na direção do pé'],
    ],
  },
  'leg-press': {
    primario: 'Quadríceps',
    secundarios: ['Glúteos', 'Posterior de coxa'],
    recorte: [90, 20, 440, 390],
    setas: [[[348, 65], [272, 175]]],
    ida: { nome: 'Desça', frase: 'Traga a plataforma até o joelho dobrar bem.' },
    volta: { nome: 'Empurre', frase: 'Empurre a plataforma para longe.', forca: true },
    confere: [
      { texto: 'Costas e quadril no banco', dica: 'Segure as alças e cole o quadril no banco.', em: [245, 285] },
      { texto: 'Pés no meio da plataforma', dica: 'Ponha os pés no meio, na largura dos ombros.', em: [320, 115] },
    ],
    dicas: ['Empurre a plataforma para longe.', 'Empurre com o pé inteiro.', 'Cole o quadril no banco.'],
    erros: [
      ['Quadril saindo do banco', 'Parar antes de o quadril subir'],
      ['Joelho travado no alto', 'Joelho quase esticado'],
      ['Sair sem fechar a trava', 'Abrir ao começar, fechar ao sair'],
    ],
  },
  stiff: {
    primario: 'Posterior de coxa',
    secundarios: ['Glúteos', 'Lombar'],
    comeca: 1,
    recorte: [70, 10, 480, 410],
    setas: [[[300, 245], [300, 340]]],
    ida: { nome: 'Desça', frase: 'Leve o quadril para a parede de trás.' },
    volta: { nome: 'Suba', frase: 'Traga o quadril de volta para a frente.', forca: true },
    confere: [
      { texto: 'Barra encostada nas coxas', dica: 'Deslize a barra pelas pernas.', em: [300, 232] },
      { texto: 'Costas retas', dica: 'Aponte o peito um pouco para a frente.', em: [305, 130] },
    ],
    dicas: ['Feche uma porta com o quadril.', 'Deslize a barra pelas pernas.', 'Mantenha o peito apontado para a frente.'],
    erros: [
      ['Costas curvadas', 'Costas retas'],
      ['Barra longe do corpo', 'Barra perto das pernas'],
      ['Agachar', 'Só o quadril vai para trás'],
    ],
  },
  'stiff-smith': {
    primario: 'Posterior de coxa',
    secundarios: ['Glúteos', 'Lombar'],
    comeca: 1,
    recorte: [130, 0, 340, 427],
    setas: [[[222, 250], [222, 345]], [[305, 205], [368, 195]]],
    ida: { nome: 'Desça', frase: 'Leve o quadril para a parede de trás.' },
    volta: { nome: 'Suba', frase: 'Traga o quadril de volta para a frente.', forca: true },
    confere: [
      { texto: 'Barra encostada nas coxas', dica: 'Chegue mais perto da barra.', em: [275, 258] },
      { texto: 'Costas retas', dica: 'Aponte o peito um pouco para a frente.', em: [265, 135] },
    ],
    dicas: ['Feche uma porta com o quadril.', 'Deslize a barra pelas pernas.', 'Mantenha o peito apontado para a frente.'],
    erros: [
      ['Costas curvadas', 'Costas retas'],
      ['Agachar', 'Só o quadril vai para trás'],
      ['Soltar a barra fora do gancho', 'Girar para soltar e para prender'],
    ],
  },
  'mesa-flexora': {
    primario: 'Posterior de coxa',
    secundarios: ['Panturrilhas'],
    recorte: [90, 60, 430, 360],
    setas: [[[155, 320], [190, 165], [110, 235]]],
    ida: { nome: 'Puxe', frase: 'Leve o rolo em direção ao glúteo.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe o rolo descer devagar.' },
    confere: [
      { texto: 'Rolo logo acima do calcanhar', dica: 'Ajuste o rolo até ele ficar acima do tênis.', em: [240, 305] },
      { texto: 'Joelhos fora do banco', dica: 'Deixe os joelhos logo depois da borda.', em: [325, 265] },
    ],
    dicas: ['Leve o rolo em direção ao glúteo.', 'Cole o quadril no banco.', 'Segure o rolo na descida.'],
    erros: [
      ['Quadril subindo', 'Quadril colado no banco'],
      ['Rolo solto na descida', 'Descida em 2 segundos'],
    ],
  },
  'cadeira-flexora': {
    primario: 'Posterior de coxa',
    secundarios: ['Panturrilhas'],
    recorte: [140, 10, 370, 410],
    setas: [[[215, 345], [345, 392], [265, 400]]],
    ida: { nome: 'Puxe', frase: 'Leve os calcanhares para baixo do banco.', forca: true },
    volta: { nome: 'Volte', frase: 'Deixe as pernas subirem devagar.' },
    confere: [
      { texto: 'Costas encostadas no banco', dica: 'Afunde as costas no encosto.', em: [440, 170] },
      { texto: 'Coxas presas no apoio', dica: 'Baixe o apoio até ele prender as coxas.', em: [350, 205] },
    ],
    dicas: ['Leve os calcanhares para baixo do banco.', 'Cave o chão com os calcanhares.', 'Segure o peso na volta.'],
    erros: [
      ['Costas saindo do banco', 'Costas coladas no encosto'],
      ['Movimento pela metade', 'Ir até quase esticar'],
    ],
  },
  'elevacao-pelvica': {
    primario: 'Glúteos',
    secundarios: ['Posterior de coxa'],
    recorte: [110, 80, 480, 347],
    setas: [[[357, 350], [345, 215]]],
    ida: { nome: 'Suba', frase: 'Empurre a barra com o quadril até o teto.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe o quadril descer devagar.' },
    confere: [
      { texto: 'Costas apoiadas no banco', dica: 'Apoie a borda do banco abaixo das escápulas.', em: [480, 240] },
      { texto: 'Pés firmes, na linha do joelho', dica: 'Empurre o chão com o calcanhar.', em: [190, 385] },
    ],
    dicas: ['Empurre o chão com o calcanhar.', 'Leve a barra para o teto.', 'Pare quando o corpo virar uma mesa.'],
    erros: [
      ['Costas arqueadas no alto', 'Corpo reto como uma mesa'],
      ['Força na ponta do pé', 'Força no calcanhar'],
    ],
  },
  'cadeira-abdutora': {
    primario: 'Glúteos',
    secundarios: [],
    recorte: [200, 20, 310, 390],
    setas: [[[300, 275], [398, 262], [350, 300]]],
    ida: { nome: 'Abra', frase: 'Empurre os apoios para fora.', forca: true },
    volta: { nome: 'Feche', frase: 'Deixe os apoios voltarem devagar.' },
    confere: [
      { texto: 'Costas encostadas no banco', dica: 'Afunde as costas no encosto.', em: [400, 150] },
      { texto: 'Joelhos nos apoios', dica: 'Encoste a lateral dos joelhos nos apoios.', em: [300, 240] },
    ],
    dicas: ['Empurre os apoios para as paredes.', 'Pare um instante com as pernas abertas.', 'Feche sem deixar as placas baterem.'],
    erros: [
      ['Tronco dando impulso', 'Tronco parado'],
      ['Fechar rápido', 'Fechar em 2 segundos'],
    ],
  },
  'gluteo-polia': {
    primario: 'Glúteos',
    secundarios: ['Posterior de coxa'],
    recorte: [130, 20, 390, 370],
    setas: [[[295, 365], [185, 250], [205, 340]]],
    ida: { nome: 'Empurre', frase: 'Leve o calcanhar para a parede de trás.', forca: true },
    volta: { nome: 'Volte', frase: 'Deixe o pé voltar devagar ao lado do outro.' },
    confere: [
      { texto: 'Mãos firmes no aparelho', dica: 'Segure o aparelho para o corpo não balançar.', em: [490, 85] },
      { texto: 'Tornozeleira presa', dica: 'Aperte a tornozeleira logo acima do tênis.', em: [320, 340] },
    ],
    dicas: ['Leve o calcanhar para a parede de trás.', 'Mantenha o tronco parado, como uma parede.', 'Segure o cabo na volta.'],
    erros: [
      ['Costas arqueadas', 'Tronco parado'],
      ['Perna balançando', 'Perna devagar, sem embalo'],
    ],
  },
  'cadeira-extensora': {
    primario: 'Quadríceps',
    secundarios: [],
    recorte: [130, 30, 440, 390],
    setas: [[[425, 390], [530, 290], [510, 370]]],
    ida: { nome: 'Estique', frase: 'Leve o rolo para cima, até esticar as pernas.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe o rolo descer devagar.' },
    confere: [
      { texto: 'Costas encostadas no banco', dica: 'Afunde as costas no encosto.', em: [215, 200] },
      { texto: 'Rolo logo acima do pé', dica: 'Ajuste o rolo até ele ficar acima do tênis.', em: [430, 330] },
    ],
    dicas: ['Leve o rolo em direção ao teto.', 'Segure o banco com as mãos.', 'Segure o rolo na descida.'],
    erros: [
      ['Chutar o peso', 'Subir sem impulso'],
      ['Quadril saindo do banco', 'Quadril colado no banco'],
    ],
  },
  'panturrilha-em-pe': {
    primario: 'Panturrilhas',
    secundarios: [],
    recorte: [205, 75, 260, 300],
    setas: [[[265, 358], [265, 290]]],
    ida: { nome: 'Suba', frase: 'Cresça até a ponta dos pés.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe o calcanhar passar da linha do apoio.' },
    confere: [
      { texto: 'Só a ponta do pé no apoio', dica: 'Deixe o calcanhar para fora do degrau.', em: [325, 352] },
      { texto: 'Joelhos quase esticados', dica: 'Fique alto, sem travar os joelhos.', em: [325, 310] },
    ],
    dicas: ['Empurre o teto com a cabeça.', 'Pare um instante lá em cima.', 'Desça até o calcanhar passar do degrau.'],
    erros: [
      ['Quicar embaixo', 'Parar um instante embaixo'],
      ['Movimento curto', 'Subir e descer até o fim'],
    ],
  },
  'panturrilha-sentado': {
    primario: 'Panturrilhas',
    secundarios: [],
    recorte: [50, 20, 370, 390],
    setas: [[[308, 352], [308, 285]]],
    ida: { nome: 'Suba', frase: 'Empurre o apoio para cima com os joelhos.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe o calcanhar passar da linha do apoio.' },
    confere: [
      { texto: 'Só a ponta do pé no apoio', dica: 'Deixe o calcanhar para fora do degrau.', em: [255, 345] },
      { texto: 'Apoio firme sobre os joelhos', dica: 'Ajuste a almofada até ela prender as coxas.', em: [260, 220] },
    ],
    dicas: ['Levante o apoio com os joelhos.', 'Pare um instante lá em cima.', 'Desça até o calcanhar passar do degrau.'],
    erros: [
      ['Quicar embaixo', 'Parar um instante embaixo'],
      ['Movimento curto', 'Subir e descer até o fim'],
    ],
  },
  'elevacao-pernas': {
    primario: 'Abdômen',
    secundarios: [],
    recorte: [70, 0, 420, 427],
    setas: [[[268, 385], [205, 225], [185, 325]]],
    ida: { nome: 'Suba', frase: 'Leve os joelhos em direção ao peito.', forca: true },
    volta: { nome: 'Desça', frase: 'Deixe as pernas descerem devagar.' },
    confere: [
      { texto: 'Corpo parado antes de subir', dica: 'Espere o corpo parar de balançar.', em: [330, 220] },
      { texto: 'Mãos firmes na barra', dica: 'Aperte a barra antes de subir.', em: [330, 30] },
    ],
    dicas: ['Enrole o quadril em direção ao peito.', 'Mantenha o corpo parado, sem embalo.', 'Desça mais devagar do que subiu.'],
    erros: [
      ['Corpo balançando', 'Corpo parado'],
      ['Só as coxas sobem', 'Quadril enrola junto'],
    ],
  },
  'abdominal-polia': {
    primario: 'Abdômen',
    secundarios: [],
    recorte: [130, 90, 370, 300],
    setas: [[[398, 170], [390, 290], [435, 235]]],
    ida: { nome: 'Enrole', frase: 'Leve os cotovelos em direção às coxas.', forca: true },
    volta: { nome: 'Volte', frase: 'Deixe o cabo levantar o tronco devagar.' },
    confere: [
      { texto: 'Joelhos firmes no colchonete', dica: 'Afaste um pouco os joelhos no colchonete.', em: [290, 320] },
      { texto: 'Corda ao lado da cabeça', dica: 'Prenda a corda ao lado da cabeça.', em: [355, 195] },
    ],
    dicas: ['Enrole o tronco como um tapete.', 'Leve os cotovelos às coxas.', 'Segure o cabo na volta.'],
    erros: [
      ['Puxar com os braços', 'Mãos paradas na cabeça'],
      ['Quadril indo para trás', 'Quadril parado'],
    ],
  },
  'abdominal-maquina': {
    primario: 'Abdômen',
    secundarios: [],
    recorte: [170, 40, 340, 350],
    setas: [[[262, 88], [372, 150], [345, 65]]],
    ida: { nome: 'Enrole', frase: 'Leve o peito em direção às coxas.', forca: true },
    volta: { nome: 'Volte', frase: 'Deixe o encosto voltar devagar.' },
    confere: [
      { texto: 'Costas encostadas no apoio', dica: 'Encoste as costas antes de começar.', em: [285, 215] },
      { texto: 'Pés presos embaixo do rolo', dica: 'Encaixe os pés embaixo do rolo.', em: [365, 350] },
    ],
    dicas: ['Enrole o tronco como um tapete.', 'Leve o peito em direção às coxas.', 'Volte sem deixar as placas baterem.'],
    erros: [
      ['Puxar com os braços', 'Braços só acompanham'],
      ['Voltar solto', 'Voltar em 2 segundos'],
    ],
  },
  prancha: {
    primario: 'Abdômen',
    secundarios: ['Lombar'],
    comeca: 1,
    recorte: [50, 150, 470, 230],
    setas: [],
    ida: { nome: 'Segure', frase: 'Afaste o chão com os antebraços e respire.' },
    confere: [
      { texto: 'Cotovelos embaixo dos ombros', dica: 'Puxe os cotovelos para baixo dos ombros.', em: [405, 340] },
      { texto: 'Corpo reto como uma tábua', dica: 'Alinhe cabeça, quadril e calcanhar.', em: [270, 275] },
    ],
    dicas: ['Afaste o chão com os antebraços.', 'Imagine uma tábua da cabeça aos pés.', 'Solte o ar devagar, sem prender.'],
    erros: [
      ['Quadril caindo', 'Quadril na linha do ombro'],
      ['Prender o ar', 'Respirar o tempo todo'],
    ],
  },
}

/** Trocas para quando o aparelho está ocupado: mesmo músculo, fora da ficha, com compostos no lugar de compostos. Quem prefere máquinas vê as máquinas antes. */
export function alternativas(id: string, naFicha: string[], limitacoes: Limitacao[], preferencia?: Preferencia): string[] {
  const natureza = (outro: string) => (info(outro).composto === info(id).composto ? 0 : 1)
  const solto = (outro: string) => (preferencia === 'maquinas' && livre(outro) ? 2 : 0)
  return Object.keys(EXERCICIOS)
    .filter(
      (outro) =>
        outro !== id &&
        !naFicha.includes(outro) &&
        !proibido(outro, limitacoes) &&
        GUIA[outro]?.primario === GUIA[id]?.primario,
    )
    .sort((a, b) => solto(a) + natureza(a) - solto(b) - natureza(b))
}

/** A troca para um exercício que a limitação não permite: mesmo músculo antes, e as indicadas no catálogo na frente. */
export function sugestaoDeTroca(id: string, naFicha: string[], limitacoes: Limitacao[], preferencia?: Preferencia): string | undefined {
  const { trocas = [], maquinas = [] } = info(id)
  const indicadas = [...trocas, ...maquinas].filter((t) => !naFicha.includes(t) && !proibido(t, limitacoes))
  const solto = (t: string) => (preferencia === 'maquinas' && livre(t) ? 2 : 0)
  const peso = (t: string) => solto(t) + (indicadas.includes(t) ? 0 : 1)
  const mesmo = alternativas(id, naFicha, limitacoes, preferencia).sort((a, b) => peso(a) - peso(b))
  return mesmo[0] ?? indicadas.sort((a, b) => solto(a) - solto(b))[0]
}

/** O catálogo que cabe na ficha, separado por músculo. Os músculos que a ficha já treina vêm antes. */
export function catalogo(naFicha: string[], limitacoes: Limitacao[], preferencia?: Preferencia): { musculo: Musculo; ids: string[] }[] {
  const solto = (id: string) => (preferencia === 'maquinas' && livre(id) ? 1 : 0)
  const grupos = new Map<Musculo, string[]>()
  for (const id of Object.keys(EXERCICIOS)) {
    if (naFicha.includes(id) || proibido(id, limitacoes) || !GUIA[id]) continue
    grupos.set(GUIA[id].primario, [...(grupos.get(GUIA[id].primario) ?? []), id])
  }
  const daFicha = new Set(naFicha.map((id) => GUIA[id]?.primario))
  return [...grupos]
    .map(([musculo, ids]) => ({ musculo, ids: ids.sort((a, b) => solto(a) - solto(b)) }))
    .sort((a, b) => Number(daFicha.has(b.musculo)) - Number(daFicha.has(a.musculo)))
}
