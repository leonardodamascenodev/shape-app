# Shape, etapa 3, entrega 2, parte 1: máquinas e o novo "Como fazer"

## Por que existe
O usuário é iniciante, não se sente seguro com peso livre e tem vergonha de errar na academia. O "Como fazer" atual é texto demais: ele lê e continua sem entender o movimento.

## Objetivo
Abrir o treino e encontrar só aparelhos que ele consegue usar, entender cada movimento batendo o olho e só subir a carga quando a técnica estiver boa.

## As três partes da entrega 2
1. **Esta:** preferência por máquinas e novo "Como fazer".
2. **Plano:** edição do plano e dos descansos, volume semanal por músculo, deload, tela do exercício com gráfico e "Por que esse treino?".
3. **Aparelho:** "Me filmar" e o teste do aviso com o celular bloqueado pelo app Atalhos.

Cada parte tem desenho, revisão independente e deploy próprios.

## O que seria um fracasso
- Perder ou alterar qualquer treino já feito.
- Uma seta apontando para o lado errado, ou uma foto que não é do exercício.
- Passo obrigatório a mais para registrar uma série normal.
- Texto que chame a atenção de quem está em volta, ou que faça a pessoa se sentir avaliada.
- Prometer resultado que os estudos não sustentam.

## Limites
Os das etapas anteriores: custo zero, sem servidor, offline, português, 390×844, contraste AA, toques de 48 px, sem dado pessoal no git. Nada toca som novo nem pausa a música.

## Caminhos avaliados
- **Fotos atuais com camada vetorial por cima (escolhido):** pessoa e aparelho reais, leve, offline. Exige marcar e conferir cada exercício. É o que o usuário descreveu.
- **Boneco redesenhado em vetor:** visual uniforme, mas são dezenas de desenhos, e um ângulo errado ensina errado.
- **Vídeos prontos:** mostram melhor o movimento, mas pesam, têm direitos autorais e dependem de internet. Ficam só como atalho para o YouTube.

O usuário decidiu: as três partes; as trocas de leg press, glúteo na polia e stiff no Smith; o cartão em Hoje; e que a técnica segura a carga.

## 1. Preferência por máquinas

### Onde se escolhe
- **Onboarding**, na rotina: "Prefiro máquinas" ou "Misto", sem opção pré-marcada.
- **Ajustes → Editar perfil:** a mesma pergunta.
- **Hoje, para quem já usa o app:** um cartão com as duas opções. Some depois da escolha. Até lá, o plano fica como está.

Texto de apoio: "Para ganhar músculo, os dois dão resultado parecido."

### Trocas
| Ficha | Sai | Entra |
|---|---|---|
| Superiores | Supino reto com barra | Supino máquina |
| | Remada curvada | Remada máquina *(nova)* |
| | Desenvolvimento com halteres | Desenvolvimento máquina |
| | Rosca direta com barra | Rosca na polia *(nova)* |
| | Tríceps testa | Tríceps na polia com corda |
| Inferiores | Agachamento livre | Agachamento hack (o leg press já está na ficha) |
| | Stiff | Stiff no Smith *(novo)* (a mesa flexora já está na ficha) |
| | Elevação de pernas | Abdominal na máquina *(novo)* |
| Peito, ombro e tríceps | Supino inclinado com halteres | Supino inclinado máquina |
| | Elevação lateral com halteres | Elevação lateral na polia |
| Costas e bíceps | Barra fixa | Puxada com pegada neutra |
| | Remada unilateral | Remada máquina *(nova)* |
| | Rosca martelo | Rosca martelo na polia *(nova)* |
| | Rosca inclinada | Rosca Scott na máquina *(nova)* |
| Pernas e abdômen | Agachamento búlgaro | Leg press 45° |
| | Elevação pélvica | Glúteo na polia |

O supino no Smith *(novo)* entra como alternativa em "Trocar exercício". A prancha fica: não tem equivalente em máquina. São 7 exercícios novos, todos com par de fotos conferido no free-exercise-db.

### Regras
- Séries e faixa de repetições não mudam. O descanso só cai para 60 s quando um composto vira isolador, como no glúteo na polia.
- A limitação vence a preferência. O substituto precisa passar nas duas.
- Nenhum exercício se repete na mesma ficha. Se não sobrar máquina permitida, fica o exercício original, desde que a limitação deixe; senão, ele sai, como hoje.
- "Trocar exercício" mostra as máquinas primeiro, mas ainda oferece os livres.
- Trocar a preferência refaz as fichas e não toca em treinos feitos nem no treino em andamento. Voltar para "Misto" traz os exercícios e as cargas de antes.
- Exercício novo começa sem carga sugerida, como qualquer primeira vez.
- No Smith, o número é a soma das anilhas, porque o peso da barra varia entre aparelhos.

## 2. Novo "Como fazer"
```
┌ Como fazer             ✕ ┐
│ ┌──────────────────────┐ │
│ │    foto grande       │ │
│ │      ↓ seta          │ │
│ │   ◯ onde olhar       │ │
│ └──────────────────────┘ │
│  1 Início  2 Puxe  3 Volte│
│  Leve a barra ao peito   │
│  ▓▓▓▓░░░░░░  1 s puxando │
│  (      Próximo      )   │
│ ──────────────────────── │
│  ✗ Balançar o tronco     │
│  ✓ Tronco parado         │
│  ▷ Ver vídeo             │
└──────────────────────────┘
```
- **Três passos, no ritmo da pessoa.** Início destaca onde o corpo se apoia. Os outros dois mostram a ida e a volta, cada um com a sua seta. Tocar no número ou em "Próximo" avança; nada passa sozinho.
- **Os nomes seguem o movimento:** no supino é "Desça" e "Suba"; na puxada, "Puxe" e "Volte". A prancha tem só "Início" e "Segure".
- **Uma frase por passo,** curta e sobre o efeito do movimento: "empurre o chão", não "estenda os joelhos".
- **Barra de ritmo:** 1 s na parte que faz força, 2 s na volta, em sincronia com a foto. Com movimento reduzido, a barra fica parada e o tempo aparece escrito.
- **Erros:** 2 ou 3 pares curtos de errado e certo, com ícone além da cor.
- **Ver vídeo:** abre a busca do YouTube com o nome do exercício. Sem internet, fica desativado e diz por quê.
- **Como abrir:** pelo ⋯ ou tocando na foto durante a série.

A lista atual de 3 a 5 dicas sai. Todos os exercícios do app recebem o formato novo, não só as máquinas.

### Setas e destaques
Ficam numa camada separada da foto, presa às coordenadas dela, para acompanhar qualquer tamanho. Precisam ser legíveis tanto nas fotos escuras quanto nas de parede vermelha. Fotos escuras demais são clareadas na conversão. Para leitores de tela, a frase do passo descreve o movimento.

## 3. Dica e conferência durante a série
A tela da série mostra **um bloco por vez**, nunca dois:

- **Antes da 1ª série:** "Confira antes de começar", com 2 pontos que dá para ver no espelho ou sentir no corpo, como "Costas encostadas no banco". É só leitura, sem marcar nada.
- **Nas outras séries:** uma dica. Ela é a mesma durante o treino e muda no treino seguinte.
- **Se algo não deu certo:** a dica daquele ponto toma o lugar até a pessoa responder "Deu".

### "Deu pra fazer assim?"
```
┌ Série 2 de 3 ───────────┐
│   −   40 kg   +         │
│   −   10 reps  +        │
│ Deu pra fazer assim?    │
│ [  Deu  ] [ Não deu ]   │
│   Qual faltou?          │
│   ( Costas encostadas ) │
│   ( Pés firmes        ) │
│ [      Confirmar      ] │
└─────────────────────────┘
```
- Fica no painel que já existe, sem tela nova. Os 2 pontos aparecem só depois de "Não deu"; escolher um é opcional.
- **Responder é opcional.** Sem resposta, a série é gravada e a carga segue a regra atual.
- Não aparece no aquecimento. A resposta pode ser mudada em "Corrigir série".

### Técnica antes da carga
O app só sugere aumento quando todas as séries previstas chegaram ao topo da faixa **e nenhuma delas foi marcada "Não deu"**. Se só a técnica faltou, a carga fica, e a tela diz: "Você bateu as repetições. Acerte a posição e a carga sobe no próximo."

Vale para o treino seguinte com a mesma faixa: basta repetir o topo sem "Não deu" para a carga subir. A regra de reduzir 10% não muda. A pessoa continua podendo mudar a carga na mão.

## Dados
- O perfil ganha a preferência. Perfil antigo, sem ela, funciona como "Misto" e mostra o cartão.
- Cada série pode guardar a resposta e o ponto que faltou. Séries antigas continuam válidas.
- O backup passa ao formato 3 e lê os formatos 1 e 2. Uma versão antiga do app recusa o arquivo novo, com a mensagem que já existe.

## O que dizem os estudos
- **Haugen et al. (2023):** sem diferença detectada em hipertrofia entre máquina e peso livre, com poucos estudos de hipertrofia. A força melhora mais no tipo de exercício treinado.
- **Mayer:** segmentação, sinalização e coerência orientam os passos, as setas e o texto curto.
- **Chua et al. (2021) e McKay et al. (2024):** a primeira aponta vantagem do foco externo; a segunda, corrigindo o viés de publicação, acha efeito quase nulo no desempenho. As dicas usam esse formato por ser curto e concreto, e o app não promete resultado por isso.

As fontes entram no README. A tela "Por que esse treino?" é da parte 2.

## Pronto quando
- Testes passam por todas as combinações de preferência, limitações, experiência e tempo: sem repetição, sem exercício proibido e com peso livre só quando não houver máquina permitida.
- Testes cobrem: a técnica segurando a carga e liberando depois, série sem resposta, rotação da dica, perfil antigo, cartão em Hoje e backup dos três formatos.
- Um teste garante que todo exercício tem fotos, passos, setas dentro da foto, 2 pontos, dicas e 2 ou 3 erros.
- Cada exercício foi olhado passo a passo, conferindo a direção da seta com as fotos.
- Fluxo completo conferido no build em 390×844, claro e escuro, offline e com movimento reduzido.
- Quem usa a versão atual atualiza sem perder nada, mesmo com treino em andamento.
- A revisão independente foi feita e os problemas reais foram corrigidos antes do deploy.
- No iPhone, conferido pelo usuário: entendeu o movimento sem ler tudo, e responder à pergunta não atrapalhou a série.

## A critério de quem constrói
Textos, coordenadas, nomes internos, animações e visual, dentro do sistema existente e com a skill `frontend-design`.
