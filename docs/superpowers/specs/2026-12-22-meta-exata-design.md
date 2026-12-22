# O app me passa a meta

Aprovado em 22/12/2026, com 5 ajustes. Entra antes da parte 2 da etapa 3.

## Por quê
Confirmar carga e repetições em toda série cansa. O app diz o que fazer, e a pessoa só corrige quando sai diferente.

**Não pode:** perder ou alterar dado salvo; marcar série por toque no bolso; mandar até a falha; apresentar estimativa como certeza.

## Abordagens
1. **Meta calculada do histórico (escolhida).** Corrigir uma série refaz meta, recordes e próxima carga sozinho.
2. **Meta gravada em cada série.** Permite comparar meta e feito, mas exige consertar o que veio depois a cada correção.

Ritmo: **+1 em cada série abaixo do topo (escolhido)**, em vez de +1 só na primeira, que levaria 8 treinos para subir em 3 × 8–10.

## Meta
- Mostra "40 kg × 9", com a faixa pequena embaixo.
- **Mesma carga:** repete a última vez, com +1 em cada série abaixo do topo. Prancha: +5 s.
- **Subiu, reduziu ou veio de outra faixa:** mínimo da faixa.
- **"Não deu" na última vez:** repete, sem +1. No topo, a carga não sobe.
- **Reduzir 10%** depois de 3 treinos abaixo do mínimo: igual, até uma carga que exista no aparelho. Barra livre nunca desce abaixo da barra.
- **Correção no treino:** com menos repetições, as próximas não pedem mais do que isso; com outra carga, repetem a carga e as repetições corrigidas.

## Aumento
| Tipo | Degrau padrão |
|---|---|
| Barra, Smith, máquina de anilhas | 2,5 kg |
| Halter | 1 kg até 10 kg, depois 2 kg |
| Máquina de pino | 5 kg |
| Peso extra | 2,5 kg, com o % sobre corpo + extra |

- Outro degrau pode ser salvo junto com a regulagem. De 0,5 a 50 kg. Também em ⋯, para exercício sem o que regular.
- Degrau de menos de 2%: sobe quantos forem precisos para chegar a 2%.
- Degrau de mais de 10%: com todas as séries no topo, busca mais 2 repetições em todas (+1 por treino), depois sobe.
- Smith só com a barra sobe direto: o peso dela é desconhecido.

## Concluir
- Arrastar "Concluí a série" grava a meta e inicia o descanso. Vale para aquecimento e teste.
- Série que já estava no formulário antigo durante a atualização ainda pode ser confirmada.

## "Fiz diferente"
- No descanso, na tela da série seguinte e no resumo. Abre preenchido e só altera ao Confirmar.
- Não muda o horário da série nem o descanso.
- "Anotar regulagem" aparece ao lado só depois da 1ª série. Nunca junto com uma pergunta.

## "Deu pra fazer assim?"
Uma vez por exercício, opcional, no descanso após a última série. Na última do treino, no resumo.

## Teste de carga
Exercício com carga e sem histórico. Ordem: guia → teste → séries. Barra fixa não tem teste.

**Carga inicial,** "estimativa leve para começar", trocada com um toque em − ou +. Percentual do peso corporal, da carga total: leg press 40%, outros compostos 20%, isoladores de perna em máquina (extensora, flexoras, abdutora e panturrilhas) 25%, outros isoladores 10%. Mulher × 0,6; intermediário × 1,5. **São números nossos, sem fonte.**
- Dois halteres: metade em cada. Um lado só: metade.
- Arredonda para baixo, até uma carga que exista. Barra livre: no mínimo a barra (20 kg; 10 kg nas de rosca e tríceps). Smith: só a barra.

**Pergunta:** depois do mínimo da faixa, "Quantas ainda sairiam com boa técnica?"

| Resposta | Ficha pede 3 | Ficha pede 1–2 |
|---|---|---|
| Não cheguei | −20%, no mínimo 1 degrau | igual |
| 0–1 | −1 degrau | igual |
| 2–3 | certa | certa |
| 4–5 | certa | +1 degrau |
| 6 ou mais | +25%, no mínimo 1 degrau | igual |
| Não sei | mesma carga | igual |

- **Limite:** 3 testes por treino; até 5 enquanto a resposta for "6 ou mais".
- Nunca sugere carga igual ou maior que uma que já ficou pesada no mesmo teste. Entre dois degraus, fica a menor.
- **Descanso:** o do exercício; 60 s depois de "6 ou mais".
- **Sem fechar:** usa a melhor carga hoje e continua no próximo treino. Se a pessoa treinou com outra carga, vale a dela, e o teste termina. Vale também para o teste interrompido antes da 1ª série: encerrar o treino o guarda.
- **Carga mínima pesada:** oferece trocar o exercício. O mesmo vale para a barra fixa sem peso extra abaixo do mínimo.
- **Sem resposta:** a pergunta continua na tela depois do descanso, e a próxima carga só aparece depois dela. Dá para mudar a resposta.
- A série que acerta a carga conta como a 1ª. As outras são teste: fora de volume, recordes e contagem.
- **Refazer teste de carga** (⋯): começa 10% abaixo da última carga.
- **Tempo:** avisa uma vez que o primeiro treino fica mais longo. Nenhum exercício é cortado.

## Textos
- "Pare quando ainda sobrarem X repetições" fica. Uma vez, explica: parou antes da meta, toque em "Fiz diferente".
- "Por que essa carga?" abre uma frase com o motivo real. Quando a carga muda, isso aparece sem tocar.
- Guia do iniciante: "Como escolher a carga" e "Quando subir a carga" passam a descrever estas regras.

## Dados
- O banco fica na versão 3. Só campos opcionais: `Serie.teste`, `ItemSessao.refazer`, `Guiado.degrau` e dois avisos em `config`.
- Backup no formato 5, que lê do 1 ao 4. O 4 mantém as regulagens do arquivo, e os degraus do aparelho ficam.

## Pronto quando
- Testes: meta batida; corrigida; subida em carga baixa; correção da última série; app fechado no descanso e com pergunta aberta; carga inicial leve, pesada e certa; testes sem fechar; exercício com histórico; backups 1 a 5; atualização no meio do treino.
- Conferido no build em 390 × 844, claro e escuro. Revisão independente antes de publicar.

## Fontes
Aumentos de 2 a 10% ao superar em 1–2 repetições: ACSM, 2009. O salto de 25% e a redução de 20% do teste são escolhas nossas.
