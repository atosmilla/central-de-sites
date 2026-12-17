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

/* materiais: plástico liso de Roblox (leve brilho) */
const matCache = {}, pmatCache = {};
const mkMat = (c, o = {}) => new T.MeshPhongMaterial(Object.assign({ color: new T.Color(c), shininess: 16, specular: new T.Color('#161616') }, o));
const mat = (c, o) => (o && Object.keys(o).length) ? mkMat(c, o) : (matCache[c] || (matCache[c] = mkMat(c)));
const PLAST = { shininess: 62, specular: new T.Color('#3d3d3d') };
const pm = (c, o) => (o && Object.keys(o).length) ? mkMat(c, Object.assign({}, PLAST, o)) : (pmatCache[c] || (pmatCache[c] = mkMat(c, PLAST)));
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
const glowF = c => new T.MeshBasicMaterial({ color: new T.Color(c) });   // brilha mas some na névoa

/* caixa de quinas arredondadas: é isso que tira o ar de Minecraft */
const rgeoCache = {};
function rgeo(w, h, d, r) {
  const key = [w, h, d, r].join(); if (rgeoCache[key]) return rgeoCache[key];
  r = Math.min(r, w / 2 - .002, h / 2 - .002, d / 2 - .002);
  const g = new T.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal;
  const H = [w / 2, h / 2, d / 2], S = [w, h, d], v = new T.Vector3(), a = [0, 0, 0], b = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)];
    for (let k = 0; k < 3; k++) { const idx = Math.round((c[k] + H[k]) / S[k] * 3); a[k] = [-H[k], -H[k] + r, H[k] - r, H[k]][idx]; b[k] = clamp(a[k], -H[k] + r, H[k] - r); }
    v.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); const l = v.length(); v.divideScalar(l || 1);
    p.setXYZ(i, b[0] + v.x * r, b[1] + v.y * r, b[2] + v.z * r); n.setXYZ(i, v.x, v.y, v.z);
  }
  g.userData.guardada = true;      // compartilhada entre cenas: não pode ser descartada
  return rgeoCache[key] = g;
}
function rbox(w, h, d, r, c, x = 0, y = 0, z = 0, plastico = true) {
  const m = new T.Mesh(rgeo(w, h, d, r), c && c.isMaterial ? c : (plastico ? pm(c) : mat(c)));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
const wbox = (w, h, d, c, x = 0, y = 0, z = 0, r = .07) => rbox(w, h, d, r, c, x, y, z, false);   // peça de cenário com quina macia


/* ---------- rostos ---------- */
const faceCache = {};
function faceTex(kind) {
  if (faceCache[kind]) return faceCache[kind];
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.strokeStyle = g.fillStyle = '#141414'; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round';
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

/* ---------- personagens (visual de Roblox: peças arredondadas, mãos em C, tênis, cabelo em mechas) ---------- */
const pbox = (w, h, d, c, x = 0, y = 0, z = 0) => rbox(w, h, d, Math.min(w, h, d) * .2, c, x, y, z);

function cabecaGeo(rad, h, r) {              // cilindro de bordas redondas, como a cabeça do Roblox
  const pts = [new T.Vector2(0, 0), new T.Vector2(rad - r, 0)];
  for (let i = 1; i <= 6; i++) { const a = i / 6 * PI / 2; pts.push(new T.Vector2(rad - r + Math.sin(a) * r, r - Math.cos(a) * r)); }
  pts.push(new T.Vector2(rad, h - r));
  for (let i = 1; i <= 6; i++) { const a = i / 6 * PI / 2; pts.push(new T.Vector2(rad - r + Math.cos(a) * r, h - r + Math.sin(a) * r)); }
  pts.push(new T.Vector2(0, h));
  return new T.LatheGeometry(pts, 44);
}
function mecha(hm, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  const m = new T.Mesh(new T.SphereGeometry(1, 14, 10), hm); m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz); m.castShadow = true; return m; }
function calota(hm, rad, y0, y1, bev, cz = 0) {  // "touca" de cabelo: cilindro de topo arredondado, que abraça a cabeça chata do Roblox
  const pts = [new T.Vector2(rad, y0), new T.Vector2(rad, y1 - bev)];
  for (let i = 1; i <= 8; i++) { const a = i / 8 * PI / 2; pts.push(new T.Vector2(rad - bev + Math.cos(a) * bev, y1 - bev + Math.sin(a) * bev)); }
  pts.push(new T.Vector2(0, y1));
  const m = new T.Mesh(new T.LatheGeometry(pts, 72), hm); m.position.z = cz; m.castShadow = true; return m; }
function nuca(hm, rad, y0, y1, cz = 0, a0 = .8) {  // parte de trás e dos lados
  const m = new T.Mesh(new T.CylinderGeometry(rad, rad * .93, y1 - y0, 32, 1, true, a0, 2 * PI - 2 * a0), hm); m.position.set(0, (y0 + y1) / 2, cz); m.castShadow = true; return m; }

function estampaTex(tipo, cor) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = cor; g.strokeStyle = cor; g.lineJoin = 'round';
  if (tipo === 'estrela') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 26 : 58; g.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r); } g.closePath(); g.fill(); }
  else if (tipo === 'coracao') { g.beginPath(); g.moveTo(64, 108); g.bezierCurveTo(6, 64, 20, 14, 64, 46); g.bezierCurveTo(108, 14, 122, 64, 64, 108); g.fill(); }
  else if (tipo === 'raio') { g.beginPath(); g.moveTo(74, 8); g.lineTo(30, 70); g.lineTo(62, 70); g.lineTo(52, 120); g.lineTo(100, 52); g.lineTo(68, 52); g.closePath(); g.fill(); }
  else if (tipo === 'caveira') { g.beginPath(); g.arc(64, 56, 38, 0, 2 * PI); g.fill(); g.fillRect(44, 84, 40, 26); g.fillStyle = '#000'; g.beginPath(); g.arc(50, 56, 10, 0, 2 * PI); g.arc(78, 56, 10, 0, 2 * PI); g.fill(); }
  else { g.beginPath(); g.arc(64, 64, 42, 0, 2 * PI); g.fill(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

function mao(skin) {                          // mão em "C" do Roblox
  const g = new T.Group();
  g.add(rbox(.34, .22, .13, .05, skin, 0, 0, -.1), rbox(.1, .22, .27, .05, skin, -.12, 0, .05), rbox(.1, .22, .27, .05, skin, .12, 0, .05));
  return g;
}

function makePessoa(d, expr) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const skin = d.pele || '#e8b08a', shirt = d.camisa || '#3b82f6', pants = d.calca || '#1f2937';
  const idoso = d.idade === 'idoso';
  const hair = d.cor_cabelo || (idoso ? '#d9d9d9' : '#2b1b12');
  const jaq = d.jaqueta || null, corTorso = jaq || shirt;
  const up = new T.Group(); up.position.y = 1; body.add(up);
  // tronco: peito mais largo, cintura mais fina, barra da calça
  up.add(pbox(.88, .46, .48, corTorso, 0, .2, 0));
  up.add(rbox(1, .72, .52, .13, corTorso, 0, .65, 0));
  up.add(rbox(.9, .15, .5, .07, pants, 0, .01, 0));
  if (jaq) up.add(rbox(.3, .74, .05, .02, shirt, 0, .62, .25));
  if (d.listras) for (let i = 0; i < 3; i++) up.add(rbox(1.02, .12, .54, .04, d.listras, 0, .32 + i * .27, 0));
  if (d.estampa) { const e = new T.Mesh(new T.PlaneGeometry(.52, .52), new T.MeshLambertMaterial({ map: estampaTex(d.estampa, d.cor_estampa || '#ffd43b'), transparent: true })); e.position.set(0, .66, .262); up.add(e); }
  const head = new T.Group(); head.position.y = 1.0; up.add(head);
  const hg = new T.Mesh(cabecaGeo(.39, .78, .1), pm(skin)); hg.castShadow = true; head.add(hg);
  const fm = new T.MeshBasicMaterial({ map: faceTex(expr || 'neutro'), transparent: true, depthWrite: false });
  const face = new T.Mesh(new T.CylinderGeometry(.397, .397, .66, 36, 1, true, -.875, 1.75), fm);
  face.position.y = .41; head.add(face);
  const hm = pm(hair, { side: T.DoubleSide }), style = d.cabelo || 'curto';
  const topo = () => head.add(calota(hm, .43, .5, .87, .17, -.045));
  if (style === 'curto') { topo(); head.add(nuca(hm, .425, .36, .52, -.045)); head.add(mecha(hm, .05, .76, .31, .24, .08, .09, 0, 0, -.12)); }
  if (style === 'topete') { topo(); head.add(nuca(hm, .425, .36, .52, -.045)); head.add(mecha(hm, 0, .98, .1, .3, .2, .34, .25, 0, 0)); head.add(mecha(hm, .1, .75, .31, .2, .07, .08, 0, 0, .25)); }
  if (style === 'bagunca') {                       // o cabelo do boneco de referência: mechas soltas
    topo(); head.add(nuca(hm, .425, .34, .52, -.045, .7));
    for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, rr = .3; head.add(mecha(hm, Math.sin(a) * rr, .87 + (i % 3) * .015, Math.cos(a) * rr - .045, .13, .13, .13, Math.cos(a) * .6, 0, -Math.sin(a) * .6)); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * PI + .4; head.add(mecha(hm, Math.sin(a) * .13, .95, Math.cos(a) * .13 - .045, .12, .11, .12)); }
    head.add(mecha(hm, -.1, .75, .31, .32, .09, .09, 0, 0, -.22)); head.add(mecha(hm, .2, .73, .3, .16, .1, .08, 0, 0, .6)); head.add(mecha(hm, -.3, .66, .22, .11, .17, .11, 0, 0, -.45));
  }
  if (style === 'longo') { topo(); head.add(nuca(hm, .43, .2, .52, -.045, .75)); head.add(rbox(.92, 1.15, .3, .12, hm, 0, .12, -.36)); head.add(rbox(.14, .95, .46, .06, hm, -.42, .22, -.06)); head.add(rbox(.14, .95, .46, .06, hm, .42, .22, -.06)); head.add(mecha(hm, .13, .75, .31, .3, .08, .09, 0, 0, .25)); }
  if (style === 'espetado') { topo(); head.add(nuca(hm, .425, .36, .52, -.045)); for (let i = 0; i < 10; i++) { const a = i * .64, rr = i < 7 ? .26 : .09; const c = cyl(0, .14, .5, hm, Math.sin(a) * rr, 1.0, Math.cos(a) * rr - .045, 8); c.rotation.set(Math.cos(a) * .45 * (rr / .26), 0, -Math.sin(a) * .45 * (rr / .26)); head.add(c); } }
  if (style === 'coque') { topo(); head.add(nuca(hm, .425, .34, .52, -.045)); head.add(ball(.23, hm, 0, 1.04, -.16)); }
  if (style === 'rabo') { topo(); head.add(nuca(hm, .425, .34, .52, -.045)); const r = rbox(.24, .8, .24, .1, hm, 0, .5, -.52); r.rotation.x = .35; head.add(r); }
  if (style === 'bone') { const cm = pm(d.cor_bone || '#dc2626', { side: T.DoubleSide }); head.add(calota(cm, .44, .52, .9, .2, -.03)); head.add(nuca(cm, .44, .46, .56, -.03, .75)); const v = rbox(.62, .07, .45, .03, cm, 0, .66, .52); v.rotation.x = .12; head.add(v); }
  if (style === 'careca' && idoso) { head.add(mecha(hm, -.4, .48, -.06, .1, .16, .26)); head.add(mecha(hm, .4, .48, -.06, .1, .16, .26)); head.add(mecha(hm, 0, .5, -.38, .3, .14, .08)); }
  const acc = d.acessorios || [];
  if (acc.includes('oculos')) { for (const s of [-1, 1]) { const r = new T.Mesh(new T.TorusGeometry(.13, .025, 8, 24), mat('#111')); r.position.set(s * .16, .45, .41); head.add(r); } head.add(box(.09, .03, .03, '#111', 0, .45, .42)); }
  if (acc.includes('bigode')) head.add(rbox(.36, .09, .08, .04, hair, 0, .29, .4));
  if (acc.includes('barba')) head.add(rbox(.62, .26, .2, .1, hair, 0, .12, .32));
  if (acc.includes('chapeu')) { head.add(cyl(.66, .66, .06, d.cor_chapeu || '#5b3a1e', 0, .86, 0, 28)); head.add(cyl(.4, .43, .38, d.cor_chapeu || '#5b3a1e', 0, 1.06, 0, 28)); }
  if (acc.includes('coroa')) { head.add(cyl(.44, .42, .24, '#f5c518', 0, .98, 0, 28)); for (let i = 0; i < 6; i++) head.add(cyl(0, .1, .24, '#f5c518', Math.cos(i) * .38, 1.21, Math.sin(i) * .38, 4)); }
  if (acc.includes('mochila')) up.add(rbox(.78, .82, .38, .12, d.cor_mochila || '#f59e0b', 0, .52, -.44));
  if (acc.includes('avental')) up.add(rbox(.8, .95, .06, .03, '#f8fafc', 0, .42, .28));
  // braço: manga + antebraço + mão em C
  const limb = (x, y, parent, c1, c2, split) => { const p = new T.Group(); p.position.set(x, y, 0);
    p.add(rbox(.45, split + .08, .47, .1, c1, 0, (.08 - split) / 2 - .02, 0));
    const fa = .86 - split; if (fa > .06) p.add(rbox(.4, fa + .06, .42, .09, c2, 0, -split - fa / 2 + .01, 0));
    const hd = mao(c2); hd.position.y = -.93; p.add(hd);
    parent.add(p); return p; };
  const manga = jaq || d.manga_longa ? (d.manga_longa ? .78 : .38) : .38;
  const aL = limb(-.74, .92, up, d.manga_longa ? shirt : corTorso, skin, manga), aR = limb(.74, .92, up, d.manga_longa ? shirt : corTorso, skin, manga);
  if (acc.includes('bengala')) { aR.add(cyl(.05, .05, 1.5, '#4a2e15', .05, -1.5, .25, 8)); }
  if (acc.includes('lanterna')) { aR.add(cyl(.1, .14, .5, '#374151', 0, -1.1, .3, 12)); aR.add(ball(.14, glow('#fff3a3'), 0, -1.38, .3)); }
  // perna: coxa, canela e tênis
  const sapato = d.sapato || '#f1f5f9';
  const perna = x => { const p = new T.Group(); p.position.set(x, 1, 0);
    p.add(rbox(.47, .64, .5, .12, pants, 0, -.29, 0));
    p.add(rbox(.43, .42, .46, .09, d.bermuda ? skin : pants, 0, -.68, 0));
    p.add(rbox(.48, .2, .72, .1, sapato, 0, -.9, .11));
    p.add(rbox(.4, .05, .66, .02, '#475569', 0, -.995, .11));
    body.add(p); return p; };
  const lL = perna(-.255), lR = perna(.255);
  if (idoso) { up.rotation.x = .22; }
  const esc = (d.idade === 'crianca' ? .76 : 1) * (d.escala || 1); root.scale.setScalar(esc);
  return { root, body, up, head, face: fm, aL, aR, lL, lR, base: idoso ? .22 : 0, h: 2.8 * esc, kind: 'pessoa' };
}


function makeMonstro(d) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const c = mat(d.cor || '#0b0b10'), e = glow(d.olhos || '#ffffff');
  const up = new T.Group(); up.position.y = 1.9; body.add(up);
  up.add(pbox(1.05, 1.7, .6, c, 0, .85, 0));
  for (let i = 0; i < 4; i++) up.add(pbox(1.2, .08, .7, '#2a2a35', 0, .4 + i * .32, 0));
  const head = new T.Group(); head.position.set(0, 1.75, .25); up.add(head);
  const sk = ball(.5, c, 0, .35, 0); sk.scale.set(.9, 1.15, 1.2); head.add(sk);
  head.add(ball(.1, e, -.2, .48, .53), ball(.1, e, .2, .48, .53));
  for (let i = 0; i < 6; i++) { const t = cyl(.055, 0, .24, glow('#e8e8e0'), -.28 + i * .112, .02, .5, 5); head.add(t); }
  const arm = s => { const p = new T.Group(); p.position.set(s * .72, 1.55, 0); p.add(pbox(.28, 2.9, .3, c, 0, -1.45, 0));
    for (let i = -1; i <= 1; i++) p.add(cyl(.06, 0, .6, '#c9c9c0', i * .13, -3.15, .1, 5)); p.rotation.z = s * .12; up.add(p); return p; };
  const leg = s => { const p = new T.Group(); p.position.set(s * .32, 1.9, 0); p.add(pbox(.34, 1.9, .38, c, 0, -.95, 0)); p.add(pbox(.4, .2, .75, c, 0, -1.8, .22)); body.add(p); return p; };
  up.rotation.x = .28;
  const esc = d.escala || 1; root.scale.setScalar(esc);
  return { root, body, up, head, aL: arm(-1), aR: arm(1), lL: leg(-1), lR: leg(1), base: .28, h: 4.3 * esc, kind: 'monstro' };
}

function makeCriatura(d) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const c = mat(d.cor || '#101016'), e = glow(d.olhos || '#ff3030');
  const up = new T.Group(); up.position.y = 1.25; body.add(up);
  up.add(pbox(1.2, .95, 2.4, c, 0, .2, 0));
  for (let i = 0; i < 5; i++) up.add(cyl(0, .16, .55, '#3a3a45', 0, .9, -.9 + i * .45, 5));
  const head = new T.Group(); head.position.set(0, .45, 1.55); up.add(head);
  head.add(pbox(1.05, .85, 1.1, c, 0, .15, .2));
  head.add(ball(.11, e, -.3, .38, .78), ball(.11, e, .3, .38, .78));
  for (let i = 0; i < 6; i++) head.add(cyl(.07, 0, .28, glow('#f0f0e8'), -.4 + i * .16, -.38, .7, 5));
  const leg = (x, z) => { const p = new T.Group(); p.position.set(x, 1.25, z); p.add(pbox(.36, 1.25, .4, c, 0, -.62, 0)); body.add(p); return p; };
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
  const arm = s => { const p = new T.Group(); p.position.set(s * .65, 1.6, 0); p.add(pbox(.25, 1.0, .25, c, 0, -.5, 0)); up.add(p); return p; };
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
  dia:       { ceu: ['#5fb0ff', '#cfe9ff'], luz: '#fff3df', forca: 2.4, amb: 1.7, nevoa: '#cfe4f7', janela: '#9fc4e0' },
  tarde:     { ceu: ['#ff8f5a', '#ffd9a0'], luz: '#ffb070', forca: 2.5, amb: 1.25, nevoa: '#f1c3a0', janela: '#ffd58a' },
  amanhecer: { ceu: ['#8aa0e8', '#ffc6c0'], luz: '#ffd0c0', forca: 2.0, amb: 1.4, nevoa: '#e7c7d2', janela: '#ffe7a8' },
  noite:     { ceu: ['#04060f', '#16213f'], luz: '#8fa8ff', forca: 1.3, amb: 1.0, nevoa: '#0d1428', janela: '#ffd76a' },
};

/* texturas e utilidades de desenho */
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const cvs = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const rep = (t, a, b) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(a, b); return t; };
const pick = (r, arr) => arr[r() * arr.length | 0];
const PAL = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899'];
const texCache = {};
function texSuperficie(tipo, c1, c2) {
  const k = tipo + c1 + c2; if (texCache[k]) return texCache[k];
  const rs = rng(5); const t = cvs(256, 256, (g, W, H) => {
    g.fillStyle = c1; g.fillRect(0, 0, W, H);
    if (tipo === 'grama') { g.fillStyle = c2; for (let y = 0; y < H; y += 64) g.fillRect(0, y, W, 32); for (let i = 0; i < 500; i++) { g.fillStyle = rs() < .5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.07)'; g.fillRect(rs() * W, rs() * H, 2, 5); } }
    if (tipo === 'asfalto') for (let i = 0; i < 900; i++) { g.fillStyle = rs() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)'; g.fillRect(rs() * W, rs() * H, 2, 2); }
    if (tipo === 'calcada') { g.strokeStyle = c2; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, H); g.moveTo(0, i * 64); g.lineTo(W, i * 64); g.stroke(); } }
    if (tipo === 'areia') for (let i = 0; i < 1400; i++) { g.fillStyle = rs() < .5 ? c2 : 'rgba(255,255,255,.18)'; g.fillRect(rs() * W, rs() * H, 2, 2); }
    if (tipo === 'terra') for (let i = 0; i < 900; i++) { g.fillStyle = rs() < .5 ? c2 : 'rgba(0,0,0,.18)'; g.fillRect(rs() * W, rs() * H, 3, 3); }
    if (tipo === 'madeira') { for (let y = 0; y < H; y += 32) { g.fillStyle = (y / 32) % 2 ? c2 : c1; g.fillRect(0, y, W, 32); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, W, 3); const o = (y / 32 * 97) % 200; g.fillRect(o, y, 3, 32); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 6; i++) g.fillRect(rs() * W, y + 6 + rs() * 20, 60, 2); } }
    if (tipo === 'ladrilho') { g.fillStyle = c2; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) g.fillRect(x * 64, y * 64, 64, 64); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, H); g.moveTo(0, i * 64); g.lineTo(W, i * 64); g.stroke(); } }
  });
  return texCache[k] = t;
}
function plano(w, d, tipo, c1, c2, tile, y = 0) {          // plano horizontal com textura repetida
  const t = new T.Texture(texSuperficie(tipo, c1, c2).image); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; rep(t, w / tile, d / tile);
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshLambertMaterial({ map: t })); m.rotation.x = -PI / 2; m.position.y = y; m.receiveShadow = true; return m; }
function papelTex(tipo, base, acc, rx, ry) {
  const t = cvs(256, 256, (g, W, H) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H); g.fillStyle = acc;
    if (tipo === 'listras') for (let x = 0; x < W; x += 64) g.fillRect(x, 0, 32, H);
    if (tipo === 'bolinhas') for (let y = 32; y < H; y += 64) for (let x = 32 + (y / 64 % 2) * 32; x < W + 32; x += 64) { g.beginPath(); g.arc(x, y, 9, 0, 2 * PI); g.fill(); }
    if (tipo === 'estrelas') for (let y = 40; y < H; y += 128) for (let x = 40 + (y / 128 % 2) * 64; x < W + 64; x += 128) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? 6 : 15; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
    if (tipo === 'xadrez') { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) g.fillRect(x * 64, y * 64, 64, 64); }
    if (tipo === 'tijolo') { g.strokeStyle = acc; g.lineWidth = 3; for (let y = 0; y < 8; y++) { g.beginPath(); g.moveTo(0, y * 32); g.lineTo(W, y * 32); g.stroke(); for (let x = (y % 2) * 32; x < W; x += 64) { g.beginPath(); g.moveTo(x, y * 32); g.lineTo(x, y * 32 + 32); g.stroke(); } } }
  });
  return rep(t, rx, ry);
}
function placaTex(txt, bg, fg, w, h) {
  return cvs(512, Math.round(512 * h / w), (g, W, H) => {
    g.fillStyle = bg; rr(g, 0, 0, W, H, H * .2); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = H * .045; rr(g, H * .07, H * .07, W - H * .14, H - H * .14, H * .14); g.stroke();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = H * .56; g.font = `${s}px Lilita`; const m = g.measureText(txt).width; if (m > W * .86) { s *= W * .86 / m; g.font = `${s}px Lilita`; } g.fillText(txt, W / 2, H * .54); });
}
function decal(tex, w, h, x, y, z, ry = 0, dupla = false, lit = false) {
  const mt = lit ? new T.MeshBasicMaterial({ map: tex, transparent: true, side: dupla ? T.DoubleSide : T.FrontSide, fog: false }) : new T.MeshBasicMaterial({ map: tex, transparent: true, side: dupla ? T.DoubleSide : T.FrontSide });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), mt); m.position.set(x, y, z); m.rotation.y = ry; return m; }
function placa(txt, bg, fg, w, h, x, y, z, ry = 0) { return decal(placaTex(txt, bg, fg, w, h), w, h, x, y, z, ry); }
function arteTex(r) {                                       // quadros abstratos coloridos
  return cvs(128, 128, (g, W, H) => { const k = r() * 3 | 0; g.fillStyle = pick(r, ['#fde68a', '#bae6fd', '#fecaca', '#bbf7d0', '#ddd6fe']); g.fillRect(0, 0, W, H);
    if (k === 0) { g.fillStyle = pick(r, PAL); g.beginPath(); g.arc(64, 56, 30, 0, 2 * PI); g.fill(); g.fillStyle = '#15803d'; g.fillRect(0, 92, W, 36); }
    else if (k === 1) { for (let i = 0; i < 4; i++) { g.fillStyle = pick(r, PAL); g.fillRect(10 + i * 28, 20 + r() * 30, 22, 80 - r() * 30); } }
    else { g.fillStyle = '#1e3a8a'; g.fillRect(0, 70, W, 58); g.fillStyle = '#fde047'; g.beginPath(); g.arc(88, 38, 18, 0, 2 * PI); g.fill(); g.fillStyle = '#16a34a'; g.beginPath(); g.moveTo(0, 70); g.lineTo(40, 30); g.lineTo(80, 70); g.fill(); } });
}

/* ---------- peças de cenário ---------- */
function arvore(x, z, r, verde = '#4f9d3a') {
  const g = new T.Group(); const h = 1.8 + r() * 1.2;
  g.add(cyl(.2, .28, h, '#6b4226', 0, h / 2, 0, 10));
  const a = ball(1.2, verde, 0, h + .75, 0); a.scale.y = 1.12; g.add(a, ball(.85, verde, .75, h + .3, .3), ball(.8, verde, -.7, h + .35, -.3), ball(.7, verde, .1, h + 1.6, -.2), ball(.65, verde, -.2, h + .2, .75));
  g.position.set(x, 0, z); return g; }
function pinheiro(x, z, r, verde = '#1f4d2b') {
  const g = new T.Group(); const s = .9 + r() * .8;
  g.add(cyl(.15, .2, 1, '#5b3a1e', 0, .5, 0, 6));
  for (let i = 0; i < 3; i++) g.add(cyl(0, 1.5 - i * .38, 2, verde, 0, 1.7 + i * 1.05, 0, 8));
  g.scale.setScalar(s); g.position.set(x, 0, z); return g; }
function poste(x, z, noite, ry = 0) {
  const g = new T.Group(); g.add(cyl(.1, .14, 4.6, '#2b2f36', 0, 2.3, 0, 10), cyl(.2, .2, .25, '#2b2f36', 0, .12, 0, 10));
  g.add(wbox(.9, .1, .1, '#2b2f36', .35, 4.6, 0)); g.add(wbox(.5, .14, .4, '#2b2f36', .72, 4.55, 0));
  g.add(wbox(.38, .08, .3, noite ? glowF('#ffe9a8') : mat('#e5e7eb'), .72, 4.46, 0, .03));
  g.position.set(x, 0, z); g.rotation.y = ry; return g; }
function banco(x, z, rot) {
  const g = new T.Group(); g.add(wbox(2.4, .14, .8, '#8b5a2b', 0, .62, 0), wbox(2.4, .7, .12, '#8b5a2b', 0, 1.05, -.38), wbox(.15, .62, .7, '#2b2f36', -1, .31, 0), wbox(.15, .62, .7, '#2b2f36', 1, .31, 0));
  g.position.set(x, 0, z); g.rotation.y = rot; return g; }
function chao(c, s = 240) { const m = new T.Mesh(new T.PlaneGeometry(s, s), mat(c)); m.rotation.x = -PI / 2; m.receiveShadow = true; return m; }
function arbusto(x, z, r, cor = '#3f8f3a', flor = null, esc = 1) {
  const g = new T.Group(); const n = 4 + (r() * 3 | 0);
  for (let i = 0; i < n; i++) g.add(ball((.4 + r() * .35) * esc, cor, (r() - .5) * 1.5 * esc, (.4 + r() * .3) * esc, (r() - .5) * .9 * esc));
  if (flor) for (let i = 0; i < 9; i++) g.add(ball(.09 * esc, flor === 'mix' ? pick(r, ['#fb7185', '#fde047', '#f9a8d4', '#fff']) : flor, (r() - .5) * 1.6 * esc, (.5 + r() * .6) * esc, (.2 + r() * .5) * esc));
  g.position.set(x, 0, z); return g; }
function vaso(x, z, r, h = 1) {
  const g = new T.Group(); g.add(cyl(.45 * h, .34 * h, .7 * h, '#c2410c', 0, .35 * h, 0, 14), cyl(.46 * h, .46 * h, .08, '#9a3412', 0, .7 * h, 0, 14));
  for (let i = 0; i < 5; i++) g.add(ball(.3 * h, '#2f8f3a', (r() - .5) * .5, .95 * h + r() * .35, (r() - .5) * .5));
  g.position.set(x, 0, z); return g; }
function carro(x, z, ry, cor) {
  const g = new T.Group();
  g.add(rbox(1.9, .75, 4.3, .3, cor, 0, .85, 0, false), rbox(1.65, .7, 2.2, .3, cor, 0, 1.55, -.15, false));
  g.add(rbox(1.55, .55, 2.05, .22, '#9ec9ea', 0, 1.58, -.15, false));
  g.add(rbox(1.92, .18, 4.34, .08, '#111827', 0, .55, 0, false));
  for (const sx of [-1, 1]) for (const sz of [-1.35, 1.4]) { const w = cyl(.42, .42, .3, '#16181d', sx * .95, .42, sz, 18); w.rotation.z = PI / 2; g.add(w); const hb = cyl(.2, .2, .32, '#cbd5e1', sx * .95, .42, sz, 12); hb.rotation.z = PI / 2; g.add(hb); }
  g.add(box(.45, .22, .08, glow('#fff6c8'), -.6, .95, 2.18), box(.45, .22, .08, glow('#fff6c8'), .6, .95, 2.18), box(.45, .22, .08, glow('#ff3b30'), -.6, .95, -2.18), box(.45, .22, .08, glow('#ff3b30'), .6, .95, -2.18));
  g.position.set(x, 0, z); g.rotation.y = ry; return g; }
function hidrante(x, z) { const g = new T.Group(); g.add(cyl(.22, .26, .8, '#dc2626', 0, .4, 0, 12), ball(.24, '#dc2626', 0, .85, 0), cyl(.1, .1, .6, '#b91c1c', 0, .5, 0, 8)); g.children[2].rotation.z = PI / 2; g.position.set(x, 0, z); return g; }
function lixeira(x, z, cor = '#16a34a') { const g = new T.Group(); g.add(cyl(.38, .32, .95, cor, 0, .5, 0, 14), cyl(.42, .42, .1, '#14532d', 0, 1.0, 0, 14)); g.position.set(x, 0, z); return g; }
function caixaCorreio(x, z) { const g = new T.Group(); g.add(cyl(.06, .06, 1.2, '#4b5563', 0, .6, 0, 8), rbox(.5, .45, .8, .15, '#2563eb', 0, 1.3, 0, false)); g.position.set(x, 0, z); return g; }
function semaforo(x, z, noite) {
  const g = new T.Group(); g.add(cyl(.09, .11, 4.2, '#374151', 0, 2.1, 0, 10), rbox(.5, 1.4, .4, .12, '#1f2937', 0, 4.4, 0, false));
  g.add(ball(.15, glow('#ff3b30'), 0, 4.8, .22), ball(.15, mat('#78350f'), 0, 4.4, .22), ball(.15, mat('#064e3b'), 0, 4.0, .22));
  g.position.set(x, 0, z); return g; }
function placaPare(x, z) { const g = new T.Group(); g.add(cyl(.05, .05, 2.6, '#6b7280', 0, 1.3, 0, 8)); const o = cyl(.5, .5, .06, '#dc2626', 0, 2.7, 0, 8); o.rotation.x = PI / 2; g.add(o);
  g.add(decal(cvs(128, 128, (c) => { c.fillStyle = '#fff'; c.font = '44px Lilita'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PARE', 64, 66); }), .8, .8, 0, 2.7, .04)); g.position.set(x, 0, z); return g; }
function abrigo(x, z, ry) {
  const g = new T.Group(); g.add(wbox(3.6, .15, 1.6, '#0ea5e9', 0, 3.3, 0), wbox(.12, 3.3, .12, '#374151', -1.7, 1.65, .7), wbox(.12, 3.3, .12, '#374151', 1.7, 1.65, .7), wbox(.12, 3.3, .12, '#374151', 1.7, 1.65, -.7));
  g.add(wbox(3.4, 2.4, .08, '#bfe3f5', 0, 1.9, -.75, .02), wbox(2.4, .12, .6, '#8b5a2b', 0, .9, -.4)); g.add(placa('ÔNIBUS', '#2563eb', '#fff', 1.4, .5, -1.0, 2.7, .72));
  g.position.set(x, 0, z); g.rotation.y = ry; return g; }
function luzinhas(g, x0, x1, y, z, n, noite, r, sag = 1.1) {
  for (let i = 0; i <= n; i++) { const k = i / n, x = lerp(x0, x1, k), yy = y - Math.sin(k * PI) * sag; const cor = pick(r, PAL);
    g.add(ball(.13, noite ? glow(cor) : mat(cor), x, yy, z)); if (!noite) { const f = cyl(0, .17, .38, cor, x, yy - .2, z, 3); f.rotation.y = r() * 3; g.add(f); } } }
function nuvem(r, esc) { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: '#ffffff', fog: false });
  for (let i = 0; i < 5; i++) { const b = new T.Mesh(new T.SphereGeometry(1, 14, 10), m); b.scale.set(7 + r() * 7, 4 + r() * 3, 5 + r() * 3); b.position.set((i - 2) * 7 + r() * 3, r() * 2, r() * 3); g.add(b); }
  g.scale.setScalar(esc); return g; }
function ceuDecor(g, noite, hora, r) {
  const P = HORAS[hora] || HORAS.dia;
  if (noite) { for (let i = 0; i < 160; i++) { const a = r() * 2 * PI, e = .12 + r() * 1.2, R = 300, s = r() < .12 ? 1.1 : .55;
      const b = new T.Mesh(new T.SphereGeometry(s, 5, 4), new T.MeshBasicMaterial({ color: '#fff', fog: false })); b.position.set(Math.sin(a) * Math.cos(e) * R, Math.sin(e) * R, Math.cos(a) * Math.cos(e) * R); g.add(b); } }
  else for (let i = 0; i < 11; i++) { const a = r() * 2 * PI, R = 220 + r() * 50, c = nuvem(r, 1.4 + r() * 1.3); c.position.set(Math.sin(a) * R, 55 + r() * 70, Math.cos(a) * R); c.lookAt(0, c.position.y, 0); g.add(c);
    c.traverse(o => { if (o.material && hora !== 'dia') o.material = new T.MeshBasicMaterial({ color: hora === 'tarde' ? '#ffd6b0' : '#ffe0e0', fog: false }); }); }
}
function morros(g, cor, z, n, r) { for (let i = 0; i < n; i++) { const b = ball(1, cor, -150 + i * 300 / n + r() * 20, 0, z - r() * 30); const s = 28 + r() * 40; b.scale.set(s * 1.5, s * .55, s); b.castShadow = false; g.add(b); } }

/* ---------- móveis e peças de interior (todas olham pra +z; gire com ry pra encostar nas outras paredes) ---------- */
function ponha(g, o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; }
function sofa(w, cor, claro) {
  const g = new T.Group(); claro = claro || cor;
  g.add(wbox(w, .8, 2, cor, 0, .4, 0, .22), wbox(w, 1.3, .7, cor, 0, 1.15, -.65, .25), wbox(.6, 1.35, 2, cor, -w / 2 + .3, .85, 0, .25), wbox(.6, 1.35, 2, cor, w / 2 - .3, .85, 0, .25));
  const n = Math.max(2, Math.round((w - 1.2) / 1.7)), cw = (w - 1.2) / n;
  for (let i = 0; i < n; i++) g.add(wbox(cw - .08, .4, 1.5, claro, -w / 2 + .6 + cw * (i + .5), .98, .15, .16));
  g.add(wbox(.8, .8, .3, '#fbbf24', -w / 2 + 1.2, 1.5, -.1, .14), wbox(.8, .8, .3, '#f87171', w / 2 - 1.2, 1.5, -.1, .14)); g.children[g.children.length - 2].rotation.z = .2; g.children[g.children.length - 1].rotation.z = -.2;
  return g; }
function estante(w, h, r, cor = '#8b5a2b') {
  const g = new T.Group(), rows = Math.max(2, Math.round(h / 1.2)), rh = h / rows;
  g.add(wbox(.14, h, .9, cor, -w / 2, h / 2, 0, .03), wbox(.14, h, .9, cor, w / 2, h / 2, 0, .03), wbox(w, h, .08, '#6b4423', 0, h / 2, -.42, .02));
  for (let i = 0; i <= rows; i++) g.add(wbox(w, .12, .9, cor, 0, i * rh + .06, 0, .03));
  for (let i = 0; i < rows; i++) { let x = -w / 2 + .25; while (x < w / 2 - .5) { const bw = .18 + r() * .16, bh = rh * (.55 + r() * .35);
      if (r() < .12) { g.add(ball(.2, pick(r, PAL), x + .2, i * rh + .12 + .2, .1)); x += .5; continue; }
      g.add(wbox(bw, bh, .55, pick(r, PAL), x + bw / 2, i * rh + .12 + bh / 2, .05, .02)); x += bw + .02; } }
  return g; }
function quadro(w, h, r, moldura = '#fef3c7') {
  const g = new T.Group(); g.add(wbox(w + .3, h + .3, .1, moldura, 0, 0, 0, .04)); g.add(decal(arteTex(r), w, h, 0, 0, .06)); return g; }
function tvSet(w, tipoTela) {
  const g = new T.Group(); const h = w * .56;
  g.add(wbox(w + .6, 1.1, 1.3, '#5b3a1e', 0, .55, 0, .08), wbox(w + .3, h + .3, .3, '#0f172a', 0, 1.1 + h / 2 + .35, 0, .08), wbox(.8, .25, .5, '#1f2937', 0, 1.2, .1, .04));
  const tela = cvs(256, 144, (c, W, H) => { const gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#2563eb'); gr.addColorStop(.5, '#7c3aed'); gr.addColorStop(1, '#ec4899'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(W * .3, H * .45, 22, 0, 2 * PI); c.fill(); c.fillRect(W * .5, H * .3, 70, 12); c.fillRect(W * .5, H * .5, 50, 12); });
  g.add(decal(tela, w, h, 0, 1.1 + h / 2 + .35, .17, 0, false, true));
  return g; }
function planta(h = 2.2, vasoCor = '#c2410c') {
  const g = new T.Group(); g.add(cyl(.5, .38, .8, vasoCor, 0, .4, 0, 14));
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, c = cyl(0, .22, h * .7, '#2f9e44', Math.sin(a) * .28, .8 + h * .3, Math.cos(a) * .28, 6); c.rotation.set(Math.cos(a) * .55, 0, -Math.sin(a) * .55); g.add(c); }
  return g; }
function luminariaPe(noite) { const g = new T.Group(); g.add(cyl(.35, .4, .1, '#374151', 0, .05, 0, 12), cyl(.05, .05, 3.6, '#6b7280', 0, 1.9, 0, 8), cyl(.28, .55, .8, noite ? glowF('#ffe9a8') : mat('#fde68a'), 0, 3.8, 0, 16)); return g; }
function relogio(r) { const g = new T.Group(); g.add(cyl(.62, .62, .12, '#fff', 0, 0, 0, 28)); g.children[0].rotation.x = PI / 2; g.add(decal(cvs(128, 128, (c) => { c.strokeStyle = '#111'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * PI / 6; c.beginPath(); c.moveTo(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50); c.lineTo(64 + Math.sin(a) * 58, 64 - Math.cos(a) * 58); c.stroke(); } c.lineWidth = 7; c.beginPath(); c.moveTo(64, 64); c.lineTo(64, 24); c.stroke(); c.beginPath(); c.moveTo(64, 64); c.lineTo(92, 74); c.stroke(); }), 1.2, 1.2, 0, 0, .07)); return g; }
function escuro(c, k = .84) { return '#' + new T.Color(c).multiplyScalar(k).getHexString(); }
function cortinas(w, h, cor, y, x = 0, z = 0) {
  const g = new T.Group(); const rod = cyl(.06, .06, w + .8, '#6b4423', 0, h, 0, 8); rod.rotation.z = PI / 2; g.add(rod);
  for (const s of [-1, 1]) { g.add(wbox(.95, h, .22, cor, s * (w / 2 - .1), h / 2, 0, .1)); for (let i = 0; i < 3; i++) g.add(wbox(.08, h - .1, .26, escuro(cor), s * (w / 2 - .45 + i * .3), h / 2, 0, .03)); }
  g.position.set(x, y, z); return g; }
function mesaJanta(r) {
  const g = new T.Group(); g.add(wbox(3.4, .15, 2.2, '#9a6b3a', 0, 1.45, 0, .05)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(wbox(.18, 1.4, .18, '#6b4423', sx * 1.5, .7, sz * .9, .04));
  for (const sx of [-.8, .8]) for (const sz of [-1.6, 1.6]) g.add(wbox(.9, .1, .9, '#c2410c', sx, .95, sz, .04), wbox(.9, 1.0, .1, '#c2410c', sx, 1.5, sz + (sz > 0 ? .4 : -.4), .04), wbox(.08, .9, .08, '#7c2d12', sx - .35, .45, sz - .35, .02), wbox(.08, .9, .08, '#7c2d12', sx + .35, .45, sz + .35, .02));
  g.add(cyl(.5, .5, .06, '#f8fafc', -.6, 1.56, 0, 16), cyl(.5, .5, .06, '#f8fafc', .6, 1.56, 0, 16), cyl(.18, .14, .5, '#3b82f6', 0, 1.8, 0, 10), ball(.24, '#ef4444', 0, 2.1, 0));
  return g; }
function carteira(cor = '#c99a5b') { const g = new T.Group(); g.add(wbox(2.2, .14, 1.3, cor, 0, 1.45, 0, .05), wbox(.12, 1.4, .12, '#475569', -.95, .7, -.5, .03), wbox(.12, 1.4, .12, '#475569', .95, .7, -.5, .03), wbox(.12, 1.4, .12, '#475569', -.95, .7, .5, .03), wbox(.12, 1.4, .12, '#475569', .95, .7, .5, .03));
  g.add(wbox(.9, .1, .9, '#3b82f6', 0, .95, 1.4, .04), wbox(.9, .8, .1, '#3b82f6', 0, 1.35, 1.85, .04), wbox(.1, .95, .1, '#475569', -.35, .47, 1.2, .02), wbox(.1, .95, .1, '#475569', .35, .47, 1.65, .02)); return g; }
function ursinho(cor = '#b45309') { const g = new T.Group(); g.add(ball(.5, cor, 0, .5, 0), ball(.36, cor, 0, 1.2, 0), ball(.14, cor, -.3, 1.5, 0), ball(.14, cor, .3, 1.5, 0), ball(.16, '#fde68a', 0, 1.12, .3), ball(.05, '#111', -.12, 1.28, .32), ball(.05, '#111', .12, 1.28, .32), ball(.18, cor, -.55, .55, .15), ball(.18, cor, .55, .55, .15), ball(.2, cor, -.3, .1, .35), ball(.2, cor, .3, .1, .35)); return g; }
function tapete(r, cor, cor2, rd = 3.2) { const g = new T.Group(); const a = cyl(rd, rd, .05, cor, 0, .03, 0, 40), b = cyl(rd * .7, rd * .7, .06, cor2, 0, .035, 0, 40), c = cyl(rd * .38, rd * .38, .07, cor, 0, .04, 0, 40); a.castShadow = b.castShadow = c.castShadow = false; g.add(a, b, c); return g; }
function luzinhasParede(g, x0, x1, y, z, ry, noite, r) { const s = new T.Group(); luzinhas(s, x0, x1, y, 0, 16, true, r, .5); ponha(g, s, 0, 0, z, ry); if (!noite) s.traverse(o => { if (o.material && o.material.isMeshBasicMaterial) o.material = new T.MeshBasicMaterial({ color: o.material.color, fog: false }); }); }

function windowsTex(base, win, r, noite, apagado) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 256);
  g.fillStyle = 'rgba(0,0,0,.08)'; for (let y = 0; y < 256; y += 34) g.fillRect(0, y + 30, 128, 4);
  for (let y = 12; y < 244; y += 34) for (let x = 12; x < 116; x += 30) {
    const on = noite ? (!apagado && r() < .35) : true;
    g.fillStyle = '#f8fafc'; g.fillRect(x - 3, y - 3, 26, 30);
    g.fillStyle = noite ? (on ? win : '#111827') : win; g.fillRect(x, y, 20, 24);
    if (on || !noite) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 2, y + 2, 6, 20); g.fillStyle = '#f8fafc'; g.fillRect(x + 9, y, 2, 24); g.fillRect(x, y + 11, 20, 2); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function paredes(g, cor, piso, w, d, h, o = {}) {
  const r = rng(11);
  g.add(box(w, .2, d, '#6b4a2b', 0, -.1, 0));
  const fora = chao(o.fora || '#2a2330', 90); fora.position.y = -.12; g.add(fora);
  const chaoPlano = plano(w, d, o.tipoPiso || 'madeira', piso, o.piso2 || piso, o.tile || 4, .012); g.add(chaoPlano);
  g.add(box(w, h, .3, cor, 0, h / 2, -d / 2), box(.3, h, d, cor, -w / 2, h / 2, 0), box(.3, h, d, cor, w / 2, h / 2, 0));
  g.add(box(w, h, .3, cor, 0, h / 2, d / 2)); g.children[g.children.length - 1].userData.frente = true;
  g.add(box(w, .3, d, cor, 0, h + .15, 0)); g.children[g.children.length - 1].userData.frente = true;
  const pp = o.papel || ['listras', cor, cor];
  const mk = (len, x, z, ry) => { const t = papelTex(pp[0], pp[1], pp[2], len / 4, h / 4); const m = new T.Mesh(new T.PlaneGeometry(len, h), new T.MeshLambertMaterial({ map: t })); m.position.set(x, h / 2, z); m.rotation.y = ry; m.receiveShadow = true; return m; };
  g.add(mk(w - .3, 0, -d / 2 + .16, 0), mk(d - .3, -w / 2 + .16, 0, PI / 2), mk(d - .3, w / 2 - .16, 0, -PI / 2));
  const lamb = o.lambri || '#e8dcc6', lh = 2.4;           // lambri + rodapé + moldura
  g.add(wbox(w - .3, lh, .1, lamb, 0, lh / 2, -d / 2 + .2, .02), wbox(d - .3, lh, .1, lamb, -w / 2 + .2, lh / 2, 0, .02), wbox(d - .3, lh, .1, lamb, w / 2 - .2, lh / 2, 0, .02));
  g.children[g.children.length - 2].rotation.y = PI / 2; g.children[g.children.length - 1].rotation.y = PI / 2;
  g.add(wbox(w - .3, .22, .16, '#fff', 0, lh + .05, -d / 2 + .22, .03), wbox(d - .3, .22, .16, '#fff', -w / 2 + .22, lh + .05, 0, .03), wbox(d - .3, .22, .16, '#fff', w / 2 - .22, lh + .05, 0, .03));
  g.children[g.children.length - 2].rotation.y = PI / 2; g.children[g.children.length - 1].rotation.y = PI / 2;
  g.add(wbox(w - .3, .3, .16, '#6b4423', 0, .15, -d / 2 + .22, .03), wbox(d - .3, .3, .16, '#6b4423', -w / 2 + .22, .15, 0, .03), wbox(d - .3, .3, .16, '#6b4423', w / 2 - .22, .15, 0, .03));
  g.children[g.children.length - 2].rotation.y = PI / 2; g.children[g.children.length - 1].rotation.y = PI / 2;
}
function janela(g, x, y, z, P, noite, ry = 0) {
  const j = new T.Group();
  j.add(wbox(3.8, 3.0, .16, '#f8fafc', 0, 0, 0, .05));
  const v = box(3.4, 2.6, .2, glow(noite ? '#0b1533' : P.ceu[0]), 0, 0, .02); v.castShadow = false; j.add(v);
  if (!noite) { j.add(ball(.35, glow('#ffffff'), -.7, .4, .13)); j.children[j.children.length - 1].scale.set(1.7, .6, .1); }
  else { for (let i = 0; i < 8; i++) j.add(ball(.04, glow('#fff'), -1.4 + (i * 53 % 28) / 10, -1 + (i * 37 % 20) / 10, .14)); }
  j.add(wbox(.12, 2.6, .26, '#f8fafc', 0, 0, .05, .03), wbox(3.4, .12, .26, '#f8fafc', 0, 0, .05, .03), wbox(4.1, .16, .5, '#f8fafc', 0, -1.58, .22, .04));
  ponha(g, j, x, y, z, ry);
}
function porta(g, x, z, ry, cor = '#8b5a2b') { const p = new T.Group(); p.add(wbox(2.2, 4.6, .12, '#f8fafc', 0, 2.3, 0, .04), wbox(1.9, 4.3, .2, cor, 0, 2.15, .04, .06), wbox(1.3, 1.7, .08, escuro(cor, .8), 0, 3.1, .15, .04), wbox(1.3, 1.7, .08, escuro(cor, .8), 0, 1.2, .15, .04), ball(.1, '#facc15', .7, 2.2, .2));
  ponha(g, p, x, 0, z, ry); }


const at = (m, x, z) => { m.position.x = x; m.position.z = z; return m; };
const LOJAS = [['SORVETE', '#a855f7'], ['PADARIA', '#f59e0b'], ['MERCADO', '#16a34a'], ['FARMÁCIA', '#0ea5e9'], ['PIZZA', '#dc2626'], ['CAFÉ', '#92400e'], ['CABELO & UNHAS', '#ec4899'], ['LANCHES', '#ea580c'], ['LIVRARIA', '#1d4ed8'], ['BRINQUEDOS', '#e11d48'], ['FLORES', '#db2777'], ['BANCO', '#0f766e'], ['CINEMA', '#7c3aed'], ['HOTEL', '#b45309'], ['ADVOCACIA', '#334155']];
function vitrineTex(r, noite) {
  return cvs(256, 160, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, noite ? '#ffe9b0' : '#d9e6ee'); gr.addColorStop(1, noite ? '#f7c873' : '#b7c9d6'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, H * .72, W, H * .28);
    for (let s = 0; s < 3; s++) { g.fillStyle = 'rgba(90,60,30,.8)'; g.fillRect(14, 28 + s * 38, W - 28, 5); for (let x = 20; x < W - 36; x += 20 + r() * 14) { g.fillStyle = pick(r, PAL); const hh = 10 + r() * 18; g.fillRect(x, 28 + s * 38 - hh, 12 + r() * 8, hh); } }
    g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(80, 0); g.lineTo(30, H); g.lineTo(0, H); g.closePath(); g.fill(); });
}
const CENARIOS = {
  cidade(g, P, r, noite, apagado, hora) {
    g.add(plano(240, 240, 'calcada', '#aeb4bb', '#9aa1a9', 6, -.02));
    g.add(box(8, .06, 120, '#3f4652', 0, .0, 0)); g.add(plano(8, 120, 'asfalto', '#454c58', '#454c58', 8, .035));
    for (const s of [-1, 1]) { g.add(box(3.2, .16, 120, '#c9ccd1', s * 5.6, .03, 0)); g.add(at(plano(3.2, 120, 'calcada', '#d4d7dc', '#b9bec6', 1.6, .115), s * 5.6, 0)); g.add(box(.28, .22, 120, '#eceff3', s * 4.1, .1, 0)); g.add(box(.12, .05, 120, '#f8fafc', s * 3.75, .04, 0)); }
    for (let x = -3.3; x <= 3.4; x += 1.1) g.add(box(.6, .1, 4.2, '#f8fafc', x, .045, 0));
    for (let z = -58; z < 58; z += 4) if (Math.abs(z) > 3.5) g.add(box(.18, .09, 1.8, '#f5c518', 0, .045, z));
    for (const z of [-30, 24]) { g.add(cyl(.55, .55, .02, '#2b2f36', -1.4, .05, z, 16)); }
    const cores = ['#e9d8a6', '#e8a091', '#9fc5b5', '#b8a4d4', '#efe9dc', '#8fb3d9', '#f2c46d', '#a7d3c0'];
    let li = 0;
    for (const s of [-1, 1]) for (let z = -58; z < 42;) {
      const w = 8 + r() * 4, h = 8 + r() * 15, cor = pick(r, cores);
      const t = windowsTex(cor, P.janela, r, noite, apagado), zc = z + w / 2;
      g.add(box(9, h, w, new T.MeshLambertMaterial({ map: t }), s * 11.8, h / 2, zc));
      const f = new T.Group(); f.position.set(s * 7.3, 0, zc); f.rotation.y = -s * PI / 2; g.add(f);
      const [nome, cl] = LOJAS[li++ % LOJAS.length], lw = w - 1.4;
      f.add(decal(vitrineTex(r, noite || apagado === false && false), lw, 3.1, 0, 2.05, .04));
      f.add(wbox(lw + .5, .3, .35, '#f1f5f9', 0, 3.75, .1, .05), wbox(.28, 3.7, .3, '#f1f5f9', -lw / 2 - .15, 1.85, .1, .05), wbox(.28, 3.7, .3, '#f1f5f9', lw / 2 + .15, 1.85, .1, .05));
      const mk = cvs(64, 32, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff' : cl; c.fillRect(i * 8, 0, 8, 32); } });
      const tol = new T.Mesh(rgeo(lw + .6, .12, 1.7, .05), new T.MeshLambertMaterial({ map: rep(mk, 1, 1) })); tol.position.set(0, 3.95, .9); tol.rotation.x = .3; tol.castShadow = true; f.add(tol);
      f.add(wbox(lw * .72, 1.0, .2, '#1f2937', 0, 4.95, .12, .06), placa(nome, cl, '#fff', lw * .66, .86, 0, 4.95, .24));
      f.add(wbox(1.3, 2.9, .12, '#1f2937', lw / 2 - 1.2, 1.5, .08, .04));
      const bx = lw / 2 - .1; f.add(wbox(.1, .1, 1.5, '#1f2937', bx, 6.0, .8, .03), wbox(.18, 1.0, 1.3, '#fff', bx, 5.3, .8, .06));
      f.add(decal(placaTex(pick(r, ['ABERTO', 'OFERTA', '24H', 'NOVO']), cl, '#fff', 1.2, .9), 1.2, .9, bx - .1, 5.3, .8, -PI / 2, true), decal(placaTex(nome.split(' ')[0], cl, '#fff', 1.2, .9), 1.2, .9, bx + .1, 5.3, .8, PI / 2, true));
      for (const sx of [-1, 1]) f.add(vaso(sx * (lw / 2 - 2.6), 1.45, r, 1));
      const nj = 1 + (r() * 3 | 0); for (let i = 0; i < nj; i++) { const yy = 6.8 + r() * Math.max(0, h - 8.5), xx = (r() - .5) * (w - 3);
        if (yy < h - 1.2) { if (r() < .5) f.add(wbox(1.1, .7, .7, '#e2e8f0', xx, yy, .4, .08)); else { f.add(wbox(2.6, .14, 1.0, '#94a3b8', xx, yy - 1.1, .55, .04), wbox(2.6, .6, .06, '#94a3b8', xx, yy - .8, 1.0, .02)); for (let k = 0; k < 4; k++) f.add(ball(.16, pick(r, ['#fb7185', '#fde047', '#f472b6']), xx - 1 + k * .66, yy - .62, .7)); } } }
      f.add(wbox(w + .2, .5, .5, '#e2e8f0', 0, h + .1, .1, .05));
      if (h > 14 && r() < .6) { f.add(cyl(.9, .9, 1.8, '#9a6b3a', 1, h + 1.2, -3, 12), cyl(0, 1.1, .7, '#7c4a21', 1, h + 2.4, -3, 12)); }
      z += w + .6; }
    for (let i = 0; i < 7; i++) { const h = 18 + r() * 24; g.add(box(8, h, 8, new T.MeshLambertMaterial({ map: windowsTex(pick(r, ['#cdd6df', '#dbc7a8', '#b9c7dc']), P.janela, r, noite, apagado) }), -30 + i * 10, h / 2, -70)); }
    for (let i = 0; i < 8; i++) { const h = 26 + r() * 30; g.add(box(10, h, 10, new T.MeshLambertMaterial({ map: windowsTex('#aeb9c8', P.janela, r, noite, apagado) }), -40 + i * 11, h / 2, -86)); }
    morros(g, noite ? '#101c2e' : '#7bb26a', -130, 8, r);
    for (let z = -50; z < 36; z += 7.5) { if (Math.abs(z) < 5) continue; g.add(arvore(-6.55, z + r() * 3, r), arvore(6.55, z + 3.5 + r() * 3, r)); }
    for (const z of [-46, -33, -21, -9, 6, 18, 30]) g.add(poste(-4.4, z, noite && !apagado, 0), poste(4.4, z + 3, noite && !apagado, PI));
    for (const z of [-40, -12, 12, 34]) { g.add(banco(6.9, z, -PI / 2)); g.add(lixeira(6.9, z + 2.2)); }
    for (const z of [-18, 9, 28]) g.add(hidrante(4.45, z), hidrante(-4.45, z - 5));
    g.add(semaforo(4.6, -3.8, noite), semaforo(-4.6, 3.8, noite)); g.children[g.children.length - 1].rotation.y = PI;
    g.add(placaPare(4.6, 14), abrigo(6.2, -26, -PI / 2), caixaCorreio(-4.5, 15));
    const cc = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#a855f7', '#f8fafc', '#f97316'];
    for (const [x, z, ry] of [[-3.1, -52, 0], [3.2, -47, PI], [-3.2, -38, 0], [3.2, -33, PI], [-3.2, 12, 0], [3.2, 18, PI], [-3.2, 27, 0], [3.2, 35, PI], [3.2, -14, PI], [-3.2, -24, 0]]) g.add(carro(x, z, ry, pick(r, cc)));
    for (const z of [-34, -16, 12, 26]) luzinhas(g, -7.2, 7.2, 8.6, z, 16, noite, r);
    for (const sx of [-1, 1]) for (const z of [-22, -2, 20]) g.add(arbusto(sx * 7.0, z, r, '#3f8f3a', 'mix', .8));
    return { x: [-6.9, 6.9], z: [-45, 38] };
  },
  praca(g, P, r, noite, apagado, hora) {
    g.add(plano(240, 240, 'grama', '#62a64a', '#58993f', 8, -.01)); g.add(plano(5, 90, 'calcada', '#e3d7bd', '#cbbd9d', 1.25, .02)); g.add(at(plano(70, 5, 'calcada', '#e3d7bd', '#cbbd9d', 1.25, .021), 0, -8));
    g.add(cyl(4.2, 4.2, .9, '#d6d3cd', 0, .45, -8, 36), cyl(3.8, 3.8, .95, '#3b9fd8', 0, .5, -8, 36), cyl(.45, .6, 2.2, '#d6d3cd', 0, 1.6, -8, 16), cyl(1.6, 1.0, .35, '#d6d3cd', 0, 2.6, -8, 24), cyl(1.4, 1.4, .1, '#4aaee8', 0, 2.8, -8, 24));
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, c = cyl(.03, .1, 1.6, new T.MeshLambertMaterial({ color: '#bfe8ff', transparent: true, opacity: .6 }), Math.sin(a) * 2.2, 1.7, -8 + Math.cos(a) * 2.2, 6); c.rotation.set(Math.cos(a) * .5, 0, -Math.sin(a) * .5); g.add(c); }
    for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; g.add(ball(.32, pick(r, ['#fb7185', '#fde047', '#f472b6', '#fb923c', '#a78bfa']), Math.sin(a) * 5.5, .35, -8 + Math.cos(a) * 5.5)); }
    for (let i = 0; i < 34; i++) { const x = (r() < .5 ? -1 : 1) * (6 + r() * 30), z = -42 + r() * 66; if (Math.abs(z + 8) < 5 && Math.abs(x) < 20) continue; g.add(arvore(x, z, r, pick(r, ['#4f9d3a', '#3f8f3a', '#5fae43']))); }
    for (let i = 0; i < 22; i++) g.add(arbusto((r() < .5 ? -1 : 1) * (4 + r() * 24), -36 + r() * 56, r, '#3f8f3a', r() < .6 ? 'mix' : null, .9));
    for (const z of [-26, -18, -2, 8]) g.add(banco(-3.6, z, PI / 2), banco(3.6, z + 4, -PI / 2), lixeira(-3, z + 2));
    for (const z of [-30, -14, 4, 16]) g.add(poste(-3, z, noite && !apagado, 0), poste(3, z + 3, noite && !apagado, PI));
    for (const sx of [-1, 1]) for (let z = -44; z < 20; z += 9) { if (Math.abs(z + 8) < 6) continue; g.add(wbox(.9, .9, 7, '#2f7d32', sx * 3.1, .45, z + 3.5, .3)); for (let k = 0; k < 4; k++) g.add(ball(.1, pick(r, ['#fb7185', '#fde047', '#f9a8d4', '#fff']), sx * 3.1 + (r() - .5) * .6, .95, z + .6 + k * 1.7)); }
    // parquinho
    const sw = new T.Group(); sw.add(wbox(.25, 4.2, .25, '#ef4444', -2.5, 2.1, 0, .05), wbox(.25, 4.2, .25, '#ef4444', 2.5, 2.1, 0, .05), wbox(5.4, .25, .25, '#ef4444', 0, 4.15, 0, .05));
    for (const x of [-1, 1]) { sw.add(cyl(.025, .025, 3.4, '#6b7280', x - .5, 2.4, 0, 6), cyl(.025, .025, 3.4, '#6b7280', x + .5, 2.4, 0, 6), wbox(1.2, .1, .5, '#2563eb', x, .7, 0, .04)); } sw.position.set(-16, 0, -14); g.add(sw);
    const sl = new T.Group(); sl.add(wbox(1.6, .15, 1.6, '#facc15', 0, 3, 0, .04), wbox(.14, 3, .14, '#2563eb', -.7, 1.5, -.7, .03), wbox(.14, 3, .14, '#2563eb', .7, 1.5, -.7, .03), wbox(1.2, .2, 3.2, '#ef4444', 0, 1.5, 2.1, .06)); sl.children[3].rotation.x = -.6; sl.position.set(-12, 0, -20); g.add(sl);
    const q = new T.Group(); q.add(cyl(.07, .07, 2.6, '#6b7280', 0, 1.3, 0, 8)); const gd = cyl(2.2, 0, 1.2, '#ef4444', 0, 2.9, 0, 12); gd.scale.y = .8; q.add(gd, wbox(1.2, .5, .9, '#fff', 0, .5, 0, .08)); q.position.set(14, 0, -6); g.add(q);
    g.add(carrinho(18, -2, r));
    morros(g, noite ? '#101c2e' : '#78ad66', -130, 8, r);
    for (let i = 0; i < 9; i++) { const h = 12 + r() * 14; g.add(box(10, h, 9, new T.MeshLambertMaterial({ map: windowsTex(pick(r, ['#e9d8a6', '#d7b9a8', '#b8c6dc']), P.janela, r, noite, apagado) }), -48 + i * 12, h / 2, -64)); }
    luzinhas(g, -3, 3, 7.2, -22, 14, noite, r, 1);
    return { x: [-14, 14], z: [-32, 30] };
  },
  floresta(g, P, r, noite) {
    g.add(plano(240, 240, 'terra', '#2f4a2a', '#26391f', 8, -.01)); g.add(plano(3.6, 90, 'terra', '#7a6648', '#5f4e36', 1.2, .02));
    for (let i = 0; i < 80; i++) { const x = (r() < .5 ? -1 : 1) * (4.4 + r() * 32), z = -48 + r() * 72; g.add(r() < .78 ? pinheiro(x, z, r, pick(r, ['#1f4d2b', '#265c33', '#1a4226'])) : arvore(x, z, r, '#2f6a35')); }
    for (let i = 0; i < 46; i++) { const x = (r() < .5 ? -1 : 1) * (4.4 + r() * 7), z = -40 + r() * 66; g.add(r() < .6 ? pinheiro(x, z, r, pick(r, ['#1f4d2b', '#265c33'])) : arvore(x, z, r, '#2f6a35')); }
    for (let i = 0; i < 30; i++) { const x = (r() < .5 ? -1 : 1) * (2.6 + r() * 14), z = -44 + r() * 70; g.add(arbusto(x, z, r, pick(r, ['#2d6a30', '#3a7a34', '#245c2c']), null, .9)); }
    for (let i = 0; i < 26; i++) { const x = (r() < .5 ? -1 : 1) * (2.4 + r() * 10), z = -40 + r() * 64, s = .4 + r() * 1.1; const b = ball(1, pick(r, ['#6b7280', '#78716c', '#57534e']), x, s * .4, z); b.scale.set(s, s * .65, s * .85); b.rotation.y = r() * 3; g.add(b); }
    for (let i = 0; i < 6; i++) { const x = (r() < .5 ? -1 : 1) * (3 + r() * 6), z = -36 + r() * 52, t = cyl(.4, .45, 3.4, '#5b3a1e', x, .45, z, 10); t.rotation.z = PI / 2; t.rotation.y = r() * 3; g.add(t); }
    for (let i = 0; i < 40; i++) { const x = (r() < .5 ? -1 : 1) * (2.2 + r() * 12), z = -42 + r() * 66, m = new T.Group(); m.add(cyl(.1, .13, .45, '#f1e7d0', 0, .22, 0, 8), (() => { const c = ball(.34, '#dc2626', 0, .5, 0); c.scale.y = .6; return c; })(), ball(.06, '#fff', .1, .66, .12), ball(.06, '#fff', -.12, .62, -.1)); m.position.set(x, 0, z); g.add(m); }
    for (let i = 0; i < 70; i++) { const x = (r() < .5 ? -1 : 1) * (2 + r() * 20), z = -44 + r() * 70; for (let k = 0; k < 3; k++) g.add(cyl(0, .09, .6 + r() * .4, '#4d8f3a', x + k * .12, .3, z + r() * .2, 4)); }
    if (noite) for (let i = 0; i < 40; i++) g.add(ball(.07, glow('#d9ff6a'), (r() * 2 - 1) * 14, .8 + r() * 3.6, -38 + r() * 56));
    g.add(placaMadeira(2.6, 0, 6, r));
    morros(g, noite ? '#0b1a14' : '#3d6a3a', -110, 8, r);
    return { x: [-3.8, 3.8], z: [-35, 26] };
  },
  praia(g, P, r, noite, apagado, hora) {
    g.add(plano(240, 240, 'areia', '#efd9a7', '#d9c18a', 6, -.01));
    g.add(box(240, .12, 120, '#2a9fc4', 0, .03, -72)); g.add(box(240, .14, 1.6, '#e9fbff', 0, .05, -12)); g.add(box(240, .1, 1.2, '#cdf1ff', 0, .05, -17)); g.add(box(240, .1, 1, '#b7e9fb', 0, .05, -24));
    for (let i = 0; i < 12; i++) { const x = (i % 2 ? 1 : -1) * (6.5 + r() * 7), z = -6 + (i >> 1) * 6 + r() * 3, h = 4 + r() * 2; const tr = new T.Group();
      for (let k = 0; k < 4; k++) tr.add(cyl(.2 - k * .015, .26 - k * .015, h / 4, '#7a5530', k * .1, h / 8 + k * h / 4, 0, 8));
      for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI, f = cyl(0, .35, 3, '#2f8f3a', Math.sin(a) * 1.2 + .3, h + .1, Math.cos(a) * 1.2, 4); f.rotation.set(Math.cos(a) * 1.2, 0, -Math.sin(a) * 1.2); f.scale.z = .35; tr.add(f); }
      tr.add(ball(.2, '#6b4423', .2, h - .2, .15), ball(.2, '#6b4423', .0, h - .2, -.2)); tr.position.set(x, 0, z); g.add(tr); }
    for (let i = 0; i < 16; i++) { const x = (i % 2 ? 1 : -1) * (3.7 + r() * 3.2), z = -10 + (i >> 1) * 5 + r() * 1.5, u = new T.Group(); const c = pick(r, PAL);
      const mk = cvs(64, 32, (cc) => { for (let k = 0; k < 8; k++) { cc.fillStyle = k % 2 ? '#fff' : c; cc.fillRect(k * 8, 0, 8, 32); } });
      u.add(cyl(.06, .06, 3.2, '#e5e7eb', 0, 1.6, 0, 8)); const top = new T.Mesh(new T.ConeGeometry(2.2, .9, 16), new T.MeshLambertMaterial({ map: mk })); top.position.y = 3.3; top.castShadow = true; u.add(top);
      u.add(wbox(1.9, .08, .9, pick(r, PAL), 1.2, .06, 1.2, .03), wbox(1.9, .08, .9, pick(r, PAL), -1.2, .06, 1.3, .03)); u.rotation.z = (r() - .5) * .2; u.position.set(x, 0, z); g.add(u); }
    for (let i = 0; i < 12; i++) { const x = (i % 2 ? 1 : -1) * (2.7 + r() * 3.4), z = -9 + (i >> 1) * 5 + r() * 2, c = new T.Group(); c.add(wbox(.9, .1, 1.8, pick(r, PAL), 0, .5, 0, .04), wbox(.9, .8, .1, pick(r, PAL), 0, .95, -.9, .04)); c.children[1].rotation.x = -.3; c.rotation.y = r() * 3; c.position.set(x, 0, z); g.add(c); }
    const cast = new T.Group(); cast.add(wbox(2.4, .9, 2.4, '#e8cf94', 0, .45, 0, .1), wbox(1.6, .8, 1.6, '#e8cf94', 0, 1.3, 0, .1), cyl(0, .45, .8, '#e8cf94', 0, 2.1, 0, 8), wbox(.3, .6, .1, '#ef4444', .5, 2.7, 0, .02)); cast.position.set(-3.2, 0, -6.5); g.add(cast);
    const tw = new T.Group(); tw.add(wbox(2.6, .2, 2.6, '#f8fafc', 0, 3.4, 0, .04), wbox(.25, 3.4, .25, '#f59e0b', -1.1, 1.7, -1.1, .04), wbox(.25, 3.4, .25, '#f59e0b', 1.1, 1.7, -1.1, .04), wbox(.25, 3.4, .25, '#f59e0b', -1.1, 1.7, 1.1, .04), wbox(.25, 3.4, .25, '#f59e0b', 1.1, 1.7, 1.1, .04), wbox(2.8, 1.2, 2.8, '#ef4444', 0, 4.1, 0, .1), wbox(3.2, .2, 3.2, '#fff', 0, 4.8, 0, .06)); tw.position.set(14, 0, -7); g.add(tw);
    for (let i = 0; i < 3; i++) { const sb = wbox(.5, 4.2, .12, pick(r, PAL), -13 + i * 1.4, 2.1, -4 + i * .4, .05); sb.rotation.z = (r() - .5) * .25; g.add(sb); }
    const barco = new T.Group(); barco.add(wbox(5, 1.2, 2, '#f8fafc', 0, .6, 0, .35), wbox(.14, 4.2, .14, '#6b4423', 0, 3, 0, .03), (() => { const v = wbox(.06, 3.2, 2.4, '#fff', 0, 3.2, .8, .02); return v; })()); barco.position.set(-28, 0, -44); g.add(barco);
    const pier = new T.Group(); pier.add(wbox(3.2, .25, 50, '#9a6b3a', 0, .9, -26, .04)); for (let z = -2; z > -48; z -= 4) pier.add(wbox(.3, 1.4, .3, '#5b3a1e', -1.4, .3, z, .04), wbox(.3, 1.4, .3, '#5b3a1e', 1.4, .3, z, .04), wbox(.12, .9, .12, '#e5e7eb', -1.5, 1.6, z, .03), wbox(.12, .9, .12, '#e5e7eb', 1.5, 1.6, z, .03));
    pier.position.set(-9, 0, -14); g.add(pier);
    for (const [x, z, c] of [[8, -30, '#f8fafc'], [18, -52, '#fde047'], [-22, -36, '#fb7185'], [30, -26, '#38bdf8']]) { const b = new T.Group(); b.add(wbox(4.4, 1.1, 1.8, c, 0, .6, 0, .35), wbox(.12, 4.4, .12, '#6b4423', 0, 3, 0, .03), wbox(.06, 3.3, 2.2, '#fff', 0, 3.1, .9, .02)); b.position.set(x, 0, z); b.rotation.y = r() * .6 - .3; g.add(b); }
    for (let i = 0; i < 9; i++) g.add(ball(.35, pick(r, ['#ef4444', '#f97316', '#fde047']), -26 + i * 6.5, .25, -20 - (i % 3) * 2.5));
    for (let i = 0; i < 7; i++) { const x = -30 + i * 10 + r() * 4, z = -20 - r() * 30, gv = new T.Group(); gv.add(ball(.3, '#fff', 0, 0, 0), ball(.18, '#fff', .3, .1, 0)); gv.children[0].scale.set(1.5, .6, .8); gv.position.set(x, 9 + r() * 8, z); g.add(gv); }
    const ilha = ball(1, '#3f8f3a', 45, 0, -90); ilha.scale.set(20, 7, 12); g.add(ilha); const ilha2 = ball(1, '#e8d49a', 45, 0, -86); ilha2.scale.set(26, 1.4, 16); g.add(ilha2);
    const sol = ball(10, glow(noite ? '#e8eefc' : '#fff1a8'), -60, 55, -190); g.add(sol);
    return { x: [-20, 20], z: [-30, 30] };
  },
  rua_casas(g, P, r, noite, apagado) {
    g.add(plano(240, 240, 'grama', '#6e9c55', '#659149', 8, -.01));
    g.add(box(7, .06, 120, '#454c58', 0, 0, 0)); g.add(plano(7, 120, 'asfalto', '#4a515d', '#4a515d', 7, .035));
    for (let z = -58; z < 58; z += 4) g.add(box(.16, .09, 1.7, '#f5c518', 0, .045, z));
    for (const s of [-1, 1]) { g.add(box(2.4, .14, 120, '#c9ccd1', s * 4.7, .03, 0)); g.add(at(plano(2.4, 120, 'calcada', '#d4d7dc', '#b9bec6', 1.2, .105), s * 4.7, 0));
      let k = 0; for (let z = -50; z < 32; z += 11, k++) {
        const casa = new T.Group(); const cor = pick(r, ['#f3e3b5', '#e7a79b', '#b9d6c3', '#c7d2ee', '#f6d6a8', '#d9c2ee']);
        const fx = -s * 3.5, out = k => fx - s * k;               // fx = fachada voltada pra rua; out(k) = k pra fora dela
        casa.add(wbox(7, 4.6, 7, cor, 0, 2.3, 0, .06), wbox(7.3, .3, 7.3, '#f8fafc', 0, .15, 0, .05), wbox(7.4, .35, 7.4, '#f8fafc', 0, 4.65, 0, .05));
        const rc = pick(r, ['#9b3b2e', '#6b4a8a', '#2f5d8a', '#7a5a2a']), tel = cyl(0, 6.3, 3.2, rc, 0, 6.4, 0, 4); tel.rotation.y = PI / 4; casa.add(tel);
        casa.add(wbox(.9, 2.2, .9, '#a8a29e', s * 1.6, 6.8, -1.6, .06), wbox(1.1, .2, 1.1, '#78716c', s * 1.6, 7.95, -1.6, .04));
        casa.add(wbox(.14, 3.0, 1.6, '#f8fafc', out(.04), 1.5, 0, .04), wbox(.16, 2.7, 1.3, '#8b5a2b', out(.1), 1.35, 0, .05), ball(.1, '#facc15', out(.22), 1.3, .45));
        casa.add(wbox(1.6, .22, 2.6, '#cfd2d8', out(.7), .11, 0, .05), wbox(1.0, .16, 2.2, '#bfc3ca', out(1.4), .08, 0, .05));
        casa.add(wbox(1.6, .14, 2.8, '#fff', out(.7), 3.3, 0, .04), wbox(.14, 3.2, .14, '#fff', out(1.4), 1.6, -1.2, .03), wbox(.14, 3.2, .14, '#fff', out(1.4), 1.6, 1.2, .03));
        for (const wz of [-2.4, 2.4]) { const on = noite && !apagado && r() < .55, cs = pick(r, ['#2f6f73', '#be123c', '#1d4ed8']);
          casa.add(wbox(.14, 1.7, 1.7, '#f8fafc', out(.04), 2.9, wz, .04), wbox(.16, 1.35, 1.35, noite ? (on ? glowF(P.janela) : mat('#111827')) : mat('#9ec9ea'), out(.1), 2.9, wz, .03));
          casa.add(wbox(.16, 1.6, .5, cs, out(.1), 2.9, wz - 1.15, .03), wbox(.16, 1.6, .5, cs, out(.1), 2.9, wz + 1.15, .03), wbox(.34, .3, 1.8, '#8b5a2b', out(.22), 1.95, wz, .04));
          for (let q = 0; q < 4; q++) casa.add(ball(.14, pick(r, ['#fb7185', '#fde047', '#f472b6']), out(.22), 2.25, wz - .6 + q * .4)); }
        casa.add(wbox(4.8, .12, 2.7, '#d4d4d8', out(.6), .06, 5.5, .03));
        if (k % 2 === 0) casa.add(carro(out(.6), 5.5, s * PI / 2, pick(r, ['#ef4444', '#3b82f6', '#f8fafc', '#facc15', '#22c55e'])));
        for (let f = -3.4; f <= 3.5; f += .62) { if (Math.abs(f) < 1.0) continue; casa.add(wbox(.1, .85, .32, '#fff', out(.58), .45, f, .03)); }
        casa.add(wbox(.1, .12, 7, '#fff', out(.58), .75, 0, .02));
        casa.add(arbusto(out(.2), -2.9, r, '#3f8f3a', 'mix', .7), arbusto(out(.2), 2.9, r, '#3f8f3a', 'mix', .7), arvore(out(.5), -4.6, r), caixaCorreio(out(.7), 1.7));
        casa.position.set(s * 10.2, 0, z); g.add(casa); }
      g.add(poste(s * 3.9, -8, noite && !apagado, s > 0 ? PI : 0), poste(s * 3.9, 14, noite && !apagado, s > 0 ? PI : 0), hidrante(s * 3.7, 3));
    }
    for (const s of [-1, 1]) for (let z = -52; z < 34; z += 5.5) { if (Math.abs(z) < 3) continue; g.add(arvore(s * 5.5, z + 2.7, r)); if (r() < .5) g.add(arbusto(s * 5.9, z, r, '#3f8f3a', 'mix', .6)); }
    for (let i = 0; i < 6; i++) { const cs = new T.Group(); const cor = pick(r, ['#f3e3b5', '#e7a79b', '#b9d6c3', '#c7d2ee']); cs.add(wbox(7, 4.6, 7, cor, 0, 2.3, 0, .06)); const tel = cyl(0, 6.3, 3.2, pick(r, ['#9b3b2e', '#6b4a8a', '#2f5d8a']), 0, 6.4, 0, 4); tel.rotation.y = PI / 4; cs.add(tel, wbox(1.5, 2.6, .12, '#8b5a2b', 0, 1.3, 3.55, .04), wbox(1.5, 1.4, .12, '#9ec9ea', -2.1, 2.8, 3.55, .04), wbox(1.5, 1.4, .12, '#9ec9ea', 2.1, 2.8, 3.55, .04)); cs.position.set(-24 + i * 9.6, 0, -62); g.add(cs); }
    morros(g, noite ? '#101c2e' : '#7bb26a', -120, 8, r);
    for (let i = 0; i < 24; i++) g.add(arvore((i % 2 ? 1 : -1) * (22 + r() * 22), -60 + r() * 100, r));
    return { x: [-6.3, 6.3], z: [-42, 30] };
  },
  vazio(g, P, r, noite) { g.add(chao('#101018')); g.add(plano(60, 60, 'ladrilho', '#171722', '#101018', 4, .01)); return { x: [-30, 30], z: [-30, 30] }; },
};
function carrinho(x, z, r) {
  const g = new T.Group(); g.add(wbox(2.6, 1.4, 1.6, '#f8fafc', 0, 1.0, 0, .12), wbox(2.8, .2, 1.8, '#ef4444', 0, 1.8, 0, .06), cyl(.06, .06, 3, '#e5e7eb', 0, 2.6, 0, 8));
  const u = new T.Mesh(new T.ConeGeometry(2, .7, 14), new T.MeshLambertMaterial({ color: '#ef4444' })); u.position.y = 4.2; u.castShadow = true; g.add(u);
  for (const sx of [-1, 1]) { const w = cyl(.38, .38, .14, '#1f2937', sx * 1.0, .38, .5, 14); w.rotation.z = PI / 2; g.add(w); }
  for (let i = 0; i < 4; i++) g.add(ball(.26, pick(r, ['#f472b6', '#fde68a', '#a78bfa', '#fb923c']), -.8 + i * .53, 1.85 + .28, 0));
  g.position.set(x, 0, z); return g; }
function placaMadeira(x, z, ry, r) { const g = new T.Group(); g.add(wbox(.2, 2.4, .2, '#5b3a1e', 0, 1.2, 0, .04), wbox(1.9, .7, .12, '#8b5a2b', 0, 2.3, .1, .04), placa('TRILHA', '#8b5a2b', '#fef3c7', 1.6, .5, 0, 2.3, .18)); g.position.set(x, 0, z); g.rotation.y = .3; return g; }

function escrivaninha(r, noite) {
  const g = new T.Group();
  g.add(wbox(3.4, .15, 1.6, '#b9884f', 0, 1.5, 0, .05), wbox(1.1, 1.45, 1.4, '#9a6b3a', -1.1, .72, 0, .05), wbox(.14, 1.45, 1.4, '#7c522a', 1.55, .72, 0, .04));
  for (let i = 0; i < 3; i++) { g.add(wbox(.9, .35, .06, '#7c522a', -1.1, .3 + i * .45, .72, .03)); g.add(ball(.06, '#facc15', -1.1, .3 + i * .45, .78)); }
  g.add(wbox(1.7, 1.05, .1, '#0f172a', .3, 2.4, -.35, .06), wbox(.2, .5, .2, '#374151', .3, 1.8, -.35, .04));
  g.add(decal(cvs(128, 72, (c, W, H) => { const gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#22d3ee'); gr.addColorStop(1, '#6366f1'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 4; i++) c.fillRect(10, 10 + i * 14, 40 + (i * 23) % 50, 6); }), 1.55, .88, .3, 2.4, -.29, 0, false, true));
  g.add(wbox(1.3, .08, .45, '#1f2937', .3, 1.62, .3, .03), wbox(.35, .1, .25, '#1f2937', 1.2, 1.63, .3, .03), ball(.14, '#ef4444', -.4, 1.7, .4), wbox(.5, .18, .4, '#3b82f6', -1.4, 1.7, -.2, .03), wbox(.4, .14, .3, '#22c55e', -1.4, 1.84, -.2, .03));
  g.add(cyl(.05, .05, .7, '#374151', 1.2, 1.9, -.4, 6), cyl(.2, .35, .35, noite ? glowF('#ffe9a8') : mat('#fde68a'), 1.2, 2.4, -.4, 12));
  g.add(wbox(1.2, .15, 1.1, '#e11d48', .2, .95, 1.5, .06), wbox(1.2, 1.1, .15, '#e11d48', .2, 1.5, 2.0, .06), cyl(.08, .08, .9, '#374151', .2, .45, 1.5, 6));
  return g; }
function lousa(r, w, h) {
  const g = new T.Group(); g.add(wbox(w + .5, h + .5, .22, '#8b5a2b', 0, 0, 0, .05), wbox(w, h, .26, '#1f4d3a', 0, 0, .0, .03), wbox(w + .3, .18, .5, '#8b5a2b', 0, -h / 2 - .2, .25, .04));
  g.add(decal(cvs(512, 160, (c, W, H) => { c.fillStyle = 'rgba(255,255,255,.88)'; c.font = '52px Lilita'; c.textBaseline = 'middle'; c.fillText('BOM DIA, TURMA!', 30, 48); c.font = '40px Lilita'; c.fillStyle = '#fde68a'; c.fillText('2 + 2 = 4', 30, 108); c.fillStyle = '#bae6fd'; c.fillText('A B C', 300, 108); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, 140, W, 14); }), w - .3, (w - .3) * 160 / 512, 0, 0, .14));
  for (let i = 0; i < 3; i++) g.add(wbox(.28, .1, .12, pick(r, ['#fff', '#fde68a', '#fecaca']), -w / 2 + 1 + i * .5, -h / 2 - .06, .45, .03));
  return g; }
function mapaTex() { return cvs(256, 160, (c, W, H) => { c.fillStyle = '#7dd3fc'; c.fillRect(0, 0, W, H); c.fillStyle = '#86efac'; for (const [x, y, w, h] of [[20, 30, 70, 60], [100, 20, 60, 50], [110, 80, 50, 60], [175, 35, 65, 55], [190, 100, 40, 30], [40, 100, 40, 40]]) { c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * PI); c.fill(); } }); }
function muralTex(r) { return cvs(256, 160, (c, W, H) => { c.fillStyle = '#c08a4f'; c.fillRect(0, 0, W, H); for (let i = 0; i < 14; i++) { c.save(); c.translate(20 + (i % 5) * 48, 24 + ((i / 5) | 0) * 46); c.rotate((r() - .5) * .3); c.fillStyle = pick(r, ['#fef08a', '#fbcfe8', '#bae6fd', '#bbf7d0', '#fff']); c.fillRect(0, 0, 38, 34); c.fillStyle = '#ef4444'; c.fillRect(15, -3, 5, 5); c.restore(); } }); }

Object.assign(CENARIOS, {
  quarto(g, P, r, noite) {
    paredes(g, '#b7c4e0', '#a8794a', 12, 12, 16, { papel: ['estrelas', '#c3d0ee', '#ffffff'], lambri: '#eef2fb', piso2: '#966a3d', tile: 4 });
    const lencol = new T.MeshLambertMaterial({ map: papelTex('listras', '#f87171', '#fecaca', 3, 3) });
    g.add(wbox(3.3, .8, 5.5, '#7c4a21', -3.9, .4, -3, .08), wbox(3.0, .45, 5.2, '#f8fafc', -3.9, 1.0, -3, .12), wbox(3.1, .35, 3.6, lencol, -3.9, 1.3, -1.9, .12), wbox(3.5, 2.6, .22, '#7c4a21', -3.9, 1.7, -5.75, .08), wbox(3.5, 1.4, .22, '#7c4a21', -3.9, 1.1, -.2, .08));
    g.add(wbox(1.3, .4, .95, '#fff', -4.6, 1.45, -5.0, .16), wbox(1.3, .4, .95, '#fff', -3.2, 1.45, -5.0, .16));
    ponha(g, ursinho('#b45309'), -3.9, 1.2, -1.2, .4).scale.setScalar(.85);
    g.add(wbox(1.3, 1.35, 1.3, '#9a6b3a', -1.2, .68, -5.2, .06), cyl(.07, .07, .9, '#222', -1.2, 1.8, -5.2, 8), cyl(.38, .62, .65, noite ? glowF('#ffe9a8') : mat('#f1e3b0'), -1.2, 2.5, -5.2, 16), wbox(.5, .5, .5, '#ef4444', -.9, 1.6, -4.8, .06));
    janela(g, 2.2, 3.7, -5.76, P, noite); g.add(cortinas(3.8, 4.8, '#f59e9e', .5, 2.2, -5.55));
    for (const [x, y, w, h] of [[-.2, 4.6, 1.5, 2], [5.0, 4.2, 1.2, 1.7], [-1.9, 4.2, 1.0, 1.0]]) ponha(g, quadro(w, h, r), x, y, -5.76);
    for (const z of [-3, -.2]) ponha(g, quadro(1.5, 1.2, r, '#fef3c7'), -5.78, 4.4, z, PI / 2);
    luzinhasParede(g, -5.7, 5.7, 6.5, -5.72, 0, noite, r);
    ponha(g, escrivaninha(r, noite), 5.0, 0, -3.1, -PI / 2);
    ponha(g, estante(4, 4.8, r), 5.5, 0, 2.2, -PI / 2);
    porta(g, -5.72, 4.0, PI / 2, '#8b5a2b');
    g.add(ball(1, '#7c3aed', 3.6, .8, 3.6)); g.children[g.children.length - 1].scale.set(1.2, .8, 1.2);
    g.add(at(tapete(r, '#e05252', '#fbbf24', 3.1), 1.0, 2.0));
    for (const [x, z, c] of [[-2.6, 1.4, '#ef4444'], [-1.9, 1.9, '#3b82f6'], [2.6, 2.4, '#22c55e'], [3.1, 3.6, '#facc15']]) { const b = wbox(.6, .6, .6, c, x, .3, z, .06); b.rotation.y = x * 3; g.add(b, decal(cvs(64, 64, (cc) => { cc.fillStyle = '#fff'; cc.font = '44px Lilita'; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.fillText(pick(r, ['A', 'B', 'C', 'D']), 32, 34); }), .4, .4, x, .62, z, 0)); g.children[g.children.length - 1].rotation.x = -PI / 2; }
    g.add(ball(.4, '#fb923c', 2.9, .4, 1.0), ball(.4, '#60a5fa', -2.6, .4, 3.4));
    g.add(wbox(.7, .45, 1.1, '#f97316', -2.9, .22, 3.0, .15), wbox(.5, .35, .6, '#fde68a', -2.9, .55, 2.9, .1));
    return { x: [-5.3, 5.3], z: [-5.3, 17], teto: 6.1, dentro: true };
  },
  sala(g, P, r, noite) {
    paredes(g, '#e8d9b8', '#8a6a47', 14, 14, 16, { papel: ['listras', '#efe3c6', '#e3d0a5'], lambri: '#f6efdd', piso2: '#7b5b3d', tile: 4 });
    ponha(g, sofa(6, '#2f6f73', '#3d8b90'), -2.4, 0, -5.7);
    ponha(g, quadro(3.2, 2, r, '#8b5a2b'), -2.4, 4.4, -6.78); ponha(g, quadro(1.1, 1.5, r), -5.4, 4.1, -6.78); ponha(g, quadro(1.1, 1.5, r), .6, 4.1, -6.78);
    janela(g, 3.6, 3.8, -6.76, P, noite); g.add(cortinas(3.8, 5.0, '#c2410c', .4, 3.6, -6.55));
    g.add(at(tapete(r, '#b8473f', '#e8c27a', 3.6), -2.4, -2.6));
    const mc = new T.Group(); mc.add(wbox(3.4, .14, 1.8, '#9a6b3a', 0, .95, 0, .05)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mc.add(wbox(.14, .9, .14, '#6b4423', sx * 1.5, .45, sz * .75, .03));
    mc.add(cyl(.2, .16, .3, '#f8fafc', -.9, 1.17, .1, 12), cyl(.2, .16, .3, '#f8fafc', -.4, 1.17, -.3, 12), wbox(.8, .1, .6, '#2563eb', .5, 1.07, .2, .03), wbox(.7, .08, .5, '#ef4444', .5, 1.16, .2, .03), cyl(.2, .26, .5, '#3b82f6', 1.2, 1.25, -.3, 12), ball(.28, '#fb7185', 1.2, 1.65, -.3)); ponha(g, mc, -2.4, 0, -2.6);
    ponha(g, tvSet(4.2), 6.15, 0, -1.5, -PI / 2);
    ponha(g, estante(5, 6.2, r), -6.5, 0, -1.6, PI / 2);
    ponha(g, mesaJanta(r), 4.0, 0, -3.8);
    ponha(g, relogio(r), -5.2, 5.2, -6.8);
    ponha(g, planta(2.6), -6.2, 0, -6.2); ponha(g, planta(2.2, '#7c3aed'), 6.2, 0, 3.2); ponha(g, luminariaPe(noite), 0.7, 0, -6.0); ponha(g, luminariaPe(noite), 6.3, 0, -4.2);
    porta(g, -6.72, 4.2, PI / 2, '#8b5a2b');
    g.add(wbox(1.5, 1.2, 1.5, '#9a6b3a', -6.0, .6, 1.6, .06), ball(.3, '#fb7185', -6.0, 1.5, 1.6));
    g.add(ball(.5, '#fcd34d', 4.8, .5, 3.5)); g.children[g.children.length - 1].scale.set(1.5, .6, 1.5);
    return { x: [-6.3, 6.3], z: [-6.3, 19], teto: 6.1, dentro: true };
  },
  escola(g, P, r, noite) {
    paredes(g, '#f1ead2', '#d8c9a5', 16, 16, 16, { papel: ['liso', '#f6efd9', '#f6efd9'], lambri: '#2f7a56', tipoPiso: 'ladrilho', piso2: '#c2b08a', tile: 4 });
    ponha(g, lousa(r, 9, 3.2), 0, 3.7, -7.7);
    ponha(g, relogio(r), 6.4, 6.2, -7.8); ponha(g, quadro(2, 1.4, r), -6.5, 6.0, -7.8);
    const bd = new T.Group(); bd.add(wbox(4.6, 2.8, .14, '#8b5a2b', 0, 0, 0, .05), decal(muralTex(r), 4.3, 2.5, 0, 0, .09)); ponha(g, bd, -7.78, 4.2, -3.5, PI / 2);
    const mp = new T.Group(); mp.add(wbox(4.0, 2.6, .14, '#fff', 0, 0, 0, .05), decal(mapaTex(), 3.8, 2.4, 0, 0, .09)); ponha(g, mp, -7.78, 4.2, 2.5, PI / 2);
    for (const z of [-4, 0.4, 4.8]) { janela(g, 7.76, 3.9, z, P, noite, -PI / 2); }
    porta(g, -7.72, 6.2, PI / 2, '#c08a4f');
    const prof = new T.Group(); prof.add(wbox(3.6, .16, 1.7, '#8b5a2b', 0, 1.6, 0, .05), wbox(3.4, 1.55, 1.5, '#7c4a21', 0, .78, -.05, .05), ball(.22, '#ef4444', -1, 1.95, 0), cyl(.22, .2, .35, '#38bdf8', 1.0, 1.9, 0, 10), wbox(.8, .15, .6, '#2563eb', .3, 1.75, .1, .03)); ponha(g, prof, -4.4, 0, -6.0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = [-5.6, -3.3, 3.3, 5.6][i], z = -2.4 + j * 3.2, c = carteira(); ponha(g, c, x, 0, z);
      if ((i + j) % 2 === 0) g.add(wbox(.8, .22, .55, pick(r, PAL), x - .3, 1.64, z + .05, .05)); else g.add(wbox(.7, .5, .3, pick(r, PAL), x + .2, 1.2, z + 2.0, .1));
      g.add(wbox(.28, .06, .9, '#facc15', x + .55, 1.58, z - .1, .02)); }
    ponha(g, estante(4.2, 4.5, r, '#c08a4f'), -7.2, 0, 6.0, PI / 2);
    ponha(g, planta(2.4), 7.0, 0, -6.8); g.add(lixeira(7.0, 5.0, '#2563eb'));
    return { x: [-7.3, 7.3], z: [-7.3, 20], teto: 6.1, dentro: true };
  },
});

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
  const lim = make(set, P, r, noite, !!s.apagado, hora); g.add(set);
  const dentro = !!lim.dentro;
  if (!dentro) ceuDecor(g, noite, hora, rng(3));
  set.traverse(o => { if (o.isMesh && o.castShadow) { o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) < 1.3) o.castShadow = false; } });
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
    if (live) live.g.traverse(o => { if (o.geometry && !o.geometry.userData.guardada) o.geometry.dispose(); });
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
window.sheet = (tempos, cols, tw = 270, th = 480) => {
  const rows = Math.ceil(tempos.length / cols);
  const c = document.createElement('canvas'); c.width = cols * tw; c.height = rows * th;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  tempos.forEach((t, j) => { renderAt(t);
    const x = (j % cols) * tw, y = (j / cols | 0) * th; g.drawImage(out, x + 2, y + 2, tw - 4, th - 4);
    g.fillStyle = '#ffe600'; g.font = `bold ${tw > 300 ? 40 : 22}px sans-serif`; g.fillText(String(j + 1), x + 10, y + (tw > 300 ? 48 : 28)); });
  return c.toDataURL('image/jpeg', .85).slice(23);
};
})();
