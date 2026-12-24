---
name: video-nessa-cidade
description: Cria vídeos curtos virais no estilo "Nessa cidade, todos são obrigados a..." de ponta a ponta — roteiro com regra absurda e plot twist feito pra prender criança de 7 a 10 anos, animação 3D de bonecos estilo Roblox em vários lugares (casa, rua, praça, escola, mercado, shopping, igreja, hospital, lanchonete), narração em português, legenda sincronizada, trilha e efeitos — e entrega o MP4 9:16 pronto pra Shorts, Reels e TikTok, de graça e rodando no computador. Use sempre que o usuário pedir um vídeo "nessa cidade", "nesse mundo", "desse tipo", história com plot twist, animação roblox, short de historinha, vídeo narrado pra TikTok/Reels/Shorts, ou quando mandar uma premissa ("uma cidade onde ninguém pode dormir") e quiser ver isso em vídeo — mesmo que ele não diga a palavra skill. Também vale para "faz mais um", "faz uma série desses", "pede inscrito/curtida no final" e para pedir só o roteiro nesse formato.
---

# Vídeo "Nessa cidade..."

Transforma uma ideia (ou nenhuma) em um Short pronto: `historia.mp4`, 1080x1920, 30 fps, com voz, legenda, música e efeitos. O render de 40 s leva menos de 1 minuto.

## Fluxo

Trabalhe nesta ordem. Cada etapa é mais cara de refazer que a anterior, por isso o roteiro vem antes da animação e a prévia antes do render.

### 1. Entenda o pedido, sem entrevistar

Use o que o usuário deu e decida o resto: sem tema, invente; sem duração, faça o formato curto (~40 s); sem pasta, salve em `videos/<slug>/` dentro do diretório atual. A pessoa quer ver um vídeo, e é muito mais fácil pra ela reagir a um pronto do que responder perguntas. Só pergunte se o pedido for contraditório.

Se ele mandar o link de um vídeo de referência, assista e extraia a regra, o ritmo e o tipo de twist antes de escrever.

### 2. Escreva o roteiro

Leia [references/roteiro.md](references/roteiro.md) inteiro. Ele tem a fórmula dos 7 tempos, os tipos de twist e o teste de qualidade. É a etapa que decide se o vídeo presta, gaste seu esforço aqui: 6 premissas com twist, escolha a melhor, escreva, passe pelos 6 testes do fim do guia.

O público é de 7 a 10 anos: as seções 10 (gancho nos 3 primeiros segundos, absurdo que cresce, o que não pode) e 11 (variar o lugar) valem pra todo vídeo. Antes de escolher o lugar, olhe os últimos roteiros da pasta do canal, se houver, e não repita o lugar principal dos 3 últimos.

Pedido de inscrição, curtida ou compartilhamento só entra quando o usuário pedir (seção 12). Sem pedido, o vídeo termina no twist.

História sempre original. O formato é livre pra usar; a história de outro criador não.

Se o usuário pediu **só o roteiro**, entregue o texto e pare aqui.

### 3. Monte o storyboard

Leia [references/storyboard.md](references/storyboard.md) e quebre o roteiro em cenas num arquivo `<slug>.json`. Uma cena = um plano = 4 a 10 palavras. Um vídeo de 40 s tem de 16 a 20 cenas. Pense como diretor: em cada trecho, o que a pessoa precisa *ver* pra entender com o som desligado?

`exemplos/boa-noite-lua.json` é um vídeo completo que funciona; copie a estrutura dele.

### 4. Olhe a prévia antes de renderizar

```bash
python <pasta-desta-skill>/scripts/make_video.py <slug>.json --previa
```

Leva uns 10 segundos: gera a voz, imprime a duração real de cada cena e salva `<slug>-previa-N.jpg`, uma folha com um quadro de cada cena, numerada. Com `--grande` saem só 3 cenas por folha, em tamanho maior, pra conferir rosto, cabelo e mãos. Com `--cena N` saem 12 quadros seguidos só da cena N: use nas cenas de corrida, caminhada, monstro e fogo, porque um quadro parado não mostra se o movimento está bom. **Abra as imagens com Read e olhe de verdade.** JSON que roda não é vídeo bom. Procure:

- **coisa citada que não aparece**: se a voz fala "a última fatia", a fatia está na tela, inteira e reconhecível, naquele momento. Quem assiste sem som tem que entender
- alguém correndo ou andando sem sair do lugar (falta um `ate` longe o bastante)
- lugar que não combina com a ação: quem dorme está no `quarto`, na cama; quem come está à mesa
- objeto da história improvisado com esfera e cone quando existe um pronto (fogueira, relógio, pizza, nuvem...)
- personagem cortado, fora do quadro, de costas sem querer ou dentro de uma parede
- gente colada ou atravessando outra pessoa, braço entrando na parede ou num móvel (o motor afasta sozinho, mas confira nas cenas com muita gente e use `--cena N` em quem anda até alguém)
- o mesmo lugar em quase todas as cenas, ou o mesmo lugar dos últimos vídeos (troque de cenário ou use `variante`)
- fundo vazio: cada cena precisa de coisas atrás do ator (o cenário já vem cheio; se usou `vazio` ou `objetos`, preencha)
- rosto escuro demais à noite (falta uma entrada em `luzes`)
- expressão que contradiz a narração
- duas cenas seguidas quase iguais
- cena com mais de 4 s na lista de tempos (divida)
- o plano do twist: é o mais forte do vídeo? Se não, refaça só ele
- **os 3 primeiros segundos** (rode `--cena 1` e `--cena 2`): o primeiro quadro já mostra a coisa absurda? Tem corte antes de 2 s? Tem som na palavra-chave? Ninguém com a cabeça cortada nos cortes automáticos (se tiver, ponha `cortes` na cena e escolha os planos)

Rode também `--fisica` (uns 5 segundos, sem render): confere todas as cenas quadro a quadro e lista quem atravessa outra pessoa, quem anda de costas e quem desliza sem dar passo. Corrija até sair `física ok`.

O script também imprime `aviso:` quando percebe os três primeiros problemas sozinho. Trate cada aviso: corrija, ou tenha um motivo pra deixar.

Corrija o JSON e rode a prévia de novo. Uma ou duas voltas costumam bastar.

### 5. Renderize

```bash
python <pasta-desta-skill>/scripts/make_video.py <slug>.json --out <slug>.mp4
```

No Mac e no Linux, troque `python` por `python3` nos comandos. Na primeira vez numa máquina o script cria sozinho um ambiente em `~/.claude/skills-env/video-nessa-cidade` e instala o que precisa. Requisitos: Python 3.10+, Edge ou Chrome instalado e internet (a voz é o edge-tts, gratuito; o texto da narração é enviado ao serviço de voz da Microsoft).

### 6. Entregue

Mande o MP4 pro usuário (com SendUserFile, se existir) junto com:
- o **título** no padrão do gênero (minúsculas, sem entregar o twist)
- a **descrição** com 3 a 5 hashtags
- a duração e, em uma linha, qual é o twist

Apague as `*-previa-*.jpg`. Deixe o `.json`: é com ele que se faz ajuste depois ("troca o final", "voz de mulher", "mais devagar") sem refazer o resto.

Postar o vídeo em qualquer rede é outra ação: só se o usuário pedir.

## Pedidos comuns depois do primeiro vídeo

| Pedido | O que mexer |
|---|---|
| "muda o final / essa frase" | o `fala` das cenas afetadas, prévia, render |
| "voz de mulher" | `"voz": "pt-BR-FranciscaNeural"` |
| "tá rápido / devagar" | `"velocidade"`, entre `+5%` e `+25%` |
| "mais longo, 2 minutos" | formato longo do guia de roteiro, 40 a 50 cenas |
| "põe essa música" | `"musica": "caminho/do/arquivo.mp3"` |
| "em inglês" | roteiro em inglês + uma voz `en-US-*` (ex.: `en-US-AndrewNeural`) |
| "faz uma série de 5" | 5 premissas com tipos de twist diferentes; um JSON e um MP4 por história |
| "pede inscrito / like / pra seguir" | `"cta"` na raiz (só quando ele pedir; seção 12 do roteiro, "Pedido de inscrição no fim" no storyboard) |
| "começo mais forte / mais cortes / mais efeitos" | cena 1 menor (até 7 palavras), `cortes` nas cenas compridas, `sfx` com `palavra`, `titulo_gancho`, `efeito: glitch` no twist (seção "Os 3 primeiros segundos" do storyboard) |
| "tá tudo no mesmo lugar / repetitivo" | outro `cenario` (mercado, shopping, igreja, hospital, lanchonete...) ou `"variante"` 1 a 4 na cena |
| "quero um monstro/objeto que não existe" | seção "Quando falta alguma coisa no motor" do guia de storyboard |

## Arquivos

- `references/roteiro.md` — como escrever a história
- `references/storyboard.md` — todos os campos do JSON, cenários, ações, rostos, câmeras
- `scripts/make_video.py` — voz, alinhamento das legendas, trilha, render, MP4 (`--checar`, `--previa`, `--grande`, `--cena N`)
- `assets/engine.js` — o motor 3D (cenários, corpo sólido, variantes, botão de inscrição)
- `exemplos/` — um storyboard completo e o MP4 que ele gera
