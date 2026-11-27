/* El mundo: relieve, usos del suelo, calles, edificios, zonas y puntos, descomprimidos del paquete de datos.
   Metros: x al este, y al norte, z sobre el nivel del mar. El origen es la esquina suroeste del relieve fino. */
import { clamp, hash2, vnoise, lerp } from './util.js';
import { BRIDGE_INFO, BRIDGE_NAMES, ROAD_TUNNELS } from './gfx/bridgedata.js';
/* global PMETA, PBLOB, PIGAC */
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
export function gzRaw(x, y) {   /* altura del relieve, sin explanar */
  const fx = x / 30, fy = y / 30;
  if (fx >= 0 && fy >= 0 && fx < W.nx - 1 && fy < W.ny - 1) {
    const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * W.nx + i, H = W.H;
    return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + W.nx] * (1 - u) + H[k + W.nx + 1] * u) * v;
  }
  return gzFar(x, y);
}
/* altura del suelo: el relieve, con la explanación de la vía (terraplenes y trincheras) donde la hay */
export function gz(x, y) {
  const z = gzRaw(x, y), m = W.gm; if (!m) return z;
  const i = (x / CELL) | 0, j = (y / CELL) | 0; if (i < 0 || j < 0 || i >= W.lx || j >= W.ly || !m[j * W.lx + i]) return z;
  return W.grade(x, y, z);
}
export function gzFar(x, y) {
  const fx = clamp((x - W.cx0) / W.cs, 0, W.cnx - 1.001), fy = clamp((y - W.cy0) / W.cs, 0, W.cny - 1.001);
  const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * W.cnx + i, H = W.HF;
  return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + W.cnx] * (1 - u) + H[k + W.cnx + 1] * u) * v;
}
export const cellAt = (x, y) => clamp((y / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((x / CELL) | 0, 0, W.lx - 1);
/* usos del suelo: 0 campo · 1 bosque · 2 urbano · 3 industrial · 4 parque · 5 agua · 6 cultivo */
const RWD = [9, 7, 5.8, 16, 4];

export async function loadWorld(say, mid) {
  say('Descomprimiendo el relieve');
  const [dem, far, land, roads0, bld, zon] = await Promise.all(['dem', 'far', 'land', 'roads', 'bld', 'zones'].map(k => inflate(PBLOB[k])));
  /* los pasos deprimidos, que el mapa empaquetado no trae, se añaden como calles a nivel y en su mismo formato */
  const roads = (() => { const ex = []; for (const t of ROAD_TUNNELS) { if (t[0] !== 0) continue; const p = t[5], n = p.length / 2; ex.push(t[1], Math.round(t[2] * 4), t[3], t[4] & 255, t[4] >> 8, n & 255, n >> 8); for (let k = 0; k < n * 2; k++) ex.push(p[k] & 255, p[k] >> 8); } const o = new Uint8Array(roads0.length + ex.length); o.set(roads0); o.set(ex, roads0.length); return o; })();
  Object.assign(W, { nx: M.nx, ny: M.ny, cnx: M.cnx, cny: M.cny, cs: M.cs, cx0: M.cx0, cy0: M.cy0, lx: M.lx, ly: M.ly, XM: (M.nx - 1) * 30, YM: (M.ny - 1) * 30 });
  W.H = gridOf(dem, M.nx, M.ny, 2, 1000); W.HF = gridOf(far, M.cnx, M.cny, 1, 0); W.LC = land;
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
  const nid = (x, y, hw, cls, arms) => { const k = x * 65536 + y; let id = nodeId.get(k); if (id === undefined) { id = NA.length; nodeId.set(k, id); NX.push(x, y); NA.push(0); NH.push(0); NCL.push(9); } NA[id] += arms; if (hw > NH[id]) NH[id] = hw; if (cls < NCL[id]) NCL[id] = cls; return id; };
  for (let o = 0; o < roads.length;) {
    const cls = roads[o], hw = roads[o + 1] / 4, fl = roads[o + 2], ni = dv.getUint16(o + 3, true), n0 = dv.getUint16(o + 5, true); o += 7;
    const water = cls === 3 || cls === 4; let R = [], N = [];
    for (let k = 0; k < n0; k++, o += 4) { const x = dv.getUint16(o, true), y = dv.getUint16(o + 2, true); R.push(x, y); N.push(water || cls === 5 ? -1 : nid(x, y, hw, cls, k === 0 || k === n0 - 1 ? 1 : 2)); }
    const info = water ? null : bFind(R[0], R[1], R[n0 * 2 - 2], R[n0 * 2 - 1]);
    if (!water && W.railFix) { const f = W.railFix(R, N, hw, fl); R = f.R; N = f.N; for (let k = 0; k < N.length; k++) if (N[k] >= 0) { NX[N[k] * 2] = R[k * 2]; NX[N[k] * 2 + 1] = R[k * 2 + 1]; } }
    const n = R.length / 2, P = new Float32Array(R); P.nid = Int32Array.from(N); P.cls = cls; P.hw = hw; P.fl = fl; P.lift = new Float32Array(n); P.layer = info ? info[4] : 0; P.kind = info ? info[5] : -1; P.struct = info ? info[7] : 0; W.ways.push(P); let px = 0, py = 0;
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
  sinkUnderpasses(NA.length); liftBridges(NA.length); junctions(NX, NA, NH, NCL);

  /* edificios */
  say('Leyendo ' + M.nb.toLocaleString('es-CO') + ' edificios');
  const nb = M.nb, bN = new Uint8Array(nb), bOff = new Uint32Array(nb + 1), bKind = new Uint8Array(nb), bSeed = new Uint8Array(nb), bH = new Float32Array(nb), bAttr = new Uint8Array(nb), bRect = new Uint8Array(nb), bRoofT = new Uint8Array(nb), bRGB = new Uint8Array(nb * 3);
  let tot = 0; for (let o = 0, b = 0; b < nb; b++) { const n = bld[o] & 127, w = bld[o] & 128; tot += n; o += 10 + (bld[o + 9] & 16 ? 3 : 0) + (n - 1) * (w ? 4 : 2); }
  const V = new Float32Array(tot * 2), bCx = new Float32Array(nb), bCy = new Float32Array(nb), bZ0 = new Float32Array(nb), bZ1 = new Float32Array(nb), bR = new Float32Array(nb), bCell = new Uint32Array(nb), cnt = new Uint32Array(NC + 1);
  const dvb = new DataView(bld.buffer, bld.byteOffset, bld.byteLength);
  /* altura real de los edificios de Pereira (cartografía 1:1.000 del IGAC): manda sobre la del mapa */
  const IG = typeof PIGAC !== 'undefined' && PIGAC.h ? await inflate(PIGAC.h) : null; W.bReal = IG;
  for (let o = 0, b = 0, vo = 0; b < nb; b++) {
    const n = bld[o] & 127, w = bld[o] & 128; bN[b] = n; bOff[b] = vo; bH[b] = IG && IG[b] ? IG[b] / 2 : bld[o + 1] / 2; bKind[b] = bld[o + 2] & 7; bSeed[b] = bld[o + 2] >> 3; bAttr[b] = bld[o + 9];
    let x = bld[o + 3] | bld[o + 4] << 8 | bld[o + 5] << 16, y = bld[o + 6] | bld[o + 7] << 8 | bld[o + 8] << 16; if (bAttr[b] & 16) { bRGB[b * 3] = bld[o + 10]; bRGB[b * 3 + 1] = bld[o + 11]; bRGB[b * 3 + 2] = bld[o + 12]; } o += 10 + (bAttr[b] & 16 ? 3 : 0);
    let sx = 0, sy = 0, z0 = 1e9, zh = -1e9;
    for (let k = 0; k < n; k++) {
      if (k) { if (w) { x += dvb.getInt16(o, true); y += dvb.getInt16(o + 2, true); o += 4; } else { x += dvb.getInt8(o); y += dvb.getInt8(o + 1); o += 2; } }
      V[(vo + k) * 2] = x / 2; V[(vo + k) * 2 + 1] = y / 2; sx += x / 2; sy += y / 2;
    }
    const cx = sx / n, cy = sy / n; let r = 0;
    for (let k = 0; k < n; k++) { const ax = V[(vo + k) * 2], ay = V[(vo + k) * 2 + 1], g = gz(ax, ay); z0 = Math.min(z0, g); zh = Math.max(zh, g); r = Math.max(r, Math.hypot(ax - cx, ay - cy)); }
    if (r < 9 && bH[b] > 22 && !(IG && IG[b])) { bH[b] = 5; bKind[b] = 0; }   /* quioscos y monumentos que el mapa trae con alturas imposibles */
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
    if (p[0] === 8) { const ci = cellAt(p[1], p[2]); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(p[1], p[2]); continue; }
    const key = clamp((p[2] / CHUNK) | 0, 0, W.gy - 1) * W.gx + clamp((p[1] / CHUNK) | 0, 0, W.gx - 1); (W.chunkPts.get(key) || W.chunkPts.set(key, []).get(key)).push(p);
  }
  W.ready = true;
}

/* color del suelo en un punto: usos del suelo mezclados con suavidad (y con el borde deformado, para que no se vean cuadros),
   bosque en las laderas, roca en lo más empinado */
export const LCOL = [[88, 124, 58], [38, 80, 44], [108, 120, 88], [124, 124, 114], [78, 128, 62], [58, 100, 120], [98, 122, 56]];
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
/* Puentes. El relieve de 30 m no ve ni las quebradas ni los pasos elevados, así que cada puente se clasifica por lo que cruza:
   sobre una vaguada honda queda tendido de estribo a estribo; sobre otra calle o sobre la vía sube 6 m; sobre una quebrada, 1,4 m.
   Las calles que llegan a él suben en rampa (7 %). */
function liftBridges(nn) {
  const SL = .07, at = new Array(nn).fill(null), q = [];
  for (const P of W.ways) { const N = P.nid; for (let k = 0; k < N.length; k++) if (N[k] >= 0) (at[N[k]] || (at[N[k]] = [])).push(P, k); }
  for (const P of W.ways) {
    if (!(P.fl & 2) || P.cls === 3 || P.cls === 4) continue; const n = P.length / 2, zA = gz(P[0], P[1]), zB = gz(P[n * 2 - 2], P[n * 2 - 1]), up2 = P.layer >= 2; let tot = 0, d = 0, drop = 0, what = 0;
    for (let k = 1; k < n; k++) tot += Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]);
    for (let k = 1; k < n; k++) { d += Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]); drop = Math.max(drop, lerp(zA, zB, d / (tot || 1)) - gz(P[k * 2], P[k * 2 + 1])); const cw = crossesWhat(P[k * 2 - 2], P[k * 2 - 1], P[k * 2], P[k * 2 + 1], up2); what = Math.max(what, cw === 1 ? 3 : cw); }
    /* pasarela peatonal: a 5,6 m sobre la calle, con sus escaleras en los extremos (no arrastra rampas) */
    if (P.cls === 5) { const need = Math.max(drop >= 4.2 ? 0 : 5.6 - Math.max(0, drop), W.railClear ? W.railClear(P, zA, zB, tot) : 0); if (need > .3 && tot > 6) { P.lift.fill(need); P.foot = true; } continue; }
    let need = drop >= 4.2 ? 0 : what === 3 ? 6.2 - drop : what === 2 ? 1.4 : .5; if (up2) need = (drop >= 4.2 ? 0 : Math.max(need, 6.2)) + (P.layer - 1) * 6;   /* segundo nivel: un piso más arriba */
    if (W.railClear) need = Math.max(need, W.railClear(P, zA, zB, tot));
    for (const S of W.sunk) if (S.D < 5.1 && waysCross(P, S.P)) need = Math.max(need, 5.9 - S.D);   /* deprimido poco hondo: el resto del gálibo lo pone el puente */
    P.over = what === 3 || need > 3; if (need < .2) continue; P.lift.fill(need); q.push(P, 0, P, n - 1);
  }
  while (q.length) {
    const k0 = q.pop(), P = q.pop(), L = P.lift[k0], n = P.length / 2, spread = (PP, kk, val) => { const N = PP.nid[kk]; if (N < 0) return; const A = at[N]; for (let e = 0; e < A.length; e += 2) { const P2 = A[e], k2 = A[e + 1]; if (P2 !== PP && !(P2.fl & 2) && P2.lift[k2] < val - .02) { P2.lift[k2] = val; q.push(P2, k2); } } };
    spread(P, k0, L); if (P.fl & 2) continue;
    const sl = P.layer >= 1 && P.kind === 4 ? 0 : SL;
    for (const dk of [-1, 1]) { let cur = L, pk = k0; for (let k = k0 + dk; k >= 0 && k < n; k += dk) { cur -= sl * Math.hypot(P[k * 2] - P[pk * 2], P[k * 2 + 1] - P[pk * 2 + 1]); if (cur < .12 || cur <= P.lift[k] + .01) break; P.lift[k] = cur; spread(P, k, cur); pk = k; } }
  }
}
/* cruces de calles: nudos con tres o más brazos */
function junctions(NX, NA, NH, NCL) {
  const J = W.junc = [], grid = W.juncGrid = new Map(), lift = new Float32Array(NA.length), mask = W.juncMask = new Uint8Array(W.lx * W.ly);
  for (const P of W.ways) { const N = P.nid; for (let k = 0; k < N.length; k++) if (N[k] >= 0 && P.lift[k] > lift[N[k]]) lift[N[k]] = P.lift[k]; }
  for (let i = 0; i < NA.length; i++) { if (NA[i] < 3 || NH[i] < 1.2) continue; const x = NX[i * 2], y = NX[i * 2 + 1], k = ((x / 40) | 0) * 4096 + ((y / 40) | 0); J.push({ x, y, r: NH[i] + .4, lift: lift[i], cls: NCL[i], arms: NA[i] }); (grid.get(k) || grid.set(k, []).get(k)).push(J.length - 1);
    for (let b = Math.max(0, ((y / CELL) | 0) - 1); b <= Math.min(W.ly - 1, ((y / CELL) | 0) + 1); b++) for (let a2 = Math.max(0, ((x / CELL) | 0) - 1); a2 <= Math.min(W.lx - 1, ((x / CELL) | 0) + 1); a2++) mask[b * W.lx + a2] = 1; }
}
/* distancia de un punto al borde del cruce más cercano (negativa dentro); deja el cruce en juncNear.j */
export function juncNear(x, y) {
  let best = 99; juncNear.j = null; if (!W.juncMask[clamp((y / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((x / CELL) | 0, 0, W.lx - 1)]) return best; const a = (x / 40) | 0, b = (y / 40) | 0;
  for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const L = W.juncGrid.get(i * 4096 + j); if (L) for (const q of L) { const J = W.junc[q], d = Math.hypot(J.x - x, J.y - y) - J.r; if (d < best) { best = d; juncNear.j = J; } } }
  return best;
}
