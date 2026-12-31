/* Avenida de las Américas, en Pereira, del Terminal de Transportes (calle 17) a la Universidad Católica, unos 4.000 m por cada calzada. Hasta el puente
   peatonal de la carrera 28 las dos van apartadas: la norte sube del retorno de la calle 17, pasa frente al Museo de Arte y rodea la manzana por arriba; la sur
   baja por el pie de los talleres y pasa bajo el puente de la calle 21 y el de la carrera 19. De ahí al occidente se juntan, con palmas reales en el
   separador, potreros al sur y conjuntos, estaciones de servicio y casas al norte (americascentro.js), y desde El Jardín siguen por los grandes
   almacenes, la glorieta de la calle 50 y la portada de la Católica, ya fuera del mapa del juego (americasoeste.js).

   De dónde sale cada cosa:
   · los ejes, de OpenStreetMap (americasdata.js); los anchos, los prados y los andenes, de la foto aérea y de Street View;
   · las losas de concreto y los parches de asfalto, la pintura, los muros, los cerramientos, los avisos y las fachadas, de Street View (marzo de 2024
     a marzo de 2026);
   · los edificios son los del mapa, con la altura (IGAC, salvo donde la foto la desmiente) y el color corregidos.
   Aproximado: el relieve de 30 m se suaviza a lo largo de cada calzada; las fachadas que en las fotos quedan tapadas por árboles llevan pisos y
   colores estimados; las vallas llevan anuncios inventados.
   El predio y la bahía del Museo de Arte (MUSEO) no se tocan: son de otro módulo, y ahí el relieve queda como está. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, gz, gzRaw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { PROPS } from './props.js';
import { Buf, drape } from './victoria.js';
import { Mascara, rnd, dentro, dlinea, centro } from './bloques.js';
import { arbol, ARB } from './arboles.js';
import { ringOf, atlas } from './pintadas.js';
import { caja, barra, tubo, moto, enF, rgb } from './calle.js';
import { poner } from './carros.js';
import { hazEje } from './avenida30.js';
import { sumar } from './transversal21.js';
import { sectorCentral } from './americascentro.js';
import { alturaMat } from './matecana.js';
import { GLO, prepOeste, sectorOccidental, siembraOeste, viasOeste, hileras } from './americasoeste.js';
import { FAC } from './americasfac.js';
import { PLAT, sueloSH, enCalleSH } from './santahelena.js';
import { ORI, OCC, PUNTA, F_ORI, D_ORI, F_OCC, D_OCC, AND_ORI, AND_OCC, SEP_ORI, SEP_OCC, ASF_OCC, ASF_ORI, MUSEO, PARADEROS, CEBRAS, ENTRADAS, MESAS, EDIF, NUEVOS, TAL, OESTE } from './americasdata.js';
import { hilos } from './hilos.js';

export const AME = { ready: false, listo: false, group: null, bocas: [], tri: 0 };
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const fila = (T, x) => { let i = 1; if (x <= T[0][0]) return T[0]; while (i < T.length && x > T[i][0]) i++; if (i === T.length) return T[i - 1]; const a = T[i - 1], b = T[i], f = (x - a[0]) / (b[0] - a[0]); return a.map((v, k) => lerp(v, b[k], f)); };
const ZC = .1, ZA = .25, HUECO = 26;   /* sobre el suelo: calzada, andén y prado · separación entre calzadas hasta la que el separador es un solo prado */

/* ───────── ejes, de occidente a oriente; desvío positivo hacia el norte. S: calzada sur (al Terminal) · N: calzada norte (a Cuba) ───────── */
const corta = P => { const i = P.findIndex(p => p[0] > PUNTA), a = P[i - 1], b = P[i], f = (PUNTA - a[0]) / (b[0] - a[0]); return [[PUNTA, lerp(a[1], b[1], f)], ...P.slice(i)]; };
const eje = (P, sg, F, D, AND, SEP, ASF, id) => { const E = hazEje(corta(P)), en = V => s => { const f = clamp(s, 0, E.L) / E.paso, i = Math.min(E.n - 2, f | 0); return lerp(V[i], V[i + 1], f - i); }; E.sg = sg; E.id = id; const k = en(E.A.map(p => fila(F, p[0])[1])), m = en(E.A.map(p => fila(D, p[0])[1])); E.K = s => -sg * k(s); E.M = s => sg * m(s); E.and = s => fila(AND, E.at(s)[0]); E.sep = s => fila(SEP, E.at(s)[0]); E.asf = x => ASF.some(a => x > a[0] && x < a[1]); return E; };
const S = eje(ORI, 1, F_ORI, D_ORI, AND_ORI, SEP_ORI, ASF_ORI, 'S'), N = eje(OCC, -1, F_OCC, D_OCC, AND_OCC, SEP_OCC, ASF_OCC, 'N'), EJES = [S, N]; AME.S = S; AME.N = N;
/* cerca de una punta el eje se devuelve sobre sí mismo (retorno de la calle 17): abscisa de la x pedida, contada desde occidente */
const sx = (E, x) => { for (let i = 1; i < E.n; i++) if (E.A[i][0] >= x) return (i - 1 + (x - E.A[i - 1][0]) / (E.A[i][0] - E.A[i - 1][0] || 1)) * E.paso; return E.L; };
/* separador: del borde de la calzada sur, el de la norte que le toca enfrente */
const vano = s => { const p = S.pt(s, S.M(s)), q = N.st(p[0], p[1], 34); if (!q || q[0] < 1) return null; const o = N.M(q[0]), w = o - q[1]; return w > .5 && w < HUECO && Math.abs(q[1]) > 1 ? { p, q: N.pt(q[0], o), w, s2: q[0] } : null; };
const enMuseo = (x, y) => x > 2694 && x < 2770 && dentro(x, y, MUSEO);
/* 1, calzada sur · 2, calzada norte · 0, fuera; m: metros de más a cada lado */
function en(x, y, m) {
  if (x < PUNTA - 12 || x > 2990 || y < 2265 || y > 2895) return 0; if (x < 700 && y < 2480) return 0;
  for (const E of EJES) { const q = E.st(x, y, 16 + m); if (!q) continue; const a = E.K(q[0]), b = E.M(q[0]); if (q[1] > Math.min(a, b) - m && q[1] < Math.max(a, b) + m) return E === S ? 1 : 2; } return 0;
}
AME.en = en;

/* ───────── el suelo ───────── */
const crudo = (x, y) => (x < 0 ? alturaMat(x, y) : gzRaw(x, y));   /* al occidente de x = 0 manda el relieve del anexo del aeropuerto */
function perfil(E) { const Z = E.A.map((p, i) => { let z = 0, w = 0; for (let k = -10; k <= 10; k++) { const q = E.A[clamp(i + k, 0, E.n - 1)], v = 11 - Math.abs(k); z += crudo(q[0], q[1]) * v; w += v; } return z / w; }); return s => { const f = clamp(s, 0, E.L) / E.paso, i = Math.min(E.n - 2, f | 0); return lerp(Z[i], Z[i + 1], f - i); }; }
export function padAmericas() {
  const zE = new Map(EJES.map(E => [E, perfil(E)]));
  /* del Jardín al occidente las dos calzadas van a la par: cada una toma casi la cota media de las dos (el relieve de 30 m las separaba hasta 3 m) */
  { const Z = EJES.map(E => { const o = E === S ? N : S, z = zE.get(E), zo = zE.get(o); return E.A.map((p, i) => { const s = i * E.paso, w = .92 * sm((880 - p[0]) / 90), q = w > 0 ? o.st(p[0], p[1], 70, 60) : null; return q ? lerp(z(s), (z(s) + zo(q[0])) / 2, w) : z(s); }); }); EJES.forEach((E, e) => zE.set(E, s => { const f = clamp(s, 0, E.L) / E.paso, i = Math.min(E.n - 2, f | 0); return lerp(Z[e][i], Z[e][i + 1], f - i); })); }
  const quieto = [sx(N, 2676), sx(N, 2772)], libre = s => clamp(Math.max((quieto[0] - s) / 24, (s - quieto[1]) / 24), 0, 1);   /* frente al museo no se toca */
  /* explanadas de las estaciones, la cancha y la sala de ventas, emparejadas con la calzada */
  const mesas = MESAS.map(([c, P]) => { const X = P.map(p => p[0]), Y = P.map(p => p[1]), h = Math.min(...X) < 880 ? 6.5 : 0, m = 9 + h; return { E: c === 's' ? S : N, P, h, b: [Math.min(...X) - m, Math.max(...X) + m, Math.min(...Y) - m, Math.max(...Y) + m] }; });
  const mesa = (x, y, z) => { for (const m of mesas) { if (x < m.b[0] || x > m.b[1] || y < m.b[2] || y > m.b[3]) continue; const d = dentro(x, y, m.P) ? 0 : Math.max(0, dlinea(x, y, [...m.P, m.P[0]]) - m.h); if (d >= 9) continue; const q = m.E.st(x, y, m.h ? 95 : 50); if (q) z = lerp(z, zE.get(m.E)(q[0]) + .05, 1 - sm(d / 9)); } return z; };
  /* la glorieta de la 50, en un solo plano entre las dos calzadas */
  const zg = [S, N].map(E => zE.get(E)(sx(E, GLO.x))), glo = (x, y, z) => { const d = Math.hypot(x - GLO.x, y - GLO.y); return d > GLO.R + 14 ? z : lerp(lerp(zg[0], zg[1], clamp((y - GLO.y + 24) / 48, 0, 1)), z, sm((d - GLO.R) / 14)); };
  /* barrancos: el barrio o el almacén queda en alto, detrás del andén. Solo suben el relieve, nunca lo bajan */
  const tal = TAL.map(([c, xa, xb, o0, o1, h, fin]) => { const E = c === 's' ? S : N, s0 = sx(E, xa), s1 = sx(E, xb), P = []; for (let s = s0; s <= s1; s += 10) P.push(E.pt(s, 0), E.pt(s, -E.sg * (fin + 40))); const X = P.map(p => p[0]), Y = P.map(p => p[1]); return { E, s0, s1, o0, o1, h, fin, b: [Math.min(...X) - 14, Math.max(...X) + 14, Math.min(...Y) - 14, Math.max(...Y) + 14] }; });
  const barranco = (x, y, z) => { for (const t of tal) { if (x < t.b[0] || x > t.b[1] || y < t.b[2] || y > t.b[3]) continue; const q = t.E.st(x, y, t.fin + 40); if (!q) continue; const d = -t.E.sg * (q[1] - t.E.K(q[0])), l = sm((q[0] - t.s0 + 7) / 14) * sm((t.s1 + 7 - q[0]) / 14); if (d < t.o0 || l <= 0) continue; const m = zE.get(t.E)(q[0]) + t.h * sm((d - t.o0) / (t.o1 - t.o0)), w = l * (1 - sm((d - t.fin) / 36)); if (m > z) z = lerp(z, m, w); } return z; };
  const zav = x => zE.get(N)(sx(N, x)), top = (x, y, z) => { z = sueloSH(x, y, barranco(x, y, glo(x, y, mesa(x, y, z))), zav); let w = 0, sz = 0, k = 0;
    for (const E of EJES) { const q = E.st(x, y, 30); if (!q) continue; const s = q[0], a = E.K(s), b = E.M(s), lo = Math.min(a, b) - 3.6, hi = Math.max(a, b) + 3.6, e = Math.max(lo - q[1], q[1] - hi, 0), c = (1 - sm(e / 12)) * sm(s / 20) * sm((E.L - s) / 20) * (E === N ? sm(libre(s)) : 1); if (c <= 0) continue; const v = c / (1 + e * e); sz += zE.get(E)(s) * v; w += v; if (c > k) k = c; }
    return w > 0 ? lerp(z, sz / w, k) : z; };
  (W.pads = W.pads || []).push(AME.pad = { x0: Math.max(-1, PUNTA - 5), y0: 2265, x1: 2992, y1: 2945, top, cut: (x, y, z) => top(x, y, z) - ((x < 185 && enCalleSH(x, y, 2.6)) || en(x, y, x < 880 ? 2.4 : 1.4) || (x < 880 && mesas.some(m => m.h && x > m.b[0] && x < m.b[1] && y > m.b[2] && y < m.b[3] && dentro(x, y, m.P))) ? .32 : 0), calles: true }); AME.top = top;
}
/* el suelo de más allá del borde del mapa: después del anexo del aeropuerto y antes de la Católica */
export function sueloAmericas() { if (AME.top) prepOeste(AME.top, en, [...solidos(), [[-545, 2795], [-520, 2788], [-512, 2850], [-535, 2850]], [[-250, 2764], [-150, 2764], [-150, 2845], [-250, 2845]], [[-250, 2676], [0, 2676], [0, 2728], [-250, 2728]], [[-150, 2764], [-78, 2764], [-78, 2794], [-150, 2794]]]); }
const solidos = () => (AME.solidos = AME.solidos || [...OESTE.map(o => o[0]), ...hileras().map(c => c.P), PLAT]);

/* ───────── antes de levantar la ciudad ───────── */
const bDe = (x, y) => { let r = -1, rd = 1e9; for (let b = 0; b < W.nb; b++) { if (Math.abs(W.bCx[b] - x) > 70 || Math.abs(W.bCy[b] - y) > 70 || W.bHide[b]) continue; if (!dentro(x, y, ringOf(b).P)) continue; if (W.bR[b] < rd) { rd = W.bR[b]; r = b; } } return r; };
export function prepAmericas() {
  if (!AME.pad || !W.ways || !W.roads) return;
  W.andenAmericas = true;   /* el andén provisional que dibuja el museo al oriente de su bahía ya no hace falta */
  for (const [x, y] of [[144, 2665], [680, 2622]]) { const b = bDe(x, y); if (b >= 0) W.bHide[b] = 1; }   /* la cubierta de la estación y un lote que el mapa da por casas */
  sumar(NUEVOS.map(([P, h]) => ({ P, h })));
  /* las vías del mapa que son la propia avenida: la calzada la tiende este módulo, pero siguen en la red para que pase el tráfico. Las demás se cortan en el borde */
  const otras = [], gancho = (Q, k, f) => { const pv = Q[k]; Q[k] = (x, y) => (pv && pv(x, y)) || f(x, y); }, si = () => true, enPav = (x, y) => en(x, y, .3) > 0 && en(x + 2, y, .3) > 0 && en(x - 2, y, .3) > 0, enAnd = (x, y) => en(x, y, 3.4) > 0; AME.vias = 0;
  for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio || Q.covered || !(Q.cls <= 2 || Q.cls === 6)) continue; if (Q.lift && Q.lift.some(v => v > 1)) continue;   /* los puentes de la calle 21 y la carrera 19 pasan por encima */
    let toca = 0, eje = 0, den = 0; for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (en(x, y, 1.6)) den++; for (const E of EJES) { const q = E.st(x, y, 3, 60); if (q && Math.abs(q[1]) < 1.6) { eje++; break; } } if (k) { const px = Q[k * 2 - 2], py = Q[k * 2 - 1], m = Math.ceil(Math.hypot(x - px, y - py) / 4); for (let i = 0; i <= m && !toca; i++) if (en(lerp(px, x, i / m), lerp(py, y, i / m), 4)) toca = 1; } } if (!toca) continue;
    if (eje === n) { AME.vias++; if (den === n) for (const k of ['sinAnden', 'sinPoste', 'sinFarola', 'sinCalzada']) gancho(Q, k, si); else { for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, k, enAnd); gancho(Q, 'sinCalzada', enPav); } continue; }
    otras.push(Q); for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, k, enAnd); gancho(Q, 'sinCalzada', enPav); { const pv = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => !!(pv && pv(a, b, c, d)) || enAnd(a, b) || enAnd(c, d) || enAnd((a + c) / 2, (b + d) / 2); } }
  otras.push(...viasOeste(en));
  if (W.junc) for (const J of W.junc) if (en(J.x, J.y, 2) && !(J.lift > 1)) { J.sinAnden = true; J.plano = true; J.lift = -10; }
  { const pv = W.sinSenal; W.sinSenal = (x, y) => (pv && pv(x, y)) || en(x, y, 7) > 0; }
  /* bocacalles: donde una calle cruza un sardinel, el andén se abre */
  const B = []; for (const Q of otras) { if (Q.cls > 2) continue; const n = Q.length / 2; let pv = null; for (let k = 0; k < n - 1; k++) { const ax = Q[k * 2], ay = Q[k * 2 + 1], bx = Q[k * 2 + 2], by = Q[k * 2 + 3], l = Math.hypot(bx - ax, by - ay), m = Math.max(1, Math.ceil(l * 2));
    for (let i = k ? 1 : 0; i <= m; i++) { const x = lerp(ax, bx, i / m), y = lerp(ay, by, i / m), cur = {}; for (const E of EJES) { const q = E.st(x, y, 16); if (!q) continue; const t = E.at(q[0]), sn = Math.abs((bx - ax) * t[3] - (by - ay) * t[2]) / (l || 1); for (const [c, f] of [['k', E.K], ['m', E.M]]) { const o = f(q[0]), v = q[1] > o, id = E.id + c; cur[id] = v; if (pv && pv[id] !== undefined && pv[id] !== v) B.push({ id, s: q[0], hb: Math.min(11, (Q.hw + .5) / Math.max(.3, sn)), cls: Q.cls }); } } pv = cur; } } }
  for (const [x, c, hb] of ENTRADAS) { const E = c === 's' ? S : N; B.push({ id: E.id + 'k', s: sx(E, x), hb, cls: 3 }); }
  for (const x of [-354, -299]) for (const E of EJES) B.push({ id: E.id + 'm', s: sx(E, x), hb: 8.4, cls: 0 });   /* los dos giros de la glorieta */
  AME.bocas = B; AME.otras = otras;

  /* edificios de la tabla: alto, color y fachada */
  const quien = EDIF.map(e => bDe(e[0], e[1])), pinta = (b, c) => { const q = parseInt(c.slice(1), 16); W.bAttr[b] |= 16; W.bRGB[b * 3] = q >> 16; W.bRGB[b * 3 + 1] = q >> 8 & 255; W.bRGB[b * 3 + 2] = q & 255; };
  const nivel = (x, y) => { let r = null, rd = 60; for (const E of EJES) { const q = E.st(x, y, 60); if (q && Math.abs(q[1]) < rd) { rd = Math.abs(q[1]); const p = E.pt(q[0], E.K(q[0]) - E.sg * 3); r = gz(p[0], p[1]) + ZA; } } return r; };
  AME.fac = []; AME.tejas = []; AME.sinCasa = 0; EDIF.forEach((e, i) => { const b = quien[i]; if (b < 0) { AME.sinCasa++; return; } const zv = nivel(e[0], e[1]), za = gz(W.bCx[b], W.bCy[b]) + .05, z = e[5] && e[5].piso ? gz(...e[5].piso) + ZC : e[4] && e[4] !== 'liso' && zv !== null ? Math.max(zv, Math.min(za, zv + 2.4)) : za; if (e[2]) { W.bH[b] = Math.max(2.4, z + e[2] - W.bZ0[b]); W.bZ1[b] = W.bZ0[b] + W.bH[b]; } W.bRect[b] = 0; pinta(b, e[3]); W.bKind[b] = 0; if (e[5] && e[5].tj) AME.tejas.push({ b, c: e[3] }); if (e[4]) AME.fac.push({ b, z, f: e[4], o: e[5], c: e[3] }); });
  muros();
  /* árboles del mapa y monte silvestre fuera de las calzadas y los andenes */
  { const m = new Mascara(0, 2265, 2990, 2900, 2); for (const E of EJES) for (let i = 0; i < E.n - 1; i++) { const s = i * E.paso, a = E.K(s), b = E.M(s), c = (a + b) / 2; m.linea([E.pt(s, c), E.pt(s + E.paso, c)], Math.abs(a - b) / 2 + 2.6); } m.poli([[2040, 2476], [2042, 2524], [2150, 2520], [2160, 2476]], 0); for (const q of MESAS) m.poli(q[1], 0); for (const P of solidos()) if (P[0][0] > -10) m.poli(P, 3); m.aplica(); }
  { const n0 = ARB.lista.length; ARB.lista = ARB.lista.filter(a => !(a.x > PUNTA && a.x < 2990 && a.y > 2265 && a.y < 2895 && (en(a.x, a.y, 2.6) || MESAS.some(q => dentro(a.x, a.y, q[1])) || (a.x < 880 && solidos().some(P => dentro(a.x, a.y, P) || dlinea(a.x, a.y, P, true) < 2))))); AME.talados = n0 - ARB.lista.length; }
  if (META.labels && !META.labels.some(l => l[0] === 'Avenida de las Américas')) META.labels.push(['Avenida de las Américas', 2330, 2652, 2], ['Avenida de las Américas', 1380, 2826, 2], ['Avenida de las Américas', 470, 2556, 2]);
  siembra(); AME.listo = true;
}
/* qué muros de cada edificio dan a la avenida: los que la miran sin otro edificio delante */
const cercanos = () => { if (AME.cer) return AME.cer; const L = []; for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && W.bCx[b] > PUNTA - 40 && W.bCx[b] < 3010 && W.bCy[b] > 2240 && W.bCy[b] < 2930) { const P = ringOf(b).P; let r = 0; for (const p of P) r = Math.max(r, Math.hypot(p[0] - W.bCx[b], p[1] - W.bCy[b])); L.push({ b, P, r, x: W.bCx[b], y: W.bCy[b] }); } for (const P of solidos()) { const c = centro(P); let r = 0; for (const p of P) r = Math.max(r, Math.hypot(p[0] - c[0], p[1] - c[1])); L.push({ b: P, P, r, x: c[0], y: c[1] }); } return (AME.cer = L); };
const enCasa = (x, y, salvo) => { for (const c of cercanos()) if (c.b !== salvo && Math.abs(x - c.x) <= c.r && Math.abs(y - c.y) <= c.r && dentro(x, y, c.P)) return true; return false; };
const GRAN = new Set(['constructor', 'homecenter', 'alkosto', 'curvo', 'moderno', 'quiosco', 'liso']);   /* se ven desde lejos y por todos los costados */
function muros() {
  AME.cer = null; for (const f of AME.fac) { const R = ringOf(f.b), n = R.P.length, L = [];
    for (let k = 0; k < n; k++) { let a = R.P[k], b = R.P[(k + 1) % n]; if (!R.ccw) [a, b] = [b, a]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1.1) continue; const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, nx = ty, ny = -tx, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      let ok = f.f === 'quiosco' || f.f === 'homecenter' || f.f === 'constructor' || f.f === 'alkosto' || f.f === 'curvo' || f.f === 'moderno'; for (const E of EJES) { const q = E.st(mx, my, GRAN.has(f.f) ? 95 : 48, 25); if (!q) continue; const p = E.pt(q[0], 0), d = Math.hypot(p[0] - mx, p[1] - my) || 1; if (((p[0] - mx) * nx + (p[1] - my) * ny) / d > .33) ok = true; } if (!ok || (enCasa(mx + nx * 1.1, my + ny * 1.1, f.b) && enCasa(a[0] + tx * .8 + nx * 1.1, a[1] + ty * .8 + ny * 1.1, f.b))) continue; L.push({ k, a, b, l, nx, ny }); }
    let g = 0; for (const m of L) g = Math.max(g, m.l); L.forEach((m, i) => { m.i = i; m.main = m.l === g; W.bPlain.set(f.b, (W.bPlain.get(f.b) || 0) | (1 << m.k)); }); if (W.bZ1[f.b] - f.z < 14) W.bPlain.set(f.b, (1 << Math.min(30, n)) - 1);   /* las culatas de las casas y los talleres son ciegas */
    if (GRAN.has(f.f)) W.bPlain.set(f.b, (1 << Math.min(30, n)) - 1);
    f.m = L; }
}

/* ───────── lo que se siembra ───────── */
function planta(x, y, h, esp, z) { if (enMuseo(x, y)) return; x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (x >= 0 && !W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 }); arbol(x, y, h, esp, { z: z === undefined ? gz(x, y) + .02 : z }); AME.arboles++; }
const dBoca = (id, s) => { let d = 1e9; for (const b of AME.bocas) if (b.id === id) d = Math.min(d, Math.abs(s - b.s) - b.hb); return d; };
function siembra() {
  const R = rnd(1705); AME.arboles = 0; AME.jardin = [];
  const cerca = (x, y, r) => AME.jardin.some(j => Math.hypot(j[0] - x, j[1] - y) < r), cabe = (x, y, r) => !en(x, y, r) && !enCasa(x, y) && !enMuseo(x, y) && !MESAS.some(q => dentro(x, y, q[1])) && !AME.otras.some(Q => Q.cls <= 2 && dlinea(x, y, Array.from({ length: Q.length / 2 }, (_, k) => [Q[k * 2], Q[k * 2 + 1]])) < Q.hw + 1);
  /* por el lado c ('k', fachadas; 'm', separador) de la calzada E, entre dos x, a o metros del sardinel */
  const orilla = (E, c, xa, xb, paso, o, L) => { for (let s = sx(E, xa) + R() * paso * .5, s1 = sx(E, xb); s < s1; s += paso * (.75 + R() * .5)) { if (dBoca(E.id + c, s) < 2.5) continue; const oo = (typeof o === 'number' ? o : lerp(o[0], o[1], R())), p = E.pt(s, c === 'k' ? E.K(s) - E.sg * oo : E.M(s) + E.sg * oo), [e, h0, h1] = L[(R() * L.length) | 0]; if (!cabe(p[0], p[1], .5) || cerca(p[0], p[1], 3)) continue; planta(p[0], p[1], h0 + R() * (h1 - h0), e); AME.jardin.push(p); } };
  /* calzada norte, de oriente a occidente: los árboles viejos de la calle 17, el parque frente al museo, el talud de la 21 y la curva del monte */
  orilla(N, 'k', 2852, 2935, 10, 1.3, [['casco', 7, 9], ['saman', 8, 10], ['mango', 6, 8]]);
  orilla(N, 'm', 2835, 2940, 9, [6, 11], [['urapan', 9, 13], ['saman', 9, 12], ['yarumo', 8, 11]]);
  orilla(N, 'm', 2700, 2790, 11, [5, 9], [['saman', 9, 13], ['tulipan', 7, 9], ['guayacan', 6, 8]]);
  orilla(N, 'k', 2562, 2692, 10, [4.5, 8.5], [['saman', 9, 12], ['araucaria', 10, 13], ['casco', 7, 9], ['tulipan', 8, 11]]);
  orilla(N, 'k', 2436, 2478, 7, [4, 8], [['saman', 10, 13], ['mango', 8, 10], ['urapan', 9, 12]]); orilla(N, 'm', 2430, 2476, 8, [2.5, 6], [['saman', 9, 12], ['yarumo', 8, 11]]);
  orilla(N, 'k', 2180, 2392, 12, [5, 8.5], [['saman', 8, 12], ['acacia', 7, 10], ['casco', 6, 8]]); orilla(N, 'k', 2300, 2390, 7, 3.4, [['duranta', .9, 1.2], ['arbusto', .9, 1.4]]);
  orilla(N, 'k', 1962, 2070, 7, [3.5, 9], [['saman', 9, 13], ['yarumo', 9, 12], ['urapan', 10, 13], ['matorral', 2, 3.4]]); orilla(N, 'm', 1950, 2128, 6, [3.5, 9], [['guadua', 9, 12], ['urapan', 9, 13], ['yarumo', 8, 11], ['matorral', 2, 3.4]]);
  /* calzada sur, de oriente a occidente */
  orilla(S, 'k', 2652, 2712, 13, .9, [['real', 5, 6.5], ['ficus', 5, 7]]); orilla(S, 'k', 2655, 2705, 5, [5, 9], [['reina', 2.4, 3.6], ['mata', .8, 1.2], ['flor', .9, 1.4], ['ficus', 6, 8]]);
  orilla(S, 'm', 2655, 2734, 9, 1, [['guayacan', 4, 6], ['casco', 5, 7]]); orilla(S, 'k', 2560, 2604, 7, [4, 8], [['urapan', 9, 12], ['matorral', 2, 3], ['ficus', 6, 8]]);
  orilla(S, 'k', 2350, 2432, 15, .9, [['ficus', 3.5, 5.5]]); orilla(S, 'm', 2342, 2470, 11, [2, 3.4], [['saman', 9, 13], ['ficus', 8, 10], ['casco', 7, 9]]); orilla(S, 'm', 2240, 2342, 13, [3, 6], [['saman', 10, 14], ['urapan', 9, 12], ['matorral', 2, 3]]);
  orilla(S, 'm', 1960, 2236, 6, [3.5, 9], [['urapan', 9, 13], ['yarumo', 8, 12], ['saman', 9, 13], ['matorral', 2.2, 3.6], ['casco', 7, 10]]); orilla(S, 'k', 1945, 2030, 8, [4, 7], [['mango', 7, 10], ['yarumo', 7, 10], ['saman', 8, 11]]); orilla(S, 'k', 1908, 1940, 10, [5, 8], [['casco', 8, 11], ['saman', 9, 12]]);
  /* sector central: arboleda y seto frente al conjunto, monte y antejardines al norte; caña brava y potrero al sur */
  orilla(N, 'k', 1752, 1852, 9, 1, [['urapan', 9, 12], ['casco', 8, 10], ['saman', 9, 11]]); orilla(N, 'k', 1752, 1848, 1.8, 5.2, [['duranta', 1.5, 1.9]]); orilla(N, 'm', 1750, 1905, 9, [4, 14], [['saman', 10, 13], ['urapan', 10, 13], ['yarumo', 9, 12], ['matorral', 2, 3]]);
  orilla(N, 'k', 1398, 1468, 4.5, [3.6, 11], [['matorral', 2.2, 3.6], ['yarumo', 8, 11], ['urapan', 9, 12], ['guadua', 9, 12]]); orilla(N, 'k', 1562, 1632, 9, [3.4, 5], [['real', 5, 7], ['ficus', 3.5, 5], ['arbusto', 1, 1.6]]); orilla(N, 'k', 1240, 1392, 13, 2.9, [['mango', 4, 6], ['ficus', 3.5, 5], ['arbusto', 1, 1.7], ['robelini', 2, 3]]);
  orilla(N, 'k', 1044, 1160, 11, 1.3, [['mango', 6, 9], ['ficus', 5, 7], ['casco', 6, 8]]); orilla(N, 'k', 885, 1040, 8, [12.4, 14.5], [['mango', 6, 8], ['casco', 7, 9], ['ficus', 5, 7], ['urapan', 9, 11]]);
  orilla(S, 'k', 1362, 1752, 3.4, [5, 8.5], [['matorral', 2.2, 3.4], ['matorral', 1.8, 2.8], ['matorral', 2.4, 3.8], ['guadua', 6, 9]]); orilla(S, 'k', 1380, 1745, 26, [1, 1.3], [['casco', 6, 9], ['saman', 8, 11]]); orilla(S, 'k', 1235, 1362, 4.2, [6.4, 10], [['matorral', 1.8, 2.8], ['matorral', 2, 3.2], ['mango', 6, 8]]);
  orilla(S, 'k', 1862, 1902, 9, [4, 5.6], [['ficus', 10, 13], ['saman', 9, 12]]); orilla(S, 'k', 1770, 1812, 3.2, 3.2, [['reina', 1.4, 2], ['duranta', .7, 1], ['robelini', 2.2, 3]]); orilla(S, 'k', 1008, 1048, 6, [5, 6.5], [['robelini', 3, 4.2], ['real', 4, 5.5]]); orilla(S, 'k', 884, 920, 8, [5, 12], [['matorral', 1.6, 2.4], ['yarumo', 7, 9]]);
  siembraOeste(planta, orilla, S, N, R);
  { let u = 0; for (let s = sx(S, -836); s < sx(S, 1722); s += 11) { const v = vano(s), x = S.at(s)[0]; if (!v || v.w < 1.1 || (x > 1040 && x < 1430) || (x < 880 && dBoca('Sm', s) < 2)) continue; const p = [lerp(v.p[0], v.q[0], .5), lerp(v.p[1], v.q[1], .5)]; if (!cabe(p[0], p[1], .4)) continue; const o = x > 880 && x < 1040 && u++ % 3 === 0; planta(p[0], p[1], o ? 6 + R() * 2 : 9 + R() * 2.5, o ? 'casco' : 'real'); AME.jardin.push(p); } }
  /* separador donde es un solo prado */
  for (let s = 4; s < S.L; s += 7 + R() * 7) { const v = vano(s); if (!v || v.w < 5 || S.at(s)[0] < 1722) continue; const f = .3 + R() * .4, p = [lerp(v.p[0], v.q[0], f), lerp(v.p[1], v.q[1], f)]; if (cerca(p[0], p[1], 6) || !cabe(p[0], p[1], 1.4)) continue; const x = p[0], L = x > 2690 ? [['saman', 9, 13], ['tulipan', 7, 10]] : x > 2540 ? [['saman', 9, 12], ['urapan', 9, 12], ['almendro', 5, 7]] : [['saman', 8, 12], ['casco', 7, 9], ['real', 9, 12]], [e, h0, h1] = L[(R() * L.length) | 0]; planta(p[0], p[1], h0 + R() * (h1 - h0), e); AME.jardin.push(p); }
  /* el agave de la casa del restaurante */
  for (const [x, y, h, e] of [[2526, 2494.5, 1.6, 'mata'], [2524.5, 2495, 1.2, 'mata']]) arbol(x, y, h, e, { z: gz(x, y) + .3 });
}

/* ───────── materiales ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function materiales() {
  const R = rnd(1717), M = {}, DS = THREE.DoubleSide, suelo = (map, f, o) => new THREE.MeshStandardMaterial(Object.assign({ map: rep(map), vertexColors: true, roughness: .94, metalness: 0, side: DS, polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -2 * f }, o || {}));
  const mota = (c, w, h, n, C, a, b) => { for (let k = 0; k < n; k++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect(R() * w, R() * h, a + R() * b, a + R() * b); } }, grieta = (c, w, h, n, col) => { c.strokeStyle = col; c.lineWidth = 1.3; for (let k = 0; k < n; k++) { let x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 7; i++) { x += (R() - .5) * 46; y += R() * 40; c.lineTo(x, y); } c.stroke(); } };
  M.asf = suelo(tex(512, 512, (c, w, h) => { c.fillStyle = '#626264'; c.fillRect(0, 0, w, h); mota(c, w, h, 15000, ['rgba(25,25,27,.17)', 'rgba(200,198,190,.1)', 'rgba(120,115,105,.1)'], 1, 2.6); for (let k = 0; k < 4; k++) { c.fillStyle = R() < .6 ? 'rgba(34,34,36,.2)' : 'rgba(140,138,132,.16)'; c.fillRect(R() * w, R() * h, 24 + R() * 90, 40 + R() * 120); } grieta(c, w, h, 8, 'rgba(22,22,24,.4)'); }), 4.6, { polygonOffsetUnits: -14 });
  /* losas de concreto: una vuelta son los dos carriles (u) por cuatro losas de 4 m (v), con las juntas negras, la huella de las ruedas y losas repuestas */
  M.vial = suelo(tex(512, 1024, (c, w, h) => { c.fillStyle = '#a19e94'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const r = R(); c.fillStyle = r < .16 ? 'rgba(212,208,196,.34)' : r < .4 ? 'rgba(70,68,62,.12)' : 'rgba(150,146,134,.12)'; c.fillRect(i * w / 2, j * h / 4, w / 2, h / 4); } mota(c, w, h, 26000, ['rgba(50,49,45,.13)', 'rgba(232,229,218,.13)', 'rgba(110,96,74,.08)'], 1, 2.6);
    for (const x of [.13, .37, .63, .87]) { const g = c.createLinearGradient((x - .09) * w, 0, (x + .09) * w, 0); g.addColorStop(0, 'rgba(44,43,41,0)'); g.addColorStop(.5, 'rgba(44,43,41,.22)'); g.addColorStop(1, 'rgba(44,43,41,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } for (const x of [.25, .75]) { const g = c.createLinearGradient((x - .06) * w, 0, (x + .06) * w, 0); g.addColorStop(0, 'rgba(24,22,20,0)'); g.addColorStop(.5, 'rgba(24,22,20,.2)'); g.addColorStop(1, 'rgba(24,22,20,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    c.fillStyle = 'rgba(32,31,29,.72)'; for (let j = 0; j < 4; j++) c.fillRect(0, j * h / 4, w, 4); c.fillRect(w / 2 - 2, 0, 4, h); grieta(c, w, h, 9, 'rgba(26,25,24,.55)'); }), 4.6, { polygonOffsetUnits: -14 });
  M.and = suelo(tex(256, 256, (c, w, h) => { c.fillStyle = '#aaa79d'; c.fillRect(0, 0, w, h); mota(c, w, h, 5600, ['rgba(60,58,52,.13)', 'rgba(240,238,228,.1)', 'rgba(74,88,50,.09)'], 1, 5); for (let k = 0; k < 6; k++) { const x = R() * w, y = R() * h, g = c.createRadialGradient(x, y, 1, x, y, 10 + R() * 22); g.addColorStop(0, 'rgba(35,33,30,.24)'); g.addColorStop(1, 'rgba(35,33,30,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } c.fillStyle = 'rgba(40,38,34,.42)'; for (const v of [0, .5]) { c.fillRect(v * w, 0, 2, h); c.fillRect(0, v * h, w, 2); } }), 1.4);
  /* andén de concreto con cuadrícula de ladrillo rojo (2 m) */
  M.lad = suelo(tex(256, 256, (c, w, h) => { c.fillStyle = '#a9553e'; c.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { c.fillStyle = ['#b05a42', '#9c4c37', '#b9654b', '#a5523c'][(R() * 4) | 0]; c.fillRect((i + (j & 1) * .5) * w / 8 + 1, j * h / 16 + 1, w / 8 - 2, h / 16 - 2); } c.fillStyle = '#c6c2b6'; c.fillRect(0, 0, w, 30); c.fillRect(0, 0, 30, h); mota(c, w, h, 2600, ['rgba(30,24,20,.15)', 'rgba(240,235,225,.09)'], 1, 4); }), 1.4);
  M.pas = suelo(tex(256, 256, (c, w, h) => { c.fillStyle = '#5f8a42'; c.fillRect(0, 0, w, h); mota(c, w, h, 7600, ['rgba(28,62,22,.24)', 'rgba(170,190,92,.17)', 'rgba(124,98,60,.15)'], 1, 4); }), 1.4);
  M.tie = suelo(tex(512, 512, (c, w, h) => { c.fillStyle = '#b89a6e'; c.fillRect(0, 0, w, h); mota(c, w, h, 14000, ['rgba(90,66,38,.13)', 'rgba(226,208,170,.16)', 'rgba(96,120,60,.09)'], 1, 5); for (let k = 0; k < 26; k++) { const x = R() * w, y = R() * h, r = 14 + R() * 46, g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, R() < .4 ? 'rgba(98,122,62,.34)' : 'rgba(120,92,56,.24)'); g.addColorStop(1, 'rgba(120,92,56,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } }), 1.4);
  M.con = suelo(tex(128, 128, (c, w, h) => { c.fillStyle = '#c4c1b7'; c.fillRect(0, 0, w, h); mota(c, w, h, 1700, ['rgba(50,48,42,.16)', 'rgba(250,250,240,.12)'], 1, 4); }), 1.4);
  M.pint = suelo(tex(128, 128, (c, w, h) => { c.fillStyle = '#f2f1ec'; c.fillRect(0, 0, w, h); mota(c, w, h, 900, ['rgba(70,70,68,.34)', 'rgba(110,108,102,.26)'], 1, 6); }), 6.4, { roughness: .8, polygonOffsetUnits: -20 });
  M.calco = new THREE.MeshStandardMaterial({ map: tex(1024, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(240,239,232,.95)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(256, 256); c.scale(.62, 3.4); c.font = '900 150px Arial, Helvetica, sans-serif'; c.fillText('DESPACIO', 0, 0, 780); c.restore();
    const flecha = (x, P) => { c.beginPath(); P.forEach((p, k) => (k ? c.lineTo(x + p[0], p[1]) : c.moveTo(x + p[0], p[1]))); c.closePath(); c.fill(); }; flecha(640, [[0, 20], [66, 190], [18, 190], [18, 490], [-18, 490], [-18, 190], [-66, 190]]); flecha(880, [[-90, 150], [0, 60], [0, 120], [40, 150], [40, 490], [4, 490], [4, 190], [0, 180], [0, 240]]); c.globalCompositeOperation = 'destination-out'; mota(c, w, h, 9000, ['rgba(0,0,0,.4)', 'rgba(0,0,0,.65)'], 1, 4); c.globalCompositeOperation = 'source-over'; }), transparent: true, depthWrite: false, roughness: .85, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -22 });
  /* malla de alambre y enredadera, recortadas */
  M.malla = new THREE.MeshStandardMaterial({ map: rep(tex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(104,96,84,1)'; c.lineWidth = 3; for (let k = -w; k < w * 2; k += 32) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + h, h); c.moveTo(k + h, 0); c.lineTo(k, h); c.stroke(); } })), alphaTest: .34, vertexColors: true, roughness: .8, side: DS });
  /* barrotes verticales, uno cada 13 cm */
  M.reja = new THREE.MeshStandardMaterial({ map: rep(tex(192, 16, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; for (let k = 0; k < 12; k++) c.fillRect(k * 16 + 6, 0, 5, h); })), alphaTest: .3, vertexColors: true, roughness: .7, side: DS });
  M.hiedra = new THREE.MeshStandardMaterial({ map: rep(tex(512, 256, (c, w, h) => { c.clearRect(0, 0, w, h); for (let k = 0; k < 5200; k++) { const x = R() * w, y = 26 + Math.pow(R(), .85) * (h - 26), r = 3 + R() * 6; c.fillStyle = ['#3f6a2c', '#54833a', '#2f5324', '#6d9a48', '#466f33'][(R() * 5) | 0]; for (const o of [-w, 0, w]) { c.beginPath(); c.ellipse(x + o, y, r, r * .7, R() * 3, 0, 6.3); c.fill(); } } })), alphaTest: .4, vertexColors: true, roughness: .95, side: DS });
  M.obj = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .05, side: DS });
  M.luz = new THREE.MeshStandardMaterial({ color: 0xf4f0e2, emissive: 0xffe6b0, emissiveIntensity: 0, side: DS }); M.luz.userData.night = 4;
  TRK.nightMats = (TRK.nightMats || []).concat([M.luz]); return M;
}

/* ───────── la obra ───────── */
const LEJOS = { ven: 700, obj: 1300, calco: 450, pint: 1300, luz: 1500, malla: 420, reja: 420, hiedra: 700 }, ORDEN = { pint: 4, calco: 5, obj: 0, luz: 0, malla: 0, reja: 0, hiedra: 0 };
export function buildAmericas() {
  if (!AME.listo || AME.ready) return;
  const M = materiales(), Z = new Map(), R = rnd(2028), g = new THREE.Group(); g.name = 'avenida-americas';
  const bz = (m, x) => { const k = m + '|' + Math.floor((x - 1900) / 280); return Z.get(k) || Z.set(k, new Buf()).get(k); };   /* por material y por tramos de 280 m, para descartar lo que no se ve */
  const C = { gris: rgb('#b7b4aa'), ama: rgb('#e0ac22'), bla: rgb('#eeeee8'), azu: rgb('#2f6fc4'), neg: rgb('#26282a'), acero: rgb('#8f9396'), sucio: rgb('#8f8c82'), madera: rgb('#7d6f5c'), nar: rgb('#d9622a') };
  const at3 = (p, dz) => [p[0], p[1], gz(p[0], p[1]) + dz], F = (p, d) => ({ a: p, tx: d[0], ty: d[1], nx: d[1], ny: -d[0] }), BL = p => bz('obj', p[0]);
  /* cinta a lo largo del eje entre dos desvíos; uv: 0, metros; 1, de borde a borde */
  const cinta = (E, m, s0, s1, a0, b0, a1, b1, dz, t, c, ub) => { const [p, q] = a0 < b0 ? [a0, b0] : [b0, a0], [r, u] = a1 < b1 ? [a1, b1] : [b1, a1], A = E.pt(s0, p), B = E.pt(s1, r), D = E.pt(s1, u), H = E.pt(s0, q); bz(m, A[0]).quad(at3(A, dz), at3(B, dz), at3(D, dz), at3(H, dz), ub ? [0, s0 / t, 0, s1 / t, 1, s1 / t, 1, s0 / t] : [p / t, s0 / t, r / t, s1 / t, u / t, s1 / t, q / t, s0 / t], c); };
  const cara = (E, s0, s1, o0, o1, za, zb, c) => { const A = E.pt(s0, o0), B = E.pt(s1, o1); bz('con', A[0]).quad(at3(A, za), at3(B, za), at3(B, zb), at3(A, zb), [s0 / 3, 0, s1 / 3, 0, s1 / 3, .1, s0 / 3, .1], c); };
  const testa = (E, s, a, b, za, zb, c) => { const A = E.pt(s, a), B = E.pt(s, b); bz('con', A[0]).quad(at3(A, za), at3(B, za), at3(B, zb), at3(A, zb), [0, 0, .5, 0, .5, .1, 0, .1], c); };
  const pinta = (E, s0, s1, a, b, c, dz) => { const n = Math.max(1, Math.ceil((s1 - s0) / 3)), f = (h, s) => (typeof h === 'function' ? h(s) : h); for (let i = 0; i < n; i++) { const u = lerp(s0, s1, i / n), v = lerp(s0, s1, (i + 1) / n); cinta(E, 'pint', u, v, f(a, u), f(b, u), f(a, v), f(b, v), dz || ZC + .015, 2, c); } };
  const SEG = []; for (const Q of AME.otras) if (Q.cls <= 2) for (let k = 0; k < Q.length / 2 - 1; k++) SEG.push([[Q[k * 2], Q[k * 2 + 1]], [Q[k * 2 + 2], Q[k * 2 + 3]], Q.hw]); const enOtra = (x, y, m) => SEG.some(q => dlinea(x, y, [q[0], q[1]]) < q[2] + (m === undefined ? .4 : m));
  const Q = [], cartel = (p, d, w, z, h, paint, k, below, molde) => { Q.push({ molde, var: 1, p0: [p[0] - d[0] * w / 2, p[1] - d[1] * w / 2], p1: [p[0] + d[0] * w / 2, p[1] + d[1] * w / 2], z0: z, z1: z + h, w, h, below: below || 0, paint, k: k || 1.4 }); };

  /* ── 1. las dos calzadas, sus sardineles, prados y andenes ── */
  const largoAnd = (E, s) => { const a = E.and(s), v = Math.max(.18, a[1]), an = v + a[2], o = E.K(s); if (E.at(s)[0] > 880) for (let d = an; d < 15; d += .5) { const p = E.pt(s, o - E.sg * d); if (enCasa(p[0], p[1])) return [v, an, d + .4]; if (enOtra(p[0], p[1])) break; } for (let d = .5; d < an; d += .4) { const p = E.pt(s, o - E.sg * d); if (enOtra(p[0], p[1], .1)) return [Math.min(v, d), Math.max(.4, d - .3), 0]; } return [v, an, 0]; };
  for (const E of EJES) { const id = E.id, sg = E.sg, SS = new Set(); for (let s = 0; s < E.L; s += 2.5) SS.add(+s.toFixed(2)); SS.add(+E.L.toFixed(2)); for (const b of AME.bocas) if (b.id[0] === id) for (const v of [b.s - b.hb, b.s + b.hb]) if (v > 0 && v < E.L) SS.add(+v.toFixed(2));
    const L = [...SS].sort((a, b) => a - b).filter((s, i, A) => !i || s - A[i - 1] > .04), DP = L.map(s => largoAnd(E, s)); let ant = 1, dentroAnt = 1;
    for (let j = 0; j < L.length - 1; j++) { const s0 = L[j], s1 = L[j + 1], sc = (s0 + s1) / 2, q = E.at(sc), x = q[0], k0 = E.K(s0), k1 = E.K(s1), m0 = E.M(s0), m1 = E.M(s1), asf = E.asf(x);
      /* las losas llevan su dibujo de borde a borde en los dos carriles; donde la calzada se ensancha, el resto va aparte */
      { const n0 = Math.abs(k0) > 4.6 ? -sg * 4 : k0, n1 = Math.abs(k1) > 4.6 ? -sg * 4 : k1, mt = asf ? 'asf' : 'vial'; cinta(E, mt, s0, s1, n0, m0, n1, m1, ZC, asf ? 12 : 16, null, !asf); if (n0 !== k0 || n1 !== k1) cinta(E, mt, s0, s1, k0, n0, k1, n1, ZC, asf ? 12 : 16, null, !asf); }
      /* lado de las fachadas */
      const p = E.pt(sc, E.K(sc) - sg * 1.2), museo = enMuseo(p[0], p[1]), bo = dBoca(id + 'k', sc) < 0, [v0, a0, f0] = DP[j], [v1, a1, f1] = DP[j + 1], lad = (E === N && x > 2775 && x < 2912) || (E === S && x > 2712), piso = lad ? 'lad' : 'and', tp = lad ? 2 : 6;
      if (museo) { ant = 0; cara(E, s0, s1, k0, k1, -.3, ZC, C.gris); }
      else if (bo) { cinta(E, 'and', s0, s1, k0, k0 - sg * 3.2, k1, k1 - sg * 3.2, ZC + .03, 6, null); if (ant) testa(E, s0, k0, k0 - sg * a0, -.2, ZA, C.gris); ant = 0; }
      else { if (!ant) testa(E, s0, k0, k0 - sg * a0, -.2, ZA, C.gris); ant = 1; cara(E, s0, s1, k0, k1, ZC - .03, ZA, C.gris); cinta(E, 'con', s0, s1, k0, k0 - sg * .18, k1, k1 - sg * .18, ZA, 3, C.gris); if (v0 > .3 || v1 > .3) cinta(E, 'pas', s0, s1, k0 - sg * .18, k0 - sg * v0, k1 - sg * .18, k1 - sg * v1, ZA - .02, 5, null); cinta(E, piso, s0, s1, k0 - sg * v0, k0 - sg * a0, k1 - sg * v1, k1 - sg * a1, ZA, tp, null); const h0 = Math.max(a0, f0), h1 = Math.max(a1, f1); if (f0 && f1) for (let u = 0, n = Math.max(1, Math.ceil((Math.max(h0, h1) - a0) / 4)); u < n; u++) cinta(E, piso === 'lad' ? 'lad' : 'and', s0, s1, k0 - sg * lerp(a0, h0, u / n), k0 - sg * lerp(a0, h0, (u + 1) / n), k1 - sg * lerp(a1, h1, u / n), k1 - sg * lerp(a1, h1, (u + 1) / n), ZA - .02, tp, null);
        const e0 = f0 && f1 ? h0 : a0, e1 = f0 && f1 ? h1 : a1; cara(E, s0, s1, k0 - sg * e0, k1 - sg * e1, -.45, ZA - .01, C.gris); }
      /* lado de dentro: cordón y, donde las calzadas van apartadas, prado o andén propio. El separador angosto va en el punto 2 */
      const bm = dBoca(id + 'm', sc) < 0, [, vi, ai] = E.sep(sc), w = Math.max(.2, vi), t = w + ai; let junto = false; if (E === S) junto = !!vano(sc); else { const r = E.pt(sc, E.M(sc)), u = S.st(r[0], r[1], 34); junto = !!u && !!vano(u[0]); }
      if (bm) { if (junto) { /* la isleta la abre el punto 2 */ } else cinta(E, 'and', s0, s1, m0, m0 + sg * 2.6, m1, m1 + sg * 2.6, ZC + .03, 6, null); if (dentroAnt) testa(E, s0, m0, m0 + sg * t, -.2, ZA, C.gris); dentroAnt = 0; continue; }
      if (!dentroAnt) testa(E, s0, m0, m0 + sg * t, -.2, ZA, C.gris); dentroAnt = 1; cara(E, s0, s1, m0, m1, ZC - .03, ZA, C.gris); cinta(E, 'con', s0, s1, m0, m0 + sg * .2, m1, m1 + sg * .2, ZA, 3, C.gris); if (junto) { if (ai > .8 && x > 2690) cinta(E, 'and', s0, s1, m0 + sg * w, m0 + sg * t, m1 + sg * w, m1 + sg * t, ZA + .02, 6, null); continue; }
      if (w > .3) cinta(E, 'pas', s0, s1, m0 + sg * .2, m0 + sg * w, m1 + sg * .2, m1 + sg * w, ZA - .02, 5, null); if (ai > .3) cinta(E, 'and', s0, s1, m0 + sg * w, m0 + sg * t, m1 + sg * w, m1 + sg * t, ZA, 6, null); cara(E, s0, s1, m0 + sg * t, m1 + sg * t, -.45, ZA - .01, C.gris); }
    /* pintura: amarilla del lado del separador, trazos blancos entre carriles y blanca en el borde de fuera */
    const paro = s => { const x = E.at(s)[0]; return CEBRAS.some(c => (c[1] === 's') === (E === S) && Math.abs(c[0] - x) < 3) || s < 1 || s > E.L - 3; };
    for (let s = 1; s < E.L - 3; s += 2.5) { if (paro(s)) continue; if (dBoca(id + 'm', s + 1) > 0) pinta(E, s, s + 2.5, u => E.M(u) - sg * .28, u => E.M(u) - sg * .4, C.ama); if (dBoca(id + 'k', s + 1) > 0) pinta(E, s, s + 2.5, u => E.K(u) + sg * .3, u => E.K(u) + sg * .42, C.bla); }
    for (const [x, c, hb] of ENTRADAS) if ((c === 'n') === (E === N) && (x === 1727 || x === 1676)) { const s = sx(E, x); for (let u = -hb + .5; u < hb - .5; u += 1.1) pinta(E, s + u, s + u + .55, q => E.K(q) - sg * .5, q => E.K(q) - sg * 2.6, C.azu, ZC + .05); }
    for (let s = 5; s < E.L - 6; s += 7.5) { if (paro(s) || paro(s + 3)) continue; const k = E.K(s + 1.5), m = E.M(s + 1.5), n = Math.max(2, Math.round(Math.abs(k - m) / 3.6)); for (let i = 1; i < n; i++) { const f = i / n; pinta(E, s, s + 3, u => lerp(E.M(u), E.K(u), f) - .06, u => lerp(E.M(u), E.K(u), f) + .06, C.bla); } }
    for (const [x, c] of CEBRAS) { if ((c === 's') !== (E === S)) continue; const s = x > 2700 ? E.L - 14 : sx(E, x), a = Math.min(E.K(s), E.M(s)), b = Math.max(E.K(s), E.M(s)); if (x) for (let o = a + .3; o < b - .5; o += 1.1) pinta(E, s - 1.6, s + 1.6, o, o + .55, C.bla); }
  }
  const calco = (E, x, o, w, l, u0, u1, dir) => { const s = sx(E, x), q = E.at(s), p = E.pt(s, o), tx = q[2] * dir, ty = q[3] * dir, e = (a, b) => at3([p[0] + tx * a + ty * b, p[1] + ty * a - tx * b], ZC + .02); bz('calco', p[0]).quad(e(-l / 2, -w / 2), e(-l / 2, w / 2), e(l / 2, w / 2), e(l / 2, -w / 2), [u0, 0, u1, 0, u1, 1, u0, 1]); };
  for (const x of [760, 440, 110, -160, -430, -760]) for (const o of [-1.4, 1.6]) { calco(S, x, o - 1, 1.3, 4.2, .54, .71, 1); calco(N, x + 25, o - 1.4, 1.3, 4.2, .54, .71, -1); }
  calco(S, 2683, 0, 5.4, 4.2, 0, .5, 1); for (const x of [2668, 2400, 2130]) for (const o of [-1.8, 1.8]) calco(S, x, o, 1.3, 4.2, .54, .71, 1); for (const x of [2838, 2650, 2380, 2210]) for (const o of [-1.8, 1.8]) calco(N, x, o, 1.3, 4.2, .54, .71, -1); calco(S, 2166, -1.8, 1.6, 4.2, .77, .92, 1);
  for (const x of [1640, 1380, 1120, 930]) for (const o of [-1.8, 1.8]) { calco(S, x, o, 1.3, 4.2, .54, .71, 1); calco(N, x + 30, o, 1.3, 4.2, .54, .71, -1); } for (const x of [1090, 1060]) calco(N, x, N.M(sx(N, x)) + 1.5, 1.6, 4.2, .77, .92, -1);

  /* ── 2. separador, donde las dos calzadas van juntas: un solo prado ── */
  { let pv = null, uv = (a, b) => [a / 5, b / 5]; for (let s = 0; s <= S.L; s += 1.25) { const v = vano(s); if (v && pv && Math.hypot(v.q[0] - pv.q[0], v.q[1] - pv.q[1]) < 12) { const n = Math.max(1, Math.ceil(v.w / (enOtra(...[0, 1].map(k => (v.p[k] + v.q[k]) / 2), v.w / 2 + 2) ? 1.2 : 4))); for (let i = 0; i < n; i++) { const P = [[pv, i], [v, i], [v, i + 1], [pv, i + 1]].map(([o, k]) => [lerp(o.p[0], o.q[0], k / n), lerp(o.p[1], o.q[1], k / n)]), c = centro(P); if (enOtra(c[0], c[1], .2)) continue; bz('pas', P[0][0]).quad(...P.map(p => at3(p, ZA - .03)), P.flatMap(p => uv(p[0], p[1])), null); } } pv = v; } }

  const X = { g, M, R, C, F, BL, bz, at3, cartel, Q, cinta, enOtra, Z };
  piezas(X); { const H = { S, N, sx, vano, en, enCasa, ZA, ZC, tejas: AME.tejas.map(t => ({ b: t.b, c: t.c, P: ringOf(t.b).P })), fac: AME.fac.map(f => ({ f: f.f, o: f.o || {}, c: f.c, b: f.b, P: ringOf(f.b).ccw ? ringOf(f.b).P : ringOf(f.b).P.slice().reverse() })) }; sectorCentral(X, H); AME.tri0 = sectorOccidental(X, H); } mobiliario(X);

  /* ── 3. fachadas ── */
  for (const f of AME.fac) for (const m of f.m) { const off = .14, h = W.bZ1[f.b] - f.z, zp = Math.min(gz(m.a[0], m.a[1]), gz(m.b[0], m.b[1])); if (h < 1.5 || !FAC[f.f]) continue; const o = Object.assign({ col: f.c, i: m.i, main: m.main, xa: m.a[0], xb: m.b[0], lejos: 0 }, f.o); if (f.f === 'podio') { const c = [(m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2], q = S.st(c[0], c[1], 40); o.lejos = !q || Math.abs(q[1]) > 24; } Q.push({ p0: [m.a[0] + m.nx * off, m.a[1] + m.ny * off], p1: [m.b[0] + m.nx * off, m.b[1] + m.ny * off], z0: f.z, z1: W.bZ1[f.b], w: m.l, h, below: clamp(f.z - zp + .4, .6, 5), k: o.lejos ? .5 : 1, molde: f.f === 'ladrillejo' || f.f === 'curvo' || f.f === 'moderno' || f.f === 'quiosco' ? f.f + f.c : null, var: f.f === 'ladrillejo' ? 2 : 1, paint: (d, w, hh) => FAC[f.f](d, w, hh, o) }); }
  /* carros y motos de frente a los locales que tienen fondo para parquear */
  let nc = 0; for (const E of EJES) for (let s = 6; s < E.L - 6; s += 2.75) { const [, , h] = largoAnd(E, s); if (h < 8.6 || dBoca(E.id + 'k', s) < 1.6) continue; const o = E.K(s) - E.sg * (h - 3.2), q = E.at(s), p = E.pt(s, o), n = [q[3] * E.sg, -q[2] * E.sg]; if (enOtra(p[0], p[1], 2)) continue; const rampa = E === N && p[0] > 1090 && p[0] < 1119;   /* ahí baja la rampa del puente peatonal */ if (R() < .42) { if (!rampa) { poner(p, n, gz(p[0], p[1]) + ZA); nc++; } } else if (R() < .3 && !rampa) for (const u of [-.7, .2, 1.1]) { const m = E.pt(s + u, o - E.sg * 1.4); moto(BL(m), F(m, n), gz(m[0], m[1]) + ZA, ['#b3261e', '#1b1c1e', '#2b4f9a', '#c9cbcc'][(R() * 4) | 0]); } } AME.carros = nc;

  /* ── 4. a la escena ── */
  /* en el tramo occidental, casas, vallas y tapias del mismo molde y medida parecida comparten dibujo: hasta tres por molde */
  { const G2 = new Map(); for (const q of Q) { if (!q.molde || (q.p0[0] + q.p1[0]) / 2 > 880) continue; const k = q.molde + '|' + Math.round(q.w / 1.6) + '|' + Math.round(q.h), L = G2.get(k) || G2.set(k, []).get(k), n = q.var || 3; if (L.length < n) L.push(q); else q.como = L[(L.sig = (L.sig || 0) + 1) % n]; } }
  AME.escala = []; AME.fachadas = Q.length; AME.tri = Q.length * 2 + (AME.tri0 || 0); { const lado = q => { const x = (q.p0[0] + q.p1[0]) / 2; return x > 1903 ? 0 : x > 880 ? 1 : 2; }; for (const [k, w, h] of [[0, 4096, 3072], [1, 4096, 3072], [2, 3072, 2048]]) { const A = atlas(Q.filter(q => lado(q) === k), w, h); A.mesh.name = 'americas-fachadas'; g.add(A.mesh); AME.escala.push(A.scale); TRK.nightMats = (TRK.nightMats || []).concat([A.mat]); } }
  for (const [k, b] of Z) { const mt = k.split('|')[0], m = b.mesh(M[mt], mt === 'obj', ORDEN[mt] === undefined ? 2 : ORDEN[mt]); if (!m) continue; m.name = 'americas-' + mt; if (LEJOS[mt]) m.userData.lejos = LEJOS[mt]; m.geometry.computeBoundingSphere(); AME.tri += m.geometry.index.count / 3; g.add(m); }
  G.scene.add(g); AME.group = g; AME.ready = true;
}

/* ───────── muros, cerramientos, puentes, la cancha y las torres del conjunto ───────── */
function piezas(X) {
  const { R, C, F, BL, bz, at3, cartel, Q } = X, dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };
  /* puntos a o metros del sardinel, cada paso, entre dos x; c: 'k' o 'm' */
  const borde = (E, c, xa, xb, o, paso) => { const P = [], s0 = sx(E, xa), s1 = sx(E, xb), n = Math.max(1, Math.round((s1 - s0) / paso)); for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n), oo = typeof o === 'function' ? o(s) : o; P.push(E.pt(s, c === 'k' ? E.K(s) - E.sg * oo : E.M(s) + E.sg * oo)); } return P; };
  /* paneles pintados sobre una línea, por la cara que mira al punto hacia(p) */
  const paneles = (P, k, alto, paint, lado, kk) => { for (let i = 0; i + 1 < P.length; i += k) { const a = P[i], b = P[Math.min(P.length - 1, i + k)], [dx, dy, l] = dir(a, b), s = lado, c = [(a[0] + b[0]) / 2 + dy * .2 * s, (a[1] + b[1]) / 2 - dx * .2 * s], z = (gz(a[0], a[1]) + gz(b[0], b[1])) / 2; cartel(c, [dx * s, dy * s], l, z, alto, paint, kk || .8, .5); } };
  /* muro de contención con grafiti del retorno de la calle 17, escalonado, y su talud */
  { const P = borde(N, 'm', 2796, 2938, .8, 4), H = i => (i < 3 ? 1.2 : i < 6 ? 1.8 : 2.5); for (let i = 0; i < P.length - 1; i++) { const a = P[i], [dx, dy, l] = dir(a, P[i + 1]), z = gz(a[0], a[1]); caja(BL(a), F(a, [dx, dy]), 0, l + .05, -.05, .35, z - 1, z + H(i), C.sucio); caja(BL(a), F(a, [dx, dy]), 0, l + .05, -.12, .42, z + H(i), z + H(i) + .12, C.gris);
      /* talud por detrás */ { const m = 1, [ux, uy] = [dy, -dx], b = P[i + 1]; for (let j = 0; j < 3; j++) { const p = (q, d, t) => { const X0 = q[0] + ux * d * m, Y0 = q[1] + uy * d * m; return [X0, Y0, Math.max(gz(X0, Y0) - .1, lerp(z + H(i) - .15, gz(X0, Y0) - .1, t))]; }; bz('pas', a[0]).quad(p(a, .3 + j * 2.6, j / 3), p(b, .3 + j * 2.6, j / 3), p(b, 2.9 + j * 2.6, (j + 1) / 3), p(a, 2.9 + j * 2.6, (j + 1) / 3), [a[0] / 5, a[1] / 5, b[0] / 5, b[1] / 5, b[0] / 5 + .5, b[1] / 5, a[0] / 5 + .5, a[1] / 5], null); } } }
    for (let i = 0; i + 1 < P.length; i += 3) { const a = P[i], b = P[Math.min(P.length - 1, i + 3)], [dx, dy, l] = dir(a, b), h = H(i), z = Math.min(gz(a[0], a[1]), gz(b[0], b[1])); cartel([(a[0] + b[0]) / 2 - dy * .12, (a[1] + b[1]) / 2 + dx * .12], [-dx, -dy], l, z, h - .1, (d, w, hh) => FAC.grafiti(d, w, hh, { c0: ['#4a3a86', '#7a2f3a', '#1f5f6e', '#8a5a1f'][(i / 3) % 4], c1: '#1b1a2a' }), 1, .6); } }
  /* cerramiento de lata con grafiti, al norte de la calzada sur */
  { const P = borde(S, 'm', 2352, 2446, 5.2, 6); for (const p of P) tubo(BL(p), p[0], p[1], gz(p[0], p[1]) - .4, gz(p[0], p[1]) + 2.2, .07, .07, C.madera, 6); paneles(P, 1, 2, (d, w, h) => FAC.lata(d, w, h), 1, .7); }
  /* muro de contención bajo la carrera 19, gris con una franja crema */
  { const P = borde(S, 'k', 2222, 2262, 1.7, 5); for (let i = 0; i < P.length - 1; i++) { const a = P[i], [dx, dy, l] = dir(a, P[i + 1]), z = gz(a[0], a[1]), h = lerp(4.6, 1.8, i / (P.length - 1)); caja(BL(a), F(a, [dx, dy]), 0, l + .05, 0, .5, z - 1, z + h * .5, rgb('#c9c6a4')); caja(BL(a), F(a, [dx, dy]), 0, l + .05, .04, .5, z + h * .5, z + h, C.sucio); } }
  /* baranda: postes y dos o tres tubos */
  const baranda = (P, h, c, m, nt) => { let a = null; for (const p of P) { const z = p[2] === undefined ? gz(p[0], p[1]) + ZA : p[2]; tubo(BL(p), p[0], p[1], z - .2, z + h, m || .05, m || .05, c, 6); if (a) for (let k = 1; k <= (nt || 3); k++) barra(BL(p), [a[0], a[1], a[2] + h * k / (nt || 3) - .04], [p[0], p[1], z + h * k / (nt || 3) - .04], (m || .05) * .7, c); a = [p[0], p[1], z]; } };
  /* barandas amarillas sobre la quebrada, a los dos lados de la calzada norte */
  baranda(borde(N, 'k', 2070, 2112, 1.75, 2.5), 1.15, C.ama, .07); baranda(borde(N, 'm', 2070, 2112, s => N.sep(s)[1] + N.sep(s)[2] + .1, 2.5), 1.15, C.ama, .07);
  /* brazo del puente de la carrera 19 sobre la calzada sur, hacia el colegio: losa, vigas, pilas y baranda amarilla */
  { const a = [2214, 2542], b = [2187, 2556], [dx, dy, l] = dir(a, b), n = [-dy, dx], bajo = Math.max(...[.3, .5, .7].map(t => gz(lerp(a[0], b[0], t), lerp(a[1], b[1], t)))), z = Math.max(gz(a[0], a[1]) + 3.95, bajo + 5.1), f = F(a, [dx, dy]); caja(BL(a), f, -1, l + 1, -3.4, 3.4, z - .35, z, C.gris); for (const o of [-2.4, 0, 2.4]) caja(BL(a), f, -1, l + 1, o - .25, o + .25, z - 1.05, z - .35, C.sucio);
    for (const u of [.5, l - .5]) { const p = [a[0] + dx * u, a[1] + dy * u]; if (en(p[0], p[1], .8)) continue; caja(BL(a), f, u - .5, u + .5, -3.2, 3.2, gz(p[0], p[1]) - 1.5, z - 1, rgb('#cbc8ad')); } for (const o of [-3.2, 3.2]) baranda(Array.from({ length: 12 }, (_, i) => { const u = i / 11 * l; return [a[0] + dx * u + n[0] * o, a[1] + dy * u + n[1] * o, z]; }), 1.1, C.ama, .06); X.brazo19 = z; }
  /* puente peatonal de la carrera 28: tablero de concreto sobre las dos calzadas, pilas, escaleras y baranda oscura */
  { const L = [[1914, 2608.5], [1920.5, 2628], [1941, 2634], [1940, 2668]], zt = Math.max(...L.map(p => gz(p[0], p[1])), gz(...S.at(sx(S, 1918)).slice(0, 2)), gz(...N.at(sx(N, 1940)).slice(0, 2))) + 5.6, OSC = rgb('#3b4a44'); let carga = [];
    for (let k = 0; k < 3; k++) { const a = L[k], b = L[k + 1], [dx, dy, l] = dir(a, b), f = F(a, [dx, dy]); caja(BL(a), f, -.9, l + .9, -1, 1, zt - .28, zt, C.gris); caja(BL(a), f, 0, l, -.35, .35, zt - .85, zt - .28, C.sucio); for (const o of [-.95, .95]) baranda(Array.from({ length: Math.ceil(l / 2.4) + 1 }, (_, i, ) => { const n = Math.ceil(l / 2.4), u = lerp(k ? 1 : 0, l - (k < 2 ? 1 : 0), i / n); return [a[0] + dx * u + dy * o, a[1] + dy * u - dx * o, zt]; }), 1.1, OSC, .045); carga.push(a); } carga.push(L[3]);
    for (const p of carga) if (!en(p[0], p[1], .6)) tubo(BL(p), p[0], p[1], gz(p[0], p[1]) - .6, zt - .3, .38, .38, C.gris, 12);
    const gradas = (a, d, w) => { let z = zt, p = [a[0], a[1]], q = d, n = 0; const f0 = gz(a[0], a[1]); while (z > gz(p[0], p[1]) + .3 && n < 44) { z -= .175; const f = F(p, q); caja(BL(p), f, 0, .34, -w / 2, w / 2, z - .3, z, C.gris); if (n % 6 === 0) for (const o of [-w / 2, w / 2]) tubo(BL(p), p[0] + q[1] * o, p[1] - q[0] * o, z, z + 1.05, .035, .035, OSC, 5); p = [p[0] + q[0] * .3, p[1] + q[1] * .3]; n++; } for (const o of [-w / 2, w / 2]) barra(BL(a), [a[0] + d[1] * o, a[1] - d[0] * o, zt + 1.05], [p[0] + q[1] * o, p[1] - q[0] * o, z + 1.05], .04, OSC); return f0; };
    gradas([1939, 2668.2], [-.995, -.1], 1.9); gradas([1913, 2607.4], [.92, -.39], 1.9); gradas([1941.4, 2633], [.06, -1], 1.8); }
  /* la cancha de tierra, sus arcos y la malla */
  { const P = [[2044, 2478], [2045, 2520.5], [2100, 2517.5], [2148, 2513.5], [2156, 2505], [2156, 2478]]; drape(bz('tie', 2100), P, [], .12, (x, y) => [x / 24, y / 24], 8, gz); for (const [x, s] of [[2052, 1], [2148, -1]]) { const z = gz(x, 2497) + .1; for (const y of [2493.4, 2500.7]) tubo(BL([x, y]), x, y, z - .3, z + 2.44, .06, .06, C.bla, 7); barra(BL([x, 2497]), [x, 2493.4, z + 2.44], [x, 2500.7, z + 2.44], .06, C.bla); for (const y of [2493.4, 2500.7]) barra(BL([x, y]), [x, y, z + 2.44], [x - s * 1.6, y, z], .035, C.bla); } }
  const malla = (P, h, m) => { for (let i = 0; i < P.length; i++) { const p = P[i], z = gz(p[0], p[1]); tubo(BL(p), p[0], p[1], z - .4, z + h + .1, .055, .055, C.madera, 6); if (!i) continue; const a = P[i - 1], za = gz(a[0], a[1]), l = Math.hypot(p[0] - a[0], p[1] - a[1]), t = m === 'hiedra' ? 4.2 : 1.6, u = i * 2.6; bz(m, a[0]).quad([a[0], a[1], za], [p[0], p[1], z], [p[0], p[1], z + h], [a[0], a[1], za + h], [u / t, 0, (u + l) / t, 0, (u + l) / t, m === 'hiedra' ? 1 : h / t, u / t, m === 'hiedra' ? 1 : h / t], [1, 1, 1]); if (m === 'malla') barra(BL(a), [a[0], a[1], za + h], [p[0], p[1], z + h], .025, C.madera); } };
  malla(borde(S, 'k', 2048, 2160, s => S.and(s)[2] + 1.3, 3), 2.7, 'malla'); malla(borde(S, 'k', 1986, 2046, s => S.and(s)[2] + .6, 2.8), 2.2, 'hiedra'); malla(borde(S, 'k', 1908, 1938, 4.6, 3), 2.2, 'malla');
  /* el ranchito de lata y calados junto al puente peatonal */
  { const s = sx(S, 1952), p = S.pt(s, S.K(s) - 5.4), q = S.at(s), z = gz(p[0], p[1]), f = F(p, [q[2], q[3]]); caja(BL(p), f, -3.2, 3.2, 0, 3.6, z - .5, z + 2.3, rgb('#8b8378')); caja(BL(p), f, -3.6, 3.6, -.6, 4, z + 2.3, z + 2.42, rgb('#8d7a68')); caja(BL(p), f, -1.8, 1.4, -1.6, -1.45, z - .3, z + 1.15, C.bla); caja(BL(p), f, -1.8, 1.4, -1.64, -1.41, z + 1.15, z + 1.25, rgb('#4f8a5a')); caja(BL(p), f, 1.5, 4.8, -1.5, -1.42, z - .3, z + 1.9, C.acero); }
  /* vallas publicitarias: la del cruce de la calle 23 y la de la cancha */
  for (const [x, y, a, h, o] of [[2488, 2521.5, -.36, 7.5, { a: 1 }], [2168, 2517, .12, 8, {}]]) { const z = gz(x, y), d = [Math.cos(a), Math.sin(a)]; tubo(BL([x, y]), x, y, z - .5, z + h + .4, .32, .28, C.acero, 12); caja(BL([x, y]), F([x, y], d), -5.6, 5.6, -.18, .18, z + h, z + h + 4.2, C.neg); caja(BL([x, y]), F([x, y], d), -5.6, 5.6, -1, 1, z + h - .25, z + h - .15, C.acero); for (const s of [1, -1]) cartel([x + d[1] * .22 * s, y - d[0] * .22 * s], [d[0] * s, d[1] * s], 11, z + h + .1, 4, (q, w, hh) => FAC.valla(q, w, hh, o), .7); }
  /* torres del conjunto, sobre la base de locales */
  { const b = AME.fac.find(f => f.f === 'podio'); if (b) { const z = W.bZ1[b.b], zt = z + 19.5; for (const [cx, cy, a, l, w, v] of [[2316, 2541.5, -.1, 23, 11, 0], [2310, 2502.5, -.1, 26, 11, 1], [2277, 2541, -.12, 24, 12, 1], [2278, 2515, -.12, 22, 12, 0]]) { const d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], f = F([cx, cy], d); caja(BL([cx, cy]), f, -l / 2, l / 2, -w / 2, w / 2, z - .2, zt, rgb('#b7bbc1')); caja(BL([cx, cy]), f, -3, 3, -2.4, 2.4, zt, zt + 2.6, rgb('#c9ccd1')); for (const [e, m, ww, hh] of [[d, n, l, w], [[-d[0], -d[1]], [-n[0], -n[1]], l, w], [n, [-d[0], -d[1]], w, l], [[-n[0], -n[1]], d, w, l]]) cartel([cx - m[0] * (hh / 2 + .1), cy - m[1] * (hh / 2 + .1)], e, ww, z, zt - z, (q, x, y) => FAC.torre(q, x, y, v ? { v: '#5a78a8', v2: '#a8323a' } : {}), .72); }
      /* reja de la terraza */ const P = ringOf(b.b).P; for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length], [dx, dy, l] = dir(p, q); if (l < 3) continue; for (let u = 0; u < l; u += .45) tubo(BL(p), p[0] + dx * u, p[1] + dy * u, z, z + 1.7, .018, .018, C.neg, 3); for (const h of [.1, 1.6]) barra(BL(p), [p[0], p[1], z + h], [q[0], q[1], z + h], .025, C.neg); } } }
  /* postecitos blancos de cabeza amarilla del sendero del parque, frente al museo */
  for (let s = sx(N, 2702); s < sx(N, 2790); s += 3) { const p = N.pt(s, N.M(s) - (N.sep(s)[1] + N.sep(s)[2] + .3)), z = gz(p[0], p[1]); if (en(p[0], p[1], .3)) continue; tubo(BL(p), p[0], p[1], z - .2, z + .8, .07, .07, C.bla, 6); tubo(BL(p), p[0], p[1], z + .8, z + 1, .072, .072, C.ama, 6); }
}

/* ───────── postes, cables, luminarias, señales y paraderos ───────── */
function mobiliario(X) {
  const { g, C, F, BL, bz, cartel, R } = X, luces = [], CRE = rgb('#a9a496');
  const brazo = (p, z, d, h, r, c) => { const b = [p[0] + d[0] * r, p[1] + d[1] * r, z + h + .55]; barra(BL(p), [p[0], p[1], z + h], b, .045, c); const f = F([b[0], b[1]], d); caja(BL(p), f, -.15, .65, -.16, .16, b[2] - .03, b[2] + .09, c); const L = bz('luz', p[0]); L.quad(enF(f, -.05, -.12, b[2] - .04), enF(f, .55, -.12, b[2] - .04), enF(f, .55, .12, b[2] - .04), enF(f, -.05, .12, b[2] - .04)); luces.push([p[0] + d[0] * (r + 1.4), p[1] + d[1] * (r + 1.4), z]); };
  const libre = (p, m) => !en(p[0], p[1], .25) && !enMuseo(p[0], p[1]) && !X.enOtra(p[0], p[1], .5) && !enCasa(p[0], p[1]) && !AME.jardin.some(j => Math.hypot(j[0] - p[0], j[1] - p[1]) < (m || 1.4));
  /* luminarias: postes de concreto altos y curvos, por el costado de fuera de cada calzada */
  /* en el separador del sector central, postes de doble brazo */
  for (let s = sx(S, -830); s < sx(S, 1310); s += 33) { let u = s, p = null; for (; u < s + 12; u += 1.5) { const v = vano(u); if (!v || v.w < 1) continue; const q = [(v.p[0] + v.q[0]) / 2, (v.p[1] + v.q[1]) / 2]; if (libre(q, 2)) { p = q; break; } } if (!p) continue; const q = S.at(u), n = [-q[3], q[2]], z = gz(p[0], p[1]) + ZA; tubo(BL(p), p[0], p[1], z - .4, z + 9.6, .14, .08, CRE, 8); brazo(p, z, n, 9.3, 2.1, C.acero); brazo(p, z, [-n[0], -n[1]], 9.3, 2.1, C.acero); }
  for (const E of EJES) for (let s = sx(E, 1310) + 12; s < E.L - 4; s += 33) { let p = null, u = s, c = 'k'; for (; u < s + 12; u += 1.5) { const v = E.and(u), q = E.pt(u, E.K(u) - E.sg * (v[1] > .5 ? .6 : v[1] + v[2] - .25)); if (dBoca(E.id + 'k', u) > 1.2 && libre(q)) { p = q; break; } } if (!p) { c = 'm'; for (u = s; u < s + 12; u += 1.5) { const q = E.pt(u, E.M(u) + E.sg * .7); if (dBoca(E.id + 'm', u) > 1 && libre(q)) { p = q; break; } } } if (!p) continue; const q = E.at(u), k = (c === 'k' ? 1 : -1) * E.sg, n = [-q[3] * k, q[2] * k], z = gz(p[0], p[1]) + ZA; tubo(BL(p), p[0], p[1], z - .4, z + 9, .13, .08, CRE, 8); brazo(p, z, n, 8.8, 2, C.acero); }
  /* red eléctrica: postes con cruceta y cables a los dos costados donde se ven en las fotos */
  const W3 = [], linea = (E, c, xa, xb, o) => { let a = null; for (let s = sx(E, xa); s <= sx(E, xb); s += 34) { let u = s, p = null; for (; u < s + 14; u += 1.5) { const q = E.pt(u, c === 'k' ? E.K(u) - E.sg * (o || E.and(u)[1] + E.and(u)[2] - .2) : E.M(u) + E.sg * (o || .8)); if (dBoca(E.id + c, u) > 1.2 && libre(q, 1)) { p = q; break; } } if (!p) continue; const z = gz(p[0], p[1]) + ZA, q = E.at(u), n = [-q[3], q[2]], B = BL(p); tubo(B, p[0], p[1], z - .4, z + 10.4, .17, .11, [.55, .53, .49], 8); caja(B, F(p, n), -1, 1, -.05, .05, z + 9.7, z + 9.82, [.42, .4, .36]); caja(B, F(p, n), -.7, .7, -.05, .05, z + 8.6, z + 8.7, [.42, .4, .36]); if ((u | 0) % 3 === 0) tubo(B, p[0] + n[0] * .42, p[1] + n[1] * .42, z + 7.4, z + 8.2, .24, .24, [.5, .52, .54], 8);
    if (a && Math.hypot(a.p[0] - p[0], a.p[1] - p[1]) < 60) for (const [of, h] of [[-.95, 9.9], [0, 9.9], [.95, 9.9], [-.6, 8.75], [.6, 8.75], [.1, 7.1], [.2, 6.9], [.15, 6.6]]) for (let k = 0; k < 6; k++) for (const f of [k / 6, (k + 1) / 6]) W3.push(lerp(a.p[0] + a.n[0] * of, p[0] + n[0] * of, f), lerp(a.z, z, f) + h - 5.2 * f * (1 - f) * (h < 8 ? 1.15 : .8), -lerp(a.p[1] + a.n[1] * of, p[1] + n[1] * of, f)); a = { p, z, n }; } };
  linea(N, 'k', 2782, 2935); linea(N, 'm', 2140, 2415, 1.9); linea(S, 'k', 2352, 2545); linea(S, 'k', 1965, 2150); linea(N, 'k', 1908, 1960, 2.4); linea(N, 'k', 1752, 1900, 3.2); linea(N, 'k', 1050, 1690); linea(S, 'k', 884, 1060, 3.6); linea(S, 'k', 1240, 1700, 3.8); linea(N, 'k', 500, 640, 3.4); linea(S, 'k', 696, 868, 3); linea(S, 'k', -842, -656, 3); linea(N, 'k', -560, -500, 3.6);
  { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(W3, 3)); ge.computeBoundingSphere(); const l = hilos(ge, PROPS.mWire); l.matrixAutoUpdate = false; l.userData.lejos = 700; g.add(l); }
  /* paraderos: solo la señal, que es lo que se alcanza a ver */
  for (const [x, c, techo] of PARADEROS) { if (techo) { const E = c === 's' ? S : N, s = sx(E, x), v = E.and(s), p = E.pt(s, E.K(s) - E.sg * (v[1] + v[2] + .7)), q = E.at(s), z = gz(p[0], p[1]) + ZA, f = F(p, [q[2], q[3]]), k = -E.sg; caja(BL(p), f, -2.6, 2.6, k > 0 ? -.5 : -1.5, k > 0 ? 1.5 : .5, z + 2.45, z + 2.58, C.neg); for (const u of [-1.4, 1.4]) { const e = [p[0] + q[2] * u, p[1] + q[3] * u]; tubo(BL(e), e[0], e[1], z - .3, z + 2.75, .07, .07, C.neg, 8); tubo(BL(e), e[0], e[1], z + .5, z + .56, .42, .42, C.neg, 10); } continue; }
    const E = c === 's' ? S : N, s = sx(E, x), v = E.and(s), p = E.pt(s, E.K(s) - E.sg * (v[1] > .5 ? .7 : 1.2)), q = E.at(s), z = gz(p[0], p[1]) + ZA; tubo(BL(p), p[0], p[1], z - .2, z + 2.9, .035, .035, C.acero, 6); for (const k of [1, -1]) cartel([p[0] - q[2] * .05 * k * 0 + q[3] * 0 + q[2] * .06 * k, p[1] + q[3] * .06 * k], [q[3] * -k, q[2] * k], .6, z + 2.1, .8, (d, w, h) => { d.f(0, 0, w, h, '#1f56b0'); d.f(.08, .22, w - .16, .48, '#f2f2ee'); d.f(.15, .36, w - .3, .24, '#1f56b0'); d.t('PARADERO', w / 2, .12, .1, '#fff', { mw: w * .85 }); }, 2); }
  /* el bolardo negro y amarillo de las casas del norte y las estacas naranjas del talud de occidente */
  { const s = sx(N, 2866), p = N.pt(s, N.K(s) + .6), z = gz(p[0], p[1]) + ZA; for (let k = 0; k < 5; k++) tubo(BL(p), p[0], p[1], z + k * .2, z + k * .2 + .2, .09, .09, k & 1 ? C.neg : C.ama, 8); } { const s = sx(S, 1916), p = S.pt(s, S.K(s) - 2.6), z = gz(p[0], p[1]); caja(BL(p), F(p, [1, 0]), -.1, .1, -.1, .1, z - .3, z + 1, C.nar); }
  /* tapas de alcantarilla y charcos de luz */
  for (const E of EJES) for (let s = 30; s < E.L; s += 46 + R() * 30) { const p = E.pt(s, lerp(E.K(s), E.M(s), R() < .5 ? .3 : .7)), z = gz(p[0], p[1]) + ZC + .012, B = bz('pint', p[0]); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832, b = (k + 1) / 12 * 6.2832; B.tri([p[0], p[1], z], [p[0] + Math.cos(a) * .38, p[1] + Math.sin(a) * .38, z], [p[0] + Math.cos(b) * .38, p[1] + Math.sin(b) * .38, z], null, [.2, .2, .2]); } }
  { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mP = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff0d2, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -25 }); mP.userData.night = .32; TRK.nightMats = (TRK.nightMats || []).concat([mP]);
    const B = new Buf(); for (const [x, y] of luces) { const r = 9, p = (a, b) => [x + a * r, y + b * r, gz(x + a * r, y + b * r) + ZA + .05], n = 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i / n * 2 - 1, b = j / n * 2 - 1, e = 2 / n; B.quad(p(a, b), p(a + e, b), p(a + e, b + e), p(a, b + e), [i / n, j / n, (i + 1) / n, j / n, (i + 1) / n, (j + 1) / n, i / n, (j + 1) / n]); } } const m = B.mesh(mP, false, 9); if (m) { m.receiveShadow = false; m.name = 'americas-luz'; g.add(m); } AME.luces = luces.length; }
}
