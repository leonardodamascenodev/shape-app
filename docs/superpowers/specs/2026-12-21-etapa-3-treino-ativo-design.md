# Shape, etapa 3, entrega 1: treino ativo

## Por que existe
É a parte do app que substitui o personal na academia. Vai ser usada com pressa, mão suada, música no fone e o celular em qualquer lugar: no banco, no chão, na mão ou no bolso.

## Objetivo
Tocar em "Iniciar treino" e ser conduzido até o resumo: exercício, série, carga e repetições já preenchidas, descanso, próxima série. No treino seguinte, o app já sabe a carga e diz quando subir.

## Entregas da etapa 3
1. **Esta (concluída e testada no iPhone):** treino ativo, cargas, descanso, trocas, recordes, sugestão de carga, resumo.
2. **Depois, com desenho próprio:** edição do plano e dos descansos, volume semanal por músculo, deload, tela do exercício com gráfico e "Por que esse treino?".

   Inclui testar um aviso com o celular bloqueado. O timer do iPhone pelo app Atalhos foi avaliado e descartado: ele pausa a música, troca de app a cada série e não acompanha mudanças no descanso. Falta testar um atalho que mostre uma notificação com vibração.

Fora das duas: feed, streak e conquistas (etapa 7).

## O que seria um fracasso
- Pausar ou abaixar de vez a música.
- Marcar série ou pular descanso com um toque sem querer.
- Perder uma série porque o app fechou, travou ou foi atualizado.
- Descanso com tempo errado depois de bloquear o celular.
- Mostrar carga, recorde ou comparação sem dado real por trás.
- Precisar digitar ou procurar botão para registrar uma série normal.

## Limites
Os das etapas anteriores: custo zero, sem servidor, offline, português, 390×844, contraste AA, sem dado pessoal no git. O deploy só acontece depois da revisão independente.

Limites do iPhone:
- Com a tela bloqueada ou em outro app, nada toca nem pisca. Ao voltar, o tempo está certo.
- A chave de silencioso cala o bipe.
- Manter a tela acesa no app instalado exige iOS 18.4 ou mais novo.

## Caminhos avaliados
- **Arrastar para agir (escolhido):** o arraste substitui o toque, sem passo extra. É um pouco mais lento que tocar.
- **Trava automática por inatividade:** protege tudo, mas toda série dura mais que o tempo da trava; seria preciso destravar sempre.
- **Toque comum com "Desfazer":** o mais rápido, mas o bolso ainda marca série.

O usuário delegou essa escolha. Ele decidiu: duas entregas; o aviso nunca pausa a música, e sem essa garantia fica sem bipe; tela laranja piscando; tela acesa; nada de toque acidental no bolso.

## Fluxo
```
┌ ⌄      12:41         ⋯ ┐   ┌ ⌄      14:05         ⋯ ┐
│   [ foto animada ]     │   │         ╭─────╮        │
│ Supino reto com barra  │   │         │ 1:47│        │
│ Série 2 de 4           │   │         ╰─────╯        │
│ 60 kg · 6–8 reps       │   │ Feito: 60 kg × 8       │
│ Pare com 1–2 sobrando  │   │                        │
│ Última vez: 60 kg × 7  │   │ Próxima: série 3 de 4  │
│ (●→ Concluí a série  ) │   │ (●→ Ajustar/desfazer ) │
└────────────────────────┘   └────────────────────────┘
```
1. **Iniciar treino**, em Hoje, abre o treino em tela cheia, sem a barra de abas. O relógio do treino fica no topo.
2. **Concluí a série** (arrastar) abre um painel com carga e repetições preenchidas, em botões − e + grandes. Tocar no número abre o teclado. **Confirmar** grava.
3. **O descanso conta desde o arraste**, não desde a confirmação: ajustar a carga não rouba tempo.
4. **Descanso:** anel grande com o tempo e o que vem a seguir. Na última série do exercício, mostra a foto do próximo. Arrastar "Ajustar ou desfazer" revela −15 s, +15 s, Pular e Desfazer série por 8 segundos.
5. **Fim do descanso:** a tela passa sozinha para a próxima série, piscando em laranja por 6 segundos, no máximo uma vez por segundo, com o bipe. Com movimento reduzido, fica laranja sem piscar.
6. **Última série:** resumo. **Salvar treino** grava no histórico e avança a fila.

### Bolso
Nada que marque série, mexa no descanso, pule exercício ou encerre o treino acontece só com toques. O arraste começa no botão, precisa percorrer quase todo o trilho e volta ao início se for solto antes. Fica afastado da borda, onde o iPhone usa o gesto de voltar. Teclado e VoiceOver têm um caminho equivalente.

### Voltar ao app
- O descanso guarda a hora em que termina. Se já acabou, a tela mostra "Descanso acabou há 1:20", sem bipe atrasado.
- Cada série é gravada na hora. Fechar o app no meio e reabrir volta ao mesmo ponto.
- Depois de 3 horas sem registro, o app abre em Hoje e o card pergunta: continuar, encerrar com o que foi feito ou descartar.
- O treino pertence ao dia em que começou, mesmo que passe da meia-noite. A duração vai do início à última série.

### Sair da tela sem encerrar
A seta no topo volta às abas. Uma faixa acima da barra mostra o tempo do descanso e leva de volta. O aviso laranja e o bipe continuam valendo. "Tem versão nova" não aparece durante o treino.

### Opções (⋯)
- **Como fazer:** fotos, músculos, 3 a 5 dicas e erros comuns.
- **Trocar exercício:** alternativas para o mesmo músculo, respeitando as limitações e sem repetir a ficha. Vale só nesse treino. As séries já feitas ficam no exercício antigo, e o novo recebe as que faltam.
- **Fazer outro agora:** escolhe um exercício pendente; o atual fica para depois.
- **Série de aquecimento:** sugere metade da carga. Não conta em séries, volume, recordes nem progressão.
- **Mais uma série.**
- **Corrigir série:** muda ou apaga qualquer série já feita nesse treino.
- **Bipe:** liga e desliga, e a escolha fica salva.
- **Pular exercício, encerrar e descartar treino:** confirmados com arraste. Encerrar sem nenhuma série descarta.

## Boneco
Os 37 exercícios do app têm duas fotos no free-exercise-db (domínio público), já conferidas uma a uma. Elas alternam a cada 0,8 s; com movimento reduzido, aparecem lado a lado. A prancha usa só a foto da posição. São convertidas para WebP e vão dentro do app, cerca de 1,6 MB, para funcionar offline desde a instalação.

## Carga
| Tipo | O número é | Passo dos botões | Aumento sugerido |
|---|---|---|---|
| Barra | total, com a barra | 2,5 kg | 2,5 kg |
| Halter | de cada halter | 1 kg | 2 kg |
| Máquina ou polia | o que está marcado no pino ou nas anilhas | 2,5 kg | 5 kg, "ou o próximo pino" |
| Barra fixa | peso extra, zero se não houver | 2,5 kg | 2,5 kg |
| Prancha e elevação de pernas | sem carga; segundos ou repetições | 5 s ou 1 rep | não há |

O teclado aceita qualquer valor, com vírgula ou ponto.

### Sugestão
Usa as últimas vezes que a pessoa fez aquele exercício, em qualquer treino. Se ele aparece em duas fichas com faixas diferentes, cada faixa segue a própria progressão:
- **Nunca fez:** a carga começa vazia, com a orientação de começar leve. Não confirma sem ela.
- **Todas as séries previstas chegaram ao topo da faixa, com a mesma carga:** sugere aumentar e volta ao mínimo da faixa.
- **Ficou abaixo do mínimo em 3 treinos seguidos com a mesma carga:** sugere 10% a menos, arredondado para o passo.
- **Outros casos:** mantém a carga.

A tela diz o motivo em uma frase. Da segunda série em diante, a carga vem da série anterior do próprio treino. As repetições vêm da mesma série da última vez, ou do mínimo da faixa quando a carga sugerida mudou. Se a pessoa mudou a carga no próprio treino, vêm da série anterior. O app sugere; quem decide é a pessoa.

### Recordes
"Recorde!" aparece ao confirmar uma série que supera o histórico em carga, em repetições com a mesma carga ou em 1RM estimado (Epley, até 12 repetições). A primeira vez no exercício não conta como recorde. Barra fixa não usa 1RM, porque o peso do corpo não entra na conta. Na prancha, vale o tempo.

## Resumo
Duração, séries, volume em kg, recordes e comparação de volume com a última vez da mesma ficha, só quando as duas têm cargas. Depois, esforço de 1 a 10 e uma nota, ambos opcionais. O volume soma os dois halteres e os dois lados, e não inclui o peso do corpo.

## Resto do app
- **Hoje:** o botão principal passa a ser "Iniciar treino" ou "Continuar treino". "Marcar como feito" continua, em segundo plano, para quem treinou sem o app. Desfazer um treino com séries gravadas passa a pedir confirmação.
- **Treino:** tocar num treino feito abre as séries, o resumo e a nota.
- **Um treino por dia:** com um em andamento, não dá para iniciar outro nem marcar o mesmo dia como feito.

## Dados
- O treino em andamento fica numa tabela própria, com a cópia da ficha, as séries e o fim do descanso.
- Ao salvar, vira um registro de `treinosFeitos` com as séries, a duração, o esforço e a nota. As duas mudanças acontecem juntas ou nenhuma acontece.
- Registros antigos, sem cargas, continuam válidos.
- Sugestão, recordes e comparação são sempre calculados do histórico. Apagar um treino corrige tudo.
- O backup passa ao formato 2 e continua lendo o formato 1.

## Som e tela
- O bipe é curto e baixo, em modo `ambient`, que se mistura à música. Se o aparelho não oferecer esse modo, não há bipe.
- A tela fica acesa enquanto há treino em andamento e o app está aberto; o pedido é refeito ao voltar. Sem suporte, o treino segue normalmente.

## Pronto quando
- Testes cobrem sugestão, recordes, volume, descanso por horário, arraste incompleto, toque simples que não age, troca no meio das séries, retomada, virada do dia, migração do banco e backup dos dois formatos.
- Um treino inteiro foi feito no build em 390×844, claro e escuro, offline, fechando e reabrindo no meio.
- Quem já usa a etapa 2 atualiza sem perder nada.
- A revisão independente foi feita e os problemas reais foram corrigidos antes do deploy.
- No iPhone, conferidos pelo usuário: a música não para com o bipe, a tela não apaga, o tempo está certo após bloquear, o arraste funciona com a mão suada e não dispara no bolso.

## A critério de quem constrói
Nomes internos, textos, dicas dos exercícios, lista de alternativas, animações e visual, dentro do sistema existente e com a skill `frontend-design`.
