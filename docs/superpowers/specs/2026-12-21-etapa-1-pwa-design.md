# Shape, etapa 1: PWA instalável e publicado

## Por que existe
O Shape faz o papel do personal particular para quem não pode pagar um: treino, dieta pesada na balança (com comida brasileira) e IA num lugar só, sem anúncio e sem custo. É usado todo dia na academia, com pressa e a mão suada.

Prioridade máxima no app: treino ativo, registro de comida em poucos toques e visual. Conquistas, gráficos elaborados e Coach podem ser simples ou vir por último.

## Objetivo da etapa 1
Abrir o Shape pelo ícone no iPhone, em tela cheia, e sentir que é um app de verdade, mesmo com os módulos ainda vazios.

**Parte 1, versão mínima:** app publicado, instalável, com ícone provisório e uso offline. Pausa para o teste de instalação no iPhone.

**Parte 2, visual:** só começa depois da confirmação do teste. Entrega as 5 abas, o sistema visual, o ícone final e a tela "Como instalar".

## Fora desta etapa
Banco de dados, onboarding, exercícios, cronômetro, dieta, gráficos, backup e Coach. `navigator.storage.persist()` entra na etapa 2, com o banco.

## O que seria um fracasso
- Números ou treinos inventados na tela.
- Botões que não fazem nada.
- Dados pessoais no repositório.
- Atualização que recarrega o app sozinha (no futuro, no meio de um treino).

## Limites
- Custo zero, sem servidor. Repositório público `shape-app`, exigência do Pages no plano grátis.
- O arquivo do prompt fica fora do git; dados do usuário só entram pelo onboarding e ficam no aparelho. Commits com o e-mail anônimo do GitHub.
- Vite, React, TypeScript, Tailwind CSS, vite-plugin-pwa (Workbox), lucide-react e Framer Motion.
- Alvo: iPhone 13, 390×844, Safari. Interface em português do Brasil.

## Caminhos avaliados
- **A. Base visual de verdade (escolhido):** mais trabalho agora, mas as próximas etapas nascem com a cara certa.
- **B. Só o esqueleto:** mais rápido, mas o visual viraria retrabalho.
- **C. Vitrine com dados de exemplo:** impressiona, mas engana e seria jogada fora.

O A foi escolhido porque o visual é prioridade, com a versão mínima publicada antes para testar a instalação cedo.

## Comportamento

### Navegação
Barra inferior com Hoje, Treino, Dieta, Progresso e Coach. Rotas com `#` (ex.: `/shape-app/#/treino`), porque o Pages não redireciona rotas internas. Endereço desconhecido leva para Hoje.

### Conteúdo das abas
Cada aba tem título grande e diz em uma frase o que vai existir ali, marcada como "em breve". Sem botões falsos.

### Como instalar
Aparece quando o app não está em modo standalone: Safari → Compartilhar → "Adicionar à Tela de Início". Pode ser dispensada com "Continuar no navegador". Avisa que os dados do navegador e do app instalado são separados, então o uso real deve ser pelo ícone.

### Offline e atualização
Depois da primeira abertura com internet, o app abre em modo avião. Versão nova mostra um aviso com "Atualizar"; nada recarrega sem o toque.

### Publicação
Push na `main` roda testes e build e publica pelo GitHub Actions. Teste quebrado não publica. Endereço: `https://leonardodamascenodev.github.io/shape-app/`.

## Visual
- Strava na energia, Apple no acabamento: fundo neutro, laranja `#FC4C02` só para ação e destaque, cards com raio de 16 a 20 e blur na barra inferior e nos cabeçalhos.
- Fonte do sistema. Título grande que encolhe ao rolar.
- Tema segue o iPhone; escuro quando não houver preferência.
- Toques de no mínimo 48 px. Áreas do notch e da barra inferior respeitadas.
- Animações curtas, desligadas com `prefers-reduced-motion`.
- Contraste AA: branco sobre `#FC4C02` dá cerca de 3,4:1, então só vale para texto grande em negrito. Texto pequeno em laranja usa um tom ajustado por tema.
- `black-translucent` deixa o relógio do iPhone branco. No tema claro, a faixa do topo recebe fundo escuro para ele continuar legível. Conferir no aparelho.

## Pronto quando
- Testes e build passam, e o deploy fica verde.
- No iPhone: instala, abre pelo ícone sem a barra do Safari e abre em modo avião.
- As 5 abas funcionam em 390×844, nos temas claro e escuro, sem conteúdo sob o notch ou a barra inferior.
- Lighthouse com pelo menos 90 em Performance e Acessibilidade. As versões atuais não têm mais a nota "PWA"; a instalação é conferida no aparelho.
- README em português explica como rodar, publicar e instalar.

## A critério de quem constrói
Organização interna dos componentes, textos das abas, desenho do ícone (final na parte 2), tons neutros e ferramentas de teste além do Vitest.
