---
name: video-natal-cidade-torta
description: Cria vídeos curtos de terror leve de Natal no estilo do canal Cidade Torta, sempre começando com "Nessa cidade..." — Papai Noel sinistro, duendes, bonecos de neve, renas, oficina de brinquedos, neve e plot twist — com animação 3D estilo Roblox, narração em português, legenda sincronizada, trilha de mistério (nunca música natalina) e entrega o MP4 9:16 pronto pra Shorts, Reels e TikTok, de graça e rodando no computador. Use sempre que o usuário pedir vídeo de Natal, vídeo natalino, história de terror de Natal, Papai Noel do mal, duende assustador, "nessa cidade" com Natal, "Cidade Torta de Natal", "short de Natal", "faz mais um de Natal", "faz uma série de Natal", ou só o roteiro nesse formato — mesmo que ele não diga a palavra skill. Para histórias "nessa cidade" sem Natal, use video-nessa-cidade.
---

# Cidade Torta: especial de Natal

Transforma uma ideia (ou nenhuma) em um Short de terror natalino pronto, 1080x1920, com voz, legenda, trilha e efeitos. É a mesma cidade torta de sempre, só que nevando: a cidade tem uma regra absurda de Natal, alguém quebra, e a última frase muda o sentido de tudo.

## O que nunca muda

1. **A primeira fala começa com "Nessa cidade".** Sem introdução. O script recusa o storyboard que não abrir assim.
2. **A história gira em torno do Natal**: Papai Noel, duendes, presente, árvore, meia, ceia. Natal só de enfeite no fundo não conta.
3. **Sem música natalina.** A trilha é `terror` ou `misterio`. O contraste entre o cenário fofo e o som errado é o que dá medo. Guizo, passos no telhado e batida na porta entram como barulho (`sfx`).
4. **Susto de criança, não de adulto.** Quem assiste gosta de um pouco de medo. A pessoa some, vira boneco, a tela corta. Nada de sangue, ferimento, morte mostrada ou bicho machucado.
5. **Nunca revelar que o Papai Noel não existe**, nem em piada, nem no twist, nem na descrição. Aqui ele existe; só é meio torto. O script também barra isso.
6. **Nada entra em nada.** Gente, móvel, objeto e parede são sólidos. O vídeo só é entregue com `--fisica` limpo.
7. **Nenhum vídeo se passa no mesmo lugar do anterior.** O lugar faz parte da regra; sala, quarto e rua de casas já cansaram.

## Fluxo

Nesta ordem: cada etapa é mais cara de refazer que a anterior.

### 1. Entenda o pedido, sem entrevistar

Use o que o usuário deu e decida o resto: sem tema, pegue uma ideia do banco de premissas ou invente; sem duração, ~40 s; sem pasta, salve em `videos/natal/<slug>/` dentro do diretório atual. Só pergunte se o pedido for contraditório.

Antes de escolher a premissa, leia `historico.json` (nesta pasta): uma linha por vídeo já feito, com lugar principal, lugar final e emoção. O script acrescenta a linha sozinho quando o MP4 fica pronto. Se existir, olhe também os roteiros do canal em `Claude Code/Videos/Cidade Torta/Roteiros`.

### 2. Escreva o roteiro

Leia [references/roteiro.md](references/roteiro.md) inteiro. Tem seis estruturas de história, como dar contexto em uma frase, como o lugar cria a regra, o que já cansou, o banco de premissas e os testes. É a etapa que decide se o vídeo presta: escolha emoção, estrutura e lugar que não repitam os últimos vídeos, escreva 6 pares de regra e virada, fique com a melhor, passe pelos testes do fim do guia.

Se o usuário pediu **só o roteiro**, entregue o texto e pare aqui.

### 3. Monte o storyboard

Leia [references/storyboard.md](references/storyboard.md), começando pela seção **Natal**, e quebre o roteiro em cenas num arquivo `<slug>.json`. Uma cena = um plano = 4 a 10 palavras; 40 s pedem de 16 a 20 cenas.

Ponha na raiz `"emocao"` (`medo`, `misterio`, `ternura`) e `"estrutura"` (a letra do guia). Use de 3 a 4 lugares, escolhidos na tabela de [references/cenarios.md](references/cenarios.md).

Três vídeos completos servem de modelo técnico: `exemplos/elevador-natal.json` (mistério), `exemplos/ultima-fileira.json` (medo) e `exemplos/carta-perdida.json` (ternura). Copie o jeito, nunca a história.

Confira antes de gastar tempo com imagem:

```bash
python <pasta-desta-skill>/scripts/make_video.py <slug>.json --fisica
```

Em segundos e sem voz, lista os avisos de história e de lugar repetido e mede se alguma coisa entra em outra (cena, instante, quem com quem). O motor já separa quase tudo sozinho; o que sobrar, mude o `pos`. Veja [references/fisica.md](references/fisica.md).

### 4. Olhe a prévia antes de renderizar

```bash
python <pasta-desta-skill>/scripts/make_video.py <slug>.json --previa --grande
```

Gera a voz, imprime a duração de cada cena e salva `<slug>-previa-N.jpg`, com um quadro por cena. Sem `--grande` saem 12 cenas por folha. Com `--cena N` saem 12 quadros seguidos só da cena N: use nas cenas com movimento e na do twist. **Abra as imagens com Read e olhe de verdade.** Procure:

- **coisa citada que não aparece**: se a voz fala "a meia", a meia está na tela, reconhecível, naquele momento
- **rosto atrás da legenda** (ela fica a 62% da altura): mexa em `olhar_y` (negativo sobe o ator na tela)
- alguém correndo ou andando sem sair do lugar (falta um `ate`)
- lugar que não combina com a ação: quem dorme está no `quarto`, na cama
- personagem cortado, fora do quadro ou de costas sem querer
- alguma coisa atravessando outra, ou no ar: a linha `física:` tem que dizer "tudo sólido", mas olhe também
- rosto escuro demais à noite (falta uma entrada em `luzes`)
- expressão que contradiz a narração
- duas cenas seguidas quase iguais, ou cena com mais de 4 s
- **dá pra ver que é Natal em todas as cenas?**
- o plano do twist: é o mais forte do vídeo? Se não, refaça só ele

O script também imprime `aviso:` e `ERRO:`. Trate cada aviso: corrija, ou tenha um motivo pra deixar. Citar o Papai Noel na regra sem mostrar ele, por exemplo, pode ser de propósito.

### 5. Renderize

```bash
python <pasta-desta-skill>/scripts/make_video.py <slug>.json --out <slug>.mp4
```

Para uma série, renderize dois ou três ao mesmo tempo, em segundo plano. No Mac e no Linux, use `python3`. O ambiente é o mesmo da skill `video-nessa-cidade` (`~/.claude/skills-env/video-nessa-cidade`), criado sozinho se não existir. Requisitos: Python 3.10+, Edge ou Chrome e internet (a voz é o edge-tts, gratuito; o texto da narração vai para o serviço de voz da Microsoft).

### 6. Entregue

Mande o MP4 (com SendUserFile, se existir) junto com:
- o **título** em minúsculas, sem entregar o twist: `nessa cidade é proibido espiar o papai noel`
- a **descrição**: uma pergunta curta que se responde com uma palavra + 3 a 5 hashtags. Ex.: `você ia espiar? #nessacidade #natal #terror #roblox #shorts`
- a duração e, em uma linha, qual é o twist

Apague as `*-previa-*.jpg` e deixe o `.json`: é com ele que se faz ajuste depois.

Postar o vídeo em qualquer rede é outra ação: só se o usuário pedir.

## Pedidos comuns depois do primeiro vídeo

| Pedido | O que mexer |
|---|---|
| "muda o final / essa frase" | o `fala` das cenas afetadas, prévia, render |
| "mais assustador" | `"sombrio": true` em mais personagens, `apagado`, planos `rosto` e `baixo`, `musica: terror`; nunca violência |
| "menos assustador" | tire o `sombrio`, `musica: misterio`, twist emocional |
| "voz de mulher" | `"voz": "pt-BR-FranciscaNeural"` |
| "tá rápido / devagar" | `"velocidade"`, entre `+5%` e `+25%` |
| "sem neve" | `"neve": false` na raiz (ou na cena) |
| "mais longo, 2 minutos" | formato longo do guia de roteiro, 40 a 50 cenas |
| "pra comentarem mais" | formato debate do guia de roteiro: a pergunta é a última fala |
| "faz uma série de 5" | 5 premissas com tipos de twist diferentes; um JSON e um MP4 por história |
| "sempre no mesmo lugar" | outro lugar-âncora da tabela de cenários; `"variante"` na cena ou `"mundo"` na raiz trocam a casa, a rua e a praça |
| "tem coisa atravessando" | `--fisica`, depois `--previa --cena N` na cena apontada |
| "Papai Noel no trenó" / "leva a criança no trenó" | `"em": "<id do trenó>"` no ator: vai sentado dentro, até dois (seção Papai Noel no trenó do guia de storyboard) |
| "quero um monstro/objeto que não existe" | fim do guia de storyboard |

## Arquivos

- `references/roteiro.md` — como escrever a história, com o banco de premissas de Natal
- `references/storyboard.md` — todos os campos do JSON, personagens, cenários, objetos, câmeras
- `references/cenarios.md` — todos os lugares, com coordenadas, variantes e a história que combina
- `references/fisica.md` — o que o motor resolve sozinho e como ler o verificador
- `historico.json` — a memória: uma linha por vídeo feito
- `scripts/make_video.py` — voz, legendas, trilha, render (`--checar`, `--fisica`, `--previa`, `--grande`, `--cena N`); `scripts/historia.py` — os avisos de história e de repetição
- `assets/engine.js` — o motor 3D; `cenarios.js` — os lugares; `fisica.js` — o que separa as coisas; `auditoria.js` — o que mede se separou
- `exemplos/` — três storyboards completos, os MP4 que eles geram, e o `espiar-papai-noel`, o primeiro (quase todo em casa: não copie os lugares)
