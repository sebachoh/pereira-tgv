/* Megacable de Pereira: el teleférico urbano que sale del Parque Olaya Herrera hacia el Terminal, la UTP y Villa Santana.
   Trazado, torres y estaciones vienen del mapa (megadata.js). Diez pasajeros por cabina, cabinas cada 110 m a 5 m/s. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, angDiff } from '../util.js';
import { W, gz, gzRaw, inPoly } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { MEGA } from './megadata.js';
import { Geo, tex, findBld } from './landmarks.js';
import { mergeStatic } from './merge.js';
import { cabinaLejos, cabinaCerca, xh, zh, YM } from './megacabina.js';
import { AVES, mallaAves } from './megaaves.js';
import { pilona } from './megapilona.js';
import { estacionOlaya, LOSA, ALZA, EJE_A, uv } from './estacionolaya.js';
import { estacion, PLANTAS } from './megaestaciones.js';
import { hilos } from './hilos.js';

export const CABLE = { cabins: null, n: 0, len: 0, SX: null, SY: null, SZ: null, step: 8, gauge: 2.9, speed: 5, gap: 112, lento: .9, est: [], TX: null, tot: 0, dt: .5, M: 0, fina: null, vidrio: null, aves: null };
const HC = 9.4;   /* altura del cable en las estaciones: deja el piso de la cabina a ras del andén */
/* Cada estación tiene su modelo: Olaya Herrera en gfx/estacionolaya.js y las otras tres en gfx/megaestaciones.js, con la planta y la cota de su andén */
const esOlaya = s => /Olaya/.test(s.n), losa = s => (esOlaya(s) ? LOSA : PLANTAS[s.n].P), alza = s => (esOlaya(s) ? ALZA : PLANTAS[s.n].zf ? PLANTAS[s.n].zf - 4.6 - Math.max(...s.P.map(p => gz(p[0], p[1]))) : 0), ST0 = MEGA.stations[0].k;
const isSt = k => MEGA.stations.some(s => s.k === k);
export function prepMegacable() { for (const s of MEGA.stations) { const cx = s.P.reduce((a, p) => a + p[0], 0) / s.P.length, cy = s.P.reduce((a, p) => a + p[1], 0) / s.P.length, b = findBld(cx, cy, 16); if (b >= 0) W.bHide[b] = 1; } }
/* techo más alto bajo un punto (para que el cable libre los edificios) */
function roofAt(x, y) { let top = -1e9; const li = clamp((x / 60) | 0, 0, W.lx - 1), lj = clamp((y / 60) | 0, 0, W.ly - 1); for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const lc = j * W.lx + i; for (let k = W.bStart[lc]; k < W.bStart[lc + 1]; k++) { const b = W.bIdx[k]; if (!W.bHide[b] && Math.abs(x - W.bCx[b]) < W.bR[b] + 4 && Math.abs(y - W.bCy[b]) < W.bR[b] + 4 && (inPoly(b, x, y) || Math.hypot(x - W.bCx[b], y - W.bCy[b]) < 5)) top = Math.max(top, W.bZ1[b]); } } return top; }
export function buildMegacable() {
  const L = MEGA.line, n = L.length, hz = new Float32Array(n), g = new THREE.Group(); g.name = 'megacable';
  for (let k = 0; k < n; k++) hz[k] = gz(L[k][0], L[k][1]) + (isSt(k) ? (() => { const st = MEGA.stations.find(q => q.k === k); return Math.max(...st.P.map(p => gz(p[0], p[1]))) - gz(L[k][0], L[k][1]) + HC + alza(st); })() : isSt(k - 1) || isSt(k + 1) ? 16 : 27);
  const span = k => Math.hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]), sagOf = l => l * l / 21000, zOn = (k, f) => lerp(hz[k], hz[k + 1], f) - 4 * sagOf(span(k)) * f * (1 - f);
  /* la primera pilona, pegada a la estación, va a la altura del cable que sale de ella y no se mueve;
     se suben las demás hasta que el cable libra el suelo por 9 m y los techos por 7 m */
  hz[ST0 + 1] = hz[ST0] + .25; for (let it = 0; it < 4; it++) for (let k = 0; k < n - 1; k++) { const l = span(k), m = Math.max(2, Math.round(l / 12)); for (let q = 1; q < m; q++) { const f = q / m, x = lerp(L[k][0], L[k + 1][0], f), y = lerp(L[k][1], L[k + 1][1], f), need = Math.max(gzRaw(x, y) + 9, roofAt(x, y) + 7) + 4.8, def = need - zOn(k, f); if (def > 0) { if (!isSt(k) && k !== ST0 + 1) hz[k] = Math.min(hz[k] + def * (1 - f) * 1.2 + .2, gz(L[k][0], L[k][1]) + 62); if (!isSt(k + 1) && k !== ST0) hz[k + 1] = Math.min(hz[k + 1] + def * f * 1.2 + .2, gz(L[k + 1][0], L[k + 1][1]) + 62); } } }
  /* muestreo del eje cada 8 m */
  const SX = [], SY = [], SZ = []; for (let k = 0; k < n - 1; k++) { const l = span(k), m = Math.max(1, Math.round(l / CABLE.step)); for (let q = 0; q < m; q++) { const f = q / m; SX.push(lerp(L[k][0], L[k + 1][0], f)); SY.push(lerp(L[k][1], L[k + 1][1], f)); SZ.push(zOn(k, f)); } } SX.push(L[n - 1][0]); SY.push(L[n - 1][1]); SZ.push(hz[n - 1]);
  CABLE.SX = SX; CABLE.SY = SY; CABLE.SZ = SZ; CABLE.n = SX.length; let len = 0; const SD = CABLE.SD = [0]; for (let k = 1; k < SX.length; k++) { len += Math.hypot(SX[k] - SX[k - 1], SY[k] - SY[k - 1]); SD.push(len); } CABLE.len = len;
  circuito();
  /* el cable, a lo largo de todo el circuito: los dos ramales y la vuelta en cada extremo. En Olaya no llega al fondo: abraza la polea motriz.
     De lejos es una línea; encima lleva un tubo de su grueso real, que es lo que se ve desde la cabina */
  { const { CX, CY, CZ, ida } = CABLE, m = CX.length, R = [], corte = EXT[0] - POLEA, fin = 2 * ida + 8 - corte, tub = [], ix = [], pts = [];   /* las muestras van cada metro */
    for (let k = corte; k < fin; k += 4) R.push([CX[k], CY[k], CZ[k]]); R.push([CX[fin - 1], CY[fin - 1], CZ[fin - 1]]);
    { const a = R[R.length - 1], b = R[0], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, r = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, t0 = Math.atan2(a[1] - cy, a[0] - cx); for (let q = 1; q <= 14; q++) R.push([cx + Math.cos(t0 - q / 14 * Math.PI) * r, cy + Math.sin(t0 - q / 14 * Math.PI) * r, b[2]]); }
    for (let k = 1; k < R.length; k++) pts.push(R[k - 1][0], R[k - 1][2], -R[k - 1][1], R[k][0], R[k][2], -R[k][1]);
    for (let k = 0; k < R.length; k++) { const a = R[Math.max(0, k - 1)], b = R[Math.min(R.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * GRUESO, ny = (b[0] - a[0]) / l * GRUESO, [x, y, z] = R[k]; tub.push(x + nx, z, -y - ny, x, z + GRUESO, -y, x - nx, z, -y + ny, x, z - GRUESO, -y); if (k) for (let q = 0; q < 4; q++) { const i = (k - 1) * 4 + q, j = (k - 1) * 4 + (q + 1) % 4; ix.push(i, j, j + 4, i, j + 4, i + 4); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const ln = hilos(ge, new THREE.LineBasicMaterial({ color: 0x24272c })); ln.frustumCulled = false; g.add(ln);
    const gt = new THREE.BufferGeometry(); gt.setAttribute('position', new THREE.Float32BufferAttribute(tub, 3)); gt.setIndex(ix); gt.computeVertexNormals(); const tb = new THREE.Mesh(gt, new THREE.MeshStandardMaterial({ color: 0x4b5054, roughness: .5, metalness: .7, side: THREE.DoubleSide })); tb.userData.sinChoque = true; tb.frustumCulled = false; g.add(tb); }
  /* pilonas (gfx/megapilona.js), cada una con las pendientes con las que llega y sale el cable */
  { const tw = new THREE.Group(); for (let k = 0; k < n; k++) { if (isSt(k)) continue; const x = L[k][0], y = L[k][1], a = L[k - 1], b = L[k + 1], la = span(k - 1), lb = span(k), p0 = (hz[k] - hz[k - 1] + 4 * sagOf(la)) / la, p1 = (hz[k + 1] - hz[k] - 4 * sagOf(lb)) / lb, u = [(x - a[0]) / la + (b[0] - x) / lb, (y - a[1]) / la + (b[1] - y) / lb];
      tw.add(pilona(x, y, gz(x, y), hz[k], Math.atan2(u[1], u[0]), p0, p1, CABLE.gauge, k === ST0 + 1 ? { n: 12, atras: 8.2 } : {})); }
    const m = mergeStatic(tw); m.name = 'megacable-pilonas'; g.add(m); }
  const IN = sala();
  for (const s of MEGA.stations) { if (esOlaya(s)) { const e = CABLE.est.find(q => q.k === s.k); via(IN, LOSA, e.zg, e.zc, true); { const p = uv(18, 18.95); plano(IN, s, p[0], p[1], e.zp + 4.95, uv(0, 0)[0] - uv(0, 1)[0], uv(0, 0)[1] - uv(0, 1)[1]); } Object.assign(e, estacionOlaya(g, IN, e.zg, dEje, (p, U, z) => ascensor(IN, p[0], p[1], U[0], U[1], z))); continue; }
    /* las otras tres comparten las piezas de aquí: forro, vía, luces, rótulo del andén y ascensor */
    const e = CABLE.est.find(q => q.k === s.k), u = EJE[EJE.length - 1], pi = IN.Q.piso; pi.poly(e.P, e.zf + .02, true); for (let k = pi.uv.length - e.P.length * 2; k < pi.uv.length; k++) pi.uv[k] *= 1.25; via(IN, e.P, e.zg, e.zc);
    Object.assign(e, estacion(g, IN, s.n, e.zf, { cruces, dEje, dentro, fin: [u.x, u.y], ascensor, luces, canto, plano: (I, x, y, z, nx, ny) => plano(I, s, x, y, z, nx, ny), forro: (I, a, b, z0, z1, ciego) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); forro(I, a, b, l, tramos(a, b, l), z0, z1, ciego); } })); }
  for (const k in IN.Q) if (IN.Q[k].idx.length) { const m = IN.Q[k].mesh(IN.M[k], false); if (k === 'vidrio' || k === 'ascensor') m.renderOrder = 4; g.add(m); } for (const m of IN.R) g.add(m);
  /* cabinas */
  const N = Math.floor(CABLE.tot / (CABLE.gap / CABLE.speed)), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .25, envMapIntensity: .8 }), im = CABLE.cabins = new THREE.InstancedMesh(cabinaLejos(), mat, N); im.frustumCulled = false; im.castShadow = true; g.add(im);
  /* las que quedan cerca de la cámara se cambian por otras acristaladas de verdad, con sus bancas, para verse por dentro */
  { const [a, b] = cabinaCerca(), fi = CABLE.fina = new THREE.InstancedMesh(a, mat, NF), vi = CABLE.vidrio = new THREE.InstancedMesh(b, new THREE.MeshStandardMaterial({ color: 0x4a5a61, roughness: .05, metalness: .5, transparent: true, opacity: .38, side: THREE.DoubleSide, depthWrite: false }), NF); for (const m of [im, fi, vi]) m.userData.sinChoque = true;   /* se mueven: su choque lo lleva mundolibre.js; si no, dejan cabinas fantasma quietas en el aire que empujan la cámara */
    for (const m of [fi, vi]) { m.frustumCulled = false; m.count = 0; g.add(m); } fi.castShadow = fi.receiveShadow = true; vi.renderOrder = 5; CABLE.aves = mallaAves(NF, xh, zh, YM); g.add(CABLE.aves.im); TRK.nightMats = (TRK.nightMats || []).concat([CABLE.aves.im.material]); }
  G.scene.add(g); updateMegacable(0);
}

/* ───────── el circuito ─────────
   Las cabinas van todas sobre la misma tabla de tiempos: a 5 m/s por la línea y, al entrar en una estación, casi al paso, para subir y bajar.
   Como todas repiten el mismo horario, cada una con su retraso, nunca se alcanzan. En los dos extremos dan media vuelta dentro de la estación. */
const NF = 14, EXT = [17, 4], POLEA = 10, GRUESO = .03,   /* prolongación del eje en cada extremo; la polea motriz de Olaya, a 10 m de la punta */
  dentro = (P, x, y) => { let r = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > y) !== (P[b][1] > y) && x < (P[b][0] - P[a][0]) * (y - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) r = !r; return r; };
export const enPlanta = dentro;
const aBorde = (P, x, y) => { let d = 1e9; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const ex = P[a][0] - P[b][0], ey = P[a][1] - P[b][1], t = clamp(((x - P[b][0]) * ex + (y - P[b][1]) * ey) / (ex * ex + ey * ey || 1), 0, 1); d = Math.min(d, Math.hypot(P[b][0] + ex * t - x, P[b][1] + ey * t - y)); } return d; };
let EJE = null;   /* el eje entre los dos ramales, cada metro, con sus prolongaciones: { x, y, z, tx, ty } */
function circuito() {
  const { SX, SY, SZ, SD, len, gauge } = CABLE, n = SX.length, uni = (a, b) => { const dx = SX[b] - SX[a], dy = SY[b] - SY[a], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; }, d0 = uni(0, 1), d1 = uni(n - 2, n - 1), Lp = len + EXT[0] + EXT[1], m = Math.round(Lp), E = EJE = []; let k = 0;
  const cen = s => { const d = s - EXT[0]; if (d <= 0) return [SX[0] + d0[0] * d, SY[0] + d0[1] * d, SZ[0]]; if (d >= len) return [SX[n - 1] + d1[0] * (d - len), SY[n - 1] + d1[1] * (d - len), SZ[n - 1]]; if (d < SD[k]) k = 0; while (k < n - 2 && SD[k + 1] < d) k++; const f = (d - SD[k]) / (SD[k + 1] - SD[k] || 1); return [lerp(SX[k], SX[k + 1], f), lerp(SY[k], SY[k + 1], f), lerp(SZ[k], SZ[k + 1], f)]; };
  for (let q = 0; q <= m; q++) { const s = q / m * Lp, c = cen(s), a = cen(Math.max(0, s - 6)), b = cen(Math.min(Lp, s + 6)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; E.push({ s, x: c[0], y: c[1], z: c[2], tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l, v: CABLE.speed, st: -1 }); }
  /* en cada estación el cable va a nivel y despacio */
  CABLE.est = MEGA.stations.map((st, i) => { let sa = 1e9, sb = -1e9; const c = MEGA.line[st.k]; for (const e of E) if (Math.hypot(e.x - c[0], e.y - c[1]) < 60 && dentro(losa(st), e.x, e.y)) { sa = Math.min(sa, e.s); sb = Math.max(sb, e.s); } if (sa > sb) { let b = E[0]; for (const e of E) if (Math.hypot(e.x - c[0], e.y - c[1]) < Math.hypot(b.x - c[0], b.y - c[1])) b = e; sa = b.s - 6; sb = b.s + 6; }
    const zg = Math.max(...st.P.map(p => gz(p[0], p[1]))), zc = zg + HC + alza(st), corta = sb - sa > 26 ? 6 : 0;
    for (const e of E) { const d = Math.max(sa - 1.5 - e.s, 0, e.s - sb - 1.5), h = Math.max(sa + corta - e.s, 0, e.s - sb + corta); if (d < 22) e.z = lerp(zc, e.z, smooth(0, 22, d)); if (h < 16) { e.v = lerp(CABLE.lento, CABLE.speed, smooth(0, 16, h)); } if (d <= 0) e.st = i; }
    return { i, n: st.n, k: st.k, P: losa(st), zg, zc, zf: zg + 4.6 + alza(st), zp: zg + 4.62 + alza(st), sa, sb, calle: null, arriba: null }; });
  /* hasta qué altura puede crecer un árbol en (x, y): bajo el paso de las cabinas, menos de lo que cuelgan */
  { const H = new Map(), K = (x, y) => Math.floor(x / 20) * 4096 + Math.floor(y / 20); for (let q = 0; q < E.length; q += 3) { const e = E[q], k = K(e.x, e.y); (H.get(k) || H.set(k, []).get(k)).push(e); }
    W.tendido = (x, y, r) => { for (const s of CABLE.est) if (Math.abs(x - s.P[0][0]) < 60 && Math.abs(y - s.P[0][1]) < 60 && (dentro(s.P, x, y) || aBorde(s.P, x, y) < (s.i === 2 ? 13 : Math.min(r, 5)))) return 0; let h = 99; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const Q = H.get(K(x + i * 20, y + j * 20)); if (Q) for (const e of Q) { const d = Math.hypot(e.x - x, e.y - y); if (d < gauge + 1.6 + Math.min(r, 6)) h = Math.min(h, e.z - 6.2 - gz(x, y)); } } return h; }; }
  const X = CABLE.CX = [], Y = CABLE.CY = [], Z = CABLE.CZ = [], V = [], St = [], Yw = [], pon = (x, y, z, v, st, dx, dy) => { X.push(x); Y.push(y); Z.push(z); V.push(v); St.push(st); Yw.push(Math.atan2(dy, dx)); };
  const vuelta = (e, s) => { for (let q = 1; q < 9; q++) { const a = q / 9 * Math.PI, c = Math.cos(a) * s, d = Math.sin(a) * s; pon(e.x + gauge * (e.ty * c + e.tx * d), e.y + gauge * (-e.tx * c + e.ty * d), e.z, CABLE.lento, e.st, -e.ty * d + e.tx * c, e.tx * d + e.ty * c); } };
  for (const e of E) pon(e.x + e.ty * gauge, e.y - e.tx * gauge, e.z, e.v, e.st, e.tx, e.ty); CABLE.ida = X.length; vuelta(E[E.length - 1], 1);
  for (let q = E.length - 1; q >= 0; q--) { const e = E[q]; pon(e.x - e.ty * gauge, e.y + e.tx * gauge, e.z, e.v, e.st, -e.tx, -e.ty); } vuelta(E[0], -1);
  /* tabla uniforme en el tiempo: x, y, z, rumbo, estación */
  const nn = X.length, Tm = [0]; for (let q = 0; q < nn; q++) { const r = (q + 1) % nn; Tm.push(Tm[q] + Math.hypot(X[r] - X[q], Y[r] - Y[q], Z[r] - Z[q]) * 2 / (V[q] + V[r])); }
  const tot = CABLE.tot = Tm[nn], M = CABLE.M = Math.round(tot / .5), TX = CABLE.TX = new Float32Array(M * 5); CABLE.dt = tot / M;
  for (let i = 0, q = 0; i < M; i++) { const t = i * CABLE.dt; while (Tm[q + 1] < t) q++; const r = (q + 1) % nn, f = (t - Tm[q]) / (Tm[q + 1] - Tm[q] || 1); TX[i * 5] = lerp(X[q], X[r], f); TX[i * 5 + 1] = lerp(Y[q], Y[r], f); TX[i * 5 + 2] = lerp(Z[q], Z[r], f); TX[i * 5 + 3] = Yw[q] + angDiff(Yw[r], Yw[q]) * f; TX[i * 5 + 4] = St[q]; }
}
/* dónde está la cabina c en el instante t: x, y, z del cable, rumbo de marcha, estación en la que está (−1, ninguna) y la siguiente de su recorrido */
export function cabinaEn(c, t, o) {
  const { TX, M, tot, dt, cabins } = CABLE, u = (((c * tot / cabins.count + t) % tot) + tot) % tot / dt, i = Math.min(M - 1, u | 0), j = (i + 1) % M, f = u - i, a = i * 5, b = j * 5;
  o.x = lerp(TX[a], TX[b], f); o.y = lerp(TX[a + 1], TX[b + 1], f); o.z = lerp(TX[a + 2], TX[b + 2], f); o.yaw = TX[a + 3] + angDiff(TX[b + 3], TX[a + 3]) * f; o.st = TX[a + 4]; o.i = i; return o;
}
/* el ave que lleva pintada la cabina c */
export const aveDe = c => AVES[c % AVES.length];
/* la siguiente estación después de la muestra i del recorrido, y los segundos que faltan */
export function siguienteEst(i, st) { const { TX, M, dt } = CABLE; let fuera = st < 0; for (let q = 1; q < M; q++) { const s = TX[((i + q) % M) * 5 + 4]; if (s < 0) fuera = true; else if (fuera || s !== st) return { st: s, t: q * dt }; } return { st: 0, t: 0 }; }

/* ───────── estaciones por dentro ───────── */
const dEje = (x, y) => { let b = 1e9; for (let q = 0; q < EJE.length; q += 1) { const e = EJE[q], d = (x - e.x) ** 2 + (y - e.y) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
/* parte un lado de la planta en tramos de pared y tramos de paso libre (a menos de 4,3 m del eje del cable) */
function tramos(a, b, l) { const m = Math.max(1, Math.round(l / .5)), R = []; for (let q = 0; q < m; q++) { const f = (q + .5) / m, li = dEje(lerp(a[0], b[0], f), lerp(a[1], b[1], f)) < 4.3; if (R.length && R[R.length - 1][2] === li) R[R.length - 1][1] = (q + 1) / m; else R.push([q / m, (q + 1) / m, li]); } return R; }
/* por dónde cruza el eje el borde de la planta, mirando hacia fuera */
function cruces(P) { const R = []; for (let q = 1; q < EJE.length; q++) { const a = EJE[q - 1], b = EJE[q], da = dentro(P, a.x, a.y), db = dentro(P, b.x, b.y); if (da !== db) R.push(da ? [b.x, b.y, b.tx, b.ty] : [a.x, a.y, -a.tx, -a.ty]); } return R; }
function sala() {
  const std = o => new THREE.MeshStandardMaterial(o), luz = (m, k) => { m.userData.night = k; TRK.nightMats = (TRK.nightMats || []).concat(m); return m; };
  const tPiso = tex(512, 512, (c, w, h) => { c.fillStyle = '#a9aba9'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const q = (Math.random() - .5) * 14; c.fillStyle = `rgb(${172 + q},${174 + q},${171 + q})`; c.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); } for (let k = 0; k < 6000; k++) { c.fillStyle = Math.random() < .5 ? 'rgba(60,62,62,.12)' : 'rgba(240,240,236,.14)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }); tPiso.wrapS = tPiso.wrapT = THREE.RepeatWrapping;
  const M = { piso: luz(std({ map: tPiso, roughness: .6, emissive: 0xfff0d8, emissiveMap: tPiso, emissiveIntensity: 0 }), .35), muro: luz(std({ color: 0xe6e9e8, roughness: .7, emissive: 0xfff0d8, emissiveIntensity: 0 }), .4), zocalo: luz(std({ color: 0x1f8f5c, roughness: .55, emissive: 0x1f8f5c, emissiveIntensity: 0 }), .4), techo: luz(std({ color: 0xd8dcdc, roughness: .85, emissive: 0xfff0d8, emissiveIntensity: 0 }), .35),
    vidrio: std({ color: 0xa9cddb, roughness: .08, metalness: .3, transparent: true, opacity: .14, side: THREE.DoubleSide, depthWrite: false }), ascensor: std({ color: 0x9fc6d6, roughness: .06, metalness: .4, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false }), acero: std({ color: 0x4a5056, roughness: .4, metalness: .7 }), ambar: std({ color: 0xf2c21a, roughness: .6 }), carril: std({ color: 0x3d4145, roughness: .85 }), led: new THREE.MeshBasicMaterial({ color: 0xfff6e2 }), puerta: std({ color: 0xaeb4b8, roughness: .3, metalness: .8 }) };
  const Q = {}; for (const k in M) Q[k] = new Geo(); return { M, Q, R: [] };
}
/* la cara de dentro de cada pared: zócalo verde, ventana corrida por la que se ve la ciudad y banda alta. La pared de fuera solo tiene cara exterior */
function forro(IN, a, b, l, tr, zf, zt, ciego) {
  const nx = -(b[1] - a[1]) / (l || 1) * .1, ny = (b[0] - a[0]) / (l || 1) * .1, { muro, zocalo, vidrio, acero } = IN.Q, zc = zt - .35;
  for (const [f0, f1, libre] of tr) { const p = [lerp(a[0], b[0], f0) + nx, lerp(a[1], b[1], f0) + ny], q = [lerp(a[0], b[0], f1) + nx, lerp(a[1], b[1], f1) + ny]; if (libre) { muro.wall(q, p, zt - 1.3, zc, 0, 0, 1, 1); continue; }
    const v = l > 5 && !ciego ? 3.1 : 1.05; zocalo.wall(q, p, zf, zf + 1.05, 0, 0, 1, 1); if (v > 1.1) { vidrio.wall(q, p, zf + 1.05, zf + v, 0, 0, 1, 1); const L = l * (f1 - f0), m = Math.max(1, Math.round(L / 2.2)); for (let k = 0; k <= m; k++) { const f = k / m; acero.box(lerp(p[0], q[0], f), lerp(p[1], q[1], f), zf + 1.05 + (v - 1.05) / 2, .07, .07, v - 1.05, Math.atan2(b[1] - a[1], b[0] - a[0])); } } muro.wall(q, p, zf + v, zc, 0, 0, 1, 1); }
}
/* la vía de las cabinas dentro de una estación; con `fuera`, el riel sigue hasta la punta de la cubierta */
function via(IN, P, zg, zc, fuera) {
  const Q = IN.Q, L0 = MEGA.line[0], cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length;
  /* por donde pasan las cabinas: calzada oscura con su franja amarilla a los lados, y el riel que las lleva */
  const nn = CABLE.CX.length; for (let q = 0; q < nn; q++) { const r = (q + 1) % nn, x = CABLE.CX[q], y = CABLE.CY[q], x2 = CABLE.CX[r], y2 = CABLE.CY[r]; if (Math.abs(x - cx) > 60 || Math.abs(y - cy) > 60 || !(dentro(P, x, y) && dentro(P, x2, y2)) && !(fuera && Math.hypot(x - L0[0], y - L0[1]) < 20 && [[x, y], [x2, y2]].every(p => (p[0] - L0[0]) * EJE_A[0] + (p[1] - L0[1]) * EJE_A[1] < .2))) continue; const l = Math.hypot(x2 - x, y2 - y); if (l < .01) continue; const r3 = (r + 1) % nn, l3 = Math.hypot(CABLE.CX[r3] - x2, CABLE.CY[r3] - y2) || 1, nx = -(y2 - y) / l, ny = (x2 - x) / l, mx = -(CABLE.CY[r3] - y2) / l3, my = (CABLE.CX[r3] - x2) / l3, z = zc - HC + 4.63;
    const tira = (g, o0, o1, dz) => { const A = [[x + nx * o1, y + ny * o1], [x + nx * o0, y + ny * o0], [x2 + mx * o0, y2 + my * o0], [x2 + mx * o1, y2 + my * o1]]; if (A.every(p => dentro(P, p[0], p[1]))) g.quad([...A[0], z + dz], [...A[1], z + dz], [...A[2], z + dz], [...A[3], z + dz], 0, 0, 1, 1); };
    tira(Q.carril, -1.06, 1.06, 0); tira(Q.ambar, 1.06, 1.18, .004); tira(Q.ambar, -1.18, -1.06, .004); Q.acero.box((x + x2) / 2, (y + y2) / 2, zc + .2, l + .05, .22, .26, Math.atan2(y2 - y, x2 - x)); }
}
/* la cara de abajo de la losa del andén */
function canto(K, P, zf, m) { K.plano(P, zf - .75, false, m); }
/* tubos de luz del techo */
function luces(IN, P, z) { for (let x = Math.min(...P.map(p => p[0])) + 2.5; x < Math.max(...P.map(p => p[0])); x += 5) for (let y = Math.min(...P.map(p => p[1])) + 2.2; y < Math.max(...P.map(p => p[1])); y += 4) if ([[-1.3, 0], [1.3, 0], [0, .6], [0, -.6]].every(d => dentro(P, x + d[0], y + d[1]))) IN.Q.led.box(x, y, z, 2.2, .18, .08, 0); }
const pone = (IN, txt, w, h, W0, x, y, z, nX, nY) => { const t = tex(1024, Math.round(1024 * h / w), txt), g = new Geo(), rx = -nY * w / 2, ry = nX * w / 2; g.quad([x - rx, y - ry, z - h / 2], [x + rx, y + ry, z - h / 2], [x + rx, y + ry, z + h / 2], [x - rx, y - ry, z + h / 2], 0, 0, 1, 1); const m = new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .25 }); IN.R.push(g.mesh(m, false)); };
const F = '"Barlow Condensed","Arial Narrow",sans-serif', verde = (c, w, h) => { c.fillStyle = '#0f6b3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textBaseline = 'middle'; };
/* rótulo del andén: el nombre de la estación y la línea con sus cuatro paradas */
function plano(IN, s, x, y, z, nx, ny) { pone(IN, (c, w, h) => { verde(c, w, h); c.textAlign = 'left'; c.font = '700 74px ' + F; c.fillText(s.n, 34, 52); c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.moveTo(80, 128); c.lineTo(w - 80, 128); c.stroke(); CABLE.est.forEach((e, i) => { const x = lerp(80, w - 80, i / 3), aq = e.k === s.k; c.fillStyle = aq ? '#ffd21a' : '#fff'; c.beginPath(); c.arc(x, 128, aq ? 20 : 14, 0, 7); c.fill(); c.font = '600 38px ' + F; c.textAlign = i === 0 ? 'left' : i === 3 ? 'right' : 'center'; c.fillText(e.n, i === 0 ? 50 : i === 3 ? w - 50 : x, 178); }); }, 4.2, .85, 0, x, y, z, nx, ny); }
/* el ascensor centrado en (ax, ay), con la fachada a lo largo de (ex, ey): caja de vidrio, puertas abajo y arriba y sus rótulos. Devuelve los dos sitios desde los que se usa */
function ascensor(IN, ax, ay, ex, ey, zf) {
  const Q = IN.Q, ox = ey, oy = -ex, yw = Math.atan2(ey, ex), z0 = gz(ax, ay) - .3, zs = zf + 2.55, W2 = 1.05, pt = (u, v) => [ax + ex * u + ox * v, ay + ey * u + oy * v];
  for (const [u, v] of [[-W2, -W2], [W2, -W2], [W2, W2], [-W2, W2]]) { const p = pt(u, v); Q.acero.box(p[0], p[1], (z0 + zs) / 2, .12, .12, zs - z0, yw); } const c4 = [pt(-W2, W2), pt(W2, W2), pt(W2, -W2), pt(-W2, -W2)]; for (let k = 0; k < 4; k++) Q.ascensor.wall(c4[k], c4[(k + 1) % 4], z0, zs, 0, 0, 1, 1);
  for (const z of [zs, zf - .1, z0 + 2.75]) for (const [u, v, w, h] of [[0, W2, 2.2, .1], [0, -W2, 2.2, .1], [W2, 0, .1, 2.2], [-W2, 0, .1, 2.2]]) { const p = pt(u, v); Q.acero.box(p[0], p[1], z, w, h, .14, yw); } Q.acero.box(ax, ay, zs + .06, 2.3, 2.3, .1, yw);
  const pz = gz(...pt(0, W2)); for (const d of [-1, 1]) { let p = pt(d * .42, W2 + .04); Q.puerta.box(p[0], p[1], pz + 1.1, .8, .05, 2.2, yw); p = pt(d * .42, -W2 - .04); Q.puerta.box(p[0], p[1], zf + 1.1, .8, .05, 2.2, yw); }
  { const p = pt(0, W2 + .1); pone(IN, (c, w, h) => { verde(c, w, h); c.textAlign = 'center'; c.font = '700 150px ' + F; c.fillText('MegaCable', w / 2, h * .34); c.font = '600 88px ' + F; c.fillText('Ascensor al andén', w / 2, h * .74); }, 2, .62, 0, p[0], p[1], pz + 2.62, ox, oy); }
  { const p = pt(0, -W2 - .1); pone(IN, (c, w, h) => { verde(c, w, h); c.textAlign = 'center'; c.font = '700 140px ' + F; c.fillText('Salida', w / 2, h * .34); c.font = '600 84px ' + F; c.fillText('Ascensor a la calle', w / 2, h * .74); }, 2, .62, 0, p[0], p[1], zs + .45, -ox, -oy); }
  return { calle: { x: ax + ox * 2.6, y: ay + oy * 2.6, h: Math.atan2(ox, oy) }, arriba: { x: ax - ox * 2.1, y: ay - oy * 2.1, h: Math.atan2(-ox, -oy) } };
}
const mt = new THREE.Matrix4(), q4 = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0), ps = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), nada = new THREE.Matrix4().makeScale(0, 0, 0), oc = {};
export function updateMegacable(time) {
  const im = CABLE.cabins; if (!im) return; const N = im.count, cp = G.camera.position; let nf = 0; CABLE.t = time;
  for (let c = 0; c < N; c++) {
    cabinaEn(c, time, oc); q4.setFromAxisAngle(ax, oc.yaw); ps.set(oc.x, oc.z, -oc.y); mt.compose(ps, q4, one);
    if (nf < NF && ps.distanceToSquared(cp) < 130 * 130) { CABLE.fina.setMatrixAt(nf, mt); CABLE.vidrio.setMatrixAt(nf, mt); CABLE.aves.im.setMatrixAt(nf, mt); CABLE.aves.num.array[nf] = c + 1; CABLE.aves.ave.array[nf++] = c % AVES.length; im.setMatrixAt(c, nada); } else im.setMatrixAt(c, mt);
  }
  im.instanceMatrix.needsUpdate = true; CABLE.fina.count = CABLE.vidrio.count = CABLE.aves.im.count = nf; CABLE.aves.im.instanceMatrix.needsUpdate = CABLE.aves.ave.needsUpdate = CABLE.aves.num.needsUpdate = true; CABLE.fina.instanceMatrix.needsUpdate = CABLE.vidrio.instanceMatrix.needsUpdate = true;
}
