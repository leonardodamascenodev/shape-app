# Editar a ficha: plano

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: superpowers:executing-plans (execução nativa). Os passos usam `- [ ]`.

**Goal:** a pessoa edita as fichas sem perder nada e vê a evolução de cada exercício.
**Architecture:** funções puras em `ficha.ts` e `evolucao.ts`; gravação em `db/ficha.ts`, uma transação por mudança; telas só mostram.
**Tech Stack:** React 19, Dexie, Tailwind 4, Vitest. Gráfico em SVG, sem biblioteca.
**Spec:** `docs/superpowers/specs/2026-12-22-editar-ficha-design.md`

## Global Constraints
- pt-BR; 390 × 844; toques de 48 px; contraste AA; nenhum dado pessoal no repositório.
- Versões 1 a 3 do banco ficam como estão. Campos novos são opcionais.

## Review Focus
1. Trocar "Sempre" depois de trocar "Só hoje": muda o lugar certo da ficha.
2. Mudar a faixa durante o treino e marcar o teste: o teste de hoje, na faixa antiga, não apaga a marca.
3. Iniciar com teste marcado e descartar: a marca continua.
4. Importar backup antigo com fichas editadas no aparelho: avisa antes; se falhar, nada muda.
5. Marcar como feito, ou lançar outro dia, com ficha editada: o histórico guarda a ficha sem as marcas.

### Tarefa 1: regras da ficha
**Files:** criar `src/features/treino/ficha.ts` e teste; mudar `plano.ts` (`editada`, `testar`, `minutosDaFicha`), `sessao.ts` (`noLugarDe`, `criar`, `trocar`), `degraus.ts` (`regrasDe`), `guia.ts` (`sugestaoDeTroca`, `opcoesPorMusculo`).
**Produces:**
- `textoReps(min, max, segundos)`, `alvoDaTroca(item, para)`, `trocarNaFicha(t, de, para)`, `adicionar(t, id)`, `remover(t, id)`, `devolver(t, item, indice)`, `mover(t, id, passo)`, `ajustar(t, id, { series, reps, descanso, testar })`, `semMarcas(t)`, `passaDoLimite(t, minutos)`, `diferencas(atual, original): string[]`
- `avisoDeFaixa(item, historico): 'pesada' | 'leve' | null`
- `criar(ficha, agora, inicioDoTeste?: (item) => number | null)`
- [ ] Testes que falham, um por regra do documento. Implementar. `npm test`. Commit.

### Tarefa 2: banco e backup
**Files:** criar `src/db/ficha.ts` e teste; mudar `acoes.ts`, `sessao.ts`, `revisao.ts`, `backup.ts` e testes.
**Produces:** `mudarFicha(id, f)`, `voltarAoOriginal(id)`, `trocarNoTreino(para, sempre)`; `salvarPerfil` e `escolherPreferencia` devolvem os nomes das fichas que ficaram.
- [ ] Testes que falham: Review Focus 1 a 3 e 5; perfil; revisão; formatos 1 a 6. Implementar. `npm test`. Commit.

### Tarefa 3: telas da ficha
**Files:** criar `EditarFicha.tsx`, `EscolherExercicio.tsx`, `ItemProibido.tsx`, `TelaFicha.test.tsx`; mudar `Ficha.tsx`, `TelaTreino.tsx`, `CartaoTreino.tsx`, `CartaoPreferencia.tsx`, `EditarPerfil.tsx`, `ativo/{Opcoes,PassoSerie,PassoDescanso,TreinoAtivo}.tsx`, `ajustes/{ImportarBackup,TelaBackup}.tsx`.
- [ ] Testes que falham, pelo app inteiro: cada fluxo do documento e Review Focus 4. Implementar. `npm test`. Commit.

### Tarefa 4: tela do exercício
**Files:** criar `evolucao.ts`, `TelaExercicio.tsx`, `Grafico.tsx` e testes; mudar `DetalheFeito.tsx`, `TelaTreino.tsx`, README.
**Produces:** `evolucao(feitos, id): { reps; pontos: { data; kg; n }[] }[]`, `marcas(feitos, id)`.
- [ ] Testes que falham: faixas separadas, teste e aquecimento fora, 0, 1 e 3 treinos, sem carga. Implementar. `npm test`. Commit.

### Tarefa 5: entrega
- [ ] Chrome em 390 × 844, claro e escuro; atualização a partir da versão publicada com treino em andamento.
- [ ] Revisão independente. Corrigir com teste. Merge, push, conferir a página e a versão.
