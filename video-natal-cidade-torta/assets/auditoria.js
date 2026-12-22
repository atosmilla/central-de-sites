/* Verificador de física: mede a MALHA FINAL de cada cena, já posada, e diz o que entrou no quê.
 * De propósito não usa nada do resolvedor (fisica.js, que trabalha com grade de ocupação): aqui cada malha vira um ou mais
 * cascos convexos e a profundidade sai de SAT (eixos das duas caixas, cruzados, centro a centro) refinado por descida. Assim um não esconde o erro do outro.
 * window.auditar({ cena, passos }) -> { erros, avisos, cenas } */
(() => {
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const TOL = .05;                                   // encostado: até 5 cm (gente tem 2,75) é contato, não invasão

/* ---------- malha -> cascos convexos no espaço local (guardado por geometria) ---------- */
const DIRS = (() => { const d = [], n = 72, g = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y); d.push([Math.cos(i * g) * r, y, Math.sin(i * g) * r]); }
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) { const l = Math.hypot(x, y, z); d.push([x / l, y / l, z / l]); } return d; })();
function reduz(p) {                                // fica só com os vértices extremos
  if (p.length <= 60) return p; const s = new Set(), o = [];
  for (const d of DIRS) { let m = -1e9, q = 0; for (let i = 0; i < p.length; i += 3) { const v = p[i] * d[0] + p[i + 1] * d[1] + p[i + 2] * d[2]; if (v > m) { m = v; q = i; } } s.add(q); }
  for (const i of s) o.push(p[i], p[i + 1], p[i + 2]); return o; }
function fatias(g, lado) {                         // corta a malha em cubos: serve pra qualquer forma côncava
  const P = g.attributes.position, ix = g.index, n = ix ? ix.count : P.count, cel = new Map(); g.computeBoundingBox(); const b = g.boundingBox, o = [b.min.x, b.min.y, b.min.z];
  const corta = (pol, e, v, s) => { const r = []; for (let i = 0; i < pol.length; i++) { const a = pol[i], c = pol[(i + 1) % pol.length], da = (a[e] - v) * s, dc = (c[e] - v) * s; if (da >= 0) r.push(a); if (da * dc < 0) { const k = da / (da - dc); r.push([0, 1, 2].map(j => a[j] + (c[j] - a[j]) * k)); } } return r; };
  for (let i = 0; i < n; i += 3) { const tri = [0, 1, 2].map(k => { const j = ix ? ix.getX(i + k) : i + k; return [P.getX(j), P.getY(j), P.getZ(j)]; });
    const lo = [0, 1, 2].map(e => Math.floor((Math.min(tri[0][e], tri[1][e], tri[2][e]) - o[e]) / lado + 1e-6)), hi = [0, 1, 2].map(e => Math.floor((Math.max(tri[0][e], tri[1][e], tri[2][e]) - o[e]) / lado - 1e-6));
    for (let x = lo[0]; x <= Math.max(lo[0], hi[0]); x++) for (let y = lo[1]; y <= Math.max(lo[1], hi[1]); y++) for (let z = lo[2]; z <= Math.max(lo[2], hi[2]); z++) { let p = tri; const c = [x, y, z];
      for (let e = 0; e < 3 && p.length; e++) { p = corta(p, e, o[e] + c[e] * lado, 1); p = corta(p, e, o[e] + (c[e] + 1) * lado, -1); }
      if (p.length) { const k = c.join(); if (!cel.has(k)) cel.set(k, []); for (const v of p) cel.get(k).push(...v); } } }
  return [...cel.values()].map(reduz); }
const guarda = new WeakMap();
function cascos(g) {
  if (guarda.has(g)) return guarda.get(g);
  const P = g.attributes.position, tudo = Array.from(P.array), q = g.parameters || {}; let r;
  const pts = f => { const o = []; for (let i = 0; i < P.count; i++) if (f(i)) o.push(P.getX(i), P.getY(i), P.getZ(i)); return o; };
  if (g.type === 'TubeGeometry') { const ts = q.tubularSegments, rs = q.radialSegments + 1, k = Math.max(1, Math.ceil(ts / 12)); r = []; for (let a = 0; a < ts; a += k) r.push(reduz(pts(i => { const s = i / rs | 0; return s >= a && s <= a + k; }))); }
  else if (g.type === 'TorusGeometry') { const ts = q.tubularSegments, k = Math.max(1, Math.ceil(ts / 14)); r = []; for (let a = 0; a < ts; a += k) r.push(reduz(pts(i => { const s = i % (ts + 1); return s >= a && s <= a + k; }))); }
  else if (g.type === 'LatheGeometry') { const n = q.points.length, c = q.points; let conv = true, sg = 0; for (let i = 0; i < n - 2; i++) { const z = (c[i + 1].x - c[i].x) * (c[i + 2].y - c[i + 1].y) - (c[i + 1].y - c[i].y) * (c[i + 2].x - c[i + 1].x); if (Math.abs(z) < 1e-5) continue; if (sg && Math.sign(z) !== sg) conv = false; sg = Math.sign(z); }
    r = conv ? [reduz(tudo)] : []; if (!conv) for (let a = 0; a < n - 1; a++) r.push(reduz(pts(i => i % n === a || i % n === a + 1))); }
  else if (g.type === 'ExtrudeGeometry') { g.computeBoundingBox(); const s = g.boundingBox.getSize(V()); r = fatias(g, Math.max(s.x, s.y, s.z) / 9); }
  else r = [reduz(tudo)];
  guarda.set(g, r); return r; }

/* ---------- o que é sólido ---------- */
const CHAPA = new Set(['PlaneGeometry', 'CircleGeometry', 'RingGeometry', 'ShapeGeometry']);
function solido(m) {
  if (!m.isMesh || m.isInstancedMesh || m.userData.frente) return false;
  if (m.userData.solido != null) return m.userData.solido;
  if (CHAPA.has(m.geometry.type) && !m.userData.placa) return false;              // papel de parede, decalque, desenho
  const mt = Array.isArray(m.material) ? m.material[0] : m.material;
  if (mt.isMeshBasicMaterial && mt.transparent) return false;                     // rosto, cortina d'água, fumaça
  return mt.isSpriteMaterial !== true; }
function malhas(raiz, f) { const o = []; (function anda(n, vis, livre) { if (!n.visible || n.userData.solido === false || n.userData.frente) return; if (solido(n)) o.push(n); for (const c of n.children) anda(c); })(raiz); return f ? o.filter(f) : o; }
const eixos = m => { const e = m.matrixWorld.elements, r = []; for (let i = 0; i < 3; i++) { const l = Math.hypot(e[i * 4], e[i * 4 + 1], e[i * 4 + 2]) || 1; r.push([e[i * 4] / l, e[i * 4 + 1] / l, e[i * 4 + 2] / l]); } return r; };
function pecas(m, dono, rot) {                     // cascos da malha no mundo
  const e = m.matrixWorld.elements, ex = eixos(m);
  return cascos(m.geometry).map(p => { const v = new Float64Array(p.length), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9], c = [0, 0, 0], n = p.length / 3;
    for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { const x = v[i + k] = e[k] * p[i] + e[4 + k] * p[i + 1] + e[8 + k] * p[i + 2] + e[12 + k]; if (x < a[k]) a[k] = x; if (x > b[k]) b[k] = x; c[k] += x / n; }
    return { v, a, b, c, ex, m, dono, rot }; }); }

/* ---------- profundidade entre dois cascos convexos ---------- */
function sobra(A, B, x, y, z) {                    // quanto A passa de B na direção (x,y,z), e os dois vértices que mandam
  let ma = -1e9, mb = 1e9, ia = 0, ib = 0; const a = A.v, b = B.v;
  for (let i = 0; i < a.length; i += 3) { const d = a[i] * x + a[i + 1] * y + a[i + 2] * z; if (d > ma) { ma = d; ia = i; } }
  for (let i = 0; i < b.length; i += 3) { const d = b[i] * x + b[i + 1] * y + b[i + 2] * z; if (d < mb) { mb = d; ib = i; } }
  return [ma - mb, a[ia] - b[ib], a[ia + 1] - b[ib + 1], a[ia + 2] - b[ib + 2]]; }
function fundo(A, B, tol) {
  for (let k = 0; k < 3; k++) if (A.b[k] - B.a[k] <= tol || B.b[k] - A.a[k] <= tol) return 0;
  let best = 1e9, D = null, W = null; const tenta = (x, y, z) => { const l = Math.hypot(x, y, z); if (l < 1e-6) return false; x /= l; y /= l; z /= l;
    for (const s of [1, -1]) { const w = sobra(A, B, x * s, y * s, z * s); if (w[0] < best) { best = w[0]; D = [x * s, y * s, z * s]; W = w; } if (best <= tol) return true; } return false; };
  const dc = [B.c[0] - A.c[0], B.c[1] - A.c[1], B.c[2] - A.c[2]]; if (tenta(...dc) || tenta(dc[0], 0, dc[2])) return best;
  for (const e of A.ex) if (tenta(...e)) return best; for (const e of B.ex) if (tenta(...e)) return best;
  for (const p of A.ex) for (const q of B.ex) if (tenta(p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0])) return best;
  for (let i = 0, h = .5; i < 22; i++, h *= .82) {  // desce até a direção de saída mais curta
    const w = W[1] * D[0] + W[2] * D[1] + W[3] * D[2], g = [W[1] - w * D[0], W[2] - w * D[1], W[3] - w * D[2]], l = Math.hypot(...g); if (l < 1e-6) break;
    const n = [D[0] - g[0] / l * h, D[1] - g[1] / l * h, D[2] - g[2] / l * h], ln = Math.hypot(...n), r = sobra(A, B, n[0] / ln, n[1] / ln, n[2] / ln);
    if (r[0] < best) { best = r[0]; D = [n[0] / ln, n[1] / ln, n[2] / ln]; W = r; if (best <= tol) return best; } }
  return best; }

/* ---------- nomes legíveis ---------- */
function parteDe(m, rig) { for (let n = m; n; n = n.parent) { if (n.userData.naMao) return 'o que segura'; if (n === rig.eL || n === rig.eR) return 'mão/antebraço'; if (n === rig.aL || n === rig.aR) return rig.kind === 'criatura' ? 'pata' : 'braço'; if (n === rig.lL || n === rig.lR) return rig.kind === 'criatura' ? 'pata' : 'perna'; if (n === rig.head) return 'cabeça'; if (n === rig.up) return 'tronco'; } return 'corpo'; }
function nomeCenario(m, set) { let n = m; while (n.parent && n.parent !== set) n = n.parent; let nm = null; for (let q = m; q && q !== set; q = q.parent) if (q.userData.nome) nm = q.userData.nome; const b = new T.Box3().setFromObject(m), c = b.getCenter(V()), s = b.getSize(V());
  return `${nm || 'cenário'} ( ${s.x.toFixed(1)}x${s.y.toFixed(1)}x${s.z.toFixed(1)} em ${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(1)})`; }

const grupoDe = (m, set) => { let n = m; while (n.parent && n.parent !== set) n = n.parent; return n.id; };
const pisoLargo = (p, y) => p.b[1] < .13 || p.b[1] < y + .42 && p.b[0] - p.a[0] > .85 && p.b[2] - p.a[2] > .85;    // chão, calçada, tapete, degrau: quem mede isso é "pé×chão"/"objeto no ar"
const NO_AR = new Set(['flutuar', 'levado', 'surgir', 'pular', 'comemorar', 'gritar', 'correr', 'fugir', 'deitar', 'dormir', 'cair', 'sentar']);
const raio = new T.Raycaster();
const naCama = (m, d, p) => { let c = null; for (let n = m; n; n = n.parent) c = c || n.userData.cama; return c === 'coberta' || c === 'macio' && d < .16; };   // debaixo da coberta; travesseiro e colchão cedem um pouco
const fundoDe = m => { const u = m.userData; if (u._fundo == null) u._fundo = new T.Box3().setFromObject(m).min.y; return u._fundo; };
function chaoEm(x, y, z, lista, pe = 1e9) { raio.set(V(x, y, z), V(0, -1, 0)); raio.far = 30; const h = raio.intersectObjects(lista, false).find(q => q.object.userData.frente !== true && (q.point.y < pe || fundoDe(q.object) < pe));      // peça cuja parte de baixo está acima do pé (estrado da cama, assento) não é chão: o pé está embaixo dela
  return h ? h.point.y : null; }

/* saco aberto é oco: o que sai pela boca dele (cartas, presente) não está "dentro da parede" */
const boca = (s, x) => { if (s.o.forma !== 'saco' || s.o.cheio !== false) return false; const a = new T.Box3().setFromObject(s.m), b = new T.Box3().setFromObject(x.m), c = b.getCenter(V()); return c.x > a.min.x && c.x < a.max.x && c.z > a.min.z && c.z < a.max.z && b.min.y > a.min.y + (a.max.y - a.min.y) * .6; };
/* ---------- uma cena ---------- */
function auditaCena(i, passos) {
  const E = CT.interno, s = E.sb().cenas[i], L = E.build(i), dur = Math.max(.2, s.t1 - s.t0), cam = E.camera(), achados = new Map();
  const n = passos || clamp(Math.round(dur * 5), 8, 22), anda = L.atores.some(o => o.anda || o.volta), N = passos || anda ? n : Math.min(n, 10);
  const nota = (tipo, a, b, prof, t, extra) => { const k = tipo + '|' + a + '|' + (extra && extra.g || b), v = achados.get(k); if (!v || prof > v.prof) achados.set(k, { cena: i + 1, tipo, a, b, prof: +prof.toFixed(3), t: +t.toFixed(2), n: (v ? v.n : 0) + 1, ...extra, g: undefined }); else v.n++; };
  const objs = (s.objetos || []).map((o, j) => ({ o, m: L.objs ? L.objs[j] : L.g.children.filter(q => q.userData.objeto)[j], nome: `${o.forma || 'caixa'}${o.id ? ' "' + o.id + '"' : ' #' + (j + 1)}` }));
  let setP = null, piso = null, grupo = null; const conta = {};
  const nomes = L.atores.map((o, j) => o.a.quem || `figurante ${j + 1}`);
  for (let q = 0; q < N; q++) {
    const k = N === 1 ? .5 : .01 + .98 * q / (N - 1), t = k * dur;
    for (const o of L.atores) E.poseAtor(L, o, t, k); for (const f of L.anims) f(s.t0 + t, t, k); E.posCamera(L, t, k, dur);
    for (const o of L.atores) o.rig.root.visible = true; L.g.updateMatrixWorld(true); cam.updateMatrixWorld(true);
    const at = L.atores.map((o, j) => ({ o, nome: nomes[j], p: malhas(o.rig.root).flatMap(m => pecas(m, o, parteDe(m, o.rig))) }));
    const ob = objs.map(o => ({ ...o, p: malhas(o.m).flatMap(m => pecas(m, o, '')) }));
    if (!grupo) { grupo = ob.map((_, j) => j); const ac = x => grupo[x] === x ? x : ac(grupo[x]);   // peças soltas (caixa, esfera...) que o autor montou encostadas são um objeto só
      const mon = o => ['placa', 'bandeira', 'caixa', 'esfera', 'cilindro', 'cone', undefined].includes(o.forma), cx = ob.map(o => new T.Box3().setFromObject(o.m).expandByScalar(.06));
      ob.forEach((a, x) => ob.forEach((b, y) => { if (y > x && mon(a.o) && mon(b.o) && cx[x].intersectsBox(cx[y])) grupo[ac(y)] = ac(x); })); grupo = grupo.map((_, x) => ac(x)); }
    // cenário: só o que está perto de alguém em algum momento
    const R = new T.Box3(); for (const x of [...at, ...ob]) for (const p of x.p) { R.expandByPoint(V(...p.a)); R.expandByPoint(V(...p.b)); }
    if (!setP) setP = malhas(L.set).map(m => ({ m, cx: new T.Box3().setFromObject(m), el: m.matrixWorld.elements.slice(), p: null }));
    const perto = []; for (const x of setP) { if (x.el.some((v, z) => v !== x.m.matrixWorld.elements[z])) { x.el = x.m.matrixWorld.elements.slice(); x.cx.setFromObject(x.m); x.p = null; } if (!R.intersectsBox(x.cx)) continue; perto.push(...(x.p || (x.p = pecas(x.m, null, '')))); }
    const cruza = (A, B, tol, f) => { for (const a of A) for (const b of B) { const d = fundo(a, b, tol); if (d > tol) f(a, b, d); } };
    // ator x ator, ator x objeto, ator x cenário
    at.forEach((x, j) => { const o = x.o, solto = !!o.a.livre, y0 = o.rig.root.position.y;
      for (let y = j + 1; y < at.length; y++) { if (solto || at[y].o.a.livre) continue; const junta = o.naCama && at[y].o.naCama; if (junta) continue; cruza(x.p, at[y].p, TOL, (a, b, d) => nota('ator×ator', x.nome, at[y].nome, d, t, { pa: a.rot, pb: b.rot })); }
      for (const b of ob) if (!solto && !b.o.livre && !b.o.brilha) cruza(x.p, b.p, TOL, (p, r, d) => nota('ator×objeto', x.nome, b.nome, d, t, { pa: p.rot }));
      if (!solto && !(o.acao === 'levado' && k > .35)) cruza(x.p, perto, TOL, (p, r, d) => { if (o.naCama && naCama(r.m, d, p)) return; if (o.acao === 'surgir' && r.b[1] < .3) return; if (/perna|pata|corpo/.test(p.rot) && pisoLargo(r, y0)) return; nota('ator×cenário', x.nome, nomeCenario(r.m, L.set), d, t, { pa: p.rot, g: grupoDe(r.m, L.set) }); }); });
    if (q === 0 || q === N - 1) ob.forEach((a, x) => { if (a.o.livre) return;
      for (let y = x + 1; y < ob.length; y++) if (grupo[x] !== grupo[y] && !ob[y].o.livre && !boca(a, ob[y]) && !boca(ob[y], a)) cruza(a.p, ob[y].p, TOL, (p, r, d) => nota('objeto×objeto', a.nome, ob[y].nome, d, t));
      const luz = ob.some((c, y) => grupo[y] === grupo[x] && c.o.brilha); if (!luz) cruza(a.p, perto, TOL, (p, r, d) => { if (!pisoLargo(r, p.a[1])) nota('objeto×cenário', a.nome, nomeCenario(r.m, L.set), d, t, { g: grupoDe(r.m, L.set) }); }); });
    // pés no chão
    if (!piso) { piso = []; L.set.traverseVisible(m => { if (m.isMesh && !m.isInstancedMesh && !m.userData.frente && (solido(m) || CHAPA.has(m.geometry.type))) piso.push(m); }); }
    const base = [...piso, ...ob.flatMap(o => o.o.brilha ? [] : malhas(o.m))];
    at.forEach(x => { const o = x.o; if (o.a.livre || o.naCama || o.rig.kind === 'fantasma' || (o.acao === 'surgir') || (o.acao === 'levado')) return;
      const pes = o.rig.kind === 'boneco_neve' || ['deitar', 'dormir', 'cair', 'sentar', 'encolhido'].includes(o.acao) ? x.p : x.p.filter(p => p.rot === 'perna' || p.rot === 'pata'); if (!pes.length) return;
      const y0 = Math.min(...pes.map(p => p.a[1])), so = pes.filter(p => p.a[1] < y0 + .5).map(p => ({ p, c: o.acao === 'sentar' ? [[.5, .5], [.15, .15], [.85, .15], [.15, .85], [.85, .85]].reduce((m, [u, v]) => { const h = chaoEm(p.a[0] + (p.b[0] - p.a[0]) * u, p.a[1] + .15, p.a[2] + (p.b[2] - p.a[2]) * v, base); return h == null ? m : Math.max(m ?? -9, h); }, null) : chaoEm(p.c[0], p.a[1] + .75, p.c[2], base, p.a[1] + .06) })).filter(q => q.c != null); if (!so.length) return;
      so.sort((a, b) => (b.c - b.p.a[1]) - (a.c - a.p.a[1])); const m = so[0].p, y = m.a[1], c = so[0].c;      // o pé que mais entra no chão; se nenhum encosta, está voando
      if (c - y > TOL + .02) nota('pé×chão', x.nome, 'afundado', c - y, t, { pa: m.rot }); else if (y - c > .09 && !NO_AR.has(o.acao) && !(o.a.altura > .6 || o.a.altura_ate > .6)) nota('pé×chão', x.nome, 'flutuando', y - c, t, { pa: m.rot });
      else if (['sentar', 'deitar', 'dormir', 'cair'].includes(o.acao) && y - c > .12 && (o.acao !== 'cair' || k > .7)) nota('pé×chão', x.nome, 'flutuando', y - c, t, { pa: m.rot }); });
    // objeto apoiado
    if (q === 0) ob.forEach((a, x) => { if (a.o.livre || a.o.forma === 'placa' || !a.p.length || ob.some((c, y) => grupo[y] === grupo[x] && (c.o.brilha || c.o.forma === 'placa' && c === a))) return;
      const G = ob.filter((c, y) => grupo[y] === grupo[x]).flatMap(c => c.p), y0 = Math.min(...G.map(p => p.a[1])), baixo = G.filter(p => p.a[1] < y0 + .06), fora = base.filter(m => !G.some(p => p.m === m)), duro = fora.filter(m => !m.userData.fofo); let c = -1e9, cd = -1e9, np = 0, na = 0;      // duro: sem a neve fofa, que apoia mas cede
      for (const p of baixo) for (const [u, v] of [[.5, .5], [.15, .5], [.85, .5], [.5, .15], [.5, .85]]) { const X = p.a[0] + (p.b[0] - p.a[0]) * u, Z = p.a[2] + (p.b[2] - p.a[2]) * v, h = chaoEm(X, y0 + .3, Z, fora), hd = chaoEm(X, y0 + .3, Z, duro); np++; if (h != null) { c = Math.max(c, h); if (y0 - h < .7) na++; } if (hd != null) cd = Math.max(cd, hd); }
      if (c > -1e8 && y0 - c > .07 && y0 - c < .7 && na > np * .25) nota('objeto no ar', a.nome, 'sem apoio', y0 - c, t); else if (cd - y0 > .07) nota('objeto no ar', a.nome, 'afundado no apoio', cd - y0, t); });
    // câmera: dentro de alguma coisa, ou com algo na frente do alvo
    const cp = cam.position, r0 = .1, lente = { v: new Float64Array([r0, 0, 0, -r0, 0, 0, 0, r0, 0, 0, -r0, 0, 0, 0, r0, 0, 0, -r0].map((v, z) => v + [cp.x, cp.y, cp.z][z % 3])), a: [cp.x - r0, cp.y - r0, cp.z - r0], b: [cp.x + r0, cp.y + r0, cp.z + r0], c: [cp.x, cp.y, cp.z], ex: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] };
    const some = o => o.a._multi && Math.hypot(o.rig.root.position.x - cp.x, o.rig.root.position.z - cp.z) <= 2.3;     // figurante colado na lente é escondido pelo motor
    const sai = m => { for (let n = m; n; n = n.parent) if (n.userData.some) return true; return false; };      // some da frente da câmera sozinha
    for (const x of setP) if (!sai(x.m) && x.cx.distanceToPoint(cp) < r0) for (const p of (x.p || (x.p = pecas(x.m, null, '')))) { const d = fundo(lente, p, .01); if (d > .01) nota('câmera', 'câmera', 'dentro de ' + nomeCenario(x.m, L.set), d, t); }
    for (const x of [...at.filter(x => !some(x.o)), ...ob]) for (const p of x.p) { const d = fundo(lente, p, .01); if (d > .01) nota('câmera', 'câmera', 'dentro de ' + x.nome, d, t); }
    const c = s.camera || {}, ids = c.alvo == null ? (L.atores[0] ? [L.atores[0].a.quem] : []) : typeof c.alvo === 'string' ? [c.alvo] : typeof c.alvo[0] === 'string' ? c.alvo : [];
    const alvos = ids.map(id => at.find(x => x.o.a.quem === id) || ob.find(x => x.o.id === id)).filter(Boolean), ve = [...setP.map(x => x.m).filter(m => !sai(m)), ...at.filter(x => !some(x.o)).flatMap(x => malhas(x.o.rig.root)), ...ob.flatMap(o => malhas(o.m))];
    const deQuem = m => { for (const x of alvos) { const r = x.o.rig ? [x.o.rig.root] : [x.m, ...L.atores.filter(o => o.carro && o.carro.m === x.m).map(o => o.rig.root)]; for (let h = m; h; h = h.parent) if (r.includes(h)) return true; } return false; };      // quem vai sentado no trenó é parte dele
    const mira = (p, frac) => { const d = p.clone().sub(cp), l = d.length(); raio.set(cp, d.normalize()); raio.far = l * frac; const h = raio.intersectObjects(ve, false)[0]; return h && !deQuem(h.object) ? h : null; };
    for (const x of alvos) { const pts = []; if (x.o.rig) { const h = V(); x.o.rig.head.localToWorld(h.set(0, .4, 0)); pts.push(h); } else { const b = new T.Box3().setFromObject(x.m); pts.push(b.getCenter(V())); const e = b.getSize(V()); pts.push(b.getCenter(V()).add(V(0, e.y * .3, 0)), b.getCenter(V()).add(V(0, -e.y * .25, 0))); }
      if (x.o.naCama) continue; const tp = pts.map(p => mira(p, .97)).filter(Boolean); if (tp.length > pts.length / 2) { const h = tp[0].object; let nm = null; for (const y of [...at, ...ob]) for (let g = h; g; g = g.parent) if (g === (y.o.rig ? y.o.rig.root : y.m)) nm = y.nome; nota('câmera', x.nome, 'tapado por ' + (nm || nomeCenario(h, L.set)), 1, t); }
      const v = pts[0].clone().project(cam); if (Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02) nota('quadro', x.nome, 'fora do quadro', Math.max(Math.abs(v.x), Math.abs(v.y)) - 1, t); }
    if (Array.isArray(c.alvo) && typeof c.alvo[0] === 'number') { const h = mira(V(...c.alvo), .45), gente = h && at.some(x => { if (!x.o.a._multi) return false; for (let g = h.object; g; g = g.parent) if (g === x.o.rig.root) return true; return false; }); if (h && !gente) nota('câmera', 'alvo', 'tapado por ' + (() => { for (const y of [...at, ...ob]) for (let g = h.object; g; g = g.parent) if (g === (y.o.rig ? y.o.rig.root : y.m)) return y.nome; return nomeCenario(h.object, L.set); })(), 1, t); }
    at.forEach(x => { const o = x.o; if (o.a._multi || ids.includes(o.a.quem)) return; const h = o.rig.head.localToWorld(V(0, .4, 0)).project(cam); if (Math.abs(h.x) > 1.05 && q === N >> 1) conta.fora = (conta.fora || 0) + 1; });
  }
  L.g.traverse(o => { if (o.geometry && !o.geometry.userData.guardada) o.geometry.dispose(); });
  return { achados: [...achados.values()].sort((a, b) => b.prof - a.prof), fora: conta.fora || 0, resolvido: L.fis ? L.fis.log : null }; }

const LEVE = new Set(['quadro']);                    // enquadramento não é invasão: vira aviso
window.auditar = (o = {}) => { const cs = CT.interno.sb().cenas, erros = [], avisos = [], cenas = [];
  cs.forEach((s, i) => { if (o.cena && o.cena !== i + 1) return; const r = auditaCena(i, o.passos); cenas.push({ cena: i + 1, cenario: s.cenario || 'cidade', erros: r.achados.filter(a => !LEVE.has(a.tipo)).length, resolvido: r.resolvido, fora: r.fora });
    for (const a of r.achados) (LEVE.has(a.tipo) ? avisos : erros).push(a); });
  CT.interno.limpa(); return { erros, avisos, cenas }; };

/* o próprio corpo: membro atravessando tronco, cabeça ou o outro membro (ferramenta de quem mexe nas poses) */
window.auditarCorpo = (def, acao, seg) => { const E = CT.interno, rig = CT.makeAtor(def), g = new T.Scene(); g.add(rig.root); const o = E.prepara({ a: { acao, segura: seg, pos: [0, 0], ate: ['andar', 'correr', 'fugir', 'andar_costas'].includes(acao) ? [0, 6] : undefined }, rig, acao }, {}, 3, []), L = { atores: [o], g }, r = {};
  if (seg && E.segura) E.segura(o);
  for (let q = 0; q < 16; q++) { const k = q / 15; E.poseAtor(L, o, k * 3, k); g.updateMatrixWorld(true); const P = malhas(rig.root).flatMap(m => { const rot = parteDe(m, rig); let lado = 0; for (let n = m; n; n = n.parent) { if (n === rig.aL || n === rig.lL) lado = -1; if (n === rig.aR || n === rig.lR) lado = 1; } return pecas(m, null, rot).map(p => ({ ...p, lado })); });
    const y = Math.min(...P.map(p => p.a[1])); r.chao = r.chao || [9, -9]; r.chao[0] = Math.min(r.chao[0], y); r.chao[1] = Math.max(r.chao[1], y);
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], par = [a.rot, b.rot].sort().join(' × '); if (a.rot === b.rot && a.lado === b.lado) continue; if (/braço × tronco|perna × tronco|corpo|cabeça × tronco/.test(par) && !/mão/.test(par)) continue; if (/braço × mão|mão.antebraço × o que/.test(par) && a.lado === b.lado) continue; if (par === 'perna × perna' || par === 'braço × mão/antebraço' && a.lado === b.lado) continue;
      const d = fundo(a, b, TOL); if (d > TOL) r[par] = Math.max(r[par] || 0, +d.toFixed(2)); } }
  return r; };
window.FISAUD = { cascos, pecas, fundo, malhas, solido, nomeCenario };
})();
