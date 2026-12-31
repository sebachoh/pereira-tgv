/* El Megabús en marcha (Mundo Libre): la troncal 1 por la avenida 30 de Agosto, entre el Parque Olaya y El Jardín, por su carril y con sus
   paradas de verdad (rutabus.js, de OpenStreetMap), y el paso por el Centro: del Viaducto por la carrera 6 a la estación Central y por la 7.ª
   hasta Cañarte (CENTRO). Como el MegaCable, va con horario: dónde está cada bus depende solo del reloj.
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
import { ECEN, P as enCentral } from '../gfx/estacioncentral.js';
import { piso, pisoEn, listaEn, empujaCaja } from './colision.js';
import { hecha } from './misiones.js';

const N = 5, NC = 2, VM = 12.5, AC = 1.05, PARA = 16, EJE = 6, LARGO = 9.05, ANCHO = 1.27, RUEDA = .5;
export const MB = { listo: false, TT: 0, buses: [], extra: 0, abordo: null, ritmo: 1, calma: false };
let LIN = null, CIR = [], API = null, YO = null; const reloj = () => G.time + MB.extra;
/* nombre corto de una parada: sin la calle con que la distingue el mapa */
const corto = n => n.replace(/^Estaci[oó]n /, '').replace(/ (CL|K)[ \d-].*$/, '');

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

/* Quita los quiebres de una serie de puntos cada metro sin correrla de sitio: busca la curva más cercana a los datos que se doble poco, (1 + k·D₂ᵀD₂)·x = y.
   Lo que mide menos de unos 6·k^¼ metros se alisa y lo más largo queda. Es un sistema de cinco diagonales: se resuelve de una pasada de ida y otra de vuelta */
function alisa(y, k) {
  const n = y.length, d = new Float64Array(n), e = new Float64Array(n), f = new Float64Array(n), x = Float64Array.from(y); if (n < 5) return x;
  const c0 = i => (i === 0 || i === n - 1 ? 1 : i === 1 || i === n - 2 ? 5 : 6), c1 = i => (i === 0 || i === n - 2 ? -2 : -4);
  for (let i = 0; i < n; i++) { const e1 = i > 0 ? e[i - 1] : 0, f2 = i > 1 ? f[i - 2] : 0; d[i] = 1 + k * c0(i) - (i > 0 ? e1 * e1 * d[i - 1] : 0) - (i > 1 ? f2 * f2 * d[i - 2] : 0); if (i < n - 1) e[i] = (k * c1(i) - (i > 0 ? e1 * f[i - 1] * d[i - 1] : 0)) / d[i]; if (i < n - 2) f[i] = k / d[i]; x[i] -= (i > 0 ? e1 * x[i - 1] : 0) + (i > 1 ? f2 * x[i - 2] : 0); }
  for (let i = n - 1; i >= 0; i--) x[i] = x[i] / d[i] - (i < n - 1 ? e[i] * x[i + 1] : 0) - (i < n - 2 ? f[i] * x[i + 2] : 0);
  return x;
}
/* el recorrido que sigue el bus: sin los quiebres del trazado, para que no gire a tirones ni el fuelle se doble de golpe */
function sinQuiebres(r, k = 6000) {
  const S = [0], Q = r.P; for (let k = 1; k < Q.length; k++) S.push(S[k - 1] + Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1]));
  const n = Math.ceil(S[S.length - 1]), X = [], Y = [], o = {}; for (let i = 0; i <= n; i++) { en({ P: Q, S }, S[S.length - 1] * i / n, o); X.push(o.x); Y.push(o.y); }
  const ax = alisa(X, k), ay = alisa(Y, k), P = X.map((_, i) => [ax[i], ay[i]]), T = [0]; for (let k = 1; k <= n; k++) T.push(T[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  return { P, par: r.par.map(([m, s]) => { const g = clamp(s / S[S.length - 1] * n, 0, n), i = Math.min(n - 1, g | 0); return [m, T[i] + (T[i + 1] - T[i]) * (g - i)]; }) };
}
/* El paso por el Centro, en un solo sentido: la carrera 6 viene del oriente, el bus baja a la 7.ª y sigue al occidente. Son los ejes de los carriles (gfx/c6t1.js y c6t2.js en la 6.ª); delante
   del centro comercial Estación Central va por el eje del carril que hace estacioncentral.js. Los extremos (sin nombre) quedan a más de 100 m de las
   paradas: ahí el bus sale de la escena y vuelve a empezar. En las dos esquinas espera el semáforo */
const CENTRO = { ruta: 'T3', P: [[3591, 3578.7], [3555, 3583.1], [3543, 3584.6], [3499, 3589.8], [3470, 3593.0], [3452, 3596.2], [3443, 3597.3], [3419, 3600.1], [3408, 3601.5], [3400, 3601.5], [3311, 3612.0], [3219, 3622.9], [3125, 3633.3], [3033, 3644.0], [2956, 3653.2], [2939, 3654.9], [74, 6.3, 1], [-5, 6.3, 1], [2820, 3668.5], [2752, 3676.4], [2658, 3687.3], [2565, 3698], [2555, 3604], [2461, 3615], [2411, 3620], [2369, 3625], [2276, 3636], [2183, 3647], [2090, 3658], [1996.8, 3668.5], [1880, 3682]],
  par: ['Estacion Viaducto', 'Central', 'Claret', 'Cañarte K7-CL 28'], luz: [[2584, 3695.8], [2556.8, 3622]] };
function porElCentro() {
  const Q = CENTRO.P.map(p => (p[2] ? enCentral(p[0], p[1]) : p)), P = [Q[0]];
  /* las esquinas, en arco */
  for (let i = 1; i < Q.length - 1; i++) { const [a, b, c] = [Q[i - 1], Q[i], Q[i + 1]], u = Math.hypot(a[0] - b[0], a[1] - b[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]), d = [(a[0] - b[0]) / u, (a[1] - b[1]) / u], e = [(c[0] - b[0]) / v, (c[1] - b[1]) / v]; if (d[0] * e[0] + d[1] * e[1] < -.8) { P.push(b); continue; } for (let k = 0; k <= 12; k++) { const f = k / 12, g = 13; P.push([b[0] + d[0] * g * (1 - f) ** 2 + e[0] * g * f * f, b[1] + d[1] * g * (1 - f) ** 2 + e[1] * g * f * f]); } }
  P.push(Q[Q.length - 1]); const S = [0]; for (let k = 1; k < P.length; k++) S.push(S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const T = S[S.length - 1];
  const donde = ([x, y]) => { let m = 1e9, s = 0; for (let k = 1; k < P.length; k++) { const a = P[k - 1], u = P[k][0] - a[0], v = P[k][1] - a[1], f = clamp(((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v), 0, 1), d = Math.hypot(a[0] + u * f - x, a[1] + v * f - y); if (d < m) { m = d; s = S[k - 1] + (S[k] - S[k - 1]) * f; } } return s; };
  const par = CENTRO.par.map(n => { const e = BUS.list.find(q => q.name === n); return e && [n, donde(n === 'Central' ? enCentral(24, 6.3) : [e.cx, e.cy])]; }).filter(Boolean).concat(CENTRO.luz.map(p => ['', donde(p)]), [['', 10], ['', T - 10]]).sort((a, b) => a[1] - b[1]);
  return sinQuiebres({ P, par }, 60);
}
/* la calle a lo largo del recorrido, cada metro: altura (Z) y ladeo (I) alisados, y lo que la calzada dibujada sube sobre eso (E), que se va midiendo de cerca */
function perfil(L) {
  const n = L.P.length, z = [], l = []; for (let i = 0; i < n; i++) { const a = L.P[Math.max(0, i - 2)], b = L.P[Math.min(n - 1, i + 2)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = apoyo(L.P[i][0], L.P[i][1], (b[0] - a[0]) / m, (b[1] - a[1]) / m, suelo); z.push(q[2]); l.push(q[3]); }
  L.Z = alisa(z, 30); L.I = alisa(l, 400); L.E = new Float32Array(n).fill(.16); L.visto = new Uint8Array(n);
}
function mide(L, s0, s1) {
  let c = 0; for (let i = Math.max(0, s0 | 0); i <= Math.min(L.P.length - 1, s1) && c < 6; i++) { if (L.visto[i]) continue; const [x, y] = L.P[i]; if (!listaEn(x, y)) continue; c++; const h = pisoEn(x, y, L.Z[i] + .2, .6); L.visto[i] = 1; if (h !== null && Math.abs(h - L.Z[i] - .16) < .55) L.E[i] = h - L.Z[i] + .01; }
}
const val = (V, L, s) => { const S = L.S, n = S.length - 1; let i = clamp(s / S[n] * n, 0, n - 1) | 0; while (i > 0 && S[i] > s) i--; while (i < n - 1 && S[i + 1] < s) i++; const f = clamp((s - S[i]) / (S[i + 1] - S[i] || 1), 0, 1); return V[i] + (V[i + 1] - V[i]) * f; };

export function preparaBus(api, yo) {
  API = api; YO = yo; if (MB.listo) return; MB.listo = true;
  /* horario: parada, tramo con arranque y frenada, parada… Lo que no tiene nombre no es parada: un semáforo, o la punta por donde el bus entra y sale */
  const linea = (r, t0) => { const S = [0]; for (let k = 1; k < r.P.length; k++) S.push(S[k - 1] + Math.hypot(r.P[k][0] - r.P[k - 1][0], r.P[k][1] - r.P[k - 1][1]));
    const par = r.par.map(([n, s], k) => { const e = n ? BUS.list.find(q => q.name === n) : null; return { n: corto(n), s, e, t: 0, w: n ? PARA : 5, punta: !n && (k === 0 || k === r.par.length - 1) }; }), L = { P: r.P, S, par, t0, ruta: 'T1' }; par.forEach((p, k) => { p.t = t0; t0 += p.w; if (k < par.length - 1) { p.d = par[k + 1].s - p.s; const ta = VM / AC; p.vm = p.d > VM * ta ? VM : Math.sqrt(p.d * AC); p.ta = p.vm / AC; p.tv = 2 * p.ta + (p.d - p.vm * p.ta) / p.vm; t0 += p.tv; } }); L.t1 = t0; L.pub = par.filter(p => p.n); L.fin = L.pub[L.pub.length - 1]; return L; };
  /* un circuito es lo que un bus repite: en la troncal 1, la ida y la vuelta; en el Centro, su único sentido (sin L.sig, el viaje se acaba en la última parada) */
  const circuito = (R, n) => { const c = { L: [], TT: 0, n }; for (const r of R) { const L = linea(r, c.TT); L.C = c; c.L.push(L); c.TT = L.t1; } if (R.length > 1) c.L.forEach((L, k) => { L.sig = c.L[(k + 1) % R.length]; }); CIR.push(c); return c; };
  circuito(RUTA.map(alCarril).map(r => sinQuiebres(r)), N); MB.TT = CIR[0].TT;
  if (ECEN.group) circuito([porElCentro()], NC).L[0].ruta = CENTRO.ruta;
  LIN = CIR.flatMap(c => c.L);
  LIN.forEach(perfil); W.carrilBus = LIN.map(L => L.P);   /* para que el tráfico (trafico.js) les deje libre el carril */
  for (const C of CIR) for (let k = 0; k < C.n; k++) { const m = creaArticulado(); m.visible = false; MB.buses.push({ k, m, C, aviso: '', x: 0, y: 0, z: 0, h: 0, fx: 0, fy: 1, L: null, s: 0, par: -1, falta: 0, dz: [.16, .16, .16], sa: 0, La: null }); }
  mueve(true);
}
const en = (L, s, o) => { const { P, S } = L; s = clamp(s, 0, S[S.length - 1]); let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const f = (s - S[a]) / (S[b] - S[a] || 1); o.x = P[a][0] + (P[b][0] - P[a][0]) * f; o.y = P[a][1] + (P[b][1] - P[a][1]) * f; return o; };
const A = {}, C = {}, PE = [];
/* dónde va el bus k ahora mismo */
const ahora = b => { const T = b.C.TT; return ((reloj() + b.k * T / b.C.n) % T + T) % T; };
function pon(b) {
  const t = ahora(b), L = b.C.L.find(l => t < l.t1) || b.C.L[0], Q = L.par; let i = Q.length - 1; while (i > 0 && Q[i].t > t) i--; const p = Q[i], q = t - p.t; b.L = L; b.i = i; b.fuera = p.punta && q < p.w; b.prox = Q.slice(i + 1).find(o => o.n) || null;
  if (q < p.w) { b.s = p.s; b.v = 0; b.par = p.n ? i : -1; b.falta = p.n ? p.w - q : b.prox ? b.prox.t - t : 0; b.frena = true; } else { const u = q - p.w, r = p.tv - u; b.par = -1; b.falta = b.prox ? b.prox.t - t : r; b.v = u < p.ta ? AC * u : r < p.ta ? AC * r : p.vm; b.frena = r < p.ta; b.s = p.s + (u < p.ta ? AC * u * u / 2 : r < p.ta ? p.d - AC * r * r / 2 : p.vm * p.ta / 2 + p.vm * (u - p.ta)); }
  en(L, b.s + EJE, A); en(L, b.s - EJE, C); const l = Math.hypot(A.x - C.x, A.y - C.y) || 1; b.x = (A.x + C.x) / 2; b.y = (A.y + C.y) / 2; b.fx = (A.x - C.x) / l; b.fy = (A.y - C.y) / l; b.h = Math.atan2(b.fx, b.fy);
}
const suelo = (x, y) => Math.max(gz(x, y), gzDraw(x, y));
/* los letreros: a dónde va por fuera y qué parada sigue por dentro */
function letrero(b) { const L = b.L, p = L.par[b.par], F = (p === L.fin && L.sig || L).fin.n, a = p ? 'ESTACIÓN ' + p.n : b.prox ? 'PRÓXIMA PARADA: ' + b.prox.n : 'FUERA DE SERVICIO', t = F + '|' + a; if (t === b.aviso) return; b.aviso = t; b.m.letrero.pinta(F.toUpperCase(), L.ruta, a.toUpperCase()); }
function mueve(todo) {
  for (const b of MB.buses) { pon(b); const d = Math.hypot(b.x - YO.x, b.y - YO.y); b.m.visible = YO.on && !b.fuera && d < 1500; if (!b.m.visible && !todo) continue;
    const L = b.L, ds = b.La === L ? b.s - b.sa : 1e3, k = Math.abs(ds) > 20 ? 1 : 1 - Math.exp(-Math.abs(ds) / 3 - .02); b.sa = b.s; b.La = L;
    /* cerca de la persona se conoce la calzada dibujada y las ruedas se apoyan en ella; lejos va a la altura de costumbre */
    if (d < 150) mide(L, b.s - 8, b.s + 40);
    EJES.forEach((e, i) => { const s = b.s + e; en(L, s, A); b.dz[i] += (val(L.E, L, s) - b.dz[i]) * k; PE[i] = [A.x, A.y, val(L.Z, L, s) + b.dz[i], val(L.I, L, s)]; }); const m = b.m; m.pon(PE); b.z = (PE[0][2] + PE[2][2]) / 2;
    /* las ruedas ruedan lo que avanza el bus y las de adelante miran a donde va la curva; las puertas abren al parar y cierran antes de salir */
    { const a = ds / RUEDA; if (Math.abs(ds) < 20) m.rod = (m.rod + .28 * Math.tanh(a / .28)) % (Math.PI * 2); }   /* con tope por cuadro: si no, a cierta velocidad los rines parecen girar al revés */
    en(b.L, b.s + EJES[0] + 2.5, A); en(b.L, b.s + EJES[0] - .5, C); { const u = A.x - C.x, v = A.y - C.y; m.giro = u * u + v * v > 1 ? clamp(Math.atan2(m.f[0] * v - m.f[1] * u, m.f[0] * u + m.f[1] * v), -.6, .6) : 0; } m.freno = b.frena; m.meta = b.par >= 0 && b.falta > 1.9 && b.falta < PARA - .5 ? 1 : 0;
    letrero(b); }
}
/* una vez por cuadro */
export function pasoBus(dt) { if (!MB.listo) return; if (A30.buses) A30.buses.visible = !YO.on; if (!YO.on) { for (const b of MB.buses) b.m.visible = false; return; } if (MB.abordo) { MB.extra += dt * (prisa() - 1); }
  mueve(false); if (MB.abordo) { const p = MB.abordo.par >= 0; if (p !== MB.enPar) { MB.enPar = p; MB.calma = p && MB.ritmo > 1; } } }
/* el ritmo del viaje, de ×1 a ×4, como en el MegaCable: en cada parada vuelve solo a ×1 para poder bajarse y al arrancar sigue como iba; si se pulsa estando parado, la espera también pasa deprisa */
const prisa = () => (MB.calma ? 1 : MB.ritmo);
export const ritmoBus = n => { MB.ritmo = n; MB.calma = false; };
/* cada articulado son dos cajas, para que se pueda doblar. Con todos, también los que están parqueados (al tráfico no le estorban: ninguno va por su carril) */
export const busesCerca = (x, y, r, todos) => { const L = []; if (!MB.listo || !YO.on) return L; for (const b of MB.buses) if (!b.fuera && Math.hypot(b.x - x, b.y - y) < r + 9) L.push(...cajasDe(b.m, b.v)); if (todos) for (const m of MBUS.L) if (m.quieto && m.visible && Math.hypot(m.x - x, m.y - y) < r + 11) L.push(...cajasDe(m, 0)); return L; };
W.busesCerca = busesCerca;
/* el bus estorba a quien va a pie */
export function chocaBus(p, r, alto) { for (const c of busesCerca(p.x, p.y, 3, true)) if (p.z < c.z + c.alto && p.z + alto > c.z) empujaCaja(p, r, c.x, c.y, c.fx, c.fy, c.largo / 2, c.ancho / 2); }

/* ¿está la persona en la parada p de la línea L? En el andén de la estación o en la acera de al lado */
const enParada = (L, p) => { en(L, p.s, A); if (Math.hypot(A.x - YO.x, A.y - YO.y) < 8.5) return true; const e = p.e; if (!e) return false; const dx = YO.x - e.cx, dy = YO.y - e.cy; return Math.abs(dx * e.ux + dy * e.uy) < e.L / 2 + 9 && Math.abs(dy * e.ux - dx * e.uy) < e.Wd / 2 + 1.6 && Math.hypot(A.x - e.cx, A.y - e.cy) < 32; };
export function accionBus() {
  if (!MB.listo) return false;
  for (const b of MB.buses) { if (b.par < 0 || b.falta < .6) continue; const dx = YO.x - b.x, dy = YO.y - b.y; if (Math.hypot(dx, dy) > 40 || Math.abs(YO.z - b.z) > 3) continue; const p = b.L.par[b.par], a = Math.abs(dx * b.fx + dy * b.fy), o = Math.abs(dx * b.fy - dy * b.fx); if (!(a < LARGO + 1.5 && o < ANCHO + 3) && !enParada(b.L, p)) continue;
    const L2 = p === b.L.fin ? b.L.sig : b.L; if (!L2) continue; API.accion('Subir al Megabús', 'Estación ' + p.n + ' · hacia ' + L2.fin.n, () => API.pasa(() => sube(b))); return true; }
  for (const L of LIN) for (const p of L.pub) { if (!enParada(L, p) || p === L.fin && !L.sig) continue; const T = L.C.TT; let m = 1e9; for (const b of MB.buses) if (b.C === L.C) m = Math.min(m, ((p.t - ahora(b)) % T + T) % T);
    API.accion('Esperar el Megabús', 'Estación ' + p.n + ' · llega en ' + (m > 60 ? Math.floor(m / 60) + ' min ' : '') + Math.round(m % 60) + ' s', () => API.pasa(() => { MB.extra += Math.max(0, m - 1.5); })); return true; }
  return false;
}
function sube(b) { MB.abordo = b; MBUS.dentro = b.m; MB.ritmo = 1; MB.calma = false; MB.enPar = true; b.desde = b.L.par[b.par].n; b.giro = false; YO.modo = 'bus'; YO.otro = VIAJE; YO.vx = YO.vy = YO.v = 0; YO.aire = false; YO.cam.n = 0; YO.cam.yaw = b.h; YO.cam.pitch = -.2; YO.hb = null; }
/* un punto del cuerpo de adelante (x hacia el frente, y a la izquierda, z desde el piso de la calle), en el mapa */
const OJO = 2.2, ASIENTO = .92, pv = new THREE.Vector3(), enCaja = (m, x, y, z) => { const c = m.C[0]; pv.set(x, z, -y).applyQuaternion(c.quaternion).add(c.position); return [pv.x, -pv.z, pv.y]; };
const VIAJE = {
  /* en primera persona se va sentado adelante, a la derecha, y se ve el bus por dentro */
  ojo() { return enCaja(MB.abordo.m, SILLA[0] + .14, SILLA[1], OJO); },
  paso(dt) {
    const b = MB.abordo; if (YO.hb != null) { let g = b.h - YO.hb; g = Math.atan2(Math.sin(g), Math.cos(g)); YO.cam.yaw += g; } YO.hb = b.h; YO.h = b.h; YO.lado = 0;
    { const p = enCaja(b.m, SILLA[0], SILLA[1], ASIENTO); YO.x = p[0]; YO.y = p[1]; YO.z = YO.zv = p[2]; } YO.centro = { x: b.x, y: b.y, z: b.z + 2.2 }; const p = b.L.par[b.par], ult = p === b.L.fin;
    if (p) { const n = ult ? b.L.sig && b.L.sig.pub[1] : b.prox;
      API.accion('Bajarte en ' + p.n, (n ? 'o quédate para seguir hacia ' + n.n + ' · sale en ' : 'última parada del recorrido · sale en ') + Math.ceil(b.falta / prisa()) + ' s', () => API.pasa(() => baja(b, p)));
      if (ult && b.falta < .4 && !b.giro) { b.giro = true; API.pasa(() => { if (n) MB.extra += .5; else baja(b, p); }); } if (!ult) b.giro = false; }
    else if (b.prox) { API.info('Próxima parada: ' + b.prox.n + ' · ' + Math.round(b.falta / prisa()) + ' s · ' + Math.round(b.v * 3.6) + ' km/h' + (MB.ritmo > 1 ? ' · ×' + MB.ritmo : '')); }
  },
  tecla(c) { if (c === 'KeyT') { ritmoBus(MB.calma ? MB.ritmo : MB.ritmo % 4 + 1); return true; } return false; }
};
/* al bajar: el andén de la estación si queda a mano; si no, primero el lado izquierdo, que es el de las puertas */
function baja(b, p) {
  const L = [], e = p.e; if (e) { const nx = -e.uy, ny = e.ux; if (Math.hypot(e.cx - b.x, e.cy - b.y) < 14) L.push([e.cx, e.cy, gz(e.cx, e.cy) + 1.05, Math.atan2(nx, ny)]); }
  for (const o of [-2.6, -3.4, 2.6, 3.4, -4.4, 4.4, -6, 6]) for (const a of [3, 0, -3, 6, -6]) { const x = b.x + b.fx * a + b.fy * o, y = b.y + b.fy * a - b.fx * o; L.push([x, y, suelo(x, y) + .25, Math.atan2(b.fy * o, -b.fx * o)]); }
  if (b.desde !== p.n) hecha('megabus'); MB.abordo = MBUS.dentro = null; YO.otro = null; YO.modo = 'pie'; YO.cam.n = 0; API.pon(...L[0]); YO.sitios = L; }
export function dejaBus() { MB.abordo = MBUS.dentro = null; for (const b of MB.buses) b.m.visible = false; if (A30.buses) A30.buses.visible = true; }
/* para el radar: las paradas de los dos sentidos */
export const paradas = () => (LIN ? LIN.flatMap(L => L.pub.map(p => { en(L, p.s, A); return { n: p.n, x: A.x, y: A.y }; })) : []);
export const trazaBus = () => RUTA.map(r => r.P);
