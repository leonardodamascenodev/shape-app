# Shape

App de treino, dieta e progresso para iPhone. É um PWA: um site que se instala na tela de início, funciona sem internet e não passa pela App Store.

**Abrir:** https://leonardodamascenodev.github.io/shape-app/

> Etapa 3 de 7, primeira entrega: o app conduz o treino série por série, com cargas, descanso, recordes e sugestão da próxima carga. A edição do plano e o volume por músculo vêm na segunda entrega. Dieta, gráficos e Coach entram nas próximas etapas.

## Instalar no iPhone

1. Abra o link no **Safari**, não dentro do Instagram ou do WhatsApp.
2. Toque em **Compartilhar**. Se o botão não aparecer, toque antes nos três pontinhos.
3. Escolha **Adicionar à Tela de Início**.
4. Abra o Shape sempre pelo ícone. O navegador e o app instalado guardam dados separados.

Quando houver versão nova, o app mostra um aviso. Ele só troca de versão quando você toca em **Atualizar**.

## Durante o treino

- **Registrar:** arraste **Concluí a série** até o fim, ajuste carga e repetições se mudaram e confirme. O descanso começa sozinho e conta desde o arraste.
- **Mexer no descanso:** arraste **Ajustar ou desfazer** para ver −15 s, +15 s, Pular e Desfazer série. Tudo que muda o treino pede arraste, para o bolso não apertar nada.
- **Aviso:** com o app aberto, a tela pisca em laranja e toca um bipe baixo, por cima da música. O modo silencioso cala o bipe, e dá para desligar em **⋯**.
- **Tela bloqueada:** o iPhone congela o app, então não há aviso. Ao voltar, o tempo está certo.
- **Tela acesa:** precisa do iOS 18.4 ou mais novo.
- **Fechou no meio?** Abra de novo e o treino continua de onde parou.

## Backup

Os dados existem só no aparelho. Se você apagar o app, eles somem junto.

- **Guardar:** em Hoje, toque na engrenagem → **Backup** → **Salvar backup** → **Salvar em Arquivos**. O Shape lembra você a cada 30 dias.
- **Restaurar:** na mesma tela, ou em **Já tenho um backup** ao abrir o app pela primeira vez. O arquivo substitui tudo o que estiver no aparelho.

O arquivo não tem senha e contém dados de saúde. Guarde num lugar só seu.

## Rodar no computador

Precisa do Node 24 ou mais novo.

```bash
npm install
npm run dev      # desenvolvimento
npm test         # testes
npm run build    # gera a pasta dist/
npm run preview  # abre a versão gerada, com uso offline
npm run icones   # refaz os ícones a partir de assets/icone.svg
npm run fotos    # baixa de novo as fotos dos exercícios
```

## Publicar

Todo push na `main` roda os testes, gera o app e publica no GitHub Pages ([deploy.yml](.github/workflows/deploy.yml)). Se um teste falhar, nada é publicado.

Para publicar uma cópia sua:

1. No repositório, vá em **Settings → Pages** e escolha **GitHub Actions** em *Source*.
2. Se o repositório tiver outro nome, troque `base` em [vite.config.ts](vite.config.ts).

## Privacidade

O app não tem servidor. O que você registrar fica só no aparelho, e nenhum dado pessoal deve entrar neste repositório, que é público.

## De onde vêm os números

- Gasto em repouso: fórmula de Mifflin-St Jeor (1990), multiplicada por um fator de atividade.
- Proteína de 2 g por kg: dentro da faixa do posicionamento da ISSN (2017).
- Cada músculo cerca de 2 vezes por semana: meta-análise de Schoenfeld e colegas (2016).
- Recorde de força estimada: fórmula de Epley, até 12 repetições.

As fotos dos exercícios são do [free-exercise-db](https://github.com/yuhonas/free-exercise-db), em domínio público.

## Aviso

O app não substitui acompanhamento de médico, nutricionista ou educador físico.
