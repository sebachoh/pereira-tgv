/* El articulado del Megabús de Pereira: un Busscar Urbanuss Pluss de 18,1 m, como los que se ven en las fotos de calle de 2024-2026.
   Verde pasto con el rombo y «MEGABÚS», tablero de luces, limpiabrisas colgados de arriba, cuatro puertas dobles solo por la izquierda (el lado
   de las estaciones), fuelle gris con su aro central y 48 sillas, ocho de ellas azules.

   · Son dos cajas de verdad unidas por el fuelle: cada una va sobre sus ejes y en las curvas el bus se dobla (pon()).
   · Costados, frente y trasera van pintados en un atlas; los vidrios son huecos de verdad, así que se ve el interior.
   · Tres niveles de detalle según la distancia: con interior, sin interior y de lejos (updateMegabuses()).

   Ejes de cada caja: x hacia delante, y a la izquierda, z hacia arriba desde el piso. El cero de x es el centro del bus estirado.
   Estimado, porque no hay plano: la posición exacta de puertas y ejes, y el reparto de las sillas. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { G } from './scene.js';

const PI = Math.PI, V3 = THREE.Vector3;
/* ejes, articulación y extremos (m) */
export const EJES = [6.4, 1.1, -5.75], JUNTA = -.75, LARGO = 9.05, ANCHO = 1.27, PISO = .92, FD = -.2, RD = -1.3;
const X0F = 8.5, X0T = -8.87, RR = .5, ZEJE = .5, ARCO = .63;
/* media sección de la caja: [y, z] del faldón al centro del techo; DF y DT, cuánto sobresalen el frente y la trasera a esa altura */
const SEC = [[1.232, .3], [1.25, .42], [1.25, 1.2], [1.25, 2.1], [1.236, 2.72], [1.212, 2.88], [1.15, 3.0], [1.03, 3.1], [.8, 3.165], [.4, 3.195], [0, 3.205]], NS = 6;
const DF = [.45, .52, .55, .5, .39, .34, .27, .2, .15, .13, .12], DT = [.12, .17, .18, .17, .15, .14, .12, .1, .085, .08, .075];
const Z0 = .25, Z1 = 3.0, ZC = 3.22, S2 = 1.56;
/* vidrios [atrás, adelante] y puertas [centro] de cada costado: I izquierda, D derecha */
const PUERTAS = [4.75, 2.55, -3.2, -7.4], AP = .58, VZ0 = 1.62, VZ1 = 2.72, PZ0 = .9, PZ1 = 2.86;
const VID = { FD: [[.05, 1.45], [1.6, 3], [3.15, 4.55], [4.7, 6.1], [6.25, 7.4], [7.55, 8.36]], FI: [[.05, 1.75], [3.35, 3.95], [5.55, 6.95], [7.15, 8.36]], RD: [[-2.85, -1.5], [-4.4, -3], [-5.95, -4.55], [-7.5, -6.1], [-8.72, -7.65]], RI: [[-2.42, -1.5], [-5.25, -4], [-6.62, -5.4], [-8.75, -8.2]] };

export const MBUS = { listo: false, grupo: null, L: [], mats: null, tri: 0, cerca: 0, dentro: null };

/* ───────── el atlas: color (con los huecos en transparente), aspereza y metal, luz, y huecos aparte para el forro ───────── */
const AT = { w: 4096, h: 2048 }, PXM = 200, PXF = 280;
const REG = { FD: [0, 0, FD, X0F], FI: [0, 556, FD, X0F], RD: [1760, 0, X0T, RD], RI: [1760, 556, X0T, RD], fr: [0, 1120], tr: [890, 1120], rin: [1790, 1120, 300], piso: [2110, 1120, 256], tela: [2380, 1120, 128], fuelle: [2520, 1120, 128] };
/* materiales lisos: una casilla blanca cada uno, que tiñe el color de vértice. [aspereza, metal, luz] */
const LISO = { pintura: [.27, .12], goma: [.92, 0], negro: [.42, .05], plast: [.62, 0], metal: [.36, .85], cromo: [.12, 1], tela: [.95, 0], piel: [.7, 0], luzB: [.3, 0, '#fff2d8'], luzR: [.3, 0, '#ff1a10'], luzA: [.3, 0, '#ff8a12'], techo: [.5, 0, '#cfd8dc'] };
const casilla = k => { const i = Object.keys(LISO).indexOf(k); return [3400 + (i % 4) * 80, 1130 + (i >> 2) * 80]; };
const VERDE = '#3f9733', OSC = '#101214';

class Lienzo {
  constructor(k) { this.k = k; this.q = [k, k / 2, k / 2, k / 2]; this.c = this.q.map((s, i) => { const c = document.createElement('canvas'); c.width = AT.w * s; c.height = AT.h * s; const x = c.getContext('2d'); if (i) { x.fillStyle = i === 1 ? 'rgb(255,160,0)' : i === 2 ? '#000' : '#fff'; x.fillRect(0, 0, c.width, c.height); } return x; }); this.base(); }
  base() { this.c.forEach((c, i) => c.setTransform(this.q[i], 0, 0, this.q[i], 0, 0)); }
  /* ventana en metros: u hacia la derecha de quien mira, v hacia arriba */
  abre(x, y, w, h, u0, v1, px) { this.c.forEach((c, i) => { const s = this.q[i]; c.save(); c.setTransform(s, 0, 0, s, 0, 0); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.setTransform(s * px, 0, 0, -s * px, s * (x - u0 * px), s * (y + v1 * px)); }); }
  cierra() { this.c.forEach(c => c.restore()); }
  /* M: [aspereza, metal, luz]; col null = solo cambia el material */
  _cada(col, M, f) { const m = M || [.27, .12]; this.c.forEach((c, i) => { if (i === 3 || (i === 0 && !col)) return; c.fillStyle = c.strokeStyle = i === 0 ? col : i === 1 ? `rgb(255,${m[0] * 255 | 0},${m[1] * 255 | 0})` : m[2] || '#000'; f(c, i); }); }
  _ruta(c, P, r) { const n = P.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.beginPath(); if (!r) { P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); return; } c.moveTo(...m(P[n - 1], P[0])); for (let i = 0; i < n; i++) c.arcTo(...P[i], ...P[(i + 1) % n], r); c.closePath(); }
  poli(P, col, M, r) { this._cada(col, M, c => { this._ruta(c, P, r); c.fill(); }); }
  rect(u0, v0, u1, v1, col, M, r) { this.poli([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], col, M, r); }
  borde(u0, v0, u1, v1, r, w, col, M) { this._cada(col, M, c => { c.lineWidth = w; this._ruta(c, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], r); c.stroke(); }); }
  linea(P, w, col, M) { this._cada(col, M, c => { c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); }); }
  circ(u, v, r, col, M, rv) { this._cada(col, M, c => { c.beginPath(); c.ellipse(u, v, r, rv || r, 0, 0, 7); c.fill(); }); }
  /* un hueco: transparente en el color y negro en el lienzo del forro */
  hueco(P, r) { for (const i of [0, 3]) { const c = this.c[i]; c.save(); if (!i) c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; this._ruta(c, P, r); c.fill(); c.restore(); } }
  huecoArco(u, v, r) { for (const i of [0, 3]) { const c = this.c[i]; c.save(); if (!i) c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.beginPath(); c.arc(u, v, r, 0, 7); c.rect(u - r, 0, r * 2, v); c.fill(); c.restore(); } }
  tapa(u0, v0, u1, v1) { const c = this.c[3]; c.fillStyle = '#fff'; c.fillRect(u0, v0, u1 - u0, v1 - v0); }
  /* sombra o suciedad: solo el color, y nunca sobre un hueco */
  velo(P, col, r) { const c = this.c[0]; c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = col; this._ruta(c, P, r); c.fill(); c.restore(); }
  texto(s, u, v, h, col, M, o = {}) { this._cada(col, M, c => { c.save(); c.translate(u, v); if (o.incl) c.transform(1, 0, o.incl, 1, 0, 0); c.scale(h / 100 * (o.k || 1), -h / 100); c.font = (o.f || '700') + ' 100px ' + (o.t || '"Barlow Condensed", "Arial Narrow", Arial, sans-serif'); c.textAlign = o.a || 'center'; c.textBaseline = 'alphabetic'; c.fillText(s, 0, 0); c.restore(); }); }
}
/* el rombo de Megabús como va en los buses: amarillo arriba y abajo, y la M en zigzag blanca entre dos rojas */
function rombo(L, u, v, a, b) {
  const R = [[u, v + b], [u + a, v], [u, v - b], [u - a, v]], am = '#f4b423', ro = '#d8342b', bl = '#f3f3f0', zz = (d, w, col) => { const P = [[-1.1, -.16], [-.5, .3], [0, -.16], [.5, .3], [1.1, -.16]].map(q => [u + q[0] * a, v + (q[1] + d) * b]); L.linea(P, w * b, col); };
  L.poli(R, am); for (const c of L.c.slice(0, 3)) { c.save(); L._ruta(c, R); c.clip(); }
  zz(-.02, .78, ro); zz(-.02, .27, bl); for (const c of L.c.slice(0, 3)) c.restore();
}
function costado(L, id, R) {
  const [px, py, xa, xb] = REG[id], izq = id[1] === 'I', del = id[0] === 'F', q = x => (izq ? -x : x), u0 = izq ? -xb : xa, w = (xb - xa) * PXM, h = (Z1 - Z0) * PXM;
  L.abre(px, py, w, h, u0, Z1, PXM); const rc = (a, z0, b, z1, ...o) => L.rect(Math.min(q(a), q(b)), z0, Math.max(q(a), q(b)), z1, ...o), ln = (P, ...o) => L.linea(P.map(p => [q(p[0]), p[1]]), ...o), J = '#1c5f22';
  rc(xa, Z0, xb, Z1, VERDE);
  /* juntas de las láminas, molduras y tapas de los cajones */
  ln([[xa, 1.5], [xb, 1.5]], .008, J); ln([[xa, .98], [xb, .98]], .022, '#27822c'); ln([[xa, .968], [xb, .968]], .006, J); ln([[xa, 2.86], [xb, 2.86]], .02, '#278430'); ln([[xa, 2.9], [xb, 2.9]], .008, J);
  for (let x = Math.ceil(xa / 1.55) * 1.55; x < xb; x += 1.55) { ln([[x, .3], [x, 1.5]], .007, J); for (let z = 1.04; z < 1.48; z += .11) for (const d of [-.03, .03]) L.circ(q(x + d), z, .006, '#257c2a'); }
  const EJ = EJES.filter(e => e > xa && e < xb), lejos = x => EJ.every(e => Math.abs(e - x) > 1.05);
  for (let x = xa + .75; x < xb - .5; x += 1.02) if (lejos(x)) { L.borde(Math.min(q(x - .44), q(x + .44)), .42, Math.max(q(x - .44), q(x + .44)), .92, .04, .009, J); for (const d of [-.3, .3]) L.circ(q(x + d), .86, .022, '#1b1d1e', [.4, .5]); }
  /* rejillas del motor, junto al segundo eje, y del aire, atrás */
  const reja = (a, b, z0, z1) => { rc(a, z0, b, z1, OSC, [.7, 0], .02); for (let z = z0 + .035; z < z1 - .02; z += .042) rc(a + .03, z, b - .03, z + .016, '#3a3f3d', [.5, .4]); };
  if (del) { reja(2.0, 2.95, .42, .9); if (!izq) reja(-.1, .3, .42, .86); } else if (!izq) reja(-8.6, -7.4, .42, .92);
  /* el rombo y el nombre */
  if (del ? !izq : true) { const x = del ? 3.15 : izq ? -4.7 : -4.75; rombo(L, q(x), 1.24, .19, .24); if (!(izq && !del)) L.texto('MEGABÚS', q(x) + .27, 1.06, .42, '#f3f3f0', null, { a: 'left', f: '700', incl: .1, t: '"Barlow Condensed", "Arial Narrow", Impact, sans-serif' }); }
  /* avisos pequeños */
  L.texto('SALIDA DE EMERGENCIA', q(del ? 5.4 : -5.2), 1.535, .055, '#e9efe9'); if (izq && del) L.texto('INTEGRA S.A.', q(7.75), 1.36, .1, '#f3f3f0'); if (!izq) L.texto('www.megabus.gov.co', q(del ? .8 : -7.9), del ? 1.2 : 1.1, .085, '#f3f3f0');
  /* catadióptricos y luces de posición */
  for (let x = xa + .35; x < xb; x += 2.35) rc(x, 1.0, x + .13, 1.045, '#e8891a', [.25, 0, '#3a1a02'], .015);
  /* pasos de rueda: labio y hueco */
  for (const e of EJ) { pasoRueda(L, q(e)); }
  /* vidrios: marco de aluminio, caucho negro, travesaño y corredizas arriba */
  for (const [a, b] of VID[id]) { const c0 = Math.min(q(a), q(b)), c1 = Math.max(q(a), q(b)), cond = a > 7; const zb = cond && izq ? 1.42 : VZ0;
    L.rect(c0 - .055, zb - .055, c1 + .055, VZ1 + .055, '#0c0d0e', [.6, 0], .15); L.borde(c0 - .014, zb - .014, c1 + .014, VZ1 + .014, .115, .012, '#8d9493', [.3, .9]); L.hueco([[c0, zb], [c1, zb], [c1, VZ1], [c0, VZ1]], .1);
    const zt = 2.2, m = (c0 + c1) / 2; L.rect(c0, zt - .02, c1, zt + .02, '#17191a', [.5, .3]); L.tapa(c0, zt - .02, c1, zt + .02); if (c1 - c0 > .7) { L.rect(m - .014, cond ? zb : zt, m + .014, VZ1, '#17191a', [.5, .3]); L.tapa(m - .014, cond ? zb : zt, m + .014, VZ1); } }
  /* vanos de las puertas */
  if (izq) for (const p of PUERTAS) if (p > xa && p < xb) { const c0 = q(p) - AP, c1 = q(p) + AP; L.rect(c0 - .06, PZ0 - .05, c1 + .06, PZ1 + .05, '#141617', [.6, 0], .05); L.borde(c0 - .03, PZ0 - .03, c1 + .03, PZ1 + .03, .04, .012, '#6d7473', [.35, .8]); L.hueco([[c0, PZ0], [c1, PZ0], [c1, PZ1], [c0, PZ1]]); L.rect(c0 - .02, PZ0 - .1, c1 + .02, PZ0 - .055, '#e2b714', [.6, 0]); }
  /* polvo de la calle: más abajo y detrás de cada rueda */
  { const g = L.c[0].createLinearGradient(0, Z0, 0, 1.15); g.addColorStop(0, 'rgba(52,48,38,.62)'); g.addColorStop(.35, 'rgba(60,56,44,.26)'); g.addColorStop(1, 'rgba(60,56,44,0)'); L.velo([[u0, Z0], [u0 + xb - xa, Z0], [u0 + xb - xa, 1.15], [u0, 1.15]], g);
    for (const e of EJ) { const x = q(e - 1.1), gg = L.c[0].createRadialGradient(x, .45, .05, x, .45, .7); gg.addColorStop(0, 'rgba(48,44,36,.45)'); gg.addColorStop(1, 'rgba(48,44,36,0)'); L.velo([[x - .7, Z0], [x + .7, Z0], [x + .7, 1.15], [x - .7, 1.15]], gg); }
    for (let k = 0; k < 90; k++) { const x = u0 + R() * (xb - xa), z = 2.86 - R() * .1, l = .15 + R() * .7; L.velo([[x, z], [x + .008 + R() * .012, z], [x + .006, z - l]], 'rgba(30,40,28,' + (.05 + R() * .1).toFixed(2) + ')'); } }
  L.cierra();
}
function pasoRueda(L, u) { L.circ(u, ZEJE, ARCO + .06, '#24802a'); L.circ(u, ZEJE, ARCO + .035, '#3bab41'); L.circ(u, ZEJE, ARCO + .012, '#0d0e0f', [.8, 0]); L.huecoArco(u, ZEJE, ARCO); }

function frente(L) {
  const [px, py] = REG.fr; L.abre(px, py, S2 * 2 * PXF, (ZC - Z0) * PXF, -S2, ZC, PXF); const sim = f => { f(1); f(-1); }, J = '#1c5f22';
  L.rect(-S2, Z0, S2, ZC, VERDE);
  /* máscara negra del tablero y el parabrisas */
  L.poli([[-1.17, 1.32], [-.9, 1.14], [0, 1.06], [.9, 1.14], [1.17, 1.32], [1.19, 2.7], [1.1, 2.96], [-1.1, 2.96], [-1.19, 2.7]], '#0c0d0f', [.16, .1], .12);
  const PB = [[-1.13, 1.42], [-.86, 1.24], [0, 1.17], [.86, 1.24], [1.13, 1.42], [1.14, 2.6], [-1.14, 2.6]]; L.poli(PB.map(p => [p[0] * 1.012, p[1] + (p[1] > 2 ? .012 : -.014)]), '#a9b0b0', [.25, .9], .1); L.hueco(PB, .1); L.rect(-.028, 1.1, .028, 2.62, '#08090a', [.5, 0]); L.tapa(-.028, 1.1, .028, 2.62);
  L.hueco([[-.84, 2.66], [.84, 2.66], [.84, 2.9], [-.84, 2.9]], .03);
  /* rejilla curva bajo el parabrisas */
  for (let k = 0; k <= 64; k++) { const u = -1.02 + k * 2.04 / 64, z = 1.03 + Math.abs(u) ** 2.2 * .2; L.rect(u - .0155, z, u + .0155, z + .075, '#0e1011', [.7, 0]); L.rect(u - .004, z, u + .004, z + .075, '#6e7674', [.4, .6]); }
  L.linea([[-1.4, 1.32], [-1.12, 1.17], [-.6, 1.01], [0, .975], [.6, 1.01], [1.12, 1.17], [1.4, 1.32]], .012, J); L.linea([[-S2, .74], [-1.05, .74], [-.6, .68], [.6, .68], [1.05, .74], [S2, .74]], .014, J);
  /* faros: cuna oscura, baja y alta, direccional */
  sim(s => { L.poli([[s * .74, .8], [s * 1.0, .765], [s * 1.33, .83], [s * 1.35, .98], [s * 1.05, .99], [s * .76, .93]], '#20262a', [.15, .4], .05);
    for (const [u, r] of [[.86, .062], [1.045, .078]]) { L.circ(s * u, .875, r * 1.14, '#c4ccce', [.12, 1]); L.circ(s * u, .875, r, '#dfe6e8', [.08, .5, u > 1 ? '#fff0d0' : '#8a7c60']); L.circ(s * u, .875, r * .45, '#ffffff', [.05, .2, '#fff6e4']); }
    L.poli([[s * 1.15, .82], [s * 1.31, .85], [s * 1.33, .965], [s * 1.16, .965]], '#e07c16', [.15, 0, '#5a2602'], .025); });
  /* parachoques: la boca negra, la placa y los nombres */
  L.poli([[-1.0, .56], [-.5, .6], [.5, .6], [1.0, .56], [.72, .44], [-.72, .44]], '#101213', [.7, 0], .05); for (let k = -20; k <= 20; k++) L.rect(k * .034 - .004, .46, k * .034 + .004, .585, '#2b3030', [.6, .2]);
  sim(s => { L.circ(s * 1.12, .54, .055, '#c7cfd1', [.1, .9]); L.circ(s * 1.12, .54, .042, '#eef2f2', [.06, .3, '#40382a']); });
  rombo(L, .22, .86, .045, .06); L.texto('MEGABÚS', .29, .832, .075, '#f3f3f0', null, { a: 'left' }); L.texto('INTEGRA S.A.', -.3, .775, .04, '#f3f3f0');
  { const g = L.c[0].createLinearGradient(0, Z0, 0, .8); g.addColorStop(0, 'rgba(50,46,38,.55)'); g.addColorStop(1, 'rgba(50,46,38,0)'); L.velo([[-S2, Z0], [S2, Z0], [S2, .8], [-S2, .8]], g); }
  L.cierra();
}
function trasera(L) {
  const [px, py] = REG.tr, J = '#1c5f22', sim = f => { f(1); f(-1); }; L.abre(px, py, S2 * 2 * PXF, (ZC - Z0) * PXF, -S2, ZC, PXF); L.rect(-S2, Z0, S2, ZC, VERDE);
  L.rect(-1.06, 1.78, 1.06, 2.92, '#0c0d0f', [.2, .1], .1); L.hueco([[-.98, 1.86], [.98, 1.86], [.98, 2.58], [-.98, 2.58]], .09); L.hueco([[-.3, 2.65], [.3, 2.65], [.3, 2.86], [-.3, 2.86]], .02);
  /* tapa del motor con rejilla, pilotos en columna, tercera luz y parachoques */
  L.borde(-.92, .72, .92, 1.68, .05, .012, J); L.rect(-.8, .8, .8, 1.12, OSC, [.7, 0], .03); for (let z = .83; z < 1.1; z += .036) L.rect(-.77, z, .77, z + .013, '#3a3f3d', [.5, .4]); for (const u of [-.7, .7]) L.rect(u - .07, 1.6, u + .07, 1.63, '#1b1d1e', [.4, .5]);
  rombo(L, -.52, 1.38, .13, .17); L.texto('MEGABÚS', -.34, 1.27, .26, '#f3f3f0', null, { a: 'left' });
  sim(s => { L.rect(Math.min(s * 1.08, s * 1.3), .84, Math.max(s * 1.08, s * 1.3), 1.6, '#17191a', [.3, .1], .05); for (const [z, col, e] of [[1.48, '#b3131a', '#c40c08'], [1.31, '#c9151b', '#6a0504'], [1.14, '#dc7a14', '#2a1000'], [.97, '#dfe3e2', '#0c0c0c']]) { L.circ(s * 1.19, z, .078, '#3a3f40', [.2, .8]); L.circ(s * 1.19, z, .07, col, [.1, .1, e]); L.circ(s * 1.17, z + .022, .02, 'rgba(255,255,255,.5)', [.1, .1, e]); } });
  L.rect(-.22, 2.945, .22, 2.975, '#a01016', [.15, 0, '#4a0402']); L.rect(-1.5, .34, 1.5, .62, '#24802a', null, .06); L.linea([[-1.5, .64], [1.5, .64]], .016, J); sim(s => L.rect(Math.min(s * .7, s * .98), .5, Math.max(s * .7, s * .98), .55, '#c4161c', [.15, 0, '#1a0201']));
  L.texto('CONSERVE LA DISTANCIA', 0, .665, .04, '#f3f3f0'); L.texto('VEHÍCULO ARTICULADO · 18 m', 0, 1.715, .05, '#f3f3f0');
  { const g = L.c[0].createLinearGradient(0, Z0, 0, 1.7); g.addColorStop(0, 'rgba(42,38,32,.7)'); g.addColorStop(1, 'rgba(42,38,32,0)'); L.velo([[-S2, Z0], [S2, Z0], [S2, 1.7], [-S2, 1.7]], g); }
  L.cierra();
}
function menudo(L, R) {
  /* rin de acero: plato, ventanas ovaladas, tuercas y maza */
  { const [x, y, n] = REG.rin, k = n / .62; L.abre(x, y, n, n, -.31, .31, k); L.rect(-.31, -.31, .31, .31, '#a6acab', [.42, .75]); L.circ(0, 0, .295, '#c0c5c3', [.35, .8]); L.circ(0, 0, .27, '#8b908f', [.45, .75]); L.circ(0, 0, .262, '#b3b9b7', [.4, .8]);
    for (let i = 0; i < 10; i++) { const a = i * PI / 5; L.circ(Math.cos(a) * .213, Math.sin(a) * .213, .034, '#5d6261', [.6, .5]); L.circ(Math.cos(a) * .213, Math.sin(a) * .213, .029, '#0a0b0b', [.9, 0]); const b = a + PI / 10; L.circ(Math.cos(b) * .148, Math.sin(b) * .148, .017, '#6b7170', [.4, .8]); L.circ(Math.cos(b) * .148, Math.sin(b) * .148, .012, '#d5dad8', [.25, .9]); }
    L.circ(0, 0, .105, '#6f7574', [.45, .7]); L.circ(0, 0, .095, '#9da3a1', [.35, .8]); L.circ(0, 0, .05, '#565b5a', [.5, .6]); for (let i = 0; i < 160; i++) L.circ((R() - .5) * .6, (R() - .5) * .6, .004 + R() * .01, 'rgba(70,56,40,.35)', [.8, .2]); L.cierra(); }
  /* piso de caucho gris con nervios y motas, tela de las sillas y pliegue del fuelle */
  { const [x, y, n] = REG.piso; L.abre(x, y, n, n, 0, 1, n); L.rect(0, 0, 1, 1, '#565a5c', [.8, 0]); for (let i = 0; i < 1500; i++) L.rect(R(), R(), R() + .004, 0, 'rgba(0,0,0,0)', [.8, 0]); const c = L.c[0]; for (let i = 0; i < 2600; i++) { c.fillStyle = ['rgba(210,214,214,.4)', 'rgba(20,22,24,.35)', 'rgba(120,140,170,.35)'][R() * 3 | 0]; c.fillRect(R(), R(), .005, .005); } L.cierra(); }
  { const [x, y, n] = REG.fuelle; L.abre(x, y, n, n, 0, 1, n); L.rect(0, 0, 1, 1, '#ffffff', [.85, 0]); const c = L.c[0]; for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(40,40,38,' + (R() * .13).toFixed(2) + ')'; c.fillRect(R(), R(), .01 + R() * .02, .05 + R() * .3); } L.cierra(); }
  for (const k in LISO) { const [x, y] = casilla(k); L.rect(x - 34, y - 34, x + 34, y + 34, '#fff', LISO[k]); }
}
function hazAtlas() {
  let q = 91; const R = () => (q = (q * 16807) % 2147483647) / 2147483647, chico = /Mobi|Android/i.test(navigator.userAgent) || G.renderer.capabilities.maxTextureSize < 4096, L = new Lienzo(chico ? .5 : 1);
  menudo(L, R); for (const id of ['FD', 'FI', 'RD', 'RI']) costado(L, id, R); frente(L); trasera(L);
  const t = (c, srgb) => { const x = new THREE.CanvasTexture(c.canvas); if (srgb) x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x; };
  return { color: t(L.c[0], 1), orm: t(L.c[1]), luz: t(L.c[2], 1), forro: t(L.c[3]) };
}

/* ───────── la malla ───────── */
const uvp = (x, y) => [x / AT.w, 1 - y / AT.h], tinta = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, BLA = [1, 1, 1];
class Malla {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(p, n, u, c) { this.p.push(p[0], p[2], -p[1]); this.n.push(n[0], n[2], -n[1]); this.u.push(u[0], u[1]); this.c.push(c[0], c[1], c[2]); return this.p.length / 3 - 1; }
  /* cuadrilátero antihorario visto desde fuera; m: material liso (casilla) o cuatro uv */
  quad(a, b, c, d, m, col, N) { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l); const U = typeof m === 'string' ? Array(4).fill(uvp(...casilla(m))) : m, k = [a, b, c, d].map((p, i) => this.v(p, N ? N[i] : n, U[i], col || BLA)); this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
  /* caja con las aristas matadas (b): centro, medidas y giro T opcional de cada punto */
  caja(x, y, z, sx, sy, sz, m, col, b = 0, T) {
    const h = [sx / 2, sy / 2, sz / 2]; b = Math.min(b, h[0] * .95, h[1] * .95, h[2] * .95); const P = p => { const q = T ? T(p) : p; return [x + q[0], y + q[1], z + q[2]]; };
    const cara = (ax, s) => { const [i, j] = [(ax + 1) % 3, (ax + 2) % 3], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => { const p = [0, 0, 0]; p[ax] = s * h[ax]; p[i] = a * (h[i] - b); p[j] = c * (h[j] - b); return P(p); }); s > 0 ? this.quad(...C, m, col) : this.quad(C[0], C[3], C[2], C[1], m, col); };
    for (let a = 0; a < 3; a++) { cara(a, 1); cara(a, -1); } if (!b) return;
    /* chaflanes de las doce aristas y las ocho esquinas */
    for (let ax = 0; ax < 3; ax++) { const i = (ax + 1) % 3, j = (ax + 2) % 3; for (const s of [-1, 1]) for (const t of [-1, 1]) { const f = (e, w) => { const p = [0, 0, 0]; p[ax] = e * (h[ax] - b); p[i] = s * (h[i] - (w ? b : 0)); p[j] = t * (h[j] - (w ? 0 : b)); return P(p); }; const A = [f(-1, 0), f(1, 0), f(1, 1), f(-1, 1)]; s * t > 0 ? this.quad(A[0], A[3], A[2], A[1], m, col) : this.quad(...A, m, col); } }
    for (const a of [-1, 1]) for (const c of [-1, 1]) for (const d of [-1, 1]) { const g = k => { const s = [a, c, d], p = s.map((q, i) => q * (h[i] - (i === k ? 0 : b))); return P(p); }, A = [g(0), g(1), g(2)]; const U = uvp(...casilla(m)), n0 = [a, c, d].map(v => v * .577), K = (a * c * d > 0 ? A : [A[0], A[2], A[1]]).map(p => this.v(p, T ? T(n0) : n0, U, col || BLA)); this.i.push(...K); }
  }
  /* tubo de a a b */
  tubo(a, b, r, m, col, seg = 7, r2 = r) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), t = d.map(x => x / l), q = Math.abs(t[2]) < .9 ? [0, 0, 1] : [1, 0, 0], X = (p, o) => [p[1] * o[2] - p[2] * o[1], p[2] * o[0] - p[0] * o[2], p[0] * o[1] - p[1] * o[0]]; let e = X(t, q); const le = Math.hypot(...e); e = e.map(x => x / le); const f = X(t, e), U = uvp(...casilla(m)), k0 = this.p.length / 3; for (let i = 0; i <= seg; i++) { const w = i / seg * 2 * PI, n = e.map((x, j) => x * Math.cos(w) + f[j] * Math.sin(w)); this.v(a.map((x, j) => x + n[j] * r), n, U, col); this.v(b.map((x, j) => x + n[j] * r2), n, U, col); if (i < seg) { const k = k0 + i * 2; this.i.push(k, k + 2, k + 3, k, k + 3, k + 1); } } }
  via(P, r, m, col, seg) { for (let i = 1; i < P.length; i++) this.tubo(P[i - 1], P[i], r, m, col, seg); }
  /* elipsoide, con giro opcional */
  bola(x, y, z, rx, ry, rz, m, col, T, a = 10, b = 7) { const U = uvp(...casilla(m)), k0 = this.p.length / 3; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const f = j / b * PI, w = i / a * 2 * PI, s = Math.sin(f), d = [s * Math.cos(w), s * Math.sin(w), Math.cos(f)]; let p = [d[0] * rx, d[1] * ry, d[2] * rz], n = [d[0] / rx, d[1] / ry, d[2] / rz]; const l = Math.hypot(...n); n = n.map(v => v / l); if (T) { p = T(p); n = T(n); } this.v([x + p[0], y + p[1], z + p[2]], n, U, col); if (j < b && i < a) { const k = k0 + j * (a + 1) + i; this.i.push(k, k + a + 1, k + a + 2, k, k + a + 2, k + 1); } } }
  /* superficie reglada: F(i, j) → [punto, uv]; normales medidas sobre la propia malla */
  reja(ni, nj, F, col, inv, N) { const k0 = this.p.length / 3, Q = []; for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) Q.push(F(i, j)); const at = (i, j) => Q[clamp(i, 0, ni) * (nj + 1) + clamp(j, 0, nj)][0];
    for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), e = b.map((x, k) => x - a[k]), f = d.map((x, k) => x - c[k]); let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1, s = inv ? -1 / l : 1 / l; n = n.map(x => x * s); const q = Q[i * (nj + 1) + j]; this.v(q[0], (N && N(i, j)) || n, q[1], typeof col === 'function' ? col(i, j) : col || BLA); if (i < ni && j < nj) { const k = k0 + i * (nj + 1) + j; inv ? this.i.push(k, k + nj + 2, k + nj + 1, k, k + 1, k + nj + 2) : this.i.push(k, k + nj + 1, k + nj + 2, k, k + nj + 2, k + 1); } } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/* ── la cáscara ── */
const secN = SEC.map((_, j) => { const a = SEC[Math.max(0, j - 1)], b = SEC[Math.min(SEC.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return j === SEC.length - 1 ? [0, 1] : [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
/* frente o trasera: superelipse en planta. t de -1 (derecha) a 1 (izquierda); devuelve el punto metido `d` hacia dentro */
const EXP = { f: 3.1, t: 7 };
function morro(cual, t, j, d = 0) { const f = cual === 'f', n = EXP[cual], a = t * PI / 2, y = Math.sign(a) * Math.abs(Math.sin(a)) ** (2 / n), x = Math.abs(Math.cos(a)) ** (2 / n), jj = Math.floor(j), e = j - jj, s = (A, k) => (e ? lerp(A[jj][k], A[jj + 1][k], e) : A[jj][k]), D = f ? DF : DT, dd = e ? lerp(D[jj], D[jj + 1], e) : D[jj], X = Math.max(0, dd - d) * x; return [f ? X0F + X : X0T - X, y * Math.max(0, s(SEC, 0) - d * s(secN, 0)), s(SEC, 1) - d * s(secN, 1)]; }
/* longitud a lo ancho (m) para la textura */
const ARC = {}; for (const c of ['f', 't']) { const T = [0]; let p = morro(c, 0, 2); for (let k = 1; k <= 200; k++) { const q = morro(c, k / 200, 2); T.push(T[k - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; } ARC[c] = T; }
const anc = (c, t) => { const a = Math.abs(t) * 200, i = Math.min(199, a | 0); return Math.sign(t) * lerp(ARC[c][i], ARC[c][i + 1], a - i); };
/* t que corresponde a una anchura s, y altura z → j fraccionario */
const tDe = (c, s) => { let i = 0; const a = Math.abs(s); while (i < 199 && ARC[c][i + 1] < a) i++; return Math.sign(s) * (i + (a - ARC[c][i]) / (ARC[c][i + 1] - ARC[c][i])) / 200; };
const jDe = z => { let j = 0; while (j < SEC.length - 2 && SEC[j + 1][1] < z) j++; return j + clamp((z - SEC[j][1]) / (SEC[j + 1][1] - SEC[j][1]), 0, 1); };
const enMorro = (c, s, z, d) => morro(c, tDe(c, s), jDe(z), d);
const uvMorro = (c, t, z) => { const [px, py] = REG[c === 'f' ? 'fr' : 'tr'], s = anc(c, t); return uvp(px + ((c === 'f' ? s : -s) + S2) * PXF, py + (ZC - z) * PXF); };   /* de frente, la izquierda del bus queda a la derecha */
const uvLado = (id, x, z) => { const [px, py, a, b] = REG[id]; return uvp(px + (id[1] === 'I' ? b - x : x - a) * PXM, py + (Z1 - z) * PXM); };
const NT = 28;

/* d: cuánto va hacia dentro; z0/z1: franja de la sección; lados: con su textura o con un material liso */
function cascara(B, del, d, o = {}) {
  const xa = del ? FD : X0T, xb = del ? X0F : RD, j0 = o.j0 || 0, j1 = o.j1 || SEC.length - 1, inv = !!o.dentro, fin = Math.min(j1, NS), sgn = inv ? -1 : 1, col = o.col || BLA, liso = uvp(...casilla(o.liso || 'pintura')), vd = o.techo || col, PT = (x, s, j) => [x, s * Math.max(0, SEC[j][0] - d * secN[j][0]), SEC[j][1] - d * secN[j][1]];
  for (const s of [1, -1]) { const id = (del ? 'F' : 'R') + (s > 0 ? 'I' : 'D');
    B.reja(1, fin - j0, (i, j) => { const x = i ? xb : xa, J = j + j0; return [PT(x, s, J), o.solido ? liso : uvLado(id, x, SEC[J][1])]; }, col, (s > 0) === inv ? false : true, (i, j) => [0, s * secN[j + j0][0] * sgn, secN[j + j0][1] * sgn]);
    if (j1 > NS) B.reja(1, j1 - NS, (i, j) => [PT(i ? xb : xa, s, j + NS), liso], vd, (s > 0) === inv ? false : true, (i, j) => [0, s * secN[j + NS][0] * sgn, secN[j + NS][1] * sgn]); }
  if (o.sinMorro) return; const c = del ? 'f' : 't', T = o.t || 1, nt = o.nt || NT;
  B.reja(nt, j1 - j0, (i, j) => { const t = (i / nt * 2 - 1) * T; return [morro(c, t, j + j0, d), o.solido ? liso : uvMorro(c, t, SEC[j + j0][1])]; }, (i, j) => (j + j0 > NS ? vd : col), del === inv, (i, j) => (T === 1 && (i === 0 || i === nt) ? [0, (i ? 1 : -1) * secN[j + j0][0] * sgn, secN[j + j0][1] * sgn] : j + j0 > 7 ? [(del ? 1 : -1) * [.3, .12, 0][j + j0 - 8] * sgn, 0, sgn] : null));
}

const VER = tinta(VERDE), NEG = tinta('#131516'), GRI = tinta('#7f8584'), ALU = tinta('#c9cecd'), AMA = tinta('#f0b81c'), GOM = tinta('#1a1b1c');
function caja3(del, lejos) {
  const B = new Malla(), xa = del ? FD : X0T, xb = del ? X0F : RD; cascara(B, del, 0, { techo: VER, nt: lejos ? 10 : NT });
  /* bastidor y bajos */
  B.quad([xa, -1.2, .42], [xa, 1.2, .42], [xb, 1.2, .42], [xb, -1.2, .42], 'goma', NEG); for (const e of EJES) if (e > xa && e < xb) for (const s of [-1, 1]) {
    /* el paso de rueda por dentro: medio cilindro negro */
    B.reja(lejos ? 5 : 12, 1, (i, j) => { const a = PI * i / (lejos ? 5 : 12); return [[e + Math.cos(a) * (ARCO + .01), s * (j ? .72 : 1.243), ZEJE + Math.sin(a) * (ARCO + .01)], uvp(...casilla('goma'))]; }, NEG, s > 0);
    const y = s * .72; const q = [[e - ARCO, y, .3], [e + ARCO, y, .3], [e + ARCO, y, 1.15], [e - ARCO, y, 1.15]]; s > 0 ? B.quad(q[1], q[0], q[3], q[2], 'goma', NEG) : B.quad(...q, 'goma', NEG); }
  if (lejos) { /* de lejos los vidrios son una caja oscura por dentro */ cascara(B, del, .05, { solido: true, liso: 'negro', col: tinta('#1b2428'), j0: 3, j1: NS, nt: 8 }); return B.geo(); }
  /* marcos del fuelle */
  { const x = del ? FD : RD, s = del ? -1 : 1; for (const y of [-1.16, 1.16]) B.caja(x + s * .02, y, 1.7, .05, .17, 2.55, 'metal', GRI, .012); B.caja(x + s * .02, 0, 3.05, .05, 2.2, .24, 'metal', GRI, .012); B.caja(x + s * .02, 0, .6, .05, 2.3, .4, 'goma', NEG, .012); }
  /* canal de agua sobre las puertas, estribos amarillos y luz de cada puerta */
  for (const p of PUERTAS) if (p > xa && p < xb) { B.caja(p, 1.262, PZ1 + .07, 1.36, .03, .035, 'negro', NEG, .008); B.caja(p, 1.235, PZ0 - .03, 1.16, .075, .035, 'metal', ALU, .006); B.caja(p, 1.262, PZ1 + .12, .16, .02, .05, 'luzB', BLA, .008); }
  for (const s of [-1, 1]) B.caja((xa + xb) / 2, s * 1.256, 1.0, xb - xa - .1, .014, .03, 'goma', GOM, .005);
  /* techo: escotillas, ventiladores, aire y antena */
  for (const x of del ? [6.9, 3.4, .9] : [-2.4, -5.6]) { B.caja(x, 0, 3.235, .82, .82, .09, 'plast', tinta('#d9dedb'), .03); B.caja(x, 0, 3.29, .66, .66, .03, 'plast', tinta('#aab3b0'), .012); }
  for (const x of del ? [5.15, 2.15] : [-4, -7.4]) { B.caja(x, 0, 3.25, 1.25, 1.1, .14, 'pintura', VER, .05); for (let k = -4; k <= 4; k++) B.caja(x + k * .11, 0, 3.325, .05, .85, .02, 'negro', NEG, .004); }
  if (del) { B.tubo([7.9, .55, 3.18], [7.72, .55, 3.52], .008, 'negro', NEG, 5); B.bola(7.9, .55, 3.18, .05, .05, .03, 'negro', NEG); }
  for (const s of [-1, 1]) { const y = s * .98, x = del ? X0F + .13 : X0T - .05; B.bola(x, y, 3.07, .05, .06, .035, del ? 'luzA' : 'luzR', tinta(del ? '#ffb14a' : '#ff5040')); }
  if (del) {
    /* limpiabrisas colgados, espejos de oreja, lentes de los faros */
    for (const s of [-1, 1]) { const a = enMorro('f', s * .52, 2.62, -.02), b = enMorro('f', s * .2, 2.12, -.03), c = enMorro('f', s * .1, 2.36, -.028), d = enMorro('f', s * .3, 1.86, -.028); B.tubo(a, b, .011, 'negro', NEG, 5); B.bola(...a, .03, .03, .03, 'negro', NEG); B.tubo(c, d, .009, 'goma', NEG, 5);
      const h = [X0F + .2, s * 1.13, 2.86], k = [X0F + .42, s * 1.36, 2.8], m = [X0F + .4, s * 1.42, 2.55]; B.via([h, k, m], .024, 'pintura', VER, 7); const T = p => { const w = s * -.32, q = Math.cos(w), r = Math.sin(w); return [p[0] * q - p[1] * r, p[0] * r + p[1] * q, p[2]]; }; B.caja(m[0], m[1], 2.3, .1, .23, .46, 'pintura', VER, .045, T); const n = T([-.054, 0, 0]); B.caja(m[0] + n[0], m[1] + n[1], 2.3, .008, .185, .4, 'cromo', tinta('#dfe8ec'), .003, T); }
  } else { B.tubo([-8.95, -.72, .4], [-9.12, -.72, .38], .05, 'metal', GRI, 10); }
  return B.geo();
}
/* vidrios: por dentro de los huecos, siguiendo la misma curva */
function vidrios(del) { const B = new Malla(); cascara(B, del, .014, { solido: true, liso: 'negro', j0: 2, j1: NS, col: BLA }); return B.geo(); }

/* ── las puertas ── dos hojas por vano: k = 1 la de adelante, -1 la de atrás. Se abren hacia fuera y se corren */
function hojas(del, k, cristal) {
  const B = new Malla(), w = AP - .012, h = PZ1 - PZ0 - .02, zm = (PZ0 + PZ1) / 2, y = 1.222; for (const p of PUERTAS) { if ((p > FD) !== del) continue; const x = p + k * AP / 2;
    if (cristal) { B.quad([x + w / 2 - .06, y, PZ0 + .16], [x - w / 2 + .06, y, PZ0 + .16], [x - w / 2 + .06, y, PZ1 - .09], [x + w / 2 - .06, y, PZ1 - .09], 'negro', BLA); continue; }
    for (const s of [-1, 1]) B.caja(x + s * (w / 2 - .035), y, zm, .07, .045, h, 'negro', NEG, .012); B.caja(x, y, PZ0 + .09, w, .043, .16, 'negro', NEG, .012); B.caja(x, y, PZ1 - .06, w, .043, .1, 'negro', NEG, .012); B.caja(x, y - .004, 1.78, w - .1, .03, .035, 'negro', NEG, .008);
    B.caja(x - k * (w / 2 + .004), y, zm, .016, .05, h, 'goma', GOM, .004); B.tubo([x - k * (w / 2 - .1), y - .06, 1.3], [x - k * (w / 2 - .1), y - .06, 2.35], .014, 'plast', AMA, 6); for (const z of [1.3, 2.35]) B.tubo([x - k * (w / 2 - .1), y - .06, z], [x - k * (w / 2 - .035), y - .015, z], .011, 'plast', AMA, 5);
    B.caja(x, y + .023, 2.62, .3, .003, .07, 'plast', tinta('#e9efe9'), 0); }
  return B.geo();
}
/* ── una rueda (la derecha; la izquierda es la misma girada): llanta de 22,5 pulgadas ── */
function rueda(honda) {
  const B = new Malla(), w = .14, N = 28;
  const L = [[.3, -w, 'l'], [.44, -w - .01, 'l'], [.485, -w + .02, 'b'], [RR, -w + .05, 'b'], [RR, w - .05, 'b'], [.485, w - .02, 'b'], [.44, w + .01, 'l'], [.33, w + .002, 'l'], [.3, w - .02, 'l']], U = uvp(...casilla('goma'));
  B.reja(N, L.length - 1, (i, j) => { const a = i / N * 2 * PI; return [[Math.cos(a) * L[j][0], -L[j][1], Math.sin(a) * L[j][0]], U]; }, (i, j) => (L[j][2] === 'b' ? (i % 2 ? [.022, .022, .023] : [.012, .012, .013]) : [.026, .026, .027]), false);
  /* dibujo de la banda: surcos cruzados */
  for (let i = 0; i < N * 2; i++) { const a = i / (N * 2) * 2 * PI, c = Math.cos(a), s = Math.sin(a), T = p => [p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c]; B.caja((RR + .001) * c, i % 2 ? .06 : -.06, (RR + .001) * s, .012, .085, .036, 'goma', [.03, .03, .031], 0, T); }
  /* el rin: plato hundido (ejes traseros) o abombado (delante), con la textura */
  const [rx, ry, n] = REG.rin, R = honda ? [[.3, -.1], [.265, .02], [.235, .06], [.12, .03], [.11, -.06], [.004, -.075]] : [[.3, -.12], [.27, -.09], [.24, -.06], [.13, -.11], [.11, -.16], [.004, -.175]];
  B.reja(N, R.length - 1, (i, j) => { const a = i / N * 2 * PI, r = R[j][0], c = Math.cos(a) * r, s = Math.sin(a) * r; return [[c, R[j][1] - .02, s], uvp(rx + (c + .31) * n / .62, ry + (.31 - s) * n / .62)]; }, BLA, false);
  return B.geo();
}

/* ───────── por dentro ───────── */
const GRIS = tinta('#c4c9c8'), CLARO = tinta('#e4e7e5'), VINO = tinta('#6f1f2a'), AZUL = tinta('#1f4fa8'), ASI = tinta('#5b6063');
/* sillas [x, y, ¿azul?]: 48, todas mirando adelante. La primera de la derecha, junto a la ventana, queda libre para quien juega */
const SILLAS = []; { const par = (x, s, az) => { for (const y of [1.0, .56]) SILLAS.push([x, s * y, az]); }; for (let k = 0; k < 8; k++) par(6.35 - k * .77, -1, k < 2); for (const x of [6.45, 5.68]) par(x, 1, 1); for (const x of [1.35, .58]) par(x, 1); for (let k = 0; k < 8; k++) par(-2.2 - k * .8, -1); for (const x of [-4.55, -5.35, -6.15]) par(x, 1); par(-8.42, 1); }
export const SILLA = [SILLAS[0][0], SILLAS[0][1]];
function silla(B, x, y, az) {
  const c = az ? AZUL : VINO, t = PISO, T = p => { const q = -.2, a = Math.cos(q), b = Math.sin(q); return [p[0] * a + p[2] * b, p[1], -p[0] * b + p[2] * a]; };
  B.caja(x, y, t + .42, .43, .42, .05, 'plast', ASI, .02); B.caja(x + .01, y, t + .455, .39, .37, .04, 'tela', c, .018); B.caja(x - .245, y, t + .73, .05, .42, .62, 'plast', ASI, .022, T); B.caja(x - .215, y, t + .74, .035, .36, .5, 'tela', c, .016, T);
  B.via([[x - .3, y - .17, t + 1.02], [x - .335, y - .15, t + 1.1], [x - .335, y + .15, t + 1.1], [x - .3, y + .17, t + 1.02]], .014, 'plast', AMA, 6); const p = Math.abs(y) > .6 && EJES.some(e => Math.abs(x - .05 - e) < ARCO + .1) ? 1.17 : t; B.tubo([x - .05, y, p], [x - .05, y, t + .4], .025, 'metal', GRI, 6); B.caja(x - .05, y, p + .02, .24, .3, .03, 'metal', GRI, .008);
}
/* una persona sencilla: sentada o de pie, agarrada del pasamanos */
const ROPA = ['#c8443a', '#2f5d8f', '#e6e2d6', '#3b3f45', '#5f8f4e', '#d9a23a', '#7a4a78', '#8fb4cf', '#1f2328', '#b8604a', '#48706c', '#f0f0ec'].map(tinta), PANT = ['#27344d', '#1c1e22', '#4a4d52', '#6d5b45', '#344a6b'].map(tinta), PIEL = ['#c78e68', '#a26f4c', '#7a4f34', '#d8a57e', '#8f5f3f'].map(tinta), PELO = ['#17110d', '#2a1c14', '#0f0d0c', '#4b3a30', '#8b8681'].map(tinta);
function persona(B, x, y, z, s, sentada, giro = 0) {
  const h = k => { const q = Math.sin(s * 91.7 + k * 47.3) * 43758.5453; return q - Math.floor(q); }, e = .93 + h(1) * .12, cs = Math.cos(giro), sn = Math.sin(giro), R = p => [p[0] * cs - p[1] * sn, p[0] * sn + p[1] * cs, p[2]], P = (a, b, c) => { const q = R([a * e, b * e, c * e]); return [x + q[0], y + q[1], z + q[2]]; };
  const ro = ROPA[h(2) * 12 | 0], pa = PANT[h(3) * 5 | 0], pi = PIEL[h(4) * 5 | 0], pe = PELO[h(5) * 5 | 0], mu = h(6) < .5, gor = h(7) < .14, k = .52, bo = (a, b, c, rx, ry, rz, m, col, i = 10, j = 7) => B.bola(...P(a, b, c), rx * e, ry * e, rz * e, m, col, R, i, j), seg = (a, b, r, r2, m, col) => { B.tubo(P(...a), P(...b), r * e, m, col, 8, r2 * e); B.bola(...P(...b), r2 * e, r2 * e, r2 * e, m, col, null, 8, 5); };
  const c = sentada ? k : .95;   /* altura de la cadera */
  bo(-.03, 0, c + .02, .15, .18, .13, 'tela', pa); bo(-.035, 0, c + .27, .125, .175, .3, 'tela', ro, 12, 9); bo(-.03, 0, c + .455, .092, .2, .085, 'tela', ro, 12, 7);
  for (const q of [-1, 1]) { bo(-.03, q * .195, c + .46, .056, .056, .056, 'tela', ro, 8, 6);
    if (sentada) { seg([-.02, q * .095, c], [.4, q * .11, c + .02], .083, .062, 'tela', pa); seg([.4, q * .11, c + .02], [.42, q * .11, .1], .06, .045, 'tela', pa); bo(.47, q * .11, .05, .13, .048, .045, 'goma', NEG, 8, 5); seg([-.03, q * .2, c + .46], [.06, q * .225, c + .2], .052, .043, 'tela', ro); seg([.06, q * .225, c + .2], [.29, q * .1, c + .14], .04, .032, 'piel', pi); bo(.33, q * .09, c + .14, .055, .038, .03, 'piel', pi, 7, 5); }
    else { seg([-.02, q * .09, c], [.02, q * .1, .5], .085, .06, 'tela', pa); seg([.02, q * .1, .5], [-.02, q * .1, .09], .058, .045, 'tela', pa); bo(.04, q * .1, .045, .13, .048, .045, 'goma', NEG, 8, 5); if (q > 0) { seg([-.03, q * .2, c + .46], [.09, q * .24, c + .68], .052, .043, 'tela', ro); seg([.09, q * .24, c + .68], [.06, q * .2, c + .94], .04, .032, 'piel', pi); bo(.06, q * .2, c + .98, .035, .035, .045, 'piel', pi, 7, 5); } else { seg([-.03, q * .2, c + .46], [-.04, q * .245, c + .2], .052, .043, 'tela', ro); seg([-.04, q * .245, c + .2], [.06, q * .22, c - .04], .04, .03, 'piel', pi); } } }
  B.tubo(P(-.03, 0, c + .5), P(-.01, 0, c + .62), .05 * e, 'piel', pi, 8); bo(.012, 0, c + .72, .095, .076, .118, 'piel', pi, 12, 9); bo(.102, 0, c + .705, .014, .011, .02, 'piel', pi, 6, 4); for (const q of [-1, 1]) { bo(.089, q * .03, c + .732, .01, .013, .008, 'plast', NEG, 6, 4); bo(.088, q * .031, c + .753, .008, .017, .004, 'tela', pe, 6, 4); bo(.005, q * .077, c + .715, .02, .01, .028, 'piel', pi, 6, 4); } bo(.093, 0, c + .662, .008, .02, .005, 'piel', tinta('#8a4038'), 6, 4); bo(-.02, 0, c + .75, .1, .085, .108, 'tela', pe, 12, 8); if (mu) bo(-.075, 0, c + .62, .055, .08, .16, 'tela', pe, 10, 7); if (gor) { bo(.005, 0, c + .79, .106, .09, .075, 'tela', ro, 12, 7); bo(.11, 0, c + .775, .075, .07, .01, 'tela', ro, 9, 4); }
}
function interior(del) {
  const B = new Malla(), xa = del ? FD - .02 : X0T - .1, xb = del ? 8.75 : RD + .02, t = PISO, [px, py, n] = REG.piso;
  /* piso por baldosas de un metro, para que se repita el caucho */
  const EJ = EJES.filter(e => e > xa && e < xb), CX = [xa, xb, ...EJ.flatMap(e => [e - ARCO - .02, e + ARCO + .02])]; for (let x = xa + .9; x < xb; x += .9) if (EJ.every(e => Math.abs(x - e) > ARCO + .1)) CX.push(x); CX.sort((a, b) => a - b);
  for (let i = 1; i < CX.length; i++) { const x = CX[i - 1], x1 = CX[i], m = (x + x1) / 2, rueda = EJ.some(e => Math.abs(m - e) < ARCO); for (const [y0, y1] of [[-1.21, -.71], [-.71, 0], [0, .71], [.71, 1.21]]) { const fuera = Math.abs(y0 + y1) > 1.5, z = rueda && fuera ? 1.17 : t, k = n / 1.4, u = [[x, y0], [x1, y0], [x1, y1], [x, y1]].map(q => uvp(px + 1 + (q[0] - x) * k, py + 1 + (q[1] - y0) * k)); B.quad([x, y0, z], [x1, y0, z], [x1, y1, z], [x, y1, z], u); } }
  /* los cajones que tapan las ruedas */
  for (const e of EJ) for (const s of [-1, 1]) { const a = e - ARCO - .02, b = e + ARCO + .02, y = s * .71, w = s * 1.21; B.quad([a, y, t], [b, y, t], [b, y, 1.17], [a, y, 1.17], 'plast', GRI); for (const x of [a, b]) B.quad([x, y, t], [x, w, t], [x, w, 1.17], [x, y, 1.17], 'plast', GRI); }
  for (const p of PUERTAS) if ((p > FD) === del) { B.caja(p, 1.02, t + .004, 1.14, .3, .008, 'plast', AMA); for (const s of [-1, 1]) { B.tubo([p + s * .68, .96, t], [p + s * .68, .96, 2.98], .02, 'plast', AMA, 8); B.caja(p + s * .66, 1.09, t + .45, .03, .24, .85, 'plast', GRIS, .012); } B.caja(p, 1.1, 2.93, 1.3, .16, .12, 'plast', GRIS, .03); }
  /* cielo raso con dos líneas de luz y tapas; pasamanos con sus correas */
  const ca = Math.max(xa, -8.75), cb = Math.min(xb, 8.35); B.caja((ca + cb) / 2, 0, 3.12, cb - ca, 1.5, .02, 'plast', CLARO); for (const y of [-.55, .55]) { B.caja((xa + xb) / 2 - (del ? .4 : 0), y, 3.1, xb - xa - 1.2, .13, .025, 'techo', BLA, .006); B.via([[xa + .35, y * .82, 2.98], [xa + .35, y * .82, 2.82], [xb - (del ? 1.75 : .35), y * .82, 2.82], [xb - (del ? 1.75 : .35), y * .82, 2.98]], .017, 'plast', AMA, 7); for (let x = xa + .9; x < xb - (del ? 2 : .6); x += .62) { B.caja(x, y * .82, 2.71, .022, .008, .2, 'tela', NEG); B.via([[x, y * .82 - .05, 2.6], [x, y * .82, 2.63], [x, y * .82 + .05, 2.6], [x, y * .82 + .045, 2.53], [x, y * .82 - .045, 2.53], [x, y * .82 - .05, 2.6]], .008, 'plast', ALU, 5); } for (let x = xa + 1.2; x < xb - 1.8; x += 1.55) B.tubo([x, y * .82, 2.82], [x, y * .82, 3.1], .012, 'plast', AMA, 6); }
  for (const x of del ? [5.15, 2.15] : [-4, -7.4]) { B.caja(x, 0, 3.095, .6, .6, .03, 'plast', GRIS, .01); for (let k = -4; k <= 4; k++) B.caja(x + k * .06, 0, 3.078, .02, .5, .01, 'negro', NEG); }
  for (const [x, y, a] of SILLAS) if ((x > FD) === del) silla(B, x, y, a);
  for (const x of del ? [4.05, 2.51, .97] : [-3.4, -5.0, -6.6]) B.tubo([x - .33, -.32, t], [x - .33, -.32, 2.82], .018, 'plast', AMA, 8);
  if (!del) { B.caja(X0T + .02, 0, 1.4, .16, 2.36, .96, 'plast', GRIS, .02); /* extintor */ B.tubo([-8.6, .2, 1.05], [-8.6, .2, 1.45], .07, 'pintura', tinta('#c01818'), 10); B.bola(-8.6, .2, 1.47, .07, .07, .05, 'pintura', tinta('#c01818')); return B.geo(); }
  /* el disco de la articulación, sobre el que gira la caja de atrás */
  B.reja(28, 1, (i, j) => { const a = i / 28 * 2 * PI, r = j ? .01 : 1.02; return [[JUNTA + Math.cos(a) * r, Math.sin(a) * r, t + .012], uvp(...casilla('metal'))]; }, GRI, false, () => [0, 0, 1]); B.reja(28, 1, (i, j) => { const a = i / 28 * 2 * PI, r = j ? .96 : 1.02; return [[JUNTA + Math.cos(a) * r, Math.sin(a) * r, t + .016], uvp(...casilla('plast'))]; }, AMA, false, () => [0, 0, 1]);
  /* el puesto del conductor: mampara, tablero curvo, timón, silla y consola */
  B.caja(7.0, .68, t + .55, .05, 1.0, 1.1, 'plast', GRIS, .015); B.tubo([7.0, .18, t], [7.0, .18, 3.1], .022, 'plast', AMA, 8); B.tubo([7.0, 1.12, t + 1.1], [7.0, 1.12, 3.1], .018, 'plast', AMA, 8); B.caja(7.05, .2, t + .5, .9, .04, 1.0, 'plast', GRIS, .015);
  const DK = tinta('#2b2f32'); B.caja(8.56, 0, 1.12, .5, 2.2, .46, 'plast', DK, .08); B.caja(8.42, .62, 1.46, .34, .82, .16, 'plast', DK, .06); B.caja(8.3, .62, 1.53, .06, .5, .13, 'negro', NEG, .02, p => [p[0] * .85 - p[2] * .5, p[1], p[0] * .5 + p[2] * .85]);
  for (const [y, r] of [[.76, .05], [.62, .055], [.48, .05]]) { const c = [8.262, y, 1.545]; B.bola(...c, .008, r, r, 'techo', tinta('#e9eef0'), null, 10, 6); B.tubo([8.25, y, 1.545], [8.25, y + r * .5, 1.56], .004, 'luzR', tinta('#ff4030'), 4); }
  { const c = [8.02, .62, 1.62], u = [.42, 0, .9], N = 20; for (let i = 0; i < N; i++) { const p = k => { const a = k / N * 2 * PI; return [c[0] + Math.sin(a) * .23 * u[2] * -1, c[1] + Math.cos(a) * .23, c[2] + Math.sin(a) * .23 * u[0]]; }; B.tubo(p(i), p(i + 1), .016, 'plast', NEG, 6); } for (const a of [0, 2.1, 4.2]) B.tubo(c, [c[0] - Math.sin(a) * .21, c[1] + Math.cos(a) * .23, c[2] + Math.sin(a) * .1], .013, 'plast', NEG, 5); B.tubo(c, [8.36, .62, 1.05], .03, 'plast', DK, 7); }
  B.caja(7.45, .62, t + .22, .4, .4, .4, 'plast', DK, .05); B.caja(7.47, .62, t + .48, .48, .5, .12, 'tela', DK, .045); B.caja(7.2, .62, t + .84, .12, .48, .72, 'tela', DK, .05, p => [p[0] + p[2] * -.12, p[1], p[2]]); B.caja(7.13, .62, t + 1.3, .09, .27, .2, 'tela', DK, .04);
  B.caja(8.05, -.05, t + .35, .5, .3, .7, 'plast', DK, .04); for (let k = 0; k < 6; k++) B.caja(7.95 + (k % 3) * .08, -.05 + (k > 2 ? .06 : -.04), t + .705, .035, .03, .012, k === 1 ? 'luzR' : 'plast', k === 1 ? tinta('#ff5040') : ALU);
  return B.geo();
}
function gente(del, v) {
  const B = new Malla(); SILLAS.forEach(([x, y], i) => { if ((x > FD) !== del || i === 0 || i === 1) return; const q = Math.sin((i + 1) * 12.9 + v * 71.3) * 43758.5; if (q - Math.floor(q) > .6) return; persona(B, x - .07, y, PISO - .02, i + v * 100, true); });
  const D = del ? [[5.1, .05, .5], [3.75, .3, -1.4], [2.7, -.02, 2.7], [1.9, .3, 1.2]] : [[-3.1, .1, .3], [-3.9, -.05, 2.9], [-7.2, .1, -1.2]]; D.forEach(([x, y, g], i) => { if ((i + v) % 4 !== 3) persona(B, x, y, PISO, 300 + i * 7 + v * 31 + (del ? 0 : 50), false, g); });
  if (del) persona(B, 7.42, .62, PISO + .06, 777 + v, true); return B.geo();
}

/* ───────── el fuelle ───────── aros entre las dos cajas, repartidos con el ángulo; se rehace solo cuando el bus se dobla */
const FN = 30, FP = [[1.2, .5], [1.2, .9], [1.2, 1.6], [1.2, 2.3], [1.19, 2.8], [1.1, 3.0], [.9, 3.1], [.45, 3.13], [0, 3.135]], FA = FP.concat(FP.slice(0, -1).reverse().map(p => [-p[0], p[1]])), FM = FA.length;
function geoFuelle() { const g = new THREE.BufferGeometry(), nv = (FN + 1) * FM, I = [], u = new Float32Array(nv * 2), c = new Float32Array(nv * 3), [px, py, n] = REG.fuelle; for (let i = 0; i <= FN; i++) for (let j = 0; j < FM; j++) { const k = i * FM + j, q = uvp(px + 6 + (i / FN) * (n - 12), py + 6 + j / (FM - 1) * (n - 12)); u[k * 2] = q[0]; u[k * 2 + 1] = q[1]; const m = i === FN / 2 ? .62 : i % 2 ? .17 : .36; c[k * 3] = m; c[k * 3 + 1] = m * 1.01; c[k * 3 + 2] = m; if (i < FN && j < FM - 1) I.push(k, k + 1, k + FM + 1, k, k + FM + 1, k + FM); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new V3(JUNTA, 1.8, 0), 2.6); return g; }
/* gi, ca: giro y cabeceo de la caja de atrás respecto a la de adelante */
function doblaFuelle(g, gi, ca) { const P = g.attributes.position.array, a0 = FD - .03 - JUNTA, a1 = RD + .03 - JUNTA; for (let i = 0; i <= FN; i++) { const f = i / FN, y = gi * f, p = ca * f, x = lerp(a0, a1, f), c = Math.cos(y), s = Math.sin(y), r = i === FN / 2 ? .03 : i % 2 ? -.075 : .025; for (let j = 0; j < FM; j++) { const k = (i * FM + j) * 3, sy = FA[j][0], z = FA[j][1] + (FA[j][1] > 3 ? r : FA[j][1] > 2.95 ? r * .7 : 0), yy = sy + Math.sign(sy) * (Math.abs(sy) > 1 ? r : 0); P[k] = JUNTA + x * c - yy * s; P[k + 1] = z + Math.sin(p) * x; P[k + 2] = -(x * s + yy * c); } } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }

/* ───────── tableros de luces, número y placa de cada bus ───────── */
function haceLetrero(num, destino, ruta) {
  const cv = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; return c.getContext('2d'); }), t = cv.map(c => { const x = new THREE.CanvasTexture(c.canvas); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; x.userData.vivo = true; return x; });
  const o = { mat: new THREE.MeshStandardMaterial({ map: t[0], emissiveMap: t[1], emissive: 0xffffff, emissiveIntensity: 1.5, roughness: .5, alphaTest: .4 }), dice: '', pinta(d, r, av) { const k = d + '|' + r + '|' + av; if (k === o.dice) return; o.dice = k; cv.forEach((c, i) => { c.fillStyle = '#050505'; c.fillRect(0, 0, 1024, 256); c.textBaseline = 'middle'; c.fillStyle = '#ffa51c'; c.font = '700 84px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; c.textAlign = 'left'; c.fillText(r, 26, 52); const w = c.measureText(r).width + 60; c.textAlign = 'center'; c.fillText(d, (w + 1024) / 2, 52, 1010 - w); c.font = '700 80px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; c.fillText(r, 120, 148, 220); c.fillStyle = '#ff4a26'; c.font = '700 66px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; c.fillText(av, 632, 148, 740);
      /* la trama de puntos del tablero */ c.fillStyle = 'rgba(0,0,0,.55)'; for (let x = 0; x < 1024; x += 6) c.fillRect(x, 0, 2, 196); for (let y = 0; y < 196; y += 6) c.fillRect(0, y, 1024, 2);
      if (i) return; c.clearRect(0, 196, 1024, 60); c.fillStyle = '#f3f3f0'; c.font = '700 54px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; c.fillText(num, 200, 231); c.fillStyle = '#f4f4f0'; c.fillRect(420, 200, 200, 56); c.strokeStyle = '#222'; c.lineWidth = 3; c.strokeRect(424, 204, 192, 48); c.fillStyle = '#141414'; c.font = '700 42px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; c.fillText('SJS·' + (700 + (+num.replace(/\D/g, '') * 37) % 299), 520, 231); }); t.forEach(x => { x.needsUpdate = true; }); } };
  o.pinta(destino, ruta, 'BIENVENIDOS A MEGABÚS'); return o;
}
function geoLetrero(del) {
  const B = new Malla(), U = (x0, y0, x1, y1) => [[x0, y1], [x1, y1], [x1, y0], [x0, y0]].map(p => [p[0] / 1024, 1 - p[1] / 256]), LAR = U(0, 2, 1024, 100), RUT = U(0, 104, 236, 194), AVI = U(250, 104, 1016, 194), NUM = U(0, 201, 400, 255), PLA = U(421, 201, 619, 255);
  const pl = (c, ux, w, h, u) => { const a = [c[0] - ux[0] * w / 2, c[1] - ux[1] * w / 2], b = [c[0] + ux[0] * w / 2, c[1] + ux[1] * w / 2]; B.quad([...a, c[2] - h / 2], [...b, c[2] - h / 2], [...b, c[2] + h / 2], [...a, c[2] + h / 2], u); };
  if (del) { pl([8.79, 0, 2.78], [0, 1], 1.62, .2, LAR); pl([7.95, 1.195, 2.58], [-1, 0], .74, .11, LAR); pl([6.8, -1.195, 2.6], [1, 0], 1.0, .15, LAR); pl([6.95, 0, 2.93], [0, -1], .95, .14, AVI); const f = enMorro('f', -.3, .86, -.006); pl([f[0], f[1], .86], [.0, 1], .26, .07, NUM); pl([9.052, 0, .72], [0, 1], .33, .15, PLA); pl([7.75, 1.2525, 1.26], [-1, 0], .5, .1, NUM); pl([7.75, -1.2525, 1.26], [1, 0], .5, .1, NUM); }
  else { pl([-8.98, 0, 2.755], [0, -1], .5, .19, RUT); pl([-9.055, 0, .75], [0, -1], .33, .15, PLA); pl([-9.056, -.62, 1.59], [0, -1], .42, .09, NUM); pl([-7.2, -1.2525, 1.26], [1, 0], .5, .1, NUM); }
  return B.geo();
}

/* ───────── materiales ───────── */
const uNoche = { value: 0 };
function materiales() {
  const A = hazAtlas(), brilla = m => { m.onBeforeCompile = s => { s.uniforms.uNoche = uNoche; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNoche;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, .95, .84) * (.08 + .62 * uNoche) * (.62 + .38 * dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));'); }; m.customProgramCacheKey = () => 'megabus-dentro'; return m; };
  const st = o => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: .9 }, o)), at = { map: A.color, roughnessMap: A.orm, metalnessMap: A.orm, emissiveMap: A.luz, emissive: 0xffffff, emissiveIntensity: .3 };
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (const u of [46, 82]) { const g = x.createRadialGradient(u, 104, 2, u, 64, 45); g.addColorStop(0, 'rgba(255,240,205,.85)'); g.addColorStop(.35, 'rgba(255,232,190,.32)'); g.addColorStop(1, 'rgba(255,225,180,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } const g = x.createLinearGradient(0, 104, 0, 128); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 104, 128, 24); return new THREE.CanvasTexture(c); })();
  return { caja: st({ ...at, alphaTest: .5 }), dentro: brilla(st({ ...at, side: THREE.DoubleSide, envMapIntensity: .45 })), forro: brilla(st({ alphaMap: A.forro, alphaTest: .5, roughness: .6, metalness: 0, envMapIntensity: .45 })), fuelle: st({ map: A.color, roughness: .85, metalness: 0, side: THREE.DoubleSide }),
    vidrio: new THREE.MeshStandardMaterial({ color: 0x1a2622, roughness: .06, metalness: .1, transparent: true, opacity: .4, envMapIntensity: 1.1, side: THREE.DoubleSide, depthWrite: false }), oscuro: new THREE.MeshStandardMaterial({ color: 0x10181a, roughness: .08, metalness: .3, envMapIntensity: 1.2, side: THREE.DoubleSide }),
    claro: new THREE.MeshStandardMaterial({ color: 0x24302c, roughness: .06, metalness: .1, transparent: true, opacity: .1, envMapIntensity: .5, side: THREE.DoubleSide, depthWrite: false }),
    freno: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .05, .03) }), abierta: new THREE.MeshBasicMaterial({ color: new THREE.Color(.1, 2.2, .3) }), cerrada: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .08, .05) }), haz: new THREE.MeshBasicMaterial({ map: halo, side: THREE.DoubleSide, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }) };
}
let GEO = null;
function geometrias() {
  const g = { cerca: [caja3(true), caja3(false)], lejos: [caja3(true, true), caja3(false, true)], vid: [vidrios(true), vidrios(false)], dentro: [interior(true), interior(false)], let: [geoLetrero(true), geoLetrero(false)], gente: [0, 1, 2].map(v => [gente(true, v), gente(false, v)]), hoja: [true, false].map(d => [1, -1].map(k => [hojas(d, k), hojas(d, k, true)])), rueda: [rueda(false), rueda(true)] };
  g.forro = [true, false].map(d => { const B = new Malla(); cascara(B, d, .055, { dentro: true, j0: 1, j1: SEC.length - 1, col: GRIS, techo: CLARO }); return B.geo(); });
  const quads = L => { const B = new Malla(); for (const f of L) f(B); return B.geo(); };
  g.freno = quads([-1, 1].map(s => B => B.bola(-9.045, s * 1.13, 1.31, .015, .066, .066, 'negro', BLA, null, 10, 6)).concat([B => B.caja(-8.985, 0, 2.96, .03, .42, .03, 'negro', BLA)]));
  g.testigo = [true, false].map(d => quads(PUERTAS.filter(p => (p > FD) === d).map(p => B => { B.caja(p, 1.01, 2.93, .1, .02, .035, 'negro', BLA); })));
  { const B = new Malla(); B.quad([8.9, 2.6, .05], [8.9, -2.6, .05], [18.5, -2.6, .05], [18.5, 2.6, .05], [[1, .18], [0, .18], [0, 1], [1, 1]].map(p => [1 - p[0], p[1]])); g.haz = B.geo(); }
  return g;
}

/* ───────── un bus ───────── */
const e3 = new THREE.Euler(0, 0, 0, 'YZX');
export function creaArticulado(o = {}) {
  if (!MBUS.listo) { MBUS.listo = true; MBUS.mats = materiales(); GEO = geometrias(); MBUS.grupo = new THREE.Group(); MBUS.grupo.name = 'megabuses'; G.scene.add(MBUS.grupo); const n = g => g.index.count / 3; MBUS.tri = [GEO.cerca, GEO.vid, GEO.dentro, GEO.forro, GEO.gente[0], GEO.let].flat().reduce((s, g) => s + n(g), 0) + GEO.hoja.flat(2).reduce((s, g) => s + n(g), 0) + n(GEO.rueda[0]) * 2 + n(GEO.rueda[1]) * 4; MBUS.triLejos = n(GEO.lejos[0]) + n(GEO.lejos[1]); }
  const M = MBUS.mats, k = MBUS.L.length, v = k % 3, pon3 = (p, g, m, sombra) => { const x = new THREE.Mesh(g, m); x.castShadow = !!sombra; x.receiveShadow = true; p.add(x); return x; };
  const b = { g: new THREE.Group(), C: [new THREE.Group(), new THREE.Group()], x: 0, y: 0, z: 0, nivel: -1, puerta: 0, meta: 0, rod: 0, giro: 0, gi: 9, ca: 9, freno: false, quieto: !!o.quieto, visible: true, num: o.num || 'MI-' + String(51 + (k * 7) % 36).padStart(3, '0') };
  b.letrero = haceLetrero(b.num, o.destino || 'PARQUE OLAYA', o.ruta || 'T1'); b.cerca = []; b.medio = []; b.lejos = []; b.hojas = []; b.ruedas = [];
  b.C.forEach((c, i) => { b.g.add(c); c.matrixAutoUpdate = true; b.medio.push(pon3(c, GEO.cerca[i], M.caja, 1)); b.lejos.push(pon3(c, GEO.lejos[i], M.caja)); const vi = pon3(c, GEO.vid[i], M.vidrio); vi.receiveShadow = false; vi.renderOrder = 3; b.medio.push(vi); (b.vid = b.vid || []).push(vi); b.medio.push(pon3(c, GEO.let[i], b.letrero.mat)); b.cerca.push(pon3(c, GEO.dentro[i], M.dentro), pon3(c, GEO.forro[i], M.forro), pon3(c, GEO.gente[v][i], M.dentro)); const te = pon3(c, GEO.testigo[i], M.cerrada); b.cerca.push(te); (b.test = b.test || []).push(te);
    [1, -1].forEach((s, h) => { const q = new THREE.Group(); q.userData.s = s; c.add(q); b.hojas.push(q); b.medio.push(q); pon3(q, GEO.hoja[i][h][0], M.caja); const w = pon3(q, GEO.hoja[i][h][1], M.vidrio); w.renderOrder = 3; b.vid.push(w); }); });
  EJES.forEach((e, i) => { for (const s of [-1, 1]) { const q = new THREE.Group(), r = pon3(q, GEO.rueda[i ? 1 : 0], M.caja, 1); q.position.set(e, ZEJE, -s * 1.07); if (s > 0) q.rotation.y = PI; q.userData = { r, s, del: !i }; b.C[i < 2 ? 0 : 1].add(q); b.ruedas.push(q); b.medio.push(q); } });
  b.fu = pon3(b.C[0], geoFuelle(), M.fuelle, 1); b.fr = pon3(b.C[1], GEO.freno, M.freno); b.fr.castShadow = false; b.haz = pon3(b.C[0], GEO.haz, M.haz); b.haz.receiveShadow = false; b.haz.renderOrder = 8; b.haz.visible = false;
  /* P: los puntos del mapa [x, y, z, ladeo] bajo los tres ejes; el ladeo es lo que sube la calle hacia la izquierda, por metro. La articulación cuelga de la caja de adelante y la de atrás la sigue */
  b.pon = P => {
    const [a, c, d] = P, l = Math.hypot(a[0] - c[0], a[1] - c[1]) || 1, fx = (a[0] - c[0]) / l, fy = (a[1] - c[1]) / l, p1 = Math.atan2(a[2] - c[2], EJES[0] - EJES[1]), jx = c[0] - fx * (EJES[1] - JUNTA), jy = c[1] - fy * (EJES[1] - JUNTA), jz = c[2] - Math.tan(p1) * (EJES[1] - JUNTA), l2 = Math.hypot(jx - d[0], jy - d[1]) || 1, gx = (jx - d[0]) / l2, gy = (jy - d[1]) / l2, p2 = Math.atan2(jz - d[2], JUNTA - EJES[2]);
    let r1 = ((a[3] || 0) + (c[3] || 0)) / 2, r2 = d[3] || 0; { const m = (r1 + r2) / 2, h = clamp((r1 - r2) / 2, -.02, .02); r1 = m + h; r2 = m - h; }   /* el fuelle casi no se tuerce: las dos cajas se ladean juntas */
    const cj = (C, x, y, z, ux, uy, pi, la) => { e3.set(Math.atan(la), Math.atan2(uy, ux), pi); C.quaternion.setFromEuler(e3); C.position.set(-JUNTA, 0, 0).applyQuaternion(C.quaternion); C.position.x += x; C.position.y += z; C.position.z -= y; };
    cj(b.C[0], jx, jy, jz, fx, fy, p1, r1); cj(b.C[1], jx, jy, jz, gx, gy, p2, r2); b.x = jx; b.y = jy; b.z = jz; b.f = [fx, fy, gx, gy]; const gi = Math.atan2(fx * gy - fy * gx, fx * gx + fy * gy), ca = p2 - p1; b.dobla = Math.abs(gi - b.gi) > .002 || Math.abs(ca - b.ca) > .002; if (b.dobla) { b.pide = [gi, ca]; } };
  b.g.visible = false; MBUS.grupo.add(b.g); MBUS.L.push(b); return b;
}
/* las dos cajas, para choques y tráfico */
export const cajasDe = (b, v) => { const [fx, fy, gx, gy] = b.f, a = (LARGO + JUNTA * -1 + 0) / 2, c = (LARGO + JUNTA) / 2, A = { x: b.x + fx * a, y: b.y + fy * a, z: b.z, fx, fy, largo: a * 2, ancho: ANCHO * 2, alto: 3.2, v }, C = { x: b.x - gx * c, y: b.y - gy * c, z: b.z, fx: gx, fy: gy, largo: c * 2, ancho: ANCHO * 2, alto: 3.2, v }; return [A, C]; };
/* [x, y, z, ladeo] de un eje en (x, y) con rumbo (fx, fy), sobre una calle de altura alto(x, y) */
export const apoyo = (x, y, fx, fy, alto) => [x, y, alto(x, y), clamp((alto(x - fy * 1.07, y + fx * 1.07) - alto(x + fy * 1.07, y - fx * 1.07)) / 2.14, -.2, .2)];
/* un bus quieto sobre una calle: en(d) da el punto [x, y] del carril a d metros por delante del centro */
export function parqueado(en, alto, o) { const b = creaArticulado(Object.assign({ quieto: true }, o)); { const f = en(9), t = en(-9), l = Math.hypot(f[0] - t[0], f[1] - t[1]); b.pon(EJES.map(e => { const p = en(e); return apoyo(p[0], p[1], (f[0] - t[0]) / l, (f[1] - t[1]) / l, alto); })); } if (o && o.abierto) b.meta = b.puerta = 1; return b; }

const NIV = [55, 230, 1500];
export function updateMegabuses(cam, dt) {
  if (!MBUS.listo) return; const M = MBUS.mats, n = G.night, zoom = Math.min(2.2, 1 / Math.tan(cam.fov * PI / 360) / 1.7); uNoche.value = n; M.caja.emissiveIntensity = lerp(.12, 2.6, n); M.dentro.emissiveIntensity = lerp(.55, 1.8, n); M.haz.opacity = n * .5; MBUS.cerca = 0;
  for (const b of MBUS.L) {
    const d = Math.hypot(b.x - cam.position.x, b.z + 1.6 - cam.position.y, -b.y - cam.position.z) / zoom, ver = b.visible && d < NIV[2]; if (b.g.visible !== ver) b.g.visible = ver; if (!ver) { b.puerta = b.meta; continue; }
    /* con un margen, para que no salte de un nivel a otro en el límite */
    let q = d < NIV[0] ? 0 : d < NIV[1] ? 1 : 2; if (q > b.nivel && b.nivel >= 0 && d < NIV[b.nivel] * 1.08) q = b.nivel; if (q !== b.nivel) { b.nivel = q; for (const m of b.cerca) m.visible = q === 0; for (const m of b.medio) m.visible = q < 2; for (const m of b.lejos) m.visible = q === 2; b.vi = null; }
    { const vi = q ? M.oscuro : MBUS.dentro === b ? M.claro : M.vidrio; if (b.vi !== vi) { b.vi = vi; for (const m of b.vid) m.material = vi; } }
    if (!q) MBUS.cerca++; b.haz.visible = n > .1 && q < 2 && !b.quieto; b.fr.visible = b.freno && q < 2; b.letrero.mat.emissiveIntensity = lerp(1.1, 1.7, n);
    if (b.pide && (q < 2 || b.gi === 9)) { b.gi = b.pide[0]; b.ca = b.pide[1]; b.pide = null; doblaFuelle(b.fu.geometry, b.gi, b.ca); }
    if (q === 2) { b.puerta = b.meta; continue; }
    if (b.puerta !== b.meta) { const e = dt / 1.3; b.puerta = b.puerta < b.meta ? Math.min(b.meta, b.puerta + e) : Math.max(b.meta, b.puerta - e); }
    if (b.hp !== b.puerta) { b.hp = b.puerta; const f = clamp(b.puerta / .25, 0, 1), s = clamp((b.puerta - .15) / .85, 0, 1), c = s * s * (3 - 2 * s) * (AP - .03); for (const h of b.hojas) h.position.set(h.userData.s * c, 0, -f * .075); const m = b.puerta > .02 ? M.abierta : M.cerrada; for (const x of b.test) x.material = m; }
    if (b.rv !== b.rod || b.gv !== b.giro) { b.rv = b.rod; b.gv = b.giro; for (const w of b.ruedas) { const { r, s, del } = w.userData; r.rotation.z = s > 0 ? b.rod : -b.rod; if (del) w.rotation.y = (s > 0 ? PI : 0) + b.giro; } }
  }
}
