/* El mundo: relieve, usos del suelo, calles, edificios, zonas y puntos, descomprimidos del paquete de datos.
   Metros: x al este, y al norte, z sobre el nivel del mar. El origen es la esquina suroeste del relieve fino. */
import { ARBOLES, ESPECIE } from './gfx/arbolesdata.js';
import { clamp, hash2, vnoise, lerp } from './util.js';
import { BRIDGE_INFO, BRIDGE_NAMES, ROAD_TUNNELS } from './gfx/bridgedata.js';
import { MEGABUS } from './gfx/megabusdata.js';
import { soldar, allanar } from './malla.js';
import { COMBIA } from './gfx/combiadata.js';
/* global PMETA, PBLOB, PIGAC, PEXTRA, PCOTAS, PPUENTES */
export const W = { ready: false };
export const CELL = 60, RSZ = 10, CHUNK = 240;
export const M = PMETA;

async function inflate(b64) {
  const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
function gridOf(bytes, nx, ny, scale, off) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), H = new Float32Array(nx * ny); let o = 0;
  for (let j = 0; j < ny; j++) { let q = 0; for (let i = 0; i < nx; i++) { q = (q + dv.getUint16(o, true)) & 0xFFFF; o += 2; H[j * nx + i] = (q > 40000 ? q - 65536 : q) / scale + off; } }   /* lo que queda por debajo de la cota base viene con signo */
  /* quita las agujas del modelo de elevación: puntos sueltos muy por encima o por debajo de sus vecinos */
  if (scale === 2) for (let pass = 0; pass < 3; pass++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i, av = (H[k - 1] + H[k + 1] + H[k - nx] + H[k + nx]) / 4; if (Math.abs(H[k] - av) > (pass ? 28 : 45)) H[k] = av; }
  return H;
}
/* cuánto corrigen el relieve las cotas oficiales en un punto (0 fuera de Pereira) */
export function cotaDelta(x, y) {
  const C = W.cota; if (!C) return 0; const fx = x / 30, fy = y / 30; if (fx < 0 || fy < 0 || fx >= C.nx - 1 || fy >= C.ny - 1) return 0;
  const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * C.nx + i, d = C.d; return ((d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + C.nx] * (1 - u) + d[k + C.nx + 1] * u) * v) / 10;
}
/* Altura del relieve, sin explanar. Es exactamente la de la malla que se dibuja: cada cuadro de 30 m son dos triángulos
   con la diagonal de suroeste a noreste. (Interpolada en suave, calles y casas quedaban hasta 2,5 m por encima
   o por debajo del terreno pintado en las laderas.) */
export function gzRaw(x, y) {
  const fx = x / 30, fy = y / 30;
  if (fx >= 0 && fy >= 0 && fx < W.nx - 1 && fy < W.ny - 1) {
    const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * W.nx + i, H = W.H, a = H[k], d = H[k + W.nx + 1];
    return u >= v ? a + (H[k + 1] - a) * u + (d - H[k + 1]) * v : a + (d - H[k + W.nx]) * u + (H[k + W.nx] - a) * v;
  }
  return gzFar(x, y);
}
/* el relieve con el cauce de los ríos excavado (W.rio, de rios.js) y la explanación de la vía (terraplenes y trincheras) donde los hay */
function gzVia(x, y) {
  let z = gzRaw(x, y); const m = W.gm; if (!m) return z;
  const i = (x / CELL) | 0, j = (y / CELL) | 0; if (i < 0 || j < 0 || i >= W.lx || j >= W.ly) return z; const k = j * W.lx + i;
  if (W.rm && W.rm[k]) z = W.rio(x, y, z);
  return m[k] ? W.grade(x, y, z) : z;
}
/* altura del suelo: lo anterior y, además, las explanadas hechas a mano (W.pads: plazas en terraza).
   top es el suelo que se pisa; cut, el terreno que queda debajo y es el que se dibuja (solo el desmonte: donde la plaza vuela sobre la ladera, esta sigue ahí) */
export function gz(x, y) {
  let z = gzVia(x, y); const P = W.pads; if (P) for (let k = 0; k < P.length; k++) { const p = P[k]; if (x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1) z = p.top(x, y, z); }
  return z;
}
export function gzBare(x, y) {
  let z = gzVia(x, y); const P = W.pads; if (P) for (let k = 0; k < P.length; k++) { const p = P[k]; if (x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1) z = p.cut(x, y, z); }
  return z;
}
export function gzFar(x, y) {
  const C = W.combia; if (C && x >= C.x0 && x <= 0 && y >= C.y0 && y <= C.y1) return C.z(x, y);   /* Combia tiene relieve propio, de 30 m (gfx/combia.js) */
  const fx = clamp((x - W.cx0) / W.cs, 0, W.cnx - 1.001), fy = clamp((y - W.cy0) / W.cs, 0, W.cny - 1.001);
  const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * W.cnx + i, H = W.HF;
  return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + W.cnx] * (1 - u) + H[k + W.cnx + 1] * u) * v;
}
/* altura del terreno tal como se dibuja: en las celdas de la vía la malla es de 6 m y redondea el talud de la explanación */
export function gzDraw(x, y) {
  const c = W.cor; if (!c || x < 0 || y < 0 || !c[clamp((y / CHUNK) | 0, 0, W.gy - 1) * W.gx + clamp((x / CHUNK) | 0, 0, W.gx - 1)]) return gzBare(x, y);
  const i = Math.floor(x / 6), j = Math.floor(y / 6), u = x / 6 - i, v = y / 6 - j, a = gzBare(i * 6, j * 6), d = gzBare(i * 6 + 6, j * 6 + 6);
  if (u >= v) { const b = gzBare(i * 6 + 6, j * 6); return a + (b - a) * u + (d - b) * v; } const e = gzBare(i * 6, j * 6 + 6); return a + (d - e) * u + (e - a) * v;
}
/* lo mismo que gzDraw, para quien pregunta millones de veces seguidas (city.js): guarda los nudos de la malla de 6 m y, fuera de ella, se salta las explanadas que no tocan
   el recuadro de trabajo. const g = gzRapido(); g.zona(x0, y0, x1, y1); g.z(x, y) */
export function gzRapido() {
  const N = new Map(), nudo = (i, j) => { const k = j * 65536 + i; let z = N.get(k); if (z === undefined) N.set(k, z = gzBare(i * 6, j * 6)); return z; }; let libre = false;
  return { zona(x0, y0, x1, y1) { libre = !(W.pads || []).some(p => x1 > p.x0 && x0 < p.x1 && y1 > p.y0 && y0 < p.y1); },
    z(x, y) { const c = W.cor; if (!c || x < 0 || y < 0 || !c[clamp((y / CHUNK) | 0, 0, W.gy - 1) * W.gx + clamp((x / CHUNK) | 0, 0, W.gx - 1)]) return libre ? gzVia(x, y) : gzBare(x, y);
      const i = Math.floor(x / 6), j = Math.floor(y / 6), u = x / 6 - i, v = y / 6 - j, a = nudo(i, j), d = nudo(i + 1, j + 1); if (u >= v) { const b = nudo(i + 1, j); return a + (b - a) * u + (d - b) * v; } const e = nudo(i, j + 1); return a + (d - e) * u + (e - a) * v; } };
}
/* ¿cae (x, y) en una trinchera de la vía? (el terreno explanado queda más de 3 m por debajo del natural: ahí no caben calles, casas ni farolas;
   un paso a nivel nunca baja tanto) */
/* una explanada que rebaja el terreno para sus propias calles (calles: true; el intercambiador de la calle 17, glorieta.js) no cuenta */
export const enTrinchera = (x, y) => { const z0 = gzRaw(x, y); if (z0 - gz(x, y) <= 3) return false; const P = W.pads; if (P) for (let k = 0; k < P.length; k++) { const p = P[k]; if (p.calles && x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1) return z0 - gzVia(x, y) > 3; } return true; };
/* lo que la vía ha rebajado el relieve en (x, y): en una explanada con calles propias (la avenida de La Popa, popa.js, corre hasta 11 m
   más honda que el relieve de 30 m) solo cuenta la explanación de la vía, no el rebaje de la propia explanada */
export const rebajeVia = (x, y) => { const z0 = gzRaw(x, y), P = W.pads; if (P) for (let k = 0; k < P.length; k++) { const p = P[k]; if (p.calles && x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1) return z0 - gzVia(x, y); } return z0 - gz(x, y); };
/* cuantiles de la altura real de las casas pequeñas de Pereira (IGAC): fracción acumulada, metros */
const QH = [[0, 2.9], [.13, 3.5], [.29, 5], [.54, 7], [.74, 9.5], [.89, 12.5], [1, 14]];
export const cellAt = (x, y) => clamp((y / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((x / CELL) | 0, 0, W.lx - 1);
/* usos del suelo: 0 campo · 1 bosque · 2 urbano · 3 industrial · 4 parque · 5 agua · 6 cultivo */
const RWD = [9, 7, 5.8, 16, 4];

/* el relieve de Combia, al occidente del mapa: se funde con el lejano en 300 m por fuera y con el del mapa en x = 0 */
async function cargaCombia() {
  /* una aguja de 250 m del modelo de elevación en la ladera de Dosquebradas (x ≈ 4 380, y ≈ 9 030): se rellena entre sus bordes */
  { const i0 = 141, i1 = 151, j0 = 296, j1 = 306, H = W.H, n = W.nx; for (let j = j0 + 1; j < j1; j++) for (let i = i0 + 1; i < i1; i++) { const u = (i - i0) / (i1 - i0), v = (j - j0) / (j1 - j0), a = lerp(H[j * n + i0], H[j * n + i1], u), b = lerp(H[j0 * n + i], H[j1 * n + i], v), wu = 1 / Math.min(u, 1 - u), wv = 1 / Math.min(v, 1 - v); H[j * n + i] = (a * wu + b * wv) / (wu + wv); } }
  const { x0, y0, nx, ny } = COMBIA, q = new DataView((await inflate(COMBIA.H)).buffer), H = new Float32Array(nx * ny), U = await inflate(COMBIA.U), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, y1 = y0 + (ny - 1) * 30;
  for (let j = 0; j < ny; j++) { let a = 0; for (let i = 0; i < nx; i++) { a += q.getInt16((j * nx + i) * 2, true); const x = x0 + i * 30, y = y0 + j * 30, w = sm(0, 300, x - x0) * sm(0, 300, y - y0) * sm(0, 300, y1 - y); H[j * nx + i] = w < 1 ? lerp(gzFar(x, y), a / 4, w) : a / 4; }
    const dz = W.H[Math.round(y0 / 30 + j) * W.nx] - H[j * nx + nx - 1]; for (let i = nx - 11; i < nx; i++) H[j * nx + i] += dz * (1 - sm(0, 300, (nx - 1 - i) * 30)); }
  if (!M.combia) { M.combia = 1; M.labels.push(['Combia', -4044, 5362, 1], ['Alto El Nudo', 1266, 10046, 1], ['Alto El Eraso', 635, 7665, 1]); }
  W.combia = { x0, y0, y1, nx, ny, H, U, cob: () => -1, z(x, y) { const fx = clamp((x - x0) / 30, 0, nx - 1.0001), fy = clamp((y - y0) / 30, 0, ny - 1.0001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * nx + i, a = H[k], d = H[k + nx + 1]; return u >= v ? a + (H[k + 1] - a) * u + (d - H[k + 1]) * v : a + (d - H[k + nx]) * u + (H[k + nx] - a) * v; } };
}

export async function loadWorld(say, mid, cauces) {
  say('Descomprimiendo el relieve');
  const [dem, far, land, roads0, bld0, zon] = await Promise.all(['dem', 'far', 'land', 'roads', 'bld', 'zones'].map(k => inflate(PBLOB[k])));
  /* lo que completa Pereira (edificios y calles fuera de la franja junto a la línea) viene aparte, en el mismo formato */
  const EX = typeof PEXTRA !== 'undefined' ? PEXTRA : null, exB = EX ? await inflate(EX.bld) : null, exR = EX ? await inflate(EX.roads) : null;
  if (EX && !M.rnx) { M.rn = M.rn.concat(EX.rn); M.rnx = 1; }
  const bld = exB ? (() => { const o = new Uint8Array(bld0.length + exB.length); o.set(bld0); o.set(exB, bld0.length); return o; })() : bld0;
  /* los pasos deprimidos, que el mapa empaquetado no trae, se añaden como calles a nivel y en su mismo formato */
  const roads = (() => { const ex = []; for (const t of ROAD_TUNNELS) { if (t[0] !== 0) continue; const p = t[5], n = p.length / 2; ex.push(t[1], Math.round(t[2] * 4), t[3], t[4] & 255, t[4] >> 8, n & 255, n >> 8); for (let k = 0; k < n * 2; k++) ex.push(p[k] & 255, p[k] >> 8); } const o = new Uint8Array(roads0.length + (exR ? exR.length : 0) + ex.length); o.set(roads0); if (exR) o.set(exR, roads0.length); o.set(ex, o.length - ex.length); return o; })();
  Object.assign(W, { nx: M.nx, ny: M.ny, cnx: M.cnx, cny: M.cny, cs: M.cs, cx0: M.cx0, cy0: M.cy0, lx: M.lx, ly: M.ly, XM: (M.nx - 1) * 30, YM: (M.ny - 1) * 30 });
  W.H = gridOf(dem, M.nx, M.ny, 2, 1000); W.HF = gridOf(far, M.cnx, M.cny, 1, 0); W.LC = land;
  /* cotas oficiales de las calles de Pereira (IGAC 1:1.000): corrigen nudo a nudo el relieve de 30 m, que en ciudad se va varios metros */
  if (typeof PCOTAS !== 'undefined' && PCOTAS.d) { const d = new Int16Array((await inflate(PCOTAS.d)).buffer), cn = PCOTAS.nx, cm = PCOTAS.ny; W.cota = { d, nx: cn, ny: cm };
    for (let j = 0; j < cm; j++) for (let i = 0; i < cn; i++) W.H[j * M.nx + i] += d[j * cn + i] / 10;
    /* retoques a mano, donde ni así acierta (metros que se suman al nudo de la malla más cercano a cada punto), contrastados con la
       altitud que da Street View (la cámara va a 3 m del suelo). Costado sur de la carrera 6.ª entre las calles 9 y 8: la manzana que
       sube a la carrera 7.ª quedaba 5 m hundida (carrera 7.ª con calle 9, 1.418 m; en la malla, 1.413). Arranque del viaducto César Gaviria:
       un pico de 5 m sobre la bajada del costado oeste (la calle va a 1.411 m junto al muro del terraplén; la malla daba 1.416) y un hoyo de
       2 m justo donde la glorieta de la carrera 6.ª pasa bajo el puente (1.407–1.408 m a los dos lados); y la avenida llega al cruce a la cota
       del tablero (1.413,2 m), sin la hondonada de un metro que había antes ni la loma que asomaba sobre el asfalto después. */
    for (const [x, y, dz] of [[3870, 3480, 4], [3900, 3480, 4.5], [3930, 3480, 3.8], [3660, 3510, -8.7], [3720, 3540, 1.6], [3690, 3510, -1], [3690, 3480, 1.3]]) W.H[Math.round(y / 30) * M.nx + Math.round(x / 30)] += dz;
    /* El eje del viaducto César Gaviria viene del mapa, que lo traza por la calzada que va a Dosquebradas. El separador de verdad queda a su
       izquierda: 3,5 m en la foto aérea a ras de suelo (terraplén de acceso), 4,6 m según los dos andenes del propio mapa (a +6 y −15,7 m del
       trazo) y otro tanto según las calzadas dobles de las dos cabeceras (a 0 y −9,5 m). Se corre 4,4 m antes de que nadie lo use. */
    { const V = M.viaducto; if (V && V.p && !V.corrido) { V.corrido = 1; const a = V.p[0], b = V.p[V.p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = -(b[1] - a[1]) / l * 4.4, uy = (b[0] - a[0]) / l * 4.4; for (const q of V.p) { q[0] += ux; q[1] += uy; } } }
    const V = M.viaducto; if (V && V.p && !V.cota) { V.cota = 1; const n = V.p.length; V.za += cotaDelta(V.p[0][0], V.p[0][1]); V.zb += cotaDelta(V.p[n - 1][0], V.p[n - 1][1]); V.ground += cotaDelta(V.p[V.mid][0], V.p[V.mid][1]); } }
  await cargaCombia();
  /* cota oficial del tablero del viaducto César Gaviria (la calzada va 10 cm por encima de la losa modelada) y del río bajo él */
  if (typeof PPUENTES !== 'undefined' && PPUENTES.viaducto && M.viaducto && !M.viaducto.real) { const V = M.viaducto; V.real = 1; V.za = PPUENTES.viaducto.za + .1; V.zb = PPUENTES.viaducto.zb + .1; V.ground = PPUENTES.viaducto.rio; }
  const lx = W.lx, ly = W.ly, NC = lx * ly;
  if (mid) mid();   /* con el relieve listo se traza la vía y su explanación, antes de asentar calles y edificios */
  W.gx = Math.ceil(W.XM / CHUNK); W.gy = Math.ceil(W.YM / CHUNK);

  /* calles y ríos. Cada vía se guarda entera (para dibujarla con sus empalmes) y también troceada por celdas (para buscar la calle más cercana).
     Clases: 0 avenida · 1 calle principal · 2 calle de barrio · 3 río · 4 quebrada · 5 peatonal · 6 de servicio.
     Banderas: 1 sentido único · 2 puente · 4 iluminada · 8 destapada · carriles ×16 · 128 escaleras */
  say('Trazando las calles');
  const cellR = new Array(NC).fill(null), dv = new DataView(roads.buffer, roads.byteOffset, roads.byteLength), ts = [];
  const put = (x1, y1, x2, y2, cls, hw, fl, ni) => { const ci = cellAt((x1 + x2) / 2, (y1 + y2) / 2); (cellR[ci] || (cellR[ci] = [])).push(x1, y1, gz(x1, y1) + .3, x2, y2, gz(x2, y2) + .3, cls, hw, fl, ni); };
  W.roads = []; W.chunkRoads = new Map(); W.ways = [];
  /* nivel y tipo de cada vía según OpenStreetMap: se casan por sus dos extremos */
  const bGrid = new Map(); BRIDGE_INFO.forEach((r, k) => { for (const e of [[r[0], r[1]], [r[2], r[3]]]) { const key = ((e[0] / 4) | 0) * 16384 + ((e[1] / 4) | 0); (bGrid.get(key) || bGrid.set(key, []).get(key)).push(k); } });
  const bFind = (ax, ay, bx, by) => { let best = null, bd = 3; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const L = bGrid.get((((ax / 4) | 0) + dx) * 16384 + ((ay / 4) | 0) + dy); if (L) for (const k of L) { const r = BRIDGE_INFO[k], d = Math.min(Math.max(Math.hypot(r[0] - ax, r[1] - ay), Math.hypot(r[2] - bx, r[3] - by)), Math.max(Math.hypot(r[2] - ax, r[3] - ay), Math.hypot(r[0] - bx, r[1] - by))); if (d < bd) { bd = d; best = r; } } } return best; };
  if (!W.bridgeLabels) { W.bridgeLabels = true; for (const b of BRIDGE_NAMES) if (/^(Puente|Viaducto)/.test(b[0]) && !/eatonal$/.test(b[0]) && !M.labels.some(l => l[0] === b[0])) M.labels.push([b[0], b[1], b[2], 2]); }
  /* nudos de la red: los puntos que comparten varias vías (para cruces y para propagar las rampas de los puentes) */
  const nodeId = new Map(), NX = [], NA = [], NH = [], NCL = [];
  const nid = (x, y, hw, cls, arms) => { const k = Math.round(x * 4) * 200000 + Math.round(y * 4); let id = nodeId.get(k); if (id === undefined) { id = NA.length; nodeId.set(k, id); NX.push(x, y); NA.push(0); NH.push(0); NCL.push(9); } NA[id] += arms; if (hw > NH[id]) NH[id] = hw; if (cls < NCL[id]) NCL[id] = cls; return id; };
  /* Carriles exclusivos del Megabús en el Centro: el mapa los trae como vías de servicio de 3,5 m y sin andenes, pero son calles enteras
     (la Carrera 6 frente a la estación Central, en Street View). Las que pasan por una estación y no corren por el separador de una
     avenida (ninguna otra calzada paralela a menos de 16 m), y su continuación en línea recta, se tratan como calle con sus andenes. */
  const BUSW = new Set();
  { const C6 = [], ends = new Map(), G2 = new Map(), key = (x, y) => (x >> 5) * 4096 + (y >> 5);
    for (let o = 0; o < roads.length;) { const cls = roads[o], fl = roads[o + 2], n0 = dv.getUint16(o + 5, true), at = o; o += 7; const p = new Float32Array(n0 * 2); for (let k = 0; k < n0; k++) { p[k * 2] = dv.getUint16(o + k * 4, true); p[k * 2 + 1] = dv.getUint16(o + k * 4 + 2, true); } o += n0 * 4;
      if (cls === 6 && n0 > 1) { const w = { at, p, n: n0 }; C6.push(w); for (const e of [0, n0 - 1]) { const kk = p[e * 2] * 65536 + p[e * 2 + 1]; (ends.get(kk) || ends.set(kk, []).get(kk)).push(w, e); } }
      else if (cls <= 2 && !(fl & 2)) for (let k = 1; k < n0; k++) { const ax = p[k * 2 - 2], ay = p[k * 2 - 1], bx = p[k * 2], by = p[k * 2 + 1], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 24)); let last = -1; for (let q = 0; q <= m; q++) { const kk = key(ax + (bx - ax) * q / m, ay + (by - ay) * q / m); if (kk === last) continue; last = kk; (G2.get(kk) || G2.set(kk, []).get(kk)).push(ax, ay, bx, by); } } }
    const nearSt = w => { for (let k = 0; k < w.n; k++) for (const s of MEGABUS) { const dx = w.p[k * 2] - s[1], dy = w.p[k * 2 + 1] - s[2]; if (Math.abs(dx * s[3] + dy * s[4]) < s[5] / 2 + 6 && Math.abs(dy * s[3] - dx * s[4]) < 9) return true; } return false; };
    const median = w => { let hit = 0; for (let k = 0; k < w.n; k++) { const x = w.p[k * 2], y = w.p[k * 2 + 1], a = Math.max(0, k - 1), b = Math.min(w.n - 1, k + 1), tx = w.p[b * 2] - w.p[a * 2], ty = w.p[b * 2 + 1] - w.p[a * 2 + 1], tl = Math.hypot(tx, ty) || 1; let par = false;
        for (let i = -1; i <= 1 && !par; i++) for (let j = -1; j <= 1 && !par; j++) { const L = G2.get(((x >> 5) + i) * 4096 + (y >> 5) + j); if (!L) continue; for (let o = 0; o < L.length; o += 4) { const sx = L[o + 2] - L[o], sy = L[o + 3] - L[o + 1], sl = Math.hypot(sx, sy) || 1, t = clamp(((x - L[o]) * sx + (y - L[o + 1]) * sy) / (sl * sl), 0, 1), d = Math.hypot(L[o] + sx * t - x, L[o + 1] + sy * t - y); if (d > 2 && d < 16 && Math.abs(sx * tx + sy * ty) / (sl * tl) > .85) { par = true; break; } } }
        if (par) hit++; } return hit > w.n * .5; };
    const dirAt = (w, e) => { const a = e ? w.n - 1 : 0, b = e ? w.n - 2 : 1, dx = w.p[b * 2] - w.p[a * 2], dy = w.p[b * 2 + 1] - w.p[a * 2 + 1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
    const q = C6.filter(w => nearSt(w) && !median(w)); for (const w of q) BUSW.add(w.at);
    for (let h = 0; h < q.length; h++) { const w = q[h]; for (const e of [0, w.n - 1]) { const L = ends.get(w.p[e * 2] * 65536 + w.p[e * 2 + 1]), d0 = dirAt(w, e); for (let k = 0; k < L.length; k += 2) { const v = L[k]; if (BUSW.has(v.at) || median(v)) continue; const d1 = dirAt(v, L[k + 1]); if (d0[0] * d1[0] + d0[1] * d1[1] < -.82) { BUSW.add(v.at); q.push(v); } } } }
    W.busways = BUSW.size; }
  /* se leen todas las vías y se les devuelven los nudos que el mapa perdió al simplificarse (malla.js) */
  const VIAS = [], PUNTA = [];
  for (let o = 0; o < roads.length;) {
    const bus = BUSW.has(o), cls = bus ? 1 : roads[o], hw = bus ? 3.3 : roads[o + 1] / 4, fl = bus ? roads[o + 2] | 1 : roads[o + 2], ni = dv.getUint16(o + 3, true), n0 = dv.getUint16(o + 5, true), p = []; o += 7;
    for (let k = 0; k < n0; k++, o += 4) p.push(dv.getUint16(o, true), dv.getUint16(o + 2, true));
    const water = cls === 3 || cls === 4, info = water ? null : bFind(p[0], p[1], p[n0 * 2 - 2], p[n0 * 2 - 1]); VIAS.push({ p, bus, cls, hw, fl, ni, water, info, libre: !(fl & 2) && !(info && info[5] === 2), capa: info ? info[4] : 0 });
  }
  W.soldado = soldar(VIAS.filter(v => !v.water && v.cls !== 5));
  for (const v of VIAS) {
    const { cls, hw, fl, water } = v, n0 = v.p.length / 2; let R = v.p, N = []; for (let k = 0; k < n0; k++) N.push(water || cls === 5 ? -1 : nid(R[k * 2], R[k * 2 + 1], hw, cls, k === 0 || k === n0 - 1 ? 1 : 2));
    /* la vía del tren aparta las calzadas que corren a su lado; el nudo que se corre con ellas se lleva a las demás calles que llegan a él */
    if (!water && W.railFix) { const f = W.railFix(R, N, hw, fl, cls); R = f.R; N = f.N; for (let k = 0; k < N.length; k++) if (N[k] >= 0) { const i = N[k] * 2, d = Math.hypot(R[k * 2] - NX[i], R[k * 2 + 1] - NX[i + 1]); if (d > .05 && d > (PUNTA[N[k]] ? PUNTA[N[k]][2] : 0)) PUNTA[N[k]] = [R[k * 2], R[k * 2 + 1], d]; } }
    v.R = R; v.N = N;
  }
  /* la rasante: el relieve cede donde una calle salía con una cuesta imposible */
  { const fijo = new Uint8Array(W.nx * W.ny), pon = (x0, y0, x1, y1) => { for (let j = Math.max(0, Math.floor(y0 / 30)); j <= Math.min(W.ny - 1, Math.ceil(y1 / 30)); j++) for (let i = Math.max(0, Math.floor(x0 / 30)); i <= Math.min(W.nx - 1, Math.ceil(x1 / 30)); i++) fijo[j * W.nx + i] = 1; };
    if (W.gm) for (let c = 0; c < W.gm.length; c++) if (W.gm[c]) { const i = c % W.lx, j = (c / W.lx) | 0; pon(i * CELL, j * CELL, i * CELL + CELL, j * CELL + CELL); }
    for (const p of W.pads || []) pon(p.x0, p.y0, p.x1, p.y1);
    W.rasante = allanar(VIAS.filter(v => v.libre && v.cls <= 2), W.H, W.nx, W.ny, k => { const i = k % W.nx, j = (k / W.nx) | 0; return fijo[k] || i < 2 || j < 2 || i > W.nx - 3 || j > W.ny - 3; }); }   /* el borde del mapa no se mueve: ahí cose el relieve lejano y el de Combia */
  PUNTA.forEach((q, i) => { NX[i * 2] = q[0]; NX[i * 2 + 1] = q[1]; });
  for (const v of VIAS) {
    const { bus, cls, hw, fl, ni, water, info } = v; let R = v.R, N = v.N; if (!(fl & 2)) for (let k = 0; k < N.length; k++) if (N[k] >= 0 && PUNTA[N[k]]) { R[k * 2] = NX[N[k] * 2]; R[k * 2 + 1] = NX[N[k] * 2 + 1]; }
    /* puente largo con perfil a mano (PERFILES): se parte en los puntos del perfil para que el tablero pueda hacer la joroba */
    let hand = null; if ((fl & 2) && !water) for (const H of PERFILES) { const m = R.length / 2; if (Math.hypot(R[0] - H.a[0], R[1] - H.a[1]) > 3 || Math.hypot(R[m * 2 - 2] - H.b[0], R[m * 2 - 1] - H.b[1]) > 3) continue;
      const D = [0]; for (let k = 1; k < m; k++) D.push(D[k - 1] + Math.hypot(R[k * 2] - R[k * 2 - 2], R[k * 2 + 1] - R[k * 2 - 1])); const tot = D[m - 1], R2 = [], N2 = []; let e = 2;
      for (let k = 0; k < m; k++) { R2.push(R[k * 2], R[k * 2 + 1]); N2.push(N[k]); if (k < m - 1) for (; e < H.pf.length - 2 && H.pf[e] * tot < D[k + 1] - 1; e += 2) { const dd = H.pf[e] * tot; if (dd <= D[k] + 1) continue; const t = (dd - D[k]) / (D[k + 1] - D[k]), x = Math.round(lerp(R[k * 2], R[k * 2 + 2], t)), y = Math.round(lerp(R[k * 2 + 1], R[k * 2 + 3], t)); R2.push(x, y); N2.push(nid(x, y, hw, cls, 2)); } }
      R = R2; N = N2; hand = H.pf; }
    const n = R.length / 2, P = new Float32Array(R); P.nid = Int32Array.from(N); P.cls = cls; P.hw = hw; P.fl = fl; P.lift = new Float32Array(n); P.layer = info ? info[4] : 0; P.kind = info ? info[5] : -1; P.struct = info ? info[7] : 0; P.bus = bus; if (hand) P.hand = hand; W.ways.push(P); let px = 0, py = 0;
    for (let k = 0; k < n; k++) {
      const x = P[k * 2], y = P[k * 2 + 1];
      if (k) {
        ts.length = 0; ts.push(0, 1);
        for (let q = Math.floor(Math.min(px, x) / CELL) + 1; q * CELL < Math.max(px, x); q++) ts.push((q * CELL - px) / (x - px));
        for (let q = Math.floor(Math.min(py, y) / CELL) + 1; q * CELL < Math.max(py, y); q++) ts.push((q * CELL - py) / (y - py));
        ts.sort((a, b) => a - b);
        for (let q = 0; q < ts.length - 1; q++) if (ts[q + 1] - ts[q] > 1e-6) put(px + (x - px) * ts[q], py + (y - py) * ts[q], px + (x - px) * ts[q + 1], py + (y - py) * ts[q + 1], cls, hw, fl | (k === 1 && q === 0 ? 256 : 0) | (k === n - 1 && q === ts.length - 2 ? 512 : 0), ni);
      }
      px = x; py = y;
    }
    /* la vía entera, partida en tramos de unos 200 m que se reparten por bloques */
    let a = 0, acc = 0;
    for (let k = 1; k < n; k++) {
      acc += Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]);
      if (acc > 200 || k === n - 1) {
        const mid = (a + k) >> 1, key = clamp((P[mid * 2 + 1] / CHUNK) | 0, 0, W.gy - 1) * W.gx + clamp((P[mid * 2] / CHUNK) | 0, 0, W.gx - 1), id = W.roads.length;
        W.roads.push({ cls, hw, fl, ni, P, a, b: k }); (W.chunkRoads.get(key) || W.chunkRoads.set(key, []).get(key)).push(id); a = k; acc = 0;
      }
    }
  }
  W.cellR = cellR.map(a => (a ? new Float32Array(a) : null));
  if (cauces) cauces();   /* los ríos excavan su cauce antes de asentar puentes y edificios */
  sinkUnderpasses(NA.length); liftBridges(NA.length); junctions(NX, NA, NH, NCL);

  /* edificios */
  const nb = M.nb + (EX ? EX.nb : 0); say('Leyendo ' + nb.toLocaleString('es-CO') + ' edificios');
  const bN = new Uint8Array(nb), bOff = new Uint32Array(nb + 1), bKind = new Uint8Array(nb), bSeed = new Uint8Array(nb), bH = new Float32Array(nb), bAttr = new Uint8Array(nb), bRect = new Uint8Array(nb), bRoofT = new Uint8Array(nb), bRGB = new Uint8Array(nb * 3);
  let tot = 0; for (let o = 0, b = 0; b < nb; b++) { const n = bld[o] & 127, w = bld[o] & 128; tot += n; o += 10 + (bld[o + 9] & 16 ? 3 : 0) + (n - 1) * (w ? 4 : 2); }
  const V = new Float32Array(tot * 2), bCx = new Float32Array(nb), bCy = new Float32Array(nb), bZ0 = new Float32Array(nb), bZ1 = new Float32Array(nb), bR = new Float32Array(nb), bCell = new Uint32Array(nb), cnt = new Uint32Array(NC + 1);
  const dvb = new DataView(bld.buffer, bld.byteOffset, bld.byteLength);
  /* altura real de los edificios de Pereira (cartografía 1:1.000 del IGAC): manda sobre la del mapa */
  const IG = typeof PIGAC !== 'undefined' && PIGAC.h ? await inflate(PIGAC.h) : null; W.bReal = IG;
  /* de qué lado del Otún cae un punto (el cauce viene con las alturas) y cómo se reparten las alturas medidas en los barrios del norte */
  const RIO = IG && PIGAC.rio, QN = IG && PIGAC.qn && PIGAC.qn.length > 2 ? PIGAC.qn : null;
  const alNorte = (x, y) => { let m = 1e9, bd = 1e9, by = 0; for (let k = 0; k < RIO.length; k += 2) { const d = Math.abs(RIO[k] - x); if (d < 90 && RIO[k + 1] < m) m = RIO[k + 1]; if (d < bd) { bd = d; by = RIO[k + 1]; } } return y >= (m < 1e9 ? m : by) - 5; };
  for (let o = 0, b = 0, vo = 0; b < nb; b++) {
    const n = bld[o] & 127, w = bld[o] & 128; bN[b] = n; bOff[b] = vo; bH[b] = IG && IG[b] ? IG[b] / 2 : bld[o + 1] / 2; bKind[b] = bld[o + 2] & 7; bSeed[b] = bld[o + 2] >> 3; bAttr[b] = bld[o + 9];
    if (IG && IG[b] && bKind[b] === 0) { if (bH[b] >= 21) bKind[b] = 4; else if (bH[b] >= 13.5) bKind[b] = 1; }   /* con altura medida: de siete pisos arriba es torre; de cinco, bloque */
    let x = bld[o + 3] | bld[o + 4] << 8 | bld[o + 5] << 16, y = bld[o + 6] | bld[o + 7] << 8 | bld[o + 8] << 16; if (bAttr[b] & 16) { bRGB[b * 3] = bld[o + 10]; bRGB[b * 3 + 1] = bld[o + 11]; bRGB[b * 3 + 2] = bld[o + 12]; } o += 10 + (bAttr[b] & 16 ? 3 : 0);
    let sx = 0, sy = 0, z0 = 1e9, zh = -1e9;
    for (let k = 0; k < n; k++) {
      if (k) { if (w) { x += dvb.getInt16(o, true); y += dvb.getInt16(o + 2, true); o += 4; } else { x += dvb.getInt8(o); y += dvb.getInt8(o + 1); o += 2; } }
      V[(vo + k) * 2] = x / 2; V[(vo + k) * 2 + 1] = y / 2; sx += x / 2; sy += y / 2;
    }
    const cx = sx / n, cy = sy / n; let r = 0;
    for (let k = 0; k < n; k++) { const ax = V[(vo + k) * 2], ay = V[(vo + k) * 2 + 1], g = gz(ax, ay); z0 = Math.min(z0, g); zh = Math.max(zh, g); r = Math.max(r, Math.hypot(ax - cx, ay - cy)); }
    if (r < 9 && bH[b] > 22 && !(IG && IG[b])) { bH[b] = 5; bKind[b] = 0; }   /* quioscos y monumentos que el mapa trae con alturas imposibles */
    /* Casas sin altura medida dentro de la zona de la cartografía oficial: el mapa las traía casi todas a 4 m (una planta) y salían chatas. Las
       13 600 casas pequeñas que sí tienen altura del IGAC miden otra cosa (mediana de 6,5 m; una de cada cuatro pasa de 9,5): las estimadas se
       reparten con esa misma distribución, con parecido entre vecinas para que haya cuadras más altas y más bajas. */
    if (IG && !IG[b] && bKind[b] === 0 && cx < 7380 && cy < 4800 && r < 20 && (bH[b] === 4 || bH[b] === 7 || bH[b] === 10 || bH[b] === 13)) {
      /* Al norte del río (San Judas, El Balso, La Popa) las casas medidas son más bajas: mediana de 4 m y casi ninguna pasa de 7. */
      const nor = RIO && QN && alNorte(cx, cy), Q = nor ? QN : QH;
      if (nor || (r < 12 && bH[b] <= 7)) { const u = clamp(.62 * hash2(cx * .37, cy * .53) + .38 * vnoise(cx / 110, cy / 110), 0, .999); let k = 0; while (Q[k + 1][0] < u) k++; const h = lerp(Q[k][1], Q[k + 1][1], (u - Q[k][0]) / (Q[k + 1][0] - Q[k][0] || 1)); bH[b] = Math.round((r < 4 ? Math.min(h, 5.5) : h) * 2) / 2; }
    }
    if (n === 4 && bKind[b] === 0) {   /* casa de planta rectangular: se le asigna una cubierta */
      const ax = V[vo * 2 + 2] - V[vo * 2], ay = V[vo * 2 + 3] - V[vo * 2 + 1], bx = V[vo * 2 + 4] - V[vo * 2 + 2], by = V[vo * 2 + 5] - V[vo * 2 + 3], cx2 = V[vo * 2 + 6] - V[vo * 2 + 4], cy2 = V[vo * 2 + 7] - V[vo * 2 + 5], e0 = Math.hypot(ax, ay), e1 = Math.hypot(bx, by), e2 = Math.hypot(cx2, cy2), sh = Math.min(e0, e1), lg = Math.max(e0, e1);
      if (sh > 2.6 && lg < 30 && Math.abs(ax * bx + ay * by) < e0 * e1 * .22 && Math.abs(bx * cx2 + by * cy2) < e1 * e2 * .22 && Math.abs(e0 - e2) < e0 * .25 + .6) {
        bRect[b] = 1; const st = Math.max(1, Math.round((bH[b] - 1) / 3)), rs = bAttr[b] & 7, rr = hash2(b * .731, bSeed[b] + 2.2);
        /* 0 plancha · 1 teja de zinc a un agua · 2 teja de barro a dos aguas · 3 a cuatro aguas */
        bRoofT[b] = rs === 1 ? 0 : rs === 2 ? 2 : rs === 3 ? 3 : rs === 4 ? 1 : st >= 3 ? 0 : st === 2 ? (rr < .6 ? 0 : rr < .82 ? 1 : 2) : (rr < .38 ? 2 : rr < .78 ? 1 : 0);
        if (bRoofT[b] >= 2 && sh > 13) bRoofT[b] = 0;
      }
    }
    bCx[b] = cx; bCy[b] = cy; bZ0[b] = z0 - .4; bZ1[b] = Math.max(gz(cx, cy), z0) + bH[b]; bR[b] = r;
    const ci = cellAt(cx, cy); bCell[b] = ci; cnt[ci + 1]++; vo += n;
  }
  bOff[nb] = tot; for (let i = 0; i < NC; i++) cnt[i + 1] += cnt[i];
  const bIdx = new Uint32Array(nb), fill = cnt.slice(0, NC); for (let b = 0; b < nb; b++) bIdx[fill[bCell[b]]++] = b;
  Object.assign(W, { nb, bN, bOff, bKind, bSeed, bH, V, bCx, bCy, bZ0, bZ1, bR, bAttr, bRect, bRoofT, bRGB, bStart: cnt, bIdx, bHide: new Uint8Array(nb), bAna: new Uint8Array(nb), bFront: new Int8Array(nb), bParty: new Uint32Array(nb), bFcls: new Uint8Array(nb) });

  /* zonas: 0 parque · 1 prado · 2 fútbol · 3 cancha dura · 4 tenis · 5 juegos · 6 plaza · 7 parqueadero · 8 agua · 9 cementerio */
  { const dz = new DataView(zon.buffer, zon.byteOffset, zon.byteLength); let nz = 0, nv = 0; for (let o = 0; o < zon.length;) { const n = zon[o + 1]; nz++; nv += n; o += 8 + (n - 1) * 4; }
    const zT = new Uint8Array(nz), zN = new Uint8Array(nz), zO = new Uint32Array(nz), ZV = new Float32Array(nv * 2), zCx = new Float32Array(nz), zCy = new Float32Array(nz), zR = new Float32Array(nz), zZ = new Float32Array(nz); W.chunkZones = new Map();
    for (let o = 0, z = 0, vo = 0; z < nz; z++) {
      const n = zon[o + 1]; zT[z] = zon[o]; zN[z] = n; zO[z] = vo; let x = zon[o + 2] | zon[o + 3] << 8 | zon[o + 4] << 16, y = zon[o + 5] | zon[o + 6] << 8 | zon[o + 7] << 16; o += 8; let sx = 0, sy = 0, sz = 0;
      for (let k = 0; k < n; k++) { if (k) { x += dz.getInt16(o, true); y += dz.getInt16(o + 2, true); o += 4; } ZV[(vo + k) * 2] = x / 2; ZV[(vo + k) * 2 + 1] = y / 2; sx += x / 2; sy += y / 2; sz += gz(x / 2, y / 2); }
      zCx[z] = sx / n; zCy[z] = sy / n; zZ[z] = sz / n; let r = 0; for (let k = 0; k < n; k++) r = Math.max(r, Math.hypot(ZV[(vo + k) * 2] - zCx[z], ZV[(vo + k) * 2 + 1] - zCy[z])); zR[z] = r;
      const key = clamp((zCy[z] / CHUNK) | 0, 0, W.gy - 1) * W.gx + clamp((zCx[z] / CHUNK) | 0, 0, W.gx - 1); (W.chunkZones.get(key) || W.chunkZones.set(key, []).get(key)).push(z); vo += n;
    }
    Object.assign(W, { nz, zT, zN, zO, ZV, zCx, zCy, zR, zZ });
  }
  /* puntos del mapa: 0 semáforo · 1 pare · 2 cebra · 3 paradero · 4 ceda · 5 fuente · 6 banca · 8 árbol · 9 reloj */
  W.cellPT = new Array(NC).fill(null); W.chunkPts = new Map();
  for (const p of M.pts || []) {
    if (p[0] === 8) continue;   /* los árboles vienen aparte, con su especie: arbolesdata.js */
    const key = clamp((p[2] / CHUNK) | 0, 0, W.gy - 1) * W.gx + clamp((p[1] / CHUNK) | 0, 0, W.gx - 1); (W.chunkPts.get(key) || W.chunkPts.set(key, []).get(key)).push(p);
  }
  W.arbolMapa = new Map(); for (let k = 0; k < ARBOLES.length; k += 5) { const x = ARBOLES[k] / 2, y = ARBOLES[k + 1] / 2, ci = cellAt(x, y); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.arbolMapa.set(ARBOLES[k] + '_' + ARBOLES[k + 1], [ESPECIE[ARBOLES[k + 2]], ARBOLES[k + 3] / 10, ARBOLES[k + 4] / 10]); }
  W.ready = true;
}

/* color del suelo en un punto: usos del suelo mezclados con suavidad (y con el borde deformado, para que no se vean cuadros),
   bosque en las laderas, roca en lo más empinado */
/* el «agua» de los usos del suelo (5) es el lecho ancho de cantos de los ríos (Chinchiná, Río Claro): gris, no azul; el agua la ponen los ríos */
export const LCOL = [[88, 124, 58], [38, 80, 44], [108, 120, 88], [124, 124, 114], [78, 128, 62], [140, 138, 124], [98, 122, 56]];
const lcc = [0, 0, 0];
function landMix(x, y) {
  const fx = clamp(x / CELL - .5, 0, W.lx - 1.001), fy = clamp(y / CELL - .5, 0, W.ly - 1.001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * W.lx + i, L = W.LC;
  const a = LCOL[L[k]], b = LCOL[L[k + 1]], c = LCOL[L[k + W.lx]], d = LCOL[L[k + W.lx + 1]], w0 = (1 - u) * (1 - v), w1 = u * (1 - v), w2 = (1 - u) * v, w3 = u * v;
  lcc[0] = a[0] * w0 + b[0] * w1 + c[0] * w2 + d[0] * w3; lcc[1] = a[1] * w0 + b[1] * w1 + c[1] * w2 + d[1] * w3; lcc[2] = a[2] * w0 + b[2] * w1 + c[2] * w2 + d[2] * w3;
  return L[(v > .5 ? k + W.lx : k) + (u > .5 ? 1 : 0)];
}
export function groundColor(x, y, z, slope, out) {
  const wx = vnoise(x / 47, y / 47) * 50, wy = vnoise(x / 47 + 31, y / 47 + 17) * 50, lc = landMix(x + wx, y + wy);
  const n = vnoise(x / 420, y / 420) * 34 + vnoise(x / 130 + 40, y / 130) * 18, wood = lc === 0 || lc === 6 ? clamp((slope - .32) * 1.6, 0, .6) : 0;
  let r = lerp(lcc[0], 46, wood) + n * .8, g = lerp(lcc[1], 88, wood) + n, b = lerp(lcc[2], 50, wood) + n * .5;
  const rock = clamp((slope - .95) * 1.6, 0, .55); r = lerp(r, 122, rock); g = lerp(g, 112, rock); b = lerp(b, 98, rock);
  out[0] = r / 255; out[1] = g / 255; out[2] = b / 255; return lc;
}
export function inPoly(b, x, y) {
  const n = W.bN[b], o = W.bOff[b] * 2, V = W.V; let c = false;
  for (let i = 0, j = n - 1; i < n; j = i++) { const xi = V[o + i * 2], yi = V[o + i * 2 + 1], xj = V[o + j * 2], yj = V[o + j * 2 + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; }
  return c;
}
/* la calle más cercana a un punto (clases 0..maxCls) */
export function nearRoad(x, y, maxCls, lim) {
  const lx = W.lx, ly = W.ly, ci0 = clamp((x / CELL) | 0, 0, lx - 1), cj0 = clamp((y / CELL) | 0, 0, ly - 1); let best = null, bd = lim;
  for (let j = Math.max(0, cj0 - 1); j <= Math.min(ly - 1, cj0 + 1); j++) for (let i = Math.max(0, ci0 - 1); i <= Math.min(lx - 1, ci0 + 1); i++) {
    const R = W.cellR[j * lx + i]; if (!R) continue;
    for (let o = 0; o < R.length; o += RSZ) { if (R[o + 6] > maxCls) continue; const sx = R[o + 3] - R[o], sy = R[o + 4] - R[o + 1], sl = sx * sx + sy * sy || 1, t = clamp(((x - R[o]) * sx + (y - R[o + 1]) * sy) / sl, 0, 1), px = R[o] + sx * t, py = R[o + 1] + sy * t, dd = Math.hypot(px - x, py - y); if (dd < bd) { bd = dd; const l = Math.sqrt(sl); best = { px, py, ex: sx / l, ey: sy / l, hw: R[o + 7], z: R[o + 2] + (R[o + 5] - R[o + 2]) * t, one: R[o + 8] & 1, d: dd }; } }
  }
  return best;
}
/* la primera vez que hace falta: qué muros de un edificio son medianeros y cuál da a la calle */
const NBR = [];
export function analyze(b) {
  const n = W.bN[b], o = W.bOff[b] * 2, V = W.V, lx = W.lx, ly = W.ly; W.bAna[b] = 1;
  const ci0 = clamp((W.bCx[b] / CELL) | 0, 0, lx - 1), cj0 = clamp((W.bCy[b] / CELL) | 0, 0, ly - 1), i0 = Math.max(0, ci0 - 1), i1 = Math.min(lx - 1, ci0 + 1), j0 = Math.max(0, cj0 - 1), j1 = Math.min(ly - 1, cj0 + 1);
  NBR.length = 0;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const ci = j * lx + i; for (let k = W.bStart[ci]; k < W.bStart[ci + 1]; k++) { const q = W.bIdx[k]; if (q !== b && Math.hypot(W.bCx[q] - W.bCx[b], W.bCy[q] - W.bCy[b]) < W.bR[q] + W.bR[b] + 1.5) NBR.push(q); } }
  let mask = 0, front = -1, fbest = 1e9, fcls = 9;
  for (let k = 0; k < n && k < 30; k++) {
    const k2 = (k + 1) % n, x1 = V[o + k * 2], y1 = V[o + k * 2 + 1], ex = V[o + k2 * 2] - x1, ey = V[o + k2 * 2 + 1] - y1, l = Math.hypot(ex, ey) || 1, nx = ey / l, ny = -ex / l; let hit = 0;
    for (let t = .3; t < .8; t += .4) { const px = x1 + ex * t + nx * .6, py = y1 + ey * t + ny * .6; for (const q of NBR) if (Math.abs(px - W.bCx[q]) < W.bR[q] && Math.abs(py - W.bCy[q]) < W.bR[q] && inPoly(q, px, py)) { hit++; break; } }
    if (hit === 2 || (hit === 1 && l < 5)) { mask |= 1 << k; continue; }
    if (l < 2.2) continue; const mx = x1 + ex * .5, my = y1 + ey * .5;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const R = W.cellR[j * lx + i]; if (!R) continue;
      for (let r = 0; r < R.length; r += RSZ) {
        const cls = R[r + 6]; if (cls === 3 || cls === 4) continue; const sx = R[r + 3] - R[r], sy = R[r + 4] - R[r + 1], sl = sx * sx + sy * sy || 1, t = clamp(((mx - R[r]) * sx + (my - R[r + 1]) * sy) / sl, 0, 1), dx = R[r] + sx * t - mx, dy = R[r + 1] + sy * t - my, dist = Math.hypot(dx, dy), along = dx * nx + dy * ny;
        if (along < .4 || along < dist * .6 || dist > 34) continue; const sc = dist + (cls >= 5 ? 8 : 0) + (hit ? 4 : 0); if (sc < fbest) { fbest = sc; front = k; fcls = cls; }
      }
    }
  }
  if (front < 0) { let bl = 0; for (let k = 0; k < n && k < 30; k++) if (!(mask >> k & 1)) { const k2 = (k + 1) % n, l = Math.hypot(V[o + k2 * 2] - V[o + k * 2], V[o + k2 * 2 + 1] - V[o + k * 2 + 1]); if (l > bl) { bl = l; front = k; } } if (front < 0) front = 0; }
  W.bParty[b] = mask; W.bFront[b] = front; W.bFcls[b] = fcls;
}

/* ¿corta el tramo (ax,ay)-(bx,by) a otra calle o a un cauce que no comparte nudo con él? 0 no · 1 calle · 2 agua */
function crossesWhat(ax, ay, bx, by, overBridges) {
  let res = 0; const rx = bx - ax, ry = by - ay;
  for (let j = Math.max(0, ((Math.min(ay, by) / CELL) | 0) - 1); j <= Math.min(W.ly - 1, ((Math.max(ay, by) / CELL) | 0) + 1); j++) for (let i = Math.max(0, ((Math.min(ax, bx) / CELL) | 0) - 1); i <= Math.min(W.lx - 1, ((Math.max(ax, bx) / CELL) | 0) + 1); i++) {
    const R = W.cellR[j * W.lx + i]; if (!R) continue;
    for (let o = 0; o < R.length; o += RSZ) { if ((R[o + 8] & 2) && !overBridges) continue; const sx = R[o + 3] - R[o], sy = R[o + 4] - R[o + 1], den = sx * ry - sy * rx; if (Math.abs(den) < 1e-6) continue;
      const t = ((ax - R[o]) * ry - (ay - R[o + 1]) * rx) / den, u = ((ax - R[o]) * sy - (ay - R[o + 1]) * sx) / den; if (t > .001 && t < .999 && u > .03 && u < .97) { if (R[o + 6] === 3 || R[o + 6] === 4) res = Math.max(res, 2); else if (R[o + 6] <= 2 || R[o + 6] === 6) return 1; } }
  }
  return res;
}
/* Pasos deprimidos. El tramo cubierto baja hasta 5,2 m y las calles que llegan a él descienden en rampa dentro de una trinchera.
   Solo se hunden los que tienen sitio para la rampa antes del primer cruce; los demás siguen a nivel, con la otra vía en puente.
   Cada vía guarda sus tramos hundidos como [distancia, hondura, distancia, hondura] medidos a lo largo de ella. */
function sinkUnderpasses(nn) {
  W.portals = []; W.sunk = [];
  const at = new Array(nn).fill(null), arms = new Uint8Array(nn);
  for (const P of W.ways) { const N = P.nid, n = N.length; for (let k = 0; k < n; k++) if (N[k] >= 0) { (at[N[k]] || (at[N[k]] = [])).push(P, k); arms[N[k]] = Math.min(250, arms[N[k]] + (k === 0 || k === n - 1 ? 1 : 2)); } }
  const cum = P => { if (!P.cum) { const n = P.length / 2, c = P.cum = new Float32Array(n); for (let k = 1; k < n; k++) c[k] = c[k - 1] + Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]); } return P.cum; };
  /* sigue la calle que sale de un extremo del paso, hasta lim metros; llama f(vía, dA, dB, sA, sB) por tramo. Devuelve [recorrido, causa]: 0 llegó · 1 se acaba la calle · 2 cruce */
  const walk = (P0, end, lim, f) => {
    let cur = P0, k = end, s = 0;
    for (let g = 0; g < 40; g++) {
      const N = cur.nid[k], c = N >= 0 ? at[N] : null; let nx = null, nk = 0, cnt = 0;
      if (c) for (let e = 0; e < c.length; e += 2) if (c[e] !== cur) { nx = c[e]; nk = c[e + 1]; cnt++; }
      if (!nx) return [s, 1]; if (arms[N] > 2 || cnt > 1) return [s, 2];
      const n2 = nx.length / 2; if ((nx.fl & 2) || nx.kind === 2 || nx.cls > 2) return [s, 1]; if (nk !== 0 && nk !== n2 - 1) return [s, 2];
      const C = cum(nx), dir = nk === 0 ? 1 : -1; let k2 = nk;
      for (;;) { const k3 = k2 + dir; if (k3 < 0 || k3 >= n2) break; const seg = Math.abs(C[k3] - C[k2]), take = Math.min(seg, lim - s); if (f && take > 0) f(nx, C[k2], C[k2] + dir * take, s, s + take); s += take; if (s >= lim - .001) return [s, 0];
        k2 = k3; const N2 = nx.nid[k2]; if (k2 !== 0 && k2 !== n2 - 1 && N2 >= 0 && arms[N2] > 2) return [s, 2]; }
      cur = nx; k = k2;
    }
    return [s, 0];
  };
  for (const P of W.ways) {
    if (P.kind !== 2 || P.cls > 1 || P.hw < 3) continue; const n = P.length / 2; let rail = false;
    for (let k = 0; k < n; k++) if (W.gm && W.gm[clamp((P[k * 2 + 1] / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((P[k * 2] / CELL) | 0, 0, W.lx - 1)]) rail = true;
    if (rail) continue;
    const ends = [0, n - 1], av = ends.map(e => { const r = walk(P, e, 130, null); return Math.min(70, r[0] - (r[1] === 2 ? 7 : r[1] === 1 ? 1 : 0)); }), D = Math.min(5.2, .15 * Math.min(av[0], av[1]));
    if (D < 3.2) continue;
    const len = cum(P)[n - 1]; P.sinks = [[0, D, len, D]]; P.covered = true; W.sunk.push({ P, D });
    ends.forEach((e, i) => { const Lr = Math.min(av[i], Math.max(D / .08, 30)), dep = s2 => D * Math.max(0, 1 - s2 / Lr), o = e === 0 ? 1 : n - 2;
      walk(P, e, Lr, (Q, dA, dB, sA, sB) => { (Q.sinks || (Q.sinks = [])).push(dA < dB ? [dA, dep(sA), dB, dep(sB)] : [dB, dep(sB), dA, dep(sA)]); });
      const dx = P[e * 2] - P[o * 2], dy = P[e * 2 + 1] - P[o * 2 + 1], l = Math.hypot(dx, dy) || 1; W.portals.push({ x: P[e * 2], y: P[e * 2 + 1], tx: dx / l, ty: dy / l, hw: P.hw, D }); });
    /* el tramo cubierto deja de contar como calle a la vista: ni puentes que lo salven ni farolas encima */
    const on = (x, y) => { for (let k = 1; k < n; k++) { const ax = P[k * 2 - 2], ay = P[k * 2 - 1], sx = P[k * 2] - ax, sy = P[k * 2 + 1] - ay, t = clamp(((x - ax) * sx + (y - ay) * sy) / (sx * sx + sy * sy || 1), 0, 1); if (Math.hypot(ax + sx * t - x, ay + sy * t - y) < .06) return true; } return false; };
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = 0; k < n; k++) { x0 = Math.min(x0, P[k * 2]); x1 = Math.max(x1, P[k * 2]); y0 = Math.min(y0, P[k * 2 + 1]); y1 = Math.max(y1, P[k * 2 + 1]); }
    for (let j = Math.max(0, ((y0 / CELL) | 0) - 1); j <= Math.min(W.ly - 1, ((y1 / CELL) | 0) + 1); j++) for (let i = Math.max(0, ((x0 / CELL) | 0) - 1); i <= Math.min(W.lx - 1, ((x1 / CELL) | 0) + 1); i++) { const R = W.cellR[j * W.lx + i]; if (!R) continue;
      for (let o = 0; o < R.length; o += RSZ) if (R[o + 6] === P.cls && R[o + 7] === P.hw && on(R[o], R[o + 1]) && on(R[o + 3], R[o + 4])) R[o + 6] = 7; }
  }
}
/* hondura de una vía a la distancia d de su origen */
export function sinkAt(P, d) { let dep = 0; if (P.sinks) for (const s of P.sinks) if (d >= s[0] - .01 && d <= s[2] + .01) dep = Math.max(dep, lerp(s[1], s[3], s[2] > s[0] ? clamp((d - s[0]) / (s[2] - s[0]), 0, 1) : 0)); return dep; }
/* ¿se cortan dos vías? */
function waysCross(A, B) { const na = A.length / 2, nb = B.length / 2;
  for (let i = 1; i < na; i++) { const ax = A[i * 2 - 2], ay = A[i * 2 - 1], rx = A[i * 2] - ax, ry = A[i * 2 + 1] - ay; for (let j = 1; j < nb; j++) { const bx = B[j * 2 - 2], by = B[j * 2 - 1], sx = B[j * 2] - bx, sy = B[j * 2 + 1] - by, den = rx * sy - ry * sx; if (Math.abs(den) < 1e-6) continue; const t = ((bx - ax) * sy - (by - ay) * sx) / den, u = ((bx - ax) * ry - (by - ay) * rx) / den; if (t > 0 && t < 1 && u > 0 && u < 1) return true; } }
  return false; }
/* Puentes largos que el mapa trae como una sola recta y sin cota oficial: su perfil a mano. `a` y `b` son los extremos de la vía en el mapa
   y `pf` son pares (fracción del largo, subida en metros sobre la cuerda tendida entre los dos extremos).
   · Carrera 9 sobre la avenida del Ferrocarril (Pereira): sale a nivel de la calle 10, pasa sobre la avenida y la vía, y baja a la calle 12
     entre dos calzadas de servicio (Street View, marzo de 2024). Con una sola subida para toda la recta quedaba 5 m en el aire en las dos puntas.
   · Puente Barranquero (calle 13, barranquero.js): sale a ras de la carrera 12 Bis, sube al 4 % hasta el lomo y sigue en rampa hacia la calle 12.
     Subido entero, la rampa llegaba hasta la Circunvalar y la calle 13 trepaba desde ella entre dos muros. */
const PERFILES = [{ a: [3733, 3277], b: [3490, 3307], pf: [0, 0, .1, 1.4, .2, 2.6, .32, 3.8, .45, 3.8, .6, 2.7, .8, 1, 1, 0] },
  { a: [3424, 2953], b: [3430, 3050], pf: [0, 0, .1, .6, .2, 1.45, .3, 2.3, .4, 3.2, .52, 4.3, .66, 5.55, .8, 6.6, .9, 7, 1, 7] }];
/* Puentes. El relieve de 30 m no ve ni las quebradas ni los pasos elevados, así que cada puente se clasifica por lo que cruza:
   sobre una vaguada honda queda tendido de estribo a estribo; sobre otra calle o sobre la vía sube 6 m; sobre una quebrada, 1,4 m.
   Las calles que llegan a él suben en rampa (7 %). */
function liftBridges(nn) {
  const SL = .07, at = new Array(nn).fill(null), q = [], REAL = new Map(); if (typeof PPUENTES !== 'undefined') for (const r of PPUENTES.b) REAL.set(r[0] + ',' + r[1] + ',' + r[2] + ',' + r[3], r);
  for (const P of W.ways) { const N = P.nid; for (let k = 0; k < N.length; k++) if (N[k] >= 0) (at[N[k]] || (at[N[k]] = [])).push(P, k); }
  for (const P of W.ways) {
    if (!(P.fl & 2) || P.cls === 3 || P.cls === 4) continue; const n = P.length / 2, zA = gz(P[0], P[1]), zB = gz(P[n * 2 - 2], P[n * 2 - 1]), up2 = P.layer >= 2; let tot = 0, d = 0, drop = 0, what = 0;
    for (let k = 1; k < n; k++) tot += Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]);
    /* puente con perfil a mano: sale a nivel de sus dos extremos y hace la joroba sobre lo que cruza (si pasa sobre la vía, la libra) */
    if (P.hand && tot > 0) { const pf = P.hand; let dd = 0, top = 0;
      for (let k = 0; k < n; k++) { if (k) dd += Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]); const f = dd / tot; let e = 2; while (e < pf.length - 2 && pf[e] < f) e += 2; const f0 = pf[e - 2], f1 = pf[e]; P.lift[k] = lerp(pf[e - 1], pf[e + 1], f1 > f0 ? clamp((f - f0) / (f1 - f0), 0, 1) : 0); if (P.lift[k] > top) top = P.lift[k]; }
      const rc = W.railClear ? W.railClear(P, zA, zB, tot) : 0; if (rc > top && top > 0) for (let k = 0; k < n; k++) P.lift[k] *= rc / top;
      P.real = true; P.over = true; q.push(P, 0, P, n - 1); continue; }
    /* puente con cota oficial del tablero: su perfil real manda sobre la altura estimada */
    const rec = REAL.get(P[0] + ',' + P[1] + ',' + P[n * 2 - 2] + ',' + P[n * 2 - 1]);
    if (rec && tot > 0 && P.cls !== 5) { const pf = rec[4], rc = W.railClear ? W.railClear(P, zA, zB, tot) : 0; let dd = 0, top = 0;
      for (let k = 0; k < n; k++) { if (k) dd += Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]); const f = dd / tot * 1000; let e = 2; while (e < pf.length - 2 && pf[e] < f) e += 2;
        const f0 = pf[e - 2], f1 = pf[e], z = lerp(pf[e - 1], pf[e + 1], f1 > f0 ? clamp((f - f0) / (f1 - f0), 0, 1) : 0) / 10; P.lift[k] = z - lerp(zA, zB, dd / tot) - .35; if (rc > 0 && P.lift[k] < rc) P.lift[k] = rc; if (P.lift[k] > top) top = P.lift[k]; }
      P.real = true; P.over = top > 3; q.push(P, 0, P, n - 1); W.realBridges = (W.realBridges || 0) + 1; continue; }
    for (let k = 1; k < n; k++) { d += Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]); drop = Math.max(drop, lerp(zA, zB, d / (tot || 1)) - gz(P[k * 2], P[k * 2 + 1])); const cw = crossesWhat(P[k * 2 - 2], P[k * 2 - 1], P[k * 2], P[k * 2 + 1], up2); what = Math.max(what, cw === 1 ? 3 : cw); }
    /* pasarela peatonal: a 5,6 m sobre la calle, con sus escaleras en los extremos (no arrastra rampas) */
    if (P.cls === 5) { const need = Math.max(drop >= 4.2 ? 0 : 5.6 - Math.max(0, drop), W.railClear ? W.railClear(P, zA, zB, tot) : 0); if (need > .3 && tot > 6) { P.lift.fill(need); P.foot = true; } continue; }
    let need = drop >= 4.2 ? 0 : what === 3 ? 6.2 - drop : what === 2 ? 1.4 : .5; if (up2) need = (drop >= 4.2 ? 0 : Math.max(need, 6.2)) + (P.layer - 1) * 6;   /* segundo nivel: un piso más arriba */
    if (W.railClear) need = Math.max(need, W.railClear(P, zA, zB, tot));
    for (const S of W.sunk) if (S.D < 5.1 && waysCross(P, S.P)) need = Math.max(need, 5.9 - S.D);   /* deprimido poco hondo: el resto del gálibo lo pone el puente */
    P.over = what === 3 || need > 3; if (need < .2) continue; P.lift.fill(need); q.push(P, 0, P, n - 1);
  }
  /* ¿la vía P2 sale de lado de la rampa PP, y no la continúa? Entonces baja más fuerte (hasta el 18 %) para llegar al suelo antes del siguiente cruce: la rampa de un puente no levanta la calle de atrás */
  const LADO = new Set(), dir = (P, k, d, o) => { const n = P.length / 2, j = k + d; if (j < 0 || j >= n) return false; const x = P[j * 2] - P[k * 2], y = P[j * 2 + 1] - P[k * 2 + 1], l = Math.hypot(x, y) || 1; o[0] = x / l; o[1] = y / l; return true; }, oa = [0, 0], ob = [0, 0];
  const deLado = (PP, kk, P2, k2) => { for (const a of [-1, 1]) for (const b of [-1, 1]) if (dir(PP, kk, a, oa) && dir(P2, k2, b, ob) && oa[0] * ob[0] + oa[1] * ob[1] < -.8) return false; return true; };
  while (q.length) {
    const k0 = q.pop(), P = q.pop(), L = P.lift[k0], n = P.length / 2, spread = (PP, kk, val) => { const N = PP.nid[kk]; if (N < 0) return; const A = at[N]; for (let e = 0; e < A.length; e += 2) { const P2 = A[e], k2 = A[e + 1]; if (P2 !== PP && !(P2.fl & 2) && P2.lift[k2] < val - .02) { P2.lift[k2] = val; if (deLado(PP, kk, P2, k2)) LADO.add(P2); q.push(P2, k2); } } };
    spread(P, k0, L); if (P.fl & 2) continue;
    const sl = P.layer >= 1 && P.kind === 4 ? 0 : SL;
    for (const dk of [-1, 1]) { let cur = L, pk = k0, s2 = sl;
      if (sl && LADO.has(P)) { let d = 0; for (let k = k0 + dk; k >= 0 && k < n; k += dk) { d += Math.hypot(P[k * 2] - P[(k - dk) * 2], P[k * 2 + 1] - P[(k - dk) * 2 + 1]); if (P.nid[k] >= 0 && at[P.nid[k]].length > 2) break; } if (d > 0) s2 = clamp(L / d * 1.02, sl, .18); }
      for (let k = k0 + dk; k >= 0 && k < n; k += dk) { cur -= s2 * Math.hypot(P[k * 2] - P[pk * 2], P[k * 2 + 1] - P[pk * 2 + 1]); if (cur < .12 || cur <= P.lift[k] + .01) break; P.lift[k] = cur; spread(P, k, cur); pk = k; } }
  }
}
/* cruces de calles: nudos con tres o más brazos */
function junctions(NX, NA, NH, NCL) {
  const J = W.junc = [], grid = W.juncGrid = new Map(), lift = new Float32Array(NA.length), mask = W.juncMask = new Uint8Array(W.lx * W.ly);
  for (const P of W.ways) { const N = P.nid; for (let k = 0; k < N.length; k++) if (N[k] >= 0 && P.lift[k] > lift[N[k]]) lift[N[k]] = P.lift[k]; }
  for (let i = 0; i < NA.length; i++) { if (NA[i] < 3 || NH[i] < 1.2) continue; const x = NX[i * 2], y = NX[i * 2 + 1], k = ((x / 40) | 0) * 4096 + ((y / 40) | 0); J.push({ x, y, r: NH[i] + .4, lift: lift[i], cls: NCL[i], arms: NA[i], nid: i }); (grid.get(k) || grid.set(k, []).get(k)).push(J.length - 1);
    for (let b = Math.max(0, ((y / CELL) | 0) - 1); b <= Math.min(W.ly - 1, ((y / CELL) | 0) + 1); b++) for (let a2 = Math.max(0, ((x / CELL) | 0) - 1); a2 <= Math.min(W.lx - 1, ((x / CELL) | 0) + 1); a2++) mask[b * W.lx + a2] = 1; }
}
/* distancia de un punto al borde del cruce más cercano (negativa dentro); deja el cruce en juncNear.j */
/* ¿cae (x, y) dentro de la calzada de alguna calle a nivel? (para que el andén de una calle no pise el asfalto de otra donde se juntan en ángulo) */
export function inRoad(x, y) {
  const lx = W.lx, ly = W.ly, ci0 = clamp((x / CELL) | 0, 0, lx - 1), cj0 = clamp((y / CELL) | 0, 0, ly - 1);
  for (let j = Math.max(0, cj0 - 1); j <= Math.min(ly - 1, cj0 + 1); j++) for (let i = Math.max(0, ci0 - 1); i <= Math.min(lx - 1, ci0 + 1); i++) {
    const R = W.cellR[j * lx + i]; if (!R) continue;
    for (let o = 0; o < R.length; o += RSZ) { if (R[o + 6] > 2 || (R[o + 8] & 2)) continue; const sx = R[o + 3] - R[o], sy = R[o + 4] - R[o + 1], t = clamp(((x - R[o]) * sx + (y - R[o + 1]) * sy) / (sx * sx + sy * sy || 1), 0, 1); if (Math.hypot(R[o] + sx * t - x, R[o + 1] + sy * t - y) < R[o + 7] - .3) return true; } }
  return false;
}
/* Árboles del mapa que caen en plena calzada (el punto quedó corrido, o la calle se dibuja más ancha de lo que es): se quitan, que por ahí pasan carros.
   Los que un sitio plantó a propósito (W.forceTree) se quedan. */
export function despejaCalzada() {
  let n = 0; if (!W.cellPT) return n; for (let c = 0; c < W.cellPT.length; c++) { const T = W.cellPT[c]; if (!T) continue; const Q = []; for (let k = 0; k < T.length; k += 2) { if (inRoad(T[k], T[k + 1]) && !(W.forceTree && W.forceTree.has(Math.round(T[k] * 2) + '_' + Math.round(T[k + 1] * 2)))) { n++; continue; } Q.push(T[k], T[k + 1]); } if (Q.length < T.length) W.cellPT[c] = Q; } return n;
}
/* ¿Pasa por (x, y), entre z + 0,25 y z + alto, la rampa o el tablero de otra calle? Para no dejar carros ni farolas atravesados por un puente. */
let RAMP = null;
export function rampOver(x, y, z, alto) {
  if (!RAMP) { RAMP = new Map(); for (const P of W.ways) { const n = P.length / 2; for (let k = 0; k < n - 1; k++) { if (P.lift[k] < .3 && P.lift[k + 1] < .3) continue;
    const ax = P[k * 2], ay = P[k * 2 + 1], bx = P[k * 2 + 2], by = P[k * 2 + 3], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 24)); let last = -1;
    for (let q = 0; q <= m; q++) { const key = ((ax + (bx - ax) * q / m) / 32 | 0) * 4096 + ((ay + (by - ay) * q / m) / 32 | 0); if (key === last) continue; last = key; (RAMP.get(key) || RAMP.set(key, []).get(key)).push(P, k); } } } }
  /* el tablero del viaducto César Gaviria (recto, 26,8 m de ancho) no cabe en la media calzada que le da el mapa */
  { const V = M.viaducto; if (V && V.p) { const a = V.p[0], b = V.p[V.p.length - 1], sx = b[0] - a[0], sy = b[1] - a[1], l2 = sx * sx + sy * sy, t = ((x - a[0]) * sx + (y - a[1]) * sy) / l2;
      if (t > 0 && t < 1 && Math.abs((x - a[0]) * sy - (y - a[1]) * sx) / Math.sqrt(l2) < 14.8) { const top = lerp(V.za, V.zb, t); if (top > z + .25 && top - 2.2 < z + alto) return true; } } }
  const ci = x / 32 | 0, cj = y / 32 | 0;
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const a = RAMP.get(i * 4096 + j); if (!a) continue;
    for (let o = 0; o < a.length; o += 2) { const P = a[o], k = a[o + 1], ax = P[k * 2], ay = P[k * 2 + 1], sx = P[k * 2 + 2] - ax, sy = P[k * 2 + 3] - ay, t = clamp(((x - ax) * sx + (y - ay) * sy) / (sx * sx + sy * sy || 1), 0, 1), px = ax + sx * t, py = ay + sy * t;
      if (Math.hypot(px - x, py - y) > P.hw + 1.3) continue; const top = gz(px, py) + lerp(P.lift[k], P.lift[k + 1], t); if (top > z + .25 && top < z + alto) return true; } }
  return false;
}
export function juncNear(x, y) {
  let best = 99; juncNear.j = null; if (!W.juncMask[clamp((y / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((x / CELL) | 0, 0, W.lx - 1)]) return best; const a = (x / 40) | 0, b = (y / 40) | 0;
  for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const L = W.juncGrid.get(i * 4096 + j); if (L) for (const q of L) { const J = W.junc[q], d = Math.hypot(J.x - x, J.y - y) - J.r; if (d < best) { best = d; juncNear.j = J; } } }
  return best;
}
