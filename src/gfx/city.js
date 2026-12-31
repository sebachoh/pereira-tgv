/* La ciudad a escala de mapa, toda de una vez: calles con su señalización pintada, andenes, ríos, parques y canchas,
   y los 69 000 edificios en volumen sencillo (los cercanos se sustituyen por los detallados, ver near.js). */
import * as THREE from 'three';
import { clamp, lerp, hash2 } from '../util.js';
import { W, gz, gzRaw, gzRapido, M, CHUNK, CELL, juncNear, nearRoad, sinkAt, inRoad, enTrinchera, rebajeVia } from '../world.js';
import { T, nearest, near as railNear, RAIL, atGrade, CLR, dFoso } from '../track.js';
import { G } from './scene.js';
import { lin, wallStyle, roofStyle } from './style.js';
import { buildRoadTunnels } from './roadtunnels.js';
import { prepCruces, tiendeCruces } from './cruces.js';
import { orthoPatch } from './ortho.js';
import { aguaLejos } from './rios.js';
import { hilos } from './hilos.js';

export const CITY = { hide: null, hideTex: null, uni: { uNight: { value: 0 }, uHide: { value: null }, uGrid: { value: new THREE.Vector2(1, 1) } }, group: null, roadTex: null };
const BIG = 960, free = (g, pisa) => { g.computeBoundingSphere(); for (const k in g.attributes) if (!pisa || k !== 'position') g.attributes[k].onUpload(function () { this.array = null; }); if (g.index && !pisa) g.index.onUpload(function () { this.array = null; }); return g; };   /* pisa: conserva posiciones e índices en memoria, para andar por encima (libre/colision.js) */
const speckle = (c, x0, y0, w, h, n, cols, smin, smax) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(Math.random() * cols.length) | 0]; const s = smin + Math.random() * (smax - smin); c.fillRect(x0 + Math.random() * w, y0 + Math.random() * h, s, s * (.5 + Math.random())); } };
function canvasTex(w, h, draw, repeat) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

/* ───────── calles ───────── */
const RW = 2048, RH = 512, COL = { av: [0, 512], main: [512, 384], one: [896, 320], res: [1216, 192], srv: [1408, 128], dirt: [1536, 128], foot: [1664, 128], walk: [1792, 256] };
function roadTexture() {
  const cv = document.createElement('canvas'); cv.width = RW; cv.height = RH; const c = cv.getContext('2d');
  const asphalt = (k, base, wear) => { const [x, w] = COL[k]; c.fillStyle = base; c.fillRect(x, 0, w, RH); speckle(c, x, 0, w, RH, w * 14, ['rgba(20,20,22,.22)', 'rgba(150,150,150,.12)', 'rgba(90,86,80,.14)'], 1, 4);
    if (wear) for (const f of wear) { const g = c.createLinearGradient(x + w * (f - .07), 0, x + w * (f + .07), 0); g.addColorStop(0, 'rgba(120,120,120,0)'); g.addColorStop(.5, 'rgba(126,124,120,.20)'); g.addColorStop(1, 'rgba(120,120,120,0)'); c.fillStyle = g; c.fillRect(x + w * (f - .07), 0, w * .14, RH); }
    c.strokeStyle = 'rgba(18,18,20,.5)'; c.lineWidth = 1.5; for (let q = 0; q < 5; q++) { let px = x + Math.random() * w, py = Math.random() * RH; c.beginPath(); c.moveTo(px, py); for (let s = 0; s < 9; s++) { px = clamp(px + (Math.random() - .5) * 26, x + 2, x + w - 2); py += 8 + Math.random() * 16; c.lineTo(px, py); } c.stroke(); }
    for (let q = 0; q < 2; q++) { c.fillStyle = 'rgba(30,30,32,.35)'; c.fillRect(x + w * (.15 + Math.random() * .55), Math.random() * RH * .8, w * (.1 + Math.random() * .16), 30 + Math.random() * 60); } };
  const line = (k, f, wd, color, dash) => { const [x, w] = COL[k]; c.fillStyle = color; if (dash) c.fillRect(x + w * f - wd / 2, RH * .08, wd, RH * dash); else c.fillRect(x + w * f - wd / 2, 0, wd, RH); };
  const WHITE = 'rgba(236,234,226,.92)', YEL = 'rgba(238,190,44,.95)';
  asphalt('av', '#3d3e41', [.14, .36, .64, .86]); line('av', .488, 5, YEL); line('av', .512, 5, YEL); line('av', .25, 4.5, WHITE, .38); line('av', .75, 4.5, WHITE, .38); line('av', .028, 4.5, WHITE); line('av', .972, 4.5, WHITE);
  asphalt('main', '#414245', [.27, .73]); line('main', .5, 4.5, YEL, .38); line('main', .04, 4, WHITE); line('main', .96, 4, WHITE);
  asphalt('one', '#3f4043', [.27, .73]); line('one', .5, 4.5, WHITE, .38); line('one', .045, 4, WHITE); line('one', .955, 4, WHITE);
  /* calles de barrio: losas de concreto claro con sus juntas, como el pavimento rígido de Pereira; las avenidas siguen en asfalto */
  { const [x, w] = COL.res; c.fillStyle = '#8f8e88'; c.fillRect(x, 0, w, RH); speckle(c, x, 0, w, RH, w * 16, ['rgba(40,40,42,.14)', 'rgba(230,228,220,.14)', 'rgba(110,104,94,.14)'], 1, 4);
    for (let k = 0; k < 6; k++) { c.fillStyle = `rgba(${Math.random() < .5 ? '60,60,62' : '220,218,210'},${.05 + Math.random() * .08})`; c.fillRect(x + (k % 2) * w / 2, ((k / 2) | 0) * RH / 3, w / 2, RH / 3); }
    c.fillStyle = 'rgba(40,40,42,.5)'; for (let y = 0; y < RH; y += RH / 3) c.fillRect(x, y, w, 2.5); c.fillRect(x + w / 2 - 1, 0, 2.5, RH); for (const f of [.3, .7]) { const g = c.createLinearGradient(x + w * (f - .08), 0, x + w * (f + .08), 0); g.addColorStop(0, 'rgba(60,60,60,0)'); g.addColorStop(.5, 'rgba(60,58,56,.16)'); g.addColorStop(1, 'rgba(60,60,60,0)'); c.fillStyle = g; c.fillRect(x + w * (f - .08), 0, w * .16, RH); } }
  asphalt('srv', '#56554f', [.5]);
  { const [x, w] = COL.dirt; c.fillStyle = '#8b775a'; c.fillRect(x, 0, w, RH); speckle(c, x, 0, w, RH, 2600, ['rgba(60,48,34,.25)', 'rgba(170,150,120,.25)', 'rgba(110,100,84,.25)'], 1, 6); for (const f of [.3, .7]) { const g = c.createLinearGradient(x + w * (f - .12), 0, x + w * (f + .12), 0); g.addColorStop(0, 'rgba(160,140,110,0)'); g.addColorStop(.5, 'rgba(168,150,118,.5)'); g.addColorStop(1, 'rgba(160,140,110,0)'); c.fillStyle = g; c.fillRect(x + w * (f - .12), 0, w * .24, RH); } c.fillStyle = 'rgba(86,110,60,.35)'; c.fillRect(x + w * .44, 0, w * .12, RH); }
  { const [x, w] = COL.foot; c.fillStyle = '#b3aea2'; c.fillRect(x, 0, w, RH); speckle(c, x, 0, w, RH, 1500, ['rgba(70,66,60,.16)', 'rgba(230,226,216,.2)'], 1, 4); c.strokeStyle = 'rgba(60,56,50,.4)'; c.lineWidth = 1.5; for (let y = 0; y <= RH; y += RH / 12) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke(); } c.beginPath(); c.moveTo(x + w / 2, 0); c.lineTo(x + w / 2, RH); c.stroke(); }
  { const [x, w] = COL.walk; c.fillStyle = '#9c6652'; c.fillRect(x, 0, w, RH);   /* andén de adoquín de arcilla, como los del centro de Pereira */
    for (let yy = 0; yy < RH; yy += 16) for (let xx = 0; xx < w; xx += 32) { const j = (Math.random() - .5) * 22; c.fillStyle = `rgb(${160 + j},${104 + j * .7},${84 + j * .6})`; c.fillRect(x + xx + ((yy / 16) & 1 ? 16 : 0) - 16, yy + 1, 30, 14); }
    speckle(c, x, 0, w, RH, 2600, ['rgba(60,40,34,.16)', 'rgba(236,214,196,.14)', 'rgba(100,110,80,.07)'], 1, 5); c.strokeStyle = 'rgba(64,60,54,.4)'; c.lineWidth = 1.5; for (let y = 0; y <= RH; y += RH / 8) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke(); } c.fillStyle = '#8f8b82'; c.fillRect(x, 0, 7, RH); c.fillRect(x + w - 7, 0, 7, RH); c.fillStyle = 'rgba(240,238,230,.35)'; c.fillRect(x + 7, 0, 2, RH); c.fillRect(x + w - 9, 0, 2, RH); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t;
}
/* ¿va esta vía entera sobre el viaducto César Gaviria? (su modelo dibuja tablero, calzadas y barandas). Los andenes del viaducto vienen en el
   mapa como sendas aparte, marcadas como puente y hasta a 23 m del eje: dibujadas por su cuenta eran una pasarela fantasma pegada al tablero,
   a seis metros del suelo; lo mismo las del ramal curvo del costado oeste (todas las sendas en puente de dentro de ACERAS_RAMAL). */
const ACERAS_RAMAL = [3600, 3570, 3770, 3720];
function onViaduct(P, senda) {
  if (P.viad !== undefined) return P.viad; const V = M.viaducto; P.viad = false; if (!V || !V.p) return false; const n = P.length / 2, tol = senda ? 24 : 14;
  if (senda) { let dentro = true; for (let k = 0; k < n && dentro; k++) dentro = P[k * 2] > ACERAS_RAMAL[0] && P[k * 2] < ACERAS_RAMAL[2] && P[k * 2 + 1] > ACERAS_RAMAL[1] && P[k * 2 + 1] < ACERAS_RAMAL[3]; if (dentro) return (P.viad = true); }
  let fuera = 0;   /* la senda del andén oeste llega por el ramal: basta con que seis de cada diez puntos vayan junto al tablero */
  for (let k = 0; k < n; k++) { let d = 1e9; for (let q = 1; q < V.p.length; q++) { const a = V.p[q - 1], b = V.p[q], sx = b[0] - a[0], sy = b[1] - a[1], t = clamp(((P[k * 2] - a[0]) * sx + (P[k * 2 + 1] - a[1]) * sy) / (sx * sx + sy * sy), 0, 1); d = Math.min(d, Math.hypot(a[0] + sx * t - P[k * 2], a[1] + sy * t - P[k * 2 + 1])); } if (d > tol && (!senda || ++fuera > n * .4)) return false; }
  return (P.viad = true);
}
/* ¿cae (x, y), a la cota z, sobre las calzadas del viaducto? El ramal que sale de él se dibuja hasta la defensa del borde, no hasta el eje del mapa. */
function enTablero(x, y, z) {
  const V = M.viaducto; if (!V || !V.p) return false; const a = V.p[0], b = V.p[V.p.length - 1], sx = b[0] - a[0], sy = b[1] - a[1], l2 = sx * sx + sy * sy, t = ((x - a[0]) * sx + (y - a[1]) * sy) / l2;
  return t > 0 && t < 1 && Math.abs((x - a[0]) * sy - (y - a[1]) * sx) / Math.sqrt(l2) < 9.6 && Math.abs(lerp(V.za, V.zb, t) - z) < 3;
}
function buildRoads(group) {
  const BIG = 1920, tex = CITY.roadTex = roadTexture(), bcx = Math.ceil(W.XM / BIG), LAY = new Map();
  const mat = off => new THREE.MeshStandardMaterial({ map: tex, roughness: .9, metalness: 0, flatShading: true, envMapIntensity: .25, polygonOffset: true, polygonOffsetFactor: -off, polygonOffsetUnits: -off * 3 });
  const mats = [mat(1), mat(2), mat(3)]; mats[0].side = THREE.DoubleSide; mats[5] = mat(4);
  const tz = canvasTex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f1efe6'; c.fillRect(8, 0, 34, h); }, true);
  mats[6] = new THREE.MeshStandardMaterial({ map: tz, alphaTest: .5, roughness: .8, flatShading: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -15 });
  const mWater = aguaLejos();   /* la misma agua con corriente de los ríos de cerca (gfx/rios.js) */
  const buf = (key, layer) => { const k = key * 8 + layer; let b = LAY.get(k); if (!b) { b = { pos: [], uv: [], idx: [] }; LAY.set(k, b); } return b; };
  const UC = k => [(COL[k][0] + 5) / RW, (COL[k][0] + COL[k][1] - 5) / RW], PLAIN = UC('res'), PLAINA = [(COL.main[0] + COL.main[1] * .1) / RW, (COL.main[0] + COL.main[1] * .42) / RW], WALK = UC('walk'), keyOf = (x, y) => clamp((y / BIG) | 0, 0, 999) * bcx + clamp((x / BIG) | 0, 0, bcx - 1);
  const urbanAt = (x, y) => { const lc = W.LC[clamp((y / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((x / CELL) | 0, 0, W.lx - 1)]; return lc === 2 || lc === 3; };
  let acc = 0, zA = 0, zB = 0, tot = 0; const SUSP = [];
  prepCruces(urbanAt); const GD = gzRapido(), DQN = new Map(), VUELTA = [];   /* DQN: lo que sube la calzada en cada nudo: lo mismo para todas las calles que llegan a él */
  W.roads.forEach((r, id) => {
    const P = r.P, np = P.length / 2, LF = P.lift; if (P.covered || P.park || P.rio) return;   /* P.rio: un río con cauce, que pone gfx/rios.js */   /* tramo cubierto de un paso deprimido: va bajo tierra */
    if ((r.fl & 2) && onViaduct(P, r.cls >= 5)) return;   /* las calzadas del viaducto César Gaviria las pone su propio modelo */
    if (r.a === 0) { acc = 0; if (r.fl & 2) { tot = 0; for (let k = 1; k < np; k++) tot += Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]); zA = gz(P[0], P[1]); zB = gz(P[np * 2 - 2], P[np * 2 - 1]); } }
    const water = r.cls === 3 || r.cls === 4, mid = (r.a + r.b) >> 1, mx = P[mid * 2], my = P[mid * 2 + 1], key = keyOf(mx, my), urban = r.urb === undefined ? urbanAt(mx, my) : r.urb;
    const bridge = (r.fl & 2) && !water, ck = water ? null : (r.fl & 8) ? 'dirt' : r.cls === 0 ? ((r.fl & 1) ? 'one' : 'av') : r.cls === 1 ? ((r.fl & 1) ? 'one' : 'main') : r.cls === 2 ? 'res' : r.cls === 5 ? 'foot' : 'srv';
    const layer = water ? 3 : (ck === 'av' || ck === 'main' || ck === 'one') ? 2 : 1, hw = Math.max(r.hw, water ? 1.5 : 1.1), lf = water ? .3 : .06 + hash2(r.ni + .5, r.a + mx * .01) * .03 + (layer === 2 ? .03 : 0);
    /* puntos cada 10 m como mucho: x, y, tangente, distancia desde el origen de la vía, subida de rampa */
    const VK = [], pts = [], FIJO = new Set(), tg = (q, o) => { if (P.puntas && (q === 0 ? P.puntas[0] : q === np - 1 ? P.puntas[1] : null)) { const t = P.puntas[q ? 1 : 0]; o[0] = t[0]; o[1] = t[1]; return; } const q0 = Math.max(0, q - 1), q1 = Math.min(np - 1, q + 1), tx = P[q1 * 2] - P[q0 * 2], ty = P[q1 * 2 + 1] - P[q0 * 2 + 1], l = Math.hypot(tx, ty) || 1; o[0] = tx / l; o[1] = ty / l; }, t0 = [0, 0], t1 = [0, 0]; let d = acc; const acc0 = acc; let maxL = 0;
    for (let k = r.a; k <= r.b; k++) {
      if (k > r.a) { const x0 = P[k * 2 - 2], y0 = P[k * 2 - 1], x1 = P[k * 2], y1 = P[k * 2 + 1], len = Math.hypot(x1 - x0, y1 - y0), m = Math.max(1, Math.ceil(len / (P.sinks || P.sinCalzada && [0, .25, .5, .75, 1].some(f => P.sinCalzada(lerp(x0, x1, f), lerp(y0, y1, f))) ? 2.5 : 10))); tg(k - 1, t0); tg(k, t1);
        const FR = []; for (let q = 1; q <= m; q++) FR.push(q / m); if (P.sinCalzada && m > 1) { const S = f => !!P.sinCalzada(lerp(x0, x1, f), lerp(y0, y1, f)); let s0 = S(0); for (let q = 1; q <= m; q++) { const s1 = S(q / m); if (s0 !== s1) { let a = (q - 1) / m, b = q / m; for (let i = 0; i < 7; i++) { const c = (a + b) / 2; if (S(c) === s0) a = c; else b = c; } const f = s0 ? a : b; if (f > 1e-3 && f < q / m - 1e-3 && f > (q - 1) / m + 1e-3) FR.push(f); } s0 = s1; } FR.sort((a, b) => a - b); }   /* el borde de la calzada que tiende otro módulo: se corta justo ahí */ if (P.cortes && len > .5) { for (const c of P.cortes) if (c > d + .2 && c < d + len - .2) { const f = (c - d) / len; let j = -1; for (let i = 0; i < FR.length - 1; i++) if (Math.abs(FR[i] - f) * len < .6) j = i; if (j >= 0 && !FIJO.has(FR[j])) FR[j] = f; else FR.push(f); FIJO.add(f); } FR.sort((a, b) => a - b); FIJO.clear(); }
        for (const f of FR) { let tx = lerp(t0[0], t1[0], f), ty = lerp(t0[1], t1[1], f); const l = Math.hypot(tx, ty) || 1; pts.push(lerp(x0, x1, f), lerp(y0, y1, f), tx / l, ty / l, d + len * f, lerp(LF[k - 1], LF[k], f)); } d += len;
      } else { tg(k, t0); pts.push(P[k * 2], P[k * 2 + 1], t0[0], t0[1], d, LF[k]); }
      if (LF[k] > maxL) maxL = LF[k]; if (P.nid[k] >= 0) VK.push(P.nid[k], pts.length / 6 - 1);
    }
    acc = d; const n = pts.length / 6;
    /* rampa de un paso deprimido: la calzada baja bajo el terreno */
    let minL = 0; if (P.sinks) for (let q = 0; q < n; q++) { const dep = sinkAt(P, pts[q * 6 + 4]); if (dep > 0) { pts[q * 6 + 5] -= dep; if (-dep < minL) minL = -dep; } }
    /* Ríos y quebradas sin cauce excavado (los que tienen cauce los pone gfx/rios.js): la cinta se tiende sobre el relieve, con el eje en
       el fondo y las orillas hasta 1,2 m más altas (plana a lo ancho, quedaba enterrada en cuanto el terreno se inclinaba) */
    if (water) { const b = buf(key, 3), base = b.pos.length / 3;
      for (let q = 0; q < n; q++) { const x = pts[q * 6], y = pts[q * 6 + 1], lx = -pts[q * 6 + 3] * hw, ly = pts[q * 6 + 2] * hw, zc = gz(x, y), v = pts[q * 6 + 4] / 20;
        b.pos.push(x + lx, Math.min(gz(x + lx, y + ly), zc + 1.2) + lf, -(y + ly), x, zc + lf, -y, x - lx, Math.min(gz(x - lx, y - ly), zc + 1.2) + lf, -(y - ly)); b.uv.push(0, v, .5, v, 1, v); }
      for (let q = 0; q < n - 1; q++) { if (dFoso((pts[q * 6] + pts[q * 6 + 6]) / 2, (pts[q * 6 + 1] + pts[q * 6 + 7]) / 2) < 4.5 + (pts[q * 6 + 10] - pts[q * 6 + 4]) / 2 || (P.sinAgua && P.sinAgua((pts[q * 6] + pts[q * 6 + 6]) / 2, (pts[q * 6 + 1] + pts[q * 6 + 7]) / 2))) continue;   /* bajo el foso de la vía va en tubo; sinAgua: el tramo que tiende otro módulo */
        const a = base + q * 3; b.idx.push(a, a + 1, a + 4, a, a + 4, a + 3, a + 1, a + 2, a + 5, a + 1, a + 5, a + 4); } return; }
    /* por punto: distancia al cruce más cercano; si cae en el corredor de la vía (se corta); de qué lado queda la vía */
    const jd = new Float32Array(n), jn = new Uint8Array(n), cerca = new Uint8Array(n), cut = new Uint8Array(n), rs = new Int8Array(n);
    for (let q = 0; q < n; q++) { const x = pts[q * 6], y = pts[q * 6 + 1]; jd[q] = juncNear(x, y); if (juncNear.j && (juncNear.j.nuevo || juncNear.j.menor)) { jn[q] = 1; if (jd[q] < 45) cerca[q] = 1; jd[q] = 99; } else if (jd[q] < 45) cerca[q] = 1;
      if (bridge && pts[q * 6 + 5] > 2 && enTablero(x, y, lerp(zA, zB, tot ? pts[q * 6 + 4] / tot : 0) + .35 + pts[q * 6 + 5])) { cut[q] = 2; continue; }
      if (!W.gm[clamp((y / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((x / CELL) | 0, 0, W.lx - 1)]) continue; const high = bridge || pts[q * 6 + 5] > 1.5;
      if (!high && enTrinchera(x, y)) { cut[q] = 2; continue; }   /* la calle no baja a la trinchera de la vía: se corta en su borde (2: tampoco se dibuja el tramo que llega hasta ese punto) */
      /* encima de un túnel, junto a la boca, basta con que el eje o un borde empiece a caer hacia la trinchera: si no, la calzada entra en la bóveda */
      if (!high) { const nt = nearest(x, y, hw + 9); if (nt && nt.tun) { const lx = -pts[q * 6 + 3] * hw, ly = pts[q * 6 + 2] * hw; if (Math.max(rebajeVia(x, y), rebajeVia(x + lx, y + ly), rebajeVia(x - lx, y - ly)) > .5) { cut[q] = 2; continue; } } }
      const nr = nearest(x, y, hw + CLR + 3); if (!nr) continue; const yw = T.YAW[nr.i], par = Math.abs(pts[q * 6 + 2] * Math.sin(yw) + pts[q * 6 + 3] * Math.cos(yw)) > .8;
      if (!high && T.FOSO[nr.i] && dFoso(x, y) < hw + (par ? 3.5 : 3.95)) { cut[q] = 2; continue; }   /* el foso de la vía: nada llega hasta su muro (ni la calzada ni su andén se descuelgan dentro) */
      if (!atGrade(nr.i)) continue;
      if (par) { if (nr.d < hw + 2.7) cut[q] = 1; rs[q] = (T.X[nr.i] - x) * -pts[q * 6 + 3] + (T.Y[nr.i] - y) * pts[q * 6 + 2] > 0 ? 1 : -1; } else if (!high && nr.d < 3.8 && !T.keepRoad.has(id)) cut[q] = 1; }
    /* La calzada es un plano entre cada dos puntos y el terreno tiene quiebros en medio (bordes de triángulo, el talud de la vía):
       donde el terreno asomaría sobre el asfalto, ese tramo sube lo justo para taparlo. */
    const dq = new Float32Array(n); let dqMax = 0; const zA0 = zA, zB0 = zB, tot0 = tot;
    if (!bridge && !P.sinks) { const el = new Float32Array(n), er = new Float32Array(n), pk = new Float32Array(n);
      for (let q = 0; q < n; q++) { const x = pts[q * 6], y = pts[q * 6 + 1], lx = -pts[q * 6 + 3] * hw, ly = pts[q * 6 + 2] * hw; el[q] = gz(x + lx, y + ly); er[q] = gz(x - lx, y - ly); }
      for (let q = 0; q < n - 1; q++) { const L = Math.min(pts[q * 6 + 5], pts[q * 6 + 11]); if (L > 1.3) continue; const o0 = q * 6, o1 = o0 + 6; let p = 0;
        /* la cinta son dos triángulos, con la diagonal de la izquierda de este punto a la derecha del siguiente: se mide contra ellos, y más fino donde asoma algo */
        const mira = pa => { for (let a = 0; a <= 1; a += pa) { const x = lerp(pts[o0], pts[o1], a), y = lerp(pts[o0 + 1], pts[o1 + 1], a), lx = -lerp(pts[o0 + 3], pts[o1 + 3], a) * hw, ly = lerp(pts[o0 + 2], pts[o1 + 2], a) * hw;
          for (let b = -1; b <= 1; b += pa * 2) { const u = (1 - b) / 2, zc = u >= a ? el[q] + u * (er[q] - el[q]) + a * (er[q + 1] - er[q]) : el[q] + a * (el[q + 1] - el[q]) + u * (er[q + 1] - el[q + 1]), d = GD.z(x + lx * b, y + ly * b) - zc; if (d > p) p = d; } } };
        { const m = hw + 1, X0 = pts[o0], X1 = pts[o1], Y0 = pts[o0 + 1], Y1 = pts[o1 + 1]; GD.zona(Math.min(X0, X1) - m, Math.min(Y0, Y1) - m, Math.max(X0, X1) + m, Math.max(Y0, Y1) + m); }
        mira(.25); if (p > .03) mira(.0625);
        pk[q] = clamp(p - Math.max(0, L), 0, 1.8); }
      for (let q = 0; q < n; q++) dq[q] = Math.max(q > 0 ? pk[q - 1] : 0, q < n - 1 ? pk[q] : 0);
      /* sobre un falso túnel con poca tierra encima, la calzada libra la bóveda (7,7 m sobre el carril) con un lomo suave */
      { const tn = new Float32Array(n); let any = false;
        for (let q = 0; q < n; q++) { const x = pts[q * 6], y = pts[q * 6 + 1]; if (!W.gm[clamp((y / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((x / CELL) | 0, 0, W.lx - 1)]) continue; const nt = nearest(x, y, hw + 5.5); if (!nt || !nt.tun) continue; const need = nt.z + 7.7 - (Math.min(el[q], er[q], gz(x, y)) + lf + pts[q * 6 + 5]); if (need > 0) { tn[q] = Math.min(need, 3.2); any = true; } }
        if (any) { for (let pass = 0; pass < 6; pass++) for (let q = 0; q < n; q++) { const v = .78 * Math.max(q > 0 ? tn[q - 1] : 0, q < n - 1 ? tn[q + 1] : 0); if (v > tn[q]) tn[q] = v; } for (let q = 0; q < n; q++) dq[q] += tn[q]; } }
      for (let k = 0; k < VK.length; k += 2) { const v = dq[VK[k + 1]]; if (v > (DQN.get(VK[k]) || 0)) DQN.set(VK[k], v); } }
    /* el tablero de un puente va .35 sobre sus extremos: la calle que llega sube eso mismo, y no queda bordillo en la junta */
    if (bridge) for (const k of [0, np - 1]) if (k >= r.a && k <= r.b && P.nid[k] >= 0 && (DQN.get(P.nid[k]) || 0) < .28) DQN.set(P.nid[k], .28);
    VUELTA.push(() => { const alza = k => bridge && P.nid[k] >= 0 ? Math.max(0, (DQN.get(P.nid[k]) || 0) - .28) : 0, alA = alza(0), alB = alza(np - 1);
    /* todas las calles llegan al nudo a la misma altura, y de ahí la subida se reparte en rampa suave (8 %) */
    if (!bridge && !P.sinks) { for (let k = 0; k < VK.length; k += 2) dq[VK[k + 1]] = Math.max(dq[VK[k + 1]], DQN.get(VK[k]) || 0);
      for (let q = 1; q < n; q++) dq[q] = Math.max(dq[q], dq[q - 1] - .08 * (pts[q * 6 + 4] - pts[q * 6 - 2])); for (let q = n - 2; q >= 0; q--) dq[q] = Math.max(dq[q], dq[q + 1] - .08 * (pts[q * 6 + 10] - pts[q * 6 + 4]));
      for (let q = 0; q < n; q++) if (dq[q] > dqMax) dqMax = dq[q];
      if (dqMax > .04) { const dd = new Float32Array(n); for (let q = 0; q < n; q++) dd[q] = pts[q * 6 + 4] - acc0; r.dq = { d: dd, v: dq }; } }
    const mete = P.sinCalzada ? Uint8Array.from({ length: n }, (_, q) => (P.sinCalzada(pts[q * 6], pts[q * 6 + 1]) ? 1 : 0)) : null;   /* la punta que se mete bajo la calzada de otro módulo va 6 cm más baja: no pelea con ella */
    const zAt = (q, o) => { const x = pts[q * 6], y = pts[q * 6 + 1], L = pts[q * 6 + 5] - (mete && mete[q] && Math.abs(o) <= hw + .01 ? .06 : 0), ex = x - pts[q * 6 + 3] * o, ey = y + pts[q * 6 + 2] * o;
      if (bridge) return Math.max(gz(ex, ey) + lf, lerp(zA0, zB0, tot0 ? pts[q * 6 + 4] / tot0 : 0) + lerp(alA, alB, tot0 ? pts[q * 6 + 4] / tot0 : 0) + .35 + L); return lerp(gz(ex, ey), gz(x, y), Math.min(1, Math.abs(L))) + L + lf + dq[q]; };
    /* cinta entre dos desvíos laterales (izquierda > 0); cambia de textura por tramos sin compartir vértices en el cambio */
    const strip = (b, oL, oR, dzL, dzR, uOf, vs, skip) => { let prev = -1;
      const pair = (q, uv) => { const x = pts[q * 6], y = pts[q * 6 + 1], lx = -pts[q * 6 + 3], ly = pts[q * 6 + 2], v = pts[q * 6 + 4] / vs; b.pos.push(x + lx * oL, zAt(q, oL) + dzL(q), -(y + ly * oL), x + lx * oR, zAt(q, oR) + dzR(q), -(y + ly * oR)); b.uv.push(uv[0], v, uv[1], v); };
      for (let q = 0; q < n - 1; q++) { if (skip(q)) { prev = -1; continue; } const uv = uOf(q); if (uv[0] !== prev) { pair(q, uv); prev = uv[0]; } pair(q + 1, uv); const a = b.pos.length / 3 - 4; b.idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } };
    const EV = P.cruces || null, medio = q => (pts[q * 6 + 4] + pts[q * 6 + 10]) / 2;
    const zero = () => 0, own = P.uOwn || UC(ck), isCut = q => (cut[q] && cut[q + 1]) || cut[q] === 2 || cut[q + 1] === 2, anyCut = cut.some(v => v);
    const plain = ck === 'av' || ck === 'main' || ck === 'one' ? PLAINA : PLAIN;   /* junto al cruce, sin marcas: asfalto en las vías principales, concreto en las de barrio */
    { const SC0 = P.sinCalzada, SC = SC0;   /* la calzada de este tramo la tiende otro módulo con su propia sección (circunvalar.js) */
      strip(buf(key, layer), hw, -hw, zero, zero, q => (jd[q] < 2.6 || jd[q + 1] < 2.6 || (EV && EV.liso(medio(q))) ? plain : own), 12, EV || SC ? q => isCut(q) || (EV && EV.topa(medio(q))) || (SC && SC(pts[q * 6], pts[q * 6 + 1]) && SC(pts[q * 6 + 6], pts[q * 6 + 7])) : isCut); }
    /* andenes: uno por lado, levantados sobre su bordillo y rebajados al llegar al cruce; ninguno del lado de la vía */
    if (r.cls <= 2 && !bridge && urban && !(r.fl & 8) && maxL < .3) { const kerb = true, b = buf(key, 0), rise = q => .04 + .13 * (EV && EV.baja(pts[q * 6 + 4]) ? 0 : jd[q] <= .5 ? 0 : jd[q] >= 3.5 ? 1 : (jd[q] - .5) / 3);
      for (const sd of [1, -1]) { const ov = new Int8Array(n).fill(-1);   /* cerca de un cruce: ¿pisa este tramo de andén la calzada de otra calle? */
        const over = q => { if (ov[q] < 0) { ov[q] = 0; if (cerca[q] || cerca[q + 1]) { let tx = pts[q * 6 + 2] + pts[q * 6 + 8], ty = pts[q * 6 + 3] + pts[q * 6 + 9]; const l = Math.hypot(tx, ty) || 1, o = sd * (hw + .95); tx /= l; ty /= l; const ax = (pts[q * 6] + pts[q * 6 + 6]) / 2 - ty * o, ay = (pts[q * 6 + 1] + pts[q * 6 + 7]) / 2 + tx * o; ov[q] = inRoad(ax, ay) || (W.pisa && W.pisa(ax, ay)) ? 1 : 0;   /* W.pisa: la calzada ancha de un módulo, que inRoad no conoce */ } } return ov[q] === 1; };
        const SA = r.P.sinAnden, SS = r.P.sinAndenSeg, sk = q => isCut(q) || (EV && EV.esquina(medio(q), sd)) || (jd[q] < .3 && jd[q + 1] < .3) || rs[q] === sd || rs[q + 1] === sd || pts[q * 6 + 5] < -.1 || pts[q * 6 + 11] < -.1 || over(q) || (SA && SA(pts[q * 6], pts[q * 6 + 1])) || (SS && SS(pts[q * 6], pts[q * 6 + 1], pts[q * 6 + 6], pts[q * 6 + 7]));   /* SA: ramales entre muros (glorieta.js); SS: lo mismo mirando el tramo entero (carrera8.js) */
        strip(b, sd * (hw + (sd > 0 ? 1.9 : 0)), sd * (hw + (sd > 0 ? 0 : 1.9)), rise, rise, () => (sd > 0 ? [WALK[1], WALK[0]] : WALK), 12, sk);
        if (kerb) strip(b, sd * hw, sd * hw, sd > 0 ? rise : zero, sd > 0 ? zero : rise, () => [WALK[0], WALK[0] + .004], 12, sk); } }
    if (EV && r.cls <= 2 && urban && hw >= 2.4 && maxL < .3 && !bridge) for (const c of EV.cebras) { if (c.s < acc0 || c.s >= pts[(n - 1) * 6 + 4]) continue; let q = 0; while (q < n - 2 && pts[q * 6 + 10] < c.s) q++; const f = clamp((c.s - pts[q * 6 + 4]) / (pts[q * 6 + 10] - pts[q * 6 + 4] || 1), 0, 1), cx = lerp(pts[q * 6], pts[q * 6 + 6], f), cy = lerp(pts[q * 6 + 1], pts[q * 6 + 7], f); if (cut[q] || cut[q + 1] || (P.sinAnden && P.sinAnden(cx, cy)) || (P.sinCalzada && P.sinCalzada(cx, cy))) continue;
      const b = buf(key, 6), o = b.pos.length / 3, w = hw - .25; let tx = pts[q * 6 + 6] - pts[q * 6], ty = pts[q * 6 + 7] - pts[q * 6 + 1]; const l = Math.hypot(tx, ty) || 1, dz = lf + lerp(dq[q], dq[q + 1], f) + lerp(pts[q * 6 + 5], pts[q * 6 + 11], f) + .03; tx /= l; ty /= l;
      for (const [a, s2] of [[-1.5, 1], [-1.5, -1], [1.5, -1], [1.5, 1]]) { const px = cx + tx * a - ty * w * s2, py = cy + ty * a + tx * w * s2; b.pos.push(px, gz(px, py) + dz, -py); b.uv.push(s2 > 0 ? 0 : w * 2, a > 0 ? 1 : 0); } b.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    /* cebras: donde la calle entra a un cruce con una vía principal */
    if (r.cls <= 2 && urban && hw >= 2.4 && maxL < .3 && !bridge) for (let q = 0; q < n - 1; q++) { if ((jd[q] >= 2.8) === (jd[q + 1] >= 2.8) || cut[q] || cut[q + 1] || (r.P.sinAnden && r.P.sinAnden(pts[q * 6], pts[q * 6 + 1]))) continue; const e = jd[q] >= 2.8 ? q : q + 1; juncNear(pts[e * 6], pts[e * 6 + 1]); const J = juncNear.j; if (!J || (J.cls > 1 && J.arms < 4) || J.lift > .3) continue;
      const b = buf(key, 6), x = pts[e * 6], y = pts[e * 6 + 1], tx = pts[e * 6 + 2], ty = pts[e * 6 + 3], w = hw - .25, o = b.pos.length / 3, sgn = e === q ? -1 : 1, cx = x + tx * sgn * .2, cy = y + ty * sgn * .2;
      for (const [a, s2] of [[-1.5, 1], [-1.5, -1], [1.5, -1], [1.5, 1]]) { const px = cx + tx * a - ty * w * s2, py = cy + ty * a + tx * w * s2; b.pos.push(px, gz(px, py) + lf + .02, -py); b.uv.push((s2 > 0 ? 0 : w * 2) / 1.0, a > 0 ? 1 : 0); } b.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    /* trinchera de un paso deprimido: muros con su pretil, solera y la máscara que abre el terreno encima */
    if (minL < -.05) {
      const b = buf(key, 4), hb = buf(key, 7), Wt = hw + .45, TW = .35, ST = [];
      const Qd = (p0, p1, p2, p3, to) => { const t = to || b, o = t.pos.length / 3; for (const p of [p0, p1, p2, p3]) t.pos.push(p[0], p[2], -p[1]); t.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      for (let q = 0; q < n; q++) { const x = pts[q * 6], y = pts[q * 6 + 1], lx = -pts[q * 6 + 3], ly = pts[q * 6 + 2], dep = Math.max(0, -pts[q * 6 + 5]), par = Math.min(.9, dep * 1.3) + .12, ml = .02 + Math.min(.55, dep * .9), st = { dep, c: [x, y, gz(x, y) + ml], sd: [] };
        for (const sg of [1, -1]) { const ix = x + lx * Wt * sg, iy = y + ly * Wt * sg, ox = x + lx * (Wt + TW) * sg, oy = y + ly * (Wt + TW) * sg, gi = gz(ix, iy), go = gz(ox, oy); st.sd.push({ ix, iy, ox, oy, go, top: Math.max(gi, go) + par, zf: zAt(q, Wt * sg) - lf, zm: gi + ml }); }
        ST.push(st); }
      for (let q = 0; q < n - 1; q++) { const a = ST[q], c = ST[q + 1]; if ((a.dep <= 0 && c.dep <= 0) || (anyCut && isCut(q))) continue;
        for (let e = 0; e < 2; e++) { const A = a.sd[e], C = c.sd[e];
          Qd([A.ix, A.iy, A.zf - .3], [C.ix, C.iy, C.zf - .3], [C.ix, C.iy, C.top], [A.ix, A.iy, A.top]);
          Qd([A.ix, A.iy, A.top], [C.ix, C.iy, C.top], [C.ox, C.oy, C.top], [A.ox, A.oy, A.top]);
          Qd([A.ox, A.oy, A.top], [C.ox, C.oy, C.top], [C.ox, C.oy, C.go - .3], [A.ox, A.oy, A.go - .3]);
          Qd([A.ix, A.iy, A.zm], [C.ix, C.iy, C.zm], c.c, a.c, hb); }
        Qd([a.sd[0].ix, a.sd[0].iy, a.sd[0].zf - .12], [a.sd[1].ix, a.sd[1].iy, a.sd[1].zf - .12], [c.sd[1].ix, c.sd[1].iy, c.sd[1].zf - .12], [c.sd[0].ix, c.sd[0].iy, c.sd[0].zf - .12]); }
      /* donde la trinchera sigue en otra vía de distinto ancho, un muro de través bajo tierra cierra el escalón */
      for (const q of [0, n - 1]) { const st = ST[q]; if (st.dep < .05) continue; const lx = -pts[q * 6 + 3], ly = pts[q * 6 + 2];
        for (let e = 0; e < 2; e++) { const A = st.sd[e], sg = e ? -1 : 1, fx = A.ix + lx * 3.6 * sg, fy = A.iy + ly * 3.6 * sg; Qd([A.ix, A.iy, A.zf - .3], [fx, fy, A.zf - .3], [fx, fy, gz(fx, fy) - .02], [A.ix, A.iy, A.top - .1]); } }
    }
    /* puentes y rampas: canto del tablero, pretiles, muros de acompañamiento y pilas */
    if (bridge || maxL > .5) {
      const b = buf(key, 4), half = hw + .35, R = [], PH = P.pret === undefined ? .95 : P.pret;   /* pretil: macizo de 95 cm, o el bordillo que pida un puente con baranda propia (puentesferro.js) */
      for (let q = 0; q < n; q++) { const x = pts[q * 6], y = pts[q * 6 + 1], lx = -pts[q * 6 + 3] * half, ly = pts[q * 6 + 2] * half, zg = gz(x, y), zc = zAt(q, 0); R.push([x + lx, y + ly, x - lx, y - ly, zc, zc - zg, pts[q * 6 + 4], x, y, zg]); }
      const Q = (a, b2, c, d2) => { const o = b.pos.length / 3; for (const p of [a, b2, c, d2]) b.pos.push(p[0], p[2], -p[1]); b.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      for (let q = 0; q < n - 1; q++) { const a = R[q], c = R[q + 1]; if ((a[5] < .7 && c[5] < .7) || (anyCut && isCut(q))) continue; const span = bridge && (a[5] > 2.2 || c[5] > 2.2), la = span ? a[4] - 1.05 : a[9] - .4, lc2 = span ? c[4] - 1.05 : c[9] - .4;
        for (const s of [0, 2]) { if (!bridge && W.sinPretil && W.sinPretil((a[s] + c[s]) / 2, (a[s + 1] + c[s + 1]) / 2)) continue;   /* ese costado lo resuelve otro (el parque de la Paz: andén y talud) */
          Q([a[s], a[s + 1], la], [c[s], c[s + 1], lc2], [c[s], c[s + 1], c[4] + PH], [a[s], a[s + 1], a[4] + PH]); }
        if (span) Q([a[0], a[1], la], [a[2], a[3], la], [c[2], c[3], lc2], [c[0], c[1], lc2]); }
      /* pasarela peatonal: escalera en cada extremo, bajando hacia fuera */
      if (bridge && r.cls === 5 && maxL > 3 && !P.noStair) for (const [q, sg, on] of [[0, -1, r.a === 0], [n - 1, 1, r.b === np - 1]]) { if (!on) continue; const a = R[q], tx = pts[q * 6 + 2] * sg, ty = pts[q * 6 + 3] * sg, D = a[5] * 1.75, fx = a[7] + tx * D, fy = a[8] + ty * D, zf = gz(fx, fy) + .1, w = hw + .35, lx = -ty * w, ly = tx * w;
        Q([a[7] + lx, a[8] + ly, a[4]], [a[7] - lx, a[8] - ly, a[4]], [fx - lx, fy - ly, zf], [fx + lx, fy + ly, zf]); for (const s of [1, -1]) Q([a[7] + lx * s, a[8] + ly * s, a[9] - .4], [fx + lx * s, fy + ly * s, zf - .4], [fx + lx * s, fy + ly * s, zf + .95], [a[7] + lx * s, a[8] + ly * s, a[4] + .95]); }
      /* puente colgante: dos pórticos y los cables con sus péndolas */
      if (bridge && P.struct === 1 && r.a === 0) { const e0 = [P[0], P[1]], e1 = [P[np * 2 - 2], P[np * 2 - 1]], dx = e1[0] - e0[0], dy = e1[1] - e0[1], L = Math.hypot(dx, dy) || 1, tx = dx / L, ty = dy / L, w = hw + .5, z0 = zA0 + .35 + LF[0], z1 = zB0 + .35 + LF[np - 1], TH = Math.max(5, L * .12);
        for (const s of [1, -1]) { const ox = -ty * w * s, oy = tx * w * s; for (const [e, zz] of [[e0, z0], [e1, z1]]) Q([e[0] + ox - tx * .25, e[1] + oy - ty * .25, gz(e[0], e[1]) - 1], [e[0] + ox + tx * .25, e[1] + oy + ty * .25, gz(e[0], e[1]) - 1], [e[0] + ox + tx * .25, e[1] + oy + ty * .25, zz + TH], [e[0] + ox - tx * .25, e[1] + oy - ty * .25, zz + TH]);
          const NS = Math.max(6, Math.round(L / 5)); let px = 0, py = 0, pz = 0; for (let k = 0; k <= NS; k++) { const f = k / NS, x = e0[0] + dx * f + ox, y = e0[1] + dy * f + oy, zd = lerp(z0, z1, f), zc = zd + 1 + (TH - 1) * (2 * f - 1) * (2 * f - 1); if (k) SUSP.push(px, pz, -py, x, zc, -y); if (k && k < NS) SUSP.push(x, zc, -y, x, zd + .9, -y); px = x; py = y; pz = zc; } } }
      if (bridge && !P.noPier) { let lastP = -99; for (let q = 1; q < n - 1; q++) { const a = R[q]; if (a[5] < 3.6 || a[6] - lastP < 22) continue; const nr = nearest(a[7], a[8], 7); if (nr && (!nr.tun || T.FOSO[nr.i])) continue;   /* ni junto a la vía ni sobre la losa del cajón */ const rd = nearRoad(a[7], a[8], 6, 12); if (rd && rd.d > .5 && rd.d < rd.hw + 1.5 && !(rd.d < .5)) { /* hay otra calzada debajo: la pila se salta */ continue; } lastP = a[6];
        const tx = pts[q * 6 + 2], ty = pts[q * 6 + 3], w = Math.min(hw * .8, 3.2), t2 = .6, c4 = [[a[7] - ty * w - tx * t2, a[8] + tx * w - ty * t2], [a[7] + ty * w - tx * t2, a[8] - tx * w - ty * t2], [a[7] + ty * w + tx * t2, a[8] - tx * w + ty * t2], [a[7] - ty * w + tx * t2, a[8] + tx * w + ty * t2]];
        for (let e = 0; e < 4; e++) { const p = c4[e], p2 = c4[(e + 1) % 4]; Q([p[0], p[1], a[9] - 1.5], [p2[0], p2[1], a[9] - 1.5], [p2[0], p2[1], a[4] - 1.05], [p[0], p[1], a[4] - 1.05]); } } }
    }
    });
  });
  for (const f of VUELTA) f();
  /* bocas de los pasos deprimidos: el muro frontal bajo la calzada de arriba, con su pretil, y el vano oscuro */
  const DARK = { pos: [], idx: [] };
  for (const pt of W.portals || []) { const b = buf(keyOf(pt.x, pt.y), 4), nx = -pt.ty, ny = pt.tx, Wo = pt.hw + .8, zg = gz(pt.x, pt.y), zf = zg - pt.D, top = Math.max(zg, gz(pt.x + nx * Wo, pt.y + ny * Wo), gz(pt.x - nx * Wo, pt.y - ny * Wo)) + .9;
    const at = (o, t, z) => [pt.x + nx * o + pt.tx * t, z, -(pt.y + ny * o + pt.ty * t)], Q4 = (t, a, c, d, e) => { const o = t.pos.length / 3; for (const p of [a, c, d, e]) t.pos.push(p[0], p[1], p[2]); t.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    Q4(b, at(Wo, 0, zf - .3), at(-Wo, 0, zf - .3), at(-Wo, 0, top), at(Wo, 0, top)); Q4(b, at(Wo, 0, top), at(-Wo, 0, top), at(-Wo, -.5, top), at(Wo, -.5, top)); Q4(b, at(Wo, -.5, top), at(-Wo, -.5, top), at(-Wo, -.5, zg - .3), at(Wo, -.5, zg - .3));
    const w = pt.hw - .05; Q4(DARK, at(w, .07, zf + .02), at(-w, .07, zf + .02), at(-w, .07, zg - .75), at(w, .07, zg - .75)); }
  /* cruces: una losa de asfalto liso que tapa los empalmes y, en ciudad, la corona de andén alrededor */
  tiendeCruces({ buf, keyOf, dqn: DQN, PLAIN, PLAINA, WALK, dFoso, hayFoso: !!T.foso });
  for (const J of W.junc) { if (J.nuevo || J.menor) continue; const nr = W.gm[clamp((J.y / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((J.x / CELL) | 0, 0, W.lx - 1)] ? nearest(J.x, J.y, J.r + 3.5) : null; if (nr && atGrade(nr.i)) continue;
    /* junto al foso de la vía, losa y corona se recortan en su muro en vez de descolgarse dentro */
    const fos = T.foso ? dFoso(J.x, J.y) : 99; if (fos < 4.3) continue; const saca = fos > J.r + 7.2 ? null : p => { for (let it = 0; it < 10 && dFoso(p[0], p[1]) < 3.95; it++) { p[0] = lerp(p[0], J.x, .18); p[1] = lerp(p[1], J.y, .18); } return p; };
    const key = keyOf(J.x, J.y), b = buf(key, 5), R1 = J.r + 1.1, NS = 14, o = b.pos.length / 3, zc = gz(J.x, J.y), zOf = (x, y) => (J.lift > .5 || J.plano ? zc : gz(x, y)) + J.lift + .1 + (J.lift > -1 && J.lift < .5 ? DQN.get(J.nid) || 0 : 0);   /* J.plano: cruce al pie de un muro (nudo.js): el disco no trepa por él */
    const PJ = J.cls <= 1 ? PLAINA : PLAIN; b.pos.push(J.x, zOf(J.x, J.y), -J.y); b.uv.push((PJ[0] + PJ[1]) / 2, J.y / 12);
    for (let k = 0; k < NS; k++) { const a = k / NS * Math.PI * 2, p = [J.x + Math.cos(a) * R1, J.y + Math.sin(a) * R1]; if (saca) saca(p); const x = p[0], y = p[1]; b.pos.push(x, zOf(x, y), -y); b.uv.push(lerp(PJ[0], PJ[1], .5 + Math.cos(a) * .5), y / 12); }
    for (let k = 0; k < NS; k++) b.idx.push(o, o + 1 + k, o + 1 + (k + 1) % NS);
    if (J.lift < .3 && !J.sinAnden && urbanAt(J.x, J.y)) { const w = buf(key, 0), o2 = w.pos.length / 3, R2 = J.r + 3.1; for (let k = 0; k < NS; k++) { const a = k / NS * Math.PI * 2; for (const [R, u] of [[R1 - .4, WALK[0]], [R2, WALK[1]]]) { const p = [J.x + Math.cos(a) * R, J.y + Math.sin(a) * R]; if (saca) saca(p); const x = p[0], y = p[1]; w.pos.push(x, gz(x, y) + .045, -y); w.uv.push(u, k * .2); } }
      for (let k = 0; k < NS; k++) { const a = o2 + k * 2, c = o2 + ((k + 1) % NS) * 2; w.idx.push(a, a + 1, c + 1, a, c + 1, c); } } }
  if (SUSP.length) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(SUSP, 3)); const ln = hilos(ge, new THREE.LineBasicMaterial({ color: 0x2c3036 })); ln.frustumCulled = false; group.add(ln); }
  const mBridge = new THREE.MeshStandardMaterial({ color: 0xb9b5aa, roughness: .9, metalness: 0, flatShading: true, side: THREE.DoubleSide, envMapIntensity: .3 });
  /* la trinchera se abre sin tocar la malla del relieve: tras pintar el terreno, una máscara marca los píxeles donde se ve su hueco
     y otra pasada borra allí la profundidad, de modo que lo que hay bajo tierra (calzada, muros) queda a la vista */
  const mHole = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const mDig = new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(.03, .03, .032, 1.0); gl_FragDepth = .9999999; }', side: THREE.DoubleSide, depthFunc: THREE.AlwaysDepth, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.ZeroStencilOp });
  if (DARK.idx.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(DARK.pos, 3)); g.setIndex(DARK.idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x07080a, side: THREE.DoubleSide })); m.matrixAutoUpdate = false; m.frustumCulled = false; group.add(m); }
  for (const [k, b] of LAY) { const layer = k % 8, g = new THREE.BufferGeometry(); if (!b.idx.length) continue; g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); if (layer !== 4 && layer !== 7) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    if (layer === 7) { g.setIndex(b.idx); g.computeBoundingSphere(); for (const [mt, ro] of [[mHole, -7], [mDig, -6]]) { const m = new THREE.Mesh(g, mt); m.matrixAutoUpdate = false; m.renderOrder = ro; group.add(m); } continue; }
    g.setIndex(b.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.idx, 1) : new THREE.Uint16BufferAttribute(b.idx, 1));
    /* el agua no es de sombreado plano como las calzadas (lleva mapa de normales): sin normales propias salía negra */
    if (layer === 3) { const nr = new Float32Array(b.pos.length); for (let q = 1; q < nr.length; q += 3) nr[q] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); }
    const m = new THREE.Mesh(free(g, layer !== 3), layer === 4 ? mBridge : layer === 3 ? mWater : mats[layer]); m.receiveShadow = true; m.castShadow = layer === 4; m.matrixAutoUpdate = false; m.renderOrder = layer === 3 ? 1 : layer === 4 ? 0 : 2 + layer; group.add(m); }
}

/* ───────── zonas: parques, canchas, plazas, parqueaderos ───────── */
function zoneMats() {
  const grass = (base, stripe) => canvasTex(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); if (stripe) { c.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 32, h); } speckle(c, 0, 0, w, h, 5000, ['rgba(30,60,20,.2)', 'rgba(150,180,90,.16)', 'rgba(90,120,50,.2)', 'rgba(170,160,100,.08)'], 1, 4); }, true);
  const pitch = canvasTex(1024, 640, (c, w, h) => { c.fillStyle = '#3f7a35'; c.fillRect(0, 0, w, h); for (let k = 0; k < 10; k++) { c.fillStyle = k % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.05)'; c.fillRect(k * w / 10, 0, w / 10, h); } speckle(c, 0, 0, w, h, 9000, ['rgba(20,50,16,.18)', 'rgba(150,180,90,.14)', 'rgba(150,130,80,.1)'], 1, 4);
    c.strokeStyle = 'rgba(245,245,240,.92)'; c.lineWidth = 5; const mx = 40, my = 34; c.strokeRect(mx, my, w - 2 * mx, h - 2 * my); c.beginPath(); c.moveTo(w / 2, my); c.lineTo(w / 2, h - my); c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, 78, 0, 7); c.stroke();
    for (const s of [0, 1]) { const x = s ? w - mx : mx, dir = s ? -1 : 1; c.strokeRect(Math.min(x, x + dir * 140), h / 2 - 172, 140, 344); c.strokeRect(Math.min(x, x + dir * 48), h / 2 - 78, 48, 156); c.beginPath(); c.arc(x + dir * 94, h / 2, 78, s ? Math.PI * .7 : -Math.PI * .3, s ? Math.PI * 1.3 : Math.PI * .3); c.stroke(); c.fillStyle = '#f4f4ee'; c.fillRect(x - 3, h / 2 - 31, 6, 62); } });
  const court = canvasTex(512, 320, (c, w, h) => { c.fillStyle = '#4c7f62'; c.fillRect(0, 0, w, h); c.fillStyle = '#b5553f'; c.fillRect(28, 24, w - 56, h - 48); speckle(c, 0, 0, w, h, 2500, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.07)'], 1, 4);
    c.strokeStyle = 'rgba(245,245,240,.9)'; c.lineWidth = 4; c.strokeRect(28, 24, w - 56, h - 48); c.beginPath(); c.moveTo(w / 2, 24); c.lineTo(w / 2, h - 24); c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, 36, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(250,220,90,.9)'; for (const s of [0, 1]) { const x = s ? w - 28 : 28; c.beginPath(); c.arc(x, h / 2, 96, s ? Math.PI / 2 : -Math.PI / 2, s ? Math.PI * 1.5 : Math.PI / 2); c.stroke(); c.strokeRect(s ? x - 60 : x, h / 2 - 38, 60, 76); } });
  const tennis = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#3f7d5a'; c.fillRect(0, 0, w, h); c.fillStyle = '#b9603f'; c.fillRect(56, 32, w - 112, h - 64); speckle(c, 0, 0, w, h, 2000, ['rgba(0,0,0,.07)', 'rgba(255,255,255,.06)'], 1, 4); c.strokeStyle = 'rgba(248,248,244,.94)'; c.lineWidth = 4; c.strokeRect(56, 32, w - 112, h - 64); c.strokeRect(56, 56, w - 112, h - 112); c.beginPath(); c.moveTo(w / 2, 26); c.lineTo(w / 2, h - 26); c.moveTo(150, 56); c.lineTo(150, h - 56); c.moveTo(w - 150, 56); c.lineTo(w - 150, h - 56); c.moveTo(150, h / 2); c.lineTo(w - 150, h / 2); c.stroke(); });
  const sand = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#c7b189'; c.fillRect(0, 0, w, h); speckle(c, 0, 0, w, h, 4000, ['rgba(120,100,70,.18)', 'rgba(240,226,190,.2)'], 1, 4); }, true);
  const plaza = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#b9b2a4'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = (x + y) % 2 ? 'rgba(160,120,96,.35)' : 'rgba(255,255,255,.08)'; c.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } speckle(c, 0, 0, w, h, 2500, ['rgba(60,56,50,.14)', 'rgba(240,236,226,.16)'], 1, 4); c.strokeStyle = 'rgba(70,64,58,.35)'; c.lineWidth = 1; for (let k = 0; k <= 8; k++) { c.beginPath(); c.moveTo(k * 32, 0); c.lineTo(k * 32, h); c.moveTo(0, k * 32); c.lineTo(w, k * 32); c.stroke(); } }, true);
  const parking = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#4b4b4d'; c.fillRect(0, 0, w, h); speckle(c, 0, 0, w, h, 5000, ['rgba(20,20,22,.2)', 'rgba(150,150,150,.1)'], 1, 4); c.fillStyle = 'rgba(236,234,226,.85)'; for (let x = 0; x < w; x += w / 4) { c.fillRect(x, 0, 4, h * .3); c.fillRect(x, h * .7, 4, h * .3); } c.fillRect(0, h * .3 - 2, w, 4); c.fillRect(0, h * .7 - 2, w, 4); c.fillStyle = 'rgba(20,20,20,.25)'; for (let x = w / 8; x < w; x += w / 4) { c.fillRect(x - 6, h * .08, 12, 30); c.fillRect(x - 6, h * .82, 12, 30); } }, true);
  const graves = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#5d8a48'; c.fillRect(0, 0, w, h); speckle(c, 0, 0, w, h, 3000, ['rgba(30,60,20,.2)', 'rgba(150,180,90,.16)'], 1, 4); for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x * 42 + 9, y * 64 + 14, 26, 44); c.fillStyle = hash2(x, y) < .3 ? '#d9d6cc' : '#c1bdb2'; c.fillRect(x * 42 + 7, y * 64 + 10, 26, 44); } }, true);
  const mk = (map, o) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: .92, metalness: 0, flatShading: true, envMapIntensity: .25, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, o || {}));
  return [mk(grass('#5f9146', true)), mk(grass('#67924a', false)), mk(pitch), mk(court), mk(tennis), mk(sand), mk(plaza), mk(parking), new THREE.MeshStandardMaterial({ color: 0x4a6f78, roughness: .12, metalness: .1, envMapIntensity: 1.3, flatShading: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), mk(graves)];
}
const TILE = [9, 9, 0, 0, 0, 4, 5, 10, 8, 10];   /* metros por baldosa de textura; 0 = ajustada al rectángulo de la cancha */
function buildZones(group) {
  const mats = zoneMats(), B = mats.map(() => ({ pos: [], uv: [], idx: [] })), ZV = W.ZV; mats.forEach((m, i) => { if (i !== 8) orthoPatch(m, 0, 1); });   /* parques y canchas: la foto aérea por encima (el agua, no) */
  for (let z = 0; z < W.nz; z++) {
    const t = W.zT[z], n = W.zN[z], o = W.zO[z] * 2, b = B[t] || B[0], pts = []; for (let k = 0; k < n; k++) pts.push(new THREE.Vector2(ZV[o + k * 2], ZV[o + k * 2 + 1]));
    if (pts.length > 2 && pts[0].distanceTo(pts[n - 1]) < .01) pts.pop(); if (pts.length < 3) continue;
    if (W.sinZona) { let cx = 0, cy = 0; for (const p of pts) { cx += p.x; cy += p.y; } if (W.sinZona(cx / pts.length, cy / pts.length)) continue; }   /* esa zona la dibuja otro con su propio suelo (el parque de la Paz) */
    /* ejes para ajustar la textura: la arista más larga */
    let ex = 1, ey = 0, bl = 0; for (let k = 0; k < pts.length; k++) { const q = pts[(k + 1) % pts.length], dx = q.x - pts[k].x, dy = q.y - pts[k].y, l = Math.hypot(dx, dy); if (l > bl) { bl = l; ex = dx / l; ey = dy / l; } }
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const p of pts) { const u = p.x * ex + p.y * ey, v = -p.x * ey + p.y * ex; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const tile = TILE[t] || 0, uvOf = (x, y) => { const u = x * ex + y * ey, v = -x * ey + y * ex; return tile ? [u / tile, v / tile] : [(u - u0) / (u1 - u0 || 1), (v - v0) / (v1 - v0 || 1)]; };
    const flat = t >= 2 && t <= 4, zf = flat ? W.zZ[z] + .22 : 0, tris = THREE.ShapeUtils.triangulateShape(pts, []);
    const vert = (x, y) => { const uv = uvOf(x, y); b.pos.push(x, flat ? Math.max(zf, gz(x, y) + .1) : gz(x, y) + .1, -y); b.uv.push(uv[0], uv[1]); return b.pos.length / 3 - 1; };
    const sub = (ax, ay, bx, by, cx, cy, depth) => {
      const l = Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - bx, cy - by), Math.hypot(ax - cx, ay - cy));
      if (l > 16 && depth < 5) { const abx = (ax + bx) / 2, aby = (ay + by) / 2, bcx = (bx + cx) / 2, bcy = (by + cy) / 2, cax = (cx + ax) / 2, cay = (cy + ay) / 2; sub(ax, ay, abx, aby, cax, cay, depth + 1); sub(abx, aby, bx, by, bcx, bcy, depth + 1); sub(cax, cay, bcx, bcy, cx, cy, depth + 1); sub(abx, aby, bcx, bcy, cax, cay, depth + 1); return; }
      const i0 = vert(ax, ay), i1 = vert(bx, by), i2 = vert(cx, cy); if ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax) > 0) b.idx.push(i0, i1, i2); else b.idx.push(i0, i2, i1);
    };
    for (const f of tris) sub(pts[f[0]].x, pts[f[0]].y, pts[f[1]].x, pts[f[1]].y, pts[f[2]].x, pts[f[2]].y, 0);
  }
  B.forEach((b, t) => { if (!b.idx.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setIndex(b.idx); const m = new THREE.Mesh(free(g, true), mats[t]); m.receiveShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 1; group.add(m); });
}

/* ───────── edificios lejanos ───────── */
function hideByTrack() {   /* los que quedarían encima de la vía no se dibujan */
  const V = W.V; let nh = 0;
  for (let b = 0; b < W.nb; b++) {
    if (W.gm[clamp((W.bCy[b] / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((W.bCx[b] / CELL) | 0, 0, W.lx - 1)] && enTrinchera(W.bCx[b], W.bCy[b])) { W.bHide[b] = 1; nh++; continue; }   /* dentro de una trinchera de la vía */
    const r = nearest(W.bCx[b], W.bCy[b], W.bR[b] + 6.5); if (!r) continue;
    /* sobre un túnel hondo no estorba; junto a la boca, donde la montera es poca, sus cimientos bajarían hasta meterse en la bóveda */
    if (r.tun ? W.bZ0[b] - 2 > r.z + 7.6 : r.z + RAIL - 5.5 > W.bZ1[b]) continue;
    const o = W.bOff[b] * 2, n = W.bN[b]; let hit = !!nearest(W.bCx[b], W.bCy[b], 6.2);
    for (let k = 0; k < n && !hit; k++) { const k2 = (k + 1) % n; if (nearest(V[o + k * 2], V[o + k * 2 + 1], 6.2) || nearest((V[o + k * 2] + V[o + k2 * 2]) / 2, (V[o + k * 2 + 1] + V[o + k2 * 2 + 1]) / 2, 6.2)) hit = true; }
    if (hit) { W.bHide[b] = 1; nh++; }
  }
  return nh;
}
function farMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .88, metalness: 0, envMapIntensity: .7 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, CITY.uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell; uniform sampler2D uHide; uniform vec2 uGrid; varying vec3 vWp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWp = transformed;\nif (texture2D(uHide, (aCell + .5) / uGrid).r > .5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uNight; float fWin = 0.0; float fLit = 0.0;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 fn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); float wall = 1.0 - step(.5, abs(dot(fn, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz))));
    float dist = length(vViewPosition), fade = wall * (1.0 - smoothstep(500.0, 2200.0, dist));
    vec2 q = vec2((vWp.x - vWp.z) / 3.1, vWp.y / 2.9), f = fract(q); float win = step(.22, f.x) * step(f.x, .74) * step(.34, f.y) * step(f.y, .80);
    vec2 id = floor(q); float rnd = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
    fWin = win * fade; fLit = fWin * step(.62, rnd) * (.5 + .5 * fract(rnd * 7.3)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .5, .58), fWin * .8); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.1, fWin);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(metalness, 0.8, fWin);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, .78, .45) * fLit * uNight * 1.6;');
  };
  return m;
}
function buildFar(group) {
  const gx = W.gx, gy = W.gy, hide = CITY.hide = new Uint8Array(gx * gy), ht = CITY.hideTex = new THREE.DataTexture(hide, gx, gy, THREE.RedFormat, THREE.UnsignedByteType); ht.magFilter = ht.minFilter = THREE.NearestFilter; ht.needsUpdate = true; CITY.uni.uHide.value = ht; CITY.uni.uGrid.value.set(gx, gy);
  const mat = CITY.farMat = farMaterial(); orthoPatch(mat, 1, .9, false, [330, 600]);   /* la foto en las cubiertas, solo a lo lejos (como en gfx/near.js) */ const bcx = Math.ceil(W.XM / BIG), bcy = Math.ceil(W.YM / BIG), lists = new Array(bcx * bcy).fill(null), V = W.V, wc = [0, 0, 0], rc = [0, 0, 0];
  for (let b = 0; b < W.nb; b++) { if (W.bHide[b]) continue; const k = clamp((W.bCy[b] / BIG) | 0, 0, bcy - 1) * bcx + clamp((W.bCx[b] / BIG) | 0, 0, bcx - 1); (lists[k] || (lists[k] = [])).push(b); }
  for (const L of lists) {
    if (!L) continue; let nv = 0, ni = 0; for (const b of L) { const n = W.bN[b]; nv += n * 3; ni += n * 6 + (n - 2) * 3; }
    const pos = new Float32Array(nv * 3), col = new Uint8Array(nv * 3), cell = new Uint8Array(nv * 2), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, q = 0;
    for (const b of L) {
      const n = W.bN[b], o = W.bOff[b] * 2, zb = W.bZ0[b] - 1.6, zt = W.bZ1[b], ca = clamp((W.bCx[b] / CHUNK) | 0, 0, gx - 1), cb = clamp((W.bCy[b] / CHUNK) | 0, 0, gy - 1); wallStyle(b, wc); roofStyle(b, rc);
      let area = 0; for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; area += V[o + k * 2] * V[o + k2 * 2 + 1] - V[o + k2 * 2] * V[o + k * 2 + 1]; }
      const ccw = area > 0, v0 = v;
      for (let ring = 0; ring < 3; ring++) for (let k = 0; k < n; k++) { pos[v * 3] = V[o + k * 2]; pos[v * 3 + 1] = ring === 0 ? zb : zt; pos[v * 3 + 2] = -V[o + k * 2 + 1]; const c = ring === 2 ? rc : wc, f = ring === 0 ? .72 : 1; col[v * 3] = 255 * lin(c[0] / 255 * f); col[v * 3 + 1] = 255 * lin(c[1] / 255 * f); col[v * 3 + 2] = 255 * lin(c[2] / 255 * f); cell[v * 2] = ca; cell[v * 2 + 1] = cb; v++; }
      for (let k = 0; k < n; k++) { const k2 = (k + 1) % n, a = v0 + k, bq = v0 + k2, c = v0 + n + k2, d = v0 + n + k; if (ccw) { idx[q++] = a; idx[q++] = bq; idx[q++] = c; idx[q++] = a; idx[q++] = c; idx[q++] = d; } else { idx[q++] = a; idx[q++] = c; idx[q++] = bq; idx[q++] = a; idx[q++] = d; idx[q++] = c; } }
      const r0 = v0 + 2 * n;
      if (n === 4) { if (ccw) { idx[q++] = r0; idx[q++] = r0 + 1; idx[q++] = r0 + 2; idx[q++] = r0; idx[q++] = r0 + 2; idx[q++] = r0 + 3; } else { idx[q++] = r0; idx[q++] = r0 + 2; idx[q++] = r0 + 1; idx[q++] = r0; idx[q++] = r0 + 3; idx[q++] = r0 + 2; } }
      else { const pts = []; for (let k = 0; k < n; k++) pts.push(new THREE.Vector2(V[o + k * 2], V[o + k * 2 + 1])); const tris = THREE.ShapeUtils.triangulateShape(pts, []);
        for (const f of tris) { const ax = pts[f[0]], bx = pts[f[1]], cx = pts[f[2]], up = (bx.x - ax.x) * (cx.y - ax.y) - (bx.y - ax.y) * (cx.x - ax.x) > 0; idx[q++] = r0 + f[0]; idx[q++] = r0 + (up ? f[1] : f[2]); idx[q++] = r0 + (up ? f[2] : f[1]); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3, true)); g.setAttribute('aCell', new THREE.BufferAttribute(cell, 2, false)); g.setIndex(new THREE.BufferAttribute(idx.subarray(0, q), 1));
    const m = new THREE.Mesh(free(g), mat); m.matrixAutoUpdate = false; m.receiveShadow = true; group.add(m);
  }
}
/* oculta o muestra en la ciudad lejana los edificios de una celda de 240 m (cuando entra o sale la versión detallada) */
export function setCellHidden(ci, on) { if (CITY.hide[ci] === (on ? 255 : 0)) return; CITY.hide[ci] = on ? 255 : 0; CITY.hideTex.needsUpdate = true; }

export async function buildCity(say) {
  const group = CITY.group = new THREE.Group(); group.name = 'ciudad';
  await say('Asfaltando las calles', .62); buildRoads(group); group.add(buildRoadTunnels());
  await say('Sembrando parques y canchas', .7); buildZones(group);
  await say('Levantando la ciudad', .74); hideByTrack(); buildFar(group);
  G.scene.add(group);
}
