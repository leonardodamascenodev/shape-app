# Meta exata: plano

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: superpowers:executing-plans (execução nativa). Os passos usam `- [x]`.

**Goal:** o app diz carga e repetições de cada série; a pessoa arrasta e só corrige o que saiu diferente.
**Architecture:** regras em funções puras calculadas do histórico (`degraus.ts`, `teste.ts`, `cargas.ts`), transições em `sessao.ts`, telas só mostram. Nada de tabela nova.
**Tech Stack:** React 19, Dexie, Tailwind 4, Vitest.
**Spec:** `docs/superpowers/specs/2026-12-22-meta-exata-design.md`

## Global Constraints
- pt-BR; sem rolar em 390 × 844; toques de 48 px; nenhum dado pessoal no repositório.
- Versões 1 a 3 do banco ficam como estão. Campos novos são opcionais.

## Review Focus
1. Arrastar duas vezes seguidas: grava uma série só.
2. Toque que dispensa o "Bora!" não pode responder à pergunta do teste.
3. Apagar ou corrigir um teste já respondido: a carga e a contagem se refazem.
4. Trocar de degrau no meio de um teste, ou refazer o teste com séries feitas: não volta à carga antiga.
5. Treino em andamento da versão anterior, com séries e sem histórico: não começa a testar.

### Tarefa 1: regras
**Files:** criar `series.ts`, `degraus.ts`, `teste.ts`; mudar `cargas.ts`, `exercicios.ts` (`anilhas`), `tecnica.ts`, `textos.ts` e testes.
**Produces:**
- `Regras = { degrau?; pesoCorpo?; rir?; inicial? }`
- `acima(id, kg, degrau?)`, `abaixo(id, kg, degrau?): number | null`, `subida(id, kg, regras): { kg; grande }`, `cargaInicial(id, pessoa, degrau?)`
- `Resposta`, `estadoTeste(item, anteriores, regras): EstadoTeste | null`, `revalidar(item, anteriores, regras)`
- `sugerir(item, historico, regras?)`, `meta(item, historico, regras?)` no lugar de `preencher`, `pedeTroca(...)`
- [x] Testes que falham: tabelas do documento, uma linha por regra. Implementar. `npm test`. Commit.

### Tarefa 2: sessão e dados
**Files:** `sessao.ts`, `db/{tipos,acoes,backup}.ts` e testes.
**Produces:** `fazer(s, valores, agora, { vistas, teste? })`, `responderTeste(s, em, resposta)`, `responderTecnica(s, em, tecnica)`, `refazerTeste(s, kg, agora)`, `conferirTeste(s, em, revalidar)`, `salvarRegulagem(id, texto, degrau?)`, `avisar(chave)`.
- [x] Testes que falham: arraste duplo; descanso de 60 s; mudar resposta; formatos 1 a 5. Implementar. `npm test`. Commit.

### Tarefa 3: telas
**Files:** `ativo/{TreinoAtivo,PassoSerie,PassoDescanso,Resumo,Opcoes,Regulagem,AlertaDescanso,FaixaAtivo}.tsx`; criar `ativo/{TesteDeCarga,FizDiferente}.tsx`; `DetalheFeito.tsx`, `GuiaIniciante.tsx`, `Ficha.tsx`, README.
- [x] Testes que falham: os 8 casos pedidos e o Review Focus, pelo app inteiro. Implementar. `npm test`. Commit.

### Tarefa 4: entrega
- [x] Chrome em 390 × 844, claro e escuro; atualização da versão publicada com treino em andamento.
- [x] Simulação de 6 treinos. Revisão independente. Corrigir com teste. Merge, push, conferir a página.
