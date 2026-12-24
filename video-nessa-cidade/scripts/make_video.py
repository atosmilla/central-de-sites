#!/usr/bin/env python3
"""Transforma um storyboard JSON em um Short 9:16 (animação em blocos + narração + legenda + trilha).

  python make_video.py historia.json --checar    # só confere roteiro e ritmo (sem render, instantâneo)
  python make_video.py historia.json --previa    # narração + folha com 1 quadro por cena (segundos)
  python make_video.py historia.json --previa --cena 3   # 12 quadros seguidos da cena 3 (movimento)
  python make_video.py historia.json --fisica    # confere se alguém atravessa alguém ou anda de costas
  python make_video.py historia.json             # MP4 final, 1080x1920, 30 fps

Na primeira execução cria um venv em ~/.claude/skills-env/video-nessa-cidade e instala o que falta.
"""
import argparse, asyncio, base64, difflib, hashlib, json, os, re, subprocess, sys, unicodedata, wave
from pathlib import Path

ENV = Path.home() / ".claude" / "skills-env" / "video-nessa-cidade"
DEPS = ["edge-tts", "playwright", "imageio-ffmpeg", "numpy"]


def bootstrap():
    try:
        import edge_tts, playwright, imageio_ffmpeg, numpy  # noqa: F401
        return
    except ImportError:
        pass
    py = ENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    if os.environ.get("_NESSA_CIDADE_VENV"):
        sys.exit(f"Dependências ausentes mesmo dentro do venv. Apague {ENV} e rode de novo.")
    if not py.exists():
        print(f"Primeira vez: criando ambiente em {ENV} ...", flush=True)
        subprocess.check_call([sys.executable, "-m", "venv", str(ENV)])
    probe = subprocess.call([str(py), "-c", "import edge_tts, playwright, imageio_ffmpeg, numpy"],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if probe:
        subprocess.check_call([str(py), "-m", "pip", "install", "-q", *DEPS])
    env = dict(os.environ, _NESSA_CIDADE_VENV="1")
    sys.exit(subprocess.call([str(py), __file__, *sys.argv[1:]], env=env))


ASSETS = Path(__file__).resolve().parent.parent / "assets"
SR = 44100


def norm(w):
    w = unicodedata.normalize("NFKD", w.lower())
    return "".join(c for c in w if c.isalnum())


# o que a narração cita e o motor tem pronto: (palavras, formas/acessórios que mostram, cenários que já mostram)
CITADOS = [
    (r"pizzas?|fatias?", {"pizza"}, set()), (r"fogueiras?|fogo", {"fogueira"}, set()),
    (r"rel[oó]gios?", {"relogio"}, {"sala", "escola"}), (r"cartas?|envelopes?", {"carta"}, set()),
    (r"espelhos?", {"espelho"}, set()), (r"bolos?", {"bolo"}, set()), (r"presentes?", {"presente"}, set()),
    (r"velas?", {"vela", "bolo"}, set()), (r"nuve(m|ns)", {"nuvem"}, set()), (r"celular(es)?", {"celular"}, set()),
    (r"livros?", {"livro"}, set()), (r"bilhetes?|papel", {"papel", "carta"}, set()), (r"fonte", {"fonte"}, {"praca"}),
    (r"cadeiras?", {"cadeira"}, {"sala", "escola"}),
]
LOCO = {"andar", "andar_costas", "correr", "fugir"}


CARAS = {"neutro", "feliz", "rindo", "sorriso_mau", "medo", "choque", "triste", "chorando", "bravo", "confuso", "desconfiado", "sono", "vazio"}


def direcao(sb):
    """Avisos de direção: coisa citada que não aparece, gente correndo sem sair do lugar, sono fora da cama."""
    av, pers = [], sb.get("personagens", {})
    for i, c in enumerate(sb.get("cenas") or [], 1):
        fala, atores = (c.get("fala") or "").lower(), c.get("atores") or []
        tem = {o.get("forma") for o in c.get("objetos") or []}
        for a in atores:
            for k in ("cara", "cara_depois"):
                if a.get(k) and a[k] not in CARAS:
                    av.append(f'cena {i}: cara "{a[k]}" não existe, o rosto sai neutro. Use: {", ".join(sorted(CARAS))}.')
            tem |= set(pers.get(a.get("quem"), {}).get("acessorios", []))
            s = a.get("segura")
            tem.add(s.get("forma") if isinstance(s, dict) else s)
            if a.get("acao") in LOCO:
                p, q = a.get("pos") or [0, 0], a.get("ate") or a.get("pos") or [0, 0]
                if ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** .5 < .6:
                    av.append(f'cena {i}: "{a.get("quem")}" vai {a["acao"]} sem sair do lugar (o motor faz ele rodar em círculo). Dê um "ate" a 4 m ou mais.')
        for m in (lambda x: x if isinstance(x, list) else [x])(c.get("multidao") or []):
            tem |= set((m.get("uniforme") or {}).get("acessorios", []))
        for rx, formas, cens in CITADOS:
            m = re.search(rf"\b({rx})\b", fala)
            if m and not (formas & tem) and c.get("cenario") not in cens:
                av.append(f'cena {i}: a voz fala "{m.group(1)}" e isso não está na cena. Existe pronto: {", ".join(sorted(formas))}.')
        if re.search(r"\b(dorm\w+|acord(a|ou|ava)|cama|sono)\b", fala) and c.get("cenario") != "quarto" and any(a.get("acao") in ("deitar", "dormir") for a in atores):
            av.append(f"cena {i}: alguém dormindo fora do quarto. No cenario quarto ele deita na cama sozinho.")
    return av


def checar(sb):
    """Lint de ritmo. Erros impedem o render; avisos são para o autor julgar."""
    erros, avisos = [], []
    cenas = sb.get("cenas") or []
    if not cenas:
        erros.append('o storyboard não tem "cenas"')
    total = 0
    for i, c in enumerate(cenas, 1):
        n = len((c.get("fala") or "").split())
        total += n
        if n == 0:
            erros.append(f'cena {i}: sem "fala" (toda cena precisa de um trecho da narração)')
        elif n > 14:
            avisos.append(f"cena {i}: {n} palavras (~{n/3:.1f}s no mesmo plano). Divida em duas cenas.")
    if cenas:
        first = (cenas[0].get("fala") or "").strip()
        if not re.match(r"(?i)^(n[ae]ss[ae]|nest[ae])\b", first):
            avisos.append('a narração não abre com "Nessa cidade / Nesse mundo". Ok se foi de propósito.')
        if len(cenas) < total / 11:
            avisos.append(f"só {len(cenas)} cenas para {total} palavras. O formato pede um corte a cada ~6-9 palavras.")
    for i, c in enumerate(cenas, 1):
        for x in c.get("sfx") or []:
            nome = x if isinstance(x, str) else (x or {}).get("nome")
            if nome not in SFX_NOMES:
                erros.append(f'cena {i}: sfx "{nome}" não existe. Use: {", ".join(SFX_NOMES)}.')
    if cenas and sb.get("gancho", True):
        n1 = len((cenas[0].get("fala") or "").split())
        if n1 > 7:
            avisos.append(f"gancho: a cena 1 tem {n1} palavras (~{n1/3.1:.1f}s). Mostre o absurdo já na cena 1 e corte antes de 2 s (até 6-7 palavras).")
        acc, k = 0, 0
        for c in cenas:
            if acc >= 9:
                break
            acc += len((c.get("fala") or "").split()); k += 1
        if k < 2 and not cenas[0].get("cortes"):
            avisos.append("gancho: os 3 primeiros segundos ficam numa cena só. Divida a 1a frase em 2 cenas (lugares ou planos diferentes).")
    avisos += direcao(sb)
    print(f"{total} palavras, {len(cenas)} cenas, duração estimada ~{total/3.1:.0f}s")
    for a in avisos:
        print("  aviso:", a)
    for e in erros:
        print("  ERRO:", e)
    return not erros


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def decode(path):
    import numpy as np
    raw = subprocess.run([ffmpeg(), "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


async def _tts(text, voz, vel, tom, mp3):
    import edge_tts
    words = []
    com = edge_tts.Communicate(text, voz, rate=vel, pitch=tom, boundary="WordBoundary")
    with open(mp3, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                t0 = ch["offset"] / 1e7
                words.append([ch["text"], t0, t0 + ch["duration"] / 1e7])
    return words


def narrar(sb, work):
    voz = sb.get("voz", "pt-BR-AntonioNeural")
    vel = sb.get("velocidade", "+18%")
    tom = sb.get("tom", "+0Hz")
    text = " ".join(c["fala"].strip() for c in sb["cenas"])
    key = hashlib.sha1(f"{voz}|{vel}|{tom}|{text}".encode()).hexdigest()[:12]
    mp3, meta = work / f"voz-{key}.mp3", work / f"voz-{key}.json"
    if meta.exists() and mp3.exists():
        return mp3, json.loads(meta.read_text(encoding="utf-8"))
    for tentativa in range(3):
        try:
            words = asyncio.run(_tts(text, voz, vel, tom, mp3))
            if words:
                break
        except Exception as e:  # rede instável: tenta de novo
            if tentativa == 2:
                sys.exit(f"Falha na voz (edge-tts precisa de internet): {e}")
    else:
        sys.exit("A voz não devolveu os tempos das palavras. Confira o nome da voz.")
    meta.write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
    return mp3, words


def alinhar(sb, words, dur_audio):
    """Casa cada palavra escrita com o tempo em que a voz a diz; devolve cenas com t0/t1 e as legendas."""
    toks = []  # (palavra escrita, índice da cena)
    for i, c in enumerate(sb["cenas"]):
        toks += [(w, i) for w in c["fala"].split()]
    a = [norm(w) for w, _ in toks]
    b = [norm(w[0]) for w in words]
    times = [None] * len(toks)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for j in range(blk.size):
            times[blk.a + j] = (words[blk.b + j][1], words[blk.b + j][2])
    j = 0
    while j < len(times):  # interpola o que a voz tokenizou diferente (números, hífens...)
        if times[j] is None:
            e = j
            while e < len(times) and times[e] is None:
                e += 1
            lo = times[j - 1][1] if j else 0.0
            hi = times[e][0] if e < len(times) else dur_audio
            step = (hi - lo) / (e - j)
            for q in range(j, e):
                times[q] = (lo + (q - j) * step, lo + (q - j + 1) * step)
            j = e
        j += 1
    cauda = sb.get("cauda", 1.6 if sb.get("cta") else 0.7)   # com pedido de inscrição, um respiro pra dar tempo de ler
    fim = times[-1][1] + cauda
    starts = []
    for i in range(len(sb["cenas"])):
        first = next(k for k, (_, ci) in enumerate(toks) if ci == i)
        starts.append(0.0 if i == 0 else max(0.0, times[first][0] - 0.07))
    for i, c in enumerate(sb["cenas"]):
        c["t0"] = starts[i]
        c["t1"] = starts[i + 1] if i + 1 < len(starts) else fim
        c["_palavras"] = [[norm(w), times[k][0]] for k, (w, ci) in enumerate(toks) if ci == i]
    caps, cur = [], []
    def fecha():
        if cur:
            txt = " ".join(toks[k][0] for k in cur)
            txt = re.sub(r'[.,;:"“”()…—–]', "", txt).strip()
            if txt:
                caps.append({"txt": txt, "t0": times[cur[0]][0], "t1": times[cur[-1]][1], "cena": toks[cur[0]][1]})
            cur.clear()
    for k, (w, ci) in enumerate(toks):
        if cur and (ci != toks[cur[0]][1] or len(cur) >= 3 or len(" ".join(toks[q][0] for q in cur + [k])) > 16):
            fecha()
        cur.append(k)
        if re.search(r"[.,;:!?…]$", w):
            fecha()
    fecha()
    for p, q in zip(caps, caps[1:]):  # sem piscar entre blocos colados
        if q["t0"] - p["t1"] < 0.35:
            p["t1"] = q["t0"]
    if caps:
        caps[-1]["t1"] = fim
    return fim, caps


VARIA_GANCHO = [{}, {"z": 1.55, "l": 18}, {"z": .82, "l": -24}, {"z": 1.3, "l": -8}]
VARIA_PERTO = [{}, {"z": .6, "l": 18}, {"z": 1.1, "l": -22}, {"z": .78, "l": -8}]   # plano já fechado: o corte abre, não fecha mais


def planejar_cortes(sb):
    """Cortes rápidos dentro da cena. Com "cortes" na cena, usa o que o autor pediu. Com o gancho ligado
    (padrão), as cenas dos 3 primeiros segundos trocam de enquadramento a cada ~0,8 s, com soco de câmera."""
    gancho = sb.get("gancho", True)
    sb["_gancho"] = bool(gancho)
    for c in sb["cenas"]:
        base, dur, lst = dict(c.get("camera") or {}), c["t1"] - c["t0"], c.get("cortes")
        sub = []
        if lst:
            for j, q in enumerate(lst):
                q = q if isinstance(q, dict) else {"plano": q}
                sub.append([float(q.get("em", j * dur / len(lst))), {**base, **{k: v for k, v in q.items() if k != "em"}}])
        elif gancho and c["t0"] < 2.6 and dur > 1.2:
            zona = min(dur, 3.2 - c["t0"])
            n = max(1, round(zona / .8))
            if n > 1:
                gira = base.get("plano") not in ("costas", "ombro", "pulso") and not (isinstance(base.get("alvo"), list) and base.get("plano") == "aberto")
                for j in range(n):
                    v, cam = (VARIA_PERTO if base.get("plano") in ("perto", "rosto", "pulso", "pes") else VARIA_GANCHO)[j % 4], dict(base, mov="soco")
                    if v:
                        cam["zoom"] = round((base.get("zoom") or 1) * v["z"], 3)
                        if gira:
                            cam["lado"] = (base.get("lado") or 0) + v["l"]
                    sub.append([j * zona / n, cam])
                if dur - zona > .5:
                    sub.append([zona, base])
        if sub:
            sub.sort(key=lambda x: x[0])
            sub[0][0] = 0.0
            c["_cortes"] = sub


# ---------------------------------------------------------------- áudio
def nota(f, dur, np, ataque=0.02, queda=None, harm=(1, .35, .12)):
    t = np.arange(int(dur * SR)) / SR
    x = sum(h * np.sin(2 * np.pi * f * (i + 1) * t) for i, h in enumerate(harm))
    env = np.minimum(t / ataque, 1) * (np.exp(-t / queda) if queda else np.minimum((dur - t) / (dur * .3), 1))
    return (x * env).astype(np.float32)


def add(buf, x, t):
    i = int(t * SR)
    if i >= len(buf):
        return
    n = min(len(x), len(buf) - i)
    buf[i:i + n] += x[:n]


def trilha(clima, dur, np):
    buf = np.zeros(int(dur * SR), np.float32)
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    prog = {
        "misterio": ([[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 58], [40, 47, 52, 56]], 4.0, [69, 72, 76, 71, 74, 68], 1.0),
        "terror": ([[33, 39, 45], [32, 38, 44], [34, 40, 46], [31, 37, 43]], 5.0, [81, 80, 87], 2.5),
        "emocional": ([[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]], 3.6, [72, 76, 79, 76, 74, 71], .6),
        "leve": ([[48, 55, 60, 64], [43, 50, 55, 59], [45, 52, 57, 60], [41, 48, 53, 57]], 2.4, [72, 74, 76, 79, 76, 74], .4),
    }
    acordes, passo, mel, cada = prog[clima]
    t, i = 0.0, 0
    while t < dur:
        for m in acordes[i % len(acordes)]:
            add(buf, nota(hz(m), passo + .6, np, ataque=passo * .25, harm=(1, .2)) * .05, t)
        t += passo
        i += 1
    t, i = .5, 0
    while t < dur:
        add(buf, nota(hz(mel[i % len(mel)]), 1.8, np, ataque=.005, queda=.45) * .055, t)
        t += cada
        i += 1
    return buf


SFX_NOMES = ["boom", "whoosh", "swish", "impacto", "pop", "boing", "riser", "arranhao", "ding", "tictac", "zap", "glitch",
             "suspense", "batida", "susto", "sino"]


def sfx(nome, np, var=0):
    r = np.random.default_rng(3 + var)
    def t(d): return np.arange(int(d * SR)) / SR
    if nome == "boom":
        x = t(1.6); return ((np.sin(2 * np.pi * (38 + 50 * np.exp(-x * 8)) * x) * np.exp(-x * 2.6)) * .75).astype(np.float32)
    if nome == "whoosh":
        x = t(.55); n = np.convolve(r.standard_normal(len(x)), np.ones(24) / 24, "same")
        return (n * np.sin(np.pi * x / .55) ** 2 * .9).astype(np.float32)
    if nome == "suspense":
        x = t(2.2); f = 110 + 330 * (x / 2.2) ** 2
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * (x / 2.2) ** 2 * .22).astype(np.float32)
    if nome == "batida":
        b = np.zeros(int(2.4 * SR), np.float32)
        for s in (0, .28, 1.1, 1.38):
            x = t(.35); add(b, (np.sin(2 * np.pi * 55 * x) * np.exp(-x * 14) * .8).astype(np.float32), s)
        return b
    if nome == "susto":
        x = t(1.3); y = sum(np.sin(2 * np.pi * f * x) for f in (415, 440, 587, 622, 932))
        return (y * np.exp(-x * 3.2) * np.minimum(x / .01, 1) * .11).astype(np.float32)
    if nome == "sino":
        x = t(2.5); y = sum(a * np.sin(2 * np.pi * f * x) for f, a in ((523, 1), (1046, .5), (1570, .25)))
        return (y * np.exp(-x * 2) * .16).astype(np.float32)
    if nome == "swish":      # whoosh curto, pros cortes (var muda o timbre pra não ficar repetitivo)
        d = .32; x = t(d); n = np.convolve(r.standard_normal(len(x)), np.ones(10 + var % 4 * 6) / (10 + var % 4 * 6), "same")
        return (n * np.sin(np.pi * x / d) ** 3 * 1.1).astype(np.float32)
    if nome == "impacto":    # pancada seca: grave + estalo
        x = t(.7); g = np.sin(2 * np.pi * (45 + 120 * np.exp(-x * 30)) * x) * np.exp(-x * 7)
        n = r.standard_normal(len(x)) * np.exp(-x * 40) * .5
        return ((g + n) * .9).astype(np.float32)
    if nome == "pop":
        x = t(.12); f = 900 * np.exp(-x * 22) + 180
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 30) * .8).astype(np.float32)
    if nome == "boing":
        x = t(.7); f = 180 + 120 * x / .7 + 60 * np.sin(2 * np.pi * 14 * x) * np.exp(-x * 3)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 4) * .6).astype(np.float32)
    if nome == "riser":      # subida que cria expectativa (termina 2,5 s depois)
        x = t(2.5); f = 180 + 1100 * (x / 2.5) ** 2; n = np.convolve(r.standard_normal(len(x)), np.ones(6) / 6, "same")
        return ((np.sin(2 * np.pi * np.cumsum(f) / SR) * .5 + n * .5) * (x / 2.5) ** 2.5 * .45).astype(np.float32)
    if nome == "arranhao":   # disco riscado: o clássico do "pera aí..."
        x = t(.5); f = 300 + 1500 * np.abs(np.sin(2 * np.pi * 3 * x)); n = r.standard_normal(len(x))
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * .4 + np.convolve(n, np.ones(5) / 5, "same") * .6
        return (y * np.minimum(x / .01, 1) * np.minimum((.5 - x) / .08, 1) * .6).astype(np.float32)
    if nome == "ding":
        x = t(1.0); y = np.sin(2 * np.pi * 1318 * x) + .4 * np.sin(2 * np.pi * 2637 * x)
        return (y * np.exp(-x * 4) * .3).astype(np.float32)
    if nome == "tictac":
        b = np.zeros(int(2.0 * SR), np.float32)
        for j in range(4):
            x = t(.04); add(b, (np.sin(2 * np.pi * (2400 if j % 2 else 1800) * x) * np.exp(-x * 120) * .5).astype(np.float32), j * .5)
        return b
    if nome == "zap":
        x = t(.28); f = 1600 * np.exp(-x * 9) + 90
        return (np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-x * 7) * .22).astype(np.float32)
    if nome == "glitch":
        x = t(.45); n = np.round(r.standard_normal(len(x)) * 3) / 3; gate = (np.floor(x * 40) % 3 != 1)
        return (n * gate * np.exp(-x * 4) * .3).astype(np.float32)
    raise SystemExit(f'sfx "{nome}" não existe (use: {", ".join(SFX_NOMES)})')


def mixar(sb, mp3, fim, work, base):
    import numpy as np
    n = int(fim * SR)
    mix = np.zeros(n, np.float32)
    voz = decode(mp3)
    voz *= .89 / max(float(np.abs(voz).max()), 1e-6)
    add(mix, voz, 0)
    m = sb.get("musica", "misterio")
    if m and m != "nenhuma":
        if m in ("misterio", "terror", "emocional", "leve"):
            bg = trilha(m, fim, np)
        else:
            p = Path(m) if Path(m).is_absolute() else base / m
            if not p.exists():
                sys.exit(f'musica "{m}": não é um clima embutido nem um arquivo que existe')
            bg = decode(p)
            bg = np.tile(bg, n // len(bg) + 1)[:n] * .12
        bg *= sb.get("volume_musica", 1.0)
        f = min(int(.8 * SR), n // 4)
        bg[:f] *= np.linspace(0, 1, f); bg[-f:] *= np.linspace(1, 0, f)
        mix += bg[:n]
    def toca(nome, t, vol, var=0):
        add(mix, sfx(nome, np, var) * vol, max(0.0, t))
    no_corte = set()              # cenas que já têm som no instante do corte
    for i, c in enumerate(sb["cenas"]):
        for x in c.get("sfx") or []:
            q = {"nome": x} if isinstance(x, str) else x
            t = c["t0"]
            if q.get("palavra"):
                alvo = norm(q["palavra"])
                hit = next((tw for w, tw in c.get("_palavras", []) if w == alvo or w.startswith(alvo)), None)
                if hit is None:
                    print(f'  aviso: cena {i+1}: sfx na palavra "{q["palavra"]}", que não está na fala dessa cena (toquei no começo da cena)')
                t = hit if hit is not None else t
            elif "em" in q:
                t += float(q["em"])
            else:
                no_corte.add(i)
            toca(q["nome"], t, .5 * float(q.get("vol", 1)))
    if sb.get("sfx_auto", True):  # um "fuuu" em cada corte e um som pros efeitos de tela
        for i, c in enumerate(sb["cenas"]):
            if i and i not in no_corte:
                toca("swish", c["t0"] - .13, .3, i)
            for j, (em, _) in enumerate(c.get("_cortes", [])[1:], 1):
                toca("swish", c["t0"] + em - .13, .26, i * 7 + j)
            ef = {"flash": "impacto", "tremer": "impacto", "glitch": "glitch"}.get(c.get("efeito"))
            if ef and i not in no_corte:
                toca(ef, c["t0"], .45)
    if sb.get("_gancho") and 0 not in no_corte:
        toca("impacto", 0.0, .5)   # primeiro quadro já com pancada
    mix = np.clip(mix, -.99, .99)
    wav = work / "mix.wav"
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())
    return wav


# ---------------------------------------------------------------- render
def abrir_pagina(p, w, h):
    erro = None
    for canal in ("msedge", "chrome", None):
        try:
            br = p.chromium.launch(channel=canal, args=["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader", "--use-angle=default"])
            break
        except Exception as e:
            erro = e
    else:
        sys.exit(f"Não achei Edge nem Chrome para renderizar: {erro}")
    pg = br.new_page(viewport={"width": 540, "height": 960})
    font = base64.b64encode((ASSETS / "lilita-one.woff2").read_bytes()).decode()
    pg.set_content("<!DOCTYPE html><style>@font-face{font-family:Lilita;src:url(data:font/woff2;base64,"
                   + font + ") format('woff2')}</style><body>")
    pg.add_script_tag(path=str(ASSETS / "three.min.js"))
    pg.add_script_tag(path=str(ASSETS / "engine.js"))
    return br, pg


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("storyboard", type=Path)
    ap.add_argument("--checar", action="store_true", help="só valida roteiro e ritmo")
    ap.add_argument("--previa", action="store_true", help="gera a folha de quadros, sem renderizar o vídeo")
    ap.add_argument("--grande", action="store_true", help="com --previa: 3 cenas por folha, em tamanho maior (pra olhar detalhes)")
    ap.add_argument("--cena", type=int, metavar="N", help="com --previa: 12 quadros seguidos só da cena N (pra conferir movimento: corrida, andar, fogo)")
    ap.add_argument("--fisica", action="store_true", help="confere a física de todas as cenas (gente atravessando gente, andando de costas) sem renderizar")
    ap.add_argument("--out", type=Path, help="caminho do MP4 (padrão: ao lado do JSON)")
    ap.add_argument("--fps", type=int, default=30)
    args = ap.parse_args()
    for s in (sys.stdout, sys.stderr):
        s.reconfigure(encoding="utf-8", errors="replace")
    sb = json.loads(args.storyboard.read_text(encoding="utf-8-sig"))
    if args.checar:
        sys.exit(0 if checar(sb) else 1)
    bootstrap()
    if not checar(sb):
        sys.exit(1)
    from playwright.sync_api import sync_playwright
    import tempfile
    base = args.storyboard.resolve().parent
    nome = args.storyboard.stem
    work = Path(tempfile.gettempdir()) / "nessa-cidade" / nome
    work.mkdir(parents=True, exist_ok=True)

    mp3, words = narrar(sb, work)
    dur_voz = len(decode(mp3)) / SR
    fim, caps = alinhar(sb, words, dur_voz)
    planejar_cortes(sb)
    print(f"narração: {dur_voz:.1f}s  |  vídeo: {fim:.1f}s  |  {len(caps)} legendas")
    for i, c in enumerate(sb["cenas"], 1):
        print(f"  {i:2d}  {c['t0']:6.2f}-{c['t1']:6.2f}  ({c['t1']-c['t0']:4.1f}s)  {c['fala']}")

    W, H = (540, 960) if args.previa or args.fisica else (1080, 1920)
    with sync_playwright() as p:
        br, pg = abrir_pagina(p, W, H)
        try:
            pg.evaluate("([s,c,w,h]) => init(s,c,w,h)", [sb, caps, W, H])
        except Exception as e:
            sys.exit(f"Erro no storyboard: {str(e).splitlines()[0]}")
        if args.fisica:
            prob = pg.evaluate("() => auditar()")
            br.close()
            for x in prob:
                print("  física:", x)
            print("física ok: ninguém atravessa ninguém" if not prob else f"{len(prob)} problema(s) de física")
            sys.exit(1 if prob else 0)
        if args.previa:
            tempos = []
            for i, c in enumerate(sb["cenas"]):
                mine = [q for q in caps if q["cena"] == i]
                mid = c["t0"] + (c["t1"] - c["t0"]) * .62
                tempos.append(mid if not mine else min(mid, mine[-1]["t1"] - .05))
            if args.cena:
                if not 1 <= args.cena <= len(sb["cenas"]):
                    sys.exit(f"--cena vai de 1 a {len(sb['cenas'])}")
                c = sb["cenas"][args.cena - 1]
                tempos = [c["t0"] + (c["t1"] - c["t0"]) * (j + .5) / 12 for j in range(12)]
                nome = f"{nome}-cena{args.cena}"
            saida = []
            n, cols, tw, th = (3, 3, 540, 960) if args.grande and not args.cena else (12, 6, 270, 480)
            for pag in range(0, len(tempos), n):
                jpg = pg.evaluate("([t, c, a, b]) => sheet(t, c, a, b)", [tempos[pag:pag + n], cols, tw, th])
                dest = base / f"{nome}-previa-{pag // n + 1}.jpg"
                dest.write_bytes(base64.b64decode(jpg))
                saida.append(dest)
            br.close()
            for d in saida:
                print(f"prévia ({n} cenas por folha, em ordem): {d}")
            return

        wav = mixar(sb, mp3, fim, work, base)
        out = (args.out or base / f"{nome}.mp4").resolve()
        out.parent.mkdir(parents=True, exist_ok=True)
        enc = subprocess.Popen([ffmpeg(), "-y", "-v", "error", "-f", "image2pipe", "-framerate", str(args.fps), "-c:v", "mjpeg", "-i", "-",
                                "-i", str(wav), "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-vf", "scale=in_range=pc:out_range=tv,format=yuv420p",
                                "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", str(out)], stdin=subprocess.PIPE)
        total = int(fim * args.fps)
        for f in range(total):
            enc.stdin.write(base64.b64decode(pg.evaluate("(t) => frameAt(t)", f / args.fps)))
            if f % (args.fps * 5) == 0:
                print(f"  render {100 * f // total}%", flush=True)
        enc.stdin.close()
        br.close()
        if enc.wait():
            sys.exit("o ffmpeg falhou ao gravar o MP4")
    print(f"pronto: {out}  ({out.stat().st_size / 1e6:.1f} MB, {fim:.1f}s)")


if __name__ == "__main__":
    main()
