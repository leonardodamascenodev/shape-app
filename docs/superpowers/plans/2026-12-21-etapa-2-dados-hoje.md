# Etapa 2: banco, onboarding, Hoje e backup — plano de implementação

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: superpowers:executing-plans (execução nativa). Os passos usam `- [ ]`.

**Status:** concluída em 21/12/2026, conferida no iPhone (atualização, onboarding, Hoje, toque duplo, treino de outro dia, modo avião, backup e restauração).

**Goal:** depois do onboarding, a pessoa usa Hoje todo dia (ficha, treino feito, peso, água), com histórico e backup no aparelho.

**Architecture:** regras puras em `src/lib` e `src/features/*/`, sem React nem banco. `src/db` é o único lugar que grava. As telas leem com `useLiveQuery` e chamam as funções de `src/db`. Próximo treino, streak e afins são sempre calculados do histórico, nunca guardados.

**Tech Stack:** o da etapa 1, mais `dexie` 4, `dexie-react-hooks` 4 e `fake-indexeddb` 6 (só testes).

**Spec:** [2026-12-21-etapa-2-dados-hoje-design.md](../specs/2026-12-21-etapa-2-dados-hoje-design.md)

## Global Constraints
- Interface em português do Brasil. Custo zero, sem servidor, funciona offline.
- Nenhum dado pessoal no git: testes usam pessoas fictícias; os campos do onboarding começam vazios.
- Branco sobre `#FC4C02` só em texto grande e negrito. Toques de no mínimo 48 px. Campos com fonte de 16 px ou mais, para o iOS não dar zoom.
- Nada de número inventado nem botão sem função. Mensagem de sucesso só depois de a gravação terminar.
- Alvo 390×844, claro e escuro, `prefers-reduced-motion`.
- Trabalho na branch `etapa-2`. Push na `main` publica: só depois da revisão independente.

## Review Focus
1. Peso digitado com vírgula ("72,5"), como no teclado do iPhone: aceito igual a "72.5" (tarefa 1).
2. App aberto na virada do dia ou retomado no dia seguinte: Hoje muda de data e o registro cai no dia certo (tarefas 1 e 6).
3. Treino esquecido lançado quando já existe um mais novo: a fila não volta (tarefa 2).
4. Gravação recusada (armazenamento cheio ou bloqueado): a tela mostra erro, não sucesso (tarefa 6).
5. Compartilhar cancelado: o lembrete de backup continua valendo (tarefa 8).

## Arquivos
- `src/lib/datas.ts`, `src/lib/numeros.ts`, `src/lib/metas.ts`: datas locais, leitura de números, contas.
- `src/features/treino/{exercicios,plano,fila}.ts`: catálogo, geração do plano, próximo treino.
- `src/db/{tipos,banco,acoes,backup}.ts`: tipos, tabelas, gravações, exportar e importar.
- `src/features/onboarding/`: passos e resultado, reaproveitados na edição do perfil.
- `src/features/hoje/`: cards de treino, descanso, peso, água, metas e lembrete.
- `src/features/treino/{TelaTreino,OutroDia,Ficha}.tsx`; `src/features/ajustes/{TelaAjustes,TelaBackup,EditarPerfil}.tsx`.
- Modificar: `src/App.tsx`, `src/lib/rotas.ts`, `src/components/AvisoAtualizacao.tsx`, `README.md`.

---

### Task 1: Datas, números e metas

**Interfaces — Produces:**
```ts
type DataLocal = string // 'AAAA-MM-DD' no fuso do aparelho
dataLocal(d?: Date): DataLocal
somarDias(data: DataLocal, n: number): DataLocal
diaDaSemana(data: DataLocal): number            // 0 = domingo
idadeEm(nascimento: DataLocal, hoje: DataLocal): number
useHoje(): DataLocal
lerNumero(texto: string): number | null
type Sexo = 'masculino' | 'feminino'; type Objetivo = 'ganhar' | 'manter' | 'definir'
type Metas = { pesoBase; tmb; gasto; kcal; proteina; gordura; carbo; aguaMl }  // number
calcularMetas(e: { sexo; objetivo; idade; alturaCm; pesoKg; diasPorSemana }): Metas
podeDefinir(e: { idade; alturaCm; pesoKg }): boolean
```

- [x] **Step 1: Testes que falham**
  - `dataLocal(new Date(2026, 0, 5, 22, 30))` → `'2026-01-05'`; `somarDias('2026-03-01', -1)` → `'2026-02-28'`; `idadeEm('2000-06-10', '2026-06-09')` → 25 e no dia 10 → 26.
  - `useHoje` muda à meia-noite (relógio falso) e em `visibilitychange`.
  - `lerNumero('72,5')` e `('72.5')` → 72.5; `''`, `'abc'`, `'7,2,5'` → `null`.
  - Homem, 30 anos, 180 cm, 80 kg, 5 dias, ganhar: TMB 1780, gasto 2759, 2950 kcal, proteína 160, gordura 76, carbo 407, água 3000.
  - O mesmo com 3 dias e definir: gasto 2448, 2100 kcal. Mulher: TMB 1614.
  - `kcal` nunca fica abaixo da TMB; IMC muito alto nunca dá carbo negativo.
  - `podeDefinir` é falso aos 17 anos e com IMC 18,4.
- [x] **Step 2:** `npm test` → falha por módulos ausentes.
- [x] **Step 3:** Implementar. Fatores e percentuais da spec. Acima de IMC 30, proteína, gordura e água usam o peso equivalente ao IMC 30 (g/kg do peso total daria metas absurdas); a TMB usa o peso real.
- [x] **Step 4:** `npm test` → passa. Commit `feat: datas locais e cálculo das metas`.

### Task 2: Plano e fila

**Interfaces — Produces:**
```ts
type Limitacao = 'ombro' | 'joelho' | 'lombar' | 'punho'
type TreinoId = 'upper' | 'lower' | 'push' | 'pull' | 'legs'
type ItemFicha = { exercicio: string; nome: string; series: number; reps: string; descanso: number; porLado?: boolean }
type Treino = { id: TreinoId; ordem: number; nome: string; rir: string; minutos: number; itens: ItemFicha[] }
gerarPlano(e: { experiencia: 'iniciante' | 'intermediario'; minutos: 45 | 60 | 75; limitacoes: Limitacao[] }): Treino[]
proximoTreino<T extends { id: string }>(plano: T[], feitos: { data: DataLocal; treinoId: string }[], antesDe?: DataLocal): T
diasParaLancar(hoje: DataLocal, feitos: { data: DataLocal }[]): { data: DataLocal; ocupado: boolean }[]
```

Exercícios, séries, reps e descansos: seção 4.5 do prompt. Isoladores: roscas, tríceps, elevações, crucifixo, face pull, flexora, extensora, panturrilhas, abdômen e abdutora; o resto é composto.

| Sai | Com limitação | Entra o primeiro permitido que ainda não está na ficha |
|---|---|---|
| Supino reto com barra | ombro, punho | supino máquina, crucifixo máquina |
| Supino inclinado com halteres | ombro | supino inclinado máquina |
| Desenvolvimento (halteres ou máquina) | ombro | elevação lateral na polia |
| Remada curvada | lombar, punho | remada com peito apoiado, remada baixa |
| Remada unilateral | lombar | remada com peito apoiado |
| Puxada frontal, barra fixa | punho | puxada com pegada neutra |
| Rosca direta com barra | punho | rosca martelo |
| Tríceps testa | punho | tríceps na polia com corda |
| Agachamento livre | joelho, lombar | hack (não com joelho), elevação pélvica |
| Stiff | lombar | elevação pélvica, cadeira abdutora |
| Agachamento búlgaro | joelho | cadeira abdutora |
| Cadeira extensora | joelho | glúteo na polia |

Se nada servir, o exercício sai. Composto trocado por isolador passa a 12–15 reps e 60 s.

Ordem: trocas → iniciante (4 séries viram 3, RIR 3; intermediário "1–2") → tempo. Duração em segundos: 300 + por exercício 60 + séries × (40 + descanso), com 80 de execução se for por perna. Acima do limite, sai o último isolador da ficha até caber ou só restarem compostos; 75 não tem limite. `minutos` arredonda para 5.

- [x] **Step 1: Testes que falham**
  - Intermediário, 60 min, sem limitação: 5 fichas iguais às do prompt, na ordem, nenhuma acima de 60 min.
  - 45 min: Upper perde tríceps testa e rosca e mantém os 4 compostos.
  - As 16 combinações de limitações, com cada experiência e tempo: nenhuma ficha vazia, nenhum exercício repetido na ficha, nenhum exercício proibido.
  - Fila: sem histórico → `upper`; após `legs` → `upper`; histórico fora de ordem usa a data mais nova; lançar data antiga com um treino mais novo não muda o próximo; lançar a mais nova muda; `antesDe` ignora o que veio depois.
  - `diasParaLancar` devolve de ontem até 7 dias atrás e marca os ocupados.
- [x] **Step 2:** `npm test` → falha. **Step 3:** Implementar. **Step 4:** Testes passam. Commit `feat: plano adaptado e fila de treinos`.

### Task 3: Banco e gravações

**Interfaces — Produces:**
```ts
type Perfil = { id: 'eu'; nome; nascimento: DataLocal; sexo; alturaCm; objetivo; dias: number[]; minutos; experiencia;
  prontidao: Sinal[]; limitacoes: Limitacao[]; metas: Metas; criadoEm: DataLocal }
type Sinal = 'coracao' | 'dor-no-peito' | 'tontura' | 'lesao' | 'cirurgia' | 'remedio'
type TreinoFeito = { data: DataLocal; feitoEm: string | null; treinoId: TreinoId; ficha: Treino }
type Respostas = Omit<Perfil, 'id' | 'metas' | 'criadoEm'> & { pesoKg: number; cinturaCm: number | null }
type Config = { id: 'eu'; ultimoBackup: DataLocal | null; adiadoAte: DataLocal | null }
banco: Dexie  // v1: perfil(id) plano(id) treinosFeitos(data) pesos(data) cinturas(data) agua(data) config(id)
concluirOnboarding(r: Respostas): Promise<void>
salvarPerfil(r: Omit<Respostas, 'pesoKg' | 'cinturaCm'>): Promise<void>
recalcularMetas(): Promise<void>
marcarFeito(treinoId: TreinoId): Promise<void>
lancarTreino(treinoId: TreinoId, data: DataLocal): Promise<void>
apagarTreino(data: DataLocal): Promise<void>
registrarPeso(kg: number): Promise<void>
beberAgua(ml: number): Promise<void>; desfazerAgua(): Promise<void>
class ErroRegistro extends Error
```

`treinosFeitos` tem a data como chave e grava com `add`: o próprio banco impede dois treinos no dia. `agua` guarda `{ data, goles: number[] }`, para desfazer mesmo depois de reabrir.

- [x] **Step 1: Testes que falham** (`fake-indexeddb`)
  - `concluirOnboarding` grava perfil, plano, peso, cintura e config juntos; se uma tabela falhar, nenhuma muda; chamar duas vezes seguidas deixa um perfil só.
  - `marcarFeito` guarda data local, hora e cópia da ficha; duas chamadas simultâneas deixam um registro e a segunda rejeita com `ErroRegistro`.
  - `lancarTreino` aceita ontem e 7 dias atrás, com `feitoEm: null`; rejeita hoje, amanhã, 8 dias atrás e dia ocupado.
  - Mudar limitações refaz o plano e não altera fichas já feitas. Mudar só o nome não muda o plano nem as metas.
  - Dois `beberAgua(250)` simultâneos somam 500; `desfazerAgua` volta a 250.
- [x] **Step 2:** `npm test` → falha. **Step 3:** Implementar, com transação em toda ação que lê e grava. **Step 4:** Passa. Commit `feat: banco local e registros`.

### Task 4: Backup

**Interfaces — Produces:**
```ts
type Backup = { app: 'shape'; formato: 1; exportadoEm: string; dados: { [tabela]: linhas[] } }
montarBackup(): Promise<Backup>
arquivoDoBackup(b: Backup): File                 // shape-backup-AAAA-MM-DD.json, application/json
lerBackup(texto: string): Backup                 // lança ErroBackup com mensagem pronta para a tela
restaurarBackup(b: Backup): Promise<void>
enviarBackup(f: File): Promise<'enviado' | 'baixado' | 'cancelado'>
precisaLembrar(hoje: DataLocal, perfil: Perfil, config: Config): boolean
class ErroBackup extends Error
```

- [x] **Step 1: Testes que falham**
  - Ida e volta: exportar, apagar tudo, restaurar → tabelas idênticas; `ultimoBackup` passa a ser a data da exportação.
  - `lerBackup` recusa: JSON quebrado, outro app, tabela ausente, data impossível (`2026-02-30`), peso em texto, chave repetida, sem perfil ou plano. `formato: 2` → mensagem pedindo para atualizar o Shape.
  - Falha no meio de `restaurarBackup` → dados anteriores intactos.
  - `enviarBackup`: `AbortError` → `'cancelado'`; sem `canShare` ou com outro erro → baixa.
  - `precisaLembrar`: 29 dias não, 30 sim; sem backup conta de `criadoEm`; respeita `adiadoAte`.
- [x] **Step 2:** `npm test` → falha. **Step 3:** Implementar; validação à mão, campo a campo, sem biblioteca. **Step 4:** Passa. Commit `feat: exportar e importar backup`.

### Task 5: Rotas, porta de entrada e onboarding

Usar a skill `frontend-design` antes de começar; vale para as tarefas 5 a 8.

**Interfaces — Consumes:** `concluirOnboarding`, `calcularMetas`, `gerarPlano`, `podeDefinir`, `lerBackup`, `restaurarBackup`.
**Produces:** `useRota(): { tela: Aba | 'ajustes'; sub: string | null }`; `<ImportarBackup />`; `<Resultado respostas />`; campos dos passos com `{ valor, aoMudar }`.

- [x] **Step 1: Testes que falham**
  - `#/ajustes/backup` → `{ tela: 'ajustes', sub: 'backup' }`; os casos da etapa 1 continuam valendo.
  - Sem perfil, o app abre o onboarding, com campos vazios; com perfil, abre Hoje; banco que não abre → tela de erro.
  - Fluxo completo com pessoa fictícia grava o perfil e cai em Hoje. Antes da confirmação, o banco está vazio. Voltar preserva as respostas.
  - 15 anos, 1 dia ou 7 dias não avançam e explicam por quê. Aos 17, "Definir" não aparece; se a pessoa voltar e mudar a idade ou o peso, um "Definir" já escolhido é descartado.
  - Um "sim" na prontidão mostra a recomendação e deixa continuar.
- [x] **Step 2:** `npm test` → falha.
- [x] **Step 3:** Implementar. Pedir `navigator.storage.persist()` na abertura, com falha silenciosa. O aviso de versão nova só aparece na primeira tela do onboarding, para não cobrir o botão nem apagar respostas.
- [x] **Step 4:** Testes e build passam; capturas em 390×844 nos dois temas. Commit `feat: onboarding`.

### Task 6: Aba Hoje

**Interfaces — Consumes:** `proximoTreino`, `useHoje`, ações da tarefa 3. **Produces:** `<Ficha treino />`, `useAcao(): { executar(f: () => Promise<void>): Promise<boolean>; erro: string | null; ocupado: boolean }`.

- [x] **Step 1: Testes que falham**
  - Dia de treino: mostra a próxima ficha; "Marcar como feito" → "Feito hoje às"; "Desfazer" traz a mesma ficha de volta.
  - Dia de descanso: recuperação; "Treinar hoje mesmo assim" abre a ficha.
  - Virada do dia com o app aberto: o card volta a mostrar treino ou descanso, e a água, zero.
  - Gravação recusada: aparece o erro, e o card não diz "Feito".
  - Peso com vírgula é salvo; corrigir no mesmo dia substitui. Água soma e desfaz.
- [x] **Step 2:** `npm test` → falha. **Step 3:** Implementar; orientação de carga leve enquanto houver menos treinos feitos que fichas no plano.
- [x] **Step 4:** Passa; capturas nos dois temas. Commit `feat: aba Hoje`.

### Task 7: Aba Treino e treino de outro dia

**Interfaces — Consumes:** `diasParaLancar`, `proximoTreino` com `antesDe`, `lancarTreino`, `apagarTreino`, `<Ficha />`.

- [x] **Step 1: Testes que falham**
  - Mostra as 5 fichas com a próxima destacada e o histórico do mais novo ao mais antigo; lançado depois aparece sem hora.
  - "Marcar treino de outro dia": 7 dias, ocupados desativados; escolher a data sugere o treino da fila naquela data, e a pessoa pode trocar. Salvar volta para Treino com o histórico e a próxima ficha atualizados.
  - Com os 7 dias ocupados, explica que não há dia livre.
  - Apagar pede confirmação e recalcula a próxima ficha.
- [x] **Step 2:** `npm test` → falha. **Step 3:** Implementar em `#/treino/outro-dia`. **Step 4:** Passa; capturas. Commit `feat: aba Treino com treino de outro dia`.

### Task 8: Ajustes e backup na tela

- [x] **Step 1: Testes que falham**
  - Editar perfil usa os mesmos passos já preenchidos. "Recalcular com o peso atual" mostra a meta nova.
  - Exportar com sucesso atualiza "Último backup"; cancelar não atualiza e o lembrete continua.
  - Importar mostra data e quantidades, avisa que substitui tudo e só troca após confirmar; arquivo ruim mostra a mensagem e não muda nada.
  - O lembrete aparece em Hoje aos 30 dias; "Agora não" some por 7.
- [x] **Step 2:** `npm test` → falha.
- [x] **Step 3:** Implementar. O arquivo é montado ao abrir a tela, e o toque chama `share` direto: o Safari recusa se houver espera entre os dois.
- [x] **Step 4:** Passa; capturas. Commit `feat: ajustes e backup`.

### Task 9: Conferência, revisão e deploy

- [x] **Step 1:** README: etapa 2 de 7, backup e privacidade. `npm test && npm run build` → passa.
- [x] **Step 2:** No Chrome em 390×844 com o build: onboarding → marcar → outro dia → exportar → importar; desligar o servidor e recarregar → abre com os dados. Atualizar da versão da `main` para esta → aviso → onboarding.
- [x] **Step 3:** Conferir que nenhum arquivo rastreado traz dados pessoais.
- [x] **Step 4:** Revisão independente (superpowers:requesting-code-review) do diff `main..etapa-2`, com spec e plano. Corrigir os problemas reais, com teste para cada um.
- [x] **Step 5:** Merge na `main`, push, `gh run watch --exit-status` → verde; página e `sw.js` respondem 200.
- [x] **Step 6:** O usuário testa no iPhone: atualizar, onboarding, registrar, modo avião, exportar para Arquivos e importar.
