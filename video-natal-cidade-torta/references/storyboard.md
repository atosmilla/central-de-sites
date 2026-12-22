# O storyboard (JSON)

Um arquivo JSON descreve o vídeo inteiro. A narração é a concatenação dos `fala` de todas as cenas, na ordem; **cada cena é um plano de câmera** e dura exatamente o tempo que a voz leva pra dizer o seu `fala`. Você nunca escreve tempos.

Três exemplos completos: [elevador-natal](../exemplos/elevador-natal.json) (mistério), [ultima-fileira](../exemplos/ultima-fileira.json) (medo) e [carta-perdida](../exemplos/carta-perdida.json) (ternura).

## Índice
- **Natal** (personagens, cenários, objetos, Papai Noel no trenó e sons que só existem nesta skill)
- Raiz · Personagens · Cena · Atores e ações · Câmera · Multidão, objetos, luzes · Objetos prontos
- Direção: que plano usar em que momento
- Armadilhas
- Quando falta alguma coisa no motor

## Natal

Tudo já vem natalino sem pedir nada: nas cenas de rua tem neve no chão, nos telhados e caindo; os postes e portas ganham guirlanda; a multidão usa gorro e cachecol.

| Para mudar | Como |
|---|---|
| tirar a neve | `"neve": false` na raiz (vídeo todo) ou na cena |
| neve no chão, mas sem cair | `"clima": "limpo"` na cena |
| tirar todo o enfeite (lembrança de outra época) | `"natal": false` na raiz ou na cena |

### Personagens

```json
"noel":   {"tipo": "noel"},
"noelm":  {"tipo": "noel", "sombrio": true, "olhos": "#ffcf4a"},
"pip":    {"tipo": "duende", "sombrio": true, "camisa": "#23442c"},
"neve":   {"tipo": "boneco_neve", "sombrio": true, "cor_cachecol": "#1d4ed8"},
"rudy":   {"tipo": "rena"},
"krampus":{"tipo": "monstro", "gorro": true, "escala": 1.8}
```

- **`sombrio: true`** é o botão do medo: Papai Noel com roupa encardida, pele cinza e olhos acesos; duende esverdeado; boneco de neve com dentes de carvão; rena escura. Sem ele, todos são fofos. Ter os dois ids (`noel` e `noelm`) e trocar no meio da história funciona muito bem.
- `noel` e `duende` são pessoas: aceitam qualquer `acao`, `cara`, `pele`, `camisa`, `acessorios`. `boneco_neve` desliza em vez de andar e não troca de `cara`. `rena` aceita `parado`, `andar`, `correr`, `falar`, `olhar_volta`.
- Pessoa comum: acessórios `gorro` (`cor_gorro`) e `cachecol` (`cor_cachecol`). Alguém que virou duende: mesma pele e cabelo, `tipo: duende`.
- **Caras novas**: `oco` (olhos fundos e sorriso de orelha a orelha, padrão dos sombrios), `boneco` (olhos de botão e boca costurada, pra quem virou brinquedo), `espiando` (um olho fechado e o outro aberto).

### Cenários

**Os lugares novos (cinema, correio, prédio com elevador, trem, ônibus, loja, pista de patinação e outros) e as variantes de cada casa, rua e praça estão em [cenarios.md](cenarios.md). Comece por lá**: os da tabela abaixo são os que já cansaram.

| `cenario` | Como é no Natal |
|---|---|
| `sala` | lareira acesa com 3 meias no centro do fundo, árvore e presentes à direita, janela à esquerda, biscoito com leite. `apagado: true` apaga o fogo e as luzes. Nela já contam como mostrados: árvore, lareira, meias, presentes, relógio. |
| `telhado` | só aqui: laje com neve, chaminé soltando fumaça em `[2.9, -3.6]`, a cidade lá embaixo e a lua |
| `oficina` | só aqui: prateleiras cheias de bonecos de olho de botão, bancadas, esteira de presentes. Ótima pra plantar pista. |
| `praca` | uma árvore de 9 m com presentes no lugar da fonte, em `[0, -8]`. Se precisar da fonte, `"natal": false`. |
| `cidade`, `rua_casas`, `floresta` | neve, luzes, guirlandas, bonecos de neve nos quintais, placa POLO NORTE na trilha |
| `quarto`, `escola` | os de sempre, com árvore pequena e guirlanda |
| `sala_comum` | a sala sem Natal da skill original |

### Objetos

| `forma` | O que aceita |
|---|---|
| `arvore_natal` | `tam: [altura]`, `apagada: true`, `luz: true` (ilumina em volta), `cor` |
| `lareira` | `meias`: quantidade ou lista de nomes `["BIA", "LÉO", "?"]`, `apagada: true`. Use em `sala_comum` ou `vazio`; a `sala` já tem uma. |
| `meia` | `nome`, `cor` |
| `boneco` | brinquedo com corda nas costas. `"de": "theo"` = miniatura daquele personagem, com a mesma roupa; `caixa: true` põe na caixa com visor, `texto` é a etiqueta; `vira: true` faz a cabeça virar pra câmera; `cara` |
| `globo_neve` | casinha dentro, ou `"de": "malu"` com o personagem preso acenando |
| `saco` | `mexe: true` = tem alguma coisa viva dentro |
| `treno` | `sombrio: true`, `mexe: true` (o saco se mexe), `saco: false`, `gira`. De perfil, frente pra direita. Quem vai dentro usa `"em"` (abaixo) |
| `lista` | pergaminho: `texto` com uma barra vertical entre as linhas, `riscados: [1, 2]`, `destaque: 3` |
| `pegadas` | rastro na neve a partir de `pos`, na direção de `gira`; `n`; `surge: true` vão aparecendo sem ninguém pisando |
| `biscoitos` | `quantos` de 0 a 4, `leite` de 0 a 1. Compare antes e depois. |
| `ceia` | mesa posta: `lugares` de 2 a 8, `vazia: true`, `apagada: true`. Grande: use em `sala` com `pos: [0, 0, 0]`. |
| `chamine`, `guirlanda`, `gorro`, `bengala_doce`, `boneco_neve` (parado, aceita `sombrio`), `enfeite` (bola da árvore; `cara` desenha um rosto nela) | |

### Papai Noel no trenó

Quem vai **dentro** do trenó leva `"em"` com o `id` dele. A pessoa senta no banco, de frente pro bico, com a coxa no assento, a sola no assoalho e perna e quadril escondidos dentro da caixa. Não precisa de `pos` (é ignorado).

```json
"atores": [{"quem": "noel", "em": "tr", "acao": "acenar", "olha": 0, "cara": "feliz"},
           {"quem": "nico", "em": "tr", "acao": "comemorar"}],
"objetos": [{"forma": "treno", "pos": [0.5, 0, -3], "id": "tr", "gira": -35}],
"camera": {"plano": "aberto", "alvo": "tr"}
```

- Cabem dois: o primeiro senta logo na frente do saco, o segundo no banco da frente. Vale pra gente, Papai Noel e duende (rena puxa, boneco de neve não senta).
- O trenó cresce sozinho o mínimo pra ninguém passar pela lateral. Com o Papai Noel fica umas 1,7x maior (o `--fisica` avisa: "trenó "tr": 1.74x maior..."). Enquadre com `"alvo": "tr"`, que pega o trenó e quem está nele; com `alvo` num ponto, ele sai cortado.
- A `acao` vale pros braços e pra cabeça (`acenar`, `apontar`, `falar`, `rir`, `gritar`, `comemorar`, `sentar`, `parado`, `olhar_volta`...); as pernas ficam sentadas. Andar, correr, fugir, pular, deitar, dormir, cair, flutuar, `levado`, `surgir` e `atacar` não dão sentado: o script recusa.
- `olha` só vira a cabeça (até uns 60°). `"olha": 0` mostra o rosto pra câmera de frente.
- **De perfil, o braço que acena fica do outro lado do corpo.** Pra ver rosto e aceno, gire o trenó: `"gira": -35` vem na direção da câmera, de 3/4; `-90` vem de frente; `90` vai embora.
- Trenó voando (`pos` com y alto, como `[0, 3.2, -5]`): quem está dentro vai junto.
- **Em pé ao lado do trenó**, deixe espaço no JSON: na escala 1 o trenó vai de x = pos - 2,3 até pos + 2,7 e tem 1,8 de largura em z; o Papai Noel tem 2,3 de largura. Com o trenó em `[1.2, 0, -2.6]`, o Papai Noel em `[-3.6, -1.4]` fica do lado, de frente pra câmera, e `"alvo": ["noel", "tr"]` enquadra os dois. Se a pessoa cai em cima do trenó, a física separa, mas pode empurrar ela pra trás dele, e de frente parece que está em pé lá dentro.

### Sons (`sfx`)

`guizo` (trenó ao longe), `passos` (botas no telhado ou no corredor), `porta` (três batidas), `rangido`, `vento`. São barulhos, sem melodia: nesta skill não entra música natalina. Guizo longe + `passos` em cima + silêncio assusta mais do que grito.

### Planos que funcionam no Natal

- **Papai Noel chegando**: `telhado` de perfil com `passos` → `sala` apagada, ele saindo da lareira → `quarto` visto de cima, ele ao lado da cama → `perto` no rosto com `susto`.
- **A pista na prateleira**: mostre a `oficina` na cena 2. Os bonecos parecem enfeite até o twist.
- **Virou brinquedo**: `boneco` com `de`, `caixa` e `vira`, plano `rosto` com `alvo` no `id`.
- **Fofo que vira mau**: mesma posição e mesma câmera em duas cenas, só troca o personagem pelo `sombrio`.

## Raiz

```json
{
  "titulo": "nessa cidade ...",
  "emocao": "misterio",
  "estrutura": "C",
  "voz": "pt-BR-AntonioNeural",
  "velocidade": "+18%",
  "tom": "+0Hz",
  "musica": "misterio",
  "volume_musica": 1.0,
  "cauda": 0.7,
  "personagens": { },
  "cenas": [ ]
}
```

| Campo | Valores |
|---|---|
| `emocao`, `estrutura` | `medo`, `misterio` ou `ternura`, e a letra da estrutura (guia de roteiro). Servem pra memória que evita repetir. |
| `mundo` | Qualquer texto ou número: sorteia a casa, a rua e a praça deste vídeo. Sem ele, vale o título. |
| `voz` | `pt-BR-AntonioNeural` (homem, padrão), `pt-BR-FranciscaNeural` (mulher), `pt-BR-ThalitaMultilingualNeural` (mulher, mais jovem). Qualquer voz do edge-tts serve, inclusive em outros idiomas. |
| `velocidade` | O ritmo do gênero é rápido: `+15%` a `+22%`. |
| `musica` | Nada de música de Natal. `misterio`, `terror`, `emocional`, `leve`, `nenhuma`, ou o caminho de um mp3/wav (relativo ao JSON). |
| `cauda` | Segundos depois da última palavra. Curto de propósito. |

## Personagens

Dicionário `id → aparência`. Dê uma **cor de camisa diferente** pra cada personagem com nome: é assim que o público reconhece quem é quem em planos de 2 segundos.

Pessoa (padrão):

```json
"beto": {
  "idade": "crianca",
  "pele": "#e0a07a", "camisa": "#22c55e", "calca": "#1e3a8a", "sapato": "#111111",
  "cabelo": "espetado", "cor_cabelo": "#3b2416",
  "listras": "#111111", "manga_longa": true, "bermuda": true, "escala": 1,
  "acessorios": ["oculos"]
}
```

O boneco tem o visual do Roblox (cabeça de bordas redondas, tronco e membros arredondados, mãos em "C", tênis branco). Receita do boneco clássico de referência, camisa azul com colete preto e cabelo laranja bagunçado:

```json
"jogador": {"pele": "#f4f4f4", "camisa": "#2a9df4", "jaqueta": "#111111", "calca": "#1f3a30",
            "cabelo": "bagunca", "cor_cabelo": "#c0612b"}
```

- `idade`: `crianca`, `idoso` (curvado, grisalho), ou omita pra adulto.
- `cabelo`: `curto`, `bagunca` (mechas soltas, o cabelo do Roblox), `topete`, `longo`, `espetado`, `coque`, `rabo`, `bone` (com `cor_bone`), `careca`.
- `jaqueta` (cor): colete/jaqueta por cima da camisa, que aparece só numa faixa no meio do peito. `estampa`: desenho no peito (`estrela`, `coracao`, `raio`, `caveira`, `bola`) na cor de `cor_estampa`. `sapato`: cor do tênis (padrão branco).
- `acessorios`: `oculos`, `bigode`, `barba`, `chapeu` (`cor_chapeu`), `coroa`, `bengala`, `lanterna`, `mochila` (`cor_mochila`), `avental`, `nuvem` (nuvem chovendo só em cima da pessoa, anda junto com ela) e `relogio` (no pulso esquerdo).
- Campos do relógio de pulso: `relogio_texto` (`"00:07"`), ou `relogio_conta: [10, 4]` (segundos, corre de um valor ao outro durante a cena), ou `relogio_ponteiro: true`; `cor_relogio`, `cor_visor`. Mostre com `acao: ver_relogio` e depois um close com `plano: pulso`.

Não-humanos:

```json
"coisa":  {"tipo": "monstro",  "escala": 2.6, "cor": "#0b0b10", "olhos": "#fff6b0"},
"bicho":  {"tipo": "criatura", "escala": 1,   "olhos": "#ff3030"},
"alma":   {"tipo": "fantasma", "opacidade": 0.72},
"rex":    {"tipo": "bicho", "especie": "cachorro", "cor": "#c98a4b"},
"mia":    {"tipo": "bicho", "especie": "gato", "cor": "#f59e42", "olhos": "#16a34a"}
```

`bicho` é o animal de estimação (cachorro ou gato, ~1,4 de altura): abana o rabo, pisca, e mexe a boca com `"acao": "falar"`. Aceita `parado`, `falar`, `andar`, `correr`, `olhar_volta`, e `cor_orelha`, `cor_barriga`, `cor_coleira`. `criatura` é bicho de terror, não use pra pet.

Pessoa aceita `"opacidade": 0.35` pra ficar quase invisível.

Objetos a mais: `bola` (futebol, `escala` .5), `casa` (`cor`, `cor_telhado`), `chinelo`.

O cenário `campo` é um estádio: marca do pênalti na origem, gol em z = -9 (goleiro em `[0, -8.3]`), torcida amarela à esquerda e vermelha à direita.

`monstro` é alto, com chifres, costelas à mostra, garras e braços até o chão (~4,5 de altura em escala 1, fora os chifres; uma pessoa tem 2,75). Ele respira, pisca, mexe os dedos e abre a boca sozinho, e anda de verdade quando tem `ate` (inclusive em `espreitar`). `cor` tinge a pele, `cor_osso` os ossos. `criatura` é quadrúpede. `fantasma` flutua.

## Cena

```json
{
  "fala": "e sussurrou no ouvido dele:",
  "cenario": "sala",
  "hora": "noite",
  "clima": "chuva",
  "efeito": "tremer",
  "apagado": true,
  "sfx": ["suspense"],
  "atores": [ ],
  "multidao": { },
  "objetos": [ ],
  "luzes": [ ],
  "camera": { }
}
```

| Campo | Valores |
|---|---|
| `cenario` | `cidade` (avenida de lojas com letreiros, toldos, carros, árvores, faixa de pedestre em z=0), `rua_casas` (bairro de casas com cerca, carro na garagem e árvores), `praca` (árvore de Natal, canteiros, parquinho, bancos), `floresta` (trilha, pinheiros nevados, pedras), `praia` (mar, píer, barcos, guarda-sóis, castelo de areia), `quarto` (cama, janela com cortina, mesa com computador, estante, tapete, brinquedos), `sala`, `telhado`, `oficina` (veja a seção Natal), `sala_comum` (sofá, TV, estante, mesa de jantar, quadros, tapete), `escola` (lousa escrita, carteiras com corredor central, mural, mapa), `vazio` |
| `hora` | `dia`, `tarde`, `amanhecer`, `noite` |
| `clima` | `neve` (automático na rua), `limpo`, `chuva`, `neblina` |
| `efeito` | `tremer` (impacto), `flash`, `vermelho` (perigo), `pb` (flashback), `escurecer` (some no preto), ou omita |
| `apagado` | `true` apaga janelas e postes; em ambiente interno, escurece o cômodo |
| `sfx` | toca no início da cena: `boom` (revelação), `susto` (aparição), `suspense` (subida de 2 s antes de algo), `batida` (coração), `whoosh` (movimento), `sino` (abertura, magia), e os de Natal: `guizo`, `passos`, `porta`, `rangido`, `vento` |

## Atores e ações

```json
{"quem": "vo", "pos": [2.4, -4.2], "ate": [0.6, -1], "olha": "beto",
 "acao": "correr", "cara": "medo", "cara_depois": "choque", "troca_em": 0.6,
 "altura": 0, "altura_ate": 3}
```

- `pos` é `[x, z]` no chão: x cresce pra direita, z cresce em direção à câmera padrão. O centro do cenário é `[0, 0]`.
- `ate` faz o ator ir de `pos` até ali ao longo da cena. Os passos acompanham a distância: perto = passinhos, longe = passada larga. Quem usa `andar`, `correr` ou `fugir` sempre encara pra onde vai; aí o `olha` só vira a cabeça (com `andar_costas`, ele vai de costas).
- Distância boa: `andar` uns 2 m por segundo de cena, `correr` uns 5 a 6. Sem `ate`, quem corre fica dando voltinha num círculo pequeno.
- Tudo é sólido: gente, móveis, objetos e paredes. O motor afasta, desvia e apoia sozinho; `"livre": true` desliga isso num ator. Detalhes em [fisica.md](fisica.md).
- `em`: id de um `treno` da cena. A pessoa vai sentada dentro dele (seção **Papai Noel no trenó**).
- `segura`: objeto pronto na mão direita, `"segura": "carta"` ou `{"forma": "papel", "texto": "meu|desejo"}`.
- No `quarto`, `deitar` e `dormir` colocam a pessoa na cama, coberta (não precisa de `pos`; até 2 pessoas). `"no_chao": true` deixa no chão.
- `olha`: ângulo em graus (`0` = de frente pro +z, `180` = de costas) ou o `id` de outro ator da cena.
- `cara_depois` + `troca_em` (0 a 1) muda a expressão no meio do plano. Ótimo pra ficha caindo.
- `altura` / `altura_ate`: levanta o ator do chão.

**`acao`**

| | |
|---|---|
| quieto | `parado`, `sentar`, `deitar`, `dormir`, `ver_relogio`, `cabisbaixo`, `olhar_volta`, `olhar_cima` |
| locomoção (use com `ate`) | `andar`, `andar_costas`, `correr`, `fugir` (braços pra cima) |
| fala e emoção | `falar`, `sussurrar`, `gritar`, `rir`, `chorar`, `tremer`, `encolhido`, `acenar`, `apontar`, `pular`, `comemorar` |
| sobrenatural | `flutuar`, `cair`, `levado` (arrancado pra cima, pra fora do quadro), `surgir` (emerge do chão), `atacar` (avança pra frente), `espreitar` |

**`cara`**: `neutro`, `feliz`, `rindo`, `sorriso_mau`, `medo`, `choque`, `triste`, `chorando`, `bravo`, `confuso`, `desconfiado`, `sono`, `vazio` (sem rosto nenhum), `oco`, `boneco`, `espiando`.

## Câmera

```json
{"plano": "perto", "alvo": "beto", "mov": "aproxima", "lado": 25, "zoom": 1, "olhar_y": 0}
```

- `alvo`: id de um ator (a câmera se posiciona em relação a pra onde ele está olhando, então `perto` mostra o rosto), uma lista de ids `["beto", "vo"]` (enquadra todos; use com `dupla`), o `id` de um objeto da cena (enquadra a peça inteira, do tamanho que ela tiver), ou um ponto `[x, y, z]`. Pra mostrar um objeto, prefira sempre o `id`.
- `lado`: gira a câmera em volta do alvo, em graus. 0 de frente, 90 de lado, 180 por trás.
- `zoom`: >1 aproxima, <1 afasta. `olhar_y`: sobe (ou desce) o ponto pra onde a câmera olha.

| `plano` | É |
|---|---|
| `aberto` | lugar inteiro, ator pequeno |
| `medio` | ator de corpo inteiro |
| `perto` | peito e rosto |
| `rosto` | rosto preenchendo a tela |
| `baixo` | de baixo pra cima: poder, ameaça |
| `alto` | de cima: fragilidade, alguém caído ou deitado |
| `pes` | só as pernas |
| `costas` | por trás, vendo o que ele vê |
| `ombro` | quase por trás, de lado |
| `dupla` | duas ou mais pessoas no quadro (com `alvo` em lista; aceita misturar ator e `id` de objeto) |
| `pulso` | close no relógio do braço esquerdo |

`mov`: `aproxima` (padrão), `afasta`, `orbita`, `sobe`, `desce`, `soco` (zoom seco no primeiro quarto de segundo), `fixa`.

## Multidão, objetos, luzes

```json
"multidao": {"n": 9, "acao": "andar_costas", "cara": "medo", "distancia": 5, "largura": 5.5, "olha": 0}
```
Figurantes com aparência sorteada, espalhados de z=-3 a z=-25, x entre ±`largura`. Em `rua_casas` use `largura` 3. Quem anda ou corre percorre uma distância proporcional ao tempo da cena (`distancia` é o mínimo) e encara pra onde vai; `olha: 0` faz o povo vir na direção da câmera (na `praca`, parte atravessa de lado, na frente da fonte). Ninguém nasce dentro da fonte, de carro ou de outra pessoa.

**Torcida / lados rivais:** `multidao` aceita uma lista. `uniforme` veste todo mundo igual (qualquer campo de personagem) e `x`/`z` prendem o grupo numa área, em fileiras:
```json
"multidao": [{"n": 9, "acao": "comemorar", "cara": "bravo", "olha": 0, "x": [-4, -0.6], "z": [-7, 0],
              "uniforme": {"camisa": "#dc2626", "listras": "#111111", "calca": "#ffffff"}}]
```
`estampa` também aceita número de camisa (`"10"`).

```json
"objetos": [{"forma": "esfera", "pos": [-1, 13, -34], "tam": [8, 8, 8], "cor": "#fff6c8", "brilha": true}]
```
`forma`: `caixa`, `esfera`, `cilindro`, `cone`, `placa` (`texto`, `cor` do fundo, `cor_texto`, `tam` [largura, altura]) e `bandeira` (`cores` em listras, `texto`, `mastro` = altura, `inclina` graus). `pos` é `[x, y da base, z]`, `tam` é `[largura, altura, profundidade]`. Aceita `gira` (graus) e `opacidade`. É com isso que se monta o que não existe pronto: uma lua, um balão. **Antes de improvisar, olhe a lista abaixo.**

### Objetos prontos

Detalhados e, quando faz sentido, animados. Todos aceitam `pos` (a base), `id`, `escala`, `gira`, `inclina`, e quase todos `cor`.

```json
"objetos": [{"forma": "mesa", "pos": [0, 0, 0.2]},
            {"forma": "pizza", "id": "pizza", "pos": [0, 1.5, 0.2], "fatias": 1}],
"camera": {"plano": "perto", "alvo": "pizza"}
```

| `forma` | O que é e o que aceita |
|---|---|
| `fogueira` | fogo vivo com pedras, lenha, brasa, faísca, fumaça e luz própria (`luz: false` tira). Não ponha outra luz forte em cima, estoura. |
| `fonte` | fonte com água em movimento. Nesta skill a `praca` tem a árvore de Natal no lugar dela. |
| `relogio` | ponteiros: `hora` `"11:58"`, `rapidez` (minutos por segundo). Digital: `texto` ou `conta: [de, até]` em segundos. `pulso: true` põe pulseira. `tam: [2]` = diâmetro, `cor_aro`, `cor_fundo`. |
| `pizza` | `fatias` de 0 a 8 (`0` = caixa vazia, pra "sumiu"), `mordida: true` (com 1 fatia), `caixa: false`. Com gente atrás da mesa use `caixa: false`, a tampa tapa os rostos. |
| `mesa` | toalha xadrez, `tam: [3.4, 1.5, 2.2]`; o tampo fica na altura `tam[1]` |
| `cadeira`, `cama`, `porta` (`tranca: true`), `espelho` | móveis avulsos |
| `nuvem` | `chuva: true` com `queda` = altura até o chão; `tam: [largura]`. Pra seguir alguém, use o acessório `nuvem`. |
| `carta`, `papel`, `livro`, `celular` | aceitam `texto`; em `papel` e `celular`, uma barra vertical quebra a linha |
| `bolo` (`velas`, `apagadas`), `vela` (`apagadas`), `presente` (`cor_laco`) | festa |

```json
"luzes": [{"pos": [0, 3, 3], "cor": "#cfe0ff", "forca": 0.8, "alcance": 14}]
```
Luz pontual. À noite, um personagem importante quase sempre precisa de uma, na frente e um pouco acima dele, ou o rosto some.

## Direção: que plano em que momento

| Momento da história | O que funciona |
|---|---|
| A regra (cena 1) | `aberto` com `multidao` fazendo a regra. O espectador entende sem som. |
| O preço | `baixo` na ameaça com `surgir` + `boom` + `efeito: tremer` |
| Apresentar o protagonista | `medio` com `soco` |
| Ele pensando / escondendo algo | `perto` com `aproxima` |
| Conversa | alterne `dupla` e `perto` em quem reage |
| Lembrança | `efeito: pb` |
| Ficha caindo em alguém | `rosto` com `cara_depois`, `sfx: suspense` |
| A frase antes do twist | planos cada vez mais curtos e mais fechados |
| O twist | o plano mais forte do vídeo, `susto` + `boom`. Mostre a prova, não a pessoa explicando. |
| Passou muito tempo | mesma cena e mesma câmera, só troca o personagem (jovem → idoso). O corte conta 40 anos sem uma palavra |
| A coisa chegou mais perto | mesmo plano (`ombro`), e a coisa uma fileira à frente. Não mude a câmera: quem compara é o olho |
| Todo mundo ri, menos ele | `dupla` ou `aberto` de frente, a coisa acima e atrás do grupo |
| O objeto conta sozinho | `alvo` no `id` da peça do cenário (`visor`, `botao`, `elevador`), sem ator |
| O que a pessoa pode perder | corte pro lugar de apoio no meio da tensão: a criança dormindo, o pai na estrada |
| Pista escondida | texto no cenário (`texto_cenario`), já na cena 3, sem a voz falar dele |
| Alguém sabe a verdade | ele aparece num canal diferente: telão, bilhete, alto-falante |
| O twist | a prova em cena, em `medio`, com o rosto de quem fala logo depois em `perto` |

**Variar o quadro**

- `medio`, `perto` e `dupla` juntos: no máximo dois terços das cenas. O resto é `aberto`, `baixo`, `alto`, `costas`, `ombro`, `rosto` e close de objeto.
- Pelo menos uma cena de dia, tarde ou amanhecer. O escuro volta mais forte depois dela.
- No máximo 8 cenas seguidas no mesmo lugar.
- Lugar que volta mostra um canto novo, ou muda a hora.
- Duas casas no mesmo vídeo: use `variante` ou `casa`, senão parecem a mesma.

## Armadilhas

- **O que a fala cita tem que estar na tela.** "Ninguém come a última fatia" pede a fatia em close com `alvo` no `id` dela, não só gente falando.
- **Porta que abre: confira com `--previa --cena N`.** A folha comum mostra um quadro por cena e esconde o defeito. No elevador, o saco do Papai Noel furava a porta ainda fechada, e só os 12 quadros mostraram. O `saco` tem 1,1 de raio na escala 1: atrás de porta, o centro fica a mais de 1,1 × escala dela.
- **`lado` grande dentro de corredor põe a câmera dentro da parede**, e a tela fica toda marrom. No `predio_corredor` foi bem até 58; com 78 quebrou.
- **Legenda sobre a boca:** com `rosto`, bigode e boca caem embaixo dela. Use `perto` com `zoom` 0.85 e `olhar_y` -0.35. Em `medio` e `dupla`, `olhar_y` -0.3.
- **Pessoa na cama:** só `alto` mostra o rosto; de frente, o pé da cama tampa. Se já usou `alto` duas vezes, ponha a criança em pé do lado da cama.
- **Papai Noel "dentro" do trenó, em pé:** era o ator posto em cima do trenó. Pra ir dentro, `"em": "tr"`; pra ficar do lado, `pos` fora do trenó (seção **Papai Noel no trenó**).
- **`cabisbaixo` esconde o rosto.** Pra tristeza que se lê, use `parado` com `cara: triste`.
- **Papel e carta em pé no chão parecem voar.** Ponha na mão (`segura`) ou no balcão (`correio`: `pos` [x, 1.62, -3.86]).
- **Uma mão, um papel:** quem está com `sussurrar`, `acenar` ou `apontar` não mostra o que segura. Dê o papel pro outro.
- **`costas` e `rabo`:** menina de costas com cabelo preso se lê como menino. Use `longo`.
- **Texto de placa e papel:** até 10 letras por linha, 2 linhas.
- **Pai do personagem no `onibus`:** o motorista é fixo, de pele `#e8b08a`, gorro vermelho e casaco azul. Vista o personagem igual nas outras cenas.
- **Luz extra em cinema e sala escura:** acima de 0.4 estoura a camisa clara.
- **Aviso "a voz fala e não está na cena" pode ser de propósito.** Quando o medo é não saber quem é, esconda e siga.
- **A legenda fica a 62% da altura da tela.** Rosto e objeto importante ficam acima dela: use `olhar_y` negativo pra subir o assunto no quadro.
- **Plano parado por mais de 4 s mata a retenção.** O original corta a cada ~2 s. Divida o `fala` em mais cenas; pode cortar no meio da frase.
- Não repita o mesmo `plano` + `alvo` em duas cenas seguidas, parece engasgo. Mude o plano.
- Duas pessoas em `medio` não cabem num quadro 9:16. Use `dupla` com os dois ids no `alvo`.
- `rosto` e `pes` supõem o ator em pé e reto. Com `encolhido`, `cair`, `deitar`, `cabisbaixo`, use `alto` ou `medio`.
- `atacar` vem pra cima da câmera. Use `aberto`, ou `lado` 70–90.
- Ator a mais de ~6 de x em `cidade` ou `rua_casas` entra nos prédios. Em interiores, fique dentro de ±5.
- Monstro com `escala` > 2 só em cenário externo.
- O quadro 9:16 é estreito: só aparece o que está num corredor de uns ±5 de x atrás do ator. Se você montar `objetos` pra encher o fundo, ponha dentro desse corredor, ou eles ficam fora da tela.
- Os cômodos deixam o centro livre de móveis (o ator e a câmera passam por ali). Não coloque `objetos` grandes no meio.

## Quando falta alguma coisa no motor

Primeiro tente compor com o que existe (`objetos`, `escala`, `cor`, `altura`, `cara`). Se a premissa pede mesmo algo novo, o motor é um arquivo só, [../assets/engine.js](../assets/engine.js), feito pra ser estendido:
- ação nova: uma entrada em `ACOES` (função de tempo que gira braços, pernas, cabeça);
- cenário novo: `CT.cenario(...)` em [../assets/cenarios.js](../assets/cenarios.js) (monta o grupo e devolve os limites da câmera; os colisores saem sozinhos da geometria);
- rosto novo: um `case` em `faceTex`;
- acessório novo: um `if` em `makePessoa`;
- objeto novo: uma entrada em `PROPS`. Se ele se mexe, registre `ANIM.push((t, lt, k) => ...)`.

Tudo deve ser função do tempo da cena, sem estado acumulado entre quadros, porque a prévia pula direto pra quadros avulsos.
