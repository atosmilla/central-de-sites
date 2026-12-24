# O storyboard (JSON)

Um arquivo JSON descreve o vídeo inteiro. A narração é a concatenação dos `fala` de todas as cenas, na ordem; **cada cena é um plano de câmera** e dura exatamente o tempo que a voz leva pra dizer o seu `fala`. Você nunca escreve tempos.

Um exemplo completo e testado: [../exemplos/boa-noite-lua.json](../exemplos/boa-noite-lua.json).

## Índice
- Raiz · Personagens · Cena · Atores e ações · Câmera · Multidão, objetos, luzes · Objetos prontos
- Direção: que plano usar em que momento
- Os 3 primeiros segundos (gancho, cortes rápidos, efeitos sonoros)
- Armadilhas
- Quando falta alguma coisa no motor

## Raiz

```json
{
  "titulo": "nessa cidade ...",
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
| `voz` | `pt-BR-AntonioNeural` (homem, padrão), `pt-BR-FranciscaNeural` (mulher), `pt-BR-ThalitaMultilingualNeural` (mulher, mais jovem). Qualquer voz do edge-tts serve, inclusive em outros idiomas. |
| `velocidade` | O ritmo do gênero é rápido: `+15%` a `+22%`. |
| `musica` | `misterio`, `terror`, `emocional`, `leve`, `nenhuma`, ou o caminho de um mp3/wav (relativo ao JSON). |
| `cauda` | Segundos depois da última palavra. Curto de propósito (com `cta`, o padrão sobe pra 1,6). |
| `mundo` | `1` a `4`: troca a versão de todos os cenários do vídeo (cores, papel de parede, casas, lojas). Uma `variante` na cena vale mais que o `mundo`. |
| `gancho` | Ligado por padrão. Nos 3 primeiros segundos: cortes automáticos a cada ~0,8 s com `soco`, tremida curta, legenda maior e amarela e uma pancada (`impacto`) no primeiro quadro. `false` desliga. |
| `titulo_gancho` | Frase curta que entra como carimbo no topo e fica de 0 a 3 s: `"VOCÊ AGUENTARIA?"`, `"PARTE 1"`, `"NÃO TENTE ISSO"`. Até 4 palavras. Opcional. |
| `sfx_auto` | Ligado por padrão: um "fuuu" curto (`swish`) em cada corte, e som pros efeitos de tela (`flash` e `tremer` ganham `impacto`, `glitch` ganha `glitch`). `false` desliga. Cena com `sfx` no começo não ganha o automático. |
| `cta` | Só quando o usuário pedir. `"inscrever"`, `"curtir"`, `"compartilhar"`, `"seguir"`, `"comentar"` ou `{"texto": "...", "cor": "#ff1f3d", "segundos": 2.4}`. Ver "Pedido de inscrição no fim". |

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
- `acessorios`: `oculos`, `bigode`, `barba`, `chapeu` (`cor_chapeu`), `coroa`, `bengala`, `lanterna`, `mochila` (`cor_mochila`), `avental`, `nuvem` (nuvem chovendo só em cima da pessoa, anda junto com ela) `casaco` (comprido, até o tornozelo, `cor_casaco`; use com `manga_longa` e `camisa` da mesma cor), `brocolis` (copa verde na cabeça, `cor_copa`; com pele e roupa verdes vira um brócolis vivo) e `relogio` (no pulso esquerdo).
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
| `cenario` | `cidade` (avenida de lojas com letreiros, toldos, carros, árvores, faixa de pedestre em z=0), `rua_casas` (bairro de casas com cerca, carro na garagem e árvores), `praca` (fonte, canteiros, parquinho, bancos), `floresta` (trilha, pinheiros, cogumelos, pedras; vaga-lumes à noite), `praia` (mar, píer, barcos, guarda-sóis, castelo de areia), `quarto` (cama, janela com cortina, mesa com computador, estante, tapete, brinquedos), `sala` (sofá, TV, estante, mesa de jantar, quadros, tapete), `escola` (lousa escrita, carteiras com corredor central, mural, mapa), `mercado`, `igreja`, `shopping`, `hospital`, `lanchonete`, `parquinho`, `cozinha` (tabela abaixo), `vazio` |
| `hora` | `dia`, `tarde`, `amanhecer`, `noite` |
| `clima` | `chuva`, `neve`, `neblina`, ou omita |
| `efeito` | `tremer` (impacto), `flash`, `vermelho` (perigo), `pb` (flashback), `escurecer` (some no preto), `glitch` (tela picotada: plot twist, "pera aí"), ou omita |
| `cortes` | Corte rápido sem dividir a fala: a cena troca de câmera várias vezes. Lista de câmeras, cada uma por cima da `camera` da cena: `[{"plano": "medio"}, {"plano": "rosto", "mov": "soco"}, {"plano": "baixo", "em": 1.4}]`. Sem `em`, divide a cena em partes iguais. Bom pra frase longa que não dá pra quebrar, reação em sequência e a cena antes do twist. |
| `apagado` | `true` apaga janelas e postes; em ambiente interno, escurece o cômodo |
| `variante` | `0` (padrão) a `4`: outra versão do mesmo cenário. Quarto rosa, verde, amarelo ou roxo; sala azul, salmão, verde ou lilás; escola de outra cor; na rua, na cidade e na praça, outras casas, lojas e cores. Use pra não repetir o mesmo cômodo de vídeo em vídeo. Sem `variante`, os roteiros antigos ficam iguais. |
| `sfx` | Lista de sons. Um nome toca no começo da cena; um objeto escolhe a hora: `{"nome": "boing", "palavra": "voando"}` toca quando a voz fala a palavra (vale o começo da palavra), `{"nome": "pop", "em": 1.2}` toca 1,2 s depois do começo da cena, `"vol": 0.6` abaixa. Sons: `impacto` (pancada seca), `boom` (revelação grande), `whoosh` e `swish` (movimento, corte), `pop` (algo aparece), `boing` (pulo, coisa engraçada), `ding` (ideia, acerto), `arranhao` (disco riscado: "pera aí..."), `zap` (magia, choque), `glitch` (algo errado), `tictac` (tempo acabando), `riser` (subida de 2,5 s que prepara algo), `susto` (aparição), `suspense` (subida de 2 s), `batida` (coração), `sino` (abertura, magia) |

**Lugares novos** (todos cheios, com móveis sólidos e o centro livre pros atores; à noite acendem lustre, velas ou luminárias):

| Cenário | O que tem | Onde os atores ficam bem |
|---|---|---|
| `mercado` | gôndolas de produtos coloridos dos lados e no fundo, caixa com esteira e registradora (frente direita), banca de frutas (frente esquerda), carrinhos, placas de oferta | corredor do meio, x de -3,5 a 3,5, z de -5 a 3 |
| `igreja` | tapete vermelho, 5 fileiras de bancos de cada lado, altar com velas e flores, cruz, vitrais, lustres. Lugar de respeito: sem monstro, terror ou piada com religião | no corredor, x = 0, z de -6 a 6. Em cima do altar: `altura` 0.4 |
| `shopping` | 6 lojas com vitrine e letreiro (brinquedos, sorvete, tênis, games, doces, roupas), escada rolante e elevador de vidro, mezanino, bancos, balões | o meio todo, x de -5 a 5, z de -5 a 6 |
| `hospital` | quarto com 2 camas, soro, monitor, cortina, placas "QUARTO 7" e "MELHORAS!", poltrona, pia | x de -2 a 2, z de -1 a 5. As camas são cenário: `deitar` aqui fica no chão (use `altura`) |
| `lanchonete` | piso xadrez, balcão com hambúrguer e milk-shake, chapa, cardápio iluminado, banquetas, mesas "booth", geladeira | atendente atrás do balcão em z ≈ -5,8; clientes de z -2 a 4. Plano de cliente olhando pro atendente: use `lado` ou alvo num ponto como `[0, 1, -1.5]` |
| `parquinho` | (externo) areia, escorregador, balanço, gangorra, gira-gira, cerca, árvores, bancos | centro, x de -3 a 3, z de -3 a 5 |
| `cozinha` | azulejo, pia, fogão com panelas, coifa, armários, geladeira com ímãs, janela, mesa com cadeiras | quem cozinha em z ≈ -4,6; o meio fica livre |

Multidão andando em lugar fechado (ou com `x`/`z`) passa **de lado**, cada fileira numa faixa e com um sentido: ninguém mostra as costas pra câmera nem cruza com quem vem do outro lado. Pra ela vir na direção da câmera ou ir embora, dê `"olha"` (graus) ou `"direcao_z": true`; `fugir` continua indo pra frente e pra trás.

Multidão nesses lugares: dê `x` e `z` (ex.: `"x": [-6, 6], "z": [-5, -3]`) pra ninguém parar entre a câmera e o herói.

## Atores e ações

```json
{"quem": "vo", "pos": [2.4, -4.2], "ate": [0.6, -1], "olha": "beto",
 "acao": "correr", "cara": "medo", "cara_depois": "choque", "troca_em": 0.6,
 "altura": 0, "altura_ate": 3}
```

- `pos` é `[x, z]` no chão: x cresce pra direita, z cresce em direção à câmera padrão. O centro do cenário é `[0, 0]`.
- `ate` faz o ator ir de `pos` até ali ao longo da cena. Os passos acompanham a distância: perto = passinhos, longe = passada larga. Quem usa `andar`, `correr` ou `fugir` sempre encara pra onde vai; aí o `olha` só vira a cabeça (com `andar_costas`, ele vai de costas).
- Distância boa: `andar` uns 2 m por segundo de cena, `correr` uns 5 a 6. Sem `ate`, quem corre fica dando voltinha num círculo pequeno.
- **Corpo sólido.** Ninguém fica dentro de parede, de móvel ou de outra pessoa, e o motor resolve isso sozinho: quem está parado perto demais de alguém é afastado (a mão não atravessa a mão do outro), quem anda até alguém para na frente dele, quem passa por alguém parado contorna, quem está em cima da cama, da estante ou da mesa é posto do lado. Fonte, carros, bancos, os móveis do quarto, da sala e da escola, e os objetos `mesa`, `cadeira`, `cama`, `fogueira` e `fonte` são sólidos. `"junto": true` no ator deixa chegar colado (abraço). `"livre": true` desliga tudo (ex.: alguém em pé dentro da fonte de propósito).
- Mesmo assim, deixe as pessoas a 1,5 ou mais uma da outra e longe das paredes: aperto de mão, objeto passando de mão em mão e abraço em close continuam difíceis. Mostre a reação em vez do contato.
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

**`cara`**: `neutro`, `feliz`, `rindo`, `sorriso_mau`, `medo`, `choque`, `triste`, `chorando`, `bravo`, `confuso`, `desconfiado`, `sono`, `vazio` (sem rosto nenhum).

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
| `fonte` | a fonte da `praca`, com água em movimento. A `praca` já tem uma em `[0, -8]`. |
| `relogio` | ponteiros: `hora` `"11:58"`, `rapidez` (minutos por segundo). Digital: `texto` ou `conta: [de, até]` em segundos. `pulso: true` põe pulseira. `tam: [2]` = diâmetro, `cor_aro`, `cor_fundo`. |
| `pizza` | `fatias` de 0 a 8 (`0` = caixa vazia, pra "sumiu"), `mordida: true` (com 1 fatia), `caixa: false`. Com gente atrás da mesa use `caixa: false`, a tampa tapa os rostos. |
| `mesa` | toalha xadrez, `tam: [3.4, 1.5, 2.2]`; o tampo fica na altura `tam[1]` |
| `cadeira`, `cama`, `porta` (`tranca: true`), `espelho` | móveis avulsos |
| `nuvem` | `chuva: true` com `queda` = altura até o chão; `tam: [largura]`. Pra seguir alguém, use o acessório `nuvem`. |
| `carta`, `papel`, `livro`, `celular` | aceitam `texto`; em `papel` e `celular`, uma barra vertical quebra a linha |
| `brocolis`, `prato` (2 de diâmetro, `escala` 2.9 = prato gigante), `leite`, `controle` (videogame), `carrinho` (de mercado, cheio) | comida e objetos do dia a dia; quase todos servem em `segura` |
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

## Os 3 primeiros segundos

Quem rola o feed decide em 1 a 2 segundos se fica. O motor já ajuda sozinho (`gancho` ligado: cortes a cada ~0,8 s, tremida, legenda amarela grande, `impacto` no primeiro quadro, `swish` em cada corte), mas o roteiro precisa entregar:

- **Cena 1 com no máximo 6 ou 7 palavras** (~2 s). Corte a primeira frase no meio: "Nessa cidade, quem arrota" / "sai voando." Os 3 primeiros segundos pedem pelo menos 2 cenas de lugar ou plano diferentes.
- **O primeiro quadro já é a coisa absurda**, não a cidade vazia nem gente parada. Ator fazendo a ação, com `cara` forte (`choque`, `rindo`, `medo`), plano `perto` ou `medio`. Esse quadro também é a capa que aparece no feed.
- **Um som em cada coisa que acontece**: `sfx` na palavra-chave (`{"nome": "boing", "palavra": "voando"}`), `pop` quando um objeto aparece, `arranhao` ou `glitch` na virada.
- `titulo_gancho` quando a história tiver uma pergunta ou um desafio ("VOCÊ AGUENTARIA?", "QUAL VOCÊ ESCOLHE?"). Não repita a fala.

Depois dos 3 primeiros segundos, mantenha o ritmo: corte a cada ~2 s, `cortes` nas frases compridas, um som a cada 3 ou 4 cenas além do automático. Não ponha som em toda cena: o som marca o que importa.

## Armadilhas

- **O que a fala cita tem que estar na tela.** "Ninguém come a última fatia" pede a fatia em close com `alvo` no `id` dela, não só gente falando.
- **Plano parado por mais de 4 s mata a retenção.** O original corta a cada ~2 s. Divida o `fala` em mais cenas; pode cortar no meio da frase.
- Não repita o mesmo `plano` + `alvo` em duas cenas seguidas, parece engasgo. Mude o plano.
- Duas pessoas em `medio` não cabem num quadro 9:16. Use `dupla` com os dois ids no `alvo`.
- `rosto` e `pes` supõem o ator em pé e reto. Com `encolhido`, `cair`, `deitar`, `cabisbaixo`, use `alto` ou `medio`.
- `atacar` vem pra cima da câmera. Use `aberto`, ou `lado` 70–90.
- Ator a mais de ~6 de x em `cidade` ou `rua_casas` entra nos prédios. Em interiores, fique dentro de ±5 (o motor puxa pra dentro quem passar da parede).
- `correr`, `andar` e `fugir` sempre com `ate` longe o bastante (correr: 5 a 6 por segundo de cena; andar: 2). Sem `ate`, a pessoa dá uma volta larga no lugar, desviando de quem está perto; parece correria, mas não leva a lugar nenhum.
- Monstro com `escala` > 2 só em cenário externo.
- O quadro 9:16 é estreito: só aparece o que está num corredor de uns ±5 de x atrás do ator. Se você montar `objetos` pra encher o fundo, ponha dentro desse corredor, ou eles ficam fora da tela.
- Os cômodos deixam o centro livre de móveis (o ator e a câmera passam por ali). Não coloque `objetos` grandes no meio.

## Pedido de inscrição no fim

Só quando o usuário pedir (regras em roteiro.md, seção 12). Na raiz do JSON:

```json
"cta": "inscrever"
```

Aparece um botão vermelho animado no alto da tela nos últimos 2,4 s, acima do rosto e longe da legenda, e o vídeo ganha 1,6 s de respiro depois da última palavra. Textos prontos: `inscrever` (SE INSCREVE PRA MAIS CIDADES!), `curtir` (CURTE SE VOCÊ MORARIA AQUI!), `compartilhar` (MOSTRA PRA SUA FAMÍLIA!), `seguir` (SEGUE PRA VER A PRÓXIMA CIDADE!), `comentar` (COMENTA: VOCÊ OBEDECERIA?). Pra um texto que combine com a história: `"cta": {"texto": "SE INSCREVE OU VIRA BALÃO!"}`. Brincadeira com a regra do vídeo pode; ameaça de verdade não.

**Pedido falado** (só se o usuário pedir falado): acrescente uma última cena curta depois do twist, com o `fala` do pedido (até 8 palavras), o herói de frente pra câmera fazendo `acenar` ou `comemorar`, e mantenha o `cta` pro botão aparecer junto.

## Quando falta alguma coisa no motor

Primeiro tente compor com o que existe (`objetos`, `escala`, `cor`, `altura`, `cara`). Se a premissa pede mesmo algo novo, o motor é um arquivo só, [../assets/engine.js](../assets/engine.js), feito pra ser estendido:
- ação nova: uma entrada em `ACOES` (função de tempo que gira braços, pernas, cabeça);
- cenário novo: uma entrada em `CENARIOS` (monta o grupo e devolve os limites da câmera);
- rosto novo: um `case` em `faceTex`;
- acessório novo: um `if` em `makePessoa`;
- objeto novo: uma entrada em `PROPS`. Se ele se mexe, registre `ANIM.push((t, lt, k) => ...)`.

Tudo deve ser função do tempo da cena, sem estado acumulado entre quadros, porque a prévia pula direto pra quadros avulsos.
