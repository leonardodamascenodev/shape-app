# Etapa 3, entrega 1: treino ativo — plano de implementação

**Situação:** concluída, publicada e testada no iPhone.

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: superpowers:executing-plans (execução nativa). Os passos usam `- [ ]`.

**Goal:** conduzir a pessoa de "Iniciar treino" ao resumo, guardando cada série e sugerindo a próxima carga.

**Architecture:** o treino em andamento é um objeto só, mudado por funções puras (`sessao.ts`) e gravado a cada passo por `src/db/sessao.ts`. As telas leem com `useLiveQuery`; reabrir o app é só ler de novo. Sugestão, recordes e volume são funções puras sobre o histórico. O tempo do descanso é sempre `fim − agora`.

**Tech Stack:** o da etapa 2, sem biblioteca nova. Web Audio, Audio Session e Screen Wake Lock do Safari.

**Spec:** [2026-12-21-etapa-3-treino-ativo-design.md](../specs/2026-12-21-etapa-3-treino-ativo-design.md)

## Global Constraints
- Português do Brasil, custo zero, offline, 390×844, claro e escuro, `prefers-reduced-motion`, toques de no mínimo 48 px, contraste AA. Branco sobre `#FC4C02` só em texto grande e negrito.
- Som só com `navigator.audioSession.type = 'ambient'`. Sem esse modo, sem bipe.
- Marcar série, mexer no descanso, pular exercício, encerrar e descartar exigem arraste.
- Piscada de no máximo 1 vez por segundo, por 6 segundos.
- Nenhum dado pessoal no git; testes com pessoa fictícia. Sucesso só depois da gravação.
- Registros e backups da etapa 2 continuam válidos.
- Trabalho na branch `etapa-3`. Push na `main` só depois da revisão independente.

## Review Focus
1. App fechado entre o arraste e o "Confirmar": ao reabrir, o painel volta, com o descanso contado desde o arraste (tarefa 3).
2. "Confirmar" tocado duas vezes: uma série só (tarefa 3).
3. Carga com vírgula, vazia, zero ou absurda (tarefa 5).
4. Todos os exercícios pulados: não há o que salvar, só descartar ou voltar (tarefa 7).
5. Importar backup com treino em andamento: a tela segue o que foi importado, sem quebrar (tarefa 7).

## Arquivos
- `src/features/treino/exercicios.ts`, `guia.ts`; `scripts/exercicios.mjs`; `public/exercicios/*.webp`.
- `src/features/treino/cargas.ts`: faixa, sugestão, recordes, volume.
- `src/features/treino/sessao.ts`: transições puras. `src/db/sessao.ts`: gravações.
- `src/components/{Arrastar,Painel}.tsx`; `src/lib/{som,telaAcesa,relogio}.ts`.
- `src/features/treino/ativo/`: `TreinoAtivo`, `PassoSerie`, `PainelSerie`, `PassoDescanso`, `Opcoes`, `Resumo`, `Boneco`, `AlertaDescanso`, `FaixaAtivo`.
- `src/features/treino/DetalheFeito.tsx`. Modificar: `App`, `CartaoTreino`, `TelaTreino`, `OutroDia`, `db/{tipos,banco,acoes,backup}`, `vite.config.ts`, `README.md`.

---

### Task 1: Catálogo, guia e fotos

**Produces:**
```ts
type TipoCarga = 'barra' | 'halter' | 'maquina' | 'corpo' | 'nenhuma'   // corpo = barra fixa, com peso extra
Exercicio += { carga: TipoCarga; vezes?: number }                       // vezes: multiplicador do volume
info(id: string): Exercicio                                             // id desconhecido → { nome: id, carga: 'maquina' }
type Guia = { primario: Musculo; secundarios: Musculo[]; dicas: string[]; erros: string[] }
GUIA: Record<string, Guia>
alternativas(id: string, naFicha: string[], limitacoes: Limitacao[]): string[]  // mesmo primário; mesma natureza (composto) primeiro
```
Entram 3 exercícios só como alternativa, porque sem eles face pull, flexora e supino ficariam sem troca: `supino-halteres` (Dumbbell_Bench_Press), `crucifixo-inverso` (Reverse_Machine_Flyes) e `cadeira-flexora` (Seated_Leg_Curl). `vezes`: halter 2; búlgaro 4; remada unilateral e glúteo na polia 2; o resto 1.

- [x] Testes: todo exercício tem guia (3–5 dicas, 1+ erro) e fotos em `public/exercicios`; na base do plano, todo exercício tem ao menos uma alternativa fora da ficha; alternativas nunca incluem proibido pela limitação nem algo da ficha.
- [x] `scripts/exercicios.mjs`: baixa, reduz para 640 px, WebP 70. Pré-cache inclui `webp`.
- [x] Commit `feat: guia e fotos dos exercícios`.

### Task 2: Cargas

**Produces:**
```ts
type Serie = { kg: number | null; n: number; em: string; aquecimento?: true }   // n = reps ou segundos
type ItemSessao = ItemFicha & { feitas: Serie[]; extras?: number; pulado?: true }
faixa(reps: string): { min: number; max: number; segundos: boolean }
passo(id): number; validas(item): Serie[]                                       // sem aquecimento
vezesAnteriores(feitos: TreinoFeito[], id: string): ItemSessao[]                 // mais nova primeiro
sugerir(item: ItemFicha, anteriores: ItemSessao[]): { kg: number | null; motivo: 'primeira' | 'subir' | 'descer' | 'manter' }
preencher(item: ItemSessao, anteriores: ItemSessao[]): { kg: number | null; n: number }
recorde(id, serie, anteriores: Serie[]): 'carga' | 'reps' | 'tempo' | '1rm' | null
volume(itens: ItemSessao[]): number
```
Carga de trabalho = a mais usada; no empate, a maior.

- [x] Testes: `faixa` de `'6–8'`, `'12'`, `'40–60 s'`. Sugestão: 60 kg × 8,8,8,8 em 4×6–8 → 62,5; × 8,8,8,7 → 60; só 3 de 4 séries → 60; halter 20 → 22; máquina 50 → 55; 3 treinos com 60 abaixo de 6 → 55 (54 arredonda ao passo); 2 treinos → 60; 3 com cargas diferentes → mantém; halter de 1 kg não desce a zero; sem histórico → `null`, `'primeira'`; aquecimento ignorado; prancha → `null`.
- [x] `preencher`: 1ª série traz as reps da 1ª da última vez; ao subir, o mínimo; 2ª em diante, a carga da anterior.
- [x] Recorde: primeira vez → `null`; 62,5 após 60 → carga; 60×9 após 60×8 → reps; 57,5×12 após 60×8 → 1rm; com 15 reps não há 1rm; barra fixa sem 1rm; prancha → tempo. Repetir uma marca já superada com carga maior não é recorde.
- [x] Volume: halter 20×10 → 400; búlgaro 10×10 → 400; aquecimento e prancha → 0.
- [x] Commit `feat: sugestão de carga, recordes e volume`.

### Task 3: Sessão, banco e backup

**Produces:**
```ts
type Sessao = { id: 'eu'; data: DataLocal; inicio: string; retomadaEm?: string; treinoId; ficha: Treino; itens: ItemSessao[];
  atual: number | null;                       // null = resumo
  concluindo: string | null;                  // arrastou e ainda não confirmou
  descanso: { inicio: string; fim: string } | null }
TreinoFeito += { sessao?: { inicio: string; fim: string; itens: ItemSessao[]; esforco: number | null; nota: string } }
// puras: criar, concluir, cancelarConclusao, registrar, desfazer, corrigir, ajustarDescanso, pularDescanso,
//        pularExercicio, trocar, fazerAgora, maisUmaSerie, encerrar; ultimaAtividade(s): number; parada(s, agora): boolean (3 h)
// banco: iniciarTreino(id), mudarSessao(f), salvarSessao({ esforco, nota }), descartarSessao()
```
Descanso do aquecimento: 60 s. `trocar` com séries feitas divide o item. Composto → isolador vira 12–15 e 60 s; para prancha, 40–60 s e 45 s; de prancha, 10–15 e 60 s.

- [x] Testes puros: avanço de série e de exercício; descanso conta desde `concluindo`; última série → `atual: null` sem descanso; confirmar duas vezes registra uma; desfazer volta ao exercício certo, também a partir do resumo; pular e fazer depois; troca no meio; série extra não entra em "previstas"; −15 não passa de agora; `parada` em 3 h.
- [x] Testes de banco: v1 com dados abre em v2 intacto; iniciar duas vezes cria uma; salvar grava e limpa juntos, ou nada; data é a do início após a meia-noite; dia em andamento recusa `marcarFeito` e `lancarTreino`; sem séries não salva.
- [x] Backup: formato 2 ida e volta com sessão e treino com cargas; formato 1 importa; formato 3 pede atualização; recusa série com reps em texto, `atual` fora da lista, exercício desconhecido em andamento. Importar mantém a preferência do bipe do arquivo.
- [x] Commit `feat: treino em andamento no banco e backup formato 2`.

### Task 4: Peças do aparelho

**Produces:** `<Arrastar rotulo aoConcluir desativado? perigo? />`; `<Painel titulo aoFechar>`; `useAgora(ativo): number`; `prepararSom(): void`, `bipe(): void`; `useTelaAcesa(ativa: boolean): void`.

O arraste começa no botão, precisa de 85% do trilho e cancela com `pointercancel` ou desvio vertical maior que 80 px. Um botão visível só para leitor de tela e teclado faz a mesma ação.

- [x] Testes: toque simples, 60% e cancelamento não agem; 90% age uma vez; botão acessível age. Sem `audioSession`, nenhum `AudioContext` é criado; com ele, o tipo vira `ambient` antes. A tela acesa é pedida, refeita ao voltar e solta ao terminar; recusa não quebra. `useAgora` atualiza ao voltar ao app.
- [x] Commit `feat: arrastar, som ambiente e tela acesa`.

### Task 5: Tela do treino ativo

Usar `frontend-design` antes; vale para as tarefas 5 a 7. Rota `#/treino/ativo`, sem barra de abas.

- [x] Testes: fluxo de duas séries com descanso no meio; carga vazia, "0" e "900" explicam e não gravam; "62,5" grava 62.5; barra fixa aceita 0; descanso vencido durante a ausência mostra "Descanso acabou há 1:20" e não toca; vencer com a tela aberta mostra o alerta e chama `bipe` uma vez; −15/+15/Pular só aparecem após o arraste e somem em 8 s; gravação recusada mostra erro e mantém o painel.
- [x] Commit `feat: treino ativo com descanso`.

### Task 6: Opções

- [x] Testes: cada opção da spec leva ao efeito na sessão; pular, encerrar e descartar não acontecem com toque; bipe desligado não toca e continua desligado ao reabrir.
- [x] Commit `feat: opções do treino ativo`.

### Task 7: Resumo, Hoje, histórico e retomada

- [x] Testes: resumo com volume, recordes e comparação só quando há; salvar avança a fila; tudo pulado só oferece descartar ou voltar; abrir o app com treino recente vai direto a ele; com 3 h parado, Hoje oferece continuar, encerrar e descartar; faixa aparece nas outras abas; aviso de versão nova fica oculto; desfazer treino com séries pede confirmação; detalhe mostra séries e nota, e o registro antigo mostra só a ficha; importar backup com treino em andamento não quebra a tela.
- [x] Commit `feat: resumo, histórico com cargas e retomada`.

### Task 8: Conferência, revisão e deploy

- [x] README: etapa 3, entrega 1; fonte das fotos. `npm test && npm run build`.
- [x] No Chrome, build em 390×844, claro e escuro: treino inteiro, offline, fechando e reabrindo no meio; atualização a partir do build da `main` com dados.
- [x] Revisão independente do diff `main..etapa-3`, com spec e plano. Corrigir os problemas reais com teste para cada um.
- [x] Merge na `main`, push, deploy verde, página e `sw.js` com 200.
- [x] O usuário testa no iPhone os cinco pontos da spec, a música primeiro. Conferido: a música não para com o bipe, a tela fica acesa, o tempo está certo após bloquear, e o arraste funciona e não dispara no bolso.
