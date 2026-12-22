# Física: nada entra em nada

O motor resolve sozinho, antes do primeiro quadro (`assets/fisica.js`), e um medidor separado confere o resultado (`assets/auditoria.js`).

## O que ele faz sem você pedir
- Afasta atores, objetos e multidão o mínimo possível, usando o tamanho real na pose (focinho da rena, barriga, braço esticado, o que está na mão). Quem estava atrás continua atrás sempre que dá.
- Quem anda contorna móveis e pessoas. Dois que se cruzam mudam de ritmo; se não couber, um para antes.
- Pés no chão, na calçada, no tapete e no degrau. Objeto desce ou sobe até apoiar; em cima de mesa, centraliza ou encolhe pra caber.
- `sentar` procura um assento a até 1,5 m (sofá, banco, poltrona de cinema). Sem assento, senta no chão. `dormir` e `deitar` no quarto vão pra cama, cobertos.
- Teto baixo (elevador): a pessoa fica até 18% menor.
- Quem vai no trenó (`"em"`) senta no banco com a altura da própria perna; o trenó cresce o mínimo pra caber e, dali em diante, trenó e passageiros são uma peça só (ninguém entra neles, eles não entram em nada).
- Peça grande do storyboard (lareira, trenó) sem lugar: o móvel do cenário que está ali sai de cena. Figurante sem espaço também sai.
- Câmera dentro de algo, ou com algo na frente do alvo: gira, chega perto ou muda de altura o mínimo.

## Campos
| campo | onde | efeito |
|---|---|---|
| `"livre": true` | ator ou objeto | desliga a física dele (dentro da chaminé, do fogo, do saco). O medidor também o ignora: use só quando entrar é a intenção |
| `"encosta": "id"` | ator parado | chega até tocar esse ator ou objeto, sem entrar |
| `"em": "id"` | ator | vai sentado dentro desse trenó (até dois). O medidor confere o passageiro contra o trenó como qualquer outro par: se acusar, é braço passando pela lateral |

Em cenário novo, na malha ou no grupo: `userData.solido = false` (atravessável) ou `true` (sólido mesmo sendo chapa ou brilho), `userData.piso = true` (dá pra pisar em cima), `userData.cama = 'coberta' | 'macio'`, `userData.nome` (nome no relatório).

## Conferir
`python make_video.py historia.json --fisica` (sem voz, poucos segundos; `--cena N` confere só uma). Sai com 1 se houver problema. A prévia e o render também mostram o resultado, mas não param.

    cena 12   2.3s  ator×cenário: vini (perna) x cama ( 3.0x0.4x5.2 em -3.9, 1.0, -3.0), 0.16 de profundidade

Lê-se: cena, segundo dentro da cena, tipo, quem com quem (tamanho e centro da peça), quanto entrou. Pessoa adulta tem 2,75. Até 0,05 é contato. "ajustado sozinho" é o que o motor mudou: se moveu mais de 1 m, corrija a posição no JSON.

Pra consertar: afaste as posições, troque a rota (`ate`), diminua `escala` ou a multidão. Corredor, trem e ônibus são estreitos: evite dois andando em sentidos contrários.
