/* El Megabús en marcha (Mundo Libre): la troncal 1 por la avenida 30 de Agosto, entre el Parque Olaya y El Jardín, por su carril y con sus
   paradas de verdad (rutabus.js, de OpenStreetMap). Como el MegaCable, va con horario: dónde está cada bus depende solo del reloj.
   Solo se dibuja en Mundo Libre. W.busesCerca(x, y, r) dice qué buses hay cerca, con la misma forma que W.carrosCerca. */
import * as THREE from 'three';
import { clamp } from '../util.js';
import { W, gz, gzDraw } from '../world.js';
import { G } from '../gfx/scene.js';
import { MBUS, EJES, SILLA, creaArticulado, cajasDe, apoyo } from '../gfx/megabusmodelo.js';
import { BUS } from '../gfx/megabus.js';
import { A30 } from '../gfx/avenida30.js';
import { BUSS, BUSN } from '../gfx/avenida30data.js';
import { BUSS as BUSSO, BUSN as BUSNO } from '../gfx/avenida30ejes.js';
import { RUTA } from './rutabus.js';
import { piso, empujaCaja } from './colision.js';
import { hecha } from './misiones.js';

const N = 5, VM = 12.5, AC = 1.05, PARA = 16, EJE = 6, LARGO = 9.05, ANCHO = 1.27, RUEDA = .5;
export const MB = { listo: false, TT: 0, buses: [], extra: 0, abordo: null, rapido: false };
let LIN = null, API = null, YO = null; const reloj = () => G.time + MB.extra;
/* nombre corto de una parada: sin la calle con que la distingue el mapa */
const corto = n => n.replace(/ (CL|K)[ \d-].*$/, '');

/* Entre las calles 19 y 27 el carril exclusivo está hecho (avenida30.js) y el bus va por su eje. Más allá va por el separador, que el mapa
   dibuja como andén: ahí toma el carril izquierdo de la calzada de al lado.
   Se mide cada 6 m cuánto hay que correrse a la derecha, se quitan los saltos y se suaviza. */
function alCarril(r) {
  const A0 = [], Q = r.P; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let k = 1; k < Q.length; k++) { const a = Q[k - 1], b = Q[k], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let i = k > 1 ? 1 : 0; i <= n; i++) A0.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); }
  for (const p of A0) { x0 = Math.min(x0, p[0] - 20); x1 = Math.max(x1, p[0] + 20); y0 = Math.min(y0, p[1] - 20); y1 = Math.max(y1, p[1] + 20); }
  const T = []; for (const w of W.ways) if (w.cls === 0 && !w.rio) for (let i = 2; i < w.length; i += 2) { const a = w[i - 2], b = w[i - 1], c = w[i], d = w[i + 1]; if (Math.max(a, c) > x0 && Math.min(a, c) < x1 && Math.max(b, d) > y0 && Math.min(b, d) < y1) T.push([a, b, c - a, d - b, Math.hypot(c - a, d - b) || 1]); }
  const CB = []; for (const E of [BUSS, BUSN, BUSSO, BUSNO]) for (let i = 1; i < E.length; i++) { const [a, b] = E[i - 1], [c, d] = E[i]; CB.push([a, b, c - a, d - b, Math.hypot(c - a, d - b) || 1]); }
  const n = A0.length, D = A0.map((p, k) => { const a = A0[Math.max(0, k - 2)], b = A0[Math.min(n - 1, k + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l; for (const t of CB) { const f = ((p[0] - t[0]) * t[2] + (p[1] - t[1]) * t[3]) / (t[4] * t[4]); if (f < 0 || f > 1 || Math.abs(t[2] * tx + t[3] * ty) < .9 * t[4]) continue; const q = (t[0] + t[2] * f - p[0]) * ty - (t[1] + t[3] * f - p[1]) * tx; if (Math.abs(q) < 2.6) return [ty, -tx, q]; } let o = 9; for (const t of T) { if (Math.abs(t[2] * tx + t[3] * ty) < .9 * t[4]) continue; const f = clamp(((p[0] - t[0]) * t[2] + (p[1] - t[1]) * t[3]) / (t[4] * t[4]), 0, 1), dx = t[0] + t[2] * f - p[0], dy = t[1] + t[3] * f - p[1], q = dx * ty - dy * tx; if (q > .5 && q < o && Math.hypot(dx, dy) < q + 1) o = q; } return [ty, -tx, o < 9 ? o - 1.75 : null]; });
  const H = D.map((d, k) => { const L = []; for (let q = 0; q < 40 && L.length < 7; q++) for (const i of q ? [k - q, k + q] : [k]) if (D[i] && D[i][2] != null) L.push(D[i][2]); return L.length ? L.sort((a, b) => a - b)[L.length >> 1] : 0; }), F = H.map((h, k) => { let s = 0, m = 0; for (let i = Math.max(0, k - 4); i <= Math.min(n - 1, k + 4); i++) { s += H[i]; m++; } return s / m; });
  const P = A0.map((p, k) => [p[0] + D[k][0] * F[k], p[1] + D[k][1] * F[k]]), SA = [0], SP = [0]; for (let k = 1; k < n; k++) { SA.push(SA[k - 1] + Math.hypot(A0[k][0] - A0[k - 1][0], A0[k][1] - A0[k - 1][1])); SP.push(SP[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); }
  return { P, par: r.par.map(([m, s]) => { let k = 1; while (k < n - 1 && SA[k] < s) k++; return [m, SP[k - 1] + (SP[k] - SP[k - 1]) * clamp((s - SA[k - 1]) / (SA[k] - SA[k - 1]), 0, 1)]; }) };
}

export function preparaBus(api, yo) {
  API = api; YO = yo; if (MB.listo) return; MB.listo = true; let t0 = 0;
  LIN = RUTA.map(alCarril).map(r => { const S = [0]; for (let k = 1; k < r.P.length; k++) S.push(S[k - 1] + Math.hypot(r.P[k][0] - r.P[k - 1][0], r.P[k][1] - r.P[k - 1][1]));
    /* horario: parada, tramo con arranque y frenada, parada… */
    const par = r.par.map(([n, s]) => { const e = BUS.list.find(q => q.name === n); return { n: corto(n), s, e, t: 0 }; }), L = { P: r.P, S, par, t0 }; par.forEach((p, k) => { p.t = t0; t0 += PARA; if (k < par.length - 1) { p.d = par[k + 1].s - p.s; const ta = VM / AC; p.vm = p.d > VM * ta ? VM : Math.sqrt(p.d * AC); p.ta = p.vm / AC; p.tv = 2 * p.ta + (p.d - p.vm * p.ta) / p.vm; t0 += p.tv; } }); L.t1 = t0; return L; });
  W.carrilBus = LIN.map(L => L.P);   /* para que el tráfico (trafico.js) les deje libre el carril */
  MB.TT = t0;
  for (let k = 0; k < N; k++) { const m = creaArticulado(); m.visible = false; MB.buses.push({ k, m, aviso: '', x: 0, y: 0, z: 0, h: 0, fx: 0, fy: 1, L: null, s: 0, par: -1, falta: 0, dz: .16, ptz: null }); }
  mueve(true);
}
const en = (L, s, o) => { const { P, S } = L; s = clamp(s, 0, S[S.length - 1]); let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const f = (s - S[a]) / (S[b] - S[a] || 1); o.x = P[a][0] + (P[b][0] - P[a][0]) * f; o.y = P[a][1] + (P[b][1] - P[a][1]) * f; return o; };
const A = {}, C = {}, PE = [];
/* dónde va el bus k ahora mismo */
function pon(b) {
  const t = ((reloj() + b.k * MB.TT / N) % MB.TT + MB.TT) % MB.TT, L = t < LIN[0].t1 ? LIN[0] : LIN[1], Q = L.par; let i = Q.length - 1; while (i > 0 && Q[i].t > t) i--; const p = Q[i], q = t - p.t; b.L = L; b.i = i;
  if (q < PARA) { b.s = p.s; b.v = 0; b.par = i; b.falta = PARA - q; b.frena = true; } else { const u = q - PARA, r = p.tv - u; b.par = -1; b.falta = r; b.v = u < p.ta ? AC * u : r < p.ta ? AC * r : p.vm; b.frena = r < p.ta; b.s = p.s + (u < p.ta ? AC * u * u / 2 : r < p.ta ? p.d - AC * r * r / 2 : p.vm * p.ta / 2 + p.vm * (u - p.ta)); }
  en(L, b.s + EJE, A); en(L, b.s - EJE, C); const l = Math.hypot(A.x - C.x, A.y - C.y) || 1; b.x = (A.x + C.x) / 2; b.y = (A.y + C.y) / 2; b.fx = (A.x - C.x) / l; b.fy = (A.y - C.y) / l; b.h = Math.atan2(b.fx, b.fy);
}
const suelo = (x, y) => Math.max(gz(x, y), gzDraw(x, y));
/* los letreros: a dónde va por fuera y qué parada sigue por dentro */
function letrero(b) { const Q = b.L.par, ult = b.par === Q.length - 1, V = ult ? LIN[1 - LIN.indexOf(b.L)].par : Q, a = b.par >= 0 ? 'ESTACIÓN ' + Q[b.par].n : 'PRÓXIMA PARADA: ' + Q[b.i + 1].n, t = V[V.length - 1].n + '|' + a; if (t === b.aviso) return; b.aviso = t; b.m.letrero.pinta(V[V.length - 1].n.toUpperCase(), 'T1', a.toUpperCase()); }
function mueve(todo) {
  for (const b of MB.buses) { pon(b); const d = Math.hypot(b.x - YO.x, b.y - YO.y); b.m.visible = YO.on && d < 1500; if (!b.m.visible && !todo) continue;
    const za = suelo(b.x + b.fx * EJE, b.y + b.fy * EJE), zb = suelo(b.x - b.fx * EJE, b.y - b.fy * EJE), zm = (za + zb) / 2;
    /* junto a la persona se conoce la calzada dibujada: se guarda cuánto sube sobre el relieve */
    if (d < 4) { const p = piso(b.x, b.y, zm + 1.2, 0); if (Math.abs(p - zm) < 1.3) b.dz += (p - zm - b.dz) * .06; } else b.dz += (.16 - b.dz) * .01;
    b.z = zm + b.dz; EJES.forEach((e, i) => { en(b.L, b.s + e, A); const q = PE[i] = apoyo(A.x, A.y, b.fx, b.fy, suelo); q[2] += b.dz; }); const m = b.m; m.pon(PE);
    /* las ruedas ruedan lo que avanza el bus y las de adelante miran a donde va la curva; las puertas abren al parar y cierran antes de salir */
    m.rod = b.s / RUEDA; en(b.L, b.s + EJES[0] + 2.5, A); en(b.L, b.s + EJES[0] - .5, C); { const u = A.x - C.x, v = A.y - C.y; m.giro = u * u + v * v > 1 ? clamp(Math.atan2(m.f[0] * v - m.f[1] * u, m.f[0] * u + m.f[1] * v), -.6, .6) : 0; } m.freno = b.frena; m.meta = b.par >= 0 && b.falta > 1.9 && b.falta < PARA - .5 ? 1 : 0;
    letrero(b); }
}
/* una vez por cuadro */
export function pasoBus(dt) { if (!MB.listo) return; if (A30.buses) A30.buses.visible = !YO.on; if (!YO.on) { for (const b of MB.buses) b.m.visible = false; return; } if (MB.rapido && MB.abordo) MB.extra += dt * 3; mueve(false); }
/* cada articulado son dos cajas, para que se pueda doblar. Con todos, también los que están parqueados (al tráfico no le estorban: ninguno va por su carril) */
export const busesCerca = (x, y, r, todos) => { const L = []; if (!MB.listo || !YO.on) return L; for (const b of MB.buses) if (Math.hypot(b.x - x, b.y - y) < r + 9) L.push(...cajasDe(b.m, b.v)); if (todos) for (const m of MBUS.L) if (m.quieto && m.visible && Math.hypot(m.x - x, m.y - y) < r + 11) L.push(...cajasDe(m, 0)); return L; };
W.busesCerca = busesCerca;
/* el bus estorba a quien va a pie */
export function chocaBus(p, r, alto) { for (const c of busesCerca(p.x, p.y, 3, true)) if (p.z < c.z + c.alto && p.z + alto > c.z) empujaCaja(p, r, c.x, c.y, c.fx, c.fy, c.largo / 2, c.ancho / 2); }

/* ¿está la persona en la parada p de la línea L? En el andén de la estación o en la acera de al lado */
const enParada = (L, p) => { en(L, p.s, A); if (Math.hypot(A.x - YO.x, A.y - YO.y) < 8.5) return true; const e = p.e; if (!e) return false; const dx = YO.x - e.cx, dy = YO.y - e.cy; return Math.abs(dx * e.ux + dy * e.uy) < e.L / 2 + 9 && Math.abs(dy * e.ux - dx * e.uy) < e.Wd / 2 + 1.6 && Math.hypot(A.x - e.cx, A.y - e.cy) < 32; };
export function accionBus() {
  if (!MB.listo) return false;
  for (const b of MB.buses) { if (b.par < 0 || b.falta < .6) continue; const dx = YO.x - b.x, dy = YO.y - b.y; if (Math.hypot(dx, dy) > 40 || Math.abs(YO.z - b.z) > 3) continue; const p = b.L.par[b.par], a = Math.abs(dx * b.fx + dy * b.fy), o = Math.abs(dx * b.fy - dy * b.fx); if (!(a < LARGO + 1.5 && o < ANCHO + 3) && !enParada(b.L, p)) continue;
    const ult = b.par === b.L.par.length - 1, L2 = ult ? LIN[1 - LIN.indexOf(b.L)] : b.L; API.accion('Subir al Megabús', 'Estación ' + p.n + ' · hacia ' + L2.par[L2.par.length - 1].n, () => API.pasa(() => sube(b))); return true; }
  for (const L of LIN) for (const p of L.par) { if (!enParada(L, p)) continue; let m = 1e9; for (const b of MB.buses) { const t = ((reloj() + b.k * MB.TT / N) % MB.TT + MB.TT) % MB.TT; m = Math.min(m, ((p.t - t) % MB.TT + MB.TT) % MB.TT); }
    API.accion('Esperar el Megabús', 'Estación ' + p.n + ' · llega en ' + (m > 60 ? Math.floor(m / 60) + ' min ' : '') + Math.round(m % 60) + ' s', () => API.pasa(() => { MB.extra += Math.max(0, m - 1.5); })); return true; }
  return false;
}
function sube(b) { MB.abordo = b; MBUS.dentro = b.m; MB.rapido = false; b.desde = b.L.par[b.par].n; b.giro = false; YO.modo = 'bus'; YO.otro = VIAJE; YO.vx = YO.vy = YO.v = 0; YO.aire = false; YO.cam.n = 0; YO.cam.yaw = b.h; YO.cam.pitch = -.2; YO.hb = null; }
/* un punto del cuerpo de adelante (x hacia el frente, y a la izquierda, z desde el piso de la calle), en el mapa */
const OJO = 2.2, ASIENTO = .92, pv = new THREE.Vector3(), enCaja = (m, x, y, z) => { const c = m.C[0]; pv.set(x, z, -y).applyQuaternion(c.quaternion).add(c.position); return [pv.x, -pv.z, pv.y]; };
const VIAJE = {
  /* en primera persona se va sentado adelante, a la derecha, y se ve el bus por dentro */
  ojo() { return enCaja(MB.abordo.m, SILLA[0] + .14, SILLA[1], OJO); },
  paso(dt) {
    const b = MB.abordo; if (YO.hb != null) { let g = b.h - YO.hb; g = Math.atan2(Math.sin(g), Math.cos(g)); if (Math.abs(g) < 1) YO.cam.yaw += g; else YO.cam.yaw = b.h; } YO.hb = b.h; YO.h = b.h; YO.lado = 0;
    { const p = enCaja(b.m, SILLA[0], SILLA[1], ASIENTO); YO.x = p[0]; YO.y = p[1]; YO.z = YO.zv = p[2]; } YO.centro = { x: b.x, y: b.y, z: b.z + 2.2 }; const Q = b.L.par, ult = b.par === Q.length - 1;
    if (b.par >= 0) { MB.rapido = false; const p = Q[b.par], n = ult ? LIN[1 - LIN.indexOf(b.L)].par[1] : Q[b.par + 1];
      API.accion('Bajarte en ' + p.n, 'o quédate para seguir hacia ' + n.n + ' · sale en ' + Math.ceil(b.falta) + ' s', () => API.pasa(() => baja(b, p)));
      if (ult && b.falta < .4 && !b.giro) { b.giro = true; API.pasa(() => { MB.extra += .5; YO.hb = null; }); } if (!ult) b.giro = false; }
    else { const p = Q[b.i + 1]; API.info('Próxima parada: ' + p.n + ' · ' + Math.round(b.falta / (MB.rapido ? 4 : 1)) + ' s · ' + Math.round(b.v * 3.6) + ' km/h' + (MB.rapido ? ' · ×4' : '')); }
  },
  tecla(c) { if (c === 'KeyT') { MB.rapido = !MB.rapido && MB.abordo.par < 0; return true; } return false; }
};
/* al bajar: el andén de la estación si queda a mano; si no, primero el lado izquierdo, que es el de las puertas */
function baja(b, p) {
  const L = [], e = p.e; if (e) { const nx = -e.uy, ny = e.ux; if (Math.hypot(e.cx - b.x, e.cy - b.y) < 14) L.push([e.cx, e.cy, gz(e.cx, e.cy) + 1.05, Math.atan2(nx, ny)]); }
  for (const o of [-2.6, -3.4, 2.6, 3.4, -4.4, 4.4, -6, 6]) for (const a of [3, 0, -3, 6, -6]) { const x = b.x + b.fx * a + b.fy * o, y = b.y + b.fy * a - b.fx * o; L.push([x, y, suelo(x, y) + .25, Math.atan2(b.fy * o, -b.fx * o)]); }
  if (b.desde !== p.n) hecha('megabus'); MB.abordo = MBUS.dentro = null; MB.rapido = false; YO.otro = null; YO.modo = 'pie'; YO.cam.n = 0; API.pon(...L[0]); YO.sitios = L; }
export function dejaBus() { MB.abordo = MBUS.dentro = null; MB.rapido = false; for (const b of MB.buses) b.m.visible = false; if (A30.buses) A30.buses.visible = true; }
/* para el radar: las paradas de los dos sentidos */
export const paradas = () => (LIN ? LIN.flatMap(L => L.par.map(p => { en(L, p.s, A); return { n: p.n, x: A.x, y: A.y }; })) : []);
export const trazaBus = () => RUTA.map(r => r.P);
