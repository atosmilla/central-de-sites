"""Avisos de história e de variedade de lugares, e a memória entre vídeos (historico.json, ao lado do SKILL.md). Nunca impedem o render."""
import json, re, unicodedata
from collections import Counter
from pathlib import Path

HIST = Path(__file__).resolve().parent.parent / "historico.json"
EMOCOES = {"medo", "misterio", "ternura"}
MESMO = {"sala_comum": "sala"}

CASA = {"sala", "sala_comum", "quarto", "rua_casas", "telhado", "casa_vo"}
TRIO = {"sala", "quarto", "rua_casas"}
FRASES = lambda t: [f for f in re.split(r"(?<=[.!?])\s+", t.strip()) if re.search(r"\w", f)]
CANSOU = [  # (regex sobre a narração inteira em minúsculas, o que dizer)
    (r"desc(eu|eram|ia) (escondid\w+|de fininho|sem ninguém ver)", "a criança que desce escondida já saiu em 2 vídeos. Dê um desejo de verdade pra quem quebra a regra"),
    (r"(ach\w+|parecia) (\w+ ){0,3}(bobagem|besteira|frescura)", "teimosia não é desejo. O que essa pessoa quer?"),
    (r"ninguém (nunca )?(sabe|sabia)( direito| bem)? (por ?qu[eê]|o motivo|a razão)|é só a regra", "regra sem motivo é buraco. Mostre o motivo no final"),
    (r"todo mundo (ach\w+|pens\w+) que", "abertura gasta. Diga quem falou: \"na escola, dizem que...\""),
    (r"por isso,? (tod\w+|quase|quem|em dezembro)\b", "9 dos 16 roteiros contam o costume assim. Mostre o costume em vez de anunciar"),
    (r"na véspera", "8 de 16 roteiros usaram. No máximo 1 a cada 3 vídeos"),
    (r"es[st]e ano", "7 de 16 roteiros começaram a trama assim. Troque por uma hora ou um fato"),
    (r"não passava de|era tudo (um sonho|brincadeira)|acord(ou|ei) (suad\w+|assustad\w+)|era só um sonho", "sonho ou brincadeira apaga a história"),
]
ESCRITO = r"subitamente|repentinamente|de repente|porém|entretanto|contudo|todavia|no entanto|percebeu que|deparou-se|se deparou|adentr\w+|encontrava-se|através d[aeo]s?|havia|estava|para o|para a"
PEDE = r"\b(curt[ea]|coment[ea]|compartilh[ea]|segu[ea] o canal|segue|se inscrev\w+|manda (esse|este|isso))\b"
NATAL = r"noe[ln]|noéis|natal|duende|\brenas?\b|tren[oó]|guizo|gorro|presente|polo norte|chaminé|boneco de neve|krampus|ceia|panetone|amigo secreto|bolinhas? da árvore|árvore de natal"
LIGA = ["por isso", "por causa disso", "então", "aí", "mas", "só que", "até que"]


def duracao(sb):
    """Segundos de voz, medidos em 19 roteiros (+16% a +19%). Erro máximo: 2,6 s no Antonio, 1,0 s na Francisca."""
    t = " ".join((c.get("fala") or "").strip() for c in sb.get("cenas") or [])
    pal, pontos, virg = len(t.split()), len(re.findall(r"[.!?…]+(?=\s|$)", t)), len(re.findall(r"[,:;]", t))
    if "Francisca" in str(sb.get("voz") or ""):
        return pal * .23 + pontos * .57
    return pal * .17 + pontos * 1.18 + virg * .4


def historia(sb):
    """Avisos de história e de variedade de lugares. Nunca impedem o render."""
    av, cenas, pers = [], sb.get("cenas") or [], sb.get("personagens") or {}
    if not cenas:
        return av
    n, fala = len(cenas), " ".join((c.get("fala") or "").strip() for c in cenas)
    baixo, frases, total = fala.lower(), FRASES(fala), len(fala.split())
    longo, debate = total >= 230, frases[-1].endswith("?") and bool(re.search(r"\bvocê\b|, ou ", frases[-1].lower()))

    # ---- lugares
    lug = [c.get("cenario") or "cidade" for c in cenas]
    cont = Counter(x for x in lug if x != "vazio")
    if cont:
        anc, q = cont.most_common(1)[0]
        lista = ", ".join(f"{k} {v}" for k, v in cont.most_common())
        teto = 5 if longo else 4
        if len(cont) < 3:
            av.append(f"lugares: só {len(cont)} ({lista}). Use 3 ou 4: um lugar-âncora e dois ou três de apoio.")
        elif len(cont) > teto:
            av.append(f"lugares: {len(cont)} ({lista}). Passou de {teto}, vira passeio e confunde.")
        if len(cont) > 1 and not .35 <= q / n <= .67:
            av.append(f"lugar-âncora: {anc} tem {100 * q // n}% das cenas. O bom é entre 40% e 60% (até dois terços se a tensão pede).")
        if lug[0] != anc:
            av.append(f"cena 1 é em {lug[0]}, mas o lugar principal é {anc}. A regra tem que nascer no lugar dela.")
        casa = sum(v for k, v in cont.items() if k in CASA)
        if casa / n > .30 and not sb.get("casa_ancora"):
            av.append(f'casa de novo: {casa} de {n} cenas (teto: {int(n * .3)}). Se a virada for a própria casa, ponha "casa_ancora": true na raiz.')
        trio = sorted(TRIO & set(cont))
        if len(trio) > 1 and not sb.get("casa_ancora"):
            av.append(f"{' e '.join(trio)} no mesmo vídeo: são os três lugares mais gastos do canal. Fique com um.")
        if cont["praca"] + cont["cidade"] > 2 and anc not in ("praca", "cidade"):
            av.append(f"praca + cidade somam {cont['praca'] + cont['cidade']} cenas. Teto: 2.")
        seg = i0 = 1
        for i in range(1, n):
            seg = seg + 1 if lug[i] == lug[i - 1] else 1
            if seg == 9:
                av.append(f"cenas {i - 7} a {i + 1}: 9 seguidas em {lug[i]}. Corte pra outro lugar no meio (quem espera, o que ela pode perder).")
    if n >= 8 and sum(c.get("hora") == "noite" for c in cenas) == n:
        av.append("todas as cenas são de noite. Ponha uma de dia, tarde ou amanhecer: o escuro volta mais forte.")

    # ---- câmera
    plano = [(c.get("camera") or {}).get("plano") or "medio" for c in cenas]
    comum = sum(p in ("medio", "perto", "dupla") for p in plano)
    if n >= 8 and comum / n > .67:
        av.append(f"câmera: {100 * comum // n}% das cenas em medio, perto ou dupla. Use também aberto, baixo, alto, costas, ombro e close de objeto.")

    # ---- regra e final
    regra = re.sub(r"(?i)^nessa cidade,?\s*", "", frases[0])
    nucleo = re.split(r"[.!?;:]|,?\s+(?:porque|senão|se não)\b|,\s+(?:e|mas|se)\s", regra, maxsplit=1)[0]
    if len(nucleo.split()) > 8:
        av.append(f"a regra tem {len(nucleo.split())} palavras (\"{nucleo}\"). Corte pra 8 ou menos.")
    fim = frases[-1]
    if re.search(PEDE, fim.lower()):
        av.append(f"o vídeo termina pedindo coisa (\"{fim}\"). Isso apaga a virada: ponha na descrição.")
    elif len(fim.split()) > (10 if debate else 8):
        av.append(f"a última frase tem {len(fim.split())} palavras (\"{fim}\"). A virada cabe em 8.")

    # ---- texto
    for rx, porque in CANSOU:
        m = re.search(rx, baixo)
        if m:
            av.append(f'já cansou: "{m.group(0).strip()}": {porque}.')
    for m in sorted({m.group(0) for m in re.finditer(rf"\b(?:{ESCRITO})\b", baixo)}):
        av.append(f'"{m}" é língua escrita. Leia em voz alta e troque (estava = tava, para o = pro, havia = tinha).')
    for lig in LIGA:
        k = len(re.findall(rf"(?:^|[.!?…,]\s*){lig}\b", baixo))
        if k > 2:
            av.append(f'"{lig}" liga {k} frases. No máximo duas vezes.')
    compridas = [p.strip() for p in re.split(r"[,:;.!?…]+", fala) if len(p.split()) > 12]
    if compridas:
        av.append(f'{len(compridas)} trecho(s) com mais de 12 palavras sem vírgula nem ponto. Ex.: "{compridas[0]}"')
    seg_voz = duracao(sb)
    if not longo and seg_voz > 48:
        av.append(f"a voz deve dar uns {seg_voz:.0f} s (o curto vai até 45). Corte palavras e troque ponto final por vírgula: na voz do Antonio cada ponto custa 1,2 s, e a vírgula, 0,4 s.")
    if min(len(f.split()) for f in frases) > 4:
        av.append("nenhuma frase curta. Uma de até 4 palavras (\"Dentro do prédio.\") é o que dá o susto na voz.")
    if fala.count("...") + fala.count("…") > 2:
        av.append(f'"..." aparece {fala.count("...") + fala.count("…")} vezes. No máximo duas, senão a voz se arrasta.')
    if not re.search(NATAL, baixo):
        av.append("a narração não cita nada de Natal. Tirando ele, a história desmonta? Se não, reescreva.")
    if not longo and not 95 <= total <= 150:
        av.append(f"{total} palavras: o curto pede de 110 a 130 no Antonio, até 145 na Francisca (o longo, de 280 a 380).")
    if not longo and not 14 <= n <= 21:
        av.append(f"{n} cenas: o curto pede de 15 a 20.")

    # ---- gente
    sem = lambda w: "".join(ch for ch in unicodedata.normalize("NFKD", w.lower()) if ch.isalpha())
    ditos = {sem(w) for w in re.findall(r"\w+", fala)}
    gente = [k for k, p in pers.items() if p.get("tipo", "pessoa") == "pessoa" and sem(k) in ditos]
    if gente and all(pers[k].get("idade") == "crianca" for k in gente):
        av.append("todo mundo com nome é criança. O protagonista foi criança nos 16 primeiros: ponha alguém com profissão, ou uma pessoa idosa.")
    return av


if __name__ == "__main__":
    import sys, json
    sys.stdout.reconfigure(encoding="utf-8")
    for f in sys.argv[1:]:
        sb = json.load(open(f, encoding="utf-8-sig")); a = historia(sb)
        print(f"## {f.split('/')[-1]}: {len(a)}"); [print("  aviso:", x) for x in a]


# ---------------------------------------------------------------- entre vídeos
def historico():
    try:
        return json.loads(HIST.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return []


def resumo(sb):
    lug = [c.get("cenario") or "cidade" for c in sb.get("cenas") or []]
    lug = [x for x in lug if x != "vazio"]
    if not lug:
        return None
    n = Counter(lug)
    return {"titulo": sb.get("titulo", ""), "ancora": n.most_common(1)[0][0], "final": lug[-1], "lugares": list(n), "emocao": sb.get("emocao", ""), "estrutura": sb.get("estrutura", "")}


def entre_videos(sb):
    """Compara com os últimos vídeos feitos: lugar principal, lugar final, emoção e estrutura não se repetem."""
    r, av, eq = resumo(sb), [], lambda x: MESMO.get(x, x)
    if not r:
        return av
    todos = historico()
    i = next((i for i, x in enumerate(todos) if x.get("titulo") == r["titulo"]), len(todos))   # refazendo um vídeo antigo: compara com os de antes dele
    h = todos[:i]
    for q, x in enumerate(reversed(h[-3:]), 1):
        if eq(x["ancora"]) == eq(r["ancora"]):
            av.append(f'o lugar principal ({r["ancora"]}) é o mesmo de "{x["titulo"]}", {q} vídeo(s) atrás. Espere 3 pra repetir.')
            break
    if h and eq(h[-1]["final"]) == eq(r["final"]):
        av.append(f'o vídeo anterior ("{h[-1]["titulo"]}") também termina em {r["final"]}. Termine em outro lugar.')
    if r["emocao"] not in EMOCOES:
        av.append('ponha "emocao" na raiz: medo, misterio ou ternura. É o que evita dois vídeos iguais seguidos.')
    elif h and h[-1].get("emocao") == r["emocao"]:
        av.append(f'o vídeo anterior também era de {r["emocao"]}. Alterne.')
    if r["estrutura"] and h and h[-1].get("estrutura") == r["estrutura"]:
        av.append(f'mesma estrutura ({r["estrutura"]}) do vídeo anterior. Use outra das seis.')
    return av


def registrar(sb):
    """Depois do MP4 pronto: guarda (ou atualiza) a linha deste vídeo."""
    r = resumo(sb)
    if not r or not r["titulo"]:
        return
    h = historico()
    i = next((i for i, x in enumerate(h) if x.get("titulo") == r["titulo"]), None)
    if i is None:
        h.append(r)
    else:
        h[i] = r
    HIST.write_text("[\n" + ",\n".join("  " + json.dumps(x, ensure_ascii=False) for x in h) + "\n]\n", encoding="utf-8")
