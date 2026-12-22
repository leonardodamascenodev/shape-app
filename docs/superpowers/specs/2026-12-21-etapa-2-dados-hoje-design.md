# Shape, etapa 2: banco, onboarding, Hoje e backup

## Por que existe
O Shape faz o papel do personal para quem não pode pagar um. Nesta etapa ele faz a "primeira consulta": conhece a pessoa, monta o plano, explica as metas e passa a guardar o histórico no aparelho.

## Objetivo
Terminar o onboarding e já usar a aba Hoje todo dia: ver a ficha, marcar o treino como feito, registrar peso e água. O histórico começa agora e alimenta o streak e o feed nas próximas etapas.

## Fora desta etapa
- Treino ativo, cargas, cronômetro, boneco e edição do plano (etapa 3).
- Registro de comida, anéis e ajuste semanal das calorias (etapa 4).
- Gráficos, fotos e outras medidas (etapa 5). Streak, conquistas e feed (etapa 7).

## O que seria um fracasso
- Perder ou corromper dados, inclusive ao importar um backup ruim.
- Treino gravado no dia errado ou duas vezes por toque duplo.
- Número inventado, botão sem função ou pergunta que não muda nada no app.
- Dado pessoal no repositório, inclusive em testes e capturas.

## Limites
Os mesmos da etapa 1: custo zero, sem servidor, offline, português, iPhone 13 em 390×844, toques de 48 px, contraste AA. O deploy só acontece depois da revisão de código independente.

## Caminhos avaliados
- **Uma tabela por assunto, criada quando a etapa precisar (escolhido):** consultas simples e tabelas independentes; cada etapa futura traz uma migração.
- **Um documento único:** backup trivial, mas regrava tudo a cada toque e não comporta fotos.
- **Todas as tabelas já:** sem migrações, mas obriga a adivinhar as etapas 3 a 6.

O usuário decidiu: treino esquecido pode ser lançado até 7 dias depois; ficha com "Marcar como feito", data do treino salva desde já e backup nesta etapa.

## Dados
IndexedDB via Dexie. `navigator.storage.persist()` é pedido na primeira abertura.

| Tabela | Guarda |
|---|---|
| `perfil` | nome, nascimento, sexo, altura, objetivo, dias da semana, tempo por treino, experiência, prontidão, limitações e as metas calculadas, com o peso usado na conta |
| `plano` | os treinos na ordem da fila, já adaptados à pessoa |
| `treinosFeitos` | data local, data e hora exatas, treino e cópia da ficha daquele dia; a hora fica vazia quando lançado depois |
| `pesos`, `cinturas` | um valor por data |
| `agua` | total em ml por data |
| `config` | último backup e adiamento do lembrete |

A data é sempre a do fuso do aparelho: um treino às 22h conta no próprio dia. Se o app voltar do segundo plano em outro dia, Hoje se atualiza.

## Onboarding
Uma pergunta por tela, com voltar e progresso. Os campos começam vazios. A primeira tela também oferece "Já tenho um backup".

1. **Você:** nome, data de nascimento, sexo (usado na fórmula), altura, peso e cintura opcional. A partir de 16 anos.
2. **Objetivo:** ganhar massa, manter ou definir. "Definir" não aparece para menores de 18 nem com IMC abaixo de 18,5.
3. **Rotina:** dias da semana (2 a 6), tempo por treino (45, 60 ou 75+ min) e experiência.
4. **Prontidão:** problema cardíaco, dor no peito, tontura, lesão, cirurgia recente e remédio contínuo. Qualquer "sim" recomenda liberação médica antes de treinar, sem travar o app.
5. **Limitações:** ombro, joelho, lombar, punho ou cotovelo.
6. **Resultado:** plano e metas, com a conta e o motivo de cada número.

Nada é gravado até a confirmação final; aí tudo entra de uma vez. Fechar no meio recomeça.

## Plano
Base: os 5 treinos do prompt (Upper, Lower, Push, Pull, Legs + abdômen). Adaptações:
- **Fila:** o próximo treino é o seguinte ao último feito, pela data do treino e não pela ordem de registro. Com menos de 5 dias, a volta demora mais, e o app avisa que cada músculo será treinado menos de 2x por semana.
- **Tempo:** se a estimativa passar do limite, saem isoladores do fim da ficha. Compostos nunca saem. A ficha mostra a duração estimada.
- **Iniciante:** exercícios de 4 séries passam a 3, com 3 repetições na reserva. Intermediário: 1 a 2 na reserva.
- **Limitações:** trocas fixas por região, sem repetir exercício na mesma ficha:
  - ombro: sai supino com barra e desenvolvimento; entram máquinas e elevações leves;
  - joelho: sai agachamento livre, búlgaro e extensora; entram exercícios de quadril e posterior;
  - lombar: sai remada curvada, stiff e agachamento livre; entram versões com apoio;
  - punho ou cotovelo: sai barra reta e tríceps testa; entram pegada neutra e corda.
- **Primeira volta da fila:** a ficha orienta a começar leve e calibrar a carga.

## Metas
| Meta | Conta |
|---|---|
| TMB | Mifflin-St Jeor |
| Gasto | TMB × 1,375 (2–3 dias), 1,55 (4–5) ou 1,725 (6) |
| Calorias | ganhar +7,5%, manter 0, definir −15%; nunca abaixo da TMB nem de 1.200 kcal (mulher) ou 1.500 (homem), nem mais de 500 acima do gasto; arredonda para 50 |
| Proteína / gordura | 2,0 g/kg / 0,95 g/kg |
| Carboidrato | o restante das calorias |
| Água | 37,5 ml/kg, arredonda para 100 ml |

As metas não mudam a cada pesagem. São recalculadas só quando a pessoa edita o perfil ou toca em "Recalcular com o peso atual".

## Aba Hoje
```
Bora, <nome>                    ⚙
┌ Upper · força      ~55 min ┐
│ Supino reto   4 × 6–8 150 s│
│ …                          │
│ [   Marcar como feito    ] │
└────────────────────────────┘
Peso de hoje        [ registrar ]
Água   750 de 2.700 ml  +250 +500
Metas  kcal · prot · carbo · gord
```
- **Marcar como feito:** grava, avança a fila e troca o card por "Feito hoje às 18h42", com "Desfazer". Um treino por dia.
- **Dia de descanso:** foco em sono, proteína e caminhada, com "Treinar hoje mesmo assim".
- **Peso:** já vem com o último valor; registrar de novo no mesmo dia corrige.
- **Água:** soma, com desfazer.
- **Lembrete de backup:** card após 30 dias sem backup; "Agora não" adia 7 dias.

## Aba Treino
As fichas do plano, com a próxima destacada, e a lista de treinos feitos por data, da qual dá para apagar um registro errado. Dieta, Progresso e Coach continuam "em breve".

**Marcar treino de outro dia:** a pessoa escolhe uma data dos últimos 7 dias (de ontem para trás) e qual treino fez. O app já sugere o que vinha na fila naquela data. Dias que já têm treino aparecem ocupados: continua valendo um por dia. Se o treino lançado for o mais recente, a fila anda a partir dele; se já houver um mais novo, a fila não muda. O registro guarda a data escolhida e fica sem horário, em vez de inventar um.

## Ajustes
Aberto pela engrenagem de Hoje: editar perfil, recalcular metas, backup e aviso de saúde. Editar rotina, experiência ou limitações refaz o plano sem mexer no histórico.

## Backup
- **Exportar:** gera `shape-backup-AAAA-MM-DD.json` com todas as tabelas e o número do formato. Abre o Compartilhar do iPhone (Salvar em Arquivos); sem suporte, baixa o arquivo. Cancelar não conta como backup feito.
- **Importar:** valida o arquivo inteiro antes de tocar no banco, mostra a data e o que ele contém e avisa que substitui tudo. A troca é completa ou não acontece.
- Arquivo inválido ou de versão mais nova do app: mensagem clara, dados intactos.
- O app avisa que o arquivo não tem senha e contém dados de saúde.

## Erros
Se o banco não abrir ou uma gravação falhar, a tela diz o que houve e nunca mostra como salvo o que não foi.

## Pronto quando
- Testes cobrem metas, fila, adaptações do plano, datas locais, toque duplo, treino lançado em data passada, exportar e importar (ida e volta, arquivo ruim, falha no meio).
- Onboarding, Hoje, Treino, Ajustes e backup conferidos em 390×844, claro e escuro, e offline.
- Quem já tinha a etapa 1 instalada atualiza e cai no onboarding.
- Revisão independente feita e problemas reais corrigidos antes do deploy.
- No iPhone: registrar, fechar, reabrir em modo avião, exportar para Arquivos e importar de volta.
- README atualizado.

## A critério de quem constrói
Validação, nomes internos, textos, tabela exata de trocas, forma de cada passo do onboarding e visual, dentro do sistema da etapa 1 e com a skill `frontend-design`.
