# Cenários: guia do roteirista

Coordenadas: `[x, z]` no chão. `x` negativo é a esquerda de quem assiste, `z` negativo é o fundo, `z` positivo vem pra câmera. No quadro 9:16, o fundo mostra mais ou menos de `x` -4,5 a 4,5.

**Zona livre em quase todo lugar:** `x` de -3 a 3, `z` de -3 a 3. As exceções estão na tabela.

## Como não repetir lugar

Quase todo cenário tem **variantes**: outra casa, outra rua, outra praça, com móveis, paredes e fundo diferentes. O vídeo sorteia uma por cenário a partir do título (ou do `"mundo"`) e a mantém do começo ao fim.

| Campo | Onde | O que faz |
|---|---|---|
| `"variante": 2` | raiz ou cena | escolhe a variante. Na raiz, um número maior que a quantidade dá a volta. Na cena, número que não existe dá erro |
| `"variante": {"sala": 3, "rua_casas": 1}` | raiz | uma escolha para cada cenário |
| `"casa": "vizinha"` | cena | **outra casa no mesmo vídeo**: sai uma variante diferente da principal. Repita o mesmo nome para voltar lá |
| `"mundo": 7` | raiz | muda o sorteio inteiro (cores e variantes) |

Variante 0 é o cenário antigo. Um storyboard antigo sem `variante` pode cair em outra casa: para ficar igual ao que era, ponha `"variante": 0` na raiz.

## Mirar numa peça

Cada lugar tem peças com nome. Use no `"alvo"` da câmera e no `"olha"` do ator: `"camera": {"plano": "perto", "alvo": "elevador"}`, `"olha": "lousa"`. A maioria dos nomes vale só na variante que tem a peça.

## Sentar e deitar

- `"acao": "sentar"` perto de um assento já encaixa. `altura` só é preciso onde a tabela diz.
- `"deitar"` e `"dormir"` usam a cama sozinhos em `quarto` e `casa_vo`.

---

## Lugares novos

Todos têm 3 variantes (cores, luz e detalhes; a planta não muda), menos `lago`, que tem 2.

### `correio`: correio do Papai Noel
Parede de escaninhos cheios de carta, balcão, um escaninho aceso.
- Atores na frente do balcão: `z` de -1,2 a -3. Atendente atrás dele: `[0.3, -5.35]` (gente ou duende; **o Papai Noel não cabe ali**).
- Objeto em cima do balcão: `[-0.45, 1.62, -3.86]`.
- `texto_cenario`: nome no escaninho aceso.
- Nomes: `balcao`, `escaninho`, `escaninhos`, `relogio`, `arvore`.
- Já mostra: cartas, relógio, árvore.

### `predio_corredor`: corredor de prédio com elevador
Portas com guirlanda dos dois lados, elevador no fundo.
- `"elevador"`: `"fechado"` (padrão), `"aberto"`, `"abre"`, `"fecha"`.
- `"andar"`: número, ou `[1, 9]` para o visor contar durante a cena. `texto_cenario`: placa da parede.
- Dentro da cabine: `x` de -1,7 a 1,7, `z` de -8,3 a -12,1. Papai Noel em `[-0.12, -10.3]`, saco em `[0.62, 0.06, -9.32]`.
- Botão: `[2.15, 1.75, -8]`. Bilhete na porta: `[0, 2.1, -7.72]`.
- Nomes: `elevador`, `visor`, `botao`. Já mostra: árvore, elevador.

### `cinema`: sala de cinema
Telão no fundo, plateia subindo atrás da câmera.
- `"telao"`: `"noel"` (padrão, "ao vivo" do Polo Norte), `"texto"` (mostra `texto_cenario`, `|` quebra linha), `"branco"`, `"apagado"`.
- Papai Noel dentro da tela: `[0, -9.6]`, `altura` 1,6.
- Poltronas: `x` = -5, -3, -1, 1, 3, 5. Filas em `z` 4,1 / 6,2 / 8,3 / 10,4, com `altura` 0,32 / 0,87 / 1,42 / 1,97 (criança: some 0,08).
- Nome: `telao`. Já mostra: cadeiras.

### `casa_vo`: casa da vó
Papel florido, cristaleira, fogão a lenha, parede de fotos, cama de ferro, cuco.
- Cama à esquerda, em `[-4.45, -4.8]`. Poltrona em `[4.65, -1]`.
- `"prato_a_mais": true` acende um lugar vazio na mesinha.
- Nomes: `cama`, `cristaleira`, `fogao`, `poltrona`, `arvore`, `fotos`, `foto_bebe`, `cuco`, `janela`.
- Já mostra: fogo, relógio, árvore, meia.

### `loja_brinquedos` (ou `loja`): loja com trono
- Papai Noel no trono: `[-1.5, -5.05]`, `"acao": "sentar"`, `"altura": 1.3`.
- Vitrine à direita (`x` de 1,05 a 4,85). Gente do lado de fora, na calçada: `[2.9, -8.4]`.
- Nomes: `trono`, `vitrine`, `prateleira`, `arvore`, `caixa`. Já mostra: brinquedos, presentes, árvore.

### `onibus` e `trem`: por dentro
**Lugar estreito:** corredor livre só com `x` de -1,1 a 1,1. A frente fica no fundo do quadro.
- Bancos em `x` = ±1,86 e ±3,24. Filas do ônibus: `z` -3,7, -1,5, 0,7, 2,9... Filas do trem: `z` -4,7, -2,25, 0,2, 2,65...
- `"parado": true` para a paisagem.
- `texto_cenario`: destino (padrão ESCOLA no ônibus e POLO NORTE no trem).
- Ônibus: `"banco_molhado": true` pinga água no banco `[1.86, -1.4]`.
- Nomes no ônibus: `motorista`, `porta`, `espelho`. No trem: `porta`, `vagao`.

### `pista_patinacao`: pista com parede de gelo que espelha
- O "reflexo" é outro ator atrás do gelo: `[x, -10]`, `x` de -2,6 a 2,6, `altura` 0,35, de frente para a câmera.
- Nomes: `espelho`, `vidro`. Já mostra: gelo, árvore.

### `lago`: lago congelado
O gelo começa em `z` -3,6; dali pra câmera é neve firme. Uma sombra passeia embaixo do gelo. Píer em `x` 2,7.
- `texto_cenario`: placa (padrão `GELO|FINO`). Ninguém deve andar no gelo com sucesso: criança imita.
- Nomes: `pier`, `barco`.

### `mercado`: corredor de supermercado
Gôndolas em `x` ±3,35. Pirâmide de panetone em `[1.95, -5.7]`, carrinho em `[-1.95, -4.4]`.
- `texto_cenario`: placa do fundo (padrão CONGELADOS).
- Nomes: `geladeira`, `panetone`, `carrinho`.

### `parque`: parque de diversão
Carrossel de renas em `[0, -9.2]` (raio 4,9), roda-gigante, barracas. Uma das renas tem o olho aceso.
- `"carrossel": false` para o brinquedo. `texto_cenario`: barraca (padrão PRÊMIOS).
- Nomes: `carrossel`, `rena`, `rena_ma`, `roda_gigante`, `bilheteria`.

### `biblioteca`
Estantes até o teto, árvore de livros, um livro que sai sozinho da estante.
- `texto_cenario`: lombada desse livro (padrão NÃO ABRA).
- Nomes: `livro`, `janela`, `arvore`, `escada`, `mesa`, `globo`, `estante`. Já mostra: livros, árvore.

### `museu`
Esqueleto de dinossauro de gorro em `[0, -5.35]`, cordão em `z` -3,65, estátuas em `[-4.35, -3.1]` e `[4.35, -3.1]`, retratos que seguem com os olhos.
- `"estatuas": ["parado", "apontar"]`: pose da esquerda e da direita. Opções: `parado`, `acenar`, `apontar`, `bracos`, `olhar`, `tampar`. **Mude de uma cena para outra e a estátua se mexeu.**
- `texto_cenario`: placa (padrão NÃO TOQUE).
- Nomes: `esqueleto`, `estatua_esquerda`, `estatua_direita`, `retrato`, `retrato2`.

### `sotao`
Teto inclinado, janela redonda com lua, caixas velhas, cavalinho que balança sozinho, alguém embaixo do lençol em `[-4.3, -4.75]`.
- `"lencol": false` tira o vulto (ele saiu dali). `texto_cenario`: escrito na caixa (padrão 1987).
- Nomes: `janela`, `caixa_natal`, `caixa_viva`, `cavalinho`, `bau`, `lencol`.

### Objetos novos
`monte_cartas` (`"tam": [largura]`), `caixa_correio`, `estatua` (`"pose"`, `"cor"`, `"gorro"`, `"quem"`: pessoa, noel, duende ou boneco_neve, `"pedestal": false`).

---

## Variantes dos cenários antigos

**`sala` (6).** Lareira sempre no centro do fundo. Já mostra: lareira, fogo, meias, árvore, presentes.
| | Como é | Nomes |
|---|---|---|
| 0 | a original | |
| 1 | chalé de toras, cadeira que balança sozinha | lareira, arvore, janela, cadeira |
| 2 | apartamento alto, janelão com a cidade, árvore branca | lareira, arvore, janela, quadro |
| 3 | casarão antigo, espelho com um vulto, relógio de pé | lareira, arvore, relogio, retrato, espelho |
| 4 | casa de sítio, bandeirinhas | lareira, arvore, janela |
| 5 | sobrado, escada até uma porta entreaberta com alguém olhando | lareira, arvore, janela, escada |

**`quarto` (5).** Cama sempre à esquerda, em `[-3.85, -4.8]`. Nomes nas variantes 1 a 4: `cama`, `janela`, `arvore`.
0 original · 1 sótão com janela redonda · 2 antigo, guarda-roupa entreaberto com alguém dentro (`armario`) · 3 prédio, mesa de estudo (`mesa`) · 4 cabana com lareira (`lareira`, `cavalinho`)

**`sala_comum` (4), sem lareira.** 0 original · 1 anos 70, TV chiando (`sofa`, `tv`, `janela`, `arvore`) · 2 galpão de tijolo (`sofa`, `janela`, `arvore`) · 3 sala de música, piano que toca sozinho (`piano`, `sofa`, `janela`, `arvore`)

**`escola` (3).** 0 original · 1 antiga, de madeira · 2 jardim de infância. Nas 1 e 2, `texto_cenario` escreve na lousa (`|` quebra linha). Nomes: `lousa`, `arvore`.

**`oficina` (3).** 0 original · 1 fábrica com engrenagens e caldeira · 2 oficina de gelo com lista. `texto_cenario` nas 1 e 2. Nomes conforme a variante: `engrenagem`, `prateleira`, `lista`.

**`rua_casas` (5).** Pista livre com `x` de -2,8 a 2,8.
| | Como é | Nomes |
|---|---|---|
| 0 | a original | |
| 1 | escadaria até um casarão no morro, uma janela acesa | casarao, escadaria |
| 2 | rua sem saída com árvore grande e uma casa sempre apagada | arvore, casarao |
| 3 | canal congelado, ponte, torre do relógio (lado direito só até `x` 3,2) | torre, ponte, barco |
| 4 | vila de chalés com portal (`texto_cenario`, padrão VILA DO NATAL) | portal |

Ruas que acabam no fundo: não ponha ninguém além de `z` -11 na 1, -15 na 2 e -16 na 4.

**`praca` (4).** Árvore sempre em `[0, -8]`. 0 original · 1 prefeitura, torre e coreto (`torre`, `coreto`, `prefeitura`) · 2 feira de Natal (`barraca`, `barraca_cartas`) · 3 largo de pedra com degraus e poço (`poco`). Nas 1 a 3, também `arvore`.

**`cidade` (4).** Faixa de pedestre em `z` 0.
0 original · 1 centro antigo com bonde e torre (`torre`, `bonde`) · 2 avenida com viaduto e painel (`viaduto`, `arvore`; `texto_cenario`, padrão FALTAM 3 DIAS) · 3 rua das lojas com arcos de luz e uma loja de porta aberta no fundo (`loja`, `arco`)

---

## Bom saber

- **Câmera olhando para trás:** os cômodos têm uma parede de trás, com porta e guirlanda, que só aparece quando a câmera está dentro. Ela é simples e igual em todas as variantes: use de passagem, não como cena principal.
- `"apagado": true` funciona em todos: some a luz da casa, ficam lua, fogo e olhos no escuro.
- Em `onibus`, `trem` e `predio_corredor`, no máximo 2 pessoas lado a lado.

## Para quem programa

- Os cenários novos ficam em `assets/cenarios.js`.
- Cadastro: `CT.cenario('nome', {neve:false}, (g, P, r, noite, apagado, hora) => ({x, z, teto, dentro, ids, obst, cama}))`.
- `CTC.variante('nome', n)` devolve a variante do vídeo. `some(g, peças, regra)` esconde a peça que fica na frente da câmera. `vao(lim, z)` libera um vão fora do cômodo. `lim.fundo` marca rua sem saída, e a multidão não passa dali.
- Sorteio só com `r` ou `mundo(n)`; movimento só com `CT.anima`. Nunca `Math.random`.
