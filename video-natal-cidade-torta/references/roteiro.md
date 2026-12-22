# Como escrever uma história de Natal da Cidade Torta

Uma cidade igual às outras, com uma regra que todo mundo obedece sem perguntar. É dezembro, e a regra tem a ver com o Natal. A pessoa assiste até o fim porque precisa entender, e assiste de novo porque o final muda o começo. O render é fácil; é aqui que o vídeo se decide. Leia inteiro antes de escrever.

Os três roteiros de `exemplos/` (elevador, carta, cinema) seguem este guia. Copie o jeito, nunca a história.

## Índice
1. O motor · 2. Contexto em uma frase · 3. Seis estruturas · 4. Mundo com lógica · 5. O lugar · 6. Medo leve · 7. Viradas · 8. Voz · 9. Cansou, não repita · 10. Formato longo · 11. Formato debate · 12. Limites e dados do canal · 13. Banco de premissas · 14. Ordem de trabalho e testes

## 1. O motor

1. **Uma regra impossível, dita como se fosse normal.** Até 8 palavras depois de "Nessa cidade". O narrador não se espanta.
2. **Alguém que quer uma coisa**, e a regra tá no caminho.
3. **Uma pergunta aberta antes dos 15 s.** É ela que segura.
4. **A última frase responde e muda o que já foi visto.** Até 8 palavras, com pelo menos duas pistas mostradas antes. Se ela só *termina* a história, ainda não tá pronta. Susto solto não é virada.

A melhor regra se testa **no corpo** de quem assiste: nuca, olho, pé, sorriso. "Ninguém olha pra última fileira" dá vontade de olhar pra trás.

## 2. Contexto em uma frase

Antes da metade, quem assiste sabe **quem é, o que quer e o que perde**. Uma frase, no máximo duas, com um detalhe concreto.

| Fraco | Forte |
|---|---|
| "A Lívia ganhou um globo de neve." (não quer nada) | "O pai da Yasmin dirige ônibus, e ia passar o Natal na estrada." |
| "O Vini achava tudo isso uma bobagem." (teimosia não é desejo) | "O Genival era o porteiro novo, primeira noite no emprego." |
| "O Igor era muito bonzinho." (adjetivo) | "Ele cresceu e foi trabalhar no correio, só pra achar essa carta." |

**O desejo é que faz quebrar a regra.** Quem quebra por amor, pressa, saudade ou cuidado a gente entende, e o final dói mais. Varie a pessoa: porteiro, carteiro, motorista, vó, cozinheira, adolescente, irmão mais velho. Criança em casa com a mãe é um caso entre muitos.

## 3. Seis estruturas

Em série, nunca use a mesma duas vezes seguidas. Todas têm 110 a 130 palavras na voz do Antonio, até 145 na da Francisca (35 a 45 s), em 15 a 20 cenas.

| Estrutura | Ordem | Boa pra |
|---|---|---|
| **A. Clássica** | regra → preço → como o povo vive → alguém pra quem não vale → pista torta → reação errada → virada | protagonista que é a ameaça |
| **B. Cada vez mais perto** | regra → preço em passos → desejo → 1ª vez → 2ª, mais perto → 3ª, colado → quem sabe a verdade fala | medo. Exemplo: cinema |
| **C. Investigação** | regra → coisa estranha → três pistas que parecem ameaça → decisão corajosa → a porta abre → explicação boba e perfeita | mistério que vira sorriso. Exemplo: elevador |
| **D. A busca** | regra que vale pra todos, menos pra um → a vida procurando → alguém deixado de lado → acha → a resposta tava do lado o tempo todo | ternura. Exemplo: carta |
| **E. O trato** | alguém oferece → preço → aceita por um bom motivo → ganha → o que foi embora aparece numa cena só | culpa, debate |
| **F. Contada por quem tá dentro** | "Nessa cidade, eu trabalho de noite..." → rotina normal → detalhe que não encaixa → quem conta é a coisa | medo com riso, formato longo |

A clássica desmontada, do vídeo de 41 s que serviu de base: *todos andam de costas* → *senão alguma coisa te mata* → *o Pablo, que acabou de se mudar, anda normal* → *o outro imune vê o Pablo e foge* → *a criatura leva o homem, e o Pablo ri* → *"O Pablo era dono dos monstros."* O idoso fugindo, a imunidade e a risada se explicam juntos.

Depois da última palavra não existe nada: nem moral, nem "curte", nem "manda pra alguém". Pedido vai na descrição.

## 4. Mundo com lógica

A regra pode ser absurda; o mundo em volta dela, não. Responda antes de escrever:

- **Por que a regra existe?** Você sabe, mesmo que o vídeo só conte no fim. "Ninguém sabe por quê" é buraco.
- **O que acontece com quem quebra?** Diga cedo e **cumpra**. Se o falso Noel leva quem abre a porta, quem abriu não pode estar em casa jantando.
- **Como a cidade sabe disso?** Se todo mundo esquece quem foi, ninguém conheceria a regra.
- **Por que não evitam?** Se contar os duendes prende pra sempre, por que a escola faz excursão lá?
- **O que o povo faz por causa dela?** Um costume visível, de preferência meio engraçado.

## 5. O lugar faz parte da regra

**Trocou o lugar e a história ficou igual? Reescreva.** O elevador só funciona porque prédio não tem chaminé. O cinema só funciona porque tem gente nas suas costas e uma tela na frente.

Pra achar a regra, olhe pro lugar: o que as pessoas fazem ali sem pensar? O que fica atrás, embaixo, fechado? Quem trabalha ali quando todo mundo vai embora? O que o Natal muda ali? O lugar tem que ser reconhecido em 1 segundo, sem o narrador dizer. Impossível pode; confuso, não.

**Dentro do vídeo**
- 3 ou 4 lugares diferentes (até 5 no longo). `vazio` não conta.
- Um **lugar-âncora**, onde a regra mora: 40 a 60% das cenas (até dois terços, se a tensão pede), e já na cena 1.
- Casa somada (`sala`, `sala_comum`, `quarto`, `rua_casas`, `telhado`, `casa_vo`): até 30%.
- `sala`, `quarto`, `rua_casas`: só **um** dos três por vídeo. `praca` + `cidade`: até 2 cenas.
- Exceção: 1 vídeo em 5 pode ter a casa como âncora, se a virada *for* a casa (`"casa_ancora": true` na raiz do JSON).
- Os apoios contam alguma coisa: o lugar onde a pessoa trabalha, o que ela perde, o passado dela.

**Entre vídeos.** O script guarda uma linha por vídeo pronto em `historico.json`, na pasta da skill (título, âncora, lugar final, emoção, estrutura), e avisa quando repete. Leia antes de escolher:
- a âncora não repete nenhuma das 3 últimas, e o lugar final não repete o do último vídeo;
- 1 em cada 3 tem âncora impossível (`trem`, `oficina`, correio das cartas perdidas);
- a cada 5: 2 de medo, 2 de mistério, 1 de ternura, nunca dois iguais seguidos;
- lugar que volta muda de hora, de cor e mostra um canto novo.

## 6. Medo leve

O Natal já é estranho se você olhar torto: um desconhecido entra de madrugada, sabe seu nome e se você tá dormindo. Pegue um detalhe fofo e leve a sério. O medo vem de **espera** e de **coisa no lugar errado**, não de monstro aberto na tela.

- **Chegando perto**: toda vez que você olha, tá uma fileira na frente.
- **Mudou de lugar**: ontem o boneco olhava pra rua, hoje olha pra janela.
- **Um a mais, um a menos**: seis presentes, cinco alunos. Conta que se vê na tela: até cinco.
- **Anda sozinho**: o elevador que sobe sem ninguém, o carrossel que liga.
- **Reação errada**: todo mundo ri, ele não.
- **Só barulho**: guizo longe, passos em cima, e silêncio.

Uma ameaça por vídeo, uma pista por vez, cada uma um pouco pior. Na ternura, a **falta** faz o papel da ameaça e também aparece até os 5 s ("Só a do Anselmo nunca teve").

## 7. Viradas

Escolha a virada antes da regra. Ela cabe em **uma imagem** e pede **uma dedução só**.

| Tipo | Exemplo |
|---|---|
| Quem é quem | A coisa da última fileira não era o Papai Noel: ele tá no telão, ao vivo: "Mas... quem é esse aí atrás de você?" |
| Era ajuda, não ameaça | O que subia no elevador era o Papai Noel. "Prédio não tem chaminé." |
| Já tinha chegado | O presente pedido na carta era a neta, que ele mandava esperar. |
| O que você não viu | "Davi... esse ano você não fez boneco." |
| Era você | Todo mundo olhava o Tom sumindo. Quem sumia era a Lia. |
| O bem que deu errado | O Igor escondeu a lista, e era a lista que salvava. |
| A troca | A mãe foi embora de mãos dadas com a *outra* Duda. |

Dita por um personagem, em fala curta, é quase sempre mais forte que explicada: "é que prédio não tem chaminé" ganha de "O Papai Noel usava o elevador porque...". Não resolva com sonho, hospital ou "era tudo brincadeira".

## 8. Voz

É alguém contando pra um amigo no recreio. Uma voz sintética vai ler, então o texto manda na entonação.

| Escrito | Falado |
|---|---|
| "Subitamente, o visor indicou o terceiro andar." | "À meia-noite, o visor acendeu: três, depois, cinco." |
| "Ele percebeu que havia neve no interior do prédio." | "No tapete, tinha neve. Dentro do prédio." |
| "Yasmin acenou, porém não obteve resposta." | "Ela deu tchau, e ele não deu." |
| "Por isso, toda criança obedece à regra." | "Oito horas, e a rua já tá vazia." |

- "pra", "tava", "aí", "o Genival". Palavra que criança de 10 anos usa.
- **Ponto final é silêncio, e silêncio gasta tempo.** Na voz do Antonio cada ponto custa 1,2 s, e a vírgula, 0,4 s. Em 45 s cabem de 12 a 15 pontos: junte os fatos com vírgula e dois-pontos, até 12 palavras por trecho, e guarde o ponto pra onde o silêncio assusta ("No tapete, tinha neve. Dentro do prédio."). A Francisca quase não para: conte 3,3 palavras por segundo.
- Liga as frases com *porque, só que, aí, até que*, sem repetir nenhuma mais de duas vezes.
- 2 ou 3 personagens com função. Figurante não tem nome. Repita o nome se "ele" gerar dúvida.
- Número por extenso, sem sigla, parêntese ou emoji. "..." no máximo duas vezes, onde a voz precisa parar.
- Leia em voz alta. Travou, reescreva.

**Título**, em minúsculas: a regra crua (`nessa cidade ninguém chama o elevador no natal`) ou um objeto misterioso (`a última fileira`). Nunca entregue a virada.

## 9. Cansou, não repita

Contado em 16 roteiros nossos:

- Criança que "achava bobagem" e **desceu escondida**. Aposentado.
- "Na véspera" (8 de 16): no máximo 1 a cada 3 vídeos. "Esse ano" pra começar a trama (7): idem.
- "Por isso, toda casa / todo mundo..." como 3ª frase (9). Mostre o costume em vez de anunciar.
- "Ninguém sabe por quê." "Todo mundo acha que..."
- Alguém batendo na porta ou olhando pela janela como clímax (6).
- "O X era o Y" como forma da última frase (8). Troque por fala de personagem ou imagem.
- Protagonista sempre criança (16), nome sempre de duas sílabas. Tem Genival, Anselmo, Yasmin, Rosângela, Tainá, Jurandir, Dona Zulmira.
- Terminar pedindo curtida ou comentário (3).
- Olho que pisca na árvore, gigante no céu, duende que sussurra.

## 10. Formato longo (90 a 130 s, 280 a 380 palavras)

- **Primeira pessoa**: quem conta tá dentro e não sabe de tudo.
- **Três ou quatro detalhes de mundo** antes da ameaça, concretos e meio engraçados. Eles escondem as pistas.
- **Um relógio**: faltam três noites, duas, uma.
- **Uma relação que vai custar caro**: melhor amigo, avó, colega de trabalho.
- **Pagamento em rajada**: depois da virada, 3 frases curtas acendem as pistas que pareciam enfeite. E uma última imagem.

## 11. Formato debate

Pra fazer comentar: uma proposta ou dois lados, e quem assiste decide. Ordem: regra → proposta e preço → alguém presa no meio → virada que deixa mais difícil → **pergunta**.

A pergunta é a última coisa do vídeo e se responde com uma palavra: "Você embarcava?" A última cena mostra as opções, uma `placa` de cada lado. Esconda uma pista em cada lado, e que ela decida alguma coisa. No máximo 1 vídeo em 4.

## 12. Limites e dados do canal

**Limites (tem criança assistindo)**
- **O Papai Noel existe.** Nunca insinue que são os pais, fantasia ou ator. Se tem um falso, ele é uma *coisa*, e o de verdade aparece.
- A pessoa some, vira boneco, a tela corta. Sem sangue, morte mostrada ou bicho machucado.
- Nada imitável e perigoso dando certo: chaminé, telhado, fogo, gelo sem grade, abrir a porta pra estranho, entrar em caixa. Tensão pode; desespero no fim, não.
- Sem religião como terror. Sem personagem de marca (Grinch, Jack). Noel, duende, rena, boneco de neve e Krampus são folclore, pode.

**O que rendeu (17 vídeos, 19/12/2026; correlação, não lei)**
- Regra que se testa no próprio corpo ou na própria casa: o dobro ("proibido piscar na praça", "os pais trancam o quarto").
- Regra até 8 palavras; as de 14 a 16 renderam menos.
- Ameaça na tela até os 5 s.
- Pergunta de uma palavra: na descrição, ou no fim se for debate.

## 13. Banco de premissas

Regra → quem quebra → **virada**. *Âncora e apoios.* Ao usar, marque `(feito)`. Mude nomes e detalhes, e invente as suas.

**Livres**
1. **Ninguém dorme de meia na noite de Natal.** A Nina tá com frio e dorme. Passos, balanço, guizo. → **Meia cheia é presente.** Acorda embaixo da árvore de outra família, com laço na cabeça. *Medo com riso. `casa_vo`, `sala_comum`, `trem` (exceção da casa).*
2. **Na loja de Natal, ninguém fica parado.** A Duda para pra amarrar o tênis. → **A mãe sai de mãos dadas com a outra Duda.** A de verdade ficou na vitrine. *Medo. `loja_brinquedos`, `cidade`, `predio_corredor`.*
3. **No ônibus, ninguém senta no banco molhado.** O Tito senta, e todo mundo cala. → **Era o lugar do boneco de neve**, de mochila: derrete um pouco por dia só pra ir à escola. *Ternura. `onibus`, `escola`, `rua_casas`.*
4. **Na pista, ninguém olha pro espelho de gelo.** O Caio fez quatro amigos ali, todos de mão gelada. → **No espelho, só ele era gente.** *Mistério. `pista_patinacao`, `escola`, `onibus`.*
5. **No trem do Polo Norte, ninguém faz cócega.** A Mel faz no irmão, e ele some do banco. → **Ele não sumiu, acordou**, rindo na cama, com o bilhete na mão. *Mistério. `trem`, `floresta`, `quarto`.*
6. **No amigo secreto, ninguém pergunta quem tirou.** Cinco alunos, seis presentes, pozinho caindo. → Etiqueta: **"De: quem tá no teto."** *Medo. `escola`, `onibus`, `predio_corredor`.*
7. **Na oficina, ninguém olha as costas do duende.** A Rosângela, que conserta brinquedo, olha: tem chave de dar corda. → **Eles também são brinquedos.** Ele tava parando, ela dá corda. *Ternura. `oficina`, `loja_brinquedos`, `cidade`.*
8. **No prédio, ninguém aperta o botão sem número.** A zeladora nunca tira a touca e guarda todo pacote. → **Abre na oficina.** Ela, sem touca, de orelha pontuda. *Mistério. `predio_corredor`, `oficina`, `cidade`.*
9. **Na foto com o Papai Noel, ninguém sorri.** A Malu, banguela, sorri. → **Na foto, o sorriso banguela tá nele.** O de verdade bate no vidro, do lado de fora. *Medo. `loja_brinquedos`, `cidade`, `escola`.*
10. **Na ceia da Dona Zulmira, sobra um prato.** O Wesley, entregador preso na neve, senta nele. → **O Papai Noel também tem mãe.** "Come, meu filho, tá magrinho." *Ternura com riso. `casa_vo`, `cidade`, `floresta` (exceção da casa).*
11. **O trem leva pra um Natal antigo.** O preço é o Natal deste ano. O Otto vai rever a avó, e uma menina no banco da frente chama ele de *vô*: ela também voltou. → **"Você embarcava?"** *Debate, ternura. `trem`, `casa_vo`, `cidade`.*
12. **Ninguém abre presente sem nome.** A Clara abre: um gorro verde que serve direitinho. → **No outro Natal, é ela que entrega.** *Mistério. `correio`, `escola`, `oficina`.*
13. **O Papai Noel só diz três ho.** No mercado vazio, o alto-falante diz três. Aí vem o quarto, do corredor do fundo. → pense a sua: quem responde? *Medo. `mercado`, `onibus`.*

**Feitas**
- Na noite de Natal ninguém chama o elevador · nenhuma carta pro Papai Noel se perde · ninguém olha pra última fileira do cinema · é proibido espiar o Papai Noel *(feito: exemplos da skill)*
- Dois Papais Noéis na porta · o duende troca presente por lembrança · um lugar no trenó, e te esquecem · boneco de neve virado pra casa · treze duendes · biscoito da coisa da chaminé · luzes que não podem apagar · globo de neve balançado duas vezes · lista riscada · bolinha a mais · espião em cada casa · Krampus leva o mais chato · rena que fugiu · árvore que só acende se acreditarem · gata que comeu as cartas · quem ninguém lembra some *(feito)*

## 14. Ordem de trabalho e testes

Leia o histórico → escolha emoção, estrutura e âncora que não repitam → escreva 6 pares de regra e virada, uma linha cada, nesse lugar → fique com a melhor **virada**, quase nunca a primeira ideia → escreva → teste. Um "não" é reescrever, e texto é barato.

1. Começa com "Nessa cidade", e a regra tem até 8 palavras?
2. Tirando o Natal, desmonta? Trocando o lugar, desmonta?
3. Eu sei o que a pessoa quer e o que ela perde, antes da metade?
4. Tem ameaça (ou falta) até os 5 s, e pergunta aberta até os 15?
5. A regra tem motivo, e o preço é cumprido?
6. Dá pra adivinhar o final na metade? (Tem que dar "não".)
7. Quais **duas cenas** mudam de sentido depois da última frase? Diga quais.
8. A virada se entende sem som, em 2 segundos, com uma dedução?
9. Lugares, emoção e estrutura diferentes dos últimos vídeos? Nada da seção 9?
10. Li em voz alta e parece gente contando?
