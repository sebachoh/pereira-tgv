/* Avenida 30 de Agosto, en Pereira, de la calle 27 hacia el occidente: sigue donde acaba avenida30.js y usa sus mismos materiales y medidas.
   De dónde sale cada cosa:
   · los ejes: los dos carriles del Megabús de OpenStreetMap (avenida30ejes.js, que escribe tools/avenida30oeste.py); las calzadas mixtas van a
     distancia fija de ellos y su sardinel de fuera, donde lo pone la cartografía 1:1.000 del IGAC o, si no lo trae, la foto aérea;
   · los edificios son los del mapa, con la altura del IGAC; pisos, colores, puertas y avisos, de Street View (avenida30oestedata.js), local
     por local. El que no está en la tabla lleva una fachada de barrio estimada (A3O.estimadas dice cuántos son).
   Las fachadas se pintan por tramos de 240 m cuando la cámara se acerca, unas pocas por cuadro: así la avenida entera no ocupa memoria de una vez. */
import * as THREE from 'three';
import { clamp, lerp, hash2 } from '../util.js';
import { W, M as META, gz, gzRaw } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { PROPS } from './props.js';
import { Buf, drape } from './victoria.js';
import { Mascara, rnd, dentro, dlinea, centro } from './bloques.js';
import { arbol, ARB } from './arboles.js';
import { ringOf, atlasPorPartes } from './pintadas.js';
import { caja, barra, tubo, moto, enF, rgb } from './calle.js';
import { parqueado } from './megabusmodelo.js';
import { poner } from './carros.js';
import { BUS, enEstacion } from './megabus.js';
import { caraSem } from './semaforos.js';
import { fachada } from './avenida30oestefac.js';
import { A30, hazEje, materiales, tabla, sm } from './avenida30.js';
import { SUR as SUR0, NOR as NOR0 } from './avenida30data.js';
import * as EJE1 from './avenida30ejes.js';
import * as DAT1 from './avenida30oestedata.js';
import * as DATM from './avenida30oestedatam.js';
import { EJE_M, MARAYA, EJE_B, BATALLON } from './avenida30oestedata5.js';
import { MAT } from './matecana.js';
import { MAT_DATA } from './matecanadata.js';
import { ENT } from './entradaaero.js';
import * as DAT6 from './avenida30oestedata6.js';
import { hilos } from './hilos.js';
import './avenida30oestedata3.js';
import './avenida30oestedata4.js';

const ZC = .1, ZA = .25, ZM = .3, HB = 1.8, DB = 3.65, HUECO = 9.5, TROZO = 240;   /* como en avenida30.js; DB: del eje del carril del Megabús al de la calzada mixta */

/* un trecho continuo de la avenida. eje: los dos carriles y sus anchos · dat: lo que hay en él (lo que falte, vacío) · fin: dónde empata al oriente cada calzada · xe: hasta dónde llega */
function avenida(eje, dat, fin, xe) {
const { BUSS, BUSN, KS, KN } = eje, { CEBRAS = [], SEMAF = [], ABIERTO = [], DURO = [], EDIF = [], FUERA = [], BOCAS = [], FILAS = [], ARBOLES = [], CABLES = [], LETRAS = [], BUSES = [], PALMAS = [], MARQ = [], TOTEMS = [], VOLUMEN = [], LINDES = [], ARCOS = [], TECHOS = [], SETOS = [], PRADOS = [], ASTAS = [], VALLAS = [], QUIETOS = [], SOMBRILLAS = [], CUBIERTA = [], NAVES = [], LETRERO3 = [], ESTAC = [], PLANCHAS = [], PARCHES = [], BOVEDAS = [], BOLARDOS = [], SOLO = false, ANEXO = false } = dat;
const A3O = { ready: false, listo: false, group: null, bocas: [], tri: 0, trozos: [], ms: 5 };

/* ───────── ejes, de occidente a oriente; el desvío es positivo hacia el norte ───────── */
function calzada(P, sg, T, fin) { if (SOLO) { const E = hazEje(P); E.sg = sg; E.h = E.A.map(p => tabla(T, p[0])); E.H = s => tabla(T, E.at(s)[0]); return E; } const B = hazEje(P), L = []; for (let s = 0; s < B.L; s += 6) L.push(B.pt(s, -sg * DB)); L.push(B.pt(B.L, -sg * DB)); if (fin) { while (L.length && L[L.length - 1][0] > fin[0] - 4) L.pop(); L.push(fin); } const E = hazEje(L);
  E.sg = sg; E.h = E.A.map(p => tabla(T, p[0]) - DB); for (let q = 0; q < 2; q++) E.h = E.h.map((v, i) => (E.h[Math.max(0, i - 1)] + v * 2 + E.h[Math.min(E.n - 1, i + 1)]) / 4); E.H = s => { const f = clamp(s, 0, E.L) / E.paso, i = Math.min(E.n - 2, f | 0); return lerp(E.h[i], E.h[i + 1], f - i); }; return E; }
const AS = calzada(BUSS, 1, KS, fin && fin[0]), AN = calzada(BUSN, -1, KN, fin && fin[1]), XW = Math.max(AS.A[0][0], AN.A[0][0]), XE = xe, EJES = [AS, AN];
/* bordes, ya con signo: k, sardinel de fuera · d, bordillo amarillo (centro) · m, sardinel del lado del separador */
const K = (E, s) => -E.sg * E.H(s), Dv = E => E.sg * (DB - HB - .17), Mi = E => E.sg * (DB + HB), id = E => (E === AS ? 'S' : 'N');
A3O.AS = AS; A3O.AN = AN;
let Y0 = 1e9, Y1 = -1e9; for (const E of EJES) for (const p of E.A) { Y0 = Math.min(Y0, p[1]); Y1 = Math.max(Y1, p[1]); }
const vano = s => { if (SOLO) return null; const p = AS.pt(s, Mi(AS)), q = AN.st(p[0], p[1], 30); if (!q) return null; const o = Mi(AN), w = o - q[1]; return { p, q: AN.pt(q[0], o), w, s2: q[0] }; };
const abierto = x => ABIERTO.some(a => x > a[0] && x < a[1]), duro = x => DURO.some(a => x > a[0] && x < a[1]);
/* tramo del separador que ocupa una estación del Megabús, con sus rampas */
const enEst = (x, y, m) => BUS.list.some(e => Math.abs((x - e.cx) * e.ux + (y - e.cy) * e.uy) < e.L / 2 + 7 + m && Math.abs((y - e.cy) * e.ux - (x - e.cx) * e.uy) < 6);
/* 1, calzada sur · 2, calzada norte · 3, separador · 0, fuera; m: metros de más por fuera */
function en(x, y, m) {
  if (SOLO) return 0;
  if (x < XW - 4 || x > XE + (ANEXO ? 0 : 2) || y < Y0 - 22 || y > Y1 + 22) return 0; const a = AS.st(x, y, 16 + m), b = AN.st(x, y, 16 + m);
  if (a && a[1] > K(AS, a[0]) - m && a[1] < Mi(AS) + m) return 1; if (b && b[1] < K(AN, b[0]) + m && b[1] > Mi(AN) - m) return 2;
  if (a && b && a[1] > 0 && b[1] < 0 && a[1] - Mi(AS) + Mi(AN) - b[1] < HUECO + .5) return 3; return 0;
}
A3O.en = en;

/* ───────── el suelo: el relieve de 30 m, suavizado a lo largo y emparejado de sardinel a sardinel ───────── */
let suelo0 = gzRaw;   /* el relieve sin tocar: en el anexo del aeropuerto, el suyo (sueloAnexo) */
function perfil() { const Z = AS.A.map((p, i) => { let z = 0, w = 0; for (let k = -13; k <= 13; k++) { const q = AS.A[clamp(i + k, 0, AS.n - 1)], v = 14 - Math.abs(k); z += suelo0(q[0], q[1]) * v; w += v; } return z / w; }); return s => { const f = clamp(s, 0, AS.L) / AS.paso, i = Math.min(AS.n - 2, f | 0); return lerp(Z[i], Z[i + 1], f - i); }; }
function perfilN() { const Z = AN.A.map((p, i) => { let z = 0, w = 0; for (let k = -13; k <= 13; k++) { const q = AN.A[clamp(i + k, 0, AN.n - 1)], v = 14 - Math.abs(k); z += suelo0(q[0], q[1]) * v; w += v; } return z / w; }); return s => { const f = clamp(s, 0, AN.L) / AN.paso, i = Math.min(AN.n - 2, f | 0); return lerp(Z[i], Z[i + 1], f - i); }; }
/* cota de la avenida en (x, y) y cuánto manda allí (0, nada; 1, del todo) */
function rasante() {
  const zS = perfil(), zN = perfilN(), fin = s => sm(s / 14);
  return (x, y) => { let w = 0, sz = 0, k = 0;
    for (const E of EJES) { const q = E.st(x, y, 34); if (!q) continue; const s = q[0], a = K(E, s), b = Mi(E), lo = Math.min(a, b) - 4.5, hi = Math.max(a, b) + 4.5, e = Math.max(lo - q[1], q[1] - hi, 0), c = (1 - sm(e / 15)) * fin(s) * fin(E.L - s); if (c <= 0) continue; const v = c / (1 + e * e); sz += (E === AS ? zS : zN)(s) * v; w += v; if (c > k) k = c; }
    return w > 0 ? [sz / w, k] : null; };
}
/* en el anexo del aeropuerto no hay explanadas del mapa: el suelo del anexo (matecana.js) toma la cota de la avenida y su malla baja bajo el pavimento */
function despeja(lejos) {   /* calles del anexo que se cortan en el sardinel, y casas y monte que sobran */
  const antes = MAT.ajeno, cajas = VOLUMEN.filter(v => typeof v[0] !== 'string').map(v => [(v[0] + v[2]) / 2, (v[1] + v[3]) / 2, Math.hypot(v[2] - v[0], v[3] - v[1]) / 2 + 3]), sobra = (x, y) => FUERA.some(f => Math.hypot(f[0] - x, f[1] - y) < 5) || cajas.some(c => Math.hypot(c[0] - x, c[1] - y) < c[2]);
  MAT.ajeno = (x, y, m) => (antes && antes(x, y, m)) || (!lejos(x, y) && (m === 6 ? (!ANEXO || (x > XW + 10 && (XE === 0 || x < XE - 10))) && en(x, y, 1) > 0 : m === undefined && (en(x, y, 7) > 0 || sobra(x, y))));
  const otro = ENT.omite; ENT.omite = (x, y) => (otro && otro(x, y)) || (!lejos(x, y) && sobra(x, y));
}
function sueloAnexo() {
  const H = MAT.H, H0 = H.slice(), X = MAT_DATA.x0, Y = MAT_DATA.y0, PS = MAT_DATA.paso, NX = MAT_DATA.nx, NY = MAT_DATA.ny, previo = MAT.fino;
  suelo0 = (x, y) => { const p = previo && previo(x, y); if (p !== undefined && p !== null) return p; const fx = clamp((x - X) / PS, 0, NX - 1.0001), fy = clamp((y - Y) / PS, 0, NY - 1.0001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * NX + i, a = H0[k], d = H0[k + NX + 1]; return u >= v ? a + (H0[k + 1] - a) * u + (d - H0[k + 1]) * v : a + (d - H0[k + NX]) * u + (H0[k + NX] - a) * v; };
  const top = rasante(), lejos = (x, y) => x < XW - 2 || x > XE + 2 || y < Y0 - 45 || y > Y1 + 45;
  const zAt = (x, y) => { const t = top(x, y), z = suelo0(x, y); return t ? lerp(z, t[0], t[1]) : z; };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = X + i * PS, y = Y + j * PS; if (lejos(x, y) || (previo && previo(x, y) !== undefined)) continue; const t = top(x, y); if (t) H[j * NX + i] = lerp(H0[j * NX + i], t[0], t[1]) - (en(x, y, 2.6) ? .5 : 0); }
  MAT.fino = (x, y) => { const p = previo && previo(x, y); if (p !== undefined && p !== null) return p; if (lejos(x, y)) return undefined; const t = top(x, y); return t ? lerp(suelo0(x, y), t[0], t[1]) : undefined; };
  despeja(lejos);
  for (const [name, cx, cy, L, Wd] of ESTAC) { const q = AS.st(cx, cy, 30), t = q ? AS.at(q[0]) : [0, 0, 1, 0]; BUS.list.push({ name, cx, cy, ux: t[2], uy: t[3], L, Wd, L0: L, W0: Wd, movida: true }); }
}
function padAvenidaOeste() {
  if (SOLO || ANEXO) { A3O.pad = true; return; }
  const alto = rasante(), top = (x, y, z) => { const t = alto(x, y); return t ? lerp(z, t[0], t[1]) : z; }, cut = (x, y, z) => top(x, y, z) - (en(x, y, 1.4) ? .32 : 0);
  /* una explanada por celda de 240 m, ceñida a la avenida: el suelo fino solo donde hace falta */
  W.pads = W.pads || []; for (let a = Math.floor(XW / 240); a * 240 < XE; a++) { const x0 = Math.max(a * 240, XW - 1), x1 = Math.min(a * 240 + 240, XE + .4); let y0 = 1e9, y1 = -1e9; for (const E of EJES) for (const p of E.A) if (p[0] > x0 - 20 && p[0] < x1 + 20) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } if (y1 > y0) W.pads.push({ x0, y0: y0 - 32, x1, y1: y1 + 32, top, cut, calles: true }); }
  A3O.pad = true;
}

/* ───────── antes de levantar la ciudad ───────── */
const cercanos = () => { if (A3O.cer) return A3O.cer; if (ANEXO) { A3O.cel = new Map(); return A3O.cer = []; } const C = new Map(), L = []; for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (W.bHide[b] || x < XW - 40 || x > XE + 50 || y < Y0 - 90 || y > Y1 + 90) continue; const q = AS.st(x, y, 95, 60) || AN.st(x, y, 95, 60); if (!q) continue; const P = ringOf(b).P; let r = 0; for (const p of P) r = Math.max(r, Math.hypot(p[0] - x, p[1] - y)); const c = { b, P, r, x, y }; L.push(c);
    for (let i = Math.floor((x - r) / 30); i <= Math.floor((x + r) / 30); i++) for (let j = Math.floor((y - r) / 30); j <= Math.floor((y + r) / 30); j++) { const k = i * 4096 + j; (C.get(k) || C.set(k, []).get(k)).push(c); } } A3O.cer = L; A3O.cel = C; return L; };
const casaEn = (x, y, salvo) => { cercanos(); let r = -1, rd = 1e9; for (const c of A3O.cel.get(Math.floor(x / 30) * 4096 + Math.floor(y / 30)) || []) if (c.b !== salvo && c.r < rd && dentro(x, y, c.P)) { r = c.b; rd = c.r; } return r; };
const enCasa = (x, y, salvo) => casaEn(x, y, salvo) >= 0;
function prepAvenidaOeste() {
  if (!A3O.pad || !W.ways || !W.roads) return;
  if (SOLO) { A3O.bocas = []; A3O.otras = []; A3O.vias = A3O.estimadas = A3O.torres = A3O.talados = 0; A3O.fac = []; A3O.marq = CUBIERTA.map(o => ({ P: o.P, o })); A3O.estimadas = VOLUMEN.filter(v => v[v.length - 1].est).length; ARB.lista = ARB.lista.filter(a => !(a.x > XW - 5 && a.x < XE + 5 && a.y > Y0 - 50 && a.y < Y1 + 50 && enVol(a.x, a.y))); if (XW < 0) despeja((x, y) => x < XW - 40 || x > XE + 40 || y < Y0 - 70 || y > Y1 + 70); siembra(); A3O.listo = true; return; }
  if (ANEXO) sueloAnexo();
  const mias = [], otras = [], gancho = (Q, k, f) => { const pv = Q[k]; Q[k] = (x, y) => (pv && pv(x, y)) || f(x, y); }, si = () => true, enPav = (x, y) => en(x, y, .3) > 0 && en(x + 2, y, .3) > 0 && en(x - 2, y, .3) > 0, enAnd = (x, y) => en(x, y, 3.6) > 0;
  for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio || Q.covered || !(Q.cls <= 2 || Q.cls === 6)) continue; let toca = 0, den = 0;
    for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (en(x, y, 1.6)) den++; if (k) { const px = Q[k * 2 - 2], py = Q[k * 2 - 1]; if (Math.max(x, px) < XW - 20 || Math.min(x, px) > XE + 20) continue; const m = Math.ceil(Math.hypot(x - px, y - py) / 4); for (let i = 0; i <= m && !toca; i++) if (en(lerp(px, x, i / m), lerp(py, y, i / m), 4)) toca = 1; } } if (!toca) continue;
    if (den === n) { Q.park = 1; mias.push(Q); if (Q.lift) Q.lift.fill(0); for (const k of ['sinAnden', 'sinPoste', 'sinFarola', 'sinCalzada']) gancho(Q, k, si); continue; }
    otras.push(Q); for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) gancho(Q, k, enAnd); gancho(Q, 'sinCalzada', enPav); { const pv = Q.sinAndenSeg; Q.sinAndenSeg = (a, b, c, d) => !!(pv && pv(a, b, c, d)) || enAnd(a, b) || enAnd(c, d) || enAnd((a + c) / 2, (b + d) / 2); }
    if (Q.lift) for (let k = 0; k < n; k++) if (en(Q[k * 2], Q[k * 2 + 1], 4)) Q.lift[k] = 0; }
  if (W.junc) for (const J of W.junc) if (en(J.x, J.y, 2)) { J.sinAnden = true; J.plano = true; J.lift = -10; }
  { const pv = W.sinSenal; W.sinSenal = (x, y) => (pv && pv(x, y)) || en(x, y, 7) > 0; }
  A3O.vias = mias.length;
  /* bocacalles: donde una calle cruza un sardinel, el andén se abre */
  const B = []; for (const Q of otras) { if (Q.cls > 2) continue; const n = Q.length / 2; let pv = null; for (let k = 0; k < n - 1; k++) { const ax = Q[k * 2], ay = Q[k * 2 + 1], bx = Q[k * 2 + 2], by = Q[k * 2 + 3]; if (Math.max(ax, bx) < XW - 20 || Math.min(ax, bx) > XE + 20) { pv = null; continue; } const l = Math.hypot(bx - ax, by - ay), m = Math.max(1, Math.ceil(l * 2));
    for (let i = k && pv ? 1 : 0; i <= m; i++) { const x = lerp(ax, bx, i / m), y = lerp(ay, by, i / m), cur = {}; for (const E of EJES) { const q = E.st(x, y, 16); if (!q) continue; const t = E.at(q[0]), sn = Math.abs((bx - ax) * t[3] - (by - ay) * t[2]) / (l || 1); for (const [c, o] of [['k', K(E, q[0])], ['m', Mi(E)]]) { const v = q[1] > o, key = id(E) + c; cur[key] = v; if (pv && pv[key] !== undefined && pv[key] !== v) B.push({ id: key, s: q[0], hb: Math.min(9, (Q.hw + .5) / Math.max(.36, sn)), cls: Q.cls }); } } pv = cur; } } }
  for (const [k, x, hb] of BOCAS) B.push({ id: k, s: (k[0] === 'S' ? AS : AN).sx(x), hb, cls: 3 });
  A3O.bocas = B; A3O.otras = otras;

  /* edificios: fuera las torres que no existen y las cubiertas sueltas; a los de la tabla, su altura y su color */
  A3O.marq = MARQ.map(([x, y, o]) => { const b = casaEn(x, y); if (b < 0) return null; const P = ringOf(b).P; W.bHide[b] = 1; return { P, o }; }).filter(Boolean).concat(CUBIERTA.map(o => ({ P: o.P, o })));
  for (const [x, y] of FUERA) { const b = casaEn(x, y); if (b >= 0) W.bHide[b] = 1; } A3O.cer = null;
  const talla = (b, z1, c) => { if (z1) { W.bH[b] = Math.max(2.4, z1 - W.bZ0[b]); W.bZ1[b] = W.bZ0[b] + W.bH[b]; W.bRect[b] = 0; } if (c) { const q = parseInt(c.slice(1), 16); W.bAttr[b] |= 16; W.bRGB[b * 3] = q >> 16; W.bRGB[b * 3 + 1] = q >> 8 & 255; W.bRGB[b * 3 + 2] = q & 255; } };
  const tab = new Map(); for (const e of EDIF) { const b = casaEn(e[0], e[1]); if (b >= 0) tab.set(b, e[2]); else (A3O.sueltas || (A3O.sueltas = [])).push(e.slice(0, 2)); }
  A3O.fac = []; A3O.estimadas = 0; A3O.torres = 0;
  for (const c of cercanos()) { const { b, x, y } = c, sp = tab.get(b), m = muros(c); if (!sp && !m.length) { if (W.bH[b] > 20 && !(W.bReal && W.bReal[b])) { talla(b, W.bZ0[b] + 6 + (b % 4) * 1.6); A3O.torres++; } continue; }
    const q = AS.st(x, y, 95, 60), r = AN.st(x, y, 95, 60), E = q && (!r || Math.abs(q[1]) < Math.abs(r[1])) ? AS : AN, s = (E === AS ? q : r)[0], p = E.pt(s, K(E, s) - E.sg * 3), z = gz(p[0], p[1]) + ZA; let o = sp;
    if (!o) { A3O.estimadas++; const real = W.bReal && W.bReal[b], h = real ? W.bZ1[b] - z : 3.4 + hash2(b, 3) * 5.4; o = generica(b, clamp(h, 3, real ? 40 : 9), Math.max(...m.map(f => f.l))); if (!real) o.h = h; }
    talla(b, o.h ? z + o.h : 0, o.w || o.c); W.bKind[b] = 0; if (!o.nada) { for (const f of m) W.bPlain.set(b, (W.bPlain.get(b) || 0) | (1 << f.k)); A3O.fac.push({ b, z, E, o, m, x }); } }
  A3O.cer = null;
  /* árboles del mapa y de otros módulos que caen en la calzada o los andenes: los de la avenida se siembran aquí */
  if (!ANEXO) { const x0 = XW - 5, y0 = Y0 - 20, m = new Mascara(x0, y0, XE, Y1 + 20, 2), r = 7.5; for (const E of EJES) m.linea(E.A.map((p, i) => E.pt(i * E.paso, (K(E, i * E.paso) + Mi(E)) / 2)), r + 2); m.aplica(); }
  { const n0 = ARB.lista.length; ARB.lista = ARB.lista.filter(a => !(a.x > XW && a.x < XE && a.y > Y0 - 50 && a.y < Y1 + 50 && (en(a.x, a.y, 3.2) || enVol(a.x, a.y)))); A3O.talados = n0 - ARB.lista.length; }
  if (META.labels) for (let s = 260; s < AS.L - 200; s += 620) { const p = AS.at(s); if (!META.labels.some(l => l[0] === 'Avenida 30 de Agosto' && Math.hypot(l[1] - p[0], l[2] - p[1]) < 300)) META.labels.push(['Avenida 30 de Agosto', p[0], p[1] + 6, 2]); }
  siembra(); A3O.listo = true;
}
/* la que no se ve en ninguna foto: casa de barrio con pisos según su altura */
const COLB = ['#d9d4c6', '#cfc6b2', '#e4dfd0', '#b9b6ac', '#c9b39a', '#d8c9a4', '#bcc3c4', '#c98a6c', '#dcdcd6', '#a9aeb0'];
function generica(b, h, w) { const r = k => hash2(b, k), n = Math.max(1, Math.round(h / 3.1)), g = []; for (let k = 0, m = Math.max(1, Math.round(w / 3.6)); k < m; k++) g.push('cacpcVcP'[(r(20 + k) * 8) | 0]); return { n, w: COLB[(r(1) * COLB.length) | 0], g: g.join(''), u: 'v'.repeat(clamp(Math.round(w / 3), 1, 14)), fr: r(2) < .5 ? 1 : 0, sh: ['#8d8f92', '#6d7a86', '#a9a69a', '#54606b'][(r(4) * 4) | 0], est: 1 }; }
/* qué muros de un edificio dan a la avenida: los que la miran, a menos de 34 m del eje y sin otro edificio delante */
function muros(c) {
  const R = ringOf(c.b), n = R.P.length, L = []; if (W.bHide[c.b]) return L;
  for (let k = 0; k < n; k++) { let a = R.P[k], b = R.P[(k + 1) % n]; if (!R.ccw) [a, b] = [b, a]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1.1) continue; const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, nx = ty, ny = -tx, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    let cs = 0; for (const E of EJES) { const q = E.st(mx, my, 44, 20); if (!q) continue; const p = E.pt(q[0], 0), d = Math.hypot(p[0] - mx, p[1] - my); cs = Math.max(cs, ((p[0] - mx) * nx + (p[1] - my) * ny) / d); } if (cs < .3) continue;
    let ve = 0; for (const f of [.12, .5, .88]) { const px = lerp(a[0], b[0], f), py = lerp(a[1], b[1], f); let t = false; for (const e of [1.1, 4, 8]) if (enCasa(px + nx * e, py + ny * e, c.b)) { t = true; break; } if (!t) ve++; } if (!ve) continue; L.push({ k, a, b, l, nx, ny, cs }); }
  let g = 0; for (const m of L) g = Math.max(g, m.l * m.cs * m.cs); L.forEach((m, i) => { m.i = i; m.main = m.l * m.cs * m.cs >= g * .999; }); return L;
}

/* ───────── lo que se siembra ───────── */
const enVol = (x, y) => { if (!A3O.vol) A3O.vol = VOLUMEN.map(v => { if (typeof v[0] !== 'string') return v; const E = v[0] === 'S' ? AS : AN, p = u => { const s = E.sx(u); return E.pt(s, K(E, s) - E.sg * v[3]); }, a = p(v[1]), b = p(v[2]); return [a[0], a[1], b[0], b[1], v[4]]; }).map(([a, b, c, d, f]) => { const l = Math.hypot(c - a, d - b); return [a, b, (c - a) / l, (d - b) / l, l, f]; }); return A3O.vol.some(v => { const u = (x - v[0]) * v[2] + (y - v[1]) * v[3], n = (x - v[0]) * v[3] - (y - v[1]) * v[2]; return u > -.5 && u < v[4] + .5 && n < .6 && n > -v[5] - .5; }); };
function planta(x, y, h, esp, z) { if (enVol(x, y)) return; if (x < 0) { arbol(x, y, h, esp, { z: z === undefined ? gz(x, y) + .04 : z }); A3O.arboles++; return; } x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 }); arbol(x, y, h, esp, { z: z === undefined ? gz(x, y) + .04 : z }); A3O.arboles++; }
const dBoca = (k, s) => { let d = 1e9; for (const b of A3O.bocas) if (b.id === k) d = Math.min(d, Math.abs(s - b.s) - b.hb); return d; };
const enOtra = (x, y) => { if (!A3O.seg) { A3O.seg = []; for (const Q of A3O.otras) if (Q.cls <= 2) for (let k = 0; k < Q.length / 2 - 1; k++) { const a = [Q[k * 2], Q[k * 2 + 1]], b = [Q[k * 2 + 2], Q[k * 2 + 3]]; if (Math.max(a[0], b[0]) > XW - 30 && Math.min(a[0], b[0]) < XE + 30) A3O.seg.push([[a, b], Q.hw + .4]); } } return A3O.seg.some(q => dlinea(x, y, q[0]) < q[1]); };
function siembra() {
  const R = rnd(4021); A3O.arboles = 0; A3O.jardin = [];
  /* separador: palmas, según lo que se ve en cada tramo: [x0, x1, paso, especie, alto mínimo, alto máximo, matas] */
  for (const [xa, xb, paso, esp, h0, h1, matas] of PALMAS) for (let s = AS.sx(xa) + R() * 3; s < AS.sx(xb); s += paso * (.8 + R() * .4)) { const v = vano(s); if (!v || v.w < 1 || v.w > HUECO || abierto(v.p[0] - 3) || abierto(v.p[0] + 3) || enEst(v.p[0], v.p[1], 2)) continue; const f = .32 + R() * .36, p = [lerp(v.p[0], v.q[0], f), lerp(v.p[1], v.q[1], f)]; planta(p[0], p[1], h0 + R() * (h1 - h0), esp, gz(p[0], p[1]) + ZM - .04); A3O.jardin.push(p);
    for (let q = 0; q < matas; q++) { const w = vano(s + (q + .5) * paso / matas + R()); if (!w || w.w < 1 || w.w > HUECO || abierto(w.p[0]) || enEst(w.p[0], w.p[1], 1)) continue; const g = .22 + R() * .56, c = [lerp(w.p[0], w.q[0], g), lerp(w.p[1], w.q[1], g)]; arbol(c[0], c[1], .6 + R() * .6, 'mata', { z: gz(c[0], c[1]) + ZM - .03 }); } }
  for (const [k, x, o, esp, h] of ARBOLES) { const E = k === 'S' ? AS : AN, s = E.sx(x); if (x < XW + 2 || dBoca(k + 'k', s) < .6) continue; const p = E.pt(s, K(E, s) - E.sg * o); if (enCasa(p[0], p[1]) || en(p[0], p[1], .3)) continue; planta(p[0], p[1], h * (.94 + R() * .12), esp, gz(p[0], p[1]) + ZA - .06); A3O.jardin.push([p[0], p[1], 1]); }
  for (const [, L] of PRADOS) for (const [x, y, esp, h] of L) if (x > XW && !enCasa(x, y)) { planta(x, y, h, esp, gz(x, y) + .04); A3O.jardin.push([x, y, 1]); }
  /* andenes: [costado, x0, x1, paso, metros desde el sardinel, especie, alto mínimo, alto máximo] */
  for (const [k, xa, xb, paso, o, esp, h0, h1] of FILAS) { const E = k === 'S' ? AS : AN; for (let s = E.sx(xa); s <= E.sx(xb); s += paso * (.85 + R() * .3)) { if (dBoca(k + 'k', s) < 1.8) continue; const p = E.pt(s, K(E, s) - E.sg * o); if (enCasa(p[0], p[1]) || en(p[0], p[1], .4) || enOtra(p[0], p[1])) continue; planta(p[0], p[1], h0 + R() * (h1 - h0), esp, gz(p[0], p[1]) + ZA - .06); A3O.jardin.push([p[0], p[1], 1]); } }
}

/* ───────── la obra ───────── */
const LEJOS = { obj: 1300, calco: 450, pint: 1300, luz: 1300, con: 1800, ado: 2600, losa: 2600 };
function buildAvenidaOeste() {
  if (!A3O.listo || A3O.ready) return;
  const M = A30.M || (A30.M = materiales()), Z = new Map(), R = rnd(2730), g = new THREE.Group(); g.name = 'avenida-30-agosto-oeste';
  const bz = (m, x) => { const k = m + '|' + Math.floor(x / 280); return Z.get(k) || Z.set(k, new Buf()).get(k); };
  const GRIS = rgb('#b3b0a6'), AMA = rgb('#e0ac22'), BLA = rgb('#eeeee8'), AZU = rgb('#3f78c4'), NEG = rgb('#26282a'), ACERO = rgb('#8f9396'), VERDE = rgb('#7fae96');
  const at3 = (p, dz) => [p[0], p[1], gz(p[0], p[1]) + dz];
  const cinta = (E, m, s0, s1, a0, b0, a1, b1, dz, t, c) => { const lo = (a, b) => (a < b ? [a, b] : [b, a]), [p, q] = lo(a0, b0), [r, u] = lo(a1, b1), A = E.pt(s0, p), B = E.pt(s1, r), C = E.pt(s1, u), D = E.pt(s0, q); bz(m, A[0]).quad(at3(A, dz), at3(B, dz), at3(C, dz), at3(D, dz), [p / t, s0 / t, r / t, s1 / t, u / t, s1 / t, q / t, s0 / t], c); };
  const cara = (E, s0, s1, o0, o1, za, zb, c) => { const A = E.pt(s0, o0), B = E.pt(s1, o1); bz('con', A[0]).quad(at3(A, za), at3(B, za), at3(B, zb), at3(A, zb), [s0 / 3, 0, s1 / 3, 0, s1 / 3, .1, s0 / 3, .1], c); };
  const testa = (E, s, a, b, za, zb, c) => { const A = E.pt(s, a), B = E.pt(s, b); bz('con', A[0]).quad(at3(A, za), at3(B, za), at3(B, zb), at3(A, zb), [0, 0, .5, 0, .5, .1, 0, .1], c); };
  const pinta = (E, s0, s1, a, b, c) => { const n = Math.max(1, Math.ceil((s1 - s0) / 3)); for (let i = 0; i < n; i++) { const u = lerp(s0, s1, i / n), v = lerp(s0, s1, (i + 1) / n), f = (h, s) => (typeof h === 'function' ? h(s) : h); cinta(E, 'pint', u, v, f(a, u), f(b, u), f(a, v), f(b, v), ZC + .015, 2, c); } };
  const F = (p, d) => ({ a: p, tx: d[0], ty: d[1], nx: d[1], ny: -d[0] }), BL = p => bz('obj', p[0]);
  const cebra = (E, x, m) => CEBRAS.some(c => c[1].includes(id(E).toLowerCase()) && Math.abs(c[0] - x) < 2 + m);
  const carriles = (E, s) => Math.max(1, Math.round((E.H(s) + DB - HB - .3) / 3.3));

  /* ── 1. calzadas, sardineles y andenes hasta cada fachada ── */
  const hondo = (E, s) => { const o = K(E, s); for (let d = 1; d < 15; d += .5) { const p = E.pt(s, o - E.sg * d); if (enCasa(p[0], p[1])) return [d + .4, 1]; if (enOtra(p[0], p[1])) return [Math.min(3, Math.max(.6, d - .8)), 0]; } return [3, 0]; };
  for (const E of SOLO ? [] : EJES) { const I = id(E), sg = E.sg, SS = new Set(); for (let s = 0; s < E.L; s += 2) SS.add(+s.toFixed(2)); SS.add(+E.L.toFixed(2)); for (const b of A3O.bocas) if (b.id[0] === I) for (const v of [b.s - b.hb, b.s + b.hb]) if (v > 0 && v < E.L) SS.add(+v.toFixed(2)); for (const a of ABIERTO) for (const x of a) if (x > E.A[0][0] && x < E.A[E.n - 1][0]) SS.add(+E.sx(x).toFixed(2));
    const S = [...SS].sort((a, b) => a - b).filter((s, i, L) => !i || s - L[i - 1] > .04), DP = S.map(s => hondo(E, s)), d = Dv(E), m = Mi(E); let ant = 1;
    for (let j = 0; j < S.length - 1; j++) { const s0 = S[j], s1 = S[j + 1], sc = (s0 + s1) / 2, x = E.at(sc)[0], k0 = K(E, s0), k1 = K(E, s1);
      cinta(E, 'asf', s0, s1, k0, d + sg * .17, k1, d + sg * .17, ZC, 12, null); { const p = E.pt(s0, d + sg * .17), q = E.pt(s1, d + sg * .17), r = E.pt(s1, m), u = E.pt(s0, m), V = [0, s0 / 7.2, 0, s1 / 7.2, 1, s1 / 7.2, 1, s0 / 7.2], B = bz('bus', p[0]); if (sg > 0) B.quad(at3(p, ZC), at3(q, ZC), at3(r, ZC), at3(u, ZC), V); else B.quad(at3(u, ZC), at3(r, ZC), at3(q, ZC), at3(p, ZC), V); }
      const db = dBoca(I + 'k', sc), bo = db < 0, [h0, f0] = DP[j], [h1, f1] = DP[j + 1], ff = f0 || f1;
      if (bo) { cinta(E, 'asf', s0, s1, k0, k0 - sg * 3.4, k1, k1 - sg * 3.4, ZC + .045, 12, null); if (ant) testa(E, s0, k0, k0 - sg * h0, -.2, ZA, AMA); ant = 0; }
      else { if (!ant) testa(E, s0, k0, k0 - sg * h0, -.2, ZA, AMA); ant = 1; const cs = db < 2.4 && ((s0 * .8) | 0) % 2 === 0 ? AMA : GRIS; cara(E, s0, s1, k0, k1, ZC - .03, ZA, cs); cinta(E, 'con', s0, s1, k0, k0 - sg * .18, k1, k1 - sg * .18, ZA, 3, cs);
        const a0 = Math.min(3, h0), a1 = Math.min(3, h1); cinta(E, 'ado', s0, s1, k0 - sg * .18, k0 - sg * a0, k1 - sg * .18, k1 - sg * a1, ZA, 2, null); if (h0 > 3 && h1 > 3) for (let u = 0, n = Math.ceil((Math.max(h0, h1) - 3) / 4); u < n; u++) cinta(E, ff ? 'losa' : 'ado', s0, s1, k0 - sg * lerp(3, h0, u / n), k0 - sg * lerp(3, h0, (u + 1) / n), k1 - sg * lerp(3, h1, u / n), k1 - sg * lerp(3, h1, (u + 1) / n), ZA - .02, ff ? 6 : 2, null); cara(E, s0, s1, k0 - sg * h0, k1 - sg * h1, -.4, ZA - (h0 > 3 ? .02 : 0), GRIS); }
      const v = E === AS ? vano(sc) : null, p = E.pt(sc, m), junto = E === AS ? v && v.w < HUECO : en(p[0], p[1] - 1.5, 0) === 3; if (junto || abierto(x) || dBoca(I + 'm', sc) < 0) continue;
      cara(E, s0, s1, m, m, ZC - .03, ZA, GRIS); cinta(E, 'con', s0, s1, m, m + sg * .2, m, m + sg * .2, ZA, 3, GRIS); cara(E, s0, s1, m + sg * .2, m + sg * .2, -.4, ZA, GRIS); }
    /* pintura: amarilla junto al separador, blanca junto al bordillo, trazos entre carriles, pares y cebras */
    const paro = s => { const x = E.at(s)[0]; return cebra(E, x, 1.3) || abierto(x); };
    for (let s = 1; s < E.L - 2; s += 2) { if (paro(s) || paro(s + 2)) continue; pinta(E, s, s + 2, m - sg * .3, m - sg * .42, AMA); pinta(E, s, s + 2, d - sg * .34, d - sg * .44, BLA); }
    for (let s = 6; s < E.L - 6; s += 8.5) { if (paro(s) || paro(s + 3)) continue; const n = carriles(E, s); for (let c = 1; c < n; c++) { const o = u => lerp(K(E, u), d, c / n); pinta(E, s, s + 3, u => o(u) - .06, u => o(u) + .06, BLA); } }
    for (const [x, q, az] of CEBRAS) { if (!q.includes(I.toLowerCase())) continue; const s = E.sx(x), a = Math.min(K(E, s), m), b = Math.max(K(E, s), m); for (let o = a + .25, k = 0; o < b - .4; o += .55, k++) if (!(k & 1)) pinta(E, s - 1.7, s + 1.7, o, o + .55, BLA); else if (az) pinta(E, s - 1.7, s + 1.7, o, o + .55, AZU); }
    for (const [x, q] of SEMAF) if (q === I.toLowerCase()) { const s = E.sx(x); pinta(E, s - .2, s + .2, u => K(E, u) + sg * .3, d - sg * .3, BLA); }
    /* bordillo amarillo por bloques, cortado en los cruces */
    for (let s = 1.5; s < E.L - 3; s += 2.45) { if (paro(s) || paro(s + 2.1) || dBoca(I + 'm', s + 1) < 0) continue; const pa = E.pt(s, d), pb = E.pt(s + 2.15, d), dx = pb[0] - pa[0], dy = pb[1] - pa[1], l = Math.hypot(dx, dy), fr = F(pa, [dx / l, dy / l]), z = Math.min(gz(pa[0], pa[1]), gz(pb[0], pb[1])) + ZC - .02, v = .82 + R() * .2, c = R() < .12 ? rgb('#8b8778') : [AMA[0] * v, AMA[1] * v, AMA[2] * v], B = BL(pa); for (const o of [-1, 1]) B.quad(enF(fr, 0, o * .17, z), enF(fr, l, o * .17, z), enF(fr, l - .06, o * .11, z + .21), enF(fr, .06, o * .11, z + .21), null, c); B.quad(enF(fr, .06, -.11, z + .21), enF(fr, .06, .11, z + .21), enF(fr, l - .06, .11, z + .21), enF(fr, l - .06, -.11, z + .21), null, c); }
    /* SOLO BUS (en el carril del Megabús) y flechas (en los mixtos) */
    const calco = (s, o, w, l, u0, u1) => { const q = E.at(s), p = E.pt(s, o), tx = q[2] * sg, ty = q[3] * sg, e = (a, b) => at3([p[0] + tx * a + ty * b, p[1] + ty * a - tx * b], ZC + .02); bz('calco', p[0]).quad(e(-l / 2, -w / 2), e(-l / 2, w / 2), e(l / 2, w / 2), e(l / 2, -w / 2), [u0, 0, u1, 0, u1, 1, u0, 1]); };
    for (const [k, x, t] of LETRAS) { if (k !== I) continue; const s = E.sx(x); if (t === 'bus') calco(s, sg * DB, 2.3, 7, 0, .5); else { const n = carriles(E, s); for (let c = 0; c < n; c++) calco(s, lerp(K(E, s), d, (c + .5) / n), 1.5, 4.4, .5, 1); } }
  }
  /* ── 2. separador: prado entre sardineles, losa junto a las estaciones y asfalto en los cruces ── */
  { let pv = null, tp = ''; const cierra = (v, c) => bz('con', v.p[0]).quad(at3(v.p, 0), at3(v.q, 0), at3(v.q, ZM), at3(v.p, ZM), null, c), SS = []; for (let s = 0; s < AS.L; s += 2) SS.push(s); SS.push(AS.L); for (const a of ABIERTO) for (const x of a) if (x > XW && x < XE) SS.push(AS.sx(x)); SS.sort((a, b) => a - b);
    let sp = 0; for (const s of SS) { if (pv && s - sp < .05) continue; const v = vano(s); if (!v || v.w > HUECO || v.w < .3) { if (pv && tp && tp !== 'asf') cierra(pv, GRIS); pv = null; tp = ''; continue; } const xm = pv ? (pv.p[0] + v.p[0]) / 2 : v.p[0], t = abierto(xm) ? 'asf' : duro(xm) || enEst(v.p[0], v.p[1], 0) ? 'ado' : 'pas';
      if (pv) { if (tp && t !== tp && (t === 'asf' || tp === 'asf')) cierra(pv, AMA); const uv = (a, b, k) => [0, a / k, 0, b / k, v.w / k, b / k, pv.w / k, a / k];
        if (t === 'asf') bz('asf', xm).quad(at3(pv.p, ZC - .004), at3(v.p, ZC - .004), at3(v.q, ZC - .004), at3(pv.q, ZC - .004), uv(sp, s, 12));
        else { const de = (a, b, w) => { const f = Math.min(.45, .2 / Math.max(.3, w)); return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; }, i0 = de(pv.p, pv.q, pv.w), i1 = de(v.p, v.q, v.w), j0 = de(pv.q, pv.p, pv.w), j1 = de(v.q, v.p, v.w), C = bz('con', xm);
          C.quad(at3(pv.p, ZC - .03), at3(v.p, ZC - .03), at3(v.p, ZM), at3(pv.p, ZM), null, GRIS); C.quad(at3(v.q, ZC - .03), at3(pv.q, ZC - .03), at3(pv.q, ZM), at3(v.q, ZM), null, GRIS); C.quad(at3(pv.p, ZM), at3(v.p, ZM), at3(i1, ZM), at3(i0, ZM), null, GRIS); C.quad(at3(j0, ZM), at3(j1, ZM), at3(v.q, ZM), at3(pv.q, ZM), null, GRIS); bz(t, xm).quad(at3(i0, ZM - .03), at3(i1, ZM - .03), at3(j1, ZM - .03), at3(j0, ZM - .03), uv(sp, s, t === 'pas' ? 5 : 2)); } }
      tp = t; pv = v; sp = s; } }

  /* ── 3. fachadas: se apuntan por tramos y se pintan al acercarse ── */
  const T = new Map(), pon = (x, q) => { const k = Math.floor(x / TROZO); (T.get(k) || T.set(k, []).get(k)).push(q); };
  const relieve = (a, b, z, o, bk) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), fr = F(a, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]), Q = BL(a); for (const q of o.d3 || []) { const t = q[0];
    if (t === 'caja') caja(Q, fr, q[1] * l, q[2] * l, q[7] ? .02 : .1, q[5], z + q[3], z + q[4], rgb(q[6]));
    else if (t === 'aw') { const C = rgb(q[5]), u0 = q[1] * l, u1 = q[2] * l, y = z + q[3], c = C.map(v => v * .8); Q.quad(enF(fr, u0, .1, y + .45), enF(fr, u0, q[4], y), enF(fr, u1, q[4], y), enF(fr, u1, .1, y + .45), null, C); Q.quad(enF(fr, u0, .1, y + .38), enF(fr, u1, .1, y + .38), enF(fr, u1, q[4], y - .07), enF(fr, u0, q[4], y - .07), null, c); Q.quad(enF(fr, u0, q[4], y - .16), enF(fr, u1, q[4], y - .16), enF(fr, u1, q[4], y + .02), enF(fr, u0, q[4], y + .02), null, C); for (const [u, k] of [[u0, 1], [u1, 0]]) { const A = enF(fr, u, .1, y + .42), D = enF(fr, u, q[4], y - .05), e = enF(fr, u, .1, y - .1); if (k) Q.tri(A, e, D, null, c); else Q.tri(A, D, e, null, c); } if (q[4] > 2.2) for (let u = u0 + .1, n = Math.max(1, Math.round((u1 - u0) / 4)), k = 0; k <= n; k++) { const p = enF(fr, u + (u1 - u0 - .2) * k / n, q[4] - .12, z); tubo(Q, p[0], p[1], z - .3, y, .05, .05, [.62, .62, .6], 6); } }
    else if (t === 'bl') { const [, x0, x1, y, hh, out, col, ti, filo] = q, u0 = x0 * l, u1 = x1 * l, C = rgb(col); if (ti === 'curvo') { const n = 6, P = k => { const f = k / n; return [lerp(u0, u1, f), out * (.45 + .55 * Math.sin(f * Math.PI))]; }; for (let k = 0; k < n; k++) { const [a0, o0] = P(k), [a1, o1] = P(k + 1), y0 = z + y - .25, y1 = z + y + hh; Q.quad(enF(fr, a0, o0, y0), enF(fr, a1, o1, y0), enF(fr, a1, o1, y1), enF(fr, a0, o0, y1), null, C); Q.quad(enF(fr, a0, .1, y0 + .25), enF(fr, a0, o0, y0 + .25), enF(fr, a1, o1, y0 + .25), enF(fr, a1, .1, y0 + .25), null, C); Q.quad(enF(fr, a0, .1, y0), enF(fr, a1, .1, y0), enF(fr, a1, o1, y0), enF(fr, a0, o0, y0), null, filo ? rgb(filo) : C); barra(Q, enF(fr, a0, o0, y1 + .4), enF(fr, a1, o1, y1 + .4), .03, NEG); barra(Q, enF(fr, a0, o0, y1), enF(fr, a0, o0, y1 + .4), .02, NEG); } } else { caja(Q, fr, u0, u1, .1, out, z + y - .16, z + y, C); if (ti === 'muro') { caja(Q, fr, u0, u1, out - .12, out, z + y, z + y + hh, C); for (const u of [u0, u1 - .12]) caja(Q, fr, u, u + .12, .1, out, z + y, z + y + hh, C); } else { for (let u = u0; u < u1; u += .16) barra(Q, enF(fr, u, out - .04, z + y), enF(fr, u, out - .04, z + y + hh), .012, NEG); barra(Q, enF(fr, u0, out - .04, z + y + hh), enF(fr, u1, out - .04, z + y + hh), .03, NEG); } } }
    else if (t === 'tj') { const C = rgb('#a5573a'), D = rgb('#6e3a28'), u0 = q[1] * l - .3, u1 = q[2] * l + .3, a = z + q[3], b = z + q[4]; Q.quad(enF(fr, u0, .7, a), enF(fr, u1, .7, a), enF(fr, u1, -2, b), enF(fr, u0, -2, b), null, C); Q.quad(enF(fr, u0, -2, b - .1), enF(fr, u1, -2, b - .1), enF(fr, u1, .7, a - .1), enF(fr, u0, .7, a - .1), null, D); for (let u = u0; u < u1; u += .42) barra(Q, enF(fr, u, .7, a + .03), enF(fr, u, -2, b + .03), .05, D); }
    else if (t === 'pua') for (let u = 0; u < l; u += .35) { const c = enF(fr, u, 0, z + q[3] + .25); for (let k = 0; k < 6; k++) { const a0 = k * 1.047, a1 = a0 + 1.047; barra(Q, [c[0] + fr.nx * Math.cos(a0) * .25, c[1] + fr.ny * Math.cos(a0) * .25, c[2] + Math.sin(a0) * .25], [c[0] + fr.nx * Math.cos(a1) * .25 + fr.tx * .06, c[1] + fr.ny * Math.cos(a1) * .25 + fr.ty * .06, c[2] + Math.sin(a1) * .25], .01, ACERO); } }
  } };
  for (const f of A3O.fac) for (const m of f.m) { const off = .14, h = W.bZ1[f.b] - f.z, zp = Math.min(gz(m.a[0], m.a[1]), gz(m.b[0], m.b[1])); if (h < 1.5) continue; let o = f.o, main = m.main || (o.dos && m.l > 3);
    if (o.P) { const mx = (m.a[0] + m.b[0]) / 2, my = (m.a[1] + m.b[1]) / 2; let q = null, d = 1e9; for (const p of o.P) { const e = Math.hypot(p[0] - mx, p[1] - my); if (e < d) { d = e; q = p; } } const largo = m.l > (o.muro ? 1 : 2.6); o = Object.assign({ w: o.w }, largo ? q[2] : { H: o.muro ? [['blo', 0, 1, 0, h, o.w]] : [['lam', 0, 1, 4, h, '#c9ad5c']] }); main = true; }
    pon(f.x, { p0: [m.a[0] + m.nx * off, m.a[1] + m.ny * off], p1: [m.b[0] + m.nx * off, m.b[1] + m.ny * off], z0: f.z, z1: W.bZ1[f.b], w: m.l, h, below: Math.max(.6, f.z - zp + .4), k: main ? 1 : .6, paint: fachada(o, main) }); if (main) relieve(m.a, m.b, f.z, o); }
  const cartel = (p, d, w, z, h, paint, k) => pon(p[0], { p0: [p[0] - d[0] * w / 2, p[1] - d[1] * w / 2], p1: [p[0] + d[0] * w / 2, p[1] + d[1] * w / 2], z0: z, z1: z + h, w, h, below: 0, paint, k: k || 1.6 });
  piezas({ BL, F, bz, cartel, pon, relieve, at3, GRIS, AMA, NEG, ACERO, R });
  mobiliario({ g, M, BL, F, bz, NEG, ACERO, VERDE });

  /* ── 4. carros, motos y buses quietos ── */
  let nc = 0; const pone = (p, d, z, o) => { if (enEstacion(p[0], p[1])) return; poner(p, d, z + .05, o); nc++; };
  if (!SOLO) for (const E of EJES) { const n = carriles(E, E.L / 2); for (let c = 0; c < n; c++) for (let s = 8 + R() * 14; s < E.L - 6; s += (R() < .35 ? 6.8 : 12 + R() * 38)) { const x = E.at(s)[0]; if (cebra(E, x, 3) || abierto(x - 3) || abierto(x + 3)) continue; const q = E.at(s), nn = carriles(E, s); if (c >= nn) continue; const p = E.pt(s, lerp(K(E, s), Dv(E), (c + .5) / nn)); pone(p, [q[2] * E.sg, q[3] * E.sg], gz(p[0], p[1]) + ZC, { taxi: R() < .16 }); } }
  if (!SOLO) for (const E of EJES) for (let s = 6; s < E.L - 6; s += 2.75) { const [h, f] = hondo(E, s), k = id(E) + 'k'; if (!f || h < 8.4 || dBoca(k, s) < 2.6 || enOtra(...E.pt(s, K(E, s) - E.sg * (h - 3)))) continue; const o = K(E, s) - E.sg * (h - 3.2), q = E.at(s), p = E.pt(s, o), n = [q[3] * E.sg, -q[2] * E.sg], a = E.pt(s - 1.37, K(E, s) - E.sg * (h - .9)), b = E.pt(s - 1.37, K(E, s) - E.sg * (h - 5.4)), w = [q[2] * .1, q[3] * .1]; bz('pint', a[0]).quad(at3(a, ZA), at3(b, ZA), at3([b[0] + w[0], b[1] + w[1]], ZA), at3([a[0] + w[0], a[1] + w[1]], ZA), null, BLA); if (R() < .42 && !A3O.jardin.some(j => Math.hypot(j[0] - p[0], j[1] - p[1]) < 2.8)) pone(p, n, gz(p[0], p[1]) + ZA); else if (R() < .3) for (const u of [-.7, .2, 1.1]) { const m = E.pt(s + u, o - E.sg * 1.4); moto(BL(m), F(m, n), gz(m[0], m[1]) + ZA, ['#b3261e', '#1b1c1e', '#2b4f9a', '#c9cbcc'][(R() * 4) | 0]); } }
  for (const [k, x, o] of QUIETOS) { if (x < XW + 3) continue; const E = k === 'S' ? AS : AN, s = E.sx(x), p = E.pt(s, K(E, s) - E.sg * o), q = E.at(s); if (!A3O.jardin.some(j => Math.hypot(j[0] - p[0], j[1] - p[1]) < 2.2)) pone(p, [q[3] * E.sg, -q[2] * E.sg], gz(p[0], p[1]) + ZA - .06); }
  A3O.quietos = BUSES.map(([k, x, dest]) => { const E = k === 'S' ? AS : AN, s = E.sx(x); return parqueado(d => E.pt(s + d * E.sg, E.sg * DB), (a, b) => gz(a, b) + ZC + .02, { destino: dest }); });
  if (A3O.quietos.length) { const L = A3O.quietos, pv = A30.buses; A30.buses = { get visible() { return pv ? pv.visible : L[0].visible; }, set visible(v) { if (pv) pv.visible = v; for (const b of L) b.visible = v; } }; }
  A3O.carros = nc;

  /* ── 5. a la escena ── */
  for (const [k, b] of Z) { const mt = k.split('|')[0], m = b.mesh(M[mt], mt === 'obj', mt === 'obj' || mt === 'luz' || mt === 'cielo' ? 0 : mt === 'pint' ? 4 : mt === 'calco' ? 5 : 2); if (!m) continue; m.name = 'avenida30o-' + mt; if (LEJOS[mt]) m.userData.lejos = LEJOS[mt]; m.geometry.computeBoundingSphere(); A3O.tri += m.geometry.index.count / 3; g.add(m); }
  for (const [k, Q] of T) { let x = 0, y = 0; for (const q of Q) { x += q.p0[0]; y += q.p0[1]; } A3O.trozos.push({ k, Q, x: x / Q.length, y: y / Q.length, mesh: null }); }
  A3O.fachadas = A3O.trozos.reduce((s, t) => s + t.Q.length, 0);
  G.scene.add(g); A3O.group = g; A3O.ready = true;
}
/* Durante la carga: se pintan todos los tramos y cada uno pasa enseguida a gfx/lienzos.js, que lo guarda comprimido y lo sube por tiras al acercarse.
   Pintarlos al andar congelaba el juego: una sola fachada puede costar más que un cuadro entero, y el tramo terminado subía de golpe. */
async function pintaAvenidaOeste(cede, guarda) {
  if (!A3O.ready) return; let t0 = performance.now();
  for (const t of A3O.trozos) { const E = atlasPorPartes(t.Q, 4096, 2048); let r; while (!(r = E.next()).done) if (performance.now() - t0 > 40) { await cede(); t0 = performance.now(); }
    const A = r.value; A.mesh.name = 'avenida30o-fachadas'; A.mesh.userData.lejos = 900; A.mesh.updateMatrixWorld(); TRK.nightMats = (TRK.nightMats || []).concat([A.mat]); t.mesh = A.mesh; t.mat = A.mat; t.escala = A.scale; A3O.group.add(A.mesh); await guarda(); }
  A3O.pintado = true;
}
/* Lo de abajo solo trabaja si el navegador no puede guardar los dibujos comprimidos: cada tanto escoge el tramo de fachadas más cercano que falte y suelta el que ya quedó lejos; lo que se está pintando gasta unos pocos milisegundos por cuadro */
let cuenta = 0, obra = null;
function pasoAvenidaOeste(cam, ya) {
  if (!A3O.ready || A3O.pintado) return;
  if (!obra) { if (!ya && ++cuenta % 12) return; let t = null, td = ya || 500;
    for (const q of A3O.trozos) { const d = Math.hypot(q.x - cam.position.x, -q.y - cam.position.z, Math.max(0, cam.position.y - gz(q.x, q.y))) - TROZO / 2; if (q.mesh) { if (d > 720 && !ya) { A3O.group.remove(q.mesh); q.mesh.geometry.dispose(); q.mat.map.dispose(); q.mat.emissiveMap.dispose(); q.mat.dispose(); TRK.nightMats = TRK.nightMats.filter(m => m !== q.mat); q.mesh = q.mat = null; } } else if (d < td) { td = d; t = q; } }
    if (!t) return; obra = { t, G: atlasPorPartes(t.Q, 4096, 2048), ms: 0, n: 0 }; }
  const t0 = performance.now(), { t, G: E } = obra; let r; do r = E.next(); while (!r.done && (ya || performance.now() - t0 < A3O.ms)); obra.ms += performance.now() - t0; obra.n++; if (!r.done) return;
  const A = r.value; A.mesh.name = 'avenida30o-fachadas'; A.mesh.updateMatrixWorld(); A.mat.emissiveIntensity = A.mat.userData.night * (G.night || 0); TRK.nightMats = (TRK.nightMats || []).concat([A.mat]); for (const x of [A.mat.map, A.mat.emissiveMap]) { const cv = x.image; x.onUpdate = () => { x.onUpdate = null; cv.width = cv.height = 1; }; }   /* ya en la tarjeta, el lienzo sobra: son 40 MB por tramo */
  t.mesh = A.mesh; t.mat = A.mat; t.escala = A.scale; A3O.group.add(A.mesh); t.ms = Math.round(obra.ms); t.cuadros = obra.n; obra = null;
}

/* ───────── postes, cables, luminarias, semáforos y tapas ───────── */
function mobiliario(X) {
  const { g, M, BL, F, bz, NEG, ACERO, VERDE } = X, luces = [];
  const brazo = (p, z, d, h, r, c) => { const a = [p[0], p[1], z + h], b = [p[0] + d[0] * r, p[1] + d[1] * r, z + h + .55]; barra(BL(p), a, b, .045, c); const f = F([b[0], b[1]], d); caja(BL(p), f, -.15, .65, -.16, .16, b[2] - .03, b[2] + .09, c); bz('luz', p[0]).quad(enF(f, -.05, -.12, b[2] - .04), enF(f, .55, -.12, b[2] - .04), enF(f, .55, .12, b[2] - .04), enF(f, -.05, .12, b[2] - .04)); luces.push([p[0] + d[0] * (r + 1.6), p[1] + d[1] * (r + 1.6)]); };
  const lejosArbol = p => !A3O.jardin.some(j => Math.hypot(j[0] - p[0], j[1] - p[1]) < 1.6);
  for (let s = 14; s < AS.L; s += 31) { let v = null, u = s; for (; u < s + 9; u += 1) { v = vano(u); if (v && v.w > 1 && v.w < HUECO && !abierto(v.p[0]) && !enEst(v.p[0], v.p[1], 0) && !CEBRAS.some(c => Math.abs(c[0] - v.p[0]) < 4) && lejosArbol([(v.p[0] + v.q[0]) / 2, (v.p[1] + v.q[1]) / 2])) break; v = null; } if (!v) continue;
    const p = [(v.p[0] + v.q[0]) / 2, (v.p[1] + v.q[1]) / 2], z = gz(p[0], p[1]) + ZM - .05, q = AS.at(u), n = [-q[3], q[2]]; tubo(BL(p), p[0], p[1], z - .3, z + 9.2, .15, .08, VERDE, 8); brazo(p, z, n, 9, 2.1, VERDE); brazo(p, z, [-n[0], -n[1]], 9, 2.1, VERDE); }
  /* postes de la red con sus cables: [costado, x0, x1, metros desde el sardinel] */
  const W3 = [], linea = (E, k, xa, xb, o) => { let a = null; for (let s = E.sx(xa); s <= E.sx(xb); s += 34) { let u = s; while ((dBoca(k, u) < 1.2 || enCasa(...E.pt(u, K(E, u) - E.sg * o))) && u < s + 14) u += 1; const p = E.pt(u, K(E, u) - E.sg * o), z = gz(p[0], p[1]) + ZA, q = E.at(u), n = [-q[3], q[2]], B = BL(p); tubo(B, p[0], p[1], z - .4, z + 10.4, .17, .11, [.55, .53, .49], 8); caja(B, F(p, n), -1, 1, -.05, .05, z + 9.7, z + 9.82, [.42, .4, .36]); caja(B, F(p, n), -.7, .7, -.05, .05, z + 8.6, z + 8.7, [.42, .4, .36]); if ((u | 0) % 3 === 0) tubo(B, p[0] + n[0] * .42, p[1] + n[1] * .42, z + 7.4, z + 8.2, .24, .24, [.5, .52, .54], 8);
    if (a) for (const [of, h] of [[-.95, 9.9], [0, 9.9], [.95, 9.9], [-.6, 8.75], [.6, 8.75], [.1, 7.1], [.2, 6.9], [.15, 6.6]]) for (let i = 0; i < 6; i++) for (const f of [i / 6, (i + 1) / 6]) W3.push(lerp(a.p[0] + a.n[0] * of, p[0] + n[0] * of, f), lerp(a.z, z, f) + h - 1.3 * 4 * f * (1 - f) * (h < 8 ? 1.15 : .8), -lerp(a.p[1] + a.n[1] * of, p[1] + n[1] * of, f)); a = { p, z, n }; } };
  for (const [k, xa, xb, o] of CABLES) linea(k === 'S' ? AS : AN, k + 'k', xa, xb, o);
  if (W3.length) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(W3, 3)); ge.computeBoundingSphere(); const l = hilos(ge, PROPS.mWire); l.matrixAutoUpdate = false; g.add(l); }
  /* semáforos: poste en el sardinel de fuera y ménsula sobre los carriles; miran a quien viene */
  for (const [x, q0] of SEMAF) { const E = q0 === 's' ? AS : AN, s = E.sx(x), o0 = K(E, s) - E.sg * .7, o1 = lerp(K(E, s), Dv(E), .8), p = E.pt(s, o0), e = E.pt(s, o1), q = E.at(s), z = gz(p[0], p[1]) + ZA, d = [-q[2] * E.sg, -q[3] * E.sg], B = BL(p); tubo(B, p[0], p[1], z - .3, z + 6.1, .12, .09, ACERO, 8); barra(B, [p[0], p[1], z + 5.9], [e[0], e[1], z + 6.1], .06, ACERO); barra(B, [p[0], p[1], z + 5.3], [e[0], e[1], z + 5.95], .035, ACERO);
    for (const [c, h] of [[E.pt(s, lerp(o0, o1, .55)), 5], [e, 5.05], [E.pt(s, o0 + E.sg * .25), 2.5]]) { const f = F(c, d); caja(B, f, -.13, .13, -.18, .18, z + h, z + h + 1, NEG); const l = enF(f, .145, 0, 0); caraSem(l[0], l[1], [z + h + .8, z + h + .49, z + h + .18], d[0], d[1]); } }
  /* de noche, el charco de luz de cada farola */
  if (luces.length) { const mP = A30.charco; if (!mP) return; const B = new Buf(); for (const [x, y] of luces) { const r = 9, p = (a, b) => [x + a * r, y + b * r, gz(x + a * r, y + b * r) + ZA + .05], n = 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i / n * 2 - 1, b = j / n * 2 - 1, e = 2 / n; B.quad(p(a, b), p(a + e, b), p(a + e, b + e), p(a, b + e), [i / n, j / n, (i + 1) / n, j / n, (i + 1) / n, (j + 1) / n, i / n, (j + 1) / n]); } } const m = B.mesh(mP, false, 9); m.receiveShadow = false; m.name = 'avenida30o-luz'; g.add(m); }
  A3O.luces = luces.length;
}

/* ───────── marquesinas de las bombas, tótems, cuerpos que faltan en el mapa, muros y rejas, arcos y cubiertas ───────── */
const CLASE = {
  terpel: (q, w, h) => { q.f(0, 0, w, h, '#e9e8e4'); q.f(0, 0, .34, h, '#c8302a'); q.f(0, 0, w, .5, '#c8302a'); q.el(w / 2 + .15, h - 1.25, .62, .62, '#c8302a'); q.el(w / 2 + .24, h - 1.15, .4, .4, '#f0b62a'); q.t('terpel', w / 2 + .15, h - 2.3, .4, '#c8302a', { mw: 1.5, lit: '#ff6a5a' }); q.f(.45, h - 3.5, w - .6, .75, '#2a5fb0'); q.t('gazel', w / 2 + .15, h - 3.13, .4, '#ffffff', { mw: 1.3, lit: '#ffffff' }); for (const [y, t] of [[h - 4.4, '15.690'], [h - 5.2, '9.110']]) { q.f(.45, y, w - .6, .7, '#1d2226'); q.t(t, w / 2 + .15, y + .35, .36, '#f4f4f2', { lit: '#ffffff', mw: 1.4 }); } q.f(.45, .8, w - .6, .6, '#f4f4f2'); q.t('Mobil 1', w / 2 + .15, 1.1, .34, '#2a4f9a', { mw: 1.3 }); },
  primax: (q, w, h) => { q.f(0, 0, w, h, '#efeeea'); q.f(0, h * .42, w, h * .4, '#e2692f'); q.poly([[.2, h - 1.2], [w - .5, h - .3], [w - .2, h - .8], [.6, h - 1.5]], '#e2692f'); q.t('PRIMAX', w / 2, h * .72, .42, '#ffffff', { mw: w * .85, lit: '#ffe9d8' }); for (const [y, t] of [[h * .6, '15.690'], [h * .52, '10.390'], [h * .44, '12.150']]) q.t(t, w * .55, y, .36, '#ffffff', { lit: '#ffffff', mw: w * .7 }); q.t('Mobil Super', w / 2, h * .28, .26, '#2a4f9a', { mw: w * .8 }); },
};
function piezas(X) {
  const { BL, F, bz, cartel, pon, relieve, at3, GRIS, AMA, NEG, ACERO, R } = X;
  for (const { P, o } of A3O.marq) { const c = centro(P), z = gz(c[0], c[1]) + .15, zt = z + o.tz, V = P.map(p => new THREE.Vector2(p[0], p[1])), T = THREE.ShapeUtils.triangulateShape(V, []), B = BL(c), C = bz('cielo', c[0]), n = P.length, al = 1.15, piso = P.map(p => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + (p[0] - c[0]) / d * 1.4, p[1] + (p[1] - c[1]) / d * 1.4]; }); let ar = 0; for (let k = 0; k < n; k++) { const q = P[(k + 1) % n]; ar += P[k][0] * q[1] - q[0] * P[k][1]; }
    drape(bz('losa', c[0]), piso, [], ZA - .1, (x, y) => [x / 6, y / 6], 4, gz); for (const f of T) { B.tri(...f.map(i => [P[i][0], P[i][1], zt + al]), null, rgb('#9fa3a4')); C.tri(...f.map(i => [P[i][0], P[i][1], zt])); }
    for (let k = 0; k < n; k++) { let a = P[k], b = P[(k + 1) % n]; if (ar < 0) [a, b] = [b, a]; const q = (z0, z1, cc) => B.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], null, rgb(cc)); q(zt, zt + al * .42, o.banda); q(zt + al * .42, zt + al, o.col); const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; if (l > 6) cartel([(a[0] + b[0]) / 2 + d[1] * .06, (a[1] + b[1]) / 2 - d[0] * .06], d, 4.6, zt + .05, al - .1, (e, w, h) => { e.f(0, 0, w, h, o.bm); e.t(o.marca, w * .55, h / 2, .55, o.fm, { mw: w * .75, wt: '900', lit: o.fm }); }); }
    for (const p of o.pilares || []) { const zp = gz(p[0], p[1]); tubo(B, p[0], p[1], zp - .3, zt, .22, .22, rgb(o.cc), 8); }
    for (const p of o.islas) { const zp = gz(p[0], p[1]) + ZA - .1, f = F(p, o.dir); caja(B, f, -2.8, 2.8, -.65, .65, zp - .2, zp + .18, GRIS); caja(B, f, -2.82, 2.82, -.67, .67, zp + .1, zp + .16, AMA); for (const u of [-2.1, 2.1]) caja(B, f, u - .28, u + .28, -.28, .28, zp, zt, rgb(o.cc)); for (const u of [-1, 1]) { caja(B, f, u - .42, u + .42, -.3, .3, zp + .18, zp + 2, rgb(o.pis)); caja(B, f, u - .34, u + .34, -.32, .32, zp + 1.15, zp + 1.75, rgb('#1c1f22')); caja(B, f, u - .3, u + .3, -.31, .31, zp + .3, zp + 1, rgb('#d9dbd9')); }
      for (const sd of [1, -1]) if (R() < .62) { const q = [p[0] + f.nx * 2.3 * sd, p[1] + f.ny * 2.3 * sd]; if (!enCasa(q[0], q[1])) poner(q, [o.dir[0] * sd, o.dir[1] * sd], gz(q[0], q[1]) + ZA - .1, { taxi: R() < .4 }); } } }
  for (const [k, x, o, t] of TOTEMS) { const E = k === 'S' ? AS : AN, s = E.sx(x), p = E.pt(s, K(E, s) - E.sg * o), q = E.at(s), n = [q[3], -q[2]], z = gz(p[0], p[1]) + ZA, w = 2.1, h = t === 'primax' ? 8 : 7.4; caja(BL(p), F(p, n), -w / 2, w / 2, -.24, .24, z - .3, z + h, rgb('#dfdedb')); for (const g of [1, -1]) { const d = [n[0] * g, n[1] * g]; cartel([p[0] + d[1] * .26, p[1] - d[0] * .26], d, w, z, h, CLASE[t]); } }
  for (const V of VOLUMEN) { let [ax, ay, bx, by, fo, z0, z1, o] = V; if (typeof ax === 'string') { const E = ax === 'S' ? AS : AN, p = x => { const s = E.sx(x); return E.pt(s, K(E, s) - E.sg * V[3]); }; if (Math.min(V[1], V[2]) < XW + 3) continue; [ax, ay] = p(V[1]); [bx, by] = p(V[2]); [fo, z0, z1, o] = V.slice(4); } const l = Math.hypot(bx - ax, by - ay), d = [(bx - ax) / l, (by - ay) / l], f = F([ax, ay], d), z = gz((ax + bx) / 2, (ay + by) / 2) + ZA, C = rgb(o.w); caja(BL(f.a), f, 0, l, -fo, 0, z + z0, z + z1, C); const Q = [[enF(f, 0, .06, 0), enF(f, l, .06, 0), l, 1], [enF(f, -.06, -fo, 0), enF(f, -.06, 0, 0), fo, 0], [enF(f, l + .06, 0, 0), enF(f, l + .06, -fo, 0), fo, 0]]; for (const [a, b, w, m] of Q) pon(ax, { p0: a.slice(0, 2), p1: b.slice(0, 2), z0: z + z0, z1: z + z1, w, h: z1 - z0, below: .01, k: m ? 1 : .5, paint: fachada(o, !!m) }); relieve([ax, ay], [bx, by], z + z0, o); }
  const TAPIAS = LINDES.flatMap(q => { if (q[5] !== 'fachada2' && q[5] !== 'fachada2n') return [q]; const lona = q[5] === 'fachada2n'; const n = Math.ceil(Math.abs(q[2] - q[1]) / 22), L = []; for (let i = 0; i < n; i++) L.push([q[0], lerp(q[1], q[2], i / n), lerp(q[1], q[2], (i + 1) / n), q[3], q[4], 'fachada', q[6], lona ? { w: q[6], H: [['lam', 0, 1, 0, q[4], q[6], { p: .6 }], ['mur', 0, 1, q[4] - .25, q[4], '#3f7a4a', { liso: 1 }]] } : { w: q[6], m: 'lad', H: [...[0, .333, .666].map(x => ['mur', x, x + .016, 0, q[4], '#b9b6ac', { liso: 1 }]), ...(i % 4 === 2 ? [['gra', .4, .62, .3, 1.8]] : []), ['mur', 0, 1, q[4] - .14, q[4], '#b9b6ac', { liso: 1 }]] }]); return L; });
  for (const [k, xa, xb, o, h, t, col, fi] of TAPIAS) { if (Math.min(xa, xb) < XW + 3) continue; const E = k === 'S' ? AS : AN, sa = E.sx(xa), sb = E.sx(xb), L = Math.abs(sb - sa), n = Math.max(1, Math.round(L / 2.5)), P = []; for (let i = 0; i <= n; i++) { const s = lerp(sa, sb, i / n); P.push(E.pt(s, K(E, s) - E.sg * o)); }
    if (t === 'fachada') { const a = P[0], b = P[n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], f = F(a, d), z = gz((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) + ZA - .1; caja(BL(a), f, 0, l, -.2, 0, z - .8, z + h, rgb(col)); pon(a[0], { p0: enF(f, 0, .05, 0).slice(0, 2), p1: enF(f, l, .05, 0).slice(0, 2), z0: z, z1: z + h, w: l, h, below: .7, paint: fachada(fi, true) }); continue; }
    for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = F(a, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]), z = Math.min(gz(a[0], a[1]), gz(b[0], b[1])) + ZA - .05, B = BL(a), C = rgb(col); if (t === 'malla' || t === 'poste') { const Mt = rgb('#9aa09c'); tubo(B, a[0], a[1], z - .4, z + h, .08, .07, C, 6); barra(B, enF(f, 0, 0, z + h), enF(f, .18, .32, z + h + .4), .05, C); for (const y of [.12, h * .5, h - .06]) barra(B, enF(f, 0, 0, z + y), enF(f, l, 0, z + y), .014, Mt); for (let u = 0; u < l; u += .3) { const e = Math.min(l, u + .3); barra(B, enF(f, u, 0, z + .1), enF(f, e, 0, z + h - .06), .007, Mt); barra(B, enF(f, e, 0, z + .1), enF(f, u, 0, z + h - .06), .007, Mt); } for (const y of [.12, .3]) barra(B, enF(f, .08 + y * .4, .1 + y * .7, z + h + y), enF(f, l + .08 + y * .4, .1 + y * .7, z + h + y), .012, Mt); if (fi) caja(B, f, 0, l, -.14, .14, z - .5, z + fi[0], rgb(fi[1])); } else if (t === 'baranda') { for (const u of [0, l * .5]) { const q = enF(f, u, 0, 0); tubo(B, q[0], q[1], z - .2, z + h, .04, .04, C, 6); } for (const y of [h * .3, h * .65, h]) barra(B, enF(f, 0, 0, z + y), enF(f, l, 0, z + y), y === h ? .045 : .028, C); } else if (t === 'balaustre') { caja(B, f, 0, l, -.12, .12, z - .5, z + .95, C.map(v => v * .72)); caja(B, f, 0, l, -.14, .14, z + h - .16, z + h, C); for (let u = .16; u < l; u += .32) { const p = enF(f, u, 0, 0); tubo(B, p[0], p[1], z + .95, z + h - .16, .075, .055, C, 5); } } else { caja(B, f, 0, l, -.1, .1, z - .5, z + .7, C); for (let u = .1; u < l; u += .14) barra(B, enF(f, u, 0, z + .7), enF(f, u, 0, z + h), .012, NEG); for (const y of [.8, h - .1]) barra(B, enF(f, 0, 0, z + y), enF(f, l, 0, z + y), .022, NEG); } } }
  for (const [k, xa, xb, o, paso] of BOLARDOS) { const E = k === 'S' ? AS : AN; for (let s = Math.min(E.sx(xa), E.sx(xb)), e = Math.max(E.sx(xa), E.sx(xb)); s < e; s += paso || 1.8) { const p = E.pt(s, K(E, s) - E.sg * o), z = gz(p[0], p[1]) + ZA; tubo(BL(p), p[0], p[1], z - .2, z + .75, .13, .1, rgb('#c9c7bf'), 7); } }
  /* esculturas de lámina recortada: [x, y], hacia dónde camina, grueso y, por cada lámina, su color, cuánto sobresale y su contorno (metros a lo largo y de alto) */
  for (const [m, P, V] of PARCHES) bz(m, P[0][0]).quad(...P, V);   /* remiendos de calzada, con su cota */
  for (const [p, d, g, L] of PLANCHAS) { const f = F(p, d), z = gz(p[0], p[1]), B = BL(p); for (const [c, o, P] of L) { const C = rgb(c), V = P.map(q => new THREE.Vector2(q[0], q[1])), ar = THREE.ShapeUtils.area(V), Q = ar < 0 ? P.slice().reverse() : P, T = THREE.ShapeUtils.triangulateShape(Q.map(q => new THREE.Vector2(q[0], q[1])), []); for (const t of T) { B.tri(...t.map(i => enF(f, Q[i][0], o + g, z + Q[i][1])), null, C); B.tri(...[t[0], t[2], t[1]].map(i => enF(f, Q[i][0], o - g, z + Q[i][1])), null, C); } for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; B.quad(enF(f, a[0], o - g, z + a[1]), enF(f, b[0], o - g, z + b[1]), enF(f, b[0], o + g, z + b[1]), enF(f, a[0], o + g, z + a[1]), null, C.map(v => v * .7)); } } }
  /* cubiertas curvas de estación: [ax, ay, bx, by, ancho, cuántas, alto bajo, flecha]; andén debajo, columnas inclinadas y cada cubierta a distinta altura */
  for (const [ax, ay, bx, by, w, n, h0, fl] of BOVEDAS) { const l = Math.hypot(bx - ax, by - ay), f = F([ax, ay], [(bx - ax) / l, (by - ay) / l]), z = gz((ax + bx) / 2, (ay + by) / 2), B = BL([ax, ay]), C = rgb('#5d666e'), D = rgb('#8d969c'), m = 10; caja(B, f, 0, l, -w * .34, w * .34, z - 1, z + .9, rgb('#b3b0a6'));
    for (let i = 0; i < n; i++) { const u0 = l * i / n - .3, u1 = l * (i + 1) / n + .3, hh = h0 + (i & 1) * .55, P = k => { const t = k / m; return [lerp(-w / 2, w / 2, t), z + hh + Math.sin(Math.PI * (.12 + t * .72)) * fl]; }; for (let k = 0; k < m; k++) { const [o0, y0] = P(k), [o1, y1] = P(k + 1); B.quad(enF(f, u0, o1, y1), enF(f, u1, o1, y1), enF(f, u1, o0, y0), enF(f, u0, o0, y0), null, C); B.quad(enF(f, u0, o0, y0 - .12), enF(f, u1, o0, y0 - .12), enF(f, u1, o1, y1 - .12), enF(f, u0, o1, y1 - .12), null, D); for (const u of [u0, (u0 + u1) / 2, u1]) barra(B, enF(f, u, o0, y0 - .15), enF(f, u, o1, y1 - .15), .07, ACERO); }
      for (const u of [u0 + 2, u1 - 2]) for (const sd of [-1, 1]) barra(B, enF(f, u, sd * w * .16, z + .9), enF(f, u, sd * w * .34, z + hh + fl * .75), .13, ACERO); caja(B, f, u0 + .6, u1 - .6, -w * .3, -w * .3 + .1, z + .9, z + 2.6, rgb('#e6e8e8')); } }
  /* letras de colores sobre el prado, en un murete blanco */
  for (const [x, y, t, h] of LETRERO3) { const w = t.length * h * .8, z = gz(x, y) + .1, C = ['#d8382c', '#f0b62a', '#2f8f58', '#2458a8', '#8a4a94']; caja(BL([x, y]), F([x + w / 2, y], [-1, 0]), -.1, w + .1, -.35, -.02, z - .4, z + h + .15, rgb('#efeeea')); cartel([x, y], [-1, 0], w, z, h, (e, a, b) => { e.f(0, 0, a, b, '#efeeea'); [...t].forEach((c, i) => e.t(c, a * (i + .5) / t.length, b / 2, b * .92, C[i % 5], { wt: '900', lit: C[i % 5] })); }); }
  /* setos: cajones de hojas de medio metro, con altura y verde desiguales */
  for (const [k, xa, xb, o, h0, col] of SETOS) { const E = k === 'S' ? AS : AN, sa = Math.min(E.sx(xa), E.sx(xb)), sb = Math.max(E.sx(xa), E.sx(xb)); if (Math.min(xa, xb) < XW + 3) continue; for (let s = sa; s < sb; s += .5) { const p = E.pt(s, K(E, s) - E.sg * o), q = E.at(s), z = gz(p[0], p[1]) + ZA - .05, v = .8 + R() * .35, C = rgb(col || (R() < .3 ? '#6f8f3a' : '#4d7a34')).map(c => c * v), f = F(p, [q[2], q[3]]), w = .36 + R() * .1, h = (h0 || .72) * (.9 + R() * .2), B = BL(p), e = [[0, -w, 0], [.52, -w, 0], [.52, w, 0], [0, w, 0]].map(c => enF(f, ...c)), u = [[.04, -w * .72, h], [.48, -w * .72, h], [.48, w * .72, h], [.04, w * .72, h]].map(c => enF(f, ...c)); for (const c of e) c[2] = z; for (const c of u) c[2] = z + h; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.quad(e[i], e[j], u[j], u[i], null, C.map(c => c * .8)); } B.quad(u[0], u[1], u[2], u[3], null, C); } }
  /* prados con sus senderos de adoquín */
  for (const [P, , S, mt] of PRADOS) { const c = centro(P); if (c[0] < XW + 3) continue; drape(bz(mt || 'pas', c[0]), P, [], .1, (x, y) => (mt === 'asf' ? [x / 12, y / 12] : [x / 5, y / 5]), 4, gz); for (const L of S || []) for (let i = 0; i < L.length - 1; i++) { const [a, b] = [L[i], L[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * .8, (b[0] - a[0]) / l * .8]; drape(bz('ado', a[0]), [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], [], .15, (x, y) => [x / 2, y / 2], 4, gz); } }
  for (const [k, x, o, h, w, a, fi] of VALLAS) { if (x < XW + 3) continue; const E = k === 'S' ? AS : AN, s = E.sx(x), p = E.pt(s, K(E, s) - E.sg * o), q = E.at(s), d = [q[2] * .8 - q[3] * .6, q[3] * .8 + q[2] * .6], f = F(p, d), z = gz(p[0], p[1]), B = BL(p), M = rgb('#8f8a80'); tubo(B, p[0], p[1], z - .4, z + h + a * .5, .38, .32, rgb('#d3d4d0'), 10); if (fi) { caja(B, f, -w / 2, w / 2, -.3, .3, z + h, z + h + a, M); for (const g of [1, -1]) cartel([p[0] + f.nx * .33 * g, p[1] + f.ny * .33 * g], [d[0] * g, d[1] * g], w, z + h, a, fachada(fi, true)); } else for (const u of [-.6, .6]) { for (let i = 0; i <= 4; i++) barra(B, enF(f, -w / 2, u, z + h + a * i / 4), enF(f, w / 2, u, z + h + a * i / 4), .06, M); for (let i = 0; i <= 8; i++) barra(B, enF(f, -w / 2 + w * i / 8, u, z + h), enF(f, -w / 2 + w * i / 8, u, z + h + a), .05, M); if (u > 0) for (let i = 0; i <= 8; i++) for (const y of [0, a]) barra(B, enF(f, -w / 2 + w * i / 8, -.6, z + h + y), enF(f, -w / 2 + w * i / 8, .6, z + h + y), .05, M); } }
  for (const [k, x, o, c] of SOMBRILLAS) { if (x < XW + 3) continue; const E = k === 'S' ? AS : AN, s = E.sx(x), p = E.pt(s, K(E, s) - E.sg * o), z = gz(p[0], p[1]) + ZA, B = BL(p), C = rgb(c), n = 8; tubo(B, p[0], p[1], z, z + 2.3, .025, .025, ACERO, 5); for (let i = 0; i < n; i++) { const e = j => [p[0] + Math.cos(j / n * 6.2832) * 1.2, p[1] + Math.sin(j / n * 6.2832) * 1.2, z + 1.95], v = C.map(t => t * (i & 1 ? 1 : .8)), a = e(i), b = e(i + 1), t = [p[0], p[1], z + 2.35]; B.tri(a, b, t, null, v); B.tri(b, a, t, null, v.map(u => u * .6)); } const f = F(p, [1, 0]); caja(B, f, -.7, .7, -.35, .35, z, z + .85, rgb('#c9c4b6')); for (let i = 0; i < 6; i++) caja(B, f, -.62 + i * .21, -.45 + i * .21, -.28, .28, z + .85, z + .97, rgb(['#e0a02c', '#c8402c', '#6a9a3a'][i % 3])); }
  for (const [x, y, h, fr] of ASTAS) { if (x < XW + 3) continue; const z = gz(x, y) + ZA, B = BL([x, y]), n = fr.length, f = F([x, y], [.8, .6]); tubo(B, x, y, z - .3, z + h, .05, .035, rgb('#d9dbdc'), 6); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const u = v => [v * .4, Math.sin(v * 1.7) * .12], [a, o] = u(k), [b, q] = u(k + 1), y1 = z + h - .08 - i / n, y0 = y1 - 1 / n, C = rgb(fr[i]), A = [enF(f, a, o, y0 - a * .1), enF(f, b, q, y0 - b * .1), enF(f, b, q, y1 - b * .1), enF(f, a, o, y1 - a * .1)]; B.quad(...A, null, C); B.quad(A[1], A[0], A[3], A[2], null, C); } }
  for (const [ax, ay, bx, by, fo, zr] of ARCOS) { const l = Math.hypot(bx - ax, by - ay), f = F([ax, ay], [(bx - ax) / l, (by - ay) / l]), z = gz((ax + bx) / 2, (ay + by) / 2) + ZA, r = l / 2, n = 18, B = BL(f.a), M = rgb('#4d5153'), P = k => { const a = Math.PI - k / n * Math.PI; return [r + Math.cos(a) * r, Math.sin(a) * r]; }; const VD = [rgb('#b3b9b6'), rgb('#7f8582'), rgb('#9aa19d')];
    for (let k = 0; k < n; k++) { const [u0, h0] = P(k), [u1, h1] = P(k + 1), y = z + zr; B.quad(enF(f, u0, -fo, y + h0), enF(f, u0, .3, y + h0), enF(f, u1, .3, y + h1), enF(f, u1, -fo, y + h1), null, k % 3 ? rgb('#5d6264') : M); B.quad(enF(f, u0, .3, y + h0), enF(f, u0, -fo, y + h0), enF(f, u1, -fo, y + h1), enF(f, u1, .3, y + h1), null, M); const q = .93; for (const o of [.3, .12]) B.quad(enF(f, r + (u0 - r) * q, o, y + h0 * q), enF(f, r + (u1 - r) * q, o, y + h1 * q), enF(f, u1, o, y + h1), enF(f, u0, o, y + h0), null, M); B.tri(enF(f, r, .1, y), enF(f, r + (u1 - r) * q, .1, y + h1 * q), enF(f, r + (u0 - r) * q, .1, y + h0 * q), null, VD[(k / 3 | 0) % 3]); }
    for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI; barra(B, enF(f, r, .16, z + zr), enF(f, r + Math.cos(a) * r * .95, .16, z + zr + Math.sin(a) * r * .95), .06, M); } for (const q of [.5, .95]) for (let k = 0; k < n; k++) { const [u0, h0] = P(k), [u1, h1] = P(k + 1); barra(B, enF(f, r + (u0 - r) * q, .17, z + zr + h0 * q), enF(f, r + (u1 - r) * q, .17, z + zr + h1 * q), .05, M); } caja(B, f, 0, l, 0, .3, z + zr - .15, z + zr + .1, M);
    for (const u of [0, l - .5]) caja(B, f, u, u + .5, -.2, .3, z - .3, z + zr, M); B.quad(enF(f, -.3, .2, z + zr), enF(f, -.3, 2.2, z + zr - 1.5), enF(f, l + .3, 2.2, z + zr - 1.5), enF(f, l + .3, .2, z + zr), null, NEG); B.quad(enF(f, -.3, 2.2, z + zr - 1.55), enF(f, -.3, .2, z + zr - .05), enF(f, l + .3, .2, z + zr - .05), enF(f, l + .3, 2.2, z + zr - 1.55), null, NEG); for (let k = 0; k < 4; k++) caja(B, f, -1, l + 1, .3, .7 + (3 - k) * .4, z - .2, z + .16 * (k + 1), rgb('#8d8a82')); }
  /* naves a dos aguas: la cumbrera va hacia el fondo; en el frente, el triángulo de vidrio oscuro y el alero claro */
  for (const [ax, ay, bx, by, fo, za, zb, ct, cv] of NAVES) { const l = Math.hypot(bx - ax, by - ay), f = F([ax, ay], [(bx - ax) / l, (by - ay) / l]), z = gz((ax + bx) / 2, (ay + by) / 2) + ZA, B = BL(f.a), C = rgb(ct), D = rgb('#efeee9'), v = 1.1, m = l / 2; B.tri(enF(f, 0, -.05, z + za), enF(f, l, -.05, z + za), enF(f, m, -.05, z + zb), null, rgb(cv)); B.tri(enF(f, l, -fo, z + za), enF(f, 0, -fo, z + za), enF(f, m, -fo, z + zb), null, C);
    for (const [u0, u1] of [[-v, m], [l + v, m]]) { const e = z + za - v * (zb - za) / m, c = z + zb, P = (u, o, y) => enF(f, u, o, y), A = [P(u0, v, e), P(u1, v, c), P(u1, -fo - .4, c), P(u0, -fo - .4, e)]; for (const [dz, cc] of [[.12, C], [-.12, D]]) { const Q = A.map(p => [p[0], p[1], p[2] + dz]); if ((u0 < u1) !== (dz > 0)) Q.reverse(); B.quad(Q[0], Q[1], Q[2], Q[3], null, cc); } barra(B, P(u0, v, e), P(u1, v, c), .2, D); barra(B, P(u0, v, e), P(u0, -fo - .4, e), .14, D); } }
  for (const [ax, ay, bx, by, fo, za, zb] of TECHOS) { const l = Math.hypot(bx - ax, by - ay), f = F([ax, ay], [(bx - ax) / l, (by - ay) / l]), z = gz((ax + bx) / 2, (ay + by) / 2) + ZA, B = BL(f.a), C = rgb('#4a4d50'); B.quad(enF(f, 0, .6, z + za), enF(f, l, .6, z + za), enF(f, l, -fo, z + zb), enF(f, 0, -fo, z + zb), null, C); B.quad(enF(f, 0, -fo, z + zb - .08), enF(f, l, -fo, z + zb - .08), enF(f, l, .6, z + za - .08), enF(f, 0, .6, z + za - .08), null, C.map(v => v * .8)); caja(B, f, 0, l, .5, .64, z + za - .3, z + za + .04, C); for (let u = .2, n = Math.round(l / 2.4), k = 0; k <= n; k++) { const x = lerp(u, l - .2, k / n); barra(B, enF(f, x, .4, z + za - .1), enF(f, x, -fo, z + zb - .1), .05, ACERO); barra(B, enF(f, x, .1, z + 7.6), enF(f, x, .1, z + za - .1), .05, ACERO); barra(B, enF(f, x, -fo + .2, z + 7.4), enF(f, x, -fo + .2, z + zb - .1), .05, ACERO); } }
}
return { A3O, pad: padAvenidaOeste, prep: prepAvenidaOeste, build: buildAvenidaOeste, paso: pasoAvenidaOeste, pinta: pintaAvenidaOeste };
}

/* de oriente a occidente */
export const TRECHOS = [avenida(EJE1, DAT1, [SUR0[0], NOR0[0]], 2126), avenida(DATM.EJEM, DATM, null, 335), avenida(EJE_M, MARAYA, null, 130), avenida(EJE_B, BATALLON, null, 0), avenida(DAT6.EJE_C, DAT6.CERCA, null, -692), avenida(DAT6.EJE_D, DAT6.TALUD, null, -1310), avenida(DAT6.EJE_V, DAT6.VIAJERO, null, -1440)];
export const A3O = TRECHOS[0].A3O;
export const padAvenidaOeste = () => TRECHOS.forEach(t => t.pad()), prepAvenidaOeste = () => TRECHOS.forEach(t => t.prep()), buildAvenidaOeste = () => TRECHOS.forEach(t => t.build()), pasoAvenidaOeste = (cam, ya) => TRECHOS.forEach(t => t.paso(cam, ya));
export const pintaAvenidaOeste = async (cede, guarda) => { for (const t of TRECHOS) await t.pinta(cede, guarda); };
