/* Los carros de la ciudad. Trece modelos de verdad (carrosmodelos.js), un solo material y un solo reparto para todos:

   · la carrocería sale del contorno de perfil de cada modelo, con la anchura, la comba y los pliegues de la chapa calculados punto a punto;
   · vidrios, juntas de las puertas, faros, parrilla, manijas y emblema van pintados en un atlas de cuatro vistas (lado, techo, frente y trasera)
     que dice además qué es pintura, qué brilla, qué se enciende de noche y dónde está el hueco de cada rueda;
   · ruedas, espejos, placas, barras de techo y el aviso de TAXI son piezas de bulto.

   Los demás módulos solo dicen dónde hay un carro: poner(p, dir, z, {taxi}). updateCarros() reparte cada cuadro los cercanos en tres niveles
   de detalle, así que lo que cuesta dibujarlos no depende de cuántos haya en el mapa. Los que se mueven se apuntan en vivo(). */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { suelo } from './bloques.js';
import { G } from './scene.js';
import { W } from '../world.js';
import { ASIENTO, claveAs } from './carrosasiento.js';
import { MODELOS, COLORES, AMARILLO } from './carrosmodelos.js';

const PI = Math.PI, LADO = 4, NM = MODELOS.length, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const azar = (x, y, k) => { const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
export const CARROS = { listo: false, n: 0, dibujados: 0, grupo: null, mat: null, tri: [] };

/* ───────── el atlas ───────── */
/* [color, pintura, aspereza, metal, luz] */
const PIN = ['#ffffff', 1, .3, .22, 0], VID = ['#12191d', 0, .11, .55, 0], NEG = ['#1b1c1e', 0, .7, 0, 0], LAC = ['#08090a', 1, .16, .2, 0], CRO = ['#d4d8da', 0, .14, .95, 0], JUN = ['#08090a', 1, .9, 0, 0], FAR = ['#cfd8dd', 0, .06, .35, 1], FAO = ['#2a3136', 0, .08, .4, 0], PIL = ['#8f0b0e', 0, .1, .15, .8], PIC = ['#d9d3cf', 0, .1, .2, .12], AMB = ['#d9781a', 0, .12, .1, .25], BRI = ['#ffffff', 1, .2, .22, 0];
const HUE = 'hueco';
const VISTA = (S, m) => ({ s: [0, 0, S, .41 * S, -.04, m.L + .04, 0, m.H + .06], a: [0, .41 * S, S, .21 * S, -.04, m.L + .04, -.05, m.W / 2 + .03], f: [0, .62 * S, .5 * S, .38 * S, -m.W / 2 - .03, m.W / 2 + .03, 0, m.H + .06], t: [.5 * S, .62 * S, .5 * S, .38 * S, -m.W / 2 - .03, m.W / 2 + .03, 0, m.H + .06] });
class Pincel {
  constructor(S) { this.S = S; this.c = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d', { willReadFrequently: true }); }); this.V = null; }
  limpia() { this.c.forEach((c, i) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = i === 0 ? '#fff' : i === 1 ? 'rgb(255,62,56)' : 'rgb(255,0,0)'; c.fillRect(0, 0, this.S, this.S); }); }
  /* ventana en metros sobre un trozo de la baldosa; todo lo que se pinta dentro queda recortado a él */
  abre(v) { this.V = v; const [x, y, w, h, u0, u1, v0, v1] = v; for (const c of this.c) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.setTransform(w / (u1 - u0), 0, 0, -h / (v1 - v0), x - u0 * w / (u1 - u0), y + h + v0 * h / (v1 - v0)); } }
  cierra() { for (const c of this.c) c.restore(); }
  _e(M, t) { if (M === HUE) return ['#050505', 'rgb(0,230,0)', 'rgb(0,0,0)']; const n = v => Math.round(v * 255); return [t || M[0], `rgb(${n(M[1])},${n(M[2])},${n(M[3])})`, `rgb(255,${n(M[4])},0)`]; }
  ruta(c, P, r, cierra) { c.beginPath(); const n = P.length; if (!r) P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); else { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (cierra) c.moveTo(...m(P[n - 1], P[0])); else c.moveTo(...P[0]); for (let i = cierra ? 0 : 1; i < (cierra ? n : n - 1); i++) { const q = P[(i + 1) % n]; c.arcTo(...P[i], ...q, Math.min(r, .48 * Math.hypot(q[0] - P[i][0], q[1] - P[i][1]), .48 * Math.hypot(P[(i + n - 1) % n][0] - P[i][0], P[(i + n - 1) % n][1] - P[i][1]))); } if (!cierra) c.lineTo(...P[n - 1]); } if (cierra) c.closePath(); }
  poli(P, M, r, tono, al) { const e = this._e(M, tono); this.c.forEach((c, i) => { c.globalAlpha = i ? 1 : al || 1; c.fillStyle = e[i]; this.ruta(c, P, r, true); c.fill(); c.globalAlpha = 1; }); }
  linea(P, M, w, r, tono, al, cierra) { const e = this._e(M, tono); this.c.forEach((c, i) => { c.globalAlpha = i ? 1 : al || 1; c.strokeStyle = e[i]; c.lineWidth = w; c.lineCap = 'butt'; c.lineJoin = 'round'; this.ruta(c, P, r || 0, cierra); c.stroke(); c.globalAlpha = 1; }); }
  /* sombra o brillo sobre lo ya pintado: no toca qué material es */
  velo(P, col, r) { const c = this.c[0]; c.fillStyle = col; this.ruta(c, P, r, true); c.fill(); }
  raya(P, col, w, r) { const c = this.c[0]; c.strokeStyle = col; c.lineWidth = w; this.ruta(c, P, r || 0, false); c.stroke(); }
  circ(x, y, r, M, tono, ry) { const e = this._e(M, tono); this.c.forEach((c, i) => { c.fillStyle = e[i]; c.beginPath(); c.ellipse(x, y, r, ry || r, 0, 0, 7); c.fill(); }); }
  aro(x, y, r, M, w, ry) { const e = this._e(M); this.c.forEach((c, i) => { c.strokeStyle = e[i]; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, r, ry || r, 0, 0, 7); c.stroke(); }); }
  grad(x0, y0, x1, y1, ...q) { const g = this.c[0].createLinearGradient(x0, y0, x1, y1); q.forEach((k, i) => g.addColorStop(i / (q.length - 1), k)); return g; }
  texto(s, x, y, h, M, o) { const e = this._e(M); this.c.forEach((c, i) => { c.save(); c.translate(x, y); c.scale(h / 100 * (o && o.k || 1), -h / 100); c.fillStyle = e[i]; c.font = (o && o.f || '700') + ' 100px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; c.textAlign = o && o.a || 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 6); c.restore(); }); }
}
const esp = P => P.map(p => [-p[0], p[1]]);
/* emblema de la marca, de unos 12 cm */
function emblema(p, marca, x, y, k) {
  const q = P => P.map(a => [x + a[0] * k, y + a[1] * k]);
  if (marca === 'Kia') { p.circ(x, y, .068 * k, CRO, null, .036 * k); p.circ(x, y, .06 * k, LAC, null, .029 * k); p.texto('KIA', x, y, .046 * k, CRO, { k: 1.25 }); }
  else if (marca === 'Hyundai') { p.aro(x, y, .06 * k, CRO, .012 * k, .034 * k); p.poli(q([[-.036, -.022], [-.024, -.022], [-.012, .024], [-.024, .024]]), CRO); p.poli(q([[.012, -.024], [.024, -.024], [.036, .022], [.024, .022]]), CRO); p.poli(q([[-.028, -.006], [.028, .002], [.028, .01], [-.026, .002]]), CRO); }
  else if (marca === 'Chevrolet') { const z = [[-.08, -.012], [-.03, -.012], [-.03, -.028], [.03, -.028], [.03, -.012], [.068, -.012], [.08, .012], [.03, .012], [.03, .028], [-.03, .028], [-.03, .012], [-.068, .012]]; p.poli(q(z.map(a => [a[0] * 1.12, a[1] * 1.22])), CRO); p.poli(q(z), CRO, 0, '#c79a35'); }
  else if (marca === 'Renault') { p.poli(q([[0, .075], [.045, 0], [0, -.075], [-.045, 0]]), CRO); p.poli(q([[0, .042], [.022, 0], [0, -.042], [-.022, 0]]), LAC); }
  else if (marca === 'Toyota') { p.aro(x, y, .066 * k, CRO, .011 * k, .045 * k); p.aro(x, y + .012 * k, .042 * k, CRO, .009 * k, .018 * k); p.aro(x, y, .018 * k, CRO, .009 * k, .038 * k); }
  else { p.aro(x, y, .062 * k, CRO, .009 * k, .05 * k); p.linea(q([[-.058, .012], [-.03, .016], [0, -.014], [.03, .016], [.058, .012]]), CRO, .012 * k, .02 * k); }
}
/* malla de la parrilla dentro de un polígono */
function rejilla(p, P, tipo) {
  p.poli(P, NEG, .03, '#0b0c0d'); const xs = P.map(a => a[0]), ys = P.map(a => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (const c of p.c) { c.save(); p.ruta(c, P, .03, true); c.clip(); }
  if (tipo === 'barras') for (let y = y0 + .035; y < y1; y += .05) { p.linea([[x0, y], [x1, y]], LAC, .02, 0, '#34383b'); p.linea([[x0, y + .008], [x1, y + .008]], CRO, .005, 0, '#8d9397'); }
  else if (tipo === 'panal') { for (let y = y0, j = 0; y < y1; y += .03, j++) for (let x = x0 + (j % 2) * .025; x < x1; x += .05) p.poli([[x - .017, y], [x, y + .013], [x + .017, y], [x, y - .013]], NEG, 0, '#26292c'); }
  else for (let y = y0 + .02; y < y1; y += .032) p.linea([[x0, y], [x1, y]], NEG, .01, 0, '#2b2e31');
  for (const c of p.c) c.restore();
}
/* faro: lente con fondo oscuro, proyector, reflector y direccional */
function faro(p, P, de, moderno) {
  p.poli(P, FAO, .035, '#0c0f11'); const xs = P.map(a => a[0]), ys = P.map(a => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), h = y1 - y0, w = x1 - x0;
  for (const c of p.c) { c.save(); p.ruta(c, P, .035, true); c.clip(); }
  p.poli([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], FAR, 0, p.grad(0, y0, 0, y1, '#6f7a81', '#b9c4ca', '#e6edf0')); if (moderno) p.poli([[x0, y0 + h * .1], [x1, y0 + h * .1], [x1, y1 - h * .12], [x0, y1 - h * .1]], FAO, .02, '#20272b');
  if (de) { const r = Math.min(h * .27, w * .16), cx = lerp(x0, x1, .56), cy = lerp(y0, y1, .5); for (const [x, k] of [[cx, 1], [cx - w * .3 * de, .72]]) { p.circ(x, cy, r * k, CRO, '#aeb8be'); p.circ(x, cy, r * k * .78, FAO, '#1a2125'); p.circ(x, cy, r * k * .55, FAR, '#c3ccd1'); } p.poli([[x1 - w * .13, y0], [x1, y0], [x1, y1], [x1 - w * .1, y1]], AMB, 0, '#c98433'); }
  for (const c of p.c) c.restore(); p.linea(P, JUN, .007, .035, null, .8, true);
}
function piloto(p, P, corte) {
  p.poli(P, PIL, .03, p.grad(0, P[0][1], 0, P[2][1], '#6d0709', '#b01216', '#7d080b')); const xs = P.map(a => a[0]), ys = P.map(a => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), h = y1 - y0;
  for (const c of p.c) { c.save(); p.ruta(c, P, .03, true); c.clip(); }
  if (corte) { p.poli([[x0, y0 + h * .3], [x1, y0 + h * .3], [x1, y0 + h * .46], [x0, y0 + h * .46]], PIC, 0, '#cfc6c2'); p.poli([[x0, y0 + h * .12], [x1, y0 + h * .12], [x1, y0 + h * .28], [x0, y0 + h * .28]], AMB, 0, '#b9651b'); } p.velo([[x0, y1 - h * .2], [x1, y1 - h * .2], [x1, y1 - h * .08], [x0, y1 - h * .08]], 'rgba(255,140,130,.35)');
  for (const c of p.c) c.restore(); p.linea(P, JUN, .007, .03, null, .8, true);
}
const enLinea = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };
function pinta(p, m, S) {
  const V = VISTA(S, m), { L, W, H } = m, cin = x => enLinea(m.cin, x), sx = (P, k) => P.map(a => [a[0] + k, a[1]]), zb = m.suv ? .34 : .24, moderno = !['atos', 'rio', 'fortuner'].includes(m.id); p.limpia();
  /* ── de lado ── */
  p.abre(V.s); p.poli([[-1, -1], [9, -1], [9, 9], [-1, 9]], PIN, 0, p.grad(0, 0, 0, H, '#8d8b88', '#d9d8d6', '#ffffff', '#ffffff', '#ffffff'));
  if (m.negro) { const q = [[-.1, 0], [L + .1, 0], [L + .1, m.negro + .04], [m.wf + m.r + .1, m.negro + .02], [m.wf - m.r - .1, m.negro - .06], [m.wr + m.r + .1, m.negro - .06], [m.wr - m.r - .1, m.negro + .02], [-.1, m.negro + .08]]; p.poli(q, NEG, .03, '#26282a'); }
  else p.poli([[-.1, 0], [L + .1, 0], [L + .1, zb], [-.1, zb]], NEG, 0, '#1d1e20');
  if (m.mol) p.poli([[.3, m.mol[0] - m.mol[1] / 2], [L - .3, m.mol[0] - m.mol[1] / 2], [L - .3, m.mol[0] + m.mol[1] / 2], [.3, m.mol[0] + m.mol[1] / 2]], NEG, .02);
  if (m.est) { p.poli([[m.wr + m.r + .18, .36], [m.wf - m.r - .14, .36], [m.wf - m.r - .14, .44], [m.wr + m.r + .18, .44]], CRO, .03, '#9ba1a5'); }
  /* vidrios: junta de caucho, cromo si lo lleva, el cristal y su degradado */
  const D = m.dlo; if (m.cro) p.linea(D.slice(-2).concat(D.slice(0, 1)), CRO, .034, .02); p.poli(D, LAC, .05); p.linea(D, LAC, .03, .05, null, 1, true); p.poli(D, VID, .05, p.grad(0, cin(L / 2), 0, H * .94, '#1b2429', '#0e1417', '#141c20'));
  { for (const c of p.c) { c.save(); p.ruta(c, D, .05, true); c.clip(); }
    const zc = cin(L / 2); for (const x of [m.pt[1] + .28, m.pt[1] - .62]) { p.poli([[x - .2, zc - .1], [x + .02, zc - .1], [x - .04, zc + .16], [x - .2, zc + .18]], VID, .05, '#0a0e10'); p.poli([[x - .19, zc + .18], [x - .06, zc + .17], [x - .07, zc + .3], [x - .18, zc + .3]], VID, .04, '#0a0e10'); }
    p.velo([[m.pt[1] + .35, 0], [m.pt[1] + .62, 0], [m.pt[1] + .2, H], [m.pt[1] - .02, H]], 'rgba(190,215,225,.07)');
    for (const [a, b, w, n] of m.pil) { const P = [[a - w / 2, zc - .15], [a + w / 2, zc - .15], [b + w / 2, H], [b - w / 2, H]]; p.poli(P, n ? LAC : PIN, 0, n ? '#0c0d0e' : '#f2f2f2'); if (!n) for (const e of [0, 1]) p.linea([P[e], P[3 - e]], LAC, .02); }
    for (const c of p.c) c.restore(); }
  /* juntas: puertas, tapa del tanque y capó */
  const [xa, xb, xc] = m.pt, zs = zb + .05, J = (P, r) => { p.raya(P.map(a => [a[0] - .007, a[1]]), 'rgba(255,255,255,.1)', .008, r); p.linea(P, JUN, .0105, r, '#1a1a1b'); };
  const bx = m.pil[0], cub = m.platon ? 1.62 : 0;
  J([[xa - .06, cin(xa) + .02], [xa + .02, cin(xa) - .25], [xa - .02, zs + .12], [xa - .1, zs], [xb, zs], [xb, cin(xb)], [bx[1] + .01, H - .16]], .06);
  if (m.platon) { J([[xb, zs], [xc + .02, zs], [xc, cin(xc)], [xc + .06, H - .2]], .05); J([[1.56, .4], [1.56, H]], 0); } else J([[xb, zs], [m.wr + m.r + .2, zs], [m.wr + m.r * .95, m.r * 2 + .04], [xc, m.r * 2 + .28], [xc, cin(xc)], [m.pil[1][1] - .02, H - .2]], .1);
  J([[xa - .08, zs - .02], [xb, zs - .02]], 0); J([[-.05, m.out[3][1] - .02], [.24, m.out[3][1] - .04], [m.wr - m.r - .1, .5]], .08); J([[L + .05, .56], [L - .3, .55], [m.wf + m.r + .09, .5]], .08); J([[xa + .1, cin(xa) - .02], [L - .55, cin(L - .55) + .0]], 0);
  for (const x of [xb + .17, xc + .2]) { const z = enLinea([...m.pli[0][0].length > 2 ? [m.pli[0][0], m.pli[0][1]] : m.pli[0].slice(0, 2)], x) + .055; p.velo([[x - .11, z - .035], [x + .11, z - .035], [x + .11, z + .03], [x - .11, z + .03]], 'rgba(0,0,0,.28)', .03); p.poli([[x - .1, z - .012], [x + .1, z - .012], [x + .1, z + .018], [x - .1, z + .018]], m.cro ? CRO : BRI, .012); }
  p.linea([[m.wr - .02, m.r * 2 + .16], [m.wr + .13, m.r * 2 + .16], [m.wr + .13, m.r * 2 + .3], [m.wr - .02, m.r * 2 + .3]], JUN, .005, .03, null, .7, true);
  p.poli([[xa + .1, .66], [xa + .19, .66], [xa + .17, .69], [xa + .09, .69]], AMB, .01); faro(p, m.fas, 0, moderno); piloto(p, m.pis, !m.cruz && m.id !== 'tucson');
  if (m.cruz) { p.linea([[.05, .84], [.05, 1.08]], LAC, .018); p.linea([[-.1, .96], [.2, .96]], LAC, .018); }
  if (m.id === 'hilux') p.texto('HILUX', xa + .28, 1.03, .07, CRO, { f: 'italic 700' });
  /* huecos de las ruedas con su reborde */
  for (const x of [m.wr, m.wf]) { const R = m.r + (m.suv ? .075 : .05); if (m.arco) p.circ(x, m.r, R + .06, NEG, '#242628'); else p.aro(x, m.r, R + .018, BRI, .02); p.circ(x, m.r, R + .008, JUN); p.circ(x, m.r, R, HUE); }
  p.cierra();
  /* ── desde arriba (medio carro: es simétrico) ── */
  p.abre(V.a); p.poli([[-1, -1], [9, -1], [9, 9], [-1, 9]], PIN); const [pa, pb, wa, wb] = m.par, [la, lb, va, vb] = m.lun;
  const cristal = (x0, x1, w0, w1) => { p.poli([[x0, -.1], [x0, w0], [x1, w1], [x1, -.1]], LAC, .04); const e = Math.sign(x1 - x0) * .035; p.poli([[x0 + e, -.1], [x0 + e, w0 - .045], [x1 - e, w1 - .045], [x1 - e, -.1]], VID, .04, p.grad(x0, 0, x1, 0, '#1d272c', '#11181c', '#0b1012')); };
  cristal(pa[0], pb[0], wa, wb); p.velo([[pa[0] - .1, .28], [pa[0] - .1, .5], [pb[0] + .12, .42], [pb[0] + .12, .22]], 'rgba(0,0,0,.25)', .05); if (la[0] < lb[0] && Math.abs(lb[1] - la[1]) < (lb[0] - la[0]) * 1.1) cristal(la[0], lb[0], va, vb);
  p.poli([[pa[0] - .01, -.1], [pa[0] - .01, wa + .02], [pa[0] + .1, wa + .03], [pa[0] + .13, -.1]], NEG, .02, '#141517'); p.linea([[pa[0] + .02, .5], [pa[0] - .02, .02]], NEG, .018, 0, '#0a0a0b');
  J([[pa[0] + .09, wa + .06], [pa[0] + .3, W / 2 - .12], [L - .5, W / 2 - .2], [L - .24, .5]], .08); p.velo([[pa[0] + .14, .3], [L - .3, .22], [L - .3, .26], [pa[0] + .14, .36]], 'rgba(0,0,0,.08)');
  if (!m.platon) { p.raya([[lb[0] + .02, wb - .02], [pb[0] - .02, wb]], 'rgba(0,0,0,.4)', .016); } else { p.poli([[m.platon[0], -.1], [m.platon[0], W / 2 - .13], [m.platon[1], W / 2 - .13], [m.platon[1], -.1]], NEG, .03, '#17181a'); for (let x = .4; x < 1.5; x += .36) p.linea([[x, -.1], [x, W / 2 - .14]], NEG, .014, 0, '#25272a'); }
  if (!m.corto && !m.suv && m.id !== 'carens') J([[la[0] - .05, -.1], [la[0] - .05, va + .04], [.14, va + .1]], .06);
  p.cierra();
  /* ── de frente ── */
  p.abre(V.f); const [gf, zef] = [m.gri, m.emb]; p.poli([[-2, -1], [2, -1], [2, 3], [-2, 3]], PIN, 0, p.grad(0, 0, 0, H, '#7f7d7a', '#e2e1df', '#ffffff', '#ffffff')); p.poli([[-2, 0], [2, 0], [2, zb - .02], [-2, zb - .02]], NEG);
  if (m.arco) p.poli([[-2, 0], [2, 0], [2, .5], [.66, .5], [.6, .4], [-.6, .4], [-.66, .5], [-2, .5]], NEG, .03, '#26282a');
  const sim = P => P.concat(esp(P).reverse()), ent = m.ent && [[-m.ent[0][0], m.ent[0][1]], [m.ent[0][0], m.ent[0][1]], [m.ent[1][0], m.ent[1][1]], [-m.ent[1][0], m.ent[1][1]]], tg = { hex: 'lamas', tigre: 'panal', barra: 'lamas', doble: 'panal', alas: 'panal', rombo: 'barras', toyota: 'barras', joya: 'panal' }[m.par2];
  if (ent) rejilla(p, ent, 'panal'); { const Gp = sim(gf); rejilla(p, Gp, tg); if (m.par2 !== 'joya') p.linea(Gp, m.par2 === 'hex' ? LAC : CRO, m.par2 === 'toyota' || m.par2 === 'rombo' ? .024 : .013, .03, null, 1, true); }
  if (m.par2 === 'tigre' && ent) { p.linea(ent, CRO, .016, .03, null, 1, true); p.poli([[-.07, m.ent[1][1] + .015], [.07, m.ent[1][1] + .015], [.04, m.ent[1][1] - .02], [-.04, m.ent[1][1] - .02]], CRO, .01); }
  if (m.par2 === 'doble') p.poli([[-.5, .55], [.5, .55], [.5, .62], [-.5, .62]], PIN, .01); if (m.par2 === 'alas') p.linea([[-.6, .72], [-.42, .56], [-.3, .44], [.3, .44], [.42, .56], [.6, .72]], CRO, .022, .05);
  if (m.par2 === 'toyota') p.poli([[-.42, zef[0] - .035], [.42, zef[0] - .035], [.42, zef[0] + .01], [-.42, zef[0] + .01]], CRO, .01);
  if (m.par2 === 'joya') { for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const x = .5 + i * .09; p.poli([[s * x, .82 - i * .012], [s * (x + .07), .84 - i * .012], [s * (x + .06), .76 - i * .012], [s * (x - .01), .74 - i * .012]], FAR, 0, '#cfd9de'); } }
  for (const s of [1, -1]) { const q = P => (s > 0 ? P : esp(P)); faro(p, q(m.faf), s, moderno); if (m.ant) { const P = q(m.ant), cx = P.reduce((a, b) => a + b[0], 0) / 4, cy = P.reduce((a, b) => a + b[1], 0) / 4; p.poli(P, NEG, .02, '#101112'); p.circ(cx, cy, .03, FAR, '#8f999f'); p.aro(cx, cy, .036, CRO, .006); } }
  J([[-W / 2, m.faf[3][1] + .015], [-.5, m.emb[0] + .1], [.5, m.emb[0] + .1], [W / 2, m.faf[3][1] + .015]], .12); emblema(p, m.marca, 0, (zef[0] + zef[1]) / 2, m.suv ? 1.25 : 1); p.cierra();
  /* ── de atrás: u crece hacia la derecha del que mira ── */
  p.abre(V.t); p.poli([[-2, -1], [2, -1], [2, 3], [-2, 3]], PIN, 0, p.grad(0, 0, 0, H, '#7f7d7a', '#e2e1df', '#ffffff', '#ffffff')); p.poli([[-2, 0], [2, 0], [2, m.arco ? .5 : zb + .06], [-2, m.arco ? .5 : zb + .06]], NEG, 0, '#202224');
  { const z0 = la[1], z1 = lb[1]; p.poli(sim([[va, z0], [vb, z1]]), LAC, .05); p.poli(sim([[va - .05, z0 + .035], [vb - .045, z1 - .035]]), VID, .05, p.grad(0, z0, 0, z1, '#1d272c', '#0d1316')); for (let k = 1; k < 9; k++) p.raya([[-va + .1, lerp(z0, z1, k / 9)], [va - .1, lerp(z0, z1, k / 9)]], 'rgba(120,90,70,.25)', .003); if (!(la[0] < lb[0] && Math.abs(lb[1] - la[1]) < (lb[0] - la[0]) * 1.1) && !m.platon) { p.linea([[.02, z0 + .03], [-.36, z0 + .06]], NEG, .016, 0, '#060607'); p.poli([[-.2, z1 + .035], [.2, z1 + .035], [.2, z1 + .055], [-.2, z1 + .055]], PIL, 0); } }
  const zm = m.out[3][1]; J([[-W / 2, zm - .03], [W / 2, zm - .03]], 0); for (const s of [1, -1]) J([[s * (W / 2 - .16), zm], [s * (W / 2 - .14), la[1] - .03], [s * (vb + .06), lb[1] + .05]], .05);
  for (const s of [1, -1]) { piloto(p, s > 0 ? m.pit : esp(m.pit), !m.cruz && m.id !== 'tucson'); if (m.cruz) { const c = .77 * s; p.linea([[c, .84], [c, 1.08]], LAC, .02); p.linea([[c - .11, .96], [c + .11, .96]], LAC, .02); } p.poli([[s * (W / 2 - .3), .4], [s * (W / 2 - .12), .42], [s * (W / 2 - .12), .46], [s * (W / 2 - .3), .44]], PIL, .01); }
  p.poli([[-.3, m.plt - .1], [.3, m.plt - .1], [.27, m.plt + .1], [-.27, m.plt + .1]], BRI, .03, '#bdbcba'); if (m.platon) p.poli([[-.12, 1.0], [.12, 1.0], [.12, 1.06], [-.12, 1.06]], NEG, .02);
  emblema(p, m.marca, 0, m.empt, m.suv ? 1.15 : .95); p.texto(m.tx, .43 * (m.W / 1.7), m.platon ? .84 : Math.min(m.empt, la[1] - .09) - .03, m.platon ? .1 : .055, CRO); p.cierra();
}
/* baldosa común: ocho rines, muestras lisas, placas y letreros del taxi. Devuelve los recuadros [u0, v0, u1, v1] en fracción de baldosa */
const RIN = k => [(k % 4) / 4, (k >> 2) / 4, (k % 4 + 1) / 4, (k >> 2) / 4 + .25], MUE = { pin: [.02, .77], neg: [.06, .77], cro: [.1, .77], gom: [.14, .77], jun: [.18, .77], esp: [.22, .77] };
const ROT = { taxi: [.5, .81, .75, .9], sp: [0, .88, .5, .92], num: [.5, .91, .75, .96], esc: [.78, .81, .88, .91], lun: [0, .93, .5, .98] };
function comun(p, S) {
  p.limpia(); for (const c of p.c) c.setTransform(S, 0, 0, S, 0, 0);
  for (let k = 0; k < 12; k++) { const [u0, v0] = RIN(k); for (const c of p.c) { c.save(); c.translate(u0 + .125, v0 + .125); c.scale(.122, .122); }
    const ace = [4, 6].includes(k), suv = k >= 9, a = suv ? .68 : .66, M = CRO, met = k === 8 || k === 11 ? '#aab0b4' : '#8d9398'; p.circ(0, 0, 1.02, NEG, '#141517'); p.aro(0, 0, .96, NEG, .04); p.aro(0, 0, .8, NEG, .012); p.circ(0, 0, a + .05, ace ? NEG : M, ace ? '#1c1d1f' : '#c0c5c8'); p.circ(0, 0, a, NEG, '#0a0b0c');
    p.circ(0, 0, .4, NEG, '#3d4043'); p.circ(0, 0, .36, NEG, '#17181a');
    if (ace) { p.circ(0, 0, a - .03, M, k === 4 ? '#a9aeb1' : '#3a3d40'); for (let i = 0; i < 8; i++) { const t = i / 8 * 2 * PI; p.circ(Math.cos(t) * .5, Math.sin(t) * .5, .065, NEG, '#060607'); } p.circ(0, 0, .22, M, k === 4 ? '#8f9497' : '#54585b'); }
    else { const n = [5, 4, 5, 5, 0, 5, 0, 5, 5, 5, 6, 5, 6][k], doble = [2, 3, 7, 9, 11].includes(k), w = doble ? .062 : suv ? .17 : .13; for (let i = 0; i < n; i++) for (const d of doble ? [-.2, .2] : [0]) { const t = i / n * 2 * PI + PI / 2, t2 = t + d; const q = (r, o, tt) => [Math.cos(tt) * r - Math.sin(tt) * o, Math.sin(tt) * r + Math.cos(tt) * o]; p.poli([q(.1, -w * 1.1, t), q(.1, w * 1.1, t), q(a + .02, w * .85, t2), q(a + .02, -w * .85, t2)], M, 0, met); p.raya([q(.14, -w * .9, t), q(a, -w * .7, t2)], 'rgba(255,255,255,.5)', .022); p.raya([q(.14, w * .95, t), q(a, w * .75, t2)], 'rgba(0,0,0,.35)', .022); }
      p.circ(0, 0, .19, M, met); p.aro(0, 0, a + .02, M, .035); }
    p.circ(0, 0, .1, M, '#c9ced1'); p.circ(0, 0, .075, NEG, '#2a2d30'); for (let i = 0; i < 5; i++) p.circ(Math.cos(i * 1.2566 + .3) * .145, Math.sin(i * 1.2566 + .3) * .145, .018, JUN); for (const c of p.c) c.restore(); }
  for (const [k, M] of [['pin', PIN], ['neg', NEG], ['cro', CRO], ['gom', NEG], ['jun', JUN], ['esp', ['#76828a', 0, .06, .85, 0]]]) p.poli([[MUE[k][0] - .018, .752], [MUE[k][0] + .018, .752], [MUE[k][0] + .018, .79], [MUE[k][0] - .018, .79]], M, 0, k === 'gom' ? '#131415' : null);
  const caja = (r, M, t) => p.poli([[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], M, 0, t), txt = (s, r, fy, h, M, kk) => p.texto(s, (r[0] + r[2]) / 2, lerp(r[1], r[3], fy), -h, M, { k: -(kk || 1) });
    caja(ROT.taxi, ['#f4f2ea', 0, .4, 0, .9], '#f4f2ea'); txt('TAXI', ROT.taxi, .52, .085, JUN, 1.2);
  for (const k of ['sp', 'num', 'esc', 'lun']) caja(ROT[k], HUE); txt('SERVICIO PÚBLICO', ROT.sp, .5, .044, LAC, 1.22); txt('H·1020', ROT.num, .5, .05, LAC, 1.3); { const r = ROT.esc; p.circ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, .045, LAC); p.circ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, .037, PIC, '#e8e4d8'); p.circ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, .02, LAC, '#a01c1c'); } txt('313 · 3333 TAXI', ROT.lun, .5, .042, ['#f2d21c', 0, .4, 0, 0], 1.3);
}
/* baldosa de placas: 32 amarillas (particulares) y 32 blancas (servicio público); cada carro toma una fila distinta */
const PLA = (c, taxi) => [c / 8, 0, (c + 1) / 8, 1 / 16].map((v, i) => (i % 2 ? v * 1 : v + (taxi ? .5 : 0)));
function placas(p, S) {
  p.limpia(); for (const c of p.c) c.setTransform(S, 0, 0, S, 0, 0); const LT = 'ABCDEFGHJKLMNPRSTUVWXYZ', CI = ['PEREIRA', 'DOSQUEBRADAS', 'PEREIRA', 'SANTA ROSA'];
  for (let c = 0; c < 8; c++) for (let f = 0; f < 16; f++) { const x = c / 8, y = f / 16, h = q => azar(c + 3, f + 7, q); p.poli([[x, y], [x + .125, y], [x + .125, y + .0625], [x, y + .0625]], PIC, 0, c < 4 ? '#f0b80f' : '#e9e9e4'); p.linea([[x + .004, y + .004], [x + .121, y + .004], [x + .121, y + .0585], [x + .004, y + .0585]], NEG, .0025, 0, null, 1, true);
    const t = 'JKLMNPSW'[(h(1) * 8) | 0] + LT[(h(2) * 23) | 0] + LT[(h(3) * 23) | 0] + ' ' + String(100 + ((h(4) * 899) | 0)); p.texto(t, x + .0625, y + .027, -.036, NEG, { k: -.8 }); p.texto(CI[f % 4], x + .0625, y + .051, -.0095, NEG, { k: -1.3 }); }
}
function atlas() {
  const movil = matchMedia('(pointer:coarse)').matches || G.renderer.capabilities.maxTextureSize < 8192, S = movil ? 512 : 768, N = S * LADO, A = new Uint8Array(N * N * 4), B = new Uint8Array(N * N * 4), p = new Pincel(S);
  for (let k = 0; k <= NM + 1; k++) { if (k < NM) pinta(p, MODELOS[k], S); else if (k === NM) comun(p, S); else placas(p, S); const [a, b, c] = p.c.map(q => q.getImageData(0, 0, S, S).data), ox = k % LADO * S, oy = (k >> 2) * S;
    for (let y = 0; y < S; y++) { let o = ((oy + y) * N + ox) * 4, i = y * S * 4; for (let x = 0; x < S; x++, o += 4, i += 4) { A[o] = a[i]; A[o + 1] = a[i + 1]; A[o + 2] = a[i + 2]; A[o + 3] = c[i + 1]; B[o] = b[i]; B[o + 1] = b[i + 1]; B[o + 2] = b[i + 2]; B[o + 3] = c[i]; } } }
  return [A, B].map((D, i) => { const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.colorSpace = i ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.onUpdate = () => { t.image = { data: null, width: N, height: N }; t.onUpdate = null; }; t.needsUpdate = true; return t; });
}
const uni = { uNoche: { value: 0 } };
function material() {
  const [tA, tB] = atlas(), m = new THREE.MeshStandardMaterial({ map: tA, roughness: 1, metalness: 1, envMapIntensity: 1.15 });
  m.onBeforeCompile = s => { s.uniforms.tFicha = { value: tB }; s.uniforms.uNoche = uni.uNoche;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aKit;\nattribute vec2 aTipo;\nattribute vec4 aRueda;\nattribute vec3 aRod;\nvarying float vLuz;\nvarying float vBarre;\nvec3 rodar( vec3 p ) { float a = aRod.x, b = aRueda.x > 0. ? aRod.y : 0., c = cos( a ), s = sin( a ); p.xy = vec2( p.x * c + p.y * s, p.y * c - p.x * s ); c = cos( b ); s = sin( b ); return vec3( p.x * c - p.z * s, p.y, p.x * s + p.z * c ); }').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n\tif ( aRueda.y > 0. ) objectNormal = rodar( objectNormal );').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvLuz = mod( aTipo.y, 2. );\n\tvBarre = aRueda.w * aRod.z;\n\tif ( aRueda.y > 0. ) transformed = rodar( transformed - aRueda.xyz ) + aRueda.xyz;\n\tif ( aKit > .5 && abs( step( 1.5, aKit ) - aTipo.x ) > .5 ) transformed = vec3( 0. );').replace('#include <uv_vertex>', '#include <uv_vertex>\n\tif ( aKit > 2.5 || ( aKit > .5 && aKit < 1.5 ) ) vMapUv.y += floor( aTipo.y * .5 ) / 64.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tFicha;\nuniform float uNoche;\nvarying float vLuz;\nvarying float vBarre;')
      .replace('#include <map_fragment>', 'vec4 cTex = texture2D( map, vMapUv ), cFic = texture2D( tFicha, vMapUv );\n\tif ( cFic.a < .5 ) discard;\n\t/* rin en marcha: los radios se barren a lo largo del giro */\n\tif ( vBarre > .02 ) { vec2 cen = ( floor( vMapUv * ' + (LADO * 4) + '. ) + .5 ) / ' + (LADO * 4) + '., q = vMapUv - cen; for ( int i = 1; i < 6; i ++ ) { float a = ( float( i ) - 2.5 ) * .2 * vBarre, c = cos( a ), s = sin( a ); vec2 u = cen + vec2( q.x * c - q.y * s, q.x * s + q.y * c ); cTex += textureGrad( map, u, dFdx( vMapUv ), dFdy( vMapUv ) ); cFic += textureGrad( tFicha, u, dFdx( vMapUv ), dFdy( vMapUv ) ); } cTex /= 6.; cFic /= 6.; }\n\tdiffuseColor.rgb *= cTex.rgb;')
      .replace('#include <color_fragment>', '#ifdef USE_COLOR\n\tdiffuseColor.rgb *= mix( vec3( 1. ), vColor, cFic.r );\n#endif')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = cFic.g;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cFic.b;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = cTex.rgb * cTex.a * uNoche * vLuz * 3.;'); };
  return m;
}

/* ───────── la chapa ───────── */
/* contorno con los codos redondeados y las tapas combadas; n: trozos por codo */
function contorno(m, n) {
  const P = m.out, R = [], N = P.length; for (let i = 0; i < N; i++) { const p = P[i]; if (i === 0 || i === N - 1) { R.push([p[0], p[1]]); continue; } const a = P[i - 1], b = P[i + 1], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), r = Math.min(p[2] * 1.6, la * .45, lb * .45), A = [lerp(p[0], a[0], r / la), lerp(p[1], a[1], r / la)], B = [lerp(p[0], b[0], r / lb), lerp(p[1], b[1], r / lb)]; for (let k = 0; k <= n; k++) { const t = k / n; R.push([(1 - t) * (1 - t) * A[0] + 2 * t * (1 - t) * p[0] + t * t * B[0], (1 - t) * (1 - t) * A[1] + 2 * t * (1 - t) * p[1] + t * t * B[1]]); } }
  const Q = [R[0]]; for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / (n > 3 ? .2 : n > 1 ? .4 : 9))); if (l < .004) continue; for (let j = 1; j <= k; j++) { const t = j / k, c = l > .25 ? 4 * t * (1 - t) * l * .012 : 0; Q.push([lerp(a[0], b[0], t) - (b[1] - a[1]) / l * c, lerp(a[1], b[1], t) + (b[0] - a[0]) / l * c]); } } return Q;
}
function ancho(m) {
  const { L, W, H } = m, w2 = W / 2, techo = m.suv ? .76 : .72;
  return (x, z) => { const c = enLinea(m.cin, x); let w = w2 * (1 - .1 * Math.pow(sm(L * .86, L * 1.03, x), 1.4) - .11 * Math.pow(1 - sm(-.12, L * .14, x), 1.4));
    if (z <= c) { const t = z / c; w *= t < .55 ? lerp(.93, 1, Math.sin(clamp((t - .2) / .35, 0, 1) * PI / 2)) : lerp(1, .955, Math.pow((t - .55) / .45, 1.7)); } else w *= lerp(.955, techo, Math.pow((z - c) / (H - c), 1.12));
    if (z <= c + .02) for (const [a, b, e] of m.pli) { const d = z - lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)), q = sm(a[0] - .1, a[0] + .4, x) * (1 - sm(b[0] - .4, b[0] + .1, x)); w += e * q * Math.exp(-d * d / (d > 0 ? .0035 : .009)); }
    for (const xr of [m.wr, m.wf]) { const d = Math.hypot(x - xr, z - m.r) - m.r - .05; if (z < c) w += ((m.ens || .012) + .006) * (1 - sm(0, .14, d)); } return w; };
}
class Malla {
  constructor(t) { this.P = []; this.N = []; this.U = []; this.K = []; this.R = []; this.rueda = null; this.I = []; this.ox = t % LADO; this.oy = t >> 2; }
  /* punto en metros del carro (x adelante, y izquierda, z arriba); uv dentro de la baldosa, o de la común si com */
  v(p, n, u, com, kit) { const g = kit === 1 || kit === 3 ? NM + 1 : NM, ox = com ? g % LADO : this.ox, oy = com ? g >> 2 : this.oy; this.P.push(p[0], p[2], -p[1]); this.N.push(n[0], n[2], -n[1]); this.U.push((ox + u[0]) / LADO, (oy + u[1]) / LADO); this.K.push(kit || 0); if (this.rueda) this.R.push(...this.rueda, u === MUE.gom ? 0 : 1); else this.R.push(0, 0, 0, 0); return this.P.length / 3 - 1; }
  tri(a, b, c) { if (a === b || b === c || a === c) return; const P = this.P, N = this.N, e = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], A = e(a), B = e(b), C = e(c), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...n) < 1e-7) return; const s = i => N[i * 3] * n[0] + N[i * 3 + 1] * n[1] + N[i * 3 + 2] * n[2]; if (s(a) + s(b) + s(c) >= 0) this.I.push(a, b, c); else this.I.push(a, c, b); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  /* recuadro plano con textura de la baldosa común */
  cuadro(Q, r, kit) { const [a, b, , d] = Q, u = b.map((v, i) => v - a[i]), v = d.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, uv = r.length === 2 ? [r, r, r, r] : [[r[0], r[3]], [r[2], r[3]], [r[2], r[1]], [r[0], r[1]]], i = Q.map((q, k) => this.v(q, n.map(e => e / l), uv[k], 1, kit)); this.quad(...i); }
  caja(x0, x1, y0, y1, z0, z1, u, kit, frente) { const q = (x, y, z) => [x, y, z]; for (const [Q, r] of [[[q(x1, y0, z0), q(x1, y1, z0), q(x1, y1, z1), q(x1, y0, z1)], frente], [[q(x0, y1, z0), q(x0, y0, z0), q(x0, y0, z1), q(x0, y1, z1)], frente], [[q(x0, y0, z0), q(x1, y0, z0), q(x1, y0, z1), q(x0, y0, z1)]], [[q(x1, y1, z0), q(x0, y1, z0), q(x0, y1, z1), q(x1, y1, z1)]], [[q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1)]]]) this.cuadro(Q, r || u, kit); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('aKit', new THREE.Float32BufferAttribute(this.K, 1)); g.setAttribute('aRueda', new THREE.Float32BufferAttribute(this.R, 4)); g.setIndex(this.I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .7, 0), 3.2); return g; }
}
function modela(k, nivel) {
  const m = MODELOS[k], { L, W, H } = m, B = new Malla(k), w = ancho(m), C = contorno(m, [4, 2, 1][nivel]), n = C.length, cx = L / 2, V = VISTA(1, m), uv = (q, a, b) => [V[q][0] + V[q][2] * (a - V[q][4]) / (V[q][5] - V[q][4]), V[q][1] + V[q][3] * (1 - (b - V[q][6]) / (V[q][7] - V[q][6]))];
  /* normal hacia dentro del contorno */
  const nor = C.map((p, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; if (i < 2) return [1, 0]; if (i > n - 3) return [-1, 0]; return [dz / l, -dx / l]; }), T = nivel === 0 ? [0, .3, .58, .8, 1] : nivel === 1 ? [0, .6, 1] : [0, 1], A = nivel === 0 ? [.3, .62, 1] : nivel === 1 ? [.6, 1] : [1];
  const fila = C.map((p, i) => { const e = nor[i][0] * nor[i][0], delante = p[0] > L * .72, tr = m.platon && p[0] < 1.7, c = tr ? .012 : lerp(.045, delante ? .13 : .075, e), r = lerp(p[1] > H * .8 ? .075 : .05, delante ? .11 : .08, e); const E = [p[0] + nor[i][0] * (c + r), Math.max(p[1] + nor[i][1] * (c + r), .16)], we = w(E[0], E[1]), f = [];
    for (const t of T) f.push([p[0] + nor[i][0] * c * t * t, (we - r) * t, p[1] + nor[i][1] * c * t * t]); for (const a of A) { const s = Math.sin(a * PI / 2), q = 1 - Math.cos(a * PI / 2); f.push([p[0] + nor[i][0] * (c + r * q), we - r + r * s, Math.max(p[1] + nor[i][1] * (c + r * q), .16)]); } return { f, E, we }; });
  const M = T.length + A.length, F = fila.map(q => q.f);
  const nl = (x, z) => { const h = .025, gx = (w(x + h, z) - w(x - h, z)) / (2 * h), gz2 = (w(x, z + h) - w(x, z - h)) / (2 * h), l = Math.hypot(1, gx, gz2); return [-gx / l, 1 / l, -gz2 / l]; };
  const nt = (i, j) => { const a = F[Math.max(0, i - 1)][j], b = F[Math.min(n - 1, i + 1)][j], c = j ? F[i][j - 1] : [F[i][1][0], -F[i][1][1], F[i][1][2]], d = F[i][Math.min(M - 1, j + 1)], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; let q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...q) || 1, s = q[0] * -nor[i][0] + q[2] * -nor[i][1] < 0 ? -1 : 1; q = q.map(e => e / l * s); if (j === M - 1) { const e = nl(fila[i].E[0], fila[i].E[1]); q = q.map((o, g) => o * .35 + e[g] * .65); } return q; };
  const Nt = F.map((f, i) => f.map((_, j) => nt(i, j)));
  /* cada tramo del contorno toma la vista que mejor lo mira */
  const vista = i => { const a = C[i], b = C[i + 1], x = (a[0] + b[0]) / 2, dx = Math.abs(b[0] - a[0]), dz = Math.abs(b[1] - a[1]); if (x > m.par[0][0] + .1) return dz > dx * .75 || x > L - .3 ? 'f' : 'a'; if (x < m.lun[1][0] + .1 && dz > dx * 1.1) return 't'; return x < .2 && a[1] < m.out[4][1] ? 't' : 'a'; };
  for (const s of [1, -1]) for (let i = 0; i < n - 1; i++) { const q = vista(i), pon = ii => F[ii].map((p, j) => { const N = Nt[ii][j]; return B.v([p[0] - cx, p[1] * s, p[2]], [N[0], N[1] * s, N[2]], q === 'a' ? uv('a', C[ii][0], p[1]) : uv(q, p[1] * s * (q === 'f' ? 1 : -1), q === 'f' ? p[2] : C[ii][1])); }), a = pon(i), b = pon(i + 1); for (let j = 0; j < M - 1; j++) B.quad(a[j], b[j], b[j + 1], a[j + 1]); }
  /* costados: una columna por punto del contorno, con una fila justo en la cintura */
  const x0 = C[0][0] + .06, x1 = C[n - 1][0] - .1, n1 = [4, 2, 1][nivel], n2 = [11, 4, 2][nivel];
  for (const s of [1, -1]) { let ant = null; for (let i = 0; i < n; i++) { const [ex, ez] = fila[i].E, xb = clamp(ex, x0, x1), zb = Math.min(ez, lerp(C[0][1], C[n - 1][1], ex / L)), c = Math.min(ez, enLinea(m.cin, ex)), col = []; for (let j = 0; j <= n1 + n2; j++) { const z = j <= n1 ? lerp(ez, c, j / n1) : lerp(c, zb, (j - n1) / n2), x = lerp(ex, xb, ez > zb ? (ez - z) / (ez - zb) : 0), N = nl(x, z), y = j === 0 ? fila[i].we : w(x, z); col.push(B.v([x - cx, y * s, z], [N[0], N[1] * s, N[2]], uv('s', x, z))); } if (ant) for (let j = 0; j < n1 + n2; j++) B.quad(ant[j], col[j], col[j + 1], ant[j + 1]); ant = col; } }
  /* piso */
  const zp = Math.min(m.out[0][1], m.out[m.out.length - 1][1]) + .07; { const z = zp - .04, y = W / 2 * .88; B.cuadro([[x1 - cx, -y, z], [x0 - cx, -y, z], [x0 - cx, y, z], [x1 - cx, y, z]], MUE.jun); }
  /* ruedas */
  const RU = RIN(m.rin % 12), uc = [(RU[0] + RU[2]) / 2, (RU[1] + RU[3]) / 2], ur = .122, NR = [22, 12, 6][nivel], ga = m.suv ? .24 : .185;
  for (const xr of [m.wr, m.wf]) for (const s of [1, -1]) { const yo = w(xr, m.r * 2 + .08) - .022, R = m.r, X = xr - cx, P = (a, r, y) => [X + Math.cos(a) * r, s * y, R + Math.sin(a) * r];
    if (nivel < 2) B.rueda = [X, R, -s * (yo - ga / 2)]; /* estos puntos ruedan, y los de adelante giran con la dirección */
    if (nivel === 0) { const an = [[.0, -.034, 0], [.64, -.03, 0], [.7, -.004, 0], [.86, 0, 0], [.955, -.012, 1], [1, -.036, 1], [1, -.036, 2], [1, -ga, 2]]; const C2 = an.map(([r, y, g]) => Array.from({ length: NR + 1 }, (_, i) => { const a = i / NR * 2 * PI, nn = g > 1 ? [Math.cos(a), 0, Math.sin(a)] : g ? [Math.cos(a) * .6, s * .8, Math.sin(a) * .6] : [0, s, 0]; return B.v(P(a, r * R, yo + y), nn, g > 1 ? MUE.gom : [uc[0] + Math.cos(a) * ur * r, uc[1] - Math.sin(a) * ur * r], 1); })); for (let q = 0; q < an.length - 1; q++) if (q !== 5) for (let i = 0; i < NR; i++) B.quad(C2[q][i], C2[q][i + 1], C2[q + 1][i + 1], C2[q + 1][i]); }
    else { const c = B.v(P(0, 0, yo - .02), [0, s, 0], uc, 1), a = Array.from({ length: NR + 1 }, (_, i) => B.v(P(i / NR * 2 * PI, R, yo), [0, s, 0], [uc[0] + Math.cos(i / NR * 2 * PI) * ur, uc[1] - Math.sin(i / NR * 2 * PI) * ur], 1)); for (let i = 0; i < NR; i++) B.tri(c, a[i], a[i + 1]); if (nivel === 1) { const q = y => Array.from({ length: NR + 1 }, (_, i) => B.v(P(i / NR * 2 * PI, R, y), [Math.cos(i / NR * 2 * PI), 0, Math.sin(i / NR * 2 * PI)], MUE.gom, 1)), a = q(yo), b = q(yo - ga); for (let i = 0; i < NR; i++) B.quad(a[i], a[i + 1], b[i + 1], b[i]); } }
    B.rueda = null;
    /* el guardabarros por dentro: bóveda y fondo negros */
    const Ra = R + (m.suv ? .085 : .06), a0 = Math.asin(clamp((zp - R) / Ra, -1, 1)), nb = nivel === 0 ? 14 : nivel === 1 ? 8 : 0; if (nb) { const q = y => Array.from({ length: nb + 1 }, (_, i) => { const a = lerp(a0, PI - a0, i / nb); return B.v(P(a, Ra, y), [-Math.cos(a), 0, -Math.sin(a)], MUE.jun, 1); }), a = q(yo + .015), b = q(yo - .34); for (let i = 0; i < nb; i++) B.quad(a[i], a[i + 1], b[i + 1], b[i]); }
    const y = s * (yo - (nivel === 2 ? .03 : .33)), Q = [[X - Ra, y, zp], [X + Ra, y, zp], [X + Ra, y, R + Ra], [X - Ra, y, R + Ra]]; B.cuadro(s < 0 ? Q : [Q[1], Q[0], Q[3], Q[2]], MUE.jun); }
  /* espejos */
  if (nivel < 2) { const xe = m.pt[0] - .1, ze = enLinea(m.cin, xe) + .1, ye = w(xe, ze) + .1, a = nivel ? 5 : 9, b = nivel ? 3 : 6; for (const s of [1, -1]) { const V2 = []; for (let j = 0; j <= b; j++) { const f = j / b * PI, r = []; for (let i = 0; i <= a; i++) { const t = i / a * 2 * PI, N = [Math.sin(f) * Math.cos(t), Math.sin(f) * Math.sin(t), Math.cos(f)], g = v => Math.sign(v) * Math.pow(Math.abs(v), .72), x = Math.max(g(N[0]) * .09, -.045); r.push(B.v([xe - cx + x, s * (ye + g(N[1]) * .105), ze + g(N[2]) * (m.suv ? .095 : .075)], [N[0], N[1] * s, N[2]], x < -.03 ? MUE.esp : j > b * .72 ? MUE.neg : MUE.pin, 1)); } V2.push(r); } for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) B.quad(V2[j][i], V2[j][i + 1], V2[j + 1][i + 1], V2[j + 1][i]); if (!nivel) B.caja(xe - cx - .03, xe - cx + .04, s > 0 ? ye - .13 : -ye + .05, s > 0 ? ye - .05 : -ye + .13, ze - .07, ze - .03, MUE.neg); } }
  /* alerón, barras de techo y antena */
  if (nivel < 2) {
    const techo = x => { let z = 0; for (let i = 1; i < n; i++) if (C[i - 1][0] <= x && C[i][0] >= x && C[i][1] > H * .75) z = lerp(C[i - 1][1], C[i][1], (x - C[i - 1][0]) / (C[i][0] - C[i - 1][0] || 1)); return z; };
    if ((m.corto || m.suv || m.id === 'carens') && !m.platon && m.id !== 'atos') { const [ax, az] = m.lun[1], y = m.lun[3] - .02, zt = techo(ax + .2) - .012, Q = [[ax - .1 - cx, -y, az + .03], [ax + .2 - cx, -y, zt - .03], [ax + .2 - cx, 0, zt + .012], [ax - .1 - cx, 0, az + .062]], R2 = Q.map(q => [q[0], -q[1], q[2]]); B.cuadro(Q, MUE.pin); B.cuadro([R2[1], R2[0], R2[3], R2[2]], MUE.pin); for (const e of [1, -1]) { const a = [Q[0][0], 0, az + .062], b = [Q[0][0], y * e, az + .03], q = [a, b, [b[0] + .02, b[1], az + .005], [a[0] + .02, 0, az + .03]]; B.cuadro(e > 0 ? q : [q[1], q[0], q[3], q[2]], MUE.pin); } }
    if (m.rie) for (const s of [1, -1]) { const X = [.62, 1.0, 1.4, 1.8, 2.2].map(x => x * (m.pt[0] / 2.9)); for (let i = 0; i < 4; i++) { const h = [.03, .042, .045, .042, .028], y = w(1.6, H - .1) - .06, a = [X[i], techo(X[i]) - .07 + h[i]], b = [X[i + 1], techo(X[i + 1]) - .07 + h[i + 1]], q = (p, yy, d) => [p[0] - cx, s * yy, p[1] + d]; const tapa = [q(a, y, 0), q(b, y, 0), q(b, y - .035, 0), q(a, y - .035, 0)], lado = [q(a, y, -.03), q(b, y, -.03), q(b, y, 0), q(a, y, 0)]; B.cuadro(s < 0 ? tapa : tapa.reverse(), m.bar ? MUE.neg : MUE.cro); B.cuadro(s < 0 ? lado : [lado[1], lado[0], lado[3], lado[2]], m.bar ? MUE.neg : MUE.cro); const den = lado.map(v => [v[0], v[1] - s * .035, v[2]]); B.cuadro(s > 0 ? [den[1], den[0], den[3], den[2]] : den, m.bar ? MUE.neg : MUE.cro); } }
    if (nivel === 0) { const xa = m.platon ? 3.0 : m.lun[1][0] + .16, z = techo(xa); for (const [a, b] of [[.006, 0], [0, .006]]) for (const e of [1, -1]) { const Q = [[xa - cx + a, b, z - .02], [xa - cx - a, -b, z - .02], [xa - cx - a - .1, -b, z + .2], [xa - cx + a - .1, b, z + .2]]; B.cuadro(e > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]], MUE.neg); } } }
  /* placas: amarilla la particular y blanca la del taxi (servicio público) */
  if (nivel < 2) for (const [kit, r] of [[1, PLA(k % 4, 0)], [3, PLA(k % 4, 1)]]) { const en = (z, del) => { let x = del ? -9 : 9; for (let i = 1; i < n; i++) { const a = C[i - 1], b = C[i]; if ((a[1] - z) * (b[1] - z) <= 0 && a[1] !== b[1] && (del ? a[0] > L / 2 : a[0] < L / 2)) x = (del ? Math.max : Math.min)(x, lerp(a[0], b[0], (z - a[1]) / (b[1] - a[1]))); } return x - cx; }, h = .08;
    { const z = m.plf, a = Math.max(en(z - h, 1), en(z + h, 1)) + .014; B.cuadro([[a, -.165, z - h], [a, .165, z - h], [a, .165, z + h], [a, -.165, z + h]], r, kit); } { const z = m.plt, a = en(z - h, 0) - .014, b = en(z + h, 0) - .014; B.cuadro([[a, .165, z - h], [a, -.165, z - h], [b, -.165, z + h], [b, .165, z + h]], r, kit); } }
  /* el taxi: aviso en el techo y letreros de servicio público */
  if (m.taxi) { const xt = m.par[1][0] - .32 - cx; B.caja(xt - .07, xt + .07, -.27, .27, H - .02, H + .12, MUE.pin, 2, ROT.taxi);
    if (!nivel) { const calco = (xa, xb, za, zb, r) => { for (const s of [1, -1]) { const N = 4, G2 = []; for (let j = 0; j <= 1; j++) G2.push(Array.from({ length: N + 1 }, (_, i) => { const x = lerp(xa, xb, i / N), z = lerp(za, zb, j), N2 = nl(x, z), u = s < 0 ? i / N : 1 - i / N; return B.v([x - cx, s * (w(x, z) + .005), z], [N2[0], N2[1] * s, N2[2]], [lerp(r[0], r[2], u), lerp(r[3], r[1], j)], 1, 2); })); for (let i = 0; i < N; i++) B.quad(G2[0][i], G2[0][i + 1], G2[1][i + 1], G2[1][i]); } };
      const xm = (m.pt[0] + m.pt[1]) / 2; calco(xm - .42, xm + .42, .47, .55, ROT.sp); calco(xm - .07, xm + .07, .6, .74, ROT.esc); calco(m.wr - .12, m.wr + .2, m.r * 2 + .2, m.r * 2 + .27, ROT.num);
      const [a, b] = m.lun, q = (t, y) => { const e = b[0] - a[0], f = b[1] - a[1], l = Math.hypot(e, f); return [lerp(a[0], b[0], t) - f / l * .03 - cx, y, lerp(a[1], b[1], t) + e / l * .03]; }; B.cuadro([q(.68, .4), q(.68, -.4), q(.92, -.4), q(.92, .4)], ROT.lun, 2); } }
  return B.geo();
}

/* ───────── dónde están ───────── */
const C0 = 80, celdas = new Map(), vivos = [], clave = (x, y) => Math.floor(x / C0) * 100003 + Math.floor(y / C0), qY = new THREE.Quaternion(), qP = new THREE.Quaternion(), eY = new THREE.Vector3(0, 1, 0), eZ = new THREE.Vector3(0, 0, 1), vP = new THREE.Vector3(), vS = new THREE.Vector3(1, 1, 1), m4 = new THREE.Matrix4(), cT = new THREE.Color();
let sucio = true;
const reparte = (L, r) => { let s = 0; for (const e of L) s += e; r *= s; for (let i = 0; i < L.length; i++) if ((r -= L[i]) < 0) return i; return L.length - 1; };
const PT = MODELOS.map(m => m.taxi), PC = MODELOS.map(m => m.calle), PK = MODELOS.map(m => (m.corto ? m.calle : 0)), PR = COLORES.map(c => c[1]);
/* qué carro toca en un sitio: siempre el mismo para el mismo punto */
export function ficha(x, y, taxi, corto) { const k = reparte(taxi ? PT : corto ? PK : PC, azar(x, y, 1)), col = taxi ? AMARILLO : MODELOS[k].id === 'hilux' && azar(x, y, 3) < .6 ? COLORES[0][0] : COLORES[reparte(PR, azar(x, y, 2))][0]; return { k, col }; }
function* cerca(x, y, r) { for (let i = Math.floor((x - r) / C0); i <= Math.floor((x + r) / C0); i++) for (let j = Math.floor((y - r) / C0); j <= Math.floor((y + r) / C0); j++) { const c = celdas.get(i * 100003 + j); if (c) yield* c; } }
/* un carro quieto en p (metros del mapa), con el morro hacia dir. z: cota de las llantas (por defecto, el suelo). Devuelve su ficha, para quitar() */
export function poner(p, dir, z, o) {
  const x = p[0], y = p[1], l = Math.hypot(dir[0], dir[1]) || 1, dx = dir[0] / l, dy = dir[1] / l, h = suelo(x, y); if (z === undefined) z = h + .02;
  let corto = false; for (const c of cerca(x, y, 7)) { const a = (c.x - x) * dx + (c.y - y) * dy, b = (c.x - x) * -dy + (c.y - y) * dx; if (Math.abs(b) < 1.5 && Math.abs(a) < 5.4) { corto = true; break; } }
  const taxi = !!(o && o.taxi), f = ficha(x, y, taxi, corto || (o && o.corto)), m = MODELOS[f.k];
  /* cuestas: el carro se inclina con la calle si está apoyado en el suelo (sobre un tablero de puente, no) */
  const e = m.L * .3, za = suelo(x + dx * e, y + dy * e), zb = suelo(x - dx * e, y - dy * e), as = ASIENTO.get(claveAs(x, y)); let pend = Math.abs(z - h) < .45 ? clamp(Math.atan2(za - zb, 2 * e), -.24, .24) : 0; if (as) { z += as[0]; pend = Math.atan(as[1]); }
  const c = { x, y, z, dx, dy, k: f.k, col: f.col, taxi: taxi ? 1 : 0, luz: o && o.luz ? 1 : 0, pla: (azar(x, y, 4) * 16) | 0, L: m.L, W: m.W, m: new THREE.Matrix4() }; qY.setFromAxisAngle(eY, Math.atan2(dy, dx)); qP.setFromAxisAngle(eZ, pend); c.m.compose(vP.set(x, z, -y), qY.multiply(qP), vS); c.cl = clave(x, y); (celdas.get(c.cl) || celdas.set(c.cl, []).get(c.cl)).push(c); CARROS.n++; sucio = true; return c;
}
export function quitar(L) { for (const c of L) { const q = celdas.get(c.cl), i = q ? q.indexOf(c) : -1; if (i >= 0) { q.splice(i, 1); CARROS.n--; } } sucio = true; }
CARROS.todos = () => [...celdas.values()].flat();
/* carros quietos a menos de r metros, para los choques: z es el piso bajo las ruedas y (fx, fy) hacia dónde mira. También queda en W.carrosCerca */
export const carrosCerca = (x, y, r) => { const L = []; for (const c of cerca(x, y, r)) if (Math.hypot(c.x - x, c.y - y) < r) L.push({ x: c.x, y: c.y, z: c.z, fx: c.dx, fy: c.dy, largo: c.L, ancho: c.W, alto: MODELOS[c.k].H }); return L; };
W.carrosCerca = carrosCerca;
/* medidas de un modelo, y el carro quieto más cercano a un punto (la ficha que entiende quitar()), para poder robarlo */
export const modelo = k => MODELOS[k];
export function carroEn(x, y, r) { let b = null, bd = r; for (const c of cerca(x, y, r + 3)) { const dx = x - c.x, dy = y - c.y, d = Math.hypot(Math.max(0, Math.abs(dx * c.dx + dy * c.dy) - c.L / 2), Math.max(0, Math.abs(-dx * c.dy + dy * c.dx) - c.W / 2)); if (d < bd) { bd = d; b = c; } } return b; }
/* las llantas ruedan lo que avanza el carro: c.rod es el ángulo y c.barre cuánto se emborronan los radios. En cada cuadro no pasan de .42 rad,
   porque con cinco radios más de eso se vería como si rodaran al revés */
export function rueda(c, v, r, dt) { const a = v * dt / r; c.rod = ((c.rod || 0) + .42 * Math.tanh(a / .42)) % (2 * PI); c.barre = Math.min(.55, Math.max(0, Math.abs(v) / r * .016 - .08)); }
/* los que se mueven: f(pon) se llama en cada cuadro y apunta con pon(matriz, modelo, color, taxi, placa, c) los que haya que dibujar */
export const vivo = f => { vivos.push(f); };

/* ───────── repartirlos ───────── */
const CUPO = [64, 220, 700], RAD = [34, 130, 950], NIV = [];
export function initCarros() {
  if (CARROS.listo) return; CARROS.mat = material(); const g = CARROS.grupo = new THREE.Group(); g.name = 'carros'; g.userData.sinChoque = true;
  for (let n = 0; n < 3; n++) { let t = 0; NIV.push(MODELOS.map((m, k) => { const geo = modela(k, n), N = CUPO[n], im = new THREE.InstancedMesh(geo, CARROS.mat, N); t += geo.index.count / 3; geo.setAttribute('aTipo', new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2)); geo.setAttribute('aRod', new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3)); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = n < 2; im.receiveShadow = n < 2; im.matrixAutoUpdate = false; im.userData.sinChoque = true; g.add(im); return { im, n0: 0, tope: N, tocado: false }; })); CARROS.tri.push(Math.round(t / NM)); }
  /* sombra de contacto: una mancha suave bajo cada carro cercano, que lo asienta en la calle también a la sombra y de noche */
  { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.filter = 'blur(7px)'; x.fillStyle = '#000'; x.fillRect(12, 12, 104, 40); const N = CUPO[0] * 5; MANCHA = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.26, 1.62).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x000000, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), N); MANCHA.count = 0; MANCHA.frustumCulled = false; MANCHA.matrixAutoUpdate = false; MANCHA.renderOrder = 1; MANCHA.userData.sinChoque = true; g.add(MANCHA); }
  G.scene.add(g); CARROS.listo = true;
}
let MANCHA = null; const mL = new THREE.Matrix4();
const ult = { x: 1e9, y: 0, z: 0, fx: 0, fy: 0, fz: 0 }, dirC = new THREE.Vector3();
function mete(n, mat, k, col, taxi, luz, pla, c) { const e = NIV[n][k], im = e.im, i = im.count; if (i >= e.tope) return; im.setMatrixAt(i, mat); im.setColorAt(i, cT.setHex(col)); const a = im.geometry.attributes.aTipo; a.array[i * 2] = taxi; a.array[i * 2 + 1] = luz + 2 * (pla || 0); const r = im.geometry.attributes.aRod; r.array[i * 3] = c && c.rod || 0; r.array[i * 3 + 1] = c && c.vira || 0; r.array[i * 3 + 2] = c && c.barre || 0; im.count = i + 1; e.tocado = true; }
/* las manchas salen de los dos primeros niveles ya repartidos */
function manchas() { let k = 0; const N = MANCHA.instanceMatrix.count; for (let n = 0; n < 2; n++) for (let q = 0; q < NM; q++) { const im = NIV[n][q].im, m = MODELOS[q]; for (let i = 0; i < im.count && k < N; i++) { im.getMatrixAt(i, m4); mL.makeScale(m.L, 1, m.W); mL.elements[13] = .035; MANCHA.setMatrixAt(k++, m4.multiply(mL)); } } MANCHA.count = k; MANCHA.visible = k > 0; MANCHA.instanceMatrix.needsUpdate = true; }
export function updateCarros(cam) {
  if (!CARROS.listo) return; uni.uNoche.value = G.night; const px = cam.position.x, pz = cam.position.y, py = -cam.position.z; cam.getWorldDirection(dirC); const { x: fx, y: fz } = dirC, fy = -dirC.z, zoom = Math.min(2.2, 1 / Math.tan(cam.fov * PI / 360) / 1.7);
  const lejos = Math.min(RAD[2], RAD[2] * zoom), nivel = d => (d < RAD[0] * zoom ? 0 : d < RAD[1] * zoom ? 1 : 2), ve = (dx, dy, dz, d) => d < 55 || dx * fx + dy * fy + dz * fz > d * .2 - 12;
  /* los quietos solo se reparten otra vez cuando la cámara se mueve o gira lo bastante, o cambia la ciudad de alrededor */
  if (sucio || Math.hypot(px - ult.x, py - ult.y, pz - ult.z) > 5 || fx * ult.fx + fy * ult.fy + fz * ult.fz < .996) { sucio = false; Object.assign(ult, { x: px, y: py, z: pz, fx, fy, fz });
    for (const N of NIV) for (const e of N) { e.im.count = 0; e.tocado = e.n0 > 0; }
    const ci = Math.floor(px / C0), cj = Math.floor(py / C0), nr = Math.ceil(lejos / C0); for (let r = 0; r <= nr; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j += Math.abs(i) === r || r === 0 ? 1 : 2 * r) { const q = celdas.get((ci + i) * 100003 + cj + j); if (!q) continue; for (const c of q) { const dx = c.x - px, dy = c.y - py, dz = c.z - pz, d = Math.hypot(dx, dy, dz); if (d < lejos && ve(dx, dy, dz, d)) mete(nivel(d), c.m, c.k, c.col, c.taxi, c.luz, c.pla); } }
    for (const N of NIV) for (const e of N) e.n0 = e.im.count; }
  else for (const N of NIV) for (const e of N) e.im.count = e.n0;
  const pon = (mat, k, col, taxi, pla, c) => { const E = mat.elements, dx = E[12] - px, dy = -E[14] - py, dz = E[13] - pz, d = Math.hypot(dx, dy, dz); if (d < lejos * 1.6 && ve(dx, dy, dz, d)) mete(nivel(d), mat, k, col, taxi ? 1 : 0, 1, pla, c); }; for (const f of vivos) f(pon, cam);
  let t = 0, cambia = false; for (const N of NIV) for (const e of N) { const im = e.im; im.visible = im.count > 0; t += im.count; if (e.tocado) { e.tocado = false; cambia = true; const { aTipo: a, aRod } = im.geometry.attributes; for (const q of [im.instanceMatrix, im.instanceColor, a, aRod]) { q.clearUpdateRanges(); q.addUpdateRange(0, im.count * q.itemSize); q.needsUpdate = true; } } } if (cambia) manchas(); CARROS.dibujados = t;
}
