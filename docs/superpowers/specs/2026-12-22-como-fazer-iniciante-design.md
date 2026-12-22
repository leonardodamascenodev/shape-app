# Como fazer em 4 passos e guia do iniciante

Aprovado em 22/12/2026, com 6 ajustes. Entra antes da parte 2 da etapa 3.

## Por quê

O "Como fazer" ensina o movimento, mas o iniciante trava antes dele: não sabe regular o aparelho, onde pôr o pino, como segurar. E sente vergonha de errar na frente dos outros.

**Não pode:** atrapalhar a série ou o descanso, apontar para o lugar errado na foto, perder dado salvo.

## Abordagens

1. **Guia abre sozinho uma vez por exercício (escolhida).** Garante que quem precisa vai ver. Interrompe uma vez.
2. **Só destacar o botão.** Não interrompe, mas é fácil de ignorar. Vale para exercício que já tem série registrada.

## Como fazer

O título do painel é o nome do exercício. Quatro passos, sempre a um toque:

| Passo | Conteúdo |
|---|---|
| Ajuste | Até 3 itens marcados na foto, com o pino ou as anilhas. "Minha regulagem" embaixo. |
| Posição | Pegada com ícone de mão, palmas e largura; pés, costas ou peito. Até 3 itens. |
| Movimento | Início, ida e volta, como hoje, com uma linha sobre amplitude e tranco. "Erros comuns" e o vídeo ficam recolhidos. |
| Sentir | Corpo de frente e de costas: principal forte, secundários claros. Queimação é normal; dor aguda na articulação é para parar. |

- **Eixo:** "articulação na linha do eixo" só em extensora, flexoras e Scott, que giram junto com ela. Nas outras, vale a referência certa (pegador no meio do peito, polia embaixo).
- **Item sem número:** quando a peça não aparece na foto.
- **Texto:** no máximo 3 itens por passo, de até 44 letras, sem rolar em 390 × 844.

### Abertura automática
- Abre em Ajuste quando chega a vez do exercício, fora do descanso, sem outro painel aberto e depois do alerta "Bora!".
- Fechar, em qualquer passo, conta como visto. Depois disso, a foto abre em Movimento.
- Exercício com série registrada, neste treino ou antes, não abre: o botão "Como fazer" fica laranja até a pessoa abrir.

### Minha regulagem
- Um texto de até 80 letras por exercício, salvo no aparelho e no backup.
- Aparece no Ajuste e na tela da série, como etiqueta sobre a foto, para não empurrar o botão de concluir. Vazia, é oferecida como "Anotar regulagem" depois da primeira série, no descanso e na série seguinte. Nunca bloqueia.
- Só em exercício que tem o que regular.

## Limitação no ombro
- Elevação lateral, para todos: até a altura do ombro, braços um pouco à frente do corpo.
- Com a limitação marcada, Sentir diz: "Doeu o ombro? Pare, nem com menos carga" e "Se a dor continuar, procure um profissional".
- A ficha tem uma elevação lateral só: na polia, com as séries da outra (4; 3 para iniciante).

## Guia do iniciante
Cards de uma ideia, um por vez: carga inicial; repetições sobrando; subir ou ir ao limite; respiração; regras da academia; vergonha. O segundo tema virou dois cards para respeitar os 3 itens.

- Abre uma vez depois do onboarding. Quem já usava vê um cartão em Hoje até abrir ou dispensar. Depois fica como atalho no fim de Hoje e em Ajustes.
- O número de repetições sobrando é o da ficha: 3 para iniciante, 1–2 para intermediário.
- **Subir a carga:** é a regra do "Hora de subir" (topo da faixa em todas as séries, sem "Não deu"). O guia explica essa regra e não cria outra.
- **Limite:** iniciante não precisa. Opcional na última série, em pino ou polia, com o movimento dominado.

## Dados
- Tabela nova `guias`: `{ exercicio, visto?, regulagem? }`. Banco na versão 3; as tabelas atuais não mudam.
- `config` ganha `guiaIniciante?` e `fichasRevisadas?`.
- Backup no formato 4, que lê 1, 2 e 3. Arquivo antigo não traz regulagens: as do aparelho ficam.

### Atualização das fichas salvas
Em vez de refazer a ficha, a revisão muda só a elevação lateral:
1. marca "cada lado" na versão da polia;
2. com limitação no ombro e as duas elevações na mesma ficha, junta na polia.

- Tudo o mais fica como está, inclusive exercício trocado. Histórico e treino em andamento não são lidos nem gravados. Cargas e recordes vêm do histórico.
- Uma transação grava as fichas e a marca `fichasRevisadas`. Se falhar, nada muda, o app abre normalmente e tenta na próxima vez.
- Fica fora da troca de versão do banco: ali, uma falha impediria o app de abrir.
- Importar backup antigo passa pela mesma revisão, dentro da transação da importação.

## Correções da parte 1
1. Smith: aquecimento e redução chegam a "Só a barra" (na barra fixa, a "Peso do corpo").
2. Uma elevação lateral só com limitação no ombro.
3. Quando a carga sobe, um "Não deu" de treino antigo não aparece mais como "Acerte nesta série".
4. Textos: barra fixa, abdominal na máquina, face pull.

## Fontes
- Repetições sobrando: Steele et al., 2017 (erro para menos; tendência de melhora com experiência). Halperin et al., 2022 (cerca de 1 repetição a menos; sem efeito claro do nível de treino). O texto diz só "costuma sobrar mais do que parece".
- Alinhamento com o eixo: ExRx. Não foi possível confirmar em página da NSCA.
- Vergonha: orientação da Cleveland Clinic e pesquisas de opinião. É evidência fraca, e o app não cita números.
