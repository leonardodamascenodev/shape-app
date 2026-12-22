# Como fazer em 4 passos: plano

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: superpowers:executing-plans (execução nativa). Os passos usam `- [ ]`.

**Goal:** ensinar a regular, segurar, mover e sentir cada exercício, e dar ao iniciante o contexto da academia.
**Architecture:** os textos ficam em dados (`preparo.ts`), as regras em funções puras, e as telas só mostram. A revisão das fichas é uma transação idempotente fora do upgrade do Dexie.
**Tech Stack:** React 19, Dexie, Tailwind 4, Vitest.
**Spec:** `docs/superpowers/specs/2026-12-22-como-fazer-iniciante-design.md`

## Global Constraints
- pt-BR; até 3 itens por passo; item de até 44 letras; sem rolar em 390 × 844.
- Nenhum dado pessoal no repositório; testes com pessoa fictícia.
- Versões 1 e 2 do banco ficam como estão.

## Review Focus
1. Falha ao gravar "visto": o guia não pode reabrir em laço.
2. Toque que dispensa o "Bora!" não pode acertar um botão do guia por baixo.
3. Importar backup antigo: regulagens do aparelho ficam, ficha é revisada, importação é tudo ou nada.
4. Revisão interrompida: fichas e marca mudam juntas.
5. Ficha com exercício trocado ou com só uma das elevações: não perde nada.

### Tarefa 1: correções de regra
**Files:** `cargas.ts`, `tecnica.ts`, `textos.ts`, `plano.ts`, `guia.ts`, `ativo/PassoSerie.tsx` e testes.
**Produces:** `rirDe(e: Experiencia): string`, `revisarFicha(t: Treino, limitacoes: Limitacao[]): Treino`.
- [x] Testes que falham: Smith 2,5 kg com aquecimento 0 e queda para 0; barra fixa idem; halter não desce a zero; "subir" sem "acertar"; uma elevação com ombro nas 96 combinações, com 4 séries (3 iniciante); textos dos 3 exercícios.
- [x] Implementar, `npm test`, commit.

### Tarefa 2: dados
**Files:** `db/{tipos,banco,backup,acoes,revisao}.ts`, `App.tsx` e testes.
**Produces:** `Guiado = { exercicio: string; visto?: true; regulagem?: string }`, `marcarVisto(id)`, `salvarRegulagem(id, texto)`, `verGuiaIniciante()`, `revisarFichas()`.
- [x] Testes que falham: banco real na versão 2 aberto pela 3; treino em andamento intacto; ficha com troca preservada; roda uma vez; falha não muda nada; backups 1, 2 e 3; formato 4 ida e volta; histórico da elevação removida visível.
- [x] Implementar, `npm test`, commit.

### Tarefa 3: Como fazer
**Files:** `preparo.ts`, `ativo/{ComoFazer,Corpo,Mao,Regulagem,Demonstracao,PassoSerie,PassoDescanso,Opcoes,TreinoAtivo}.tsx` e testes.
- [x] Testes que falham: limites de texto e marcações dentro da foto nos 47; percurso dos 4 passos; abre uma vez, fechar conta; não abre no descanso nem com série registrada; falha ao gravar não reabre; regulagem salva, aparece e é oferecida só depois da 1ª série.
- [x] Implementar; conferir os 47 em folha de contato; commit.

### Tarefa 4: guia do iniciante
**Files:** `features/iniciante/{GuiaIniciante,CartaoGuia}.tsx`, `Onboarding.tsx`, `TelaHoje.tsx`, `TelaAjustes.tsx` e testes.
- [x] Testes que falham: abre depois do onboarding; cartão em Hoje some ao abrir ou dispensar; atalho em Hoje e Ajustes; número da ficha.
- [x] Implementar, commit.

### Tarefa 5: entrega
- [x] e2e no Chrome 390 × 844: versão publicada com treino em andamento → nova; sem rolar; claro, escuro, movimento reduzido.
- [x] README. Revisão independente. Corrigir com teste. Merge, push, conferir a página.
