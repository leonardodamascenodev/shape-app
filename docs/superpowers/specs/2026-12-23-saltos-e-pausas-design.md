# Saltos grandes, pausas e carga mínima

Decidido em 23/12/2026, depois da simulação de 8 semanas. Completa [o app me passa a meta](2026-12-22-meta-exata-design.md).

## 1. Salto acima de 30%
- **Peso intermediário:** antes de subir, pergunta uma vez se existe peso entre os dois. "Tem" abre o degrau do aparelho; "Não tem" fica guardado.
- **Sem intermediário:** as repetições continuam subindo, +1 por treino, até a força estimada indicar 6 na carga nova. Limite: 20 em todas as séries, ou o topo da faixa, se for maior.
- **Chegou ao limite e a estimativa não deixa:** mantém a carga e oferece trocar o exercício ou tentar mesmo assim.
- **Ao subir:** a primeira meta é a estimativa, até o mínimo da faixa. Depois, +1 por treino. Enquanto as repetições crescem, estar abaixo da faixa não reduz a carga.
- **Qualquer aumento:** se a 1ª série sair 3 ou mais repetições abaixo da meta, oferece voltar à carga anterior nas séries restantes. O próximo treino segue dela, sem perder as repetições que já tinham saído.

Estimativa: Epley, com as repetições que a ficha manda sobrar dos dois lados da conta, sobre a pior série. Se a faixa começa abaixo de 6, vale o mínimo dela.
De 10% a 30%, continua a regra de 2 repetições a mais. No Smith também: sem o peso da barra, o percentual não quer dizer nada.

## 2. Volta depois de parado
| Sem treinar | Sugestão |
|---|---|
| Menos de 14 dias | Segue normal |
| De 14 a 20 dias | Mesma carga, mínimo da faixa |
| De 21 a 56 dias | Cerca de 10% a menos, mínimo da faixa |
| Mais de 56 dias | O mesmo, e oferece refazer o teste de carga |

- **Contagem:** a maior distância entre treinos desde a última vez do exercício. Assim, todo exercício é aliviado na primeira vez depois da pausa, e não só os do primeiro dia.
- **Os 14 dias** são o começo da pausa: sem um começo, a regra pegaria o intervalo normal entre treinos.
- **Degrau grande demais:** se tirar mais de 15%, mantém a carga e pede 3 repetições a menos.
- **Na tela:** o motivo e "Seguir com…", que recusa. A decisão vale para o treino.
- **Depois da volta:** enquanto as repetições crescem, estar abaixo da faixa não reduz a carga.
- **Duas pausas seguidas:** os 10% contam sobre o último treino. As 3 repetições a menos não se somam.
- Não conta como queda, não apaga recordes, e nunca pede mais do que saiu na última vez.

## 3. Menor carga ainda pesada
Em todo treino em que a última vez ficou toda abaixo do mínimo com a menor carga, um botão pequeno oferece a troca. "Não perguntar mais" vale para o exercício.

## 4. Barra fixa
- Iniciante recebe a puxada com pegada neutra na ficha nova. A barra continua na lista de trocas.
- Ficha que já tem a barra não muda, nem quando o perfil muda: ela mostra a oferta, com "Manter a barra". Some para quem já chega ao mínimo.

## 6. Teste de carga
Fica em +25%.

## Dados
Banco na versão 3, só campos opcionais: `ItemSessao.retorno`, `voltar` e `tentar`; `Guiado.semIntermediario` e `semTroca`. Backup no formato 7, que lê do 1 ao 6.

## Pendente
- **Prancha e elevação de pernas** param no topo da faixa (60 s e 15 repetições). Falta sugerir uma variação mais difícil.
