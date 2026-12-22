# Shape

App de treino, dieta e progresso para iPhone. É um PWA: um site que se instala na tela de início, funciona sem internet e não passa pela App Store.

**Abrir:** https://leonardodamascenodev.github.io/shape-app/

> Etapa 1 de 7: o app instala, abre offline e tem o visual e as 5 abas. Os módulos entram nas próximas etapas.

## Instalar no iPhone

1. Abra o link no **Safari**, não dentro do Instagram ou do WhatsApp.
2. Toque em **Compartilhar**. Se o botão não aparecer, toque antes nos três pontinhos.
3. Escolha **Adicionar à Tela de Início**.
4. Abra o Shape sempre pelo ícone. O navegador e o app instalado guardam dados separados.

Quando houver versão nova, o app mostra um aviso. Ele só troca de versão quando você toca em **Atualizar**.

## Rodar no computador

Precisa do Node 24 ou mais novo.

```bash
npm install
npm run dev      # desenvolvimento
npm test         # testes
npm run build    # gera a pasta dist/
npm run preview  # abre a versão gerada, com uso offline
npm run icones   # refaz os ícones a partir de assets/icone.svg
```

## Publicar

Todo push na `main` roda os testes, gera o app e publica no GitHub Pages ([deploy.yml](.github/workflows/deploy.yml)). Se um teste falhar, nada é publicado.

Para publicar uma cópia sua:

1. No repositório, vá em **Settings → Pages** e escolha **GitHub Actions** em *Source*.
2. Se o repositório tiver outro nome, troque `base` em [vite.config.ts](vite.config.ts).

## Privacidade

O app não tem servidor. O que você registrar fica só no aparelho, e nenhum dado pessoal deve entrar neste repositório, que é público.

## Aviso

O app não substitui acompanhamento de médico, nutricionista ou educador físico.
