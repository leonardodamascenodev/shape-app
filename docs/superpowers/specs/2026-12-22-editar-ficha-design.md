# Editar a ficha e ver a evolução (parte 2A)

Aprovado em 22/12/2026, com 5 ajustes. A 2B (volume semanal, semana leve, "Por que esse treino?") só começa depois do teste na academia.

## Por quê
A ficha é do app, não da pessoa: não dá para trocar um aparelho que a academia não tem, nem ver se a carga está subindo.

**Não pode:** mudar histórico, recordes, cargas ou regulagens; perder uma edição sem a pessoa pedir; mostrar gráfico que engana.

## Abordagens
1. **Editar a ficha salva e marcá-la como editada (escolhida).** Simples, e nada automático mexe numa ficha marcada.
2. **Guardar a lista de mudanças sobre a original.** Uma atualização do app mudaria a ficha por baixo.

## Editar
- Aba Treino → **Editar ficha**. Séries de 1 a 10, faixa de 1 a 50 repetições (5 a 300 s na prancha), descanso de 15 s a 10 min.
- Tocar no exercício abre o painel com **Salvar**. Reordenar (setas), remover (com "Desfazer"), trocar e adicionar gravam na hora.
- Um exercício não se repete na ficha, e ela tem pelo menos um.
- **Trocar:** mesmo músculo primeiro, máquinas no topo para quem prefere. "Ver todos" mostra o resto. O que a limitação proíbe não aparece. Se a troca muda a faixa ou o descanso, isso aparece antes de salvar.
- **Tempo:** estimativa de sempre, arredondada para 5 min. Acima do limite, avisa e não bloqueia. "75 min ou mais" não tem limite.
- **Voltar à ficha original:** a que o app monta com o perfil atual. A confirmação lista o que se perde. Tira a marca de editada.
- Com treino em andamento, a edição vale a partir do próximo.

## Mudar a faixa
- Antes de salvar, mostra a próxima meta.
- **Pesada demais:** o novo mínimo é maior que a maior série feita com a carga atual. **Leve demais:** o novo máximo é menor que a menor série feita com ela. Se a nova faixa já tem histórico próprio, não há aviso.
- O aviso oferece **Refazer teste no próximo treino**. Fica marcado na ficha, dá para cancelar, e some quando a primeira série do teste é feita. Iniciar e descartar o treino não apaga a marca. O teste começa 10% abaixo da última carga, como já é hoje.
- Um teste que ficou aberto em outra faixa não muda a carga desta, se ela já tem séries próprias. Com o teste marcado, ele recomeça na faixa nova.
- Barra fixa avisa, mas não tem teste. Exercício sem carga não avisa.

## Trocar durante o treino
- **Só hoje:** como já era.
- **Sempre:** troca também na ficha, na mesma posição e com o total de séries dela, mesmo com parte já feita hoje. Vale só nessa ficha. Se o novo já estiver na ficha, ou se o exercício tiver saído dela, "Sempre" não aparece.
- As duas opções dizem as séries, a faixa e o descanso antes do toque. O painel ignora o segundo toque de um toque duplo.

## Mudar o perfil
- Ficha editada fica como está, inclusive as repetições que devem sobrar. As outras são refeitas. O app diz quais ficaram.
- **Limitação nova:** o exercício proibido aparece marcado na ficha e no treino, antes da 1ª série, com a troca sugerida em um toque ("Só hoje" ou "Sempre", no treino). Nunca sai sozinho.

## Tela do exercício
- Aberta pela ficha (Hoje e Treino) e pelo treino feito.
- **Evolução:** dois gráficos com os mesmos dias, um embaixo do outro: carga de trabalho e média de repetições por série com ela. Últimos 12 treinos. Sem carga, só repetições ou segundos.
- **Faixas diferentes:** uma por vez, a mais recente primeiro. Nunca na mesma linha.
- Menos de 3 treinos na faixa: os números e uma frase, sem gráfico.
- Aquecimento e testes ficam fora. O teste que acertou a carga entra, porque já conta como 1ª série.
- **Recordes:** maior carga, mais repetições e maior força estimada, sempre com a série real. Últimas 5 sessões. Regulagem, degrau e "Como fazer".

## Dados
- Banco na versão 3. Campos opcionais: `Treino.editada`, `ItemFicha.testar`, `ItemSessao.noLugarDe`.
- Nenhuma rotina automática altera ficha editada, nem a revisão ao abrir o app.
- **Backup formato 6**, que lê do 1 ao 5. Importar substitui tudo, inclusive edições. Se houver ficha editada no aparelho, a tela avisa e oferece salvar o atual antes.

## Pronto quando
- Testes: cada regra acima; edição durante o treino; perfil; revisão; backups 1 a 6; histórico intacto.
- Conferido no build em 390 × 844, claro e escuro, vindo da versão publicada. Revisão independente antes de publicar.
