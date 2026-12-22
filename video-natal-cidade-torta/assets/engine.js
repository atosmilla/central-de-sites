/* Motor de animação em blocos (9:16) da skill video-natal-cidade-torta.
 * Cópia do motor da video-nessa-cidade + a parte de Natal (procure por "NATAL").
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
    case 'oco': for (const x of [L - 4, R + 4]) { g.beginPath(); g.ellipse(x, EY, 30, 36, 0, 0, 2 * PI); g.fill(); g.save(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, EY + 2, 7, 0, 2 * PI); g.fill(); g.restore(); }   // NATAL: olhos fundos e sorriso de orelha a orelha
      g.beginPath(); g.moveTo(44, 150); g.quadraticCurveTo(128, 208, 212, 150); g.quadraticCurveTo(128, 262, 44, 150); g.fill();
      g.fillStyle = '#f5f0dc'; for (let i = 0; i < 9; i++) { const x = 62 + i * 15, y = 166 + Math.sin((i + .5) / 9 * PI) * 16; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 13, y - 6); g.lineTo(x + 6.5, y + 13); g.fill(); } break;
    case 'espiando': line(L - 24, EY, L + 24, EY); line(66, 70, 112, 78); big(R, EY, 26, 10); line(150, 56, 194, 46); line(104, MY + 8, 152, MY + 2); break;   // NATAL: um olho fechado, outro aberto
    case 'boneco': for (const x of [L, R]) { g.beginPath(); g.arc(x, EY, 25, 0, 2 * PI); g.fill(); g.save(); g.strokeStyle = '#8b8b95'; g.lineWidth = 4; g.beginPath(); g.arc(x, EY, 18, 0, 2 * PI); g.stroke(); g.fillStyle = '#e5e5ea'; for (const [a, b] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) { g.beginPath(); g.arc(x + a, EY + b, 3.4, 0, 2 * PI); g.fill(); } g.restore(); }   // NATAL: olhos de botão e boca costurada
      g.lineWidth = 6; g.beginPath(); g.moveTo(66, 166); g.quadraticCurveTo(128, 216, 190, 166); g.stroke(); for (let i = 0; i < 8; i++) { const k = (i + .5) / 8, x = 66 + k * 124, y = 166 + 4 * k * (1 - k) * 25; line(x, y - 11, x, y + 11); } break;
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
  else if (/^\d{1,2}$/.test(tipo)) { g.font = '108px Lilita'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tipo, 64, 70); }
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
  const hm = pm(hair, { side: T.DoubleSide }), style = (d.acessorios || []).includes('gorro') && !['longo', 'rabo', 'careca'].includes(d.cabelo) ? 'curto' : d.cabelo || 'curto';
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
  if (acc.includes('gorro')) head.add(gorro(d.cor_gorro || '#d61f2c', d.cor_pelo));
  if (acc.includes('cachecol')) { const c = pm(d.cor_cachecol || '#16a34a'), an = new T.Mesh(new T.TorusGeometry(.36, .12, 10, 28), c); an.rotation.x = PI / 2; an.position.y = 1.0; an.scale.set(1.12, .85, 1); up.add(an, rbox(.24, .62, .1, .04, c, .2, .68, .33)); }
  if (acc.includes('mochila')) up.add(rbox(.78, .82, .38, .12, d.cor_mochila || '#f59e0b', 0, .52, -.44));
  if (acc.includes('avental')) up.add(rbox(.8, .95, .06, .03, '#f8fafc', 0, .42, .28));
  // braço: manga + cotovelo + antebraço + mão em C
  const limb = (x, longa, c1) => { const p = new T.Group(), e = new T.Group(); p.position.set(x, .92, 0); e.position.y = -.42;
    p.add(rbox(.45, .5, .47, .1, c1, 0, -.19, 0)); p.add(e);
    e.add(rbox(.4, .5, .42, .09, skin, 0, -.2, 0)); if (longa) e.add(rbox(.44, .42, .46, .1, c1, 0, -.13, 0));
    const hd = mao(d.luva || skin); hd.position.y = -.51; e.add(hd); p.userData.e = e; up.add(p); return p; };
  const aL = limb(-.74, d.manga_longa, d.manga_longa ? shirt : corTorso), aR = limb(.74, d.manga_longa, d.manga_longa ? shirt : corTorso);
  const eL = aL.userData.e, eR = aR.userData.e;
  if (acc.includes('relogio')) eL.add(relogioPulso(d));
  if (acc.includes('bengala')) { eR.add(cyl(.05, .05, 1.5, '#4a2e15', .05, -1.08, .25, 8)); }
  if (acc.includes('lanterna')) { eR.add(cyl(.1, .14, .5, '#374151', 0, -.68, .3, 12)); eR.add(ball(.14, glow('#fff3a3'), 0, -.96, .3)); }
  if (acc.includes('nuvem')) { const n = PROPS.nuvem({ cor: d.cor_nuvem || '#7b8794', chuva: true, tam: [1.9], queda: 3.4 }); n.position.y = 3.5; root.add(n); }
  // perna: coxa, joelho, canela e tênis
  const sapato = d.sapato || '#f1f5f9';
  const perna = x => { const p = new T.Group(), j = new T.Group(); p.position.set(x, 1, 0); j.position.y = -.5;
    p.add(rbox(.47, .64, .5, .12, pants, 0, -.29, 0)); p.add(j);
    j.add(rbox(.43, .5, .46, .09, d.bermuda ? skin : pants, 0, -.15, 0));
    const f = new T.Group(); f.position.y = -.36; j.add(f);       // tornozelo: o pé fica plano no chão enquanto a perna gira
    f.add(rbox(.48, .2, .72, .1, sapato, 0, -.04, .11), rbox(.4, .05, .66, .02, '#475569', 0, -.135, .11));
    p.userData.j = j; p.userData.f = f; body.add(p); return p; };
  const lL = perna(-.255), lR = perna(.255), jL = lL.userData.j, jR = lR.userData.j;
  if (idoso) { up.rotation.x = .22; }
  const esc = (d.idade === 'crianca' ? .76 : 1) * (d.escala || 1); root.scale.setScalar(esc);
  return { root, body, up, head, face: fm, aL, aR, lL, lR, eL, eR, jL, jR, fL: lL.userData.f, fR: lR.userData.f, perna: esc, esc, base: idoso ? .22 : 0, h: 2.8 * esc, kind: 'pessoa' };
}


const tom = (c, alvo, k) => '#' + new T.Color(c).lerp(new T.Color(alvo), k).getHexString();
const acaso = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
let brilhoT = null;
function halo(cor, s, forca = .8) {               // brilho em volta de olho, fogo, vela
  brilhoT = brilhoT || cvs(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  const m = new T.Sprite(new T.SpriteMaterial({ map: brilhoT, color: new T.Color(cor), blending: T.AdditiveBlending, transparent: true, opacity: forca, depthWrite: false, fog: false }));
  m.scale.setScalar(s); return m; }

function makeMonstro(d) {
  let gorroM = null;
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const base = d.cor || '#0b0b10', olho = d.olhos || '#ffffff';
  const couro = rep(cvs(256, 256, (c, W, H) => { const q = rng(21); c.fillStyle = '#b9b4bd'; c.fillRect(0, 0, W, H); c.lineCap = 'round';
    for (let i = 0; i < 260; i++) { c.fillStyle = q() < .6 ? `rgba(20,14,26,${.12 + q() * .25})` : `rgba(255,240,250,${.06 + q() * .16})`; c.beginPath(); c.ellipse(q() * W, q() * H, 3 + q() * 14, 2 + q() * 7, q() * 3, 0, 2 * PI); c.fill(); }
    for (let i = 0; i < 46; i++) { let x = q() * W, y = q() * H; c.strokeStyle = 'rgba(12,6,16,.55)'; c.lineWidth = 1 + q() * 2.4; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (q() - .5) * 34; y += 8 + q() * 20; c.lineTo(x, y); } c.stroke(); } }), 2, 2);
  const pele = new T.MeshPhongMaterial({ map: couro, color: new T.Color(tom(base, '#6a5f86', .34)), shininess: 12, specular: new T.Color('#26222e'), emissive: new T.Color(tom(base, '#1a1a2a', .5)), emissiveIntensity: .5 });
  const carne = new T.MeshPhongMaterial({ map: couro, color: new T.Color(tom(base, '#a394ad', .5)), shininess: 14, specular: new T.Color('#2a2630') });
  const membro = (h, r0, rm, r1, m = pele) => { const pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12, b = k < .35 ? lerp(r0, rm, smooth(k / .35)) : lerp(rm, r1, smooth((k - .35) / .65)); pts.push(new T.Vector2(i === 0 || i === 12 ? .001 : b, -h * (i === 1 ? .012 : i === 11 ? .988 : k))); } const q = new T.Mesh(new T.LatheGeometry(pts.reverse(), 16), m); q.castShadow = q.receiveShadow = true; return q; };   // músculo: engrossa no meio e afina
  const bola = (r, x, y, z, sx, sy, sz, m = pele) => { const q = ball(r, m, x, y, z); q.scale.set(sx, sy, sz); return q; };
  const osso = new T.MeshPhongMaterial({ color: new T.Color(d.cor_osso || '#d9d0b8'), shininess: 50, specular: new T.Color('#555') });
  const osso2 = new T.MeshPhongMaterial({ color: new T.Color(tom(base, d.cor_osso || '#d9d0b8', .5)), shininess: 26, specular: new T.Color('#333') });
  const dente = new T.MeshPhongMaterial({ color: new T.Color('#f4efdc'), emissive: new T.Color('#8d8874'), shininess: 70 });
  const espinho = (h, r, x, y, z, rx = 0, rz = 0, m = osso) => { const c = cyl(0, r, h, m, x, y, z, 7); c.rotation.set(rx, 0, rz); return c; };
  const up = new T.Group(); up.position.y = 1.9; body.add(up);
  // quadril, barriga funda e caixa torácica com costelas
  const barriga = membro(1.05, .42, .25, .36, carne); barriga.position.set(0, 1.1, 0); up.add(bola(.5, 0, .08, 0, 1.05, .62, .72), barriga); for (let i = 0; i < 3; i++) up.add(bola(.3, 0, .34 + i * .2, .06, .95 - i * .06, .22, .85));
  const peito = new T.Group(); peito.position.y = 1.25; up.add(peito);
  peito.add(bola(.74, 0, .06, -.04, 1, .92, .68), bola(.5, -.42, .4, -.06, 1.1, .62, .8), bola(.5, .42, .4, -.06, 1.1, .62, .8), bola(.34, -.26, .3, .34, 1.05, .72, .5), bola(.34, .26, .3, .34, 1.05, .72, .5));
  for (let i = 0; i < 5; i++) { const c = new T.Mesh(new T.TorusGeometry(.66 - i * .045, .045, 8, 30, 2.5), osso2); c.position.set(0, .16 - i * .17, -.06); c.rotation.set(PI / 2 + .16, 0, .32); c.scale.y = .78; c.castShadow = true; peito.add(c); }
  peito.add(rbox(.1, .8, .08, .03, osso2, 0, -.16, .46));
  for (let i = 0; i < 7; i++) up.add(espinho(.75 - Math.abs(i - 4) * .09, .13, 0, .15 + i * .27, -.4 - (i > 2 ? .12 : 0), -1.05));
  for (const s of [-1, 1]) { const o = ball(.36, pele, s * .82, 1.7, 0); o.scale.set(1, .9, 1); up.add(o, espinho(.55, .12, s * .95, 2.0, -.05, -.2, -s * .5), espinho(.4, .1, s * 1.15, 1.84, -.05, -.1, -s * 1.0)); }
  if (d.gorro) { const q = gorro(d.cor_gorro || '#8f1119', '#cfc7b8'); q.scale.setScalar(1.18); q.position.set(0, .12, -.05); gorroM = q; }
  // trapos que balançam na cintura
  const trapos = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, p = new T.Group(); p.position.set(Math.sin(a) * .45, -.02, Math.cos(a) * .28); const f = cyl(.13, .02, .7 + acaso(i) * .6, carne, 0, -.35 - acaso(i) * .3, 0, 4); f.scale.z = .35; p.add(f); p.rotation.y = a; up.add(p); trapos.push(p); }
  // cabeça: crânio, testa, chifres, mandíbula que abre
  const pesc = cyl(.2, .36, .6, pele, 0, 1.92, .12, 14); pesc.rotation.x = .5; up.add(pesc); for (const s of [-1, 1]) { const tn = cyl(.05, .07, .62, carne, s * .15, 1.9, .28, 8); tn.rotation.set(.5, 0, s * .22); up.add(tn); }
  const head = new T.Group(); head.position.set(0, 2.05, .3); up.add(head); if (gorroM) head.add(gorroM);
  const cr = ball(.5, pele, 0, .42, -.05); cr.scale.set(.95, 1.02, 1.1); head.add(cr, rbox(.78, .42, .6, .18, pele, 0, .2, .28), rbox(.9, .16, .3, .07, pele, 0, .62, .38));
  for (const s of [-1, 1]) {
    let px = s * .34, py = .76, an = -s * 1.0; for (let q = 0; q < 9; q++) { const ra = .15 * (1 - q / 9.5), rb = .15 * (1 - (q + 1) / 9.5), c = cyl(rb, ra, .17, osso, px - Math.sin(an) * .075, py + Math.cos(an) * .075, -.06 + q * .012, 10); c.rotation.z = an; head.add(c); if (q < 5) { const an2 = new T.Mesh(new T.TorusGeometry(ra * .98, .014, 6, 14), osso2); an2.position.set(px, py, -.06 + q * .012); an2.rotation.set(PI / 2, 0, 0); an2.rotation.y = an; head.add(an2); } px -= Math.sin(an) * .15; py += Math.cos(an) * .15; an += s * .17; }
    const sb = rbox(.36, .1, .16, .04, carne, s * .22, .6, .5); sb.rotation.z = s * .38; head.add(sb);
    head.add(espinho(.4, .1, s * .5, .35, -.15, -.5, -s * 1.3, pele)); }
  const olhos = []; for (const s of [-1, 1]) { head.add(ball(.16, mat('#050508'), s * .22, .45, .46)); const g = new T.Group(); g.position.set(s * .22, .45, .57); g.add(ball(.105, glow(olho))); const pu = ball(.04, glow('#120000'), 0, 0, .085); pu.scale.set(.55, 1.7, .6); g.add(pu); const hl = halo(olho, .8, .34); hl.position.z = .1; g.add(hl); head.add(g); olhos.push(g); }
  const fendas = new T.Group(); fendas.add(ball(.035, mat('#050508'), -.07, .28, .58), ball(.035, mat('#050508'), .07, .28, .58)); head.add(fendas);
  for (let i = 0; i < 7; i++) { const k = i / 6 * 2 - 1, t = cyl(.05, 0, i % 3 === 0 ? .3 : .19, dente, k * .31, .0 - (i % 3 === 0 ? .05 : 0), .55 - k * k * .16, 6); head.add(t); }
  const jaw = new T.Group(); jaw.position.set(0, .06, .02); head.add(jaw);
  jaw.add(rbox(.68, .16, .62, .07, pele, 0, -.16, .28), rbox(.5, .06, .5, .02, new T.MeshBasicMaterial({ color: '#6d0715' }), 0, -.06, .28));
  for (let i = 0; i < 6; i++) { const k = (i + .5) / 6 * 2 - 1; jaw.add(cyl(0, .045, i % 5 === 0 ? .27 : .17, dente, k * .28, 0, .53 - k * k * .12, 6)); }
  const lingua = rbox(.2, .05, .5, .02, new T.MeshPhongMaterial({ color: '#a11d33', shininess: 80 }), 0, -.02, .38); jaw.add(lingua);
  head.add(rbox(.5, .22, .3, .05, new T.MeshBasicMaterial({ color: '#2a0207' }), 0, .02, .16));
  // braços longos com cotovelo, dedos e garras
  const dedos = [];
  const arm = s => { const p = new T.Group(), e = new T.Group(); p.position.set(s * .88, 1.62, 0); const bi = membro(1.4, .2, .25, .13); bi.position.y = .08; p.add(bi, bola(.17, 0, -.5, .1, .8, 1.9, .8, carne));
    e.position.y = -1.28; p.add(e); e.add(ball(.2, pele), espinho(.5, .1, 0, .05, -.3, -1.9), (() => { const q = membro(1.42, .15, .24, .11); q.position.y = .04; return q; })(), bola(.13, 0, -.5, .12, .8, 2.3, .8, carne), bola(.24, 0, -1.4, .02, 1, .85, .62)); for (let i = 0; i < 3; i++) e.add(espinho(.2, .05, s * .2, -.4 - i * .28, -.1, -.6, -s * 1.3));
    for (let i = 0; i < 4; i++) { const f = new T.Group(); f.position.set((i - 1.5) * .13, -1.5, .04); f.add(rbox(.1, .36, .12, .04, pele, 0, -.15, 0)); const g2 = new T.Group(); g2.position.y = -.31; g2.add(rbox(.085, .28, .1, .035, carne, 0, -.1, 0)); const u = cyl(.05, 0, .46, osso, 0, -.42, .04, 6); u.rotation.x = -.18; g2.add(u); f.add(g2); f.rotation.z = (i - 1.5) * .12; f.userData.g = g2; e.add(f); dedos.push(f); }
    p.rotation.z = s * .14; up.add(p); p.userData.e = e; return p; };
  const leg = s => { const p = new T.Group(), j = new T.Group(); p.position.set(s * .34, 1.9, 0); const cx = membro(1.1, .26, .32, .17); cx.position.y = .1; p.add(cx, bola(.2, 0, -.35, .14, .85, 1.7, .7, carne));
    j.position.y = -.95; p.add(j); j.add(ball(.22, pele, 0, 0, .04), espinho(.34, .09, 0, .05, .28, 1.2), (() => { const q = membro(.95, .17, .23, .12); q.position.y = .04; return q; })(), bola(.3, 0, -.84, .16, .85, .36, 1.35));
    for (let i = -1; i <= 1; i++) { const u = cyl(0, .065, .3, osso, i * .14, -.88, .6, 6); u.rotation.x = PI / 2; j.add(u); }
    p.userData.j = j; body.add(p); return p; };
  const aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1);
  // fumaça escura que sobe do corpo
  const fum = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(tom(base, '#2a2a3a', .4)), transparent: true, opacity: .2, depthWrite: false }), 16); fum.frustumCulled = false; body.add(fum);
  up.rotation.x = .28;
  const esc = d.escala || 1; root.scale.setScalar(esc);
  const M = new T.Matrix4();
  const vida = (r, t, acao, k) => {               // respira, pisca os olhos, range a mandíbula, mexe os dedos: nunca fica parado
    const b = Math.sin(t * 2.1), bravo = ['atacar', 'gritar', 'surgir', 'rir'].includes(acao);
    peito.scale.set(1 + b * .035, 1 + b * .02, 1 + b * .07);
    jaw.rotation.x = bravo ? .62 + Math.sin(t * 23) * .07 : .16 + .16 * Math.max(0, Math.sin(t * 1.5)) + (acaso(Math.floor(t * 1.7)) > .7 ? Math.abs(Math.sin(t * 13)) * .16 : 0);
    lingua.rotation.x = -.1 + Math.sin(t * 5) * .12;
    const q = Math.floor(t * 1.6), f = t * 1.6 - q, tr = acaso(q) > .45 ? Math.sin(Math.min(f * 5, 1) * PI) : 0;   // tique de pescoço
    r.head.rotation.z += (acaso(q + 9) - .5) * .9 * tr; r.head.rotation.y += (acaso(q + 5) - .5) * .7 * tr + Math.sin(t * .8) * .12; r.head.rotation.x += b * .04;
    for (const g of olhos) { const s = 1 + Math.sin(t * 6) * .07; g.scale.set(s, acaso(Math.floor(t * 5)) > .95 ? .12 : s, s); }
    dedos.forEach((f2, i) => { const c = bravo ? .1 : .3 + .28 * Math.sin(t * 2.6 + i * .8); f2.rotation.x = -c; f2.userData.g.rotation.x = -c * 1.3; });
    trapos.forEach((p, i) => { p.rotation.x = Math.sin(t * 3 + i) * .16; });
    r.eL.rotation.x += -.3 - b * .06 - (bravo ? .35 : 0); r.eR.rotation.x += -.3 + b * .06 - (bravo ? .35 : 0);
    for (let i = 0; i < 16; i++) { const v = (t * (.16 + acaso(i) * .14) + acaso(i + 40)) % 1, a = i * 2.4 + t * .3, s = .12 + Math.sin(v * PI) * .26; M.makeScale(s, s * 1.3, s); M.setPosition(Math.sin(a) * (.7 + v * .5), .6 + v * 4.6, Math.cos(a) * .6 - .25); fum.setMatrixAt(i, M); }
    fum.instanceMatrix.needsUpdate = true;
  };
  return { root, body, up, head, aL, aR, lL, lR, eL: aL.userData.e, eR: aR.userData.e, jL: lL.userData.j, jR: lR.userData.j, vida, perna: 1.9 * esc, esc, base: .28, h: 4.5 * esc, kind: 'monstro' };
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
  return { root, body, up, head, aL: leg(-.55, .95), aR: leg(.55, .95), lL: leg(-.55, -.95), lR: leg(.55, -.95), perna: 1.25 * esc, esc, base: 0, h: 2.6 * esc, kind: 'criatura' };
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

function makeBicho(d) {                          // cachorro ou gato de estimação: mesmas juntas da criatura, com focinho, orelha e rabo que se mexem
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const gato = d.especie === 'gato', cor = d.cor || (gato ? '#f59e42' : '#c98a4b'), cl = d.cor_barriga || '#fff3e0', esc_ = d.cor_orelha || tom(cor, '#2a1608', .45);
  const up = new T.Group(); up.position.y = 1.25; body.add(up);
  const L = gato ? .92 : 1.1;
  up.add(pbox(L, gato ? .8 : .95, 2.0, cor, 0, .12, 0), pbox(L * .8, .5, 1.5, cl, 0, -.14, .1));
  if (gato) for (let i = 0; i < 4; i++) up.add(rbox(L + .03, .5, .16, .05, esc_, 0, .3, -.7 + i * .42));
  else up.add(rbox(L + .04, .5, .7, .1, esc_, 0, .4, -.3));
  up.add(rbox(L * .86, .16, .3, .06, d.cor_coleira || '#ef4444', 0, .45, 1.02), ball(.12, '#facc15', 0, .24, 1.2));
  const head = new T.Group(); head.position.set(0, .75, 1.15); up.add(head);
  head.add(pbox(1.35, 1.12, 1.05, cor, 0, .3, .2));
  const olho = (x) => { const o = new T.Group(); o.add(ball(.17, '#ffffff', 0, 0, 0), ball(.115, d.olhos || (gato ? '#16a34a' : '#3b2416'), 0, 0, .085), ball(.07, '#0b0b0b', 0, 0, .145), ball(.028, glow('#ffffff'), .04, .05, .2)); o.position.set(x, .45, .7); head.add(o); return o; };
  const oE = olho(-.33), oD = olho(.33);
  head.add(pbox(gato ? .62 : .72, .42, gato ? .28 : .55, cl, 0, .06, gato ? .78 : .9), ball(gato ? .08 : .14, gato ? '#fb7185' : '#161616', 0, .2, gato ? .94 : 1.18));
  const boca = rbox(.34, .16, .12, .05, '#7f1d1d', 0, -.14, gato ? .86 : 1.06); head.add(boca);
  const orelhas = [-1, 1].map(s => { const o = new T.Group(); o.position.set(s * (gato ? .42 : .66), gato ? .82 : .78, .15);
    if (gato) { const c = cyl(0, .28, .5, pm(cor), 0, .2, 0, 4), c2 = cyl(0, .17, .34, pm('#fda4af'), 0, .16, .09, 4); c.rotation.y = c2.rotation.y = PI / 4; o.add(c, c2); } else o.add(rbox(.24, .85, .5, .1, esc_, s * .08, -.36, 0)); head.add(o); return o; });
  if (gato) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const b = box(.5, .02, .02, '#ffffff', s * .5, .12 - i * .08, .9); b.rotation.z = s * (.15 - i * .15); head.add(b); }
  const rabo = new T.Group(); rabo.position.set(0, .4, -.95); up.add(rabo);
  if (gato) { rabo.add(rbox(.2, 1.1, .2, .09, cor, 0, .5, -.05), rbox(.21, .35, .21, .09, esc_, 0, 1.1, -.05)); rabo.rotation.x = -.35; } else { rabo.add(rbox(.26, .8, .26, .11, cor, 0, .36, 0), ball(.16, cl, 0, .78, 0)); rabo.rotation.x = -.6; }
  const leg = (x, z) => { const p = new T.Group(); p.position.set(x, 1.25, z); p.add(pbox(.32, 1.1, .36, cor, 0, -.55, 0), pbox(.36, .24, .46, cl, 0, -1.13, .05)); body.add(p); return p; };
  const esc = (gato ? .46 : .56) * (d.escala || 1); root.scale.setScalar(esc);
  const rig = { root, body, up, head, aL: leg(-.36, .75), aR: leg(.36, .75), lL: leg(-.36, -.75), lR: leg(.36, -.75), perna: 1.25 * esc, esc, base: 0, h: 2.75 * esc, kind: 'criatura' };
  rig.vida = (r, t, acao) => {
    const fala = acao === 'falar' || acao === 'gritar';
    if (fala || acao === 'olhar_volta') { setLimbs(r, 0, 0, 0, 0); r.up.rotation.set(0, 0, 0); r.up.position.y = 1.25; r.head.rotation.set(fala ? Math.sin(t * 7) * .05 : 0, acao === 'olhar_volta' ? Math.sin(t * 2) * .7 : Math.sin(t * 1.7) * .12, Math.sin(t * 1.3) * .08); }
    boca.scale.y = fala ? .5 + 1.5 * Math.abs(Math.sin(t * 11)) : .35;
    rabo.rotation.z = Math.sin(t * (gato ? 2.2 : 13)) * (gato ? .35 : .5);
    const p = (t % 3.1) < .12 ? .12 : 1; oE.scale.y = oD.scale.y = p;
    orelhas.forEach((o, i) => { o.rotation.z = Math.sin(t * 3 + i) * .06; }); };
  return rig;
}

function makeAtor(d, expr) {
  const rig = ({ monstro: makeMonstro, criatura: makeCriatura, fantasma: makeFantasma, bicho: makeBicho, noel: makeNoel, duende: makeDuende, boneco_neve: makeBonecoNeve, rena: makeRena }[d.tipo] || makePessoa)(d, expr);
  if (d.opacidade != null && rig.kind === 'pessoa') rig.root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = d.opacidade; o.castShadow = false; } });   // gente meio invisível
  return rig;
}

/* ---------- animações: recebem (r, t, k, a) com t em segundos da cena e k de 0 a 1 ---------- */
function setLimbs(r, aL, aR, lL, lR) {
  if (r.aL) r.aL.rotation.x = aL; if (r.aR) r.aR.rotation.x = aR;
  if (r.lL) r.lL.rotation.x = lL; if (r.lR) r.lR.rotation.x = lR;
}
/* o passo sai da distância andada (r.passo, montado em poseAtor), então o pé não patina e ninguém corre parado */
function passo(r, bracos = true) {
  const P = r.passo, A = P.A, s = Math.sin(P.ph), c = Math.cos(P.ph), run = P.run;
  r.lL.rotation.x = s * A; r.lR.rotation.x = -s * A;
  if (r.jL) { const K = (run ? 1.5 : .9) * Math.min(1, A * 1.7); r.jL.rotation.x = Math.max(0, -c) * K + .06; r.jR.rotation.x = Math.max(0, c) * K + .06; }
  if (run) r.salto = s * s * .16 * Math.min(1, A * 1.4) * r.perna / r.esc;      // o voo da corrida é com as pernas abertas; a altura do corpo sai de firma()
  if (!bracos) return;
  const B = run ? Math.max(.5, A) : A * .9; r.aL.rotation.x = -s * B; r.aR.rotation.x = s * B;
  if (r.eL && r.kind === 'pessoa') { const e = run ? -1.45 : -.22 - A * .3; r.eL.rotation.x = e; r.eR.rotation.x = e; r.up.rotation.y = s * (run ? .14 : .07); }
}
/* pés no chão: depois da pose, o ponto mais baixo (sola, pata ou o corpo todo, se estiver deitado) desce ou sobe até o piso; r.salto é a altura de pulo por cima disso */
const NO_CHAO_INTEIRO = new Set(['deitar', 'dormir', 'cair', 'sentar']), SEM_PLANTA = new Set(['flutuar', 'levado']);
function maisBaixo(ms) { let y = 1e9; for (const m of ms) { const e = m.matrixWorld.elements, q = m.geometry.parameters; if (m.geometry.type === 'SphereGeometry') { y = Math.min(y, e[13] - q.radius * Math.hypot(e[1], e[5], e[9])); continue; } const p = m.geometry.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const v = e[1] * p[i] + e[5] * p[i + 1] + e[9] * p[i + 2] + e[13]; if (v < y) y = v; } } return y; }
function firma(r, acao) {
  if (r.fL) for (const [p, j, f] of [[r.lL, r.jL, r.fL], [r.lR, r.jR, r.fR]]) if (!NO_CHAO_INTEIRO.has(acao)) f.rotation.x = clamp(-(p.rotation.x + j.rotation.x) * .92, -1.1, .9);
  if (r.kind === 'fantasma' || SEM_PLANTA.has(acao)) { r.body.position.y += r.salto; return; }
  const ms = c => (r._ms = r._ms || {})[c] || (r._ms[c] = FIS.malhas(c === 'tudo' ? r.root : c === 'cabeca' ? r.head : c === 'coxa' ? r.lL : r.pes));
  if (!r.pes) { r.pes = new T.Group(); r._ms = { pe: r.fL ? [r.fL, r.fR].flatMap(q => FIS.malhas(q)) : r.lL ? [r.lL, r.lR, ...(r.kind === 'criatura' ? [r.aL, r.aR] : [])].flatMap(q => FIS.malhas(q)) : FIS.malhas(r.root), coxa: r.jL && r.kind === 'pessoa' ? [r.lL, r.lR].flatMap(q => q.children.filter(m => m.isMesh)) : null }; }
  r.root.updateMatrixWorld(true); const esc = r.root.scale.y || 1, senta = acao === 'sentar' && r.assento != null && r._ms.coxa;
  r.body.position.y += (r.root.position.y + (senta ? r.assento : 0) - (r.cama ? Math.min(maisBaixo([r.head.children[0]]), maisBaixo(ms('cabeca')) + .1) : maisBaixo(ms(senta ? 'coxa' : NO_CHAO_INTEIRO.has(acao) ? 'tudo' : 'pe')))) / esc + r.salto;
  if (r.kind === 'monstro' && !NO_CHAO_INTEIRO.has(acao)) for (const e of [r.eL, r.eR]) {      // garra comprida: dobra o cotovelo o quanto precisar pra não entrar no chão
    const q = e._ms || (e._ms = FIS.malhas(e)), x = e.rotation.x, ve = u => { e.rotation.x = x - u; r.root.updateMatrixWorld(true); return maisBaixo(q) - r.root.position.y - .06; }; if (ve(0) >= 0) continue; let a = 0, b = 2.2; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (ve(m) < 0) a = m; else b = m; } ve(b); } }
const LOCO = new Set(['andar', 'andar_costas', 'correr', 'fugir']);
const SEM_PASSO = new Set(['flutuar', 'levado', 'cair', 'surgir', 'deitar', 'dormir', 'sentar', 'atacar', 'pular', 'comemorar', 'encolhido']);
const ACOES = {
  parado(r, t) { const b = Math.sin(t * 2.2) * .04; setLimbs(r, b, -b, 0, 0); r.head.rotation.y = Math.sin(t * .9) * .08; },
  andar(r, t) { passo(r); if (r.passo.run) r.up.rotation.x = r.base + .16; r.head.rotation.y = Math.sin(t * 1.1) * .1; },
  andar_costas(r, t) { passo(r); r.up.rotation.x = r.base - .1; r.head.rotation.y = Math.sin(t * 1.7) * .3; },
  correr(r, t) { passo(r); r.up.rotation.x = r.base + .26; r.head.rotation.x = -.14; },
  fugir(r, t) { passo(r, false); const s = Math.sin(r.passo.ph); setLimbs(r, -2.75 + s * .3, -2.75 - s * .3, r.lL.rotation.x, r.lR.rotation.x); if (r.kind === 'pessoa') { r.aL.rotation.z = -.28 - s * .12; r.aR.rotation.z = .28 - s * .12; r.eL.rotation.x = r.eR.rotation.x = -.35 + s * .2; } r.up.rotation.x = r.base + .16; r.head.rotation.x = -.1; },
  rir(r, t) { const s = Math.sin(t * 14); setLimbs(r, -.75, -.75, 0, 0); r.up.rotation.x = r.base - .2 + s * .07; r.head.rotation.x = -.28 + s * .08; },
  acenar(r, t) { setLimbs(r, .05, -2.75, 0, 0); r.aR.rotation.z = .25 + Math.sin(t * 8) * .35; },
  apontar(r, t) { setLimbs(r, .05, -PI / 2, 0, 0); },
  sentar(r, t) { setLimbs(r, -.55, -.55, -PI / 2, -PI / 2); if (r.jL) { const h = r.assento == null ? null : r.assento / r.esc + .27; r.jL.rotation.x = r.jR.rotation.x = h == null ? .06 : PI / 2 - Math.acos(clamp(h / .53, 0, 1)); } r.head.rotation.y = Math.sin(t * .8) * .08; },   // r.assento: altura do banco (a física acha); sem banco, senta no chão
  deitar(r, t) { setLimbs(r, 0, 0, 0, 0); r.body.rotation.x = -PI / 2; r.body.position.set(0, 0, 1.3); },
  dormir(r, t) { ACOES.deitar(r, t); r.up.scale.z = 1 + Math.sin(t * 1.8) * .05; r.head.rotation.y = .12; },
  ver_relogio(r, t) { setLimbs(r, -1.25, .04, 0, 0); if (r.eL) { const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 1.2); q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), 1.42)); r.eL.quaternion.copy(q); } r.head.rotation.x = .3 + Math.sin(t * 2) * .03; r.head.rotation.y = -.12; },
  flutuar(r, t, k) { setLimbs(r, -.3, -.3, .25, -.15); if (r.aL) { r.aL.rotation.z = -.8; r.aR.rotation.z = .8; } r.salto = 1 + Math.sin(t * 2) * .25; },
  cair(r, t, k) { const q = smooth(k * 1.6); r.body.rotation.x = -q * PI / 2; setLimbs(r, -2.2 * q, -2.2 * q, .3 * q, -.2 * q); },
  tremer(r, t) { setLimbs(r, -1.0, -1.0, 0, 0); r.body.position.x = Math.sin(t * 48) * .035; r.head.rotation.z = Math.sin(t * 37) * .05; },
  chorar(r, t) { setLimbs(r, -2.25, -2.25, 0, 0); r.head.rotation.x = .3; r.up.rotation.x = r.base + .12 + Math.sin(t * 6) * .03; },
  olhar_volta(r, t) { setLimbs(r, .05, -.05, 0, 0); r.head.rotation.y = Math.sin(t * 2.6) * .95; },
  olhar_cima(r, t) { setLimbs(r, .08, .08, 0, 0); r.head.rotation.x = -.62; r.up.rotation.x = r.base - .16; },
  cabisbaixo(r, t) { setLimbs(r, .1, .1, 0, 0); r.head.rotation.x = .5; r.up.rotation.x = r.base + .16; },
  gritar(r, t) { setLimbs(r, -2.4, -2.4, 0, 0); r.aL.rotation.z = -.5; r.aR.rotation.z = .5; r.head.rotation.x = -.35; r.salto = Math.abs(Math.sin(t * 7)) * .08; },
  falar(r, t) { const s = Math.sin(t * 4); setLimbs(r, -.5 + s * .35, -.7 - s * .4, 0, 0); r.head.rotation.x = Math.sin(t * 6) * .07; },
  sussurrar(r, t) { setLimbs(r, -.55, -.95, 0, 0); r.up.rotation.x = r.base + .3; r.head.rotation.z = -.22; r.head.rotation.x = Math.sin(t * 3) * .04; },
  pular(r, t) { const y = Math.abs(Math.sin(t * 5)); setLimbs(r, -2.6 * y, -2.6 * y, 0, 0); r.salto = y * .9; },
  comemorar(r, t) { const s = Math.sin(t * 9) * .25; setLimbs(r, -2.8 + s, -2.8 - s, 0, 0); r.salto = Math.abs(Math.sin(t * 5)) * .25; },
  encolhido(r, t) { setLimbs(r, -2.5, -2.5, -1.55, -1.55); if (r.jL) r.jL.rotation.x = r.jR.rotation.x = 1.95; r.up.rotation.x = r.base + .32; r.body.position.x = Math.sin(t * 40) * .025; },
  levado(r, t, k) { const q = Math.pow(clamp((k - .2) / .8, 0, 1), 2.2); r.body.position.set(q * 1.5, 0, -q * 4); r.salto = q * 9; r.body.rotation.z = q * 2.4; const p = Math.min(1, q * 6); setLimbs(r, -2.6, -2.2, .8 * p, -.6 * p); },
  surgir(r, t, k) { r.salto = -(1 - smooth(k * 1.5)) * r.h / (r.esc || 1); setLimbs(r, -.3, -.3, 0, 0); },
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
  if (neveAgora && NEVE_CHAO[tipo]) [c1, c2] = c1 === '#7a6648' ? ['#b9c8d8', '#a5b6c8'] : NEVE_CHAO[tipo];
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
  if (neveAgora) g.add(montinho(1.02, 0, h + 1.3, 0, .72), montinho(.6, .1, h + 1.92, -.2, .7), montinho(.62, .8, h + .72, .3, .6), montinho(.6, -.75, h + .74, -.3, .6));
  g.position.set(x, 0, z); return g; }
function pinheiro(x, z, r, verde = '#1f4d2b') {
  const g = new T.Group(); const s = .9 + r() * .8;
  g.add(cyl(.15, .2, 1, '#5b3a1e', 0, .5, 0, 6));
  for (let i = 0; i < 3; i++) g.add(cyl(0, 1.5 - i * .38, 2, verde, 0, 1.7 + i * 1.05, 0, 8));
  if (neveAgora) for (let i = 0; i < 3; i++) { const R = 1.5 - i * .38, y = 1.7 + i * 1.05; g.add(i < 2 ? cyl(R * .475 + .03, R * .85 + .03, .75, NEVE, 0, y - .325, 0, 8) : cyl(0, R * .85 + .03, 1.75, NEVE, 0, y + .175, 0, 8)); }
  g.scale.setScalar(s); g.position.set(x, 0, z); return g; }
function poste(x, z, noite, ry = 0) {
  const g = new T.Group(); g.add(cyl(.1, .14, 4.6, '#2b2f36', 0, 2.3, 0, 10), cyl(.2, .2, .25, '#2b2f36', 0, .12, 0, 10));
  g.add(wbox(.9, .1, .1, '#2b2f36', .35, 4.6, 0)); g.add(wbox(.5, .14, .4, '#2b2f36', .72, 4.55, 0));
  g.add(wbox(.38, .08, .3, noite ? glowF('#ffe9a8') : mat('#e5e7eb'), .72, 4.46, 0, .03));
  if (natalAgora) { const w = guirlanda(); w.scale.setScalar(.42); w.position.set(0, 3.1, .2); g.add(w); }
  g.position.set(x, 0, z); g.rotation.y = ry; return g; }
function banco(x, z, rot) {
  const g = new T.Group(); g.add(wbox(2.4, .14, .8, '#8b5a2b', 0, .62, 0), wbox(2.4, .7, .12, '#8b5a2b', 0, 1.05, -.38), wbox(.15, .62, .7, '#2b2f36', -1, .31, 0), wbox(.15, .62, .7, '#2b2f36', 1, .31, 0));
  g.position.set(x, 0, z); g.rotation.y = rot; return g; }
function chao(c, s = 240) { const m = new T.Mesh(new T.PlaneGeometry(s, s), mat(c)); m.rotation.x = -PI / 2; m.receiveShadow = true; return m; }
function arbusto(x, z, r, cor = '#3f8f3a', flor = null, esc = 1) {
  const g = new T.Group(); const n = 4 + (r() * 3 | 0);
  for (let i = 0; i < n; i++) g.add(ball((.4 + r() * .35) * esc, cor, (r() - .5) * 1.5 * esc, (.4 + r() * .3) * esc, (r() - .5) * .9 * esc));
  if (neveAgora) g.add(montinho(.62 * esc, 0, .82 * esc, 0, .55), montinho(.4 * esc, .5 * esc, .7 * esc, .1, .5));
  else if (flor) for (let i = 0; i < 9; i++) g.add(ball(.09 * esc, flor === 'mix' ? pick(r, ['#fb7185', '#fde047', '#f9a8d4', '#fff']) : flor, (r() - .5) * 1.6 * esc, (.5 + r() * .6) * esc, (.2 + r() * .5) * esc));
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
  if (neveAgora) g.add(rbox(1.62, .2, 2.15, .09, NEVE, 0, 1.96, -.15, false), rbox(1.6, .12, 1.0, .05, NEVE, 0, 1.25, 1.5, false));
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
function morros(g, cor, z, n, r) { if (neveAgora) cor = noiteAgora ? '#34435f' : '#dfe8f1'; for (let i = 0; i < n; i++) { const b = ball(1, cor, -150 + i * 300 / n + r() * 20, 0, z - r() * 30); const s = 28 + r() * 40; b.scale.set(s * 1.5, s * .55, s); b.castShadow = false; g.add(b); } }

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
  if (natalAgora) j.add(rbox(3.3, .3, .12, .05, NEVE, 0, -1.2, .16, false));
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
const PELES_T = ['#f1c7a3', '#e0a07a', '#c68642', '#8d5524', '#ffdbac'];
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
      const tol = new T.Mesh(rgeo(lw + .6, .12, 1.7, .05), new T.MeshLambertMaterial({ map: rep(mk, 1, 1) })); tol.position.set(0, 3.95, .9); tol.rotation.x = .3; tol.castShadow = true; f.add(tol); if (neveAgora) { const nv = rbox(lw + .5, .14, 1.35, .06, NEVE, 0, 4.1, .74, false); nv.rotation.x = .3; f.add(nv); }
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
    for (let z = -50; z < 36; z += 7.5) { if (Math.abs(z) < 5) continue; for (const av of [arvore(-6.15, z + r() * 3, r), arvore(6.15, z + 3.5 + r() * 3, r)]) { av.scale.multiplyScalar(.78); g.add(av); } }
    for (const z of [-46, -33, -21, -9, 6, 18, 30]) g.add(poste(-4.4, z, noite && !apagado, 0), poste(4.4, z + 3, noite && !apagado, PI));
    for (const z of [-40, -12, 12, 34]) { g.add(banco(6.9, z, -PI / 2)); g.add(lixeira(6.9, z + 2.2)); }
    for (const z of [-16.4, 10.6, 28]) g.add(hidrante(4.45, z), hidrante(-4.45, z - 2.6));
    g.add(semaforo(4.6, -3.8, noite), semaforo(-4.6, 3.8, noite)); g.children[g.children.length - 1].rotation.y = PI;
    g.add(placaPare(4.6, 14), abrigo(6.2, -26, -PI / 2), caixaCorreio(-4.5, 15)); if (natalAgora) ponha(g, arvoreNatal({ tam: [10], apagada: apagado }, noite), 0, 0, -32);
    const cc = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#a855f7', '#f8fafc', '#f97316'];
    for (const [x, z, ry] of [[-3.1, -52, 0], [3.2, -47, PI], [-3.2, -38, 0], [3.2, -33, PI], [-3.2, 12, 0], [3.2, 18, PI], [-3.2, 27, 0], [3.2, 35, PI], [3.2, -14, PI], [-3.2, -24, 0]]) g.add(carro(x, z, ry, pick(r, cc)));
    for (const z of [-34, -16, 12, 26]) luzinhas(g, -7.2, 7.2, 8.6, z, 16, noite, r);
    for (const sx of [-1, 1]) for (const z of [-22, -2, 20]) g.add(arbusto(sx * 7.0, z, r, '#3f8f3a', 'mix', .8));
    const obst = [[-3.1, -52], [3.2, -47], [-3.2, -38], [3.2, -33], [-3.2, 12], [3.2, 18], [-3.2, 27], [3.2, 35], [3.2, -14], [-3.2, -24]].map(([x, z]) => ({ x, z, hx: 1, hz: 2.2 }));
    for (const s of [-1, 1]) { obst.push({ x: s * 6.9, z: 0, hx: .8, hz: 70 }); for (const z of [-46, -33, -21, -9, 6, 18, 30]) obst.push({ x: s * 4.4, z: s < 0 ? z : z + 3, r: .6 }); }
    return { x: [-6.9, 6.9], z: [-45, 38], faixas: [[-2, 2], [-5.5, -5.2], [5.2, 5.5]], obst };
  },
  praca(g, P, r, noite, apagado, hora) {
    g.add(plano(240, 240, 'grama', '#62a64a', '#58993f', 8, -.01)); g.add(plano(5, 90, 'calcada', '#e3d7bd', '#cbbd9d', 1.25, .02)); g.add(at(plano(70, 5, 'calcada', '#e3d7bd', '#cbbd9d', 1.25, .021), 0, -8));
    const tpt = new T.Texture(texSuperficie('calcada', '#e3d7bd', '#cbbd9d').image); tpt.colorSpace = T.SRGBColorSpace; tpt.needsUpdate = true; rep(tpt, 13, 13);
    const piso = new T.Mesh(new T.CircleGeometry(8.2, 56), new T.MeshLambertMaterial({ map: tpt })); piso.rotation.x = -PI / 2; piso.position.set(0, .03, -8); piso.receiveShadow = true; g.add(piso);
    if (natalAgora) { ponha(g, arvoreNatal({ tam: [9], apagada: apagado, luz: noite }, noite), 0, 0, -8); roda(11, (i, a) => { const p = PROPS.presente({ cor: PAL[i % 8], cor_laco: i % 2 ? '#ffffff' : '#fde047' }); p.scale.setScalar(.62 + acaso(i) * .3); ponha(g, p, Math.sin(a) * 3.95, 0, -8 + Math.cos(a) * 3.95, a); }); }
    else { const ft = fonte(noite); ft.position.set(0, 0, -8); g.add(ft); }
    const obst = [{ x: 0, z: -8, r: natalAgora ? 4.6 : 5.1, duro: true }], verde = [[-16, -14, 3], [-12, -19.5, 2.4], [14, -6, 2], [18, -2, 2.4]], cabe = (x, z, q) => !verde.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + q) && !!verde.push([x, z, q]);      // cabe: nada nasce dentro de outra coisa
    for (let i = 0; i < 8; i++) { const a = PI / 8 + i * PI / 4, x = Math.sin(a) * 7.7, z = -8 + Math.cos(a) * 7.7; if (Math.abs(x) < 3.4) continue; const ab = arbusto(x, z, r, '#3f8f3a', 'mix', .75); ab.position.y = .4; g.add(cyl(.8, .62, .6, '#c9bfae', x, .3, z, 20), ab); obst.push({ x, z, r: 1.3 }); }
    for (let i = 0; i < 34; i++) { const x = (r() < .5 ? -1 : 1) * (6 + r() * 30), z = -42 + r() * 66; if (Math.abs(z + 8) < 5 && Math.abs(x) < 20 || Math.hypot(x, z + 8) < 10) continue; const av = arvore(x, z, r, pick(r, ['#4f9d3a', '#3f8f3a', '#5fae43'])); if (cabe(x, z, 1.55)) g.add(av); }
    for (let i = 0; i < 26; i++) { const x = (r() < .5 ? -1 : 1) * (6 + r() * 22), z = -36 + r() * 56; if (Math.hypot(x, z + 8) > 9.4) { const ab = arbusto(x, z, r, '#3f8f3a', r() < .6 ? 'mix' : null, .9); if (cabe(x, z, 1.1)) g.add(ab); } }
    for (const z of [-28, -20, 3, 11]) { g.add(banco(-3.4, z, PI / 2), banco(3.4, z + 4, -PI / 2), lixeira(-3.3, z + 2.2)); obst.push({ x: -3.4, z, hx: .5, hz: 1.3 }, { x: 3.4, z: z + 4, hx: .5, hz: 1.3 }, { x: -3.3, z: z + 2.2, r: .5 }); }
    for (const z of [-32, -13.5, 1, 17.6]) g.add(poste(-3, z, noite && !apagado, 0), poste(3, z, noite && !apagado, PI));
    for (const sx of [-1, 1]) for (let z = -44; z < 20; z += 9) { if (z + 7 > -17 && z < 1) continue; g.add(wbox(.9, .9, 7, '#2f7d32', sx * 4.9, .45, z + 3.5, .3)); obst.push({ x: sx * 4.9, z: z + 3.5, hx: .5, hz: 3.6 }); for (let k = 0; k < 4; k++) g.add(ball(.1, pick(r, ['#fb7185', '#fde047', '#f9a8d4', '#fff']), sx * 4.9 + (r() - .5) * .6, .95, z + .6 + k * 1.7)); }
    // parquinho
    const sw = new T.Group(); sw.add(wbox(.25, 4.2, .25, '#ef4444', -2.5, 2.1, 0, .05), wbox(.25, 4.2, .25, '#ef4444', 2.5, 2.1, 0, .05), wbox(5.4, .25, .25, '#ef4444', 0, 4.15, 0, .05));
    for (const x of [-1, 1]) { sw.add(cyl(.025, .025, 3.4, '#6b7280', x - .5, 2.4, 0, 6), cyl(.025, .025, 3.4, '#6b7280', x + .5, 2.4, 0, 6), wbox(1.2, .1, .5, '#2563eb', x, .7, 0, .04)); } sw.position.set(-16, 0, -14); g.add(sw);
    const sl = new T.Group(); sl.add(wbox(1.6, .15, 1.6, '#facc15', 0, 3, 0, .04), wbox(.14, 3, .14, '#2563eb', -.7, 1.5, -.7, .03), wbox(.14, 3, .14, '#2563eb', .7, 1.5, -.7, .03), wbox(1.2, .2, 3.2, '#ef4444', 0, 1.5, 2.1, .06)); sl.children[3].rotation.x = -.6; sl.position.set(-12, 0, -20); g.add(sl);
    const q = new T.Group(); q.add(cyl(.07, .07, 2.6, '#6b7280', 0, 1.3, 0, 8)); const gd = cyl(2.2, 0, 1.2, '#ef4444', 0, 2.9, 0, 12); gd.scale.y = .8; q.add(gd, wbox(1.2, .5, .9, '#fff', 0, .5, 0, .08)); q.position.set(14, 0, -6); g.add(q);
    g.add(carrinho(18, -2, r));
    morros(g, noite ? '#101c2e' : '#78ad66', -130, 8, r);
    for (let i = 0; i < 9; i++) { const h = 12 + r() * 14; g.add(box(10, h, 9, new T.MeshLambertMaterial({ map: windowsTex(pick(r, ['#e9d8a6', '#d7b9a8', '#b8c6dc']), P.janela, r, noite, apagado) }), -48 + i * 12, h / 2, -64)); }
    luzinhas(g, -3, 3, 7.2, -22, 14, noite, r, 1);
    return { x: [-14, 14], z: [-32, 30], obst, faixas: [[-2.1, 2.1]], frente: [-6, -1.8], cruza: [-2.1, .6] };
  },
  floresta(g, P, r, noite) {
    g.add(plano(240, 240, 'terra', '#2f4a2a', '#26391f', 8, -.01)); g.add(plano(3.6, 90, 'terra', '#7a6648', '#5f4e36', 1.2, .02));
    for (let i = 0; i < 80; i++) { const x = (r() < .5 ? -1 : 1) * (4.4 + r() * 32), z = -48 + r() * 72; g.add(r() < .78 ? pinheiro(x, z, r, pick(r, ['#1f4d2b', '#265c33', '#1a4226'])) : arvore(x, z, r, '#2f6a35')); }
    for (let i = 0; i < 46; i++) { const x = (r() < .5 ? -1 : 1) * (4.4 + r() * 7), z = -40 + r() * 66; g.add(r() < .6 ? pinheiro(x, z, r, pick(r, ['#1f4d2b', '#265c33'])) : arvore(x, z, r, '#2f6a35')); }
    for (let i = 0; i < 30; i++) { const x = (r() < .5 ? -1 : 1) * (2.6 + r() * 14), z = -44 + r() * 70; g.add(arbusto(x, z, r, pick(r, ['#2d6a30', '#3a7a34', '#245c2c']), null, .9)); }
    for (let i = 0; i < 26; i++) { const x = (r() < .5 ? -1 : 1) * (2.4 + r() * 10), z = -40 + r() * 64, s = .4 + r() * 1.1; const b = ball(1, pick(r, ['#6b7280', '#78716c', '#57534e']), x, s * .4, z); b.scale.set(s, s * .65, s * .85); b.rotation.y = r() * 3; g.add(b); }
    for (let i = 0; i < 6; i++) { const x = (r() < .5 ? -1 : 1) * (3 + r() * 6), z = -36 + r() * 52, t = cyl(.4, .45, 3.4, '#5b3a1e', x, .45, z, 10); t.rotation.z = PI / 2; t.rotation.y = r() * 3; g.add(t); }
    if (!neveAgora) for (let i = 0; i < 40; i++) { const x = (r() < .5 ? -1 : 1) * (2.2 + r() * 12), z = -42 + r() * 66, m = new T.Group(); m.add(cyl(.1, .13, .45, '#f1e7d0', 0, .22, 0, 8), (() => { const c = ball(.34, '#dc2626', 0, .5, 0); c.scale.y = .6; return c; })(), ball(.06, '#fff', .1, .66, .12), ball(.06, '#fff', -.12, .62, -.1)); m.position.set(x, 0, z); g.add(m); }
    if (!neveAgora) for (let i = 0; i < 70; i++) { const x = (r() < .5 ? -1 : 1) * (2 + r() * 20), z = -44 + r() * 70; for (let k = 0; k < 3; k++) g.add(cyl(0, .09, .6 + r() * .4, '#4d8f3a', x + k * .12, .3, z + r() * .2, 4)); }
    if (noite && !neveAgora) for (let i = 0; i < 40; i++) g.add(ball(.07, glow('#d9ff6a'), (r() * 2 - 1) * 14, .8 + r() * 3.6, -38 + r() * 56));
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
        const rc = pick(r, ['#9b3b2e', '#6b4a8a', '#2f5d8a', '#7a5a2a']), tel = cyl(0, 6.3, 3.2, rc, 0, 6.4, 0, 4); tel.rotation.y = PI / 4; casa.add(tel); if (neveAgora) casa.add(telhadoNeve());
        if (natalAgora) { for (let q = 0; q <= 14; q++) { const c = PAL[(q + k) % 8]; casa.add(ball(.11, noite && !apagado ? glow(c) : mat(c), out(.32), 4.42 - (q % 2) * .12, -3.5 + q * .5)); }
          const gw = guirlanda(); gw.scale.setScalar(.55); gw.position.set(out(.24), 2.15, 0); gw.rotation.y = -s * PI / 2; casa.add(gw);
          if (k % 3 === 1) { const bn = PROPS.boneco_neve({}); bn.scale.setScalar(.62); bn.position.set(out(1.75), .05, 3.5); bn.rotation.y = -s * PI / 2; casa.add(bn); } }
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
    for (let i = 0; i < 6; i++) { const cs = new T.Group(); const cor = pick(r, ['#f3e3b5', '#e7a79b', '#b9d6c3', '#c7d2ee']); cs.add(wbox(7, 4.6, 7, cor, 0, 2.3, 0, .06)); const tel = cyl(0, 6.3, 3.2, pick(r, ['#9b3b2e', '#6b4a8a', '#2f5d8a']), 0, 6.4, 0, 4); tel.rotation.y = PI / 4; if (neveAgora) cs.add(telhadoNeve()); cs.add(tel, wbox(1.5, 2.6, .12, '#8b5a2b', 0, 1.3, 3.55, .04), wbox(1.5, 1.4, .12, '#9ec9ea', -2.1, 2.8, 3.55, .04), wbox(1.5, 1.4, .12, '#9ec9ea', 2.1, 2.8, 3.55, .04)); cs.position.set(-24 + i * 9.6, 0, -62); g.add(cs); }
    morros(g, noite ? '#101c2e' : '#7bb26a', -120, 8, r);
    for (let i = 0; i < 24; i++) g.add(arvore((i % 2 ? 1 : -1) * (22 + r() * 22), -60 + r() * 100, r));
    return { x: [-6.3, 6.3], z: [-42, 30], faixas: [[-2.8, 2.8]] };
  },
  campo(g, P, r, noite, apagado, hora) {             // estádio: gol em z = -9, marca do pênalti na origem, torcida amarela à esquerda e vermelha à direita
    g.add(plano(120, 120, 'grama', '#4f9a3f', '#478f38', 8, -.01));
    for (let i = 0; i < 14; i += 2) { const f = box(60, .02, 3, mat('#5dab49'), 0, .005, -18 + i * 3); f.receiveShadow = true; f.castShadow = false; g.add(f); }
    const li = (w, d, x, z) => { const b = box(w, .03, d, mat('#ffffff'), x, .03, z); b.castShadow = false; g.add(b); };
    li(44, .16, 0, -9); li(.16, 12, -11, -3); li(.16, 12, 11, -3); li(22, .16, 0, 3); li(.16, 4, -7, -7); li(.16, 4, 7, -7); li(14, .16, 0, -5);
    const mk = new T.Mesh(new T.CircleGeometry(.2, 20), mat('#ffffff')); mk.rotation.x = -PI / 2; mk.position.y = .03; g.add(mk);
    const gol = new T.Group(); gol.add(cyl(.12, .12, 3.6, '#ffffff', -4.4, 1.8, 0, 14), cyl(.12, .12, 3.6, '#ffffff', 4.4, 1.8, 0, 14)); const tr = cyl(.12, .12, 9.0, '#ffffff', 0, 3.6, 0, 14); tr.rotation.z = PI / 2; gol.add(tr);
    const rede = (w, h) => new T.MeshBasicMaterial({ map: rep(cvs(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 5; c.strokeRect(0, 0, 64, 64); }), w / .45, h / .45), transparent: true, opacity: .6, side: T.DoubleSide, depthWrite: false });
    const fu = new T.Mesh(new T.PlaneGeometry(8.8, 3.9), rede(8.8, 3.9)); fu.position.set(0, 1.75, -1.7); fu.rotation.x = .25; fu.userData.solido = true; gol.add(fu);
    for (const s of [-1, 1]) { const l = new T.Mesh(new T.PlaneGeometry(2.0, 3.6), rede(2, 3.6)); l.rotation.y = PI / 2; l.position.set(s * 4.4, 1.8, -1); gol.add(l); } gol.position.set(0, 0, -9); g.add(gol);
    const COR = { a: ['#fde047', '#facc15', '#16a34a', '#1d4ed8'], v: ['#dc2626', '#ef4444', '#ffffff', '#b91c1c'] }, gente = [];
    const arq = (x, z, ry, w) => { const a = new T.Group(); for (let i = 0; i < 9; i++) { a.add(wbox(w, 1.1, 1.9, i % 2 ? '#cbd5e1' : '#b6c2d1', 0, 1.0 + i * 1.1, -i * 1.8, .04));
      for (let q = -w / 2 + .8; q < w / 2 - .5; q += 1.25) { if (r() < .06) continue; const v = new T.Vector3(q + (r() - .5) * .3, 1.55 + i * 1.1, -i * 1.8 + .1).applyAxisAngle(new T.Vector3(0, 1, 0), ry).add(new T.Vector3(x, 0, z)); gente.push(v); } }
      a.add(wbox(w, 1.3, .25, '#1e3a8a', 0, .65, 1.2, .04)); a.position.set(x, 0, z); a.rotation.y = ry; g.add(a); };
    arq(0, -19, 0, 46); arq(-25, 2, PI / 2, 36); arq(25, 2, -PI / 2, 36); arq(0, 27, PI, 46);
    const M = new T.Matrix4(), cp = new T.InstancedMesh(rgeo(.8, .95, .5, .1), new T.MeshLambertMaterial({ color: '#ffffff' }), gente.length), cb = new T.InstancedMesh(new T.SphereGeometry(.33, 12, 9), new T.MeshLambertMaterial({ color: '#ffffff' }), gente.length), fs = gente.map(() => r() * 7), C = new T.Color();
    gente.forEach((v, i) => { const lado = v.x < (r() - .5) * 1.5 ? 'a' : 'v'; cp.setColorAt(i, C.set(COR[lado][r() < .7 ? 0 : 1 + (r() * 3 | 0)])); cb.setColorAt(i, C.set(PELES_T[r() * 5 | 0])); });
    cp.frustumCulled = cb.frustumCulled = false; g.add(cp, cb);
    ANIM.push(t => { gente.forEach((v, i) => { const h = Math.max(0, Math.sin(t * 6 + fs[i])) * .28; M.makeTranslation(v.x, v.y + .48 + h, v.z); cp.setMatrixAt(i, M); M.makeTranslation(v.x, v.y + 1.25 + h, v.z); cb.setMatrixAt(i, M); }); cp.instanceMatrix.needsUpdate = cb.instanceMatrix.needsUpdate = true; });
    for (const [x, z] of [[-21, -24], [21, -24]]) { g.add(cyl(.3, .4, 20, '#94a3b8', x, 10, z, 10), wbox(6, 3, .5, '#334155', x, 20.5, z, .1)); for (let i = 0; i < 8; i++) g.add(ball(.5, glow('#fff7d6'), x - 2.1 + (i % 4) * 1.4, 19.9 + (i >> 2) * 1.3, z + .35)); }
    return { x: [-20, 20], z: [-14, 22] };
  },
  vazio(g, P, r, noite) { g.add(chao('#101018')); g.add(plano(60, 60, 'ladrilho', '#171722', '#101018', 4, .01)); return { x: [-30, 30], z: [-30, 30] }; },
};
function carrinho(x, z, r) {
  const g = new T.Group(); g.add(wbox(2.6, 1.4, 1.6, '#f8fafc', 0, 1.0, 0, .12), wbox(2.8, .2, 1.8, '#ef4444', 0, 1.8, 0, .06), cyl(.06, .06, 3, '#e5e7eb', 0, 2.6, 0, 8));
  const u = new T.Mesh(new T.ConeGeometry(2, .7, 14), new T.MeshLambertMaterial({ color: '#ef4444' })); u.position.y = 4.2; u.castShadow = true; g.add(u);
  for (const sx of [-1, 1]) { const w = cyl(.38, .38, .14, '#1f2937', sx * 1.0, .38, .5, 14); w.rotation.z = PI / 2; g.add(w); }
  for (let i = 0; i < 4; i++) g.add(ball(.26, pick(r, ['#f472b6', '#fde68a', '#a78bfa', '#fb923c']), -.8 + i * .53, 1.85 + .28, 0));
  g.position.set(x, 0, z); return g; }
function placaMadeira(x, z, ry, r) { const g = new T.Group(); g.add(wbox(.2, 2.4, .2, '#5b3a1e', 0, 1.2, 0, .04), wbox(1.9, .7, .12, '#8b5a2b', 0, 2.3, .1, .04), placa(natalAgora ? 'POLO NORTE' : 'TRILHA', '#8b5a2b', '#fef3c7', 1.6, .5, 0, 2.3, .18)); g.position.set(x, 0, z); g.rotation.y = .3; return g; }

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
    const cm = cama(); cm.position.set(-3.9, 0, -3); g.add(cm);
    ponha(g, ursinho('#b45309'), -5.1, 1.5, -.7, .4).scale.setScalar(.6);
    g.add(wbox(1.3, 1.35, 1.3, '#9a6b3a', -1.2, .68, -5.2, .06), cyl(.07, .07, .9, '#222', -1.2, 1.8, -5.2, 8), cyl(.38, .62, .65, noite ? glowF('#ffe9a8') : mat('#f1e3b0'), -1.2, 2.5, -5.2, 16), wbox(.5, .5, .5, '#ef4444', -.9, 1.6, -4.8, .06));
    janela(g, 2.45, 3.7, -5.76, P, noite); g.add(cortinas(3.6, 4.8, '#f59e9e', .5, 2.45, -5.22));
    for (const [x, y, w, h] of [[-.6, 4.6, 1.5, 2], [5.0, 4.2, 1.2, 1.7], [-2.35, 4.2, 1.0, 1.0]]) ponha(g, quadro(w, h, r), x, y, -5.76);
    for (const z of [-3, -.2]) ponha(g, quadro(1.5, 1.2, r, '#fef3c7'), -5.78, 4.4, z, PI / 2);
    luzinhasParede(g, -5.7, 5.7, 6.5, -5.72, 0, noite, r);
    ponha(g, escrivaninha(r, noite), 5.0, 0, -3.1, -PI / 2);
    ponha(g, estante(4, 4.8, r), 5.5, 0, 2.2, -PI / 2);
    porta(g, -5.72, 4.0, PI / 2, '#8b5a2b');
    g.add(ball(1, '#7c3aed', 3.6, .8, 3.6)); g.children[g.children.length - 1].scale.set(1.2, .8, 1.2);
    g.add(at(tapete(r, '#e05252', '#fbbf24', 3.1), 1.0, 2.0));
    if (natalAgora) { const gw = guirlanda(); gw.scale.setScalar(.8); ponha(g, gw, -3.9, 4.7, -5.7); const av = arvoreNatal({ tam: [2.4] }, noite); ponha(g, av, .1, 0, -4.45); }
    for (const [x, z, c] of [[-2.6, 1.4, '#ef4444'], [-1.9, 1.9, '#3b82f6'], [2.6, 2.4, '#22c55e'], [3.1, 3.6, '#facc15']]) { const b = wbox(.6, .6, .6, c, x, .3, z, .06); b.rotation.y = x * 3; g.add(b, decal(cvs(64, 64, (cc) => { cc.fillStyle = '#fff'; cc.font = '44px Lilita'; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.fillText(pick(r, ['A', 'B', 'C', 'D']), 32, 34); }), .4, .4, x, .62, z, 0)); g.children[g.children.length - 1].rotation.x = -PI / 2; }
    g.add(ball(.4, '#fb923c', 2.9, .4, 1.0), ball(.4, '#60a5fa', -2.6, .4, 3.4));
    g.add(wbox(.7, .45, 1.1, '#f97316', -2.9, .22, 3.0, .15), wbox(.5, .35, .6, '#fde68a', -2.9, .55, 2.9, .1));
    return { x: [-5.3, 5.3], z: [-5.3, 17], teto: 6.1, dentro: true, cama: { x: -3.85, z: -4.8, y: 1.12, ocupar: cm.userData.ocupar } };
  },
  sala_comum(g, P, r, noite) {
    paredes(g, '#e8d9b8', '#8a6a47', 14, 14, 16, { papel: ['listras', '#efe3c6', '#e3d0a5'], lambri: '#f6efdd', piso2: '#7b5b3d', tile: 4 });
    ponha(g, sofa(6, '#2f6f73', '#3d8b90'), -2.4, 0, -5.7);
    ponha(g, quadro(3.2, 2, r, '#8b5a2b'), -2.4, 4.4, -6.78); ponha(g, quadro(1.1, 1.5, r), -5.4, 4.1, -6.78); ponha(g, quadro(1.1, 1.5, r), .6, 4.1, -6.78);
    janela(g, 3.6, 3.8, -6.76, P, noite); g.add(cortinas(3.8, 5.0, '#c2410c', .4, 3.6, -6.22));
    g.add(at(tapete(r, '#b8473f', '#e8c27a', 3.6), -2.4, -2.6));
    const mc = new T.Group(); mc.add(wbox(3.4, .14, 1.8, '#9a6b3a', 0, .95, 0, .05)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mc.add(wbox(.14, .9, .14, '#6b4423', sx * 1.5, .45, sz * .75, .03));
    mc.add(cyl(.2, .16, .3, '#f8fafc', -.9, 1.17, .1, 12), cyl(.2, .16, .3, '#f8fafc', -.4, 1.17, -.3, 12), wbox(.8, .1, .6, '#2563eb', .5, 1.07, .2, .03), wbox(.7, .08, .5, '#ef4444', .5, 1.16, .2, .03), cyl(.2, .26, .5, '#3b82f6', 1.2, 1.25, -.3, 12), ball(.28, '#fb7185', 1.2, 1.65, -.3)); ponha(g, mc, -2.4, 0, -2.6);
    ponha(g, tvSet(4.2), 6.15, 0, -1.5, -PI / 2);
    ponha(g, estante(5, 6.2, r), -6.5, 0, -1.6, PI / 2);
    ponha(g, mesaJanta(r), 4.0, 0, -3.8);
    ponha(g, relogio(r), -5.2, 5.2, -6.8);
    ponha(g, planta(2.6), -6.2, 0, -6.2); ponha(g, planta(2.2, '#7c3aed'), 6.2, 0, 3.2); ponha(g, luminariaPe(noite), 0.7, 0, -6.0); ponha(g, luminariaPe(noite), 6.3, 0, -4.6);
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
    if (natalAgora) { ponha(g, arvoreNatal({ tam: [4.2] }, noite), 5.6, 0, -6.1); luzinhasParede(g, -5, 5, 6.1, -7.7, 0, noite, r); } else ponha(g, planta(2.4), 7.0, 0, -6.8);
    g.add(lixeira(7.0, 5.0, '#2563eb'));
    return { x: [-7.3, 7.3], z: [-7.3, 20], teto: 6.1, dentro: true };
  },
});

/* ---------- peças animadas: cada uma registra em ANIM uma função do tempo global ---------- */
let ANIM = [];
const V3 = (x, y, z) => new T.Vector3(x, y, z);
function gotas(n, raio, cor, op, fn) {            // n bolinhas; fn(i, t) devolve [x, y, z, escala, escala vertical]
  const m = new T.InstancedMesh(new T.SphereGeometry(raio, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(cor), transparent: true, opacity: op, depthWrite: false }), n), M = new T.Matrix4();
  m.frustumCulled = false; ANIM.push(t => { for (let i = 0; i < n; i++) { const [x, y, z, s, sy] = fn(i, t); M.makeScale(s, sy || s, s); M.setPosition(x, y, z); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; });
  return m; }
function torno(pts, m, seg = 48) { const g = new T.Mesh(new T.LatheGeometry(pts.map(q => new T.Vector2(q[0], q[1])), seg), m); g.castShadow = g.receiveShadow = true; return g; }

function fonte(noite) {                           // bacia, dois pratos, cortina d'água, jatos em arco e espuma
  const g = new T.Group();
  const pedra = new T.MeshPhongMaterial({ color: '#e4ded3', shininess: 20, side: T.DoubleSide, emissive: new T.Color('#8c8070'), emissiveIntensity: noite ? .12 : .34 }), pedra2 = new T.MeshPhongMaterial({ color: '#d3cbbc', shininess: 20, side: T.DoubleSide, emissive: new T.Color('#8c8070'), emissiveIntensity: noite ? .12 : .34 });
  const aguaT = () => rep(cvs(256, 256, (c, W, H) => { c.fillStyle = '#39aee6'; c.fillRect(0, 0, W, H); const q = rng(4); c.lineCap = 'round'; for (let i = 0; i < 46; i++) { c.strokeStyle = q() < .5 ? 'rgba(255,255,255,.5)' : 'rgba(150,225,255,.6)'; c.lineWidth = 2 + q() * 4; const x = q() * W, y = q() * H, l = 14 + q() * 34; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 9, x + l, y); c.stroke(); } }), 2, 2);
  const agua = (r, y) => { const tx = aguaT(), m = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshPhongMaterial({ map: tx, emissive: new T.Color('#1787c4'), emissiveIntensity: noite ? .55 : .4, shininess: 90, specular: new T.Color('#9fdcff') })); m.rotation.x = -PI / 2; m.position.y = y; ANIM.push(t => { tx.offset.set(Math.sin(t * .5) * .08, t * .09); tx.rotation = Math.sin(t * .3) * .08; }); return m; };
  g.add(torno([[4.5, 0], [4.5, .22], [4.2, .32], [4.2, .78], [4.42, .88], [4.48, 1.02], [4.4, 1.14], [3.95, 1.14], [3.85, 1.04], [3.85, .3]], pedra, 64));
  for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, b = wbox(.34, .6, .16, '#c3bbac', Math.sin(a) * 4.2, .55, Math.cos(a) * 4.2, .05); b.rotation.y = a; g.add(b); }
  g.add(agua(3.9, .9));
  g.add(torno([[.95, .5], [.95, .95], [.6, 1.1], [.34, 1.5], [.34, 1.8], [.5, 1.95], [1.2, 2.1], [1.85, 2.42], [1.95, 2.56], [1.82, 2.56], [1.5, 2.36], [.2, 2.3]], pedra));
  g.add(agua(1.72, 2.47));
  g.add(torno([[.3, 2.3], [.2, 2.7], [.22, 3.0], [.6, 3.14], [.98, 3.38], [1.04, 3.48], [.92, 3.48], [.7, 3.36], [.1, 3.3]], pedra2));
  g.add(agua(.86, 3.42)); g.add(torno([[.16, 3.4], [.1, 3.65], [.17, 3.8], [.1, 3.95], [0, 4.0]], pedra2, 20));
  const cortT = () => rep(cvs(256, 128, (c, W, H) => { const q = rng(8); for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(${q() < .5 ? '255,255,255' : '170,228,255'},${.35 + q() * .5})`; const gx = q() * W, gy = q() * H, gw = 1 + q() * 3, gh = 24 + q() * 70; c.fillRect(gx, gy, gw, gh); c.fillRect(gx, gy - H, gw, gh); } }), 4, 1);
  const cortina = (r0, y0, r1, y1) => { const tx = cortT(), pts = []; for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push([r0 + (r1 - r0) * Math.sqrt(k), y0 + (y1 - y0) * k * k * .8 + (y1 - y0) * k * .2]); } const m = torno(pts, new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: .6, side: T.DoubleSide, depthWrite: false })); m.castShadow = m.receiveShadow = false; ANIM.push(t => { tx.offset.y = -(t * 1.3) % 1; }); return m; };
  g.add(cortina(1.95, 2.55, 2.35, .92), cortina(1.03, 3.47, 1.25, 2.48));
  // jato do topo e dez jatos em arco, gota por gota
  g.add(gotas(110, .034, '#e6f8ff', .85, (i, t) => { const k = (t * 1.15 + acaso(i)) % 1, a = i * 2.4, r = k * .62; return [Math.sin(a) * r, 3.95 + 3.1 * k - 3.6 * k * k, Math.cos(a) * r, .7 + acaso(i + 3) * .7, 1.5]; }));
  const J = 10, N = 46; g.add(gotas(J * N, .042, '#d9f3ff', .8, (i, t) => { const j = i / N | 0, k = ((i % N) / N + t * .95) % 1, a = j / J * 2 * PI + .15, r = lerp(3.65, 2.55, k); return [Math.sin(a) * r + (acaso(i) - .5) * .07, 1.0 + 5.2 * k - 5.25 * k * k, Math.cos(a) * r + (acaso(i + 7) - .5) * .07, .75 + acaso(i + 2) * .6, 1.7]; }));
  for (let j = 0; j < J; j++) { const a = j / J * 2 * PI + .15; g.add(cyl(.07, .1, .22, '#8b8478', Math.sin(a) * 3.65, .98, Math.cos(a) * 3.65, 8));
    for (let q = 0; q < 2; q++) { const an = new T.Mesh(new T.RingGeometry(.8, 1, 24), new T.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); an.rotation.x = -PI / 2; an.position.set(Math.sin(a) * 2.55, .915 + q * .004, Math.cos(a) * 2.55); ANIM.push(t => { const k = (t * .9 + q * .5 + acaso(j)) % 1; an.scale.setScalar(.06 + k * .42); an.material.opacity = (1 - k) * .75; }); g.add(an); } }
  g.add(gotas(150, .045, '#ffffff', .7, (i, t) => { const k = (t * 1.6 + acaso(i)) % 1, a = i * 2.39996, r = 2.35 + (acaso(i + 5) - .3) * .45 * k; return [Math.sin(a) * r, .92 + Math.sin(k * PI) * .26, Math.cos(a) * r, .5 + acaso(i + 1)]; }));
  return g;
}

function chama(h, r, sem, c0, c1, c2) {           // língua de fogo: gota que ondula, com degradê da base à ponta
  const NY = 12, pts = []; for (let i = 0; i <= NY; i++) { const k = i / NY; pts.push(new T.Vector2(r * Math.pow(Math.max(0, Math.sin(PI * Math.pow(k, .55))), .85) * (1 - k * .35) + .001, k * h)); }
  const ge = new T.LatheGeometry(pts, 12), P = ge.attributes.position, b = P.array.slice(), cor = new Float32Array(P.count * 3), A = new T.Color(c0), B = new T.Color(c1), C = new T.Color(c2), q = new T.Color();
  for (let i = 0; i < P.count; i++) { const k = b[i * 3 + 1] / h; q.copy(k < .45 ? A : B).lerp(k < .45 ? B : C, k < .45 ? k / .45 : (k - .45) / .55); cor.set([q.r, q.g, q.b], i * 3); }
  ge.setAttribute('color', new T.BufferAttribute(cor, 3));
  const m = new T.Mesh(ge, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .93, fog: false })); m.userData.solido = true;
  ANIM.push(t => { const viva = .82 + .2 * Math.sin(t * 9 + sem * 5) + .13 * Math.sin(t * 15.7 + sem * 9);
    for (let i = 0; i < P.count; i++) { const y = b[i * 3 + 1], k = y / h, w = k * k * h; P.setXYZ(i, b[i * 3] * (1 - k * .1) + Math.sin(t * 7 - k * 5 + sem * 4) * .17 * w, y * viva, b[i * 3 + 2] + Math.cos(t * 6.1 - k * 4.4 + sem * 7) * .13 * w); } P.needsUpdate = true; });
  return m; }
const roda = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n * 2 * PI); };

/* objetos prontos: "forma" no storyboard. Origem na base, no centro. */
const PROPS = {
  fonte: (o, n) => fonte(n),
  bola(o) {                                       // bola de futebol, gomos pretos; origem no chão
    const g = new T.Group(), q = new T.Group(), f = (1 + Math.sqrt(5)) / 2; q.add(ball(.5, '#ffffff', 0, 0, 0)); for (const a of [-1, 1]) for (const b of [-f, f]) for (const [x, y, z] of [[0, a, b], [a, b, 0], [b, 0, a]]) { const v = new T.Vector3(x, y, z).normalize(), m = new T.Mesh(new T.CircleGeometry(.17, 5), new T.MeshLambertMaterial({ color: '#15171c' })); m.position.copy(v.clone().multiplyScalar(.5)); m.lookAt(v.clone().multiplyScalar(2)); const c = new T.Mesh(new T.SphereGeometry(.505, 10, 6, 0, 2 * PI, 0, .33), new T.MeshLambertMaterial({ color: '#15171c' })); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v); q.add(c); }
    q.rotation.set(.35, .4, 0); q.position.y = .5; g.add(q); return g; },
  casa(o) {                                       // casinha de frente pra câmera: 4.4 de largura, 5.4 de altura
    const g = new T.Group(), c = o.cor || '#fca5a5', t = o.cor_telhado || '#b91c1c'; g.add(wbox(4.4, 3.3, 3.4, c, 0, 1.65, 0, .05)); const sh = new T.Shape(); sh.moveTo(-2.6, 0); sh.lineTo(2.6, 0); sh.lineTo(0, 2.0); sh.closePath(); const tl = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 4.0, bevelEnabled: false }), mat(t)); tl.position.set(0, 3.3, -2.0); tl.castShadow = true; g.add(tl);
    g.add(wbox(1.1, 2.1, .12, '#7c4a21', 0, 1.05, 1.74, .05), ball(.07, '#facc15', .36, 1.05, 1.84)); for (const s of [-1, 1]) { g.add(wbox(1.05, 1.05, .1, '#ffffff', s * 1.45, 1.9, 1.74, .04), wbox(.85, .85, .12, glow('#bfe6ff'), s * 1.45, 1.9, 1.76, .03), wbox(.07, .85, .14, '#ffffff', s * 1.45, 1.9, 1.78, .02)); } g.add(wbox(.6, 1.5, .6, escuro(t, .8), 1.4, 4.7, -.6, .04), wbox(1.5, .12, .7, '#cbd5e1', 0, .06, 2.1, .03)); return g; },
  chinelo(o) { const g = new T.Group(), c = o.cor || '#16a34a', a = wbox(.5, .1, 1.15, c, 0, .05, 0, .05); g.add(a); for (const s of [-1, 1]) { const t = rbox(.09, .07, .5, .03, '#f8fafc', s * .12, .2, -.2); t.rotation.set(.35, s * .5, 0); g.add(t); } g.add(ball(.06, '#f8fafc', 0, .16, -.42)); return g; },
  fogueira(o) {
    const g = new T.Group(), casca = ['#6b4226', '#5a3620', '#7a4d2d'];
    g.add(cyl(1.05, 1.12, .08, '#2c2522', 0, .04, 0, 24));
    roda(12, (i, a) => { const b = ball(.24, ['#8d8a86', '#75716d', '#a19d97'][i % 3], Math.sin(a) * 1.18, .15, Math.cos(a) * 1.18); b.scale.set(1.15, .8, .95); b.rotation.y = a + i; g.add(b); });
    roda(7, (i, a) => { const s = new T.Group(); s.position.set(Math.sin(a) * .78, .1, Math.cos(a) * .78); s.rotation.set(-Math.cos(a) * .85, 0, Math.sin(a) * .85); s.add(cyl(.12, .15, 1.35, casca[i % 3], 0, .62, 0, 9), cyl(.1, .125, .34, '#1c1411', 0, 1.2, 0, 9), cyl(.105, .105, .03, glow('#ff7a1c'), 0, 1.38, 0, 9), cyl(.155, .155, .03, '#d9a878', 0, -.06, 0, 9)); g.add(s); });
    g.add(gotas(26, .11, '#ff6a14', .95, (i, t) => { const a = i * 2.4, r = Math.sqrt(acaso(i)) * .75; return [Math.sin(a) * r, .1, Math.cos(a) * r, .55 + .4 * Math.abs(Math.sin(t * 2.4 + i)), .5]; }));
    roda(8, (i, a) => { const c = chama(1.25 + acaso(i) * .55, .3, i + .3, '#ffb021', '#ff6a13', '#d81f0a'); c.position.set(Math.sin(a) * .46, .12, Math.cos(a) * .46); g.add(c); });
    roda(5, (i, a) => { const c = chama(1.75 + acaso(i + 20) * .5, .3, i + 12, '#ffe04a', '#ff9a1f', '#f2440f'); c.position.set(Math.sin(a + .4) * .24, .15, Math.cos(a + .4) * .24); g.add(c); });
    const nuc = chama(1.5, .34, 31, '#fffbe0', '#ffe366', '#ffae2b'); nuc.position.y = .16; nuc.position.z = .12; g.add(nuc);
    const hl = halo('#ff8a2a', 4.6, .5); hl.position.y = 1; g.add(hl);
    g.add(gotas(34, .035, '#ffd56b', 1, (i, t) => { const k = (t * (.32 + acaso(i) * .3) + acaso(i + 9)) % 1, a = i * 2.4; return [Math.sin(a + t) * (.25 + k * .7), .8 + k * 3.1, Math.cos(a * 1.3 + t * .8) * (.25 + k * .7), (1 - k) * 1.25 + .05]; }));
    g.add(gotas(12, .3, '#55504e', .16, (i, t) => { const k = (t * .22 + i / 12) % 1; return [Math.sin(i + t * .6) * k * .7, 1.9 + k * 2.6, Math.cos(i * 2 + t * .5) * k * .5, .4 + k * 1.3]; }));
    if (o.luz !== false) { const L = new T.PointLight('#ff8f3a', 26, 13, 1.5); L.position.set(0, 1.6, .5); ANIM.push(t => { L.intensity = 26 + Math.sin(t * 11) * 4 + Math.sin(t * 17.3) * 3; L.position.x = Math.sin(t * 7) * .09; }); g.add(L); }
    return g; },
  relogio(o) {                                    // mostrador redondo com ponteiros, ou digital se tiver "texto"/"conta"
    const g = new T.Group(), R = (o.tam ? o.tam[0] : 2) / 2, aro = o.cor || '#1f2937', k = new T.Group(); k.position.y = R * (o.pulso ? 2.1 : 1); k.scale.setScalar(R); g.add(k);
    if (o.pulso) { const cp = o.cor_pulseira || '#7c2d12'; k.add(rbox(.95, 1.5, .16, .07, cp, 0, 1.35, -.1), rbox(.95, 1.5, .16, .07, cp, 0, -1.35, -.1)); for (let i = 0; i < 4; i++) { const f = cyl(.05, .05, .03, '#1c0d06', 0, -1.2 - i * .22, 0, 10); f.rotation.x = PI / 2; k.add(f); } }
    if (o.texto || o.conta) { k.add(rbox(2, 1.5, .34, .16, aro), telaDigital(o, 1.66, 1.14, .176)); if (o.pulso) k.add(rbox(.1, .26, .16, .04, '#9ca3af', 1.04, .2, 0)); return g; }
    const corpo = cyl(1, 1, .26, aro, 0, 0, 0, 56); corpo.rotation.x = PI / 2; const anel = new T.Mesh(new T.TorusGeometry(.95, .085, 14, 64), pm(o.cor_aro || '#e7b93c')); anel.position.z = .13; anel.castShadow = true;
    const face = new T.Mesh(new T.CircleGeometry(.9, 56), new T.MeshPhongMaterial({ map: mostradorTex(o.cor_fundo || '#fffdf5'), shininess: 60, emissive: new T.Color('#ffffff'), emissiveIntensity: .12 })); face.position.z = .135;
    const pont = (l, w, c, z) => { const p = new T.Group(); p.add(rbox(w, l, .035, .012, c, 0, l / 2 - .09, 0)); p.position.z = z; return p; };
    const hh = pont(.56, .085, '#1f2937', .165), mm = pont(.82, .06, '#1f2937', .19), ss = pont(.84, .025, '#e11d2e', .215), pino = cyl(.075, .075, .09, '#e11d2e', 0, 0, .2, 20); pino.rotation.x = PI / 2;
    k.add(corpo, anel, face, hh, mm, ss, pino); if (o.pulso) k.add(rbox(.16, .24, .2, .05, o.cor_aro || '#e7b93c', 1.07, 0, 0));
    const [h0, m0] = String(o.hora || '10:10').split(':').map(Number), vel = o.rapidez || 0;   // rapidez = minutos que passam por segundo de vídeo
    ANIM.push((t, lt) => { const min = (h0 || 0) * 60 + (m0 || 0) + lt * vel; hh.rotation.z = -min / 720 * 2 * PI; mm.rotation.z = -min / 60 * 2 * PI; const s = Math.floor(lt), f = smooth((lt - s) * 7); ss.rotation.z = -(s + f) / 60 * 2 * PI; });
    return g; },
  pizza(o) {
    const g = new T.Group(), n = clamp(o.fatias ?? 8, 0, 8), y0 = o.caixa === false ? 0 : .14;
    if (o.caixa !== false) { const c = '#d6a870', c2 = '#c08f55'; g.add(wbox(2.5, .1, 2.5, c, 0, .05, 0, .03)); for (const s of [-1, 1]) g.add(wbox(2.5, .3, .07, c2, 0, .16, s * 1.22, .02), wbox(.07, .3, 2.5, c2, s * 1.22, .16, 0, .02));
      const tp = new T.Group(); tp.position.set(0, .3, -1.24); tp.add(wbox(2.5, 2.5, .08, c, 0, 1.25, 0, .03)); const a = cvs(256, 256, (q) => { q.translate(128, 128); q.strokeStyle = '#c81e1e'; q.lineWidth = 8; q.beginPath(); q.arc(0, 0, 104, 0, 2 * PI); q.stroke(); q.fillStyle = '#c81e1e'; q.font = '70px Lilita'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('PIZZA', 0, 6); }); tp.add(decal(a, 2.1, 2.1, 0, 1.25, .05)); tp.rotation.x = -.35; g.add(tp);
      g.add(wbox(2.3, .02, 2.3, '#efe3cf', 0, .115, 0, .005)); }
    const fatia = (ang, bite, cx, cz, esc) => { const R = 1.08, th = PI / 4, P = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
      // contorno da fatia; a mordida são três arcos que comem a lateral
      const contorno = (R1, m) => { const s = new T.Shape(); s.moveTo(...P(m * 2.2 + .001, th / 2)); s.lineTo(...P(R1 * .3, m)); if (bite) for (let j = 0; j <= 18; j++) { const u = j / 18, r = R1 * (.3 + .48 * u); s.lineTo(...P(r, m + (.26 + .07 * Math.abs(Math.sin(u * 3 * PI))) * Math.pow(Math.sin(u * PI), .35))); } s.lineTo(...P(R1, m * .6)); for (let i = 1; i <= 8; i++) s.lineTo(...P(R1, m * .6 + (th - m * 1.2) * i / 8)); s.closePath(); return s; };
      const f = new T.Group(), ext = (s, d, c) => { const e = new T.Mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 2 }), pm(c)); e.castShadow = e.receiveShadow = true; return e; };
      const qj = ext(contorno(R * .88, .035), .035, '#ffc93c'); qj.position.z = .055; f.add(ext(contorno(R, 0), .05, '#d9963f'), qj);
      const bd = new T.Mesh(new T.TorusGeometry(R * .95, .085, 10, 14, th - .04), pm('#b96a24')); bd.position.z = .075; bd.rotation.z = .02; bd.castShadow = true; f.add(bd);
      for (const [r, a, z] of [[.78, .16, .12], [.8, .58, .12], [.5, .54, .09]]) { const [x, y] = P(r, a), p = cyl(z, z, .035, '#c62f22', x, y, .12, 18), p2 = cyl(z * .78, z * .78, .04, '#dd4a36', x, y, .123, 18); p.rotation.x = p2.rotation.x = PI / 2; if (!(bite && a < .3)) f.add(p, p2); }
      for (const [r, a] of [[.64, .6], [.66, .42], [.9, .4]]) { const [x, y] = P(r, a), l = ball(.05, '#3d9a35', x, y, .13); l.scale.set(1.3, .7, .35); l.rotation.z = a * 5; f.add(l); }
      const w = new T.Group(); w.add(f); f.rotation.x = -PI / 2; w.rotation.y = ang; w.position.set(cx, y0, cz); w.scale.setScalar(esc); return w; };
    if (n === 1) g.add(fatia(PI / 2 - PI / 8, !!o.mordida, 0, .95, 1.5)); else for (let i = 0; i < n; i++) g.add(fatia(i * PI / 4 + PI / 2, false, 0, 0, 1));
    if (n && o.vapor !== false && !o.mordida) g.add(gotas(10, .07, '#ffffff', .12, (i, t) => { const k = (t * .35 + i / 10) % 1; return [Math.sin(i * 2 + t) * .35, .3 + k * 1.3, Math.cos(i * 3) * .35, .5 + k * 1.2]; }));
    return g; },
  mesa(o) { const [w, h, d] = o.tam || [3.4, 1.5, 2.2], g = new T.Group(), c = o.cor || '#dc2626', lado = mat('#fff7ed'), tp = new T.Mesh(rgeo(w, .1, d, .04), [lado, lado, new T.MeshLambertMaterial({ map: papelTex('xadrez', '#fff7ed', c, 2, 1.4) }), lado, lado, lado]); tp.position.y = h - .05; tp.receiveShadow = tp.castShadow = true; g.add(tp);
    const saia = (l, x, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(l, .4), new T.MeshLambertMaterial({ map: papelTex('xadrez', '#fff7ed', c, l / 1.7, .25), side: T.DoubleSide })); m.position.set(x, h - .27, z); m.rotation.y = ry; return m; };
    g.add(saia(w, 0, d / 2, 0), saia(w, 0, -d / 2, PI), saia(d, w / 2, 0, PI / 2), saia(d, -w / 2, 0, -PI / 2)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(wbox(.18, h - .1, .18, '#6b4423', x * (w / 2 - .25), h / 2 - .05, z * (d / 2 - .25), .04)); return g; },
  cadeira(o) { const c = o.cor || '#b45309', g = new T.Group(); g.add(wbox(1, .12, 1, c, 0, .95, 0, .05), wbox(1, .28, .1, c, 0, 2.1, -.45, .05), wbox(1, .2, .1, c, 0, 1.6, -.45, .05)); for (const x of [-1, 1]) g.add(wbox(.12, .95, .12, c, x * .42, .47, .42, .03), wbox(.12, 2.25, .12, c, x * .42, 1.12, -.45, .03)); return g; },
  cama: o => cama(o.cor),
  nuvem(o) { const w = (o.tam ? o.tam[0] : 2.2) / 2.2, g = new T.Group(), cr = new T.Color(o.cor || '#8a96a5'), m = new T.MeshPhongMaterial({ color: cr, shininess: 6, emissive: cr, emissiveIntensity: .16 }), n = new T.Group(); n.scale.setScalar(w); g.add(n);
    for (const [x, y, z, r] of [[0, .42, 0, .55], [-.55, .3, .05, .42], [.58, .32, 0, .45], [-.95, .2, 0, .27], [1.0, .2, .04, .28], [.2, .25, .32, .38], [-.28, .24, .34, .36], [.1, .22, -.32, .4]]) { const b = ball(r, m, x, y, z); b.scale.y = .86; n.add(b); }
    ANIM.push(t => { n.position.y = Math.sin(t * 1.7) * .05; n.scale.set(w * (1 + Math.sin(t * 2.1) * .02), w, w); });
    if (o.chuva) { const q = o.queda || 3; g.add(gotas(46, .03, '#7cc8ff', .9, (i, t) => { const k = (t * (1.5 + acaso(i) * .5) + acaso(i + 3)) % 1; return [(acaso(i + 11) - .5) * 1.9 * w, .05 - k * q, (acaso(i + 23) - .5) * .9 * w, 1, 4.2]; }), gotas(22, .035, '#bfe6ff', .8, (i, t) => { const k = (t * 2 + acaso(i)) % 1, a = i * 2.4, c = Math.floor(t * 2 + acaso(i)); return [(acaso(i + c) - .5) * 1.9 * w + Math.sin(a) * k * .16, .05 - q + Math.sin(k * PI) * .14, (acaso(i + c + 50) - .5) * .9 * w + Math.cos(a) * k * .16, 1 - k * .5]; })); }
    return g; },
  carta(o) { const g = new T.Group(); g.add(rbox(1.5, 1, .06, .025, o.cor || '#fff8e7', 0, .5, 0, false)); g.add(decal(cvs(384, 256, (c, W, H) => { c.fillStyle = o.cor || '#fff8e7'; c.fillRect(0, 0, W, H); c.strokeStyle = '#b9a27a'; c.lineWidth = 5; c.beginPath(); c.moveTo(6, 6); c.lineTo(W / 2, H * .58); c.lineTo(W - 6, 6); c.moveTo(6, H - 6); c.lineTo(W * .38, H * .46); c.moveTo(W - 6, H - 6); c.lineTo(W * .62, H * .46); c.stroke(); c.strokeRect(4, 4, W - 8, H - 8); c.fillStyle = '#b91c1c'; c.beginPath(); c.arc(W / 2, H * .58, 30, 0, 2 * PI); c.fill(); c.fillStyle = '#f7d9a8'; c.font = '34px Lilita'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.texto || '', W / 2, H * .59); }), 1.44, .94, 0, .5, .034)); return g; },
  papel(o) { const g = new T.Group(); g.add(rbox(1.1, 1.4, .04, .015, '#fffdf3', 0, .7, 0, false)); g.add(decal(cvs(256, 326, (c, W, H) => { c.fillStyle = '#fffdf3'; c.fillRect(0, 0, W, H); c.fillStyle = '#a9c3e6'; for (let y = 50; y < H; y += 34) c.fillRect(14, y, W - 28, 3); c.fillStyle = '#1f2937'; c.textAlign = 'center'; let s = 50; const ls = String(o.texto || '').split('|'); c.font = `${s}px Lilita`; const mw = Math.max(1, ...ls.map(l => c.measureText(l).width)); if (mw > W - 36) { s *= (W - 36) / mw; c.font = `${s}px Lilita`; } ls.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * s * 1.2 + s * .3)); }), 1.06, 1.36, 0, .7, .024)); return g; },
  bolo(o) { const g = new T.Group(), n = o.velas ?? 5; g.add(cyl(1.15, 1.15, .06, '#f8fafc', 0, .03, 0, 40), cyl(.95, .95, .6, o.cor || '#f9a8d4', 0, .36, 0, 40), cyl(.62, .62, .5, '#fff7ed', 0, .9, 0, 36)); roda(16, (i, a) => g.add(ball(.1, '#fff', Math.sin(a) * .9, .66, Math.cos(a) * .9))); roda(10, (i, a) => g.add(ball(.08, PAL[i % 8], Math.sin(a) * .64, .68, Math.cos(a) * .64)));
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, x = n > 1 ? Math.sin(a) * .38 : 0, z = n > 1 ? Math.cos(a) * .38 : 0; g.add(cyl(.045, .045, .36, PAL[(i * 3) % 8], x, 1.32, z, 10)); if (o.apagadas) continue; const f = chama(.26, .065, i * 3, '#fff6c8', '#ffc83a', '#ff7a1a'); f.position.set(x, 1.5, z); g.add(f); const h = halo('#ffb347', .7, .5); h.position.set(x, 1.6, z); g.add(h); } return g; },
  vela(o) { const g = new T.Group(); g.add(cyl(.36, .42, .08, '#b08d3c', 0, .04, 0, 24), cyl(.17, .19, .9, o.cor || '#fff7e0', 0, .52, 0, 20), cyl(.015, .015, .12, '#222', 0, 1.02, 0, 6)); if (!o.apagadas) { const f = chama(.42, .1, 2, '#fff6c8', '#ffc83a', '#ff7a1a'); f.position.y = 1.02; const h = halo('#ffb347', 1.8, .6); h.position.y = 1.2; g.add(f, h); } return g; },
  presente(o) { const g = new T.Group(), c = o.cor || '#ef4444', l = o.cor_laco || '#fde047'; g.add(rbox(1.3, 1, 1.3, .06, c, 0, .5, 0), rbox(1.42, .24, 1.42, .05, c, 0, 1.08, 0), rbox(.24, 1.22, 1.45, .02, l, 0, .61, 0), rbox(1.45, 1.22, .24, .02, l, 0, .61, 0)); for (const s of [-1, 1]) { const a = new T.Mesh(new T.TorusGeometry(.2, .07, 10, 20), pm(l)); a.position.set(s * .2, 1.36, 0); a.rotation.z = s * .5; a.scale.x = 1.3; g.add(a); } g.add(ball(.11, l, 0, 1.28, 0)); return g; },
  espelho(o) { const g = new T.Group(); g.add(rbox(1.9, 3.3, .16, .07, o.cor || '#c9962f', 0, 1.75, 0)); g.add(decal(cvs(128, 224, (q, W, H) => { const gr = q.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#e6f6ff'); gr.addColorStop(.5, '#9cc9e2'); gr.addColorStop(1, '#d3ecf8'); q.fillStyle = gr; q.fillRect(0, 0, W, H); q.fillStyle = 'rgba(255,255,255,.55)'; for (const [x, w] of [[20, 22], [54, 9]]) { q.beginPath(); q.moveTo(x + 50, 0); q.lineTo(x + 50 + w, 0); q.lineTo(x - 20 + w, H); q.lineTo(x - 20, H); q.fill(); } }), 1.56, 2.96, 0, 1.75, .085)); for (const s of [-1, 1]) g.add(wbox(.16, .3, .8, '#7c5a1e', s * .7, .12, 0, .04)); return g; },
  porta(o) { const g = new T.Group(); porta(g, 0, 0, 0, o.cor || '#8b5a2b'); if (o.tranca) g.add(rbox(1.5, .16, .12, .03, '#9ca3af', 0, 2.7, .24), rbox(.34, .4, .16, .06, '#eab308', .5, 2.45, .28)); return g; },
  livro(o) { const g = new T.Group(), c = o.cor || '#7c2d12'; g.add(rbox(1.3, 1.7, .08, .03, c, 0, .85, .14), rbox(1.3, 1.7, .08, .03, c, 0, .85, -.14), rbox(1.2, 1.6, .24, .02, '#fffbea', .03, .85, 0, false), rbox(.1, 1.7, .36, .03, c, -.62, .85, 0)); g.add(placa(o.texto || 'REGRAS', c, '#fde68a', 1, .42, 0, 1.15, .186)); return g; },
  celular(o) { const g = new T.Group(); g.add(rbox(1, 2, .12, .05, '#111827', 0, 1, 0)); g.add(decal(cvs(160, 330, (c, W, H) => { c.fillStyle = o.cor || '#1d4ed8'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; rr(c, 12, 110, W - 24, 90, 16); c.fill(); c.fillStyle = '#111'; c.font = '28px Lilita'; c.textAlign = 'center'; c.textBaseline = 'middle'; const l = String(o.texto || 'OI').split('|'); l.forEach((q, i) => c.fillText(q, W / 2, 155 + (i - (l.length - 1) / 2) * 32, W - 40)); }), .88, 1.82, 0, 1, .064, 0, false, true)); return g; },
};
/* ==================== NATAL ====================
 * Tudo que é natalino mora aqui: neve, gorro, Papai Noel, duende, boneco de neve, rena, árvore, lareira, oficina, telhado.
 * natalAgora / neveAgora são ligados em build(), por cena. */
const NEVE = new T.MeshPhongMaterial({ color: '#eef4fb', shininess: 8, specular: new T.Color('#222233'), emissive: new T.Color('#5c6f8c'), emissiveIntensity: .12 });
const NEVE_CHAO = { grama: ['#dfe8f2', '#d6e1ed'], terra: ['#dbe5ef', '#cbd8e5'], calcada: ['#d5dee8', '#b9c5d2'], asfalto: ['#78828f', '#78828f'] };
let natalAgora = true, neveAgora = false;
const montinho = (raio, x, y, z, achata = .6) => { const b = ball(raio, NEVE, x, y, z); b.scale.y = achata; b.userData.fofo = true; return b; };   // fofo: neve que cede (patim de trenó afunda um pouco sem ser erro)
const telhadoNeve = () => { const t = cyl(0, 5.57, 2.86, NEVE, 0, 6.64, 0, 4); t.rotation.y = PI / 4; return t; };
const agasalho = q => { const a = [], c = ['#d61f2c', '#15803d', '#1d4ed8', '#ffffff', '#a21caf']; if (q() < .6) a.push('gorro'); if (q() < .5) a.push('cachecol'); return { manga_longa: true, acessorios: a, cor_gorro: c[q() * 3 | 0], cor_cachecol: c[q() * 5 | 0] }; };
const tubo = (pts, raio, m, seg = 60) => { const t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, raio, 10, false), m); t.castShadow = true; return t; };

function gorro(cor, pelo = '#ffffff') {           // assenta no topo da cabeça; a ponta cai de lado e balança
  const g = new T.Group(), c = pm(cor), p = mat(pelo);
  const aba = new T.Mesh(new T.TorusGeometry(.43, .12, 12, 36), p); aba.rotation.x = PI / 2; aba.position.y = .74; aba.castShadow = true; g.add(aba);
  g.add(cyl(.33, .42, .26, c, 0, .88, 0, 28));
  let pai = new T.Group(); pai.position.y = 1.0; g.add(pai); const juntas = [];
  for (let i = 0; i < 4; i++) { const r0 = .33 - i * .075, r1 = .33 - (i + 1) * .075; pai.add(ball(r0, c, 0, 0, 0), cyl(r1, r0, .24, c, 0, .12, 0, 22)); const f = new T.Group(); f.position.y = .22; pai.add(f); juntas.push(f); pai = f; }
  pai.add(ball(.14, p, 0, .06, 0));
  ANIM.push(t => juntas.forEach((j, i) => { j.rotation.z = -.5 + Math.sin(t * 2.6 - i * .5) * .07; j.rotation.x = Math.sin(t * 1.9 - i * .6) * .05 - .04; }));
  return g; }

function olhosAcesos(head, cor, y = .46, z = .4, dx = .1, s = .045) {
  for (const k of [-1, 1]) { const h = halo(cor, s * 8, .75); h.position.set(k * dx, y, z + .05); head.add(ball(s, glow(cor), k * dx, y, z), h); } }

function makeNoel(d, expr) {                      // "sombrio": true = roupa encardida, pele cinza, olhos acesos
  const mau = !!d.sombrio, roupa = d.camisa || (mau ? '#6d0f16' : '#d61f2c'), pelo = d.cor_pelo || (mau ? '#a59d8e' : '#ffffff'), cb = mat(d.cor_barba || (mau ? '#8f897c' : '#ffffff'));
  const r = makePessoa({ pele: mau ? '#8d8e82' : '#f1c7a3', calca: roupa, sapato: '#17171b', luva: mau ? '#201a1c' : '#f8fafc', cabelo: 'careca', manga_longa: true, ...d, camisa: roupa, cor_gorro: d.cor_gorro || roupa, cor_pelo: pelo,
    acessorios: ['gorro', ...(d.acessorios || []).filter(a => a !== 'gorro' && a !== 'barba')], escala: (d.escala || 1) * 1.16 }, expr || (mau ? 'oco' : 'feliz'));
  const p = mat(pelo), pan = ball(.5, pm(roupa), 0, .38, .1); pan.scale.set(1.12, .86, .92); r.up.add(pan);
  const cinto = new T.Mesh(new T.TorusGeometry(.5, .075, 8, 40), pm('#141416')); cinto.rotation.x = PI / 2; cinto.position.set(0, .32, .08); cinto.scale.set(1.16, .97, 1.5);
  r.up.add(cinto, rbox(.3, .26, .08, .03, '#e7b93c', 0, .32, .6), rbox(.16, .13, .1, .02, '#141416', 0, .32, .6));
  const barra = new T.Mesh(new T.TorusGeometry(.48, .11, 10, 36), p); barra.rotation.x = PI / 2; barra.position.set(0, -.03, .02); barra.scale.set(1.1, .82, 1); r.up.add(barra, rbox(.17, .42, .1, .04, p, 0, .78, .29, false));
  for (const e of [r.eL, r.eR]) e.add(rbox(.5, .15, .52, .07, p, 0, -.37, 0, false));
  for (const j of [r.jL, r.jR]) j.add(rbox(.52, .14, .56, .06, p, 0, -.22, 0, false));
  // barba em camadas, deixando a boca livre, e bigode
  const fio = (th, y, sx, sy, f = 0) => { const b = ball(1, cb, Math.sin(th) * (.4 + f), y, Math.cos(th) * (.4 + f)); b.scale.set(sx, sy, .1); b.rotation.y = th; r.head.add(b); };
  for (let i = 0; i < 9; i++) { const th = (i - 4) * .3; fio(th, .05 + .3 * Math.pow(Math.abs(th) / 1.2, 2), .13, .17); }
  for (let i = 0; i < 6; i++) { const th = (i - 2.5) * .24; fio(th, -.12 + .12 * Math.abs(th), .14, .19, .02); }
  for (let i = 0; i < 3; i++) fio((i - 1) * .2, -.3 - (i === 1 ? .1 : 0), .12, .2, .03);
  if (mau) { for (let i = 0; i < 7; i++) { const th = (i - 3) * .24; r.head.add(cyl(.05, 0, .32 + acaso(i) * .3, cb, Math.sin(th) * .42, -.42 - acaso(i + 4) * .12 + .2 * Math.abs(th), Math.cos(th) * .42, 6)); } olhosAcesos(r.head, d.olhos || '#ffcf4a'); }
  else { for (const s of [-1, 1]) { const b = ball(1, cb, s * .11, .33, .42); b.scale.set(.13, .05, .06); b.rotation.z = -s * .28; r.head.add(b); } r.head.add(ball(.065, pm('#e59a7c'), 0, .39, .42)); }
  return r; }

function makeDuende(d, expr) {                    // "sombrio": true = esverdeado, olhos acesos
  const mau = !!d.sombrio, cor = d.camisa || (mau ? '#23442c' : '#16a34a'), det = d.cor_detalhe || (mau ? '#6d0f16' : '#d61f2c'), pele = d.pele || (mau ? '#8fa08a' : '#f1c7a3');
  const r = makePessoa({ cabelo: 'curto', cor_cabelo: mau ? '#1c1c1c' : '#b45309', sapato: det, calca: mau ? '#3a3a3a' : '#f8fafc', manga_longa: true, ...d, pele, camisa: cor, cor_gorro: d.cor_gorro || cor,
    acessorios: ['gorro', ...(d.acessorios || []).filter(a => a !== 'gorro')], escala: (d.escala || 1) * .68 }, expr || (mau ? 'oco' : 'feliz'));
  for (const s of [-1, 1]) { const o = cyl(0, .15, .52, pm(pele), s * .58, .5, -.02, 12); o.rotation.z = -s * 1.22; o.scale.z = .5; r.head.add(o); }
  roda(9, (i, a) => { r.up.add(cyl(.15, 0, .28, pm(det), Math.sin(a) * .46, .9, Math.cos(a) * .3, 4), ball(.04, '#facc15', Math.sin(a) * .47, .75, Math.cos(a) * .31)); });
  r.up.add(rbox(1.0, .13, .54, .04, '#1b1b1f', 0, .22, 0), rbox(.24, .2, .06, .03, '#facc15', 0, .22, .28));
  for (const p of [r.lL, r.lR]) { const j = p.userData.j; for (let i = 0; i < 2; i++) j.add(rbox(.45, .09, .48, .03, det, 0, -.02 - i * .18, 0)); p.add(rbox(.49, .09, .52, .03, det, 0, -.3, 0)); p.userData.f.add(ball(.13, det, 0, .08, .5), ball(.07, '#facc15', 0, .2, .56)); }
  if (mau) olhosAcesos(r.head, d.olhos || '#b7ff5a');
  return r; }

function corpoNeve(g, mau, d = {}) {              // três bolas, carvão, cenoura; devolve a cabeça e os braços
  const n = new T.MeshPhongMaterial({ color: mau ? '#c9d2dd' : '#f3f7fc', shininess: 10, emissive: new T.Color('#5c6f8c'), emissiveIntensity: .15 }), carv = pm('#15151a');
  const b = ball(1, n, 0, .85, 0), m = ball(.72, n, 0, 2.05, 0); b.scale.y = .92; g.add(b, m);
  for (let i = 0; i < 3; i++) g.add(ball(.075, carv, 0, 1.75 + i * .27, .69 + (i === 1 ? .03 : 0)));
  const head = new T.Group(); head.position.y = 2.62; g.add(head); head.add(ball(.54, n, 0, .42, 0));
  const nar = cyl(0, .09, .62, pm('#f97316'), 0, .42, .78, 12); nar.rotation.x = PI / 2; head.add(nar);
  for (const s of [-1, 1]) head.add(ball(mau ? .12 : .08, carv, s * .19, .58, .46));
  if (mau) {
    olhosAcesos(head, d.olhos || '#ff3b30', .58, .56, .19, .05);
    for (let i = 0; i < 8; i++) { const k = (i - 3.5) / 3.5; head.add(cyl(i % 2 ? 0 : .06, i % 2 ? .06 : 0, .2, carv, k * .34, .2 + k * k * .12 + (i % 2 ? -.02 : .02), .5 - k * k * .1, 4)); }
    for (const s of [-1, 1]) { const q = rbox(.24, .05, .06, .02, carv, s * .2, .74, .45); q.rotation.z = s * .5; head.add(q); }
  } else for (let i = 0; i < 6; i++) { const k = (i - 2.5) / 2.5; head.add(ball(.042, carv, k * .25, .2 + k * k * .09, .5 - k * k * .06)); }
  const cc = pm(d.cor_cachecol || '#d61f2c');
  head.add(cyl(.62, .62, .07, pm('#1b1b22'), 0, .86, 0, 28), cyl(.4, .42, .55, pm('#1b1b22'), 0, 1.15, 0, 28), cyl(.43, .43, .12, cc, 0, .95, 0, 28));
  const ca = new T.Mesh(new T.TorusGeometry(.46, .13, 10, 28), cc); ca.rotation.x = PI / 2; ca.position.y = 2.64; g.add(ca, rbox(.26, .75, .12, .04, cc, .26, 2.25, .68));
  const br = s => { const p = new T.Group(); p.position.set(s * .62, 2.15, 0); const q = new T.Group(); q.rotation.z = s * 1.0; p.add(q); q.add(cyl(.05, .035, 1.25, '#5b3a1e', 0, -.6, 0, 7));
    for (const [a, y] of [[.6, -1.05], [-.6, -1.0], [.1, -1.25]]) { const f = cyl(.025, .02, .4, '#5b3a1e', Math.sin(a) * .16, y - .14, 0, 5); f.rotation.z = a; q.add(f); } g.add(p); return p; };
  return { head, aL: br(-1), aR: br(1) }; }
function makeBonecoNeve(d) {                      // desliza em vez de andar
  const root = new T.Group(), body = new T.Group(), up = new T.Group(); root.add(body); body.add(up);
  const c = corpoNeve(up, !!d.sombrio, d), esc = (d.escala || 1) * .86; root.scale.setScalar(esc);
  return { root, body, up, head: c.head, aL: c.aL, aR: c.aR, esc, base: 0, h: 3.35 * esc, kind: 'boneco_neve' }; }

function makeRena(d) {                            // quatro patas com passo, galhada, nariz aceso
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const mau = !!d.sombrio, cor = d.cor || (mau ? '#2b2420' : '#8a5a33'), cl = d.cor_barriga || (mau ? '#4a423c' : '#e8cfa8'), chf = pm(mau ? '#cfc7b0' : '#d9bd8c');
  const up = new T.Group(); up.position.y = 1.25; body.add(up); up.add(pbox(.95, .95, 2.0, cor, 0, .2, 0), pbox(.78, .4, 1.5, cl, 0, -.16, .05), ball(.18, cl, 0, .5, -1.05));
  const sel = new T.Mesh(new T.TorusGeometry(.56, .07, 8, 28), pm(d.cor_coleira || '#d61f2c')); sel.position.set(0, .2, .5); sel.scale.set(.95, .98, 1); up.add(sel);
  const pes = pbox(.5, 1.1, .55, cor, 0, .85, 1.05); pes.rotation.x = .35; up.add(pes);
  const head = new T.Group(); head.position.set(0, 1.35, 1.3); up.add(head);
  head.add(pbox(.74, .7, .78, cor, 0, .12, 0), pbox(.52, .44, .6, cl, 0, -.04, .52), ball(.17, glow(mau ? '#ff2a1f' : '#ff3b30'), 0, .1, .86));
  const hl = halo('#ff3b30', mau ? 1.5 : 1.0, .6); hl.position.set(0, .1, .95); head.add(hl);
  for (const s of [-1, 1]) {
    if (mau) head.add(ball(.13, '#08080a', s * .24, .28, .34), ball(.05, glow(d.olhos || '#ffffff'), s * .24, .28, .46)); else head.add(ball(.12, '#ffffff', s * .24, .28, .34), ball(.07, '#15151a', s * .25, .28, .43));
    const o = cyl(0, .13, .42, pm(cor), s * .5, .35, -.12, 8); o.rotation.z = -s * 1.2; head.add(o);
    head.add(tubo([[s * .2, .42, -.1], [s * .42, .85, -.2], [s * .68, 1.25, -.12], [s * .6, 1.75, .05]], .06, chf, 20), tubo([[s * .42, .85, -.2], [s * .36, 1.1, .12], [s * .3, 1.3, .25]], .045, chf, 12), tubo([[s * .68, 1.25, -.12], [s * .95, 1.45, 0], [s * 1.02, 1.72, .08]], .045, chf, 12)); }
  if (mau) for (let i = 0; i < 5; i++) head.add(cyl(.05, 0, .18, pm('#f4efdc'), -.18 + i * .09, -.3, .74, 5));
  const leg = (x, z) => { const p = new T.Group(); p.position.set(x, 1.25, z); p.add(pbox(.26, 1.1, .3, cor, 0, -.5, 0), pbox(.3, .24, .38, '#1b1714', 0, -1.13, .03)); body.add(p); return p; };
  const esc = .92 * (d.escala || 1); root.scale.setScalar(esc);
  const rig = { root, body, up, head, aL: leg(-.32, .75), aR: leg(.32, .75), lL: leg(-.32, -.75), lR: leg(.32, -.75), perna: 1.25 * esc, esc, base: 0, h: 3.6 * esc, kind: 'criatura' };
  rig.vida = (r, t, acao) => { if (acao === 'falar' || acao === 'olhar_volta') { setLimbs(r, 0, 0, 0, 0); r.up.rotation.set(0, 0, 0); r.up.position.y = 1.25; r.head.rotation.set(Math.sin(t * 5) * .06, acao === 'olhar_volta' ? Math.sin(t * 2) * .7 : 0, 0); } };
  return rig; }

function arvoreNatal(o, noite) {                  // tam: [altura]; apagada: true desliga as luzes; luz: true ilumina em volta
  const g = new T.Group(), e = (o.tam ? o.tam[0] : 5) / 5.6, k = new T.Group(); k.scale.setScalar(e); g.add(k);
  const v = [pm(o.cor || '#1c5f31'), pm(tom(o.cor || '#1c5f31', '#2f8f4a', .45))];
  k.add(cyl(.2, .26, .7, '#5b3a1e', 0, .35, 0, 12), cyl(.5, .42, .42, '#b91c1c', 0, .21, 0, 20), cyl(.53, .53, .08, '#facc15', 0, .4, 0, 20));
  const raio = y => lerp(1.78, .12, clamp((y - .7) / 4.4, 0, 1));
  for (let i = 0; i < 6; i++) { const R = 1.8 - i * .28, y = .62 + i * .72; k.add(cyl(R * .22, R * .88, 1.25, v[i % 2], 0, y + .62, 0, 20));
    const n = 15 - i * 2; for (let j = 0; j < n; j++) { const a = j / n * 2 * PI + i * .3, f = cyl(0, R * .3, R * .66, v[(i + 1) % 2], Math.sin(a) * R * .72, y + .1, Math.cos(a) * R * .72, 6); f.rotation.set(Math.cos(a) * 1.95, 0, -Math.sin(a) * 1.95); k.add(f); } }
  const helice = (n, volta, off, f) => { for (let i = 0; i < n; i++) { const q = i / (n - 1), y = .85 + q * 4.0, a = q * volta * 2 * PI + off, R = raio(y) + .03; f(Math.sin(a) * R, y, Math.cos(a) * R, i); } };
  helice(110, 5, 0, (x, y, z) => k.add(ball(.045, pm('#f2c94c'), x, y - .05, z)));
  helice(34, 5, 1.7, (x, y, z, i) => k.add(ball(.14, pm(['#e11d2e', '#facc15', '#2563eb', '#d946ef'][i % 4]), x * 1.03, y - .1, z * 1.03)));
  if (!o.apagada) for (const [c, f] of [['#fff1b0', 0], ['#ff6b5e', 2], ['#7cf0ff', 4]]) { const ps = []; helice(22, 5, 3.1 + f * .12, (x, y, z) => ps.push([x * 1.05, y + .08, z * 1.05])); k.add(gotas(ps.length, .075, c, 1, (i, t) => [...ps[i], .55 + .75 * Math.max(0, Math.sin(t * 3 + i * 1.9 + f))])); }
  const est = new T.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, q = i % 2 ? .16 : .38; est[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  const em = new T.Mesh(new T.ExtrudeGeometry(est, { depth: .1, bevelEnabled: false }), o.apagada ? pm('#b08d3c') : glow('#ffe36b')); em.position.set(0, 5.35, -.05); k.add(em);
  if (!o.apagada) { const h = halo('#ffe36b', 2.2, .6); h.position.y = 5.35; k.add(h); if (o.luz) { const L = new T.PointLight('#ffcf7a', 60, 16, 1.5); L.position.set(0, 2.4, 3.2); k.add(L); } }
  return g; }

function guirlanda(o = {}) {
  const g = new T.Group(), v = [pm('#1c5f31'), pm('#2f8f4a')], c = pm(o.cor_laco || '#d61f2c');
  for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI; g.add(ball(.17 + acaso(i) * .05, v[i % 2], Math.sin(a) * .72, Math.cos(a) * .72, acaso(i + 3) * .08)); if (i % 4 === 1) g.add(ball(.085, pm(i % 8 === 1 ? '#e11d2e' : '#facc15'), Math.sin(a) * .74, Math.cos(a) * .74, .2)); }
  for (const s of [-1, 1]) { const l = new T.Mesh(new T.TorusGeometry(.17, .07, 10, 20), c), p = rbox(.13, .42, .06, .02, c, s * .13, -1.02, .2); l.scale.x = 1.35; l.position.set(s * .22, -.7, .22); l.rotation.z = s * .35; p.rotation.z = s * .3; g.add(l, p); }
  g.add(ball(.1, c, 0, -.72, .26)); return g; }

const texTexto = (w, h, fn) => cvs(w, h, (c, W, H) => { c.textAlign = 'center'; c.textBaseline = 'middle'; fn(c, W, H); });
Object.assign(PROPS, {
  arvore_natal: (o, n) => arvoreNatal(o, n),
  guirlanda(o) { const g = new T.Group(), q = guirlanda(o); q.position.y = 1.3; g.add(q); return g; },
  gorro(o) { const g = new T.Group(), q = gorro(o.cor || '#d61f2c'); q.position.y = -.64; g.add(q); return g; },
  boneco_neve(o) { const g = new T.Group(); corpoNeve(g, !!o.sombrio, o); return g; },
  lareira(o) {                                    // 4.6 de largura, cornija a 3.1; "meias": quantas ou lista de nomes; "apagada": true
    const g = new T.Group(), tj = (w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ map: papelTex('tijolo', '#a44a3a', '#d9b8a4', w / 1.6, h / 1.6) })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); };
    tj(1.2, 3, 1, -1.6, 1.5, 0); tj(1.2, 3, 1, 1.6, 1.5, 0); tj(2.0, .85, 1, 0, 2.58, 0); if (o.chamine !== false) { const e = o.escala || 1, y = o.pos && o.pos[1] || 0, h = tetoAgora ? Math.max(.4, Math.min(9, (tetoAgora - .06 - y) / e - 3.1)) : 9; tj(3.4, h, .8, 0, 3.1 + h / 2, -.1); }      // a chaminé vai até o teto do cômodo, sem furar
    g.add(box(2.2, 2.4, .1, mat('#120c0a'), 0, 1.1, -.42), wbox(5.0, .24, 1.35, '#6b4423', 0, 3.12, .08, .06), wbox(4.8, .16, 1.9, '#8d8a86', 0, .08, .35, .05));
    for (const [y, a] of [[.32, .12], [.34, -.2], [.56, .05]]) { const l = cyl(.13, .15, 1.35, '#5a3620', 0, y, -.02 + a, 10); l.rotation.set(0, a * 1.6, PI / 2); g.add(l); }
    if (!o.apagada) {
      for (let i = 0; i < 7; i++) { const c = chama(.7 + acaso(i) * .55, .22, i + .5, i % 2 ? '#ffe04a' : '#ffb021', '#ff7a13', '#d8300a'); c.position.set(-.52 + i * .175, .4, (i % 2) * .16); g.add(c); }
      const h = halo('#ff8a2a', 3.4, .5); h.position.set(0, 1, .35); g.add(h);
      const L = new T.PointLight('#ff8f3a', 22, 12, 1.5); L.position.set(0, 1.3, 1.5); ANIM.push(t => { L.intensity = 22 + Math.sin(t * 11) * 3 + Math.sin(t * 17.3) * 2.4; }); g.add(L); }
    const ms = Array.isArray(o.meias) ? o.meias : Array.from({ length: o.meias ?? 3 }, () => '');
    ms.forEach((nm, i) => { const m = PROPS.meia({ nome: nm, cor: ['#d61f2c', '#15803d', '#1d4ed8'][i % 3] }); m.scale.setScalar(.6); m.position.set(ms.length > 1 ? lerp(-1.85, 1.85, i / (ms.length - 1)) : 0, 2.16, .72); g.add(m); });
    for (let i = 0; i <= 12; i++) { g.add(ball(.2, pm(i % 2 ? '#1c5f31' : '#2f8f4a'), -2.3 + i * .383, 3.3, .35)); if (i % 3 === 1) g.add(ball(.1, pm('#e11d2e'), -2.3 + i * .383, 3.42, .52)); }
    for (const x of [-2.0, 2.0]) { const v = PROPS.vela({ apagadas: !!o.apagada }); v.scale.setScalar(.7); v.position.set(x, 3.24, -.05); g.add(v); }
    const q = guirlanda(); q.position.set(0, 4.75, .36); g.add(q); return g; },
  meia(o) {                                       // pendurada: boca em y = 1.4, pé embaixo
    const s = new T.Shape(); s.moveTo(-.3, 1.3); s.lineTo(-.3, .5); s.bezierCurveTo(-.34, .12, -.3, 0, -.02, 0); s.lineTo(.42, 0); s.bezierCurveTo(.74, 0, .74, .44, .42, .46); s.bezierCurveTo(.3, .47, .28, .55, .28, .68); s.lineTo(.28, 1.3); s.closePath();
    const g = new T.Group(), m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3 }), pm(o.cor || '#d61f2c')); m.position.z = -.08; m.castShadow = true;
    const p = ball(.2, mat('#ffffff'), .46, .2, 0); p.scale.set(.9, .95, .72); g.add(m, p, rbox(.8, .34, .38, .08, mat('#ffffff'), -.01, 1.3, 0, false));
    if (o.nome) g.add(decal(texTexto(256, 96, (c, W, H) => { c.fillStyle = '#b91c1c'; c.font = '70px Lilita'; const w = c.measureText(o.nome).width; if (w > W * .92) c.font = `${70 * W * .92 / w}px Lilita`; c.fillText(o.nome, W / 2, H / 2); }), .76, .28, -.01, 1.3, .2)); return g; },
  saco(o) {                                       // saco do Papai Noel. "mexe": true = tem alguma coisa viva dentro
    const g = new T.Group(), c = new T.MeshPhongMaterial({ color: o.cor || '#8f1d22', shininess: 12, side: T.DoubleSide }), s = torno([[.02, 0], [.7, .02], [1.02, .3], [1.1, .8], [.95, 1.35], [.6, 1.78], [.34, 1.95], [.3, 2.05], [.5, 2.3], [.56, 2.42]], c, 36); g.add(s);
    const l = new T.Mesh(new T.TorusGeometry(.34, .07, 10, 28), pm('#e7b93c')); l.rotation.x = PI / 2; l.position.y = 2.0; g.add(l);
    if (o.mexe) { const cal = [0, 1, 2].map(() => { const b = ball(.34, c, 0, 0, 0); g.add(b); return b; });
      ANIM.push(t => { s.scale.set(1 + Math.sin(t * 9) * .04, 1 + Math.sin(t * 7.3) * .035, 1 + Math.cos(t * 8.1) * .04); s.rotation.z = Math.sin(t * 6) * .05; cal.forEach((b, i) => { const q = Math.pow(Math.max(0, Math.sin(t * 3.4 + i * 2.1)), 2), a = -.6 + i * .6; b.position.set(Math.sin(a) * (.72 + q * .34), .6 + i * .3, Math.cos(a) * (.72 + q * .34)); }); }); }
    else if (o.cheio !== false) { const p = PROPS.presente({ cor: '#2563eb' }); p.scale.setScalar(.42); p.position.set(-.1, 2.15, .05); p.rotation.set(.2, .5, .25); g.add(p); }
    return g; },
  treno(o) {                                      // de perfil pra câmera: frente em +x
    const g = new T.Group(), c = pm(o.cor || (o.sombrio ? '#4a0d12' : '#c81e2b')), ou = pm(o.sombrio ? '#7c6a3a' : '#e7b93c');
    for (const z of [-.75, .75]) { g.add(tubo([[-2.3, .12, z], [0, .1, z], [1.9, .12, z], [2.6, .45, z], [2.5, .95, z], [2.15, .9, z]], .08, ou, 50)); for (const x of [-1.4, 1.1]) g.add(cyl(.06, .06, .6, ou, x, .4, z, 8)); }
    const s = new T.Shape(); s.moveTo(-2.1, .6); s.lineTo(1.7, .6); s.bezierCurveTo(2.5, .8, 2.3, 1.7, 1.9, 1.95); s.bezierCurveTo(1.9, 1.4, 1.3, 1.25, .6, 1.3); s.bezierCurveTo(-.3, 1.3, -.7, 1.5, -1.1, 2.5); s.lineTo(-2.3, 2.7); s.bezierCurveTo(-2.1, 1.8, -2.4, 1.2, -2.1, .6);
    for (const z of [-.85, .72]) { const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2 }), c); m.position.z = z; m.castShadow = true; g.add(m); }
    const cb = o.sombrio ? '#1f1a1a' : '#14532d', en = rbox(.2, 1.9, 1.6, .06, c, -2.0, 1.6, 0), al = rbox(1.1, .35, 1.4, .12, cb, -.9, 1.3, 0); en.rotation.z = .08; g.add(rbox(3.8, .16, 1.6, .05, c, -.2, .68, 0), en, al);
    let q = null; if (o.saco !== false) { q = PROPS.saco({ mexe: o.mexe, cor: o.cor_saco || '#7a4a24' }); q.scale.setScalar(.8); q.position.set(-1.35, 1.2, 0); g.add(q); }
    // quem vai dentro ("em": id deste trenó) senta de frente pro bico: piso = topo do assoalho, meia = metade da largura por dentro, fundo = encosto, frente = fim do assoalho, borda = contorno de cima da lateral
    g.userData.banco = { piso: .76, meia: .66, fundo: -1.82, frente: 1.62, almofada: al, saco: q, cor: cb, borda: s.getPoints(32).map(p => [p.x, p.y]) };
    return g; },
  biscoitos(o) {                                  // prato com biscoitos e copo de leite. "quantos": 0 a 4, "leite": 0 a 1
    const g = new T.Group(), n = o.quantos ?? 4, L = o.leite ?? 1; g.add(cyl(.85, .6, .1, pm('#f8fafc'), 0, .05, 0, 36), cyl(.72, .72, .02, pm('#dbeafe'), 0, .105, 0, 36));
    for (let i = 0; i < n; i++) { const a = i * 2.1, x = i === 3 ? 0 : Math.sin(a) * .34, z = i === 3 ? 0 : Math.cos(a) * .34, y = i === 3 ? .29 : .17; g.add(cyl(.33, .33, .1, pm('#c98a45'), x, y, z, 22)); for (let j = 0; j < 5; j++) { const q = ball(.05, '#4a2a14', x + Math.sin(j * 1.3 + i) * .17, y + .055, z + Math.cos(j * 1.3 + i) * .17); q.scale.y = .6; g.add(q); } }
    if (n < 4) for (let i = 0; i < 12; i++) g.add(ball(.03, '#a86f35', (acaso(i) - .5) * 1.1, .13, (acaso(i + 8) - .5) * 1.1));
    g.add(cyl(.25, .2, .8, new T.MeshPhongMaterial({ color: '#dff1fb', transparent: true, opacity: .4, shininess: 90 }), 1.25, .4, 0, 24)); if (L > 0) g.add(cyl(.19 + .04 * L, .185, .7 * L, pm('#ffffff'), 1.25, .04 + .35 * L, 0, 24)); return g; },
  lista(o) {                                      // pergaminho: "texto" com linhas separadas por |, "riscados": [1, 2] risca linhas, "destaque": 3 pinta de vermelho
    const g = new T.Group(), ls = String(o.texto || '').split('|'), rc = [].concat(o.riscados || []), ds = [].concat(o.destaque || []); g.add(rbox(1.9, 2.7, .05, .02, '#f0deb2', 0, 1.5, 0, false));
    for (const y of [.12, 2.88]) { const r = cyl(.14, .14, 2.15, pm('#e3cc95'), 0, y, .03, 18); r.rotation.z = PI / 2; g.add(r); for (const x of [-1.15, 1.15]) g.add(ball(.13, pm('#7c4a21'), x, y, .03)); }
    g.add(decal(texTexto(380, 520, (c, W, H) => { const n = ls.length, h = Math.min(92, (H - 60) / n), y0 = H / 2 - (n - 1) * h / 2;
      ls.forEach((l, i) => { const f = h * .74; c.font = `${f}px Lilita`; let w = c.measureText(l).width; if (w > W * .9) { c.font = `${f * W * .9 / w}px Lilita`; w = W * .9; } c.fillStyle = ds.includes(i + 1) ? '#c81e1e' : '#3b2614'; c.fillText(l, W / 2, y0 + i * h);
        if (rc.includes(i + 1)) { c.strokeStyle = '#c81e1e'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(W / 2 - w / 2 - 12, y0 + i * h + 6); c.lineTo(W / 2 + w / 2 + 12, y0 + i * h - 6); c.stroke(); } }); }), 1.78, 2.44, 0, 1.5, .032)); return g; },
  boneco(o) {                                     // brinquedo. "de": id de um personagem = miniatura dele; "caixa": true põe na caixa; "vira": true a cabeça vira pra câmera
    const d = typeof o.de === 'string' ? (SB.personagens || {})[o.de] : o.de || {}; if (!d) throw new Error(`boneco: personagem "${o.de}" não está em "personagens"`);
    const g = new T.Group(), r = makeAtor({ ...d, escala: 1, idade: d.idade === 'crianca' ? undefined : d.idade }, o.cara || 'boneco'); r.root.scale.multiplyScalar((o.caixa ? 1.72 : 1.9) / (r.h || 2.8)); g.add(r.root);
    if (r.eL) { r.aL.rotation.z = -.16; r.aR.rotation.z = .16; r.eL.rotation.x = r.eR.rotation.x = -.25; } r.root.position.y = .12; g.add(cyl(.75, .8, .12, pm('#7c4a21'), 0, .06, 0, 32));
    const ch = new T.Group(); ch.position.set(0, 1.05, -.45); const ar = cyl(.04, .04, .3, pm('#e7b93c'), 0, 0, 0, 8); ar.rotation.x = PI / 2; ch.add(ar); for (const s of [-1, 1]) { const a = new T.Mesh(new T.TorusGeometry(.13, .04, 8, 18), pm('#e7b93c')); a.position.set(s * .15, 0, -.16); ch.add(a); } g.add(ch); ANIM.push(t => { ch.rotation.z = t * 1.2; });
    if (o.vira && r.head) ANIM.push((t, lt, k) => { const q = smooth((k - .25) / .3); r.head.rotation.set(0, lerp(1.0, 0, q), Math.sin(lt * 2) * .04 * q); });
    if (o.caixa) { const c = o.cor || '#c81e2b', L = o.cor_laco || '#facc15', w = 2.1, h = 2.75, p = .9;
      g.add(wbox(w, .12, p * 2, c, 0, -.02, 0, .03), wbox(w, h, .08, tom(c, '#ffffff', .75), 0, h / 2, -p, .02), wbox(.1, h, p * 2, c, -w / 2, h / 2, 0, .03), wbox(.1, h, p * 2, c, w / 2, h / 2, 0, .03), wbox(w + .1, .14, p * 2 + .06, c, 0, h + .02, 0, .04));
      for (const s of [-1, 1]) g.add(wbox(.2, h, .08, c, s * (w / 2 - .08), h / 2, p, .02)); g.add(wbox(w, .46, .08, c, 0, .18, p, .02), wbox(w, .26, .08, c, 0, h - .1, p, .02), placa(o.texto || 'NOVO', L, '#7f1d1d', 1.5, .36, 0, .2, p + .05));
      const vid = box(w - .3, h - .6, .02, new T.MeshPhongMaterial({ color: '#dff1fb', transparent: true, opacity: .13, shininess: 120, depthWrite: false }), 0, h / 2 + .05, p); vid.castShadow = false; g.add(vid);
      for (const s of [-1, 1]) { const l = new T.Mesh(new T.TorusGeometry(.24, .08, 10, 22), pm(L)); l.scale.x = 1.4; l.position.set(s * .3, h + .28, 0); l.rotation.z = s * .4; g.add(l); } g.add(ball(.13, pm(L), 0, h + .18, 0)); }
    return g; },
  globo_neve(o) {                                 // bola de vidro com casinha (ou "de": id de um personagem, acenando preso) e neve caindo dentro
    const g = new T.Group(); g.add(cyl(1.0, 1.15, .5, pm('#6b2a1c'), 0, .25, 0, 40), cyl(1.02, 1.02, .08, pm('#e7b93c'), 0, .52, 0, 40)); const ch = ball(1.0, NEVE, 0, .55, 0); ch.scale.set(.95, .32, .95); g.add(ch);
    if (o.de) { const r = makeAtor({ ...(SB.personagens || {})[o.de], escala: 1 }, o.cara || 'medo'); r.root.scale.multiplyScalar(1.35 / r.h); r.root.position.y = .82; g.add(r.root); ANIM.push(t => ACOES.acenar(r, t)); }
    else { const c = PROPS.casa({}); c.scale.setScalar(.2); c.position.set(-.1, .82, 0); const p = pinheiro(.62, .1, () => .2); p.scale.setScalar(.2); p.position.y = .75; g.add(c, p); }
    g.add(gotas(60, .025, '#ffffff', 1, (i, t) => { const k = 1 - (t * .22 + acaso(i)) % 1, a = i * 2.4 + t * .3, y = .8 + k * 1.7, R = Math.sqrt(Math.max(0, 1.32 - Math.pow(y - 1.62, 2))) * .92 * Math.sqrt(acaso(i + 70)); return [Math.sin(a) * R, y, Math.cos(a) * R, 1]; }));
    const v = new T.Mesh(new T.SphereGeometry(1.25, 40, 30), new T.MeshPhongMaterial({ color: '#cfeaff', transparent: true, opacity: .17, shininess: 150, specular: new T.Color('#ffffff'), depthWrite: false })); v.position.y = 1.6; g.add(v); return g; },
  ceia(o) {                                       // mesa comprida posta; "lugares": cadeiras (2 a 8), "vazia": true sem comida
    const g = new T.Group(), n = o.lugares ?? 6, w = 5.2; g.add(PROPS.mesa({ tam: [w, 1.5, 2.3], cor: o.cor || '#b91c1c' }));
    for (let i = 0; i < n; i++) { const lado = i % 2 ? 1 : -1, x = lerp(-w / 2 + .9, w / 2 - .9, n > 2 ? (i >> 1) / Math.max(1, Math.ceil(n / 2) - 1) : .5), c = PROPS.cadeira({}); c.position.set(x, 0, lado * 1.65); c.rotation.y = lado > 0 ? PI : 0; g.add(c, cyl(.36, .36, .04, pm('#f8fafc'), x, 1.53, lado * .78, 24), cyl(.22, .22, .045, pm('#dbeafe'), x, 1.535, lado * .78, 24)); }
    if (!o.vazia) { const pe = ball(.5, pm('#b4652a'), 0, 1.85, 0); pe.scale.set(1.25, .75, .9); g.add(cyl(.95, .8, .07, pm('#e5e7eb'), 0, 1.54, 0, 32), pe);
      for (const s of [-1, 1]) { const q = ball(.2, pm('#a3561f'), .5, 1.9, s * .34); q.scale.set(1.5, .9, .9); const os = cyl(.045, .045, .3, pm('#fff7ed'), .9, 1.96, s * .4, 8); os.rotation.z = -1.3; g.add(q, os); }
      roda(10, (i, a) => g.add(ball(.09, pm(i % 2 ? '#7c3aed' : '#65a30d'), Math.sin(a) * .82, 1.63, Math.cos(a) * .7))); }
    for (const x of [-1.6, 1.6]) { const v = PROPS.vela({ apagadas: o.apagada }); v.position.set(x, 1.5, 0); v.scale.setScalar(.8); g.add(v); } return g; },
  chamine(o) {
    const g = new T.Group(), m = new T.Mesh(new T.BoxGeometry(1.9, 2.6, 1.9), new T.MeshLambertMaterial({ map: papelTex('tijolo', '#a44a3a', '#d9b8a4', 1.2, 1.6) })); m.position.y = 1.3; m.castShadow = true;
    g.add(m, wbox(2.2, .3, 2.2, '#8d8a86', 0, 2.7, 0, .06), box(1.3, .04, 1.3, mat('#0d0a0a'), 0, 2.86, 0)); for (const s of [-1, 1]) g.add(rbox(2.24, .2, .46, .09, NEVE, 0, 2.93, s * .88, false), rbox(.46, .2, 2.0, .09, NEVE, s * .88, 2.93, 0, false));
    if (o.fumaca !== false) g.add(gotas(14, .3, '#aab4c2', .2, (i, t) => { const k = (t * .2 + i / 14) % 1; return [Math.sin(i + t * .5) * k * .8, 2.9 + k * 3.4, Math.cos(i * 2) * k * .5, .6 + k * 1.6]; })); return g; },
  pegadas(o) {                                    // rastro na neve a partir de pos, na direção de "gira" (0 = pra câmera). "surge": true vão aparecendo sozinhas
    const g = new T.Group(), n = o.n || 12, ps = [], c = mat(o.cor || '#3f5272');
    for (let i = 0; i < n; i++) { const p = new T.Group(), a = cyl(.17, .17, .02, c, 0, .05, .12, 16), b = cyl(.13, .13, .02, c, 0, .05, -.2, 14); a.scale.z = 1.35; a.castShadow = b.castShadow = false; p.add(a, b); p.position.set(i % 2 ? .24 : -.24, 0, i * (o.passo || .85)); g.add(p); ps.push(p); }
    if (o.surge) ANIM.push((t, lt, k) => ps.forEach((p, i) => { p.visible = i / n <= k * 1.1; })); return g; },
  bengala_doce(o) {
    const g = new T.Group(), tx = rep(cvs(64, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = o.cor || '#d61f2c'; c.beginPath(); c.moveTo(0, 0); c.lineTo(32, 0); c.lineTo(64, 64); c.lineTo(32, 64); c.fill(); }), 12, 1);
    g.add(tubo([[0, .1, 0], [0, 1, 0], [0, 1.9, 0], [.14, 2.35, 0], [.5, 2.5, 0], [.85, 2.3, 0], [.92, 1.95, 0]], .14, new T.MeshPhongMaterial({ map: tx, shininess: 70 }), 70), ball(.14, '#fff', .92, 1.95, 0), ball(.14, '#fff', 0, .1, 0)); return g; },
  enfeite(o) {                                    // bola da árvore; "cara": um rosto desenhado nela
    const g = new T.Group(), a = new T.Mesh(new T.TorusGeometry(.11, .03, 8, 18), pm('#e7b93c')); a.position.y = 1.83;
    g.add(ball(.8, new T.MeshPhongMaterial({ color: o.cor || '#d61f2c', shininess: 140, specular: new T.Color('#ffffff') }), 0, .8, 0), cyl(.17, .2, .18, pm('#e7b93c'), 0, 1.65, 0, 16), a);
    if (o.cara) { const f = new T.Mesh(new T.SphereGeometry(.815, 30, 20, PI / 2 - .85, 1.7, PI / 2 - .8, 1.6), new T.MeshBasicMaterial({ map: faceTex(o.cara), transparent: true, depthWrite: false })); f.position.y = .8; g.add(f); } return g; },
});

Object.assign(CENARIOS, {
  sala(g, P, r, noite, apagado) {                 // sala de Natal: lareira no fundo, árvore à direita, janela à esquerda, centro livre
    paredes(g, '#d9c4a0', '#8a6a47', 14, 14, 16, { papel: ['listras', '#8f2f35', '#85272e'], lambri: '#efe3cc', piso2: '#7b5b3d', tile: 4 }); g.add(at(plano(40, 22, 'madeira', '#8a6a47', '#7b5b3d', 4, .011), 0, 18));
    ponha(g, PROPS.lareira({ apagada: apagado }), 0, 0, -6.3); ponha(g, arvoreNatal({ tam: [5.4], apagada: apagado }, noite), 4.3, 0, -4.4);
    for (const [x, z, e, c, l] of [[2.45, -3.2, .68, '#2563eb', '#ffffff'], [3.45, -2.05, .82, '#16a34a', '#facc15'], [4.8, -1.9, .7, '#a21caf', '#fde047'], [6.1, -2.4, .78, '#ef4444', '#ffffff']]) { const p = PROPS.presente({ cor: c, cor_laco: l }); p.scale.setScalar(e); ponha(g, p, x, 0, z, x * 2); }
    janela(g, -4.6, 3.8, -6.76, P, noite); g.add(cortinas(3.2, 5.0, '#14532d', .4, -4.6, -6.22));
    ponha(g, sofa(4.6, '#2f6f73', '#3d8b90'), -5.5, 0, -2.0, PI / 2); ponha(g, sofa(2.6, '#7c2d12', '#9a3412'), 5.5, 0, 1.2, -PI / 2);
    g.add(at(tapete(r, '#b91c1c', '#f3e3c3', 3.2), 0, -1.6)); ponha(g, estante(3.6, 5.4, r), -6.5, 0, 2.2, PI / 2); porta(g, -6.72, 5.6, PI / 2, '#8b5a2b'); ponha(g, quadro(1.2, 1.5, r, '#8b5a2b'), 2.35, 4.9, -6.78);
    const mi = new T.Group(), b = PROPS.biscoitos({}); b.scale.setScalar(.5); b.position.set(-.2, 1.15, 0); mi.add(cyl(.62, .62, .1, '#9a6b3a', 0, 1.1, 0, 24), cyl(.08, .12, 1.1, '#6b4423', 0, .55, 0, 10), b); ponha(g, mi, -2.95, 0, -5.2);
    ponha(g, relogio(r), -2.0, 5.5, -6.8); luzinhasParede(g, -6.6, 6.6, 6.6, -6.72, 0, noite, r); if (!apagado) ponha(g, luminariaPe(noite), 6.2, 0, -.9);
    return { x: [-6.3, 6.3], z: [-6.3, 19], teto: 6.1, dentro: true }; },
  telhado(g, P, r, noite, apagado) {              // laje de telhado com chaminé, a cidade nevada lá embaixo e a lua
    g.add(plano(13, 26, 'grama', '#62a64a', '#58993f', 8, .01), wbox(13.4, .9, 26, '#7a3b2e', 0, -.46, 0, .05));
    for (const s of [-1, 1]) g.add(wbox(.5, .75, 26, '#9b4a3b', s * 6.4, .36, 0, .06), rbox(.62, .2, 26, .09, NEVE, s * 6.4, .8, 0, false));
    g.add(wbox(13.2, .75, .5, '#9b4a3b', 0, .36, -12.8, .06), rbox(13.3, .2, .62, .09, NEVE, 0, .8, -12.8, false));
    ponha(g, PROPS.chamine({ fumaca: !apagado }), 2.9, 0, -3.6);
    for (let i = 0; i < 9; i++) g.add(montinho(.5 + r() * .8, (r() < .5 ? -1 : 1) * (3.2 + r() * 2.6), .05, -11 + i * 2.2, .3));
    g.add(cyl(.05, .05, 3.4, '#6b7280', -4.6, 1.7, -6, 8)); for (const y of [2.6, 3.0, 3.3]) g.add(wbox(1.9 - y * .4, .06, .06, '#6b7280', -4.6, y, -6, .02));
    const ch = new T.Mesh(new T.PlaneGeometry(400, 400), mat(noite ? '#8fa2bd' : '#dfe8f2')); ch.rotation.x = -PI / 2; ch.position.y = -11; g.add(ch);
    for (let i = 0; i < 60; i++) { const a = new T.Group(), x = (r() * 2 - 1) * 60, z = -20 - r() * 70, t = cyl(0, 6.3, 3.2, pick(r, ['#9b3b2e', '#6b4a8a', '#2f5d8a']), 0, 6.4, 0, 4); t.rotation.y = PI / 4;
      a.add(wbox(7, 4.6, 7, pick(r, ['#f3e3b5', '#e7a79b', '#b9d6c3', '#c7d2ee']), 0, 2.3, 0, .06), t, telhadoNeve()); for (const wx of [-2, 2]) a.add(wbox(1.4, 1.4, .12, noite && !apagado && r() < .7 ? glowF(P.janela) : mat('#1b2436'), wx, 2.8, 3.55, .04)); a.position.set(x, -11, z); a.rotation.y = (r() - .5) * .6; g.add(a); }
    for (let i = 0; i < 40; i++) { const p = pinheiro((r() * 2 - 1) * 60, -18 - r() * 70, r, '#1f4d2b'); p.position.y = -11; g.add(p); }
    morros(g, '#101c2e', -130, 8, r); g.children.slice(-8).forEach(m => { m.position.y = -11; });
    if (noite) { const h = halo('#cfdcff', 90, .35); h.position.set(-22, 48, -168); g.add(ball(15, glow('#f4f1dc'), -22, 48, -170), h); for (const [x, y, q] of [[-27, 52, 2.6], [-17, 44, 3.4], [-20, 56, 1.8]]) { const c = ball(q, glow('#dcd8bd'), x, y, -156.5); c.scale.z = .1; g.add(c); } }
    return { x: [-5.9, 5.9], z: [-12, 13], obst: [{ x: 2.9, z: -3.6, r: 1.7, duro: true }] }; },
  oficina(g, P, r, noite, apagado) {              // oficina do Papai Noel: prateleiras de brinquedos que olham pra quem entra, bancadas, esteira de presentes
    paredes(g, '#7a5232', '#6b4a2b', 15, 14, 16, { papel: ['listras', '#7b5434', '#6e4a2d'], lambri: '#5b3a1e', piso2: '#5d4027', tile: 4 }); g.add(at(plano(40, 22, 'madeira', '#6b4a2b', '#5d4027', 4, .011), 0, 18));
    const cor = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316'], pr = new T.Group();
    for (let j = 0; j < 3; j++) { const y = 2.1 + j * 1.5; pr.add(wbox(8.4, .16, 1.0, '#8b5a2b', 0, y, 0, .04));
      for (let i = 0; i < 8; i++) { const x = -3.65 + i * 1.04, q = (i * 7 + j * 3) % 5; let b;
        if (q < 3) { b = makePessoa({ pele: pick(r, PELES_T), camisa: pick(r, cor), calca: pick(r, cor), cabelo: pick(r, ['curto', 'longo', 'topete', 'rabo', 'coque']), cor_cabelo: pick(r, ['#2b1b12', '#7c2d12', '#e0a03a']) }, 'boneco').root; b.scale.setScalar(.4); }
        else if (q === 3) { b = ursinho(pick(r, ['#b45309', '#78350f'])); b.scale.setScalar(.58); }
        else { b = PROPS.presente({ cor: pick(r, cor), cor_laco: '#fff' }); b.scale.setScalar(.58); }
        b.position.set(x, y + .08, .05); pr.add(b); } }
    ponha(g, pr, 0, 0, -6.3);
    for (const s of [-1, 1]) { const b = new T.Group(), mt = cyl(.06, .06, .8, '#8b5a2b', 1.2, 1.78, .3, 8), u = ursinho('#92400e'), p = PROPS.presente({ cor: pick(r, cor) }); mt.rotation.x = PI / 2; u.scale.setScalar(.6); u.position.set(.1, 1.7, 0); p.scale.setScalar(.6); p.position.set(2, 1.71, 0);
      b.add(wbox(5.4, .22, 1.7, '#9a6b3a', 0, 1.6, 0, .05), wbox(.8, .5, .8, pick(r, cor), -2, 1.96, 0, .05), ball(.3, pick(r, cor), -1.1, 2.0, .2), rbox(.4, .2, .2, .05, '#6b7280', 1.2, 1.78, -.1), mt, u, p); for (const x of [-2.4, 2.4]) for (const z of [-.65, .65]) b.add(wbox(.22, 1.5, .22, '#6b4423', x, .75, z, .04)); ponha(g, b, s * 6.0, 0, -1.6, -s * PI / 2); }
    const es = new T.Group(); es.add(wbox(8.6, .3, 1.2, '#374151', 0, .85, 0, .08), wbox(8.4, .1, 1.0, '#111827', 0, 1.02, 0, .03)); for (const x of [-3.6, 0, 3.6]) es.add(wbox(.3, .8, 1, '#4b5563', x, .4, 0, .05));
    const cx = [0, 1, 2, 3, 4].map(i => { const p = PROPS.presente({ cor: cor[i], cor_laco: i % 2 ? '#fff' : '#fde047' }); p.scale.setScalar(.58); es.add(p); return p; }); ANIM.push(t => cx.forEach((p, i) => { p.position.set(-4 + ((t * .7 + i * 1.6) % 8), 1.06, 0); })); ponha(g, es, 0, 0, -4.6);
    g.add(wbox(4.6, 1.0, .16, '#3f2814', 0, 7.2, -6.75, .06), placa('OFICINA', '#8f1d22', '#fde68a', 4.2, .8, 0, 7.2, -6.65)); luzinhasParede(g, -7, 7, 6.5, -6.7, 0, noite, r);
    for (const x of [-2.6, 2.6]) { g.add(cyl(.03, .03, 2.4, '#111', x, 6.6, -1.5, 6), cyl(.18, .6, .42, pm('#14532d'), x, 5.4, -1.5, 22), ball(.2, apagado ? mat('#4b5563') : glowF('#ffe9a8'), x, 5.18, -1.5)); if (!apagado) { const L = new T.PointLight('#ffc977', 16, 11, 1.5); L.position.set(x, 4.8, -1.3); g.add(L); } }
    return { x: [-6.8, 6.8], z: [-6.3, 19], teto: 6.1, dentro: true, obst: [{ x: 0, z: -4.6, hx: 4.3, hz: .6 }] }; },
});
/* para assets/cenarios.js: variantes de um lugar e peças que não estão em CT.
 * variante(nome, n): 0..n-1, sorteada pelo vídeo, fixa dentro dele; "variante" na cena (ou {"sala": 2} na raiz) força; "casa" na cena dá outra casa, nunca igual à principal */
window.CTC = { CENARIOS, PROPS, tvSet, escrivaninha, mapaTex, muralTex, vitrineTex, carrinho, abrigo, semaforo, hidrante, lixeira, caixaCorreio, placaMadeira, ceuDecor, fonte, chama, corpoNeve, rr, rgeo, makePessoa, LOJAS, telhadoNeve,
  get cena() { return cenaAgora || {}; }, get raiz() { return SB || {}; },
  variante(nome, n) {
    const v = cenaAgora && cenaAgora.variante != null ? cenaAgora.variante : typeof SB.variante === 'object' && SB.variante ? SB.variante[nome] : typeof SB.variante === 'number' ? SB.variante % n : null;
    if (v != null) { if (!(v >= 0 && v < n)) throw new Error(`cenario "${nome}": variante vai de 0 a ${n - 1}`); return v | 0; }
    const h = q => { let x = 2166136261; q = nome + '#' + q; for (let i = 0; i < q.length; i++) x = Math.imul(x ^ q.charCodeAt(i), 16777619); x ^= x >>> 15; return (x >>> 0) % 9973; };
    const base = h(String(SB.mundo ?? SB.titulo ?? '')) % n, casa = cenaAgora && (cenaAgora.casa ?? SB.casa);
    return casa == null || n < 2 ? base : (base + 1 + h(String(casa)) % (n - 1)) % n; } };
/* ================== fim do NATAL ================== */

function mostradorTex(fundo) { return cvs(512, 512, (c) => { c.fillStyle = fundo; c.fillRect(0, 0, 512, 512); c.translate(256, 256); c.fillStyle = c.strokeStyle = '#1f2937'; c.lineCap = 'round';
  for (let i = 0; i < 60; i++) { const a = i * PI / 30, g = i % 5 === 0; c.lineWidth = g ? 12 : 4; c.beginPath(); c.moveTo(Math.sin(a) * (g ? 218 : 228), -Math.cos(a) * (g ? 218 : 228)); c.lineTo(Math.sin(a) * 240, -Math.cos(a) * 240); c.stroke(); }
  c.font = '66px Lilita'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i * PI / 6; c.fillText(String(i), Math.sin(a) * 172, -Math.cos(a) * 172 + 4); } }); }
function telaDigital(o, w, h, z, giro = 0) {      // visor digital; "conta": [de, até] em segundos corre durante a cena
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; const cor = o.cor_texto || '#4ade80'; let ult = null;
  const des = s => { if (s === ult) return; ult = s; const g = c.getContext('2d'), W = c.width, H = c.height; g.fillStyle = '#07130d'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, 0, W, H * .4); let f = H * .6; g.font = `${f}px Lilita`; const m = g.measureText(s).width; if (m > W * .88) { f *= W * .88 / m; g.font = `${f}px Lilita`; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = cor; g.shadowBlur = 16; g.fillStyle = cor; g.fillText(s, W / 2, H * .54); g.shadowBlur = 0; tx.needsUpdate = true; };
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx })); m.position.z = z; m.rotation.z = giro;
  const fmt = s => { s = Math.max(0, Math.round(s)); return `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  des(o.conta ? fmt(o.conta[0]) : String(o.texto || '00:00')); if (o.conta) ANIM.push((t, lt, k) => des(fmt(lerp(o.conta[0], o.conta[1], k))));
  return m; }
function relogioPulso(d) {                        // relógio no antebraço esquerdo; o texto corre ao longo do braço, como num relógio de verdade
  const g = new T.Group(), c = d.cor_relogio || '#111827'; g.position.y = -.26; g.add(rbox(.47, .2, .49, .07, c), rbox(.42, .46, .1, .04, c, 0, 0, .25), rbox(.46, .5, .05, .02, d.cor_aro || '#cbd5e1', 0, 0, .24));
  if (!d.relogio_ponteiro) g.add(telaDigital({ texto: d.relogio_texto || '12:00', conta: d.relogio_conta, cor_texto: d.cor_visor }, .42, .34, .304, -PI / 2));
  else { const f = new T.Mesh(new T.CircleGeometry(.19, 30), new T.MeshBasicMaterial({ map: mostradorTex('#fffdf5') })); f.position.z = .304; f.rotation.z = -PI / 2; g.add(f); }
  return g; }
function cama(cor) {                              // 3.3 x 5.6, cabeceira em -z; com alguém deitado, troca a coberta lisa pela com volume
  const g = new T.Group(), len = () => new T.MeshLambertMaterial({ map: papelTex('listras', cor || '#f87171', '#fecaca', 3, 3) }); g.userData.nome = 'cama';
  g.add(wbox(3.3, .8, 5.5, '#7c4a21', 0, .4, 0, .08), wbox(3.0, .45, 5.2, '#f8fafc', 0, 1.0, 0, .12), wbox(3.5, 2.6, .22, '#7c4a21', 0, 1.7, -2.75, .08), wbox(3.5, 1.4, .22, '#7c4a21', 0, 1.1, 2.8, .08));
  g.add(wbox(1.35, .34, .95, '#fff', -.72, 1.38, -2.05, .15), wbox(1.35, .34, .95, '#fff', .72, 1.38, -2.05, .15));
  const vazia = wbox(3.1, .35, 3.6, len(), 0, 1.3, 1.1, .12); g.add(vazia);
  const cheia = new T.Group(); cheia.add(wbox(3.12, .74, 3.5, len(), 0, 1.52, 1.05, .28), wbox(3.16, .34, .55, '#fff7f7', 0, 1.8, -.62, .15)); cheia.visible = false; g.add(cheia); vazia.userData.cama = cheia.userData.cama = 'coberta'; for (const i of [1, 4, 5]) g.children[i].userData.cama = 'macio';
  g.userData.ocupar = () => { vazia.visible = false; cheia.visible = true;  ANIM.push(t => { cheia.scale.y = 1 + Math.sin(t * 1.8) * .012; }); };
  return g; }

/* ---------- montagem da cena ---------- */
function bandeira(o) {                         // mastro + pano em listras, com onda parada
  const [w, h] = o.tam || [1.8, 1.2], alt = o.mastro || 4, cs = o.cores || ['#ffffff'], g = new T.Group();
  const tex = cvs(256, 170, (c, W, H) => { cs.forEach((k, i) => { c.fillStyle = k; c.fillRect(0, i * H / cs.length, W, H / cs.length + 1); });
    if (o.texto) { c.fillStyle = o.cor_texto || '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '96px Lilita'; c.lineWidth = 12; c.strokeStyle = '#111'; c.strokeText(o.texto, W / 2, H * .54); c.fillText(o.texto, W / 2, H * .54); } });
  const geo = new T.PlaneGeometry(w, h, 14, 1), v = geo.attributes.position;
  for (let i = 0; i < v.count; i++) { const u = v.getX(i) / w + .5; v.setZ(i, Math.sin(u * 7) * .14 * u); v.setY(i, v.getY(i) + Math.sin(u * 5) * .06 * u); }
  const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })); m.position.set(w / 2 + .05, alt - h / 2 - .05, 0);
  g.add(cyl(.06, .06, alt, '#8b5a2b', 0, alt / 2, 0, 8), m);
  const p = o.pos || [0, 0, 0]; g.position.set(p[0], p[1], p[2]); g.rotation.y = (o.gira || 0) * PI / 180; g.rotation.z = (o.inclina || 0) * PI / 180;
  return g;
}
let tetoAgora = 0;                                 // altura do teto do cômodo que está sendo montado (0 = ar livre)
function objeto(o) {
  if (PROPS[o.forma]) { const g = new T.Group(), m = PROPS[o.forma](o, noiteAgora), p = o.pos || [0, 0, 0]; g.add(m); g.position.set(p[0], p[1], p[2]); g.rotation.y = (o.gira || 0) * PI / 180; if (o.inclina) g.rotation.z = o.inclina * PI / 180; g.scale.setScalar(o.escala || 1); return g; }
  if (!['bandeira', 'placa', 'esfera', 'cilindro', 'cone', 'caixa', undefined].includes(o.forma)) throw new Error(`objeto "${o.forma}" não existe (use: ${Object.keys(PROPS).join(', ')}, placa, bandeira, caixa, esfera, cilindro, cone)`);
  if (o.forma === 'bandeira') return bandeira(o);
  if (o.forma === 'placa') { const [w, h] = o.tam || [3, 1], p = o.pos || [0, 0, 0]; const m = placa(o.texto || '', o.cor || '#111827', o.cor_texto || '#ffffff', w, h, p[0], p[1] + h / 2, p[2], (o.gira || 0) * PI / 180); m.material.side = T.DoubleSide; return m; }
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
let noiteAgora = false;
const ROUPAS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#14b8a6', '#ec4899'];
const PELES = ['#f1c7a3', '#e0a07a', '#c68642', '#8d5524', '#ffdbac'];
const ESTILOS = ['curto', 'longo', 'topete', 'bone', 'espetado', 'coque', 'rabo'];

/* cada vídeo tem um número próprio ("mundo" na raiz, ou o título): serve pra sortear a casa, a rua e a praça daquele vídeo, sempre iguais dentro dele */
function semente() { const q = String(SB.mundo ?? SB.titulo ?? '') + (cenaAgora && (cenaAgora.casa ?? SB.casa) != null ? '|' + (cenaAgora.casa ?? SB.casa) : ''); let h = 2166136261; for (let i = 0; i < q.length; i++) h = Math.imul(h ^ q.charCodeAt(i), 16777619); return h >>> 0; }
let cenaAgora = null;                              // cena que está sendo montada (CT.variante e CT.semente olham "variante" e "casa" dela)
const META_CENARIO = {};                           // cenários de cenarios.js: { neve: false } em lugar fechado
function build(i, rascunho) {                       // rascunho: monta sem resolver a física (só pra validar o storyboard)
  const s = SB.cenas[i], r = rng(1234), g = new T.Scene();
  const hora = s.hora || 'dia', P = HORAS[hora] || HORAS.dia, noite = hora === 'noite';
  const bg = document.createElement('canvas'); bg.width = 4; bg.height = 256;
  const bc = bg.getContext('2d'), gr = bc.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, P.ceu[0]); gr.addColorStop(.75, P.ceu[1]); bc.fillStyle = gr; bc.fillRect(0, 0, 4, 256);
  g.background = new T.CanvasTexture(bg); g.background.colorSpace = T.SRGBColorSpace;
  const ext = !['quarto', 'sala', 'sala_comum', 'escola', 'oficina', 'praia', 'campo', 'vazio'].includes(s.cenario || 'cidade') && (META_CENARIO[s.cenario] || {}).neve !== false;   // NATAL: neve no chão e caindo, a não ser que peçam o contrário
  natalAgora = SB.natal !== false && s.natal !== false; neveAgora = natalAgora && ext && (s.neve ?? SB.neve ?? true);
  const clima = s.clima === 'limpo' ? null : s.clima || (neveAgora ? 'neve' : null); s._clima = clima;
  g.fog = new T.Fog(P.nevoa, clima === 'neblina' ? 6 : 28, clima === 'neblina' ? 30 : 120);
  const set = new T.Group(), dur = Math.max(.2, (s.t1 ?? 3) - (s.t0 ?? 0)); ANIM = []; noiteAgora = noite;
  const make = CENARIOS[s.cenario || 'cidade'];
  if (!make) throw new Error(`cena ${i + 1}: cenario "${s.cenario}" não existe`);
  cenaAgora = s; const lim = make(set, P, r, noite, !!s.apagado, hora); g.add(set);
  const dentro = !!lim.dentro;
  if (!dentro) ceuDecor(g, noite, hora, rng(3));
  set.traverse(o => { if (o.isMesh && o.castShadow) { o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) < 1.3) o.castShadow = false; } });
  g.add(new T.HemisphereLight(dentro ? '#ffffff' : neveAgora && noite ? '#8fa3dc' : P.ceu[1], '#5b5146', P.amb * (s.apagado && dentro ? .35 : 1) * (neveAgora && noite ? 1.5 : 1)));
  const sun = new T.DirectionalLight(P.luz, P.forca * (s.apagado && dentro ? .35 : 1) * (neveAgora ? noite ? 1.35 : .78 : 1));
  sun.position.set(dentro ? 3 : 14, dentro ? 6 : 26, dentro ? 9 : 16);
  sun.castShadow = !dentro; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, far: 90 }); sun.shadow.bias = -.0006;
  g.add(sun);
  for (const L of s.luzes || []) { const p = new T.PointLight(L.cor || '#ffd27a', (L.forca || 1) * 25, L.alcance || 14, 1.6); p.position.set(...L.pos); g.add(p); }
  tetoAgora = lim.dentro ? lim.teto : 0;
  const ids = { ...(lim.ids || {}) }, objs = [];    // peças do cenário com nome ("arvore", "lareira", "janela"...): servem de "alvo" da câmera e de "olha"
  for (const o of s.objetos || []) { const m = objeto(o); g.add(m); objs.push(m); if (o.id) ids[o.id] = m; }
  for (const a of s.atores || []) if (typeof a.olha === 'string' && ids[a.olha] && !a.em && !s.atores.some(q => q.quem === a.olha)) {   // "olha": nome de um objeto ou de uma peça do cenário (quem vai no trenó vira só a cabeça: poseBanco)
    const q = ids[a.olha].position, p = a.ate || a.pos || [0, 0]; a.olha = Math.atan2(q.x - p[0], q.z - p[1]) * 180 / PI; }

  const atores = [], lista = [...(s.atores || [])];
  for (const [im, m] of [].concat(s.multidao || []).entries()) {     // uma multidão ou uma lista delas
    const rr = rng(77 + im * 13);
    const acao = m.acao || 'parado', anda = LOCO.has(acao), larg = m.largura || 5.5, postos = [];
    const vel = { andar: 2.2, andar_costas: 1.4, correr: 6, fugir: 5.4 }[acao] || 0, d = anda ? Math.min(Math.max(m.distancia ?? 0, vel * dur), dentro ? 6 : lim.fundo ? 8 - lim.fundo : 40) : 0;   // lim.fundo: rua sem saída, ninguém corre além dali
    const livre = (x, z) => !(lim.obst || []).some(b => b.r ? Math.hypot(x - b.x, z - b.z) < b.r + .35 : Math.abs(x - b.x) < b.hx + .6 && Math.abs(z - b.z) < b.hz + .6);
    for (let j = 0; j < (m.n || 6); j++) {
      let x, z, dir;
      if (m.x || m.z) {                         // bloco de torcida: fileiras dentro da área, sem um em cima do outro
        const [x0, x1] = m.x || [-3, 3], [z0, z1] = m.z || [-8, 0], col = Math.max(1, Math.round((x1 - x0) / 1.25)), lin = Math.ceil((m.n || 6) / col);
        const li = j / col | 0, co = j % col;
        x = x0 + (co + .5 + (li % 2 ? .22 : -.22)) * (x1 - x0) / col + (rr() - .5) * .2; z = z1 - (li + .5) * (z1 - z0) / lin + (rr() - .5) * .3; dir = rr() < .5 ? 1 : -1;
      } else for (let q = 0; q < 60; q++) {     // sorteia até achar um lugar sem gente, sem carro e sem fonte
        dir = rr() < .5 ? 1 : -1; z = dentro ? -4 + rr() * 6 : anda ? (lim.fundo ? lerp(lim.fundo + d / 2, 9 - d / 2, rr()) : 3 - d / 2 - rr() * 17) : lim.frente && q < 30 ? lerp(...lim.frente, rr()) : -3 - rr() * (lim.fundo ? -3 - lim.fundo : 22); x = (rr() * 2 - 1) * Math.min(larg, dentro ? 4.5 : 99);
        if (anda && lim.faixas) { const fx = lim.faixas.filter(f => f[0] < larg && f[1] > -larg), f = fx[rr() < .6 ? 0 : rr() * fx.length | 0]; x = lerp(Math.max(f[0], -larg), Math.min(f[1], larg), rr()); }
        if (typeof m.olha === 'number' && anda) dir = Math.cos(m.olha * PI / 180) * (acao === 'andar_costas' ? -1 : 1) >= 0 ? 1 : -1;
        const perto = postos.some(p => Math.abs(p.x - x) < (anda ? 1.6 : 1.5) && (anda && p.dir !== dir || Math.abs(p.z - z) < 1.8));
        if (!perto && (anda || livre(x, z))) break;
      }
      const cruza = anda && lim.cruza && acao !== 'fugir' && j % 3 < 2; if (cruza) { dir = j % 2 ? 1 : -1; x = ((j * .38 + .3) % 1 - .5) * (d + 1); z = lerp(...lim.cruza, ((j * .62) % 1)); }
      postos.push({ x, z, dir });
      lista.push({ _def: { pele: PELES[rr() * 5 | 0], camisa: ROUPAS[rr() * 8 | 0], cabelo: ESTILOS[rr() * 7 | 0], ...(natalAgora ? agasalho(rr) : {}), ...(m.uniforme || {}) }, _multi: true,
        pos: cruza ? [x - d / 2 * dir, z] : [x, z - d / 2 * dir], ate: !anda ? undefined : cruza ? [x + d / 2 * dir, z] : [x, z + d / 2 * dir], acao, cara: m.cara || 'neutro', _fase: rr() * 3, olha: m.olha });
    }
  }
  if (lim.cama && lista.filter(a => ['deitar', 'dormir'].includes(a.acao) && !a.no_chao).length > 1) lim.cama.x += .62;   // dois na cama: centraliza a dupla
  for (const a of lista) {
    const def = a._def || (SB.personagens || {})[a.quem];
    if (!def) throw new Error(`cena ${i + 1}: personagem "${a.quem}" não está em "personagens"`);
    const acao = a.acao || 'parado';
    if (!ACOES[acao]) throw new Error(`cena ${i + 1}: acao "${acao}" não existe`);
    const rig = makeAtor(def, a.cara);
    if (a.segura && rig.eR) { const o = typeof a.segura === 'string' ? { forma: a.segura } : a.segura, m = objeto({ ...o, pos: [0, 0, 0], escala: o.escala || .45 }), alca = new T.Group(); alca.position.set(0, -.52, .1); alca.rotation.x = PI / 2; alca.add(m); rig.eR.add(alca); }
    g.add(rig.root); atores.push(prepara({ a, rig, acao }, lim, dur, atores, set));
  }
  camera.fov = 48; camera.updateProjectionMatrix();
  const L = { g, s, atores, lim, set, dentro, clima, ids, objs, anims: ANIM, nota: [] };
  embarque(L, i, dur);
  if (!rascunho) fisica(L, dur);
  return L;
}
function fisica(L, dur) {                          // separa tudo o que se atravessa (fisica.js) e acerta passo e câmera com as posições finais
  const { s, atores, objs } = L; for (const f of L.anims) f(s.t0 || 0, 0, 0); for (const o of atores) poseAtor(L, o, 0, 0);
  const cam = []; for (const k of [0, .5, 1]) { for (const o of atores) poseAtor(L, o, k * dur, k); posCamera(L, k * dur, k, dur); cam.push(camera.position.clone()); }
  const obs = () => (s.objetos || []).map((o, j) => ({ o, m: objs[j], leva: atores.filter(q => q.carro && q.carro.m === objs[j]).map(q => q.rig.root) }));   // quem vai sentado no trenó conta como parte dele
  L.fis = FIS.resolve({ set: L.set, dentro: L.dentro, lim: L.lim, objetos: obs(), atores, posa: (o, k) => poseAtor(L, o, k * dur, k), camera: cam });
  if (atores.some(o => typeof o.a.olha === 'string') && atores.some(o => o.desl && Math.hypot(...o.desl) > .25) && !atores.some(o => o.sentado || o.anda || o.naCama || o.alt0 || o.alt1)) {      // mudou de lugar olhando pra alguém: o corpo virou, separa de novo já virado
    const antes = L.fis; L.fis = FIS.resolve({ set: L.set, dentro: L.dentro, lim: L.lim, objetos: obs(), atores, posa: (o, k) => poseAtor(L, o, k * dur, k), camera: cam }); L.fis.log.unshift(...antes.log); }
  L.fis.log.unshift(...L.nota);
  for (const o of atores) if (o.caminho) passada(o, dur * (1 - o.caminho.espera)); for (const m of objs) m.userData.cx = null;
  acertaCamera(L, dur); }


const MAO_OCUPADA = new Set(['acenar', 'apontar', 'fugir', 'gritar', 'comemorar', 'chorar', 'deitar', 'dormir', 'levado', 'cair', 'encolhido']);
const VOLTA = .75;                                 // raio da volta de quem "corre" sem ter pra onde ir
function ocupa(set, c) {                          // alguém deitou: marca o que é coberta e o que é macio (vale pra cama de qualquer cenário) e afunda o travesseiro
  const ms = [], perto = new T.Box3(V3(c.x - 1.6, .7, c.z - 1.2), V3(c.x + 3, 2.4, c.z + 5)); if (set) { set.updateMatrixWorld(true); set.traverse(m => { if (m.isMesh) ms.push([m, m.visible && ate(m, set)]); }); } c.ocupar();
  for (const [m, v] of ms) { const b = new T.Box3().setFromObject(m); if (!b.intersectsBox(perto)) continue; const s = b.getSize(V3()); if (!v && ate(m, set)) m.userData.cama = 'coberta'; else if (!m.userData.cama && v && b.max.y > 1 && b.max.y < 1.95 && s.y < .62 && s.x > .7 && s.z > .5) { m.userData.cama = 'macio'; if (s.x < 3 && s.z < 1.5 && s.y > .22 && m.scale.y === 1) { m.scale.y = .6; m.position.y -= s.y * .2; } } } }
const ate = (m, raiz) => { for (let n = m; n && n !== raiz; n = n.parent) if (!n.visible) return false; return true; };
function prepara(o, lim, dur, outros, set) {
  const { a, rig, acao } = o; o.p0 = [...(a.pos || [0, 0])]; o.p1 = [...(a.ate || o.p0)]; o.alt0 = a.altura || 0; o.alt1 = a.altura_ate ?? o.alt0;
  if (['deitar', 'dormir'].includes(acao) && lim.cama && a.altura == null && !a.no_chao && rig.kind === 'pessoa') {   // no quarto, quem deita vai pra cama
    const n = outros.filter(q => q.naCama).length, c = lim.cama; o.naCama = true; for (const q of [rig.lL, rig.lR, rig.aL, rig.aR]) q.visible = false;   // pernas e braços debaixo da coberta
    rig.up.children.forEach(q => { if (q !== rig.head) q.visible = false; }); rig.cama = true; o.p0 = [c.x - n * 1.4, c.z + 1 + .7 * rig.esc]; o.p1 = [...o.p0]; o.alt0 = o.alt1 = c.y + .27; if (!n) ocupa(set, c); }
  let dist = Math.hypot(o.p1[0] - o.p0[0], o.p1[1] - o.p0[1]);
  if (LOCO.has(acao) && dist < .6 && rig.perna) { o.volta = true; o.p1 = [...o.p0]; dist = (acao === 'andar' || acao === 'andar_costas' ? 1.5 : 4.2) * dur; }
  o.dist = dist; o.anda = !!rig.perna && dist > .25 && (LOCO.has(acao) || !SEM_PASSO.has(acao)) && !(o.alt0 || o.alt1); return passada(o, dur); }
function passada(o, dur) { const { rig, acao } = o, v = o.dist / dur;
  if (o.anda) {                                   // tamanho do passo a partir da velocidade: devagar = passo curto, rápido = passada de corrida
    const run = acao === 'correr' || acao === 'fugir' || v > 3.4 * rig.esc, L = rig.perna, alc = run ? 1.35 : 1, cad = run ? 1.35 : .62;
    o.ciclo = clamp(v / cad, .3 * L, 4 * L * Math.sin(run ? .92 : .58) * alc); rig.passo = { run, A: Math.asin(clamp(o.ciclo / (4 * L * alc), .05, .95)), ph: 0 }; }
  else if (LOCO.has(acao) && rig.perna) rig.passo = { run: false, A: .05, ph: 0 };
  return o; }
function lugar(o, k) {                             // posição no chão em k; "caminho" vem da física (fisica.js) e já contorna tudo
  if (o.volta) { const s = o.dist * k / VOLTA; return [o.p0[0] + Math.sin(s) * VOLTA, o.p0[1] + (Math.cos(s) - 1) * VOLTA]; }
  if (o.caminho) return o.caminho.pt(o.caminho.k(k));
  return [lerp(o.p0[0], o.p1[0], k), lerp(o.p0[1], o.p1[1], k)]; }

const OLHADO = V3();
/* "em": id de um trenó da cena. A pessoa vai sentada no banco, de frente pro bico: coxa no assento, sola no assoalho, perna e quadril dentro da caixa.
 * O assento fica na altura exata da perna de cada um; o saco vai pro fundo, encostado; um segundo passageiro senta na frente do primeiro, no assento dele.
 * Se alguém não cabe (o Papai Noel é largo), o trenó cresce por igual o mínimo pra nada passar pela lateral. Na física, trenó e quem vai nele são uma peça só. */
const NAO_SENTA = new Set([...LOCO, 'deitar', 'dormir', 'cair', 'pular', 'levado', 'surgir', 'atacar', 'flutuar']);
function poseBanco(L, o, t, k, solto) {            // solto: na origem, olhando pra +z (pra medir em embarque)
  const { a, rig, acao } = o, c = o.carro;
  if (solto) { rig.root.position.set(0, 0, 0); rig.root.rotation.set(0, 0, 0); o.ang = 0; }
  else { c.m.updateMatrixWorld(true); const p = c.m.localToWorld(V3(c.x, c.y, 0)); rig.root.position.copy(p); rig.root.rotation.set(0, c.m.rotation.y + PI / 2, 0); o.ang = rig.root.rotation.y; o.p0 = [p.x, p.z]; o.p1 = [p.x, p.z]; }
  o.dx = o.dz = 0; rig.assento = o.assento;
  rig.body.position.set(0, 0, 0); rig.body.rotation.set(0, 0, 0); rig.up.scale.set(1, 1, 1); rig.up.rotation.set(rig.base, 0, 0); rig.head.rotation.set(0, 0, 0);
  for (const j of [rig.eL, rig.eR, rig.jL, rig.jR]) j.rotation.set(0, 0, 0);
  rig.aL.rotation.z = rig.aR.rotation.z = 0; rig.eL.rotation.x = rig.eR.rotation.x = -.08;
  const tt = t + (a._fase || 0); ACOES[acao](rig, tt, k, a);
  rig.lL.rotation.x = rig.lR.rotation.x = -PI / 2; rig.jL.rotation.x = rig.jR.rotation.x = PI / 2; if (rig.fL) rig.fL.rotation.x = rig.fR.rotation.x = 0;   // coxa deitada no assento, canela em pé
  if (!solto && a.olha != null) { let mira = null; const b = typeof a.olha === 'string' ? L.atores.find(q => q.a.quem === a.olha) : null, x = rig.root.position.x, z = rig.root.position.z;      // o corpo vai de frente; olhar pra outro lado vira a cabeça
    if (b && b !== o) { const [bx, bz] = lugar(b, k); mira = Math.atan2(bx - x, bz - z); } else if (typeof a.olha === 'string' && L.ids[a.olha]) { const q = L.ids[a.olha].getWorldPosition(OLHADO); mira = Math.atan2(q.x - x, q.z - z); } else if (typeof a.olha === 'number') mira = a.olha * PI / 180;
    if (mira != null) rig.head.rotation.y += clamp(Math.atan2(Math.sin(mira - o.ang), Math.cos(mira - o.ang)), -1.1, 1.1); }
  if (a.segura && rig.eR && !MAO_OCUPADA.has(acao)) { rig.aR.rotation.set(-.4, 0, -.12); rig.eR.rotation.set(-1.15 + Math.sin(tt * 2) * .04, 0, 0); }
  if (rig.vida) rig.vida(rig, tt, acao, k);
  rig.salto = 0; firma(rig, 'sentar');
  if (a.cara_depois && rig.face) rig.face.map = faceTex(k >= (a.troca_em ?? .5) ? a.cara_depois : (a.cara || 'neutro'));
}
function embarque(L, i, dur) {
  const vai = L.atores.filter(o => o.a.em != null), por = new Map(); if (!vai.length) return;
  for (const o of vai) { const j = (L.s.objetos || []).findIndex(q => q.id === o.a.em), m = L.objs[j], tr = m && m.children[0], B = tr && tr.userData.banco, nm = o.a.quem;
    if (!B) throw new Error(`cena ${i + 1}: ${nm} tem "em": "${o.a.em}", mas "em" precisa ser o "id" de um trenó desta cena`);
    if (o.rig.kind !== 'pessoa' || !o.rig.jL) throw new Error(`cena ${i + 1}: ${nm} não senta no trenó (só gente, Papai Noel e duende; rena puxa, boneco de neve fica no chão)`);
    if (NAO_SENTA.has(o.acao)) throw new Error(`cena ${i + 1}: ${nm} vai sentado no trenó e não dá pra "${o.acao}" sentado (use sentar, parado, acenar, apontar, falar, rir, gritar, comemorar, olhar_volta...)`);
    if (!por.has(m)) por.set(m, { m, tr, B, ob: L.s.objetos[j], gente: [] }); por.get(m).gente.push(o); }
  for (const { m, tr, B, ob, gente } of por.values()) {
    if (gente.length > 2) throw new Error(`cena ${i + 1}: no trenó "${ob.id}" cabem dois sentados, e estão ${gente.map(q => q.a.quem).join(', ')}`);
    // mede cada um na pose de verdade, em vários instantes, com a coxa a 1 m do chão: queda da coxa à sola, costas, canela, frente e o que fica ao lado do corpo
    const med = gente.map(o => { o.carro = { m }; o.assento = 1; o.anda = o.volta = false; o.caminho = null; const vs = []; let D = 0, zb = 1e9, zf = -1e9, zc = 1e9;
      for (const k of [0, .17, .33, .5, .67, .83, 1]) { poseBanco(L, o, k * dur, k, true); o.rig.root.updateMatrixWorld(true);
        const can = new Set([...FIS.malhas(o.rig.jL), ...FIS.malhas(o.rig.jR)]), bra = new Set([...FIS.malhas(o.rig.aL), ...FIS.malhas(o.rig.aR)]);
        if (!k) D = 1 - maisBaixo([...FIS.malhas(o.rig.lL), ...FIS.malhas(o.rig.lR)]);
        for (const ms of FIS.malhas(o.rig.root)) { const p = ms.geometry.attributes.position.array, e = ms.matrixWorld.elements, c = can.has(ms), b = bra.has(ms);
          for (let q = 0; q < p.length; q += 3) { const x = e[0] * p[q] + e[4] * p[q + 1] + e[8] * p[q + 2] + e[12], y = e[1] * p[q] + e[5] * p[q + 1] + e[9] * p[q + 2] + e[13] - 1, z = e[2] * p[q] + e[6] * p[q + 1] + e[10] * p[q + 2] + e[14];
            if (z < zb) zb = z; if (!b && z > zf) zf = z; if (c && z < zc) zc = z; if (Math.abs(x) > .45) vs.push(Math.abs(x), y, z); } } }
      return { o, D, zb, zf, zc, vs }; });
    const bt = [], x0 = -2.4; { const P = B.borda; for (let x = x0; x < 2.8; x += .02) { let y = -1; for (let q = 0; q < P.length; q++) { const [ax, ay] = P[q], [bx, by] = P[(q + 1) % P.length]; if (ax !== bx && (x - ax) * (x - bx) <= 0) y = Math.max(y, ay + (by - ay) * (x - ax) / (bx - ax)); } bt.push(y); } }
    const borda = x => bt[clamp(Math.round((x - x0) / .02), 0, bt.length - 1)];      // altura da lateral naquele ponto do comprimento
    const ss = .58, R = 1.1 * ss, costas = B.fundo + 2 * R + .03;                   // saco encostado no fundo; o primeiro senta logo na frente dele
    const lay = s => { let x = costas; const xr = []; for (const q of med) { xr.push(x - q.zb / s); x = xr[xr.length - 1] + q.zf / s + .04; } return { xr, fim: x - .04 }; };
    const cabe = s => { const { xr, fim } = lay(s); if (fim > B.frente) return false;
      for (let n = 0; n < med.length; n++) { const q = med[n], V = q.vs, assento = B.piso + q.D / s; for (let v = 0; v < V.length; v += 3) if (V[v] > B.meia * s && assento + V[v + 1] / s < borda(xr[n] + V[v + 2] / s) + .03) return false; } return true; };
    const s0 = m.scale.x; let s = s0; for (let n = 0; n < 80 && !cabe(s); n++) s *= 1.02;
    if (s > s0 * 1.005) { m.scale.setScalar(s); L.nota.push(`trenó${ob.id ? ' "' + ob.id + '"' : ''}: ${(s / s0).toFixed(2)}x maior pra ${gente.map(q => q.a.quem).join(' e ')} ${gente.length > 1 ? 'caberem sentados' : 'caber sentado'}`); }
    const { xr } = lay(s); B.almofada.visible = false; if (B.saco) { B.saco.scale.setScalar(ss); B.saco.position.set(B.fundo + R, B.piso, 0); }
    med.forEach((q, n) => { const h = q.D / s, a0 = xr[n] + q.zb / s, a1 = xr[n] + q.zc / s - .03;      // assento: das costas até antes da canela, da altura da perna
      tr.add(rbox(Math.max(.2, a1 - a0), h, B.meia * 2, Math.min(.06, h / 3), B.cor, (a0 + a1) / 2, B.piso + h / 2, 0)); Object.assign(q.o, { carro: { m, x: xr[n], y: B.piso }, assento: q.D }); }); } }
function poseAtor(L, o, t, k) {
  if (o.carro) return poseBanco(L, o, t, k);
  const { a, rig, acao } = o, km = acao === 'atacar' ? smooth(k) : k;
  const [x, z] = lugar(o, km); o.dx = o.volta ? 0 : x - lerp(o.p0[0], o.p1[0], k); o.dz = o.volta ? 0 : z - lerp(o.p0[1], o.p1[1], k);
  rig.root.position.set(x, lerp(o.alt0, o.alt1, smooth(k)) + (o.caminho ? o.caminho.y(o.caminho.k(km)) : o.base || 0), z); rig.salto = 0; rig.assento = o.assento ?? null;
  const loco = LOCO.has(acao), b = typeof a.olha === 'string' ? L.atores.find(q => q.a.quem === a.olha) : null;
  let ang = 0, mira = null;
  if (b) { const [bx, bz] = lugar(b, k); mira = Math.atan2(bx - x, bz - z); }
  else if (typeof a.olha === 'string' && L.ids[a.olha]) { const q = L.ids[a.olha].getWorldPosition(OLHADO); mira = Math.atan2(q.x - x, q.z - z); }      // objeto ou peça do cenário
  else if (typeof a.olha === 'number') mira = a.olha * PI / 180;
  // quem anda ou corre olha pra onde vai; "olha" só vira a cabeça. Quem faz outra coisa enquanto se desloca obedece "olha".
  const [ax, az] = lugar(o, Math.max(0, km - .004)), [cx, cz] = lugar(o, Math.min(1, km + .004)), move = o.caminho || Math.hypot(cx - ax, cz - az) > 1e-5;
  const rumo = move ? (o.caminho ? o.caminho.rumo(o.caminho.k(km)) : Math.atan2(cx - ax, cz - az)) + (acao === 'andar_costas' ? PI : 0) : null;
  if (loco && rumo != null) ang = rumo; else if (mira != null) ang = mira; else if (rumo != null) ang = rumo;
  rig.root.rotation.y = ang; o.ang = o.volta ? (mira ?? 0) : ang;
  rig.body.position.set(0, 0, 0); rig.body.rotation.set(0, 0, 0); rig.up.scale.set(1, 1, 1);
  rig.up.rotation.set(rig.base, 0, 0); rig.head.rotation.set(0, 0, 0);
  for (const j of [rig.eL, rig.eR, rig.jL, rig.jR]) if (j) j.rotation.set(0, 0, 0);
  if (rig.kind === 'pessoa') { rig.aL.rotation.z = 0; rig.aR.rotation.z = 0; rig.eL.rotation.x = rig.eR.rotation.x = -.08; }
  if (rig.kind === 'criatura') setLimbs(rig, 0, 0, 0, 0);
  const tt = t + (a._fase || 0);
  if (rig.passo) rig.passo.ph = (o.anda || o.volta ? o.dist * (o.caminho ? o.caminho.k(km) : km) / (o.ciclo || 1) * 2 * PI : t * 2) * (acao === 'andar_costas' ? -1 : 1) + (a._fase || 0) * 2;
  if (rig.kind === 'criatura' && ['parado', 'espreitar'].includes(acao)) { rig.head.rotation.z = Math.sin(tt * 1.3) * .2; rig.up.position.y = 1.25 + Math.sin(tt * 2) * .05; }
  else if (loco && !rig.passo) ACOES.parado(rig, tt);      // fantasma desliza
  else ACOES[acao](rig, tt, k, a);
  if (o.anda && !loco) passo(rig, false);
  if (loco && b && rumo != null) rig.head.rotation.y += clamp(Math.atan2(Math.sin(mira - ang), Math.cos(mira - ang)), -1, 1);
  if (a.segura && rig.eR && !MAO_OCUPADA.has(acao)) { rig.aR.rotation.set(-.4, 0, -.12); rig.eR.rotation.set(-1.15 + Math.sin(tt * 2) * .04, 0, 0); }   // braço dobrado, mostrando o que segura
  if (rig.vida) rig.vida(rig, tt, acao, k);
  if (rig.kind === 'fantasma') rig.body.position.y += .5 + Math.sin(tt * 2) * .2;
  firma(rig, acao);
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
  pulso:   { d: .62, y: .12, l: 0, fov: 40 },    // close no relógio do braço esquerdo
};
function posCamera(L, t, k, dur) {
  const c = L.s.camera || {}, P = PLANOS[c.plano || 'medio'];
  if (!P) throw new Error(`plano de câmera "${c.plano}" não existe`);
  let tx = 0, ty = 0, tz = 0, h = 2.75, ang = 0, mirado = false;
  const peca = typeof c.alvo === 'string' ? L.ids[c.alvo] : null;
  const alvo = L.atores.find(q => q.a.quem === c.alvo) || (c.alvo == null ? L.atores[0] : null);
  if (typeof c.alvo === 'string' && !alvo && !peca) throw new Error(`câmera: alvo "${c.alvo}" não é ator nem objeto com "id" nesta cena`);
  let minD = 0;
  if (Array.isArray(c.alvo) && typeof c.alvo[0] === 'string') {   // ["a","b"]: enquadra todos
    const qs = c.alvo.map(n => L.atores.find(q => q.a.quem === n) || (L.ids[n] && { rig: { root: L.ids[n], h: 2 } }));
    if (qs.some(q => !q)) throw new Error(`câmera: alvo ${JSON.stringify(c.alvo)} cita alguém que não está nos atores nem nos objetos (com "id") da cena`);
    const xs = qs.map(q => q.rig.root.position.x), zs = qs.map(q => q.rig.root.position.z);
    tx = (Math.min(...xs) + Math.max(...xs)) / 2; tz = (Math.min(...zs) + Math.max(...zs)) / 2;
    h = Math.max(...qs.map(q => q.rig.h));
    const larg = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    minD = (larg / 2 + 1.15) / (Math.tan(P.fov * PI / 360) * W / H);
  }
  else if (peca) return camPeca(L, peca, c, t, k);
  else if (Array.isArray(c.alvo)) { [tx, ty, tz] = c.alvo; mirado = ty > 0 && !['aberto', 'dupla'].includes(c.plano); }
  else if (alvo) {
    const R = alvo.rig.root.position;
    tx = lerp(alvo.p0[0], alvo.p1[0], k) + alvo.dx; tz = lerp(alvo.p0[1], alvo.p1[1], k) + alvo.dz; ty = R.y; h = alvo.rig.h; ang = alvo.ang;
    if (c.plano === 'pulso' && alvo.rig.eL) { alvo.rig.root.updateMatrixWorld(true); const v = alvo.rig.eL.localToWorld(V3(0, -.26, 0)); tx = v.x; ty = v.y; tz = v.z; mirado = true; }
    if (alvo.acao === 'flutuar') ty += 1;
    if (alvo.acao === 'sentar' || alvo.carro) h *= .84;
    if (['deitar', 'dormir'].includes(alvo.acao)) h *= alvo.naCama ? .74 : .5;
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
  let recuo = 0;                                  // câmera num ponto com multidão: recua pra ninguém ficar colado na lente nem sem cabeça
  if (Array.isArray(c.alvo) && typeof c.alvo[0] === 'number') for (const q of L.atores) {
    if (!q.a._multi) continue; if (q.anda || q.volta) { if (L.lim.cruza && !q.p0.some((v, n) => n && v !== q.p1[n])) recuo = Math.max(recuo, 6.4 - tz); continue; }
    const dx = q.p0[0] - tx, dz = q.p0[1] - tz, f = dx * Math.sin(az) + dz * Math.cos(az), l = Math.abs(dx * Math.cos(az) - dz * Math.sin(az));
    if (l < 2.2) recuo = Math.max(recuo, f + 5.8); }
  recuo *= lerp(1.04, .97, e); const longe = recuo > d; if (longe) d = recuo;
  if (L.cam) { az += L.cam[0]; d *= L.cam[1]; y += L.cam[2] * d; }      // desvio que a física pediu pra não ter nada na frente
  if (mirado) y -= P.l * h;                       // ponto com altura = objeto: mira nele, não acima dele
  let cx = tx + Math.sin(az) * d, cz = tz + Math.cos(az) * d, cy = ty + y;
  cx = clamp(cx, L.lim.x[0], L.lim.x[1]); cz = clamp(cz, L.lim.z[0], L.lim.z[1]);
  if (L.lim.teto) cy = Math.min(cy, L.lim.teto - .2);
  let ly = (longe ? Math.max(ty, 1.45) : ty + (mirado ? -.07 * d : P.l * h)) + (c.olhar_y || 0);
  cx += Math.sin(t * 1.3) * .012 * d; cy += Math.cos(t * 1.7) * .01 * d;   // respiro de câmera na mão
  const fx = L.s.efeito === 'tremer' ? Math.exp(-t * 2.2) * .22 : 0;
  cx += Math.sin(t * 61) * fx; cy += Math.cos(t * 53) * fx;
  camera.position.set(cx, Math.max(.15, cy), cz);
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  camera.lookAt(tx, ly, tz);
  for (const q of L.atores) if (q.a._multi) q.rig.root.visible = Math.hypot(q.rig.root.position.x - cx, q.rig.root.position.z - cz) > 2.3;   // ninguém atravessa a lente
  L.set.children.forEach(m => { if (m.userData.frente) m.visible = false; });
}

/* câmera: se em algum instante ela cai dentro de algo ou algo tapa o alvo, gira, chega perto ou sobe o mínimo (o mesmo desvio na cena toda, pra não tremer) */
function acertaCamera(L, dur) {
  const c = L.s.camera || {}, F = L.fis; L.cam = null; if (!F.ocupado || c.plano === 'pulso') return; const ids = [].concat(c.alvo ?? (L.atores[0] ? L.atores[0].a.quem : [])).filter(q => typeof q === 'string');
  const alvos = ids.map(n => L.atores.find(q => q.a.quem === n) || L.ids[n]).filter(Boolean), ign = new Set([...alvos, ...alvos.filter(a => a.carro).map(a => a.carro.m)]), KS = L.atores.some(o => o.anda || o.volta) ? Array.from({ length: 34 }, (_, q) => .005 + q * .03) : (c.mov || 'parado') !== 'parado' ? [.02, .14, .26, .38, .5, .62, .74, .86, .98] : [.02, .5, .98], v = V3(), ponto = Array.isArray(c.alvo) && typeof c.alvo[0] === 'number' ? c.alvo : null;
  const nota = () => { let ruim = 0; for (const k of KS) { for (const o of L.atores) if (o.anda || o.volta || !o._pc) { poseAtor(L, o, k * dur, k); o._pc = true; } posCamera(L, k * dur, k, dur); camera.updateMatrixWorld(); const p = camera.position;
      for (const [x, y, z] of [[0, 0, 0], [.22, 0, 0], [-.22, 0, 0], [0, 0, .22], [0, 0, -.22], [.11, 0, .06], [-.11, 0, -.06], [-.06, 0, .11], [.06, 0, -.11], [0, .2, 0], [0, .1, 0], [0, -.14, 0]]) if (F.ocupado(p.x + x, p.y + y, p.z + z, k, VAZIO)) { ruim += 8; break; }
      const mira = (x, y, z, frac, folga) => { const dx = x - p.x, dy = y - p.y, dz = z - p.z, l = Math.hypot(dx, dy, dz), n = Math.ceil(l / .07); for (let i = 3; i < n; i++) { const u = i / n; if (u > frac || l * (1 - u) < folga) break; if (F.ocupado(p.x + dx * u, p.y + dy * u, p.z + dz * u, k, ign)) return true; } return false; };
      for (const a of alvos) { if (a.naCama) continue; if (a.rig) { a.rig.root.updateMatrixWorld(true); let t = 0; for (const y of [.65, .15, -.5]) { a.rig.head.localToWorld(v.set(0, y, 0)); if (y === .15) { PROJ.copy(v).project(camera); const f = Math.max(Math.abs(PROJ.x) - .92, Math.abs(PROJ.y) - .95); if (f > 0) t += L.cam ? 1 : 0; } if (mira(v.x, v.y, v.z, 1, .45)) t += y > -.4 ? 1 : .34; } ruim += t; }
        else { const b = new T.Box3().setFromObject(a), q = b.getCenter(V3()), h = b.max.y - b.min.y; for (const y of [.35, 0, -.3]) if (mira(q.x, q.y + h * y, q.z, 1, Math.min(b.max.x - b.min.x, b.max.z - b.min.z) / 2 + .1)) ruim += .7; } }
      if (ponto && mira(...ponto, .5, .2)) ruim += 1; } return ruim; };
  let melhor = nota(); if (melhor < .5) return; const cands = []; for (const az of [0, .14, -.14, .28, -.28, .45, -.45, .65, -.65, .9, -.9, 1.25, -1.25]) for (const d of [1, .86, .72, .6, 1.15]) for (const y of [0, .14, .3, .5, -.15, -.3]) cands.push([az, d, y, Math.abs(az) * 1.1 + Math.abs(1 - d) * 1.2 + Math.abs(y) * 1.3]);
  let esc = null; for (const q of cands.sort((a, b) => a[3] - b[3]).slice(1)) { L.cam = q; const n = nota(); if (n < melhor - .4) { melhor = n; esc = q; } if (n < .5) break; } L.cam = esc; if (esc) F.log.push(`câmera: desviou ${Math.round(esc[0] * 180 / PI)}°, distância x${esc[1]}${esc[2] ? esc[2] > 0 ? ', mais alta' : ', mais baixa' : ''}`); }
const VAZIO = new Set(), PROJ = V3();

/* objeto com "id": enquadra a peça inteira, um pouco acima da legenda */
const CAM_PECA = { aberto: [2.7, .3], medio: [1.75, .42], perto: [1.2, .42], rosto: [.95, .3], baixo: [1.7, -.02], alto: [1.6, 1.1], dupla: [2.2, .35], pes: [1.2, .2], costas: [1.8, .4], ombro: [1.6, .4], pulso: [1, .3] };
function camPeca(L, m, c, t, k) {
  if (!m.userData.cx) { m.updateMatrixWorld(true); const b = new T.Box3(), soma = o => { if (o.isMesh && !o.isInstancedMesh && o.visible) b.expandByObject(o); }; m.traverse(soma); for (const q of L.atores) if (q.carro && q.carro.m === m) q.rig.root.traverse(soma); m.userData.cx = { c: b.getCenter(V3()), s: b.getSize(V3()) }; }
  const { c: C, s: S } = m.userData.cx, [fd, el] = CAM_PECA[c.plano || 'medio'] || CAM_PECA.medio, fov = 44, tv = Math.tan(fov * PI / 360);
  const meia = Math.max(S.x / 2 / (tv * W / H), S.y / 2 / tv * 1.25), e = smooth(k), mv = c.mov || 'aproxima';
  let d = (meia * fd + Math.min(S.x, S.z) / 2) / (c.zoom || 1), az = (c.lado || 0) * PI / 180, e2 = el;
  if (mv === 'aproxima') d *= lerp(1.12, .94, e); else if (mv === 'afasta') d *= lerp(.9, 1.2, e); else if (mv === 'orbita') az += lerp(-.5, .5, e); else if (mv === 'sobe') e2 += lerp(-.25, .2, e); else if (mv === 'desce') e2 += lerp(.4, 0, e); else if (mv === 'soco') d *= lerp(1.4, .92, smooth(t / .28)); else if (mv !== 'fixa') throw new Error(`mov de câmera "${mv}" não existe`);
  if (L.cam) { az += L.cam[0]; d *= L.cam[1]; e2 = Math.min(1.35, e2 + L.cam[2]); }
  const ch = Math.cos(e2) * d, fx = L.s.efeito === 'tremer' ? Math.exp(-t * 2.2) * .22 : 0;
  const x = clamp(C.x + Math.sin(az) * ch, L.lim.x[0], L.lim.x[1]), z = clamp(C.z + Math.cos(az) * ch, L.lim.z[0], L.lim.z[1]); let y = Math.max(.2, C.y + Math.sin(e2) * d); if (L.lim.teto) y = Math.min(y, L.lim.teto - .2);
  camera.position.set(x + Math.sin(t * 1.3) * .01 * d + Math.sin(t * 61) * fx, y + Math.cos(t * 1.7) * .008 * d, z); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  camera.lookAt(C.x, C.y - d * tv * .16 + (c.olhar_y || 0), C.z); L.set.children.forEach(q => { if (q.userData.frente) q.visible = false; }); }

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
  for (const f of live.anims) f(t, lt, k);
  posCamera(live, lt, k, dur);
  renderer.render(scene, camera);
  ctx.filter = s.efeito === 'pb' ? 'grayscale(1) contrast(1.15)' : 'none';
  ctx.drawImage(renderer.domElement, 0, 0, W, H); ctx.filter = 'none';
  particulas(s._clima, t);
  const vg = ctx.createRadialGradient(W / 2, H * .48, H * .28, W / 2, H * .48, H * .72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (s.efeito === 'flash') { ctx.fillStyle = `rgba(255,255,255,${Math.exp(-lt * 7)})`; ctx.fillRect(0, 0, W, H); }
  if (s.efeito === 'vermelho') { ctx.fillStyle = `rgba(190,0,0,${.2 + .14 * Math.sin(lt * 7)})`; ctx.fillRect(0, 0, W, H); }
  if (s.efeito === 'escurecer') { ctx.fillStyle = `rgba(0,0,0,${smooth((k - .55) / .45)})`; ctx.fillRect(0, 0, W, H); }
  if (!semLegenda) legenda(t);
}

/* caixa de ferramentas para assets/cenarios.js (carregado depois deste arquivo) */
window.CT = { T, PI, clamp, smooth, lerp, rng, V3, mkMat, mat, pm, glow, glowF, box, cyl, ball, rbox, wbox, pbox, tom, acaso, halo, HORAS, cvs, rep, pick, PAL, texSuperficie, plano, papelTex, placaTex, decal, placa, arteTex,
  arvore, pinheiro, poste, banco, chao, arbusto, vaso, carro, luzinhas, luzinhasParede, nuvem, morros, ponha, sofa, estante, quadro, planta, luminariaPe, relogio, escuro, cortinas, mesaJanta, carteira, ursinho, tapete, windowsTex, paredes, janela, porta, at, lousa,
  gotas, torno, chama, roda, NEVE, NEVE_CHAO, montinho, telhadoNeve, tubo, gorro, arvoreNatal, guirlanda, texTexto, cama, objeto, makeAtor, faceTex, poseParada: ACOES.parado,
  get natal() { return natalAgora; }, get neve() { return neveAgora; }, get noite() { return noiteAgora; }, get semente() { return semente(); },
  anima: f => ANIM.push(f),                        // f(t, lt, k): t do vídeo, lt da cena, k de 0 a 1
  prop: (nome, fn) => { PROPS[nome] = fn; },       // fn(o, noite) devolve um T.Group com a base em y = 0
  cenario: (nome, meta, fn) => { CENARIOS[nome] = fn; META_CENARIO[nome] = meta || {}; } };   // fn(g, P, r, noite, apagado, hora) devolve { x, z, teto, dentro, obst, cama }

window.CT.interno = { build, poseAtor, posCamera, prepara, camera: () => camera, sb: () => SB, limpa: () => { cur = -1; live = null; } };   // para auditoria.js

window.init = async (sb, legendas, w, h) => {
  SB = sb; caps = legendas; W = w; H = h;
  await document.fonts.load('80px Lilita');
  renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  camera = new T.PerspectiveCamera(48, W / H, .05, 400);
  out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
  ctx = out.getContext('2d'); cur = -1; live = null;
  // valida todas as cenas antes de começar a render longa
  for (let i = 0; i < SB.cenas.length; i++) { const L = build(i, true); for (const o of L.atores) poseAtor(L, o, 0, 0); live = L; posCamera(L, 0, 0, 1); }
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
