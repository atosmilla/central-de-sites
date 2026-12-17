/* Motor de animação em blocos (9:16) da skill video-nessa-cidade.
 * Tudo é função do tempo: renderAt(t) desenha o quadro do instante t, sem estado acumulado.
 * Recebe o storyboard já com tempos (scene.t0, scene.t1) e as legendas já com tempos. */
(() => {
const T = THREE, PI = Math.PI;
let W, H, SB, caps, renderer, out, ctx, scene, camera, cur = -1, live = null;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const mat = (c, o = {}) => new T.MeshLambertMaterial(Object.assign({ color: new T.Color(c) }, o));
function box(w, h, d, c, x = 0, y = 0, z = 0, o) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), c && c.isMaterial ? c : mat(c, o));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
function cyl(rt, rb, h, c, x = 0, y = 0, z = 0, seg = 20) {
  const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), c && c.isMaterial ? c : mat(c));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
function ball(r, c, x = 0, y = 0, z = 0, o) {
  const m = new T.Mesh(new T.SphereGeometry(r, 28, 20), c && c.isMaterial ? c : mat(c, o));
  m.position.set(x, y, z); m.castShadow = true; return m; }
const glow = c => new T.MeshBasicMaterial({ color: new T.Color(c), fog: false });

/* ---------- rostos ---------- */
const faceCache = {};
function faceTex(kind) {
  if (faceCache[kind]) return faceCache[kind];
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.strokeStyle = g.fillStyle = '#141414'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round';
  const L = 92, R = 164, EY = 108, MY = 174;
  const dot = (x, y, r) => { g.beginPath(); g.ellipse(x, y, r, r * 1.25, 0, 0, 2 * PI); g.fill(); };
  const big = (x, y, r, p) => { g.save(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 2 * PI); g.fill(); g.lineWidth = 6; g.stroke(); g.restore(); dot(x, y, p); };
  const arc = (x, y, r, a, b) => { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
  const line = (a, b, c2, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); };
  const eyes = (r = 14) => { dot(L, EY, r); dot(R, EY, r); };
  switch (kind) {
    case 'feliz': eyes(); arc(128, MY - 22, 50, .2 * PI, .8 * PI); break;
    case 'sorriso_mau': eyes(12); line(66, 66, 110, 88); line(190, 66, 146, 88);
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(58, 154); g.quadraticCurveTo(128, 190, 198, 154); g.quadraticCurveTo(128, 246, 58, 154); g.fill(); g.stroke();
      g.lineWidth = 4; line(70, 178, 186, 178); for (let x = 90; x < 180; x += 26) line(x, 166, x, 201); break;
    case 'medo': big(L, EY, 28, 7); big(R, EY, 28, 7); line(60, 66, 106, 50); line(196, 66, 150, 50);
      g.beginPath(); g.moveTo(84, MY + 12); for (let i = 1; i <= 6; i++) g.lineTo(84 + i * 15, MY + (i % 2 ? -6 : 12)); g.stroke(); break;
    case 'choque': big(L, EY, 31, 9); big(R, EY, 31, 9); g.beginPath(); g.ellipse(128, MY + 24, 30, 42, 0, 0, 2 * PI); g.fill(); break;
    case 'triste': eyes(12); line(66, 82, 108, 66); line(190, 82, 148, 66); arc(128, MY + 52, 48, 1.22 * PI, 1.78 * PI); break;
    case 'chorando': arc(L, EY, 22, 1.1 * PI, 1.9 * PI); arc(R, EY, 22, 1.1 * PI, 1.9 * PI);
      g.fillStyle = '#4db7ff'; g.fillRect(L - 9, EY + 8, 18, 96); g.fillRect(R - 9, EY + 8, 18, 96);
      g.fillStyle = '#141414'; g.beginPath(); g.ellipse(128, MY + 28, 34, 24, 0, 0, 2 * PI); g.fill(); break;
    case 'bravo': eyes(); line(58, 58, 112, 88); line(198, 58, 144, 88); arc(128, MY + 58, 54, 1.25 * PI, 1.75 * PI); break;
    case 'confuso': eyes(); line(64, 72, 110, 72); line(148, 54, 194, 38); g.beginPath(); g.moveTo(90, MY + 8); g.quadraticCurveTo(120, MY - 14, 140, MY + 6); g.quadraticCurveTo(156, MY + 20, 172, MY); g.stroke(); break;
    case 'rindo': arc(L, EY + 8, 25, 1.1 * PI, 1.9 * PI); arc(R, EY + 8, 25, 1.1 * PI, 1.9 * PI);
      g.beginPath(); g.moveTo(66, 156); g.lineTo(190, 156); g.quadraticCurveTo(128, 266, 66, 156); g.fill(); break;
    case 'sono': line(L - 24, EY, L + 24, EY); line(R - 24, EY, R + 24, EY); g.beginPath(); g.ellipse(128, MY + 18, 17, 23, 0, 0, 2 * PI); g.fill(); break;
    case 'desconfiado': dot(L, EY + 8, 10); dot(R, EY + 8, 10); line(62, 88, 118, 98); line(194, 88, 138, 98); line(94, MY + 12, 162, MY + 2); break;
    case 'vazio': break;
    default: eyes(); line(100, MY + 6, 156, MY + 6);
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return faceCache[kind] = t;
}

/* ---------- personagens ---------- */
function makePessoa(d, expr) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const skin = d.pele || '#e8b08a', shirt = d.camisa || '#3b82f6', pants = d.calca || '#1f2937';
  const idoso = d.idade === 'idoso';
  const hair = d.cor_cabelo || (idoso ? '#d9d9d9' : '#2b1b12');
  const up = new T.Group(); up.position.y = 1; body.add(up);
  up.add(box(1, 1, .5, shirt, 0, .5, 0));
  if (d.listras) for (let i = 0; i < 3; i++) up.add(box(1.02, .14, .52, d.listras, 0, .2 + i * .3, 0));
  const head = new T.Group(); head.position.y = 1.02; up.add(head);
  head.add(cyl(.39, .39, .72, skin, 0, .37, 0, 32));
  const fm = new T.MeshBasicMaterial({ map: faceTex(expr || 'neutro'), transparent: true, depthWrite: false });
  const face = new T.Mesh(new T.CylinderGeometry(.396, .396, .72, 32, 1, true, -.95, 1.9), fm);
  face.position.y = .37; head.add(face);
  const hm = mat(hair), style = d.cabelo || 'curto';
  if (style === 'curto') { head.add(cyl(.42, .42, .22, hm, 0, .78, 0, 28)); head.add(box(.7, .5, .22, hm, 0, .55, -.34)); }
  if (style === 'topete') { head.add(cyl(.42, .42, .22, hm, 0, .78, 0, 28)); const b = ball(.43, hm, 0, 1.0, 0); b.scale.set(1, 1.15, 1); head.add(b); }
  if (style === 'longo') { head.add(cyl(.43, .43, .24, hm, 0, .79, 0, 28)); head.add(box(.9, 1.15, .28, hm, 0, .25, -.36)); head.add(box(.16, .9, .5, hm, -.43, .35, -.08)); head.add(box(.16, .9, .5, hm, .43, .35, -.08)); }
  if (style === 'espetado') { head.add(cyl(.42, .42, .2, hm, 0, .76, 0, 28)); for (let i = 0; i < 9; i++) { const c = cyl(0, .15, .48, hm, Math.cos(i * .7) * .26, 1.02, Math.sin(i * .7) * .26, 6); c.rotation.set(Math.sin(i * .7) * .5, 0, -Math.cos(i * .7) * .5); head.add(c); } }
  if (style === 'coque') { head.add(cyl(.42, .42, .24, hm, 0, .78, 0, 28)); head.add(box(.7, .5, .22, hm, 0, .55, -.34)); head.add(ball(.24, hm, 0, 1.06, -.18)); }
  if (style === 'rabo') { head.add(cyl(.42, .42, .24, hm, 0, .78, 0, 28)); const r = box(.26, .85, .26, hm, 0, .42, -.55); r.rotation.x = .35; head.add(r); }
  if (style === 'bone') { const cm = mat(d.cor_bone || '#dc2626'); head.add(cyl(.43, .43, .28, cm, 0, .8, 0, 28)); head.add(box(.62, .07, .42, cm, 0, .7, .55)); }
  if (style === 'careca' && idoso) { head.add(box(.16, .28, .5, hm, -.42, .45, -.08)); head.add(box(.16, .28, .5, hm, .42, .45, -.08)); }
  const acc = d.acessorios || [];
  if (acc.includes('oculos')) { for (const s of [-1, 1]) { const r = new T.Mesh(new T.TorusGeometry(.13, .025, 8, 24), mat('#111')); r.position.set(s * .16, .47, .42); head.add(r); } head.add(box(.09, .03, .03, '#111', 0, .47, .43)); }
  if (acc.includes('bigode')) head.add(box(.36, .09, .08, hair, 0, .29, .41));
  if (acc.includes('barba')) head.add(box(.62, .26, .2, hair, 0, .1, .32));
  if (acc.includes('chapeu')) { head.add(cyl(.66, .66, .06, d.cor_chapeu || '#5b3a1e', 0, .84, 0, 28)); head.add(cyl(.4, .43, .38, d.cor_chapeu || '#5b3a1e', 0, 1.04, 0, 28)); }
  if (acc.includes('coroa')) { head.add(cyl(.44, .42, .24, '#f5c518', 0, .98, 0, 28)); for (let i = 0; i < 6; i++) head.add(cyl(0, .1, .24, '#f5c518', Math.cos(i) * .38, 1.21, Math.sin(i) * .38, 4)); }
  if (acc.includes('mochila')) up.add(box(.78, .82, .38, d.cor_mochila || '#f59e0b', 0, .5, -.44));
  if (acc.includes('avental')) up.add(box(.8, .95, .06, '#f8fafc', 0, .42, .28));
  const limb = (x, y, parent, c1, c2, split) => { const p = new T.Group(); p.position.set(x, y, 0);
    p.add(box(.47, split, .5, c1, 0, -split / 2, 0)); p.add(box(.47, 1 - split, .5, c2, 0, -split - (1 - split) / 2, 0)); parent.add(p); return p; };
  const manga = d.manga_longa ? .78 : .38;
  const aL = limb(-.74, .97, up, shirt, skin, manga), aR = limb(.74, .97, up, shirt, skin, manga);
  if (acc.includes('bengala')) { aR.add(cyl(.05, .05, 1.5, '#4a2e15', .05, -1.5, .25, 8)); }
  if (acc.includes('lanterna')) { aR.add(cyl(.1, .14, .5, '#374151', 0, -1.1, .3, 12)).rotation; aR.add(ball(.14, glow('#fff3a3'), 0, -1.38, .3)); }
  const sapato = d.sapato || '#111';
  const lL = limb(-.25, 1, body, pants, sapato, d.bermuda ? .78 : .82), lR = limb(.25, 1, body, pants, sapato, d.bermuda ? .78 : .82);
  if (idoso) { up.rotation.x = .22; }
  const esc = (d.idade === 'crianca' ? .76 : 1) * (d.escala || 1); root.scale.setScalar(esc);
  return { root, body, up, head, face: fm, aL, aR, lL, lR, base: idoso ? .22 : 0, h: 2.75 * esc, kind: 'pessoa' };
}

function makeMonstro(d) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const c = mat(d.cor || '#0b0b10'), e = glow(d.olhos || '#ffffff');
  const up = new T.Group(); up.position.y = 1.9; body.add(up);
  up.add(box(1.05, 1.7, .6, c, 0, .85, 0));
  for (let i = 0; i < 4; i++) up.add(box(1.2, .08, .7, '#2a2a35', 0, .4 + i * .32, 0));
  const head = new T.Group(); head.position.set(0, 1.75, .25); up.add(head);
  const sk = ball(.5, c, 0, .35, 0); sk.scale.set(.9, 1.15, 1.2); head.add(sk);
  head.add(ball(.1, e, -.2, .48, .53), ball(.1, e, .2, .48, .53));
  for (let i = 0; i < 6; i++) { const t = cyl(.055, 0, .24, glow('#e8e8e0'), -.28 + i * .112, .02, .5, 5); head.add(t); }
  const arm = s => { const p = new T.Group(); p.position.set(s * .72, 1.55, 0); p.add(box(.28, 2.9, .3, c, 0, -1.45, 0));
    for (let i = -1; i <= 1; i++) p.add(cyl(.06, 0, .6, '#c9c9c0', i * .13, -3.15, .1, 5)); p.rotation.z = s * .12; up.add(p); return p; };
  const leg = s => { const p = new T.Group(); p.position.set(s * .32, 1.9, 0); p.add(box(.34, 1.9, .38, c, 0, -.95, 0)); p.add(box(.4, .2, .75, c, 0, -1.8, .22)); body.add(p); return p; };
  up.rotation.x = .28;
  const esc = d.escala || 1; root.scale.setScalar(esc);
  return { root, body, up, head, aL: arm(-1), aR: arm(1), lL: leg(-1), lR: leg(1), base: .28, h: 4.3 * esc, kind: 'monstro' };
}

function makeCriatura(d) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const c = mat(d.cor || '#101016'), e = glow(d.olhos || '#ff3030');
  const up = new T.Group(); up.position.y = 1.25; body.add(up);
  up.add(box(1.2, .95, 2.4, c, 0, .2, 0));
  for (let i = 0; i < 5; i++) up.add(cyl(0, .16, .55, '#3a3a45', 0, .9, -.9 + i * .45, 5));
  const head = new T.Group(); head.position.set(0, .45, 1.55); up.add(head);
  head.add(box(1.05, .85, 1.1, c, 0, .15, .2));
  head.add(ball(.11, e, -.3, .38, .78), ball(.11, e, .3, .38, .78));
  for (let i = 0; i < 6; i++) head.add(cyl(.07, 0, .28, glow('#f0f0e8'), -.4 + i * .16, -.38, .7, 5));
  const leg = (x, z) => { const p = new T.Group(); p.position.set(x, 1.25, z); p.add(box(.36, 1.25, .4, c, 0, -.62, 0)); body.add(p); return p; };
  const esc = d.escala || 1; root.scale.setScalar(esc);
  return { root, body, up, head, aL: leg(-.55, .95), aR: leg(.55, .95), lL: leg(-.55, -.95), lR: leg(.55, -.95), base: 0, h: 2.6 * esc, kind: 'criatura' };
}

function makeFantasma(d) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const c = mat(d.cor || '#eef4ff', { transparent: true, opacity: d.opacidade ?? .72, emissive: new T.Color('#7f93b5') });
  const up = new T.Group(); up.position.y = .5; body.add(up);
  up.add(cyl(.55, .85, 2.0, c, 0, 1, 0, 24)); up.add(ball(.55, c, 0, 2, 0));
  const head = new T.Group(); up.add(head);
  head.add(ball(.11, glow(d.olhos || '#10131c'), -.2, 2.1, .52), ball(.11, glow(d.olhos || '#10131c'), .2, 2.1, .52));
  const arm = s => { const p = new T.Group(); p.position.set(s * .65, 1.6, 0); p.add(box(.25, 1.0, .25, c, 0, -.5, 0)); up.add(p); return p; };
  const esc = d.escala || 1; root.scale.setScalar(esc);
  return { root, body, up, head, aL: arm(-1), aR: arm(1), base: 0, h: 3.1 * esc, kind: 'fantasma' };
}

function makeAtor(d, expr) {
  return ({ monstro: makeMonstro, criatura: makeCriatura, fantasma: makeFantasma }[d.tipo] || makePessoa)(d, expr);
}

/* ---------- animações: recebem (r, t, k, a) com t em segundos da cena e k de 0 a 1 ---------- */
function setLimbs(r, aL, aR, lL, lR) {
  if (r.aL) r.aL.rotation.x = aL; if (r.aR) r.aR.rotation.x = aR;
  if (r.lL) r.lL.rotation.x = lL; if (r.lR) r.lR.rotation.x = lR;
}
const ACOES = {
  parado(r, t) { const b = Math.sin(t * 2.2) * .04; setLimbs(r, b, -b, 0, 0); r.head.rotation.y = Math.sin(t * .9) * .08; },
  andar(r, t) { const s = Math.sin(t * 7) * .65; setLimbs(r, s, -s, -s, s); r.body.position.y = Math.abs(Math.cos(t * 7)) * .06; },
  andar_costas(r, t) { const s = Math.sin(t * 6) * .5; setLimbs(r, -s, s, s, -s); r.body.position.y = Math.abs(Math.cos(t * 6)) * .06; r.up.rotation.x = r.base - .12; },
  correr(r, t) { const s = Math.sin(t * 12) * 1.1; setLimbs(r, s, -s, -s, s); r.up.rotation.x = r.base + .3; r.body.position.y = Math.abs(Math.cos(t * 12)) * .14; },
  fugir(r, t) { const s = Math.sin(t * 13); setLimbs(r, -2.7 + s * .35, -2.7 - s * .35, -s * 1.1, s * 1.1); r.up.rotation.x = r.base + .2; r.body.position.y = Math.abs(Math.cos(t * 13)) * .16; },
  rir(r, t) { const s = Math.sin(t * 14); setLimbs(r, -.75, -.75, 0, 0); r.up.rotation.x = r.base - .2 + s * .07; r.head.rotation.x = -.28 + s * .08; },
  acenar(r, t) { setLimbs(r, .05, -2.75, 0, 0); r.aR.rotation.z = .25 + Math.sin(t * 8) * .35; },
  apontar(r, t) { setLimbs(r, .05, -PI / 2, 0, 0); },
  sentar(r, t) { setLimbs(r, -.55, -.55, -PI / 2, -PI / 2); r.body.position.y = -.42; r.head.rotation.y = Math.sin(t * .8) * .08; },
  deitar(r, t) { setLimbs(r, 0, 0, 0, 0); r.body.rotation.x = -PI / 2; r.body.position.set(0, .35, 1.3); },
  flutuar(r, t, k) { setLimbs(r, -.3, -.3, .25, -.15); if (r.aL) { r.aL.rotation.z = -.8; r.aR.rotation.z = .8; } r.body.position.y = 1 + Math.sin(t * 2) * .25; },
  cair(r, t, k) { const q = smooth(k * 1.6); r.body.rotation.x = -q * PI / 2; r.body.position.y = q * .3; setLimbs(r, -2.2 * q, -2.2 * q, .3 * q, -.2 * q); },
  tremer(r, t) { setLimbs(r, -1.0, -1.0, 0, 0); r.body.position.x = Math.sin(t * 48) * .035; r.head.rotation.z = Math.sin(t * 37) * .05; },
  chorar(r, t) { setLimbs(r, -2.25, -2.25, 0, 0); r.head.rotation.x = .3; r.up.rotation.x = r.base + .12 + Math.sin(t * 6) * .03; },
  olhar_volta(r, t) { setLimbs(r, .05, -.05, 0, 0); r.head.rotation.y = Math.sin(t * 2.6) * .95; },
  olhar_cima(r, t) { setLimbs(r, .08, .08, 0, 0); r.head.rotation.x = -.62; r.up.rotation.x = r.base - .16; },
  cabisbaixo(r, t) { setLimbs(r, .1, .1, 0, 0); r.head.rotation.x = .5; r.up.rotation.x = r.base + .16; },
  gritar(r, t) { setLimbs(r, -2.4, -2.4, 0, 0); r.aL.rotation.z = -.5; r.aR.rotation.z = .5; r.head.rotation.x = -.35; r.body.position.y = Math.abs(Math.sin(t * 7)) * .08; },
  falar(r, t) { const s = Math.sin(t * 4); setLimbs(r, -.5 + s * .35, -.7 - s * .4, 0, 0); r.head.rotation.x = Math.sin(t * 6) * .07; },
  sussurrar(r, t) { setLimbs(r, -.55, -.95, 0, 0); r.up.rotation.x = r.base + .3; r.head.rotation.z = -.22; r.head.rotation.x = Math.sin(t * 3) * .04; },
  pular(r, t) { const y = Math.abs(Math.sin(t * 5)); setLimbs(r, -2.6 * y, -2.6 * y, 0, 0); r.body.position.y = y * .9; },
  comemorar(r, t) { const s = Math.sin(t * 9) * .25; setLimbs(r, -2.8 + s, -2.8 - s, 0, 0); r.body.position.y = Math.abs(Math.sin(t * 5)) * .25; },
  encolhido(r, t) { setLimbs(r, -2.5, -2.5, -1.2, -1.2); r.body.position.y = -.55; r.up.rotation.x = r.base + .6; r.body.position.x = Math.sin(t * 40) * .025; },
  levado(r, t, k) { const q = Math.pow(clamp((k - .2) / .8, 0, 1), 2.2); r.body.position.set(q * 1.5, q * 9, -q * 4); r.body.rotation.z = q * 2.4; setLimbs(r, -2.6, -2.2, .8, -.6); },
  surgir(r, t, k) { r.body.position.y = -(1 - smooth(k * 1.5)) * r.h; setLimbs(r, -.3, -.3, 0, 0); },
  atacar(r, t, k) { const q = smooth(k * 1.4); r.body.position.z = q * 2.2; r.up.rotation.x = r.base + q * .55; setLimbs(r, -1.9 * q, -1.9 * q, r.kind === 'criatura' ? .5 * q : 0, r.kind === 'criatura' ? .5 * q : 0); },
  espreitar(r, t) { setLimbs(r, -.2, -.2, 0, 0); r.head.rotation.z = Math.sin(t * 1.3) * .35; r.up.rotation.x = r.base + Math.sin(t * 1.7) * .06; },
};

/* ---------- cenários ---------- */
const HORAS = {
  dia:       { ceu: ['#6fb7ff', '#cfe9ff'], luz: '#fff3df', forca: 2.4, amb: 1.7, nevoa: '#cfe4f7', janela: '#9fc4e0' },
  tarde:     { ceu: ['#ff8f5a', '#ffd9a0'], luz: '#ffb070', forca: 2.5, amb: 1.25, nevoa: '#f1c3a0', janela: '#ffd58a' },
  amanhecer: { ceu: ['#8aa0e8', '#ffc6c0'], luz: '#ffd0c0', forca: 2.0, amb: 1.4, nevoa: '#e7c7d2', janela: '#ffe7a8' },
  noite:     { ceu: ['#04060f', '#16213f'], luz: '#8fa8ff', forca: 1.15, amb: .75, nevoa: '#0d1428', janela: '#ffd76a' },
};
function windowsTex(base, win, r, noite, apagado) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 256);
  for (let y = 12; y < 244; y += 34) for (let x = 12; x < 116; x += 30) {
    g.fillStyle = noite ? (!apagado && r() < .35 ? win : '#111827') : win; g.fillRect(x, y, 20, 24); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
function arvore(x, z, r, verde = '#4f9d3a') {
  const g = new T.Group(); const h = 1.8 + r() * 1.2;
  g.add(cyl(.18, .24, h, '#6b4226', 0, h / 2, 0, 8));
  const a = ball(1.15, verde, 0, h + .7, 0); a.scale.y = 1.15; g.add(a, ball(.8, verde, .65, h + .2, .3), ball(.75, verde, -.6, h + .3, -.3));
  g.position.set(x, 0, z); return g; }
function pinheiro(x, z, r, verde = '#1f4d2b') {
  const g = new T.Group(); const s = .9 + r() * .8;
  g.add(cyl(.15, .2, 1, '#5b3a1e', 0, .5, 0, 6));
  for (let i = 0; i < 3; i++) g.add(cyl(0, 1.5 - i * .38, 2, verde, 0, 1.7 + i * 1.05, 0, 7));
  g.scale.setScalar(s); g.position.set(x, 0, z); return g; }
function poste(x, z, noite) {
  const g = new T.Group(); g.add(cyl(.09, .12, 4.4, '#2b2f36', 0, 2.2, 0, 8));
  g.add(ball(.3, noite ? glow('#ffe28a') : mat('#e5e7eb'), 0, 4.55, 0)); g.position.set(x, 0, z); return g; }
function banco(x, z, rot) {
  const g = new T.Group(); g.add(box(2.4, .14, .8, '#8b5a2b', 0, .62, 0), box(2.4, .7, .12, '#8b5a2b', 0, 1.05, -.38), box(.15, .62, .7, '#2b2f36', -1, .31, 0), box(.15, .62, .7, '#2b2f36', 1, .31, 0));
  g.position.set(x, 0, z); g.rotation.y = rot; return g; }
function chao(c, s = 240) { const m = new T.Mesh(new T.PlaneGeometry(s, s), mat(c)); m.rotation.x = -PI / 2; m.receiveShadow = true; return m; }
function paredes(g, cor, piso, w = 12, d = 12, h = 16) {
  g.add(box(w, .2, d, piso, 0, -.1, 0));
  const fora = chao(piso, 90); fora.position.y = -.12; g.add(fora);
  g.add(box(w, h, .3, cor, 0, h / 2, -d / 2), box(.3, h, d, cor, -w / 2, h / 2, 0), box(.3, h, d, cor, w / 2, h / 2, 0));
  g.add(box(w, h, .3, cor, 0, h / 2, d / 2)); g.children[g.children.length - 1].userData.frente = true;
  g.add(box(w, .3, d, cor, 0, h + .15, 0)); g.children[g.children.length - 1].userData.frente = true;
}
function janela(g, x, y, z, P, noite) {
  g.add(box(3.4, 2.6, .12, '#f1f5f9', x, y, z));
  const v = box(3.1, 2.3, .16, glow(noite ? '#0b1533' : P.ceu[0]), x, y, z); v.castShadow = false; g.add(v);
  g.add(box(.12, 2.3, .22, '#f1f5f9', x, y, z), box(3.1, .12, .22, '#f1f5f9', x, y, z));
}
const CENARIOS = {
  cidade(g, P, r, noite, apagado) {
    g.add(chao('#8d9aa3'));
    g.add(box(8, .06, 120, '#3f4652', 0, .0, 0));
    for (const s of [-1, 1]) g.add(box(3.2, .16, 120, '#c9ccd1', s * 5.6, .03, 0));
    for (let x = -3.3; x <= 3.4; x += 1.1) g.add(box(.6, .1, 4.2, '#f8fafc', x, .02, 0));
    for (let z = -58; z < 58; z += 4) if (Math.abs(z) > 3.5) g.add(box(.18, .09, 1.8, '#f5c518', 0, .02, z));
    const cores = ['#e9d8a6', '#d97a6c', '#9fc5b5', '#b8a4d4', '#e8e4da', '#8fb3d9'];
    for (const s of [-1, 1]) for (let z = -56; z < 40;) {
      const w = 7 + r() * 5, h = 7 + r() * 15, cor = cores[r() * cores.length | 0];
      const t = windowsTex(cor, P.janela, r, noite, apagado);
      g.add(box(9, h, w, new T.MeshLambertMaterial({ map: t }), s * 11.8, h / 2, z + w / 2)); z += w + .6; }
    for (let i = 0; i < 5; i++) { const h = 18 + r() * 20; g.add(box(8, h, 8, new T.MeshLambertMaterial({ map: windowsTex('#cdd6df', P.janela, r, noite, apagado) }), -20 + i * 10, h / 2, -66)); }
    for (const z of [-26, -13, 9, 22]) { g.add(arvore(-6.3, z, r), arvore(6.3, z + 4, r)); }
    for (const z of [-19, -5, 15]) g.add(poste(-4.5, z, noite && !apagado), poste(4.5, z + 3, noite && !apagado));
    g.add(banco(6.4, -6, -PI / 2));
    return { x: [-6.9, 6.9], z: [-45, 38] };
  },
  praca(g, P, r, noite) {
    g.add(chao('#6cab4c')); g.add(box(5, .08, 90, '#d9cbb0', 0, .01, 0));
    for (let i = 0; i < 26; i++) { const x = (r() < .5 ? -1 : 1) * (6 + r() * 26), z = -40 + r() * 62; g.add(arvore(x, z, r)); }
    g.add(banco(-3.6, -4, PI / 2), banco(3.6, -10, -PI / 2), poste(-3, -13, noite), poste(3, 5, noite));
    return { x: [-12, 12], z: [-32, 30] };
  },
  floresta(g, P, r) {
    g.add(chao('#31452b')); g.add(box(3.6, .06, 90, '#6d5b43', 0, .01, 0));
    for (let i = 0; i < 90; i++) { const x = (r() < .5 ? -1 : 1) * (4 + r() * 32), z = -48 + r() * 72; g.add(pinheiro(x, z, r)); }
    return { x: [-3.8, 3.8], z: [-35, 26] };
  },
  praia(g, P, r) {
    g.add(chao('#efd9a7'));
    const m = box(240, .12, 120, '#2a9fc4', 0, .03, -72); g.add(m);
    g.add(box(240, .14, 1.4, '#e9fbff', 0, .04, -12));
    for (let i = 0; i < 5; i++) { const x = (i % 2 ? 1 : -1) * (7 + r() * 9), z = -6 + r() * 20; g.add(cyl(.2, .28, 4.4, '#7a5530', x, 2.2, z, 7)); const c = ball(1.8, '#3f8f3a', x, 4.8, z); c.scale.y = .4; g.add(c); }
    return { x: [-20, 20], z: [-30, 30] };
  },
  rua_casas(g, P, r, noite, apagado) {
    g.add(chao('#6e9c55'));
    g.add(box(7, .06, 120, '#454c58', 0, 0, 0));
    for (const s of [-1, 1]) { g.add(box(2.4, .14, 120, '#c9ccd1', s * 4.7, .03, 0));
      for (let z = -48; z < 30; z += 11) {
        const casa = new T.Group(); const cor = ['#f3e3b5', '#e7a79b', '#b9d6c3', '#c7d2ee'][r() * 4 | 0];
        casa.add(box(7, 4.6, 7, cor, 0, 2.3, 0));
        const tel = cyl(0, 6, 3, '#9b3b2e', 0, 6.1, 0, 4); tel.rotation.y = PI / 4; casa.add(tel);
        casa.add(box(.1, 2.3, 1.3, '#5b3a1e', -s * 3.53, 1.15, 0));
        for (const wz of [-2.2, 2.2]) casa.add(box(.1, 1.3, 1.4, noite ? (!apagado && r() < .5 ? glow(P.janela) : mat('#111827')) : mat(P.janela), -s * 3.53, 2.6, wz));
        casa.position.set(s * 10.2, 0, z); g.add(casa); }
      g.add(poste(s * 3.9, -8, noite && !apagado), poste(s * 3.9, 14, noite && !apagado));
    }
    return { x: [-6.3, 6.3], z: [-42, 30] };
  },
  quarto(g, P, r, noite) {
    paredes(g, '#b7c4e0', '#8b6a4a');
    g.add(box(3, .7, 5, '#7c4a21', -3.9, .35, -3), box(2.8, .35, 4.8, '#f8fafc', -3.9, .85, -3), box(2.8, .42, 3.1, '#e05252', -3.9, .9, -2.1), box(2.2, .35, 1, '#ffffff', -3.9, 1.15, -4.8));
    janela(g, 2.2, 3.7, -5.8, P, noite);
    g.add(box(1.4, 1.4, 1.2, '#7c4a21', -1.5, .7, -5.2), cyl(.08, .08, .9, '#222', -1.5, 1.85, -5.2, 8), cyl(.35, .6, .6, noite ? glow('#ffe28a') : mat('#f1e3b0'), -1.5, 2.55, -5.2, 16));
    return { x: [-5.3, 5.3], z: [-5.3, 17], teto: 6.1, dentro: true };
  },
  sala(g, P, r, noite) {
    paredes(g, '#e8d9b8', '#7b5b3d', 14, 14);
    janela(g, 3.2, 3.7, -6.8, P, noite);
    g.add(box(6, 1, 2, '#2f6f73', -2.4, .5, -5.6), box(6, 1.6, .6, '#2f6f73', -2.4, 1.3, -6.4), box(3.4, .9, 1.8, '#8b5a2b', -2.4, .45, -2.4), box(6, .05, 4.6, '#b8473f', -2, .03, -3));
    return { x: [-6.3, 6.3], z: [-6.3, 19], teto: 6.1, dentro: true };
  },
  escola(g, P, r, noite) {
    paredes(g, '#f1ead2', '#a9825a', 16, 16);
    g.add(box(9, 3.2, .2, '#1f4d3a', 0, 3.6, -7.75), box(9.4, .2, .3, '#8b5a2b', 0, 1.95, -7.7));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = -4.5 + i * 4.5, z = -2.5 + j * 4;
      g.add(box(2.4, .15, 1.3, '#c99a5b', x, 1.25, z), box(2.2, 1.2, .12, '#4b5563', x, .6, z - .5)); }
    return { x: [-7.3, 7.3], z: [-7.3, 20], teto: 6.1, dentro: true };
  },
  vazio(g, P) { g.add(chao('#101018')); return { x: [-30, 30], z: [-30, 30] }; },
};

/* ---------- montagem da cena ---------- */
function objeto(o) {
  const t = o.tam || [1, 1, 1], m = o.brilha ? glow(o.cor || '#fff') : mat(o.cor || '#ccc', o.opacidade != null ? { transparent: true, opacity: o.opacidade } : {});
  let mesh;
  if (o.forma === 'esfera') { mesh = ball(t[0] / 2, m); mesh.scale.set(1, t[1] / t[0], t[2] / t[0]); }
  else if (o.forma === 'cilindro') { mesh = cyl(t[0] / 2, t[0] / 2, t[1], m); }
  else if (o.forma === 'cone') { mesh = cyl(0, t[0] / 2, t[1], m); }
  else mesh = box(t[0], t[1], t[2], m);
  const p = o.pos || [0, 0, 0]; mesh.position.set(p[0], p[1] + t[1] / 2, p[2]);
  if (o.gira) mesh.rotation.y = o.gira * PI / 180;
  if (o.brilha) mesh.castShadow = false;
  return mesh;
}
const ROUPAS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#14b8a6', '#ec4899'];
const PELES = ['#f1c7a3', '#e0a07a', '#c68642', '#8d5524', '#ffdbac'];
const ESTILOS = ['curto', 'longo', 'topete', 'bone', 'espetado', 'coque', 'rabo'];

function build(i) {
  const s = SB.cenas[i], r = rng(1234), g = new T.Scene();
  const hora = s.hora || 'dia', P = HORAS[hora] || HORAS.dia, noite = hora === 'noite';
  const bg = document.createElement('canvas'); bg.width = 4; bg.height = 256;
  const bc = bg.getContext('2d'), gr = bc.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, P.ceu[0]); gr.addColorStop(.75, P.ceu[1]); bc.fillStyle = gr; bc.fillRect(0, 0, 4, 256);
  g.background = new T.CanvasTexture(bg); g.background.colorSpace = T.SRGBColorSpace;
  const clima = s.clima || null;
  g.fog = new T.Fog(P.nevoa, clima === 'neblina' ? 6 : 28, clima === 'neblina' ? 30 : 120);
  const set = new T.Group();
  const make = CENARIOS[s.cenario || 'cidade'];
  if (!make) throw new Error(`cena ${i + 1}: cenario "${s.cenario}" não existe`);
  const lim = make(set, P, r, noite, !!s.apagado); g.add(set);
  const dentro = !!lim.dentro;
  g.add(new T.HemisphereLight(dentro ? '#ffffff' : P.ceu[1], '#5b5146', P.amb * (s.apagado && dentro ? .35 : 1)));
  const sun = new T.DirectionalLight(P.luz, P.forca * (s.apagado && dentro ? .35 : 1));
  sun.position.set(dentro ? 3 : 14, dentro ? 6 : 26, dentro ? 9 : 16);
  sun.castShadow = !dentro; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, far: 90 }); sun.shadow.bias = -.0006;
  g.add(sun);
  for (const L of s.luzes || []) { const p = new T.PointLight(L.cor || '#ffd27a', (L.forca || 1) * 25, L.alcance || 14, 1.6); p.position.set(...L.pos); g.add(p); }
  for (const o of s.objetos || []) g.add(objeto(o));

  const atores = [], lista = [...(s.atores || [])];
  if (s.multidao) {
    const m = s.multidao, rr = rng(77);
    for (let j = 0; j < (m.n || 6); j++) {
      const z = -3 - rr() * 22, x = (rr() * 2 - 1) * (m.largura || 5.5), dir = rr() < .5 ? 1 : -1, d = (m.distancia ?? 5) * dir;
      const anda = ['andar', 'andar_costas', 'correr', 'fugir'].includes(m.acao);
      lista.push({ _def: { pele: PELES[rr() * 5 | 0], camisa: ROUPAS[rr() * 8 | 0], cabelo: ESTILOS[rr() * 7 | 0] },
        pos: [x, z], ate: anda ? [x, z + d] : undefined, acao: m.acao || 'parado', cara: m.cara || 'neutro', _fase: rr() * 3, olha: m.olha });
    }
  }
  for (const a of lista) {
    const def = a._def || (SB.personagens || {})[a.quem];
    if (!def) throw new Error(`cena ${i + 1}: personagem "${a.quem}" não está em "personagens"`);
    const acao = a.acao || 'parado';
    if (!ACOES[acao]) throw new Error(`cena ${i + 1}: acao "${acao}" não existe`);
    const rig = makeAtor(def, a.cara);
    g.add(rig.root); atores.push({ a, rig, acao });
  }
  camera.fov = 48; camera.updateProjectionMatrix();
  return { g, s, atores, lim, set, dentro, clima };
}

function poseAtor(L, o, t, k) {
  const { a, rig, acao } = o, p0 = a.pos || [0, 0], p1 = a.ate || p0;
  const km = acao === 'atacar' ? smooth(k) : k;
  const x = lerp(p0[0], p1[0], km), z = lerp(p0[1], p1[1], km);
  rig.root.position.set(x, lerp(a.altura || 0, a.altura_ate ?? a.altura ?? 0, smooth(k)), z);
  let ang = 0;
  if (typeof a.olha === 'number') ang = a.olha * PI / 180;
  else if (typeof a.olha === 'string') { const b = L.atores.find(q => q.a.quem === a.olha);
    if (b) { const q0 = b.a.pos || [0, 0], q1 = b.a.ate || q0; ang = Math.atan2(lerp(q0[0], q1[0], k) - x, lerp(q0[1], q1[1], k) - z); } }
  else if (a.ate && (p1[0] !== p0[0] || p1[1] !== p0[1])) { ang = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]); if (acao === 'andar_costas') ang += PI; }
  rig.root.rotation.y = ang; o.ang = ang;
  rig.body.position.set(0, 0, 0); rig.body.rotation.set(0, 0, 0);
  rig.up.rotation.x = rig.base; rig.head.rotation.set(0, 0, 0);
  if (rig.kind === 'pessoa') { rig.aL.rotation.z = 0; rig.aR.rotation.z = 0; }
  if (rig.kind === 'criatura' && !['andar', 'correr', 'atacar', 'andar_costas'].includes(acao)) setLimbs(rig, 0, 0, 0, 0);
  const tt = t + (a._fase || 0);
  if (rig.kind === 'criatura' && ['parado', 'espreitar'].includes(acao)) { rig.head.rotation.z = Math.sin(tt * 1.3) * .2; rig.up.position.y = 1.25 + Math.sin(tt * 2) * .05; }
  else ACOES[acao](rig, tt, k, a);
  if (rig.kind === 'fantasma') rig.body.position.y += .5 + Math.sin(tt * 2) * .2;
  if (a.cara_depois && rig.face) rig.face.map = faceTex(k >= (a.troca_em ?? .5) ? a.cara_depois : (a.cara || 'neutro'));
}

/* ---------- câmera ---------- */
const PLANOS = { // dist, altura da câmera e altura do ponto olhado (frações da altura do alvo), fov
  aberto:  { d: 4.0, y: 1.55, l: .55, fov: 52 },
  medio:   { d: 2.15, y: .95, l: .64, fov: 48 },
  perto:   { d: 1.12, y: .88, l: .80, fov: 42 },
  rosto:   { d: .95, y: .87, l: .85, fov: 38 },
  baixo:   { d: 1.75, y: .18, l: .72, fov: 54 },
  alto:    { d: 2.3, y: 2.6, l: .4, fov: 50 },
  pes:     { d: 1.15, y: .2, l: .14, fov: 45 },
  costas:  { d: 2.2, y: 1.12, l: .72, fov: 52, lado: 180 },
  ombro:   { d: 1.45, y: 1.02, l: .76, fov: 48, lado: 158 },
  dupla:   { d: 2.15, y: .95, l: .6, fov: 48 },
};
function posCamera(L, t, k, dur) {
  const c = L.s.camera || {}, P = PLANOS[c.plano || 'medio'];
  if (!P) throw new Error(`plano de câmera "${c.plano}" não existe`);
  let tx = 0, ty = 0, tz = 0, h = 2.75, ang = 0;
  const alvo = L.atores.find(q => q.a.quem === c.alvo) || (c.alvo == null ? L.atores[0] : null);
  let minD = 0;
  if (Array.isArray(c.alvo) && typeof c.alvo[0] === 'string') {   // ["a","b"]: enquadra todos
    const qs = c.alvo.map(n => L.atores.find(q => q.a.quem === n));
    if (qs.some(q => !q)) throw new Error(`câmera: alvo ${JSON.stringify(c.alvo)} cita alguém que não está nos atores da cena`);
    const xs = qs.map(q => q.rig.root.position.x), zs = qs.map(q => q.rig.root.position.z);
    tx = (Math.min(...xs) + Math.max(...xs)) / 2; tz = (Math.min(...zs) + Math.max(...zs)) / 2;
    h = Math.max(...qs.map(q => q.rig.h));
    const larg = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    minD = (larg / 2 + 1.15) / (Math.tan(P.fov * PI / 360) * W / H);
  }
  else if (Array.isArray(c.alvo)) { [tx, ty, tz] = c.alvo; }
  else if (alvo) {
    const R = alvo.rig.root.position, a = alvo.a, p0 = a.pos || [0, 0], p1 = a.ate || p0;
    tx = lerp(p0[0], p1[0], k); tz = lerp(p0[1], p1[1], k); ty = R.y; h = alvo.rig.h; ang = alvo.ang;
    if (alvo.acao === 'flutuar') ty += 1;
    if (alvo.acao === 'sentar') h *= .84;
    if (alvo.acao === 'deitar') h *= .5;
  }
  const lado = ((c.lado ?? P.lado ?? 0) * PI / 180) + ang;
  let d = Math.max(P.d * h, minD) * (c.zoom ? 1 / c.zoom : 1), y = P.y * h, az = lado, fov = P.fov;
  const e = smooth(k);
  switch (c.mov || 'aproxima') {
    case 'aproxima': d *= lerp(1.1, .92, e); break;
    case 'afasta': d *= lerp(.88, 1.2, e); break;
    case 'orbita': az += lerp(-.35, .35, e); break;
    case 'sobe': y *= lerp(.55, 1.25, e); break;
    case 'desce': y *= lerp(1.45, .8, e); break;
    case 'soco': d *= lerp(1.35, .9, smooth(t / .28)) * lerp(1, .95, e); break;
    case 'fixa': break;
    default: throw new Error(`mov de câmera "${c.mov}" não existe`);
  }
  let cx = tx + Math.sin(az) * d, cz = tz + Math.cos(az) * d, cy = ty + y;
  cx = clamp(cx, L.lim.x[0], L.lim.x[1]); cz = clamp(cz, L.lim.z[0], L.lim.z[1]);
  if (L.lim.teto) cy = Math.min(cy, L.lim.teto - .2);
  let ly = ty + P.l * h + (c.olhar_y || 0);
  cx += Math.sin(t * 1.3) * .012 * d; cy += Math.cos(t * 1.7) * .01 * d;   // respiro de câmera na mão
  const fx = L.s.efeito === 'tremer' ? Math.exp(-t * 2.2) * .22 : 0;
  cx += Math.sin(t * 61) * fx; cy += Math.cos(t * 53) * fx;
  camera.position.set(cx, Math.max(.15, cy), cz);
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  camera.lookAt(tx, ly, tz);
  L.set.children.forEach(m => { if (m.userData.frente) m.visible = false; });
}

/* ---------- sobreposições 2D ---------- */
function particulas(clima, t) {
  if (clima !== 'chuva' && clima !== 'neve') return;
  const r = rng(9), neve = clima === 'neve', n = neve ? 220 : 260;
  ctx.save(); ctx.strokeStyle = 'rgba(200,225,255,.55)'; ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = W * .0022;
  for (let j = 0; j < n; j++) {
    const v = (neve ? .08 : .9) * (.6 + r()), y = ((r() + t * v) % 1) * (H + 80) - 40;
    const x = r() * W + (neve ? Math.sin(t + j) * W * .02 : 0);
    if (neve) { ctx.beginPath(); ctx.arc(x, y, W * (.003 + r() * .005), 0, 2 * PI); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - W * .008, y + H * .03); ctx.stroke(); }
  }
  ctx.restore();
}
function legenda(t) {
  const c = caps.find(q => t >= q.t0 && t < q.t1); if (!c) return;
  const pop = smooth((t - c.t0) / .09);
  let size = W * .088;
  ctx.save();
  ctx.font = `${size}px Lilita`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const txt = c.txt.toUpperCase(), w = ctx.measureText(txt).width;
  if (w > W * .84) { size *= W * .84 / w; ctx.font = `${size}px Lilita`; }
  ctx.translate(W / 2, H * .625); const sc = lerp(.82, 1, pop); ctx.scale(sc, sc);
  ctx.lineJoin = 'round'; ctx.lineWidth = size * .16; ctx.strokeStyle = 'rgba(10,10,14,.88)';
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = size * .18; ctx.shadowOffsetY = size * .07;
  ctx.strokeText(txt, 0, 0);
  ctx.shadowColor = 'transparent'; ctx.fillStyle = '#fff'; ctx.fillText(txt, 0, 0);
  ctx.restore();
}

function renderAt(t, semLegenda) {
  let i = SB.cenas.findIndex(s => t < s.t1); if (i < 0) i = SB.cenas.length - 1;
  if (i !== cur) {
    if (live) live.g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    live = build(i); cur = i; scene = live.g;
  }
  const s = SB.cenas[i], dur = s.t1 - s.t0, lt = clamp(t - s.t0, 0, dur), k = lt / dur;
  for (const o of live.atores) poseAtor(live, o, lt, k);
  posCamera(live, lt, k, dur);
  renderer.render(scene, camera);
  ctx.filter = s.efeito === 'pb' ? 'grayscale(1) contrast(1.15)' : 'none';
  ctx.drawImage(renderer.domElement, 0, 0, W, H); ctx.filter = 'none';
  particulas(s.clima, t);
  const vg = ctx.createRadialGradient(W / 2, H * .48, H * .28, W / 2, H * .48, H * .72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (s.efeito === 'flash') { ctx.fillStyle = `rgba(255,255,255,${Math.exp(-lt * 7)})`; ctx.fillRect(0, 0, W, H); }
  if (s.efeito === 'vermelho') { ctx.fillStyle = `rgba(190,0,0,${.2 + .14 * Math.sin(lt * 7)})`; ctx.fillRect(0, 0, W, H); }
  if (s.efeito === 'escurecer') { ctx.fillStyle = `rgba(0,0,0,${smooth((k - .55) / .45)})`; ctx.fillRect(0, 0, W, H); }
  if (!semLegenda) legenda(t);
}

window.init = async (sb, legendas, w, h) => {
  SB = sb; caps = legendas; W = w; H = h;
  await document.fonts.load('80px Lilita');
  renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  camera = new T.PerspectiveCamera(48, W / H, .05, 400);
  out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
  ctx = out.getContext('2d'); cur = -1; live = null;
  // valida todas as cenas antes de começar a render longa
  for (let i = 0; i < SB.cenas.length; i++) { const L = build(i); for (const o of L.atores) poseAtor(L, o, 0, 0); live = L; posCamera(L, 0, 0, 1); }
  cur = -1; live = null; return true;
};
window.frameAt = (t, q) => { renderAt(t); return out.toDataURL('image/jpeg', q || .9).slice(23); };
window.sheet = (tempos, cols) => {
  const tw = 270, th = 480, rows = Math.ceil(tempos.length / cols);
  const c = document.createElement('canvas'); c.width = cols * tw; c.height = rows * th;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  tempos.forEach((t, j) => { renderAt(t);
    const x = (j % cols) * tw, y = (j / cols | 0) * th; g.drawImage(out, x + 2, y + 2, tw - 4, th - 4);
    g.fillStyle = '#ffe600'; g.font = 'bold 22px sans-serif'; g.fillText(String(j + 1), x + 10, y + 28); });
  return c.toDataURL('image/jpeg', .85).slice(23);
};
})();
