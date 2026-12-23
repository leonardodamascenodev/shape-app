# Modo Marmita: plano

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: superpowers:executing-plans (execução nativa). Os passos usam `- [ ]`.

**Goal:** potes iguais a semana toda, com o resto do dia fechando a meta e uma tela só para o dia de cozinhar.
**Architecture:** `marmita.ts` escolhe, distribui e calcula; `preparo.ts` resume o dia de cozinhar; `src/db/dieta.ts` decide o gerador pelo modo e guarda os potes. O contador é derivado: potes guardados menos os registros. A permissão continua passando só por `cabe`/`permitido`.
**Tech Stack:** o que já existe. Nenhuma dependência nova.
**Spec:** `docs/superpowers/specs/2026-12-23-modo-marmita-design.md`

## Global Constraints
- pt-BR; 390 × 844; toques de 48 px; nenhum dado pessoal no repositório.
- Kcal ±5%, proteína ±10%, gordura até min(1,2 g/kg; 35% das kcal). Gramas em múltiplos de 10.
- Os modos equilibrado, variado e simples geram a mesma semana de antes.
- Tabelas do banco continuam na versão 4; campos novos são opcionais.

## Review Focus
1. Alergia nova com potes já guardados: saem do plano e do contador, com aviso para não comer.
2. Meta ou escolha muda com potes cozinhados: eles ficam como estão; o resto muda igual.
3. "Comi" em toque duplo, desfazer e corrigir: o contador tira uma vez e devolve uma vez.
4. Semana começando no meio, com um dia só de cozinhar: todo pote tem um preparo, e nenhum preparo fica no passado.
5. Restrições que não deixam nenhuma proteína: cai nos pratos comuns, sem quebrar.

### Tarefa 1: regras da marmita
**Files:** criar `src/features/dieta/{marmita,preparo}.ts`, `marmita.test.ts`, `marmitaSemanas*.test.ts`; mudar `pratos.ts`, `semana.ts`, `trocas.ts`, `alergias.ts`.
**Produces:** `EscolhaMarmita`, `MARMITA_PADRAO`, `escolhaPossivel(p)`, `opcoesDaEscolha(p)`, `opcoesSimples(tipo, p)`, `gerarMarmitas(inicio, p, alvo, { semente, fixos })`, `reporcionarMarmitas(dias, p, alvo, fixos)`, `preparoDoDia(dias, dia)`, `cruAproximado(id, g)`.
- [ ] Testes que falham: gramas iguais; múltiplos de 10; até 2 proteínas, legumes, cafés, lanches e ceias; 8 semanas; mudança de meta; peso cru; alergias. Implementar. Commit.

### Tarefa 2: banco, contador e backup
**Files:** `src/db/{tipos,dieta,backup}.ts` e testes.
**Produces:** `guardarMarmitas(dia)`, `tirarMarmita(dia, onde)`, `restantes(dieta, feitas)`, `dispensarMarmita()`; `trocarRefeicao` e `trocarUmAlimento` com "sempre" na escolha.
- [ ] Testes que falham: Review Focus 1 a 5; semana em uso não muda sozinha; formatos 1 a 9. Implementar. Commit.

### Tarefa 3: telas
**Files:** `telas/{EscolhaMarmita,DiaDeCozinhar}.tsx` novos; `Perguntas`, `Respostas`, `Dia`, `Semana`, `Refeicao`, `PainelTroca`, `Numeros`, `TelaDieta`; `TelaDieta.marmita.test.tsx`, `e2e/dieta.e2e.ts`.
- [ ] Testes que falham, pelo app inteiro. Implementar. Conferir em 390 × 844, claro e escuro. Commit.

### Tarefa 4: entrega
- [ ] README, suíte inteira, revisão independente, correções com teste, merge, push, versão publicada.
