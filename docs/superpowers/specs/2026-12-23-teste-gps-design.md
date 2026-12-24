# Corrida, etapa 0: teste de GPS

Pedido em 23/12/2026. **Aprovado no mesmo dia, com ajustes já incluídos aqui:** abordagem 1 e os critérios de resultado. Segue até publicar.

## Por quê
A meta é uma seção de corrida com a experiência de um app como o Strava e a identidade do Shape. Antes de construir, é preciso saber se o GPS funciona bem no iPhone 13, com o app instalado. Esta etapa só responde isso.

**Não pode:** inventar trecho ou distância; perder o percurso se o app fechar; mandar a localização para fora do aparelho sem um toque da pessoa; estragar o banco ou os backups que já existem.

**Fora desta etapa:** mapa, pausa, ritmo por km, elevação, histórico, recordes, metas, importar GPX, imagem para compartilhar e calorias.

## O que o iPhone permite
| Limite | Fonte |
|---|---|
| A posição só chega com o app visível. Com a tela bloqueada ou outro app na frente, as atualizações são descartadas. | [W3C Geolocation](https://www.w3.org/TR/geolocation/) |
| Manter a tela acesa funciona em app instalado desde o iOS 18.4. | [Notas da Apple, Safari 18.4](https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes), [WebKit 254545](https://bugs.webkit.org/show_bug.cgi?id=254545) |
| O sistema pode negar ou soltar a tela acesa com bateria fraca ou economia de energia, às vezes sem avisar. O botão lateral sempre apaga. | [W3C Screen Wake Lock](https://www.w3.org/TR/screen-wake-lock/) |
| No app instalado, a permissão pode ser separada da do Safari, e há relato de recusa sem pergunta no iOS 26. Relato de desenvolvedor, sem confirmação da Apple. | [RouteMaker 598](https://github.com/Macrophage87/RouteMaker/pull/598) |
| Uma página não lê a bateria no iPhone, não muda o brilho, não bloqueia o gesto de ir para o início e não distingue tela apagada de troca de app. | Sem API no Safari; a confirmar no aparelho |

## Abordagens
1. **No app atual, com a tela acesa e o modo bolso (escolhida).** Sem custo e sem instalar nada. Bloquear o iPhone interrompe a gravação.
2. **App nativo em volta do Shape (Capacitor), com GPS em segundo plano.** Grava com a tela bloqueada. Exige Mac com Xcode; na conta grátis, [vence a cada 7 dias](https://developer.apple.com/help/account/basics/about-your-developer-account); a paga é anual. Os dados do app instalado teriam de ser levados por backup.
3. **Gravar em outro app ou relógio e importar o GPX.** Funciona com a tela bloqueada, mas não há corrida ao vivo no Shape e não testa o GPS dele.

A 1 responde à pergunta mais rápido. A conta do percurso não depende de onde os pontos vêm: serve depois para a 2 e para a importação da 3.

## Telas

### Ajustes → Teste de GPS (experimental)
- Explica em poucas linhas o que o teste faz, e avisa: **apagar o app apaga os percursos, e eles não entram no backup**.
- **Começar** e a lista de testes feitos.
- Fora do app instalado, pede para abrir pelo ícone e não mostra **Começar**. Com treino em andamento, também não: diz para terminar o treino.

### Antes de gravar
Abre no toque em **Começar**, e só aí pede a localização. Confere e mostra:
- **Localização:** pedindo, liberada ou negada.
- **Tela acesa:** ativada, negada ou sem suporte.
- **Sinal:** procurando, ou a precisão de agora ("±6 m, bom"). Bom até 10 m, regular até 30 m, ruim acima disso.

Lembra de desligar o Modo Pouca Energia e de não apertar o botão lateral. Tem o campo opcional "Bateria agora (%)".

**Começar a gravar** aparece com a localização liberada e uma posição recebida. Sinal ruim ou tela acesa negada avisam, mas não impedem. O teste só passa a existir nesse toque. O tempo conta do primeiro ponto bom; a espera vai para o relatório à parte e não é falha.

### Gravando
Ocupa a tela toda, sem abas. Voltar com o gesto da borda não sai da gravação, e o aviso de versão nova espera.

```
 Gravando              GPS ±6 m
 
          2,41 km
 
  14:32        5:58        6:01
  tempo     ritmo agora  ritmo médio
 
  [ traçado, com falhas tracejadas ]
 
  Sem sinal: 1 vez, 0:42 no total
 
  [       Modo bolso       ]
  >>  Encerrar teste
```

- Sem ponto bom há mais de 10 s: aparece "Sem sinal há 12 s", e o ritmo de agora vira "–".
- Se a tela acesa for negada ou cair no meio, um aviso claro diz que a tela pode apagar e interromper o teste. O pedido é refeito quando o app volta à frente, e o aviso some se der certo.
- **Modo bolso:** tela preta. Um toque mostra por 3 s o arraste "Destravar"; só ele sai. A gravação não muda. O relógio do iPhone continua visível em cima.
- **Encerrar** pede arraste.

### Se algo der errado
- **Permissão negada:** nenhum teste é criado. Mostra o caminho: Ajustes do iPhone → Privacidade e Segurança → Serviços de Localização → Sites do Safari → Durante o Uso, com Localização Precisa; fechar e abrir o Shape. Avisa para **não apagar o ícone sem salvar um backup**, porque isso apaga os dados.
- **Permissão retirada no meio:** o teste continua guardado e a tela oferece Continuar ou Encerrar.
- **Localização aproximada** (precisão pior que 1 km): diz para ligar a Localização Precisa.
- **App fechado no meio:** ao abrir, o Shape vai direto para "Teste interrompido", com o que foi salvo. **Continuar** volta a gravar, e o intervalo entra como falha. **Encerrar** termina no último registro, não na hora atual. Gravar nunca recomeça sem toque.
- **Banco sem espaço ou com erro:** avisa na hora que os pontos não estão sendo salvos, guarda na memória e tenta de novo. O modo bolso mostra o mesmo aviso ao tocar na tela.

### Relatório
- Distância, tempo total, tempo com sinal, ritmo médio e traçado com as falhas.
- Pontos gravados, usados e descartados, com o motivo.
- Espera pelo primeiro sinal, número de falhas com o motivo e tempo somado.
- Maior intervalo sem sinal **com o app na frente**, que é o que vale no resultado. Falha por tela apagada, troca de app ou app fechado aparece separada: a causada de propósito não conta contra.
- Quanto o GPS demorou a voltar depois de uma saída, quando passou de 10 s. Fica numa linha própria: não conta contra o resultado, mas aparece.
- De quanto em quanto tempo chega um ponto. Com um a cada 6 s, a conta perde cerca de 3% nas esquinas.
- Precisão média (de todos os pontos recebidos) e a pior.
- "Tela apagou ou o app saiu da frente": vezes e tempo. "App fechado": vezes, sem contar também como saída. O navegador não separa tela apagada de troca de app, e o relatório diz isso.
- Se a tela acesa funcionou.
- Bateria no começo e no fim, digitadas, e quanto gastou. Dá para preencher ou corrigir depois.
- "O celular esquentou demais?": Não, Um pouco ou Demais.
- **Exportar GPX** e **Apagar teste** (arraste).

## Conta do percurso
Todo ponto recebido é salvo como veio, com horário e precisão. O filtro é calculado na leitura: se a regra mudar, a conta é refeita com os pontos brutos. A distância calculada no fim também fica guardada, com o número da regra usada.

- **Descartados:** precisão pior que 30 m; horário repetido, para trás ou anterior ao começo; salto que exigiria mais de 10 m/s (36 km/h), já descontada a precisão; ponto isolado.
- **Começo de cada trecho:** a linha só começa, ou recomeça, quando 3 pontos bons seguidos concordam entre si. Depois de um salto ela sempre se quebra: um salto falso nunca vira distância só porque o tempo passou.
- **Falha:** mais de 10 s entre dois pontos bons, salto, saída do app ou app fechado. A falha não soma distância. No traçado, os dois lados são ligados por um tracejado cinza com a legenda "sem GPS". O motivo aparece: nenhum ponto chegou, sinal ruim, salto, fora da frente ou app fechado.
- **Movimento:** começa quando a pessoa se afasta 4 vezes a precisão (20 m com ±5 m) de onde estava até 2 minutos antes. Vale o trecho exato entre esses dois pontos, para a parada não entrar. Pausas de até 15 s dentro do movimento contam como movimento.
- **Distância:** em movimento, o percurso é dividido em trechos de velocidade constante, com tolerância de 2,8 vezes a precisão, e cada trecho vale velocidade × tempo. Como a divisão leva em conta o tempo, uma ida e volta sobre a mesma linha não some, e as esquinas não são cortadas.
- **Precisão usada na conta:** a mediana do trecho, nunca menor que 5 m.
- **Ritmo médio:** distância medida ÷ tempo com sinal, com as paradas. **Ritmo agora:** últimos 30 s, e "–" se parado. Os números ao vivo podem se corrigir alguns segundos depois.

Todos os limites são escolhas do app, a conferir na rua.

### Por que esta regra
Simulação com ±5 m de precisão e tremor que muda em 10 s ou em 60 s, 30 repetições por caso:

| Percurso | Erro médio | Pior repetição |
|---|---|---|
| Reta, 3 m/s | 0,0% | 0,7% |
| Pista de 400 m | −0,6% a −2,2% | 3,3% |
| Esquinas a cada 100 m e volta no quarteirão | −0,1% a −0,2% | 1,8% |
| Ida e volta de 30 s, repetida 20 vezes | +0,1% a +0,3% | 4,2% |
| Caminhada de 3 km/h, reta e com esquinas | −0,4% a +0,5% | 3,6% |
| Correr 80 s e parar 40 s no semáforo | +1,5% a +1,7% | 3,3% |
| Parado e largada rápida | +0,7% a +0,9% | 1,8% |
| Parado 10 min | 0 m | 0 m |

- **Rejeitadas:** somar ao se afastar mais que a precisão inventou de 70 a 350 m em 10 minutos parado. Média de pontos vizinhos cortou até 5% nas esquinas. Exigir deslocamento em 30 s apagava a ida e volta.
- **Limites:** uma única ida e volta de 90 m sai de 8 a 14 m maior, em média: é curta demais para ±5 m. Com ±10 m de precisão, idas e voltas curtas podem sumir e a caminhada lenta erra até 11%. Por isso o relatório marca "distância pouco confiável" quando a precisão média passa de 10 m.

## Dados
- Banco na versão 5, com duas tabelas novas: o teste (começo, fim, bateria, eventos) e os pontos. As tabelas atuais não mudam.
- Cada ponto é gravado assim que chega.
- **O backup deixa de fora as duas tabelas** e continua no formato 9. Hoje ele copia todas as tabelas do banco: sem essa mudança, a rota iria no arquivo para o iCloud. Restaurar um backup não apaga nem traz testes, mesmo que o arquivo tenha sido mexido.
- Só sai do aparelho o GPX, quando a pessoa toca em Exportar. A tela avisa que ele mostra onde o percurso começou.
- **GPX 1.1:** todos os pontos que passaram no filtro, sem suavizar, com horário. Outro app pode mostrar uma distância um pouco diferente. Cada falha abre um novo segmento, para outros apps não emendarem o trecho.
- Percursos dos testes automáticos são inventados, com coordenadas no meio do oceano.

## Pronto quando
- Percursos simulados passam: reta, voltas, parado, sinal ruim, túnel, app fechado no meio, permissão negada, ida e volta curta, esquinas e curvas, caminhada de 3 km/h, semáforo e largada rápida.
- O tremor simulado fica fixado na tabela acima, antes de escrever o filtro. Em cada percurso, o erro médio fica em até 3%, e nenhuma repetição passa de 5%. Na ida e volta única, de 90 m, o resultado fica entre 60 e 140 m. Parado 10 minutos soma menos de 20 m em toda repetição.
- Um banco da versão 4 abre com tudo no lugar, e backups dos formatos 1 a 9 continuam entrando.
- O backup não contém nenhuma coordenada.
- Telas em 390 × 844, claro e escuro, no motor do Safari e no Chrome.
- Revisão independente feita, problemas corrigidos e versão publicada.

## Só dá para saber no iPhone
Precisão real, tela acesa por muito tempo, gasto de bateria, calor, toques do tecido no bolso e como a permissão aparece.

### Roteiro
**Fase 1, 5 minutos:** permissão, tela acesa, modo bolso, 1 minuto parado e bloquear a tela de propósito por 30 s. Passa se os pontos forem gravados, a tela ficar acesa sozinha, parado somar perto de zero e o bloqueio aparecer como falha "fora da frente".

**Fase 2, só se a 1 passar:** 2 percursos a céu aberto de 20 a 30 minutos, um com o celular no bolso. Pode ser caminhada. A distância real é medida antes num mapa, ou numa pista de 400 m.

**Resultado para seguir com a corrida, na fase 2:**
- erro de distância até 3%, num percurso sem falha longa (com falha, repita: o trecho perdido não é erro de precisão);
- nenhum intervalo sem sinal maior que 15 s com o app na frente. Falha causada de propósito não conta;
- precisão média de até 10 m;
- a tela não apaga sozinha;
- até 15% de bateria em 30 minutos.

Se a tela, a bateria ou os intervalos reprovarem, a importação de GPX passa à frente. Se a distância ou a precisão reprovar, primeiro o filtro é ajustado com os pontos gravados; se nem assim passar, a corrida ao vivo no app instalado não vale a pena.

## Para depois
Na futura seção de corrida, o histórico deve poder entrar no backup, por escolha da pessoa.

## A critério de quem constrói
Nomes, organização dos arquivos, desenho do traçado, textos curtos e como simular o GPS nos testes.
