# Etapa 3, entrega 2, parte 1: máquinas e "Como fazer" — plano de implementação

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: superpowers:executing-plans (execução nativa). Os passos usam `- [ ]`.

**Goal:** ficha só com aparelhos para quem prefere máquinas, movimento explicado por imagem e técnica que segura a carga.

**Architecture:** a preferência é mais um filtro puro em `gerarPlano`. O guia de cada exercício vira dado: recorte da foto, trajeto da seta, 2 pontos de conferência, frases, dicas e erros. Uma camada SVG desenha esses dados sobre as fotos. A resposta de técnica mora em cada série, e tudo o que depende dela é calculado do histórico.

**Tech Stack:** o atual, sem biblioteca nova.

**Spec:** [2026-12-21-etapa-3-parte-1-maquinas-como-fazer-design.md](../specs/2026-12-21-etapa-3-parte-1-maquinas-como-fazer-design.md)

## Global Constraints
- Português do Brasil, custo zero, offline, 390×844, claro e escuro, `prefers-reduced-motion`, toques de no mínimo 48 px, contraste AA.
- Responder "Deu pra fazer assim?" nunca é obrigatório.
- Treinos feitos e treino em andamento não mudam com a preferência.
- Nenhum som novo. Nenhum dado pessoal no git.
- Branch `etapa-3-parte-1`. Push na `main` só depois da revisão independente.

## Review Focus
1. Limitação e preferência juntas: a troca de uma ocupa a máquina da outra, e a ficha não pode repetir nem perder músculo (tarefa 1).
2. Smith só com a barra: carga 0 precisa ser aceita e aparecer como "Só a barra" (tarefa 1).
3. "Não deu" corrigido depois para "Deu" libera a carga e some da tela (tarefa 3).
4. App atualizado no meio de um treino, com séries sem resposta e exercício antigo (tarefas 3 e 5).
5. YouTube sem internet: o botão explica e não abre página de erro (tarefa 4).

---

### Task 1: Exercícios novos e preferência no plano

**Files:** `src/features/treino/{exercicios,plano,cargas,textos}.ts`, `ativo/FormSerie.tsx`, `scripts/exercicios.mjs`, `public/exercicios/`; testes ao lado.

**Produces:**
```ts
type TipoCarga += 'smith'              // soma das anilhas; passo 2,5, aumento 5; aceita 0
type Preferencia = 'maquinas' | 'misto'
Exercicio += { maquinas?: string[] }   // equivalentes, em ordem
livre(id: string): boolean             // não é máquina, polia nem Smith; prancha não conta
gerarPlano(e: { …; preferencia?: Preferencia }): Treino[]
```
| Novo id | Pasta no banco de fotos |
|---|---|
| `remada-maquina` | Leverage_Iso_Row |
| `rosca-polia` | Standing_Biceps_Cable_Curl |
| `stiff-smith` | Smith_Machine_Stiff-Legged_Deadlift |
| `abdominal-maquina` | Ab_Crunch_Machine |
| `rosca-martelo-polia` | Cable_Hammer_Curls_-_Rope_Attachment |
| `rosca-scott-maquina` | Machine_Preacher_Curls |
| `supino-smith` | Smith_Machine_Bench_Press |

Ordem de busca do substituto: máquinas do exercício, trocas por limitação, máquinas dessas trocas. Só máquina e só permitido. Sem nenhum: fica o original se permitido; senão, a troca livre de hoje; senão, sai. Troca por preferência mantém as repetições; composto que vira isolador descansa 60 s. Troca por limitação segue a regra atual.

- [x] Testes: as 5 fichas exatas da tabela da spec com `maquinas`; `misto` e ausente iguais ao plano atual; as 96 combinações com `maquinas` sem repetição, sem proibido e com 3 ou mais exercícios; exercício livre só aparece se todas as suas máquinas são proibidas ou já estão na ficha; Smith aceita 0 e mostra "Só a barra".
- [x] Implementar, baixar fotos, `npm test`, commit `feat: fichas só com máquinas`.

### Task 2: Guia visual como dado

**Files:** `src/features/treino/guia.ts`, `guia.test.ts`; novo `src/features/treino/ativo/Demonstracao.tsx`.

**Produces:**
```ts
type Ponto = [x: number, y: number]                       // pixels da foto
type Conferir = { texto: string; dica: string; em: Ponto }
type Guia = {
  primario: Musculo; secundarios: Musculo[]
  comeca?: 1                                              // foto da posição inicial; o padrão é 0
  recorte: [x: number, y: number, largura: number, altura: number]
  setas: [de: Ponto, ate: Ponto, curva?: Ponto][]         // da posição inicial à final; a volta inverte
  ida: Fase; volta?: Fase                                 // prancha não tem volta
  confere: [Conferir, Conferir]; dicas: string[]; erros: [errado: string, certo: string][]
}
type Fase = { nome: string; frase: string; forca?: true }  // força = 1 s; a outra = 2 s
alternativas(id, naFicha, limitacoes, preferencia?): string[]   // com 'maquinas', livres por último
<Demonstracao exercicio passo={0|1|2} />
```
- [x] Testes, para todo exercício: fotos existem; recorte dentro da foto; setas e pontos dentro do recorte; exatamente uma fase com força (menos a prancha); 3 dicas; 2 ou 3 erros; frases de até 60 caracteres e pontos de até 36.
- [x] Conferir cada exercício em folha de contato gerada do próprio componente, nos 3 passos.
- [x] Commit `feat: guia visual dos exercícios`.

### Task 3: Técnica

**Files:** novo `src/features/treino/tecnica.ts` e teste; `cargas.ts`, `sessao.ts`, `textos.ts`, `db/{tipos,acoes,backup}.ts`.

**Produces:**
```ts
Serie += { tecnica?: 'deu' | 'nao'; faltou?: 0 | 1 }
Sugestao['motivo'] += 'tecnica'
type Bloco = { tipo: 'conferir'; pontos: string[] } | { tipo: 'dica' | 'acertar'; texto: string }
blocoDaSerie(item: ItemSessao, anteriores: ItemSessao[]): Bloco | null
DadosPerfil += { preferencia?: Preferencia }
escolherPreferencia(p: Preferencia): Promise<void>
```
Vale a última resposta dada, nesse treino ou nos anteriores. "Não deu" sem ponto escolhido mostra os 2 pontos de novo.

- [x] Testes: topo com um "Não deu" → mantém e `'tecnica'`; no treino seguinte sem "Não deu" → sobe; sem resposta → sobe; "Não deu" fora do topo não muda a regra; dica fixa no treino e outra no seguinte; "acertar" some após "Deu"; corrigir a resposta; preferência refaz o plano e preserva histórico e treino em andamento; backup formato 3 ida e volta, 1 e 2 importam, 4 pede atualização, `tecnica` inválida é recusada.
- [x] Commit `feat: técnica antes da carga`.

### Task 4: Telas

**Files:** novos `ativo/{ComoFazer,Conferencia}.tsx`, `src/features/hoje/CartaoPreferencia.tsx`; `ativo/{Opcoes,PassoSerie,FormSerie,TreinoAtivo}.tsx`, `onboarding/{perguntas,rascunho}`, `TelaHoje.tsx`, `index.css`.

- [x] Testes: passos avançam só com toque; prancha tem 2; YouTube com o nome certo e desativado offline; foto abre "Como fazer"; 1ª série mostra 2 pontos, a 2ª mostra uma dica; "Não deu" e ponto gravam e trocam o bloco; confirmar sem responder grava; aquecimento não pergunta; onboarding exige a preferência; cartão aparece só sem preferência e some ao escolher.
- [x] Commit `feat: novo Como fazer e conferência da técnica`.

### Task 5: Conferência, revisão e deploy

- [x] README: preferência, técnica, fontes. `npm test && npm run build`.
- [x] No Chrome, build em 390×844, claro, escuro e movimento reduzido: onboarding, cartão, treino, "Como fazer", offline; atualização a partir do build da `main` com treino em andamento.
- [x] Revisão independente do diff `main..etapa-3-parte-1`. Corrigir os problemas reais com teste.
- [x] Merge na `main`, push, deploy verde, página e `sw.js` com 200. Avisar o usuário com o roteiro do iPhone.
