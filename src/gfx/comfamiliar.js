/* Clínica Comfamiliar Risaralda (Pereira, avenida Circunvalar n.º 3-01), tal como era hasta el terremoto del 10 de agosto de 2026, que la dejó
   sin la mayor parte de su capacidad. La planta del cuerpo principal es la de OpenStreetMap (vía 184332174); lo demás, de Street View
   (septiembre de 2017), de la foto aérea y de fotos de visitantes (julio de 2025):
   · un cuerpo de ladrillo a la vista de 93 × 24 m, tres pisos por la avenida y sótanos que asoman por detrás, donde cae el terreno;
   · veintisiete ejes de ventanas hundidas con marco azul escalonado, y arriba una fila de rendijas;
   · los pórticos de la entrada y de urgencias: machones de ladrillo, dinteles azules y el carril que pasa por debajo;
   · la jardinera corrida con su seto y la baranda de tubo azul, el andén de ladrillo, el parqueadero con sus filas, islas, acacias y torres de
     luz, la portería de cornisa naranja, el pasillo cubierto de teja del norte, el edificio bajo y el parqueadero de atrás;
   · el costado sur de la sede vecina de Comfamiliar (rebeca.js levanta el resto), con su corredor de ladrillo y remate azul.
   Estimado: las alturas (a ojo sobre las fotos), la fachada de atrás, los equipos de la cubierta y lo que se ve tras los vidrios. Los avisos van
   en letra corriente y sin emblemas. */
import * as THREE from 'three';
import { W } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { cyl, box } from './victoria.js';
import { Obra, Mascara, caja, dentro, rnd, suelo, explanadas } from './bloques.js';
import { lado, Lienzo, PALO } from './coomnes.js';
import { poner } from './carros.js';
import { motosAparcadas } from './motos.js';
import { arbol } from './arboles.js';
import { kit } from './plazasol.js';

export const CLIN = { ready: false, tri: 0, ocultos: 0, carros: 0 };

/* el marco: u a lo largo del frente, de sur a norte; v hacia adentro (la avenida queda en v negativo) */
const O0 = [4375.9, 2630.7], DU = [.5636, .826], DV = [.826, -.5636], NU = [-DU[0], -DU[1]], NV = [-DV[0], -DV[1]];
const xy = (u, v) => [O0[0] + DU[0] * u + DV[0] * v, O0[1] + DU[1] * u + DV[1] * v], XY = Q => Q.map(p => xy(p[0], p[1]));
const FR = (a, b) => lado(xy(a[0], a[1]), xy(b[0], b[1]));
const LU = 93, LV = 24.5, ZG = 1458.95, Z0 = ZG + .16, ZT = ZG + 11.6;
const PRI = [[0, 0], [LU, 0], [LU - 1, LV], [-1.2, LV]], BAJO = [[45, 31.4], [83, 31.4], [83, 44.5], [45, 44.5]], NEXO = [[57, LV], [68, LV], [68, 31.4], [57, 31.4]], PLANTA = [[4455.5, 2656.5], [4461, 2653.5], [4481.5, 2673], [4477, 2677.5]];
/* pórticos: u0, u1, y el vano vidriado de detrás */
const POR = [{ u0: 54, u1: 66, a: 55.6, b: 64.4, k: 'entrada' }, { u0: 9.8, u1: 21.4, a: 11.6, b: 19.6, k: 'urgencias' }], VP = -12, HP = 5;
const LOTE = [[4347, 2709], [4352.5, 2722], [4371.5, 2748], [4376, 2747], [4389, 2751], [4428.5, 2724], ...XY([[95, -.5], [-.5, -.5]]), [4374, 2633], [4362, 2640], [4355, 2665], [4358, 2690]];
const PRADO = XY([[86, -11.5], [96.5, -14], [98.5, -4], [94.5, -1], [85.5, -1]]), PATIO = [[4425.5, 2715.5], [4447.5, 2700.5], [4454, 2713], [4450, 2722], [4433, 2733]];
const ABAJO = [[4476, 2738], [4492, 2737], [4519, 2727], [4541, 2729], [4552, 2708], [4563, 2684], [4554, 2656], [4538, 2664], [4517, 2684], [4512, 2698], [4495, 2706], [4477, 2712], [4468, 2718], [4452, 2712], [4449, 2722], [4466, 2738]];
const COSTADO = XY([[92, -2], [101, -2], [99, 29], [91, 29]]);
const COMF = [[4450.7, 2712.8], [4476.5, 2748.8], [4417.2, 2791.7], [4391.4, 2755.7]];   /* la sede vecina, de rebeca.js */
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const BLA = [1, 1, 1], AZU = C('#4a6399'), AZO = C('#3a507c'), CIE = C('#d9d6cd'), GRI = C('#b7b6b0'), CON = C('#a5a39b'), NAR = C('#e8962e'), VER = C('#86a07f'), OSC = C('#2b2f34'), BEI = C('#cdbb98');
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* ───────── relieve: el frente y media planta comparten nivel; por detrás el terreno baja y asoman los sótanos ───────── */
export function padComfamiliar() { const pad = explanadas([{ Q: [XY([[-3, -14], [95, -14], [95, 12], [-3, 12]])], b: 7, h: ZG }], 7); (W.pads = W.pads || []).push(pad); CLIN.pad = pad; }

/* ───────── antes de levantar la ciudad ───────── */
export function prepComfamiliar() {
  if (!CLIN.pad || !W.cellPT || !W.bHide) return; const P = XY(PRI), Q3 = [P, XY(BAJO), XY(NEXO), PLANTA, LOTE, PATIO, ABAJO, COSTADO]; let nh = 0;
  for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && Q3.some(Q => dentro(W.bCx[b], W.bCy[b], Q))) { W.bHide[b] = 1; nh++; }
  const en = (x, y) => x > 4340 && x < 4570 && y > 2605 && y < 2755 && Q3.some(Q => dentro(x, y, Q));
  if (W.roads) W.roads.forEach(r => { if (r.cls < 5 || !r.P || r.a === undefined || r.P.clin) return; const Q = r.P; let toca = false; for (let k = r.a; k <= r.b && !toca; k++) toca = en(Q[k * 2], Q[k * 2 + 1]); if (!toca) return; Q.clin = 1; for (const h of ['sinCalzada', 'sinAnden', 'sinPoste', 'sinFarola']) { const prev = Q[h]; Q[h] = (x, y) => (prev && prev(x, y)) || en(x, y); } });
  if (W.junc) for (const J of W.junc) if (en(J.x, J.y) && !(J.lift > 1)) { J.sinAnden = true; J.plano = true; J.lift = -10; }   /* sin las losetas redondas de los cruces del mapa */
  const m = new Mascara(4335, 2600, 4575, 2760, 2); for (const Q of Q3) m.poli(Q, 1.5); m.poli([xy(100, 0), xy(100, 30), xy(-2, 30), xy(-2, 0)], 1); m.aplica();
  CLIN.ocultos = nh; CLIN.ready = nh > 0;
}

/* ───────── calcas: vidrios, recepciones, avisos y letreros del piso ───────── */
function calcas() {
  const A = new Lienzo(2048, 1024), R = rnd(301), LZ = ['#e9f1f6', '#dfeaf2', '#f4ead0', '#eaf2f4'];
  const letras = (d, t, x, y, alto, col, est, luz, al) => { for (const [c, k] of [[d.c, col], [d.e, luz === undefined ? col : luz]]) { if (!k) continue; c.fillStyle = k; c.textAlign = al || 'center'; c.textBaseline = 'alphabetic'; c.font = (est || '700') + ' ' + Math.round(alto * d.sy) + 'px ' + PALO; c.fillText(t, d.X(x), d.Y(y)); } };
  /* vidrio oscuro de una ventana en dos hojas; enc: encendida · per: persiana bajada a medias */
  const hoja = (k, enc, per) => A.add(k, 1.6, 2.1, 80, d => { d.rr(0, 0, 1.6, 2.1, '#2a3036'); for (const x of [.04, .82]) { d.grad(x, .05, .74, 1.4, '#4c5d68', '#1d262d'); d.grad(x, 1.5, .74, .55, '#5a6c77', '#39464f'); if (enc) { d.luz(x, .05, .74, 1.4, enc); d.luz(x, 1.5, .74, .55, enc); d.r(x, .05, .74, 2, 'rgba(225,232,234,.28)'); } }
    if (per) { for (let y = 2.02; y > 2.05 - per; y -= .055) { d.r(.04, y, 1.52, .035, 'rgba(222,220,210,.85)'); if (enc) d.luz(.04, y - .02, 1.52, .02, '#6d6a62'); } } else d.r(.1 + R() * .5, .05, .5, .5 + R() * .4, 'rgba(180,190,192,.16)');
    d.linea(.1, .4, .7, 1.5, 'rgba(210,225,235,.10)', .12); });
  hoja('v0', 0, 0); hoja('v1', 0, .9); hoja('v2', LZ[0], 0); hoja('v3', LZ[1], .7); hoja('v4', 0, 1.6); hoja('v5', LZ[2], 1.2);
  A.add('r0', 1.5, .3, 60, d => { d.rr(0, 0, 1.5, .3, '#1f262c'); d.r(0, .2, 1.5, .1, 'rgba(0,0,0,.4)'); }); A.add('r1', 1.5, .3, 60, d => { d.rr(0, 0, 1.5, .3, '#c9d3d6'); d.luz(0, 0, 1.5, .3, LZ[0]); });
  /* gente y muebles detrás del vidrio, a grandes rasgos */
  const gente = (d, x, y, col) => { d.r(x - .16, y + .75, .32, .62, col); d.r(x - .13, y, .11, .78, '#2b3038'); d.r(x + .02, y, .11, .78, '#2b3038'); d.r(x - .09, y + 1.4, .18, .22, '#9a6b4d'); };
  A.add('entrada', 8.8, 3, 70, d => { d.rr(0, 0, 8.8, 3, '#c9ccc9'); d.luz(0, 0, 8.8, 3, '#6f7674'); d.r(0, 0, 8.8, .5, '#8d8377'); d.r(0, 2.35, 8.8, .65, '#e6e8e6'); for (let x = .5; x < 8.6; x += 1.5) { d.r(x, 2.55, .9, .12, '#ffffff'); d.luz(x, 2.55, .9, .12, '#ffffff'); }
    d.r(4.7, .5, 3.7, 1.05, '#dfe5e6'); d.luz(4.7, .5, 3.7, 1.05, '#8f9a9c'); d.r(4.6, 1.5, 3.9, .1, '#7b8486'); for (const [x, c] of [[5.4, '#2f5aa8'], [6.6, '#e9edf0'], [7.7, '#2f5aa8']]) { d.r(x - .16, 1.55, .32, .35, c); d.r(x - .09, 1.9, .18, .22, '#8f6448'); }
    letras(d, 'Informacion'.replace('cion', 'ción'), 6.5, 2.12, .2, '#27509f', '700'); gente(d, 1.2, .45, '#8a3b34'); gente(d, 3.6, .4, '#e2e0d6'); for (let x = 1.7; x < 3.2; x += .5) { d.r(x, .4, .42, .45, '#2f5aa8'); d.r(x, .8, .42, .5, '#2f5aa8'); }
    for (const x of [0, 2.15, 4.35, 6.55, 8.72]) d.rr(x, 0, .08, 3, '#8f9698'); d.rr(0, 2.3, 8.8, .06, '#8f9698'); d.rr(3.2, 0, .05, 2.3, '#8f9698'); d.r(2.23, 1, 2.1, .12, 'rgba(255,255,255,.55)'); d.linea(.4, .3, 1.6, 2.2, 'rgba(255,255,255,.18)', .22); });
  A.add('urgencias', 8, 3, 70, d => { d.rr(0, 0, 8, 3, '#d5d8d6'); d.luz(0, 0, 8, 3, '#7a8280'); d.r(0, 0, 8, .4, '#9a9488'); d.r(0, 2.35, 8, .65, '#eceeec'); for (let x = .4; x < 7.8; x += 1.4) { d.r(x, 2.55, .8, .12, '#fff'); d.luz(x, 2.55, .8, .12, '#fff'); }
    d.r(.3, .4, 2.2, 1.9, '#b9c6c9'); d.r(5.4, .4, 2.3, 1.05, '#e4e9ea'); gente(d, 6.2, .8, '#3f8f8a'); gente(d, 7.1, .8, '#e9edf0'); gente(d, 1.1, .35, '#44546b'); gente(d, 3.4, .35, '#a5562f'); d.r(4.2, .5, 1.1, .1, '#e9edf0'); d.r(4.2, .2, .05, .35, '#777'); d.r(5.2, .2, .05, .35, '#777');
    letras(d, 'URGENCIAS', 4, 2.42, .24, '#c3272b', '800'); for (const x of [0, 2.6, 3.95, 5.3, 7.92]) d.rr(x, 0, .08, 3, '#8f9698'); d.rr(0, 2.3, 8, .06, '#8f9698'); d.r(2.7, 1, 2.6, .12, 'rgba(47,90,168,.6)'); });
  for (const [k, c0, m] of [['loc0', '#b98d5f', 1], ['loc1', '#c7cbc9', 0]]) A.add(k, 4, 3, 60, d => { d.rr(0, 0, 4, 3, c0); d.luz(0, 0, 4, 3, m ? '#7a5e38' : '#6c7474'); d.r(0, 0, 4, .35, '#7d6f60'); for (let x = .4; x < 3.8; x += 1.1) { d.r(x, 2.6, .5, .1, '#fff'); d.luz(x, 2.6, .5, .1, '#fff'); } d.r(.4, .35, 3.2, .95, m ? '#5c3a24' : '#dfe4e4'); for (let q = 0; q < 14; q++) d.r(.4 + R() * 3, 1.4 + R() * .8, .12 + R() * .2, .15 + R() * .25, ['#c9402f', '#e2b13c', '#3d6f45', '#e8e4d8', '#2f5aa8'][(R() * 5) | 0]); gente(d, 1 + R() * 2, .3, m ? '#1f3f7a' : '#8a8f96'); for (const x of [0, 1.3, 2.62, 3.92]) d.rr(x, 0, .08, 3, '#8f9698'); d.rr(0, 2.25, 4, .06, '#8f9698'); });
  A.add('cinta', 4, 1.3, 60, d => { d.rr(0, 0, 4, 1.3, '#23282d'); for (let x = .04; x < 3.9; x += 1) { d.grad(x, .05, .92, 1.2, '#53636d', '#222b32'); if (R() < .4) { d.luz(x, .05, .92, 1.2, LZ[(R() * 4) | 0]); d.r(x, .05, .92, 1.2, 'rgba(225,230,230,.25)'); } } });
  /* avisos: azules, letra blanca */
  const placa = (k, w, h, ppm, f, borde) => A.add(k, w, h, ppm, d => { d.rr(0, 0, w, h, borde || '#cfd3d6'); d.r(.05, .05, w - .1, h - .1, '#4a70b0'); d.luz(.05, .05, w - .1, h - .1, '#234a8c'); f(d, w, h); });
  placa('a-ent', 4.4, 1.5, 90, d => { letras(d, 'Entrada', 1.75, .72, .6, '#fff', 'italic 700'); letras(d, 'Entrance', 2, .3, .27, '#dfe8f4', 'italic 400'); });
  placa('a-urg', 4.4, 1.5, 90, d => { letras(d, 'Urgencias', 2.2, .72, .6, '#fff', 'italic 700'); letras(d, 'Emergency', 2.2, .3, .27, '#dfe8f4', 'italic 400'); });
  placa('a-com', 5, .9, 80, d => letras(d, 'Comfamiliar Risaralda', 2.5, .3, .42, '#fff', '700')); placa('a-sede', 8, 1.3, 70, d => letras(d, 'Comfamiliar', 4, .38, .85, '#fff', '700'));
  placa('a-sal', 2.2, .9, 90, d => { letras(d, 'SALIDA', 1.1, .48, .3, '#fff', '700'); letras(d, 'Parqueadero', 1.1, .16, .2, '#fff', '400'); }); placa('a-ing', 2.2, .9, 90, d => { letras(d, 'ENTRADA', 1.1, .48, .3, '#fff', '700'); letras(d, 'Clínica', 1.1, .16, .2, '#fff', '400'); });
  placa('a-tot', 3, 4.2, 80, d => { letras(d, 'Comfamiliar', 1.5, 3.3, .46, '#fff', '700'); letras(d, 'Risaralda', 1.5, 2.9, .28, '#dfe8f4', '400'); d.rr(.3, 2.62, 2.4, .04, '#fff'); letras(d, 'CLÍNICA', 1.5, 2.02, .44, '#fff', '800'); letras(d, 'Urgencias  24 horas', 1.5, 1.45, .25, '#ffe08a', '700'); letras(d, 'Consulta externa', 1.5, 1.02, .24, '#fff', '400'); letras(d, 'Parqueadero', 1.5, .6, .24, '#fff', '400'); }, '#e6e9ec');
  A.add('a-clin', 7.6, .9, 70, d => { d.r(0, 0, 7.6, .9, 'rgba(244,244,240,.34)'); letras(d, 'Clínica Comfamiliar', 3.8, .22, .72, '#f4f4f0', '700', '#5c5c58'); });
  A.add('s-ns', 3.4, 1.3, 50, d => (d.r(0, 0, 3.4, 1.3, 'rgba(233,230,218,.34)'), letras(d, 'NO SIGA', 1.7, .2, .85, '#e9e6da', '800', null))); A.add('s-pare', 2.6, 1.3, 50, d => (d.r(0, 0, 2.6, 1.3, 'rgba(233,230,218,.34)'), letras(d, 'PARE', 1.3, .2, .95, '#e9e6da', '800', null)));
  A.add('s-fl', 1, 3, 50, d => { d.r(0, 0, 1, 3, 'rgba(233,230,218,.34)'); d.r(.42, .1, .16, 2, '#e9e6da'); const c = d.c; c.fillStyle = '#e9e6da'; c.beginPath(); c.moveTo(d.X(.5), d.Y(2.95)); c.lineTo(d.X(.95), d.Y(2)); c.lineTo(d.X(.05), d.Y(2)); c.fill(); });
  A.add('s-dis', 1.5, 1.7, 60, d => { const w = '#f1f1ec'; d.r(0, 0, 1.5, 1.7, 'rgba(241,241,236,.34)'); d.aro(.7, .6, .42, w, .1); d.r(.62, .75, .12, .55, w); d.r(.62, .72, .5, .11, w); d.r(1.02, .3, .11, .5, w); const c = d.c; c.fillStyle = w; c.beginPath(); c.arc(d.X(.68), d.Y(1.48), .13 * d.sx, 0, 7); c.fill(); });
  A.add('s-np', 1.7, 1.7, 50, d => { d.r(0, 0, 1.7, 1.7, 'rgba(226,185,31,.34)'); d.aro(.85, .85, .74, '#e2b91f', .12); letras(d, 'P', .85, .5, .95, '#e2b91f', '800', null); d.linea(.35, 1.35, 1.35, .35, '#e2b91f', .12); });
  return A;
}

/* ───────── geometría ───────── */
const P3 = (F, s, e, z) => { const q = F.pt(s, e); return [q[0], q[1], z]; }, zu = z => (z - 1440) / 3;
const pano = (B, F, s0, s1, e, z0, z1, col) => B.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), [s0 / 3, zu(z0), s1 / 3, zu(z0), s1 / 3, zu(z1), s0 / 3, zu(z1)], col);
const canto = (B, F, s, a, b, z0, z1, col) => B.quad(P3(F, s, a, z0), P3(F, s, b, z0), P3(F, s, b, z1), P3(F, s, a, z1), [a / 3, zu(z0), b / 3, zu(z0), b / 3, zu(z1), a / 3, zu(z1)], col);
const plano = (B, F, s0, s1, e0, e1, z, col) => B.quad(P3(F, s0, e1, z), P3(F, s1, e1, z), P3(F, s1, e0, z), P3(F, s0, e0, z), [s0 / 3, e1 / 3, s1 / 3, e1 / 3, s1 / 3, e0 / 3, s0 / 3, e0 / 3], col);
/* prisma: s, e y z; sin fondo si va contra un muro (f = 0) */
const caj = (B, F, s0, s1, e0, e1, z0, z1, col, f) => { pano(B, F, s0, s1, e1, z0, z1, col); canto(B, F, s1, e1, e0, z0, z1, col); canto(B, F, s0, e0, e1, z0, z1, col); if (f !== 0) B.quad(P3(F, s1, e0, z0), P3(F, s0, e0, z0), P3(F, s0, e0, z1), P3(F, s1, e0, z1), [s1 / 3, zu(z0), s0 / 3, zu(z0), s0 / 3, zu(z1), s1 / 3, zu(z1)], col); plano(B, F, s0, s1, e0, e1, z1, col); plano(B, F, s1, s0, e0, e1, z0, col); };
const pon = (D, A, F, k, s0, s1, z0, z1, e) => D.quad(P3(F, s0, e, z0), P3(F, s1, e, z0), P3(F, s1, e, z1), P3(F, s0, e, z1), A.uv(k));
/* un muro con vanos rectangulares { s0, s1, z0, z1 } de verdad: se arma por fajas horizontales */
function muro(B, F, s0, s1, z0, z1, V, col) {
  const zs = [...new Set([z0, z1, ...V.flatMap(h => [h.z0, h.z1])])].filter(z => z >= z0 && z <= z1).sort((a, b) => a - b);
  for (let k = 1; k < zs.length; k++) { const a = zs[k - 1], b = zs[k], H = V.filter(h => h.z0 < b - .001 && h.z1 > a + .001).sort((p, q) => p.s0 - q.s0); let s = s0; for (const h of H) { if (h.s0 > s + .001) pano(B, F, s, h.s0, 0, a, b, col); s = Math.max(s, h.s1); } if (s < s1 - .001) pano(B, F, s, s1, 0, a, b, col); }
}
/* marco azul en dos escalones hacia adentro y el vidrio al fondo */
function ventana(B, D, A, F, s0, s1, z0, z1, k) {
  const anillo = (d, g, e, e2) => { const a = s0 + d, b = s1 - d, c = z0 + d, f = z1 - d; pano(B, F, a, b, e, c, c + g, AZU); pano(B, F, a, b, e, f - g, f, AZU); pano(B, F, a, a + g, e, c + g, f - g, AZU); pano(B, F, b - g, b, e, c + g, f - g, AZU);
    canto(B, F, a + g, e2, e, c + g, f - g, AZO); canto(B, F, b - g, e, e2, c + g, f - g, AZO); plano(B, F, a + g, b - g, e2, e, c + g, AZU); plano(B, F, b - g, a + g, e2, e, f - g, AZO); };
  anillo(0, .17, .05, -.12); anillo(.17, .13, -.12, -.3); pon(D, A, F, k, s0 + .3, s1 - .3, z0 + .3, z1 - .3, -.3);
  canto(B, F, s0, 0, .05, z0, z1, AZU); canto(B, F, s1, .05, 0, z0, z1, AZU); plano(B, F, s0, s1, 0, .05, z1, AZU); plano(B, F, s1, s0, 0, .05, z0, AZU);
}
const zs = p => suelo(p[0], p[1]);

export function buildComfamiliar() {
  if (!CLIN.ready) return; const O = new Obra('comfamiliar'), A = calcas(), cal = A.mat(.9), D = O.buf(cal, false, 1), DS = O.buf(cal, false, 1), R = rnd(1997);
  TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  /* ladrillo a la vista: 3 × 3 m por vuelta, 12 piezas y 40 hiladas */
  const lad = new THREE.MeshStandardMaterial({ map: rep(tex(1024, 1024, (c, w, h) => { c.fillStyle = '#a98a72'; c.fillRect(0, 0, w, h); const r = rnd(12), K = ['#bd6a3e', '#b7643a', '#c27145', '#b05e36', '#bf6d41', '#c8794c', '#b4623a'], a = w / 12, b = h / 40; for (let j = 0; j < 40; j++) for (let i = -1; i < 12; i++) { c.fillStyle = K[(r() * K.length) | 0]; c.fillRect((i + (j & 1) * .5) * a + 1.5, j * b + 1.5, a - 3, b - 3.5); } for (let k = 0; k < 160; k++) { c.fillStyle = r() < .6 ? 'rgba(40,22,16,.05)' : 'rgba(255,225,205,.05)'; c.fillRect(r() * w, r() * h, 10 + r() * 90, 6 + r() * 60); } })), vertexColors: true, roughness: .92, side: THREE.DoubleSide }); lad.map.anisotropy = 8; const B = O.buf(lad);
  const lis = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide }), L = O.buf(lis);
  const verde = O.buf(new THREE.MeshStandardMaterial({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#3f6b2a'; c.fillRect(0, 0, w, h); const r = rnd(9), K = ['#5d8b36', '#33591f', '#78a545', '#294a1b', '#b04a7a']; for (let k = 0; k < 1100; k++) { c.fillStyle = K[r() < .015 ? 4 : (r() * 4) | 0]; c.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); } })), vertexColors: true, roughness: .95 }));
  const pinta = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, o || {})), M = { ama: pinta(0xd8ab22), bla: pinta(0xe4e2d8), azul: pinta(0x4368ad), rueda: new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: .9 }), tubo: new THREE.MeshStandardMaterial({ color: 0x3f61a3, roughness: .45, metalness: .3 }) };
  const lapiso = pinta(0xffffff, { map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5f483e'; c.fillRect(0, 0, w, h); const r = rnd(5), K = ['#8a4b38', '#7d4131', '#935540', '#76402f']; for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { c.fillStyle = K[(r() * 4) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); } })) });
  const F0 = FR([100, 0], [0, 0]), cub = (Bf, u0, u1, v0, v1, z0, z1, col) => caj(Bf, F0, 100 - u1, 100 - u0, -v1, -v0, z0, z1, col), luz = (u, v, z, a, b) => box(O.parts, xy(u, v), z, a, b, .06, DU, O.M.luz, false);

  /* ── 1. el cuerpo principal ── */
  const FW = FR([LU, 0], [0, 0]), FE = FR([-1.2, LV], [LU - 1, LV]), FS = FR([0, 0], [-1.2, LV]), FN = FR([LU - 1, LV], [LU, 0]), PX = XY(PRI), zb = ZG - 14, cual = () => 'v' + [0, 1, 2, 4, 0, 3, 5, 2, 1][(R() * 9) | 0];
  const ejes = []; for (let k = 0; k < 27; k++) ejes.push(1.95 + 3.43 * k);
  { const V = [], hueco = (F, s, z0, z1, k) => { V.push({ s0: s - 1.1, s1: s + 1.1, z0, z1 }); ventana(L, D, A, F, s - 1.1, s + 1.1, z0, z1, k || cual()); };
    for (const u of ejes) { const s = LU - u; if (!POR.some(p => u > p.u0 - 1.2 && u < p.u1 + 1.2)) hueco(FW, s, ZG + .55, ZG + 3.15); if (u < 55.5 || u > 64.5) hueco(FW, s, ZG + 5, ZG + 7.65); pon(D, A, FW, R() < .45 ? 'r1' : 'r0', s - .75, s + .75, ZG + 9.55, ZG + 9.85, .02); caj(B, FW, s - .85, s + .85, 0, .05, ZG + 9.42, ZG + 9.54, BLA, 0); }
    for (const p of POR) V.push({ s0: LU - p.b, s1: LU - p.a, z0: ZG, z1: Z0 + 3 }); muro(B, FW, 0, LU, ZG - 2.5, ZT, V, BLA);
    /* detrás de cada pórtico, la recepción: un zaguán de 4 m y la vidriera */
    for (const p of POR) { const a = LU - p.b, b = LU - p.a, e = -4; pon(D, A, FW, p.k, a, b, Z0, Z0 + 3, e); plano(L, FW, b, a, e, 0, Z0 + 3, CIE); plano(L, FW, a, b, e, 0, Z0 + .005, C('#8f5a4c')); canto(L, FW, a, e, 0, Z0, Z0 + 3, CIE); canto(L, FW, b, 0, e, Z0, Z0 + 3, CIE); caj(L, FW, a - .2, b + .2, -.05, .08, Z0 + 3, Z0 + 3.35, AZU, 0); for (const s of [a - .2, b]) caj(L, FW, s, s + .2, -.05, .08, ZG, Z0 + 3, AZU, 0); for (let u = p.a + 1.2; u < p.b; u += 2.2) luz(u, 2, Z0 + 2.93, 1.2, .3); } }
  { const V = [], z = [ZG - 7.4, ZG - 3.3, ZG + .55, ZG + 5]; for (const u of ejes) { const s = u + 1.2, g = zs(FE.pt(s, 1)); z.forEach((z0, k) => { if (z0 < g + .5 || (k < 3 && u > 56 && u < 69) || (k < 2 && u > 44 && u < 84)) return; const h = k < 2 ? 2 : 2.4; V.push({ s0: s - 1, s1: s + 1, z0, z1: z0 + h }); ventana(L, D, A, FE, s - 1, s + 1, z0, z0 + h, cual()); }); pon(D, A, FE, R() < .5 ? 'r1' : 'r0', s - .75, s + .75, ZG + 9.55, ZG + 9.85, .02); } muro(B, FE, 0, FE.L, zb, ZT, V, BLA); }
  { const V = []; for (const s of [6, 12.2, 18.4]) for (const z0 of [ZG - 3.3, ZG + .55, ZG + 5]) { if (z0 < zs(FS.pt(s, 1)) + .5) continue; V.push({ s0: s - 1, s1: s + 1, z0, z1: z0 + 2.4 }); ventana(L, D, A, FS, s - 1, s + 1, z0, z0 + 2.4, cual()); } muro(B, FS, 0, FS.L, zb, ZT, V, BLA); }
  { const V = []; for (const s of [5.5, 12.2, 18.9]) { V.push({ s0: s - 1.1, s1: s + 1.1, z0: ZG + 5, z1: ZG + 7.65 }); ventana(L, D, A, FN, s - 1.1, s + 1.1, ZG + 5, ZG + 7.65, cual()); } V.push({ s0: 15.5, s1: 19.5, z0: ZG - .6, z1: ZG + 2.7 }); pon(D, A, FN, 'loc1', 15.5, 19.5, ZG - .6, ZG + 2.7, -.25); caj(L, FN, 15.3, 19.7, -.1, .1, ZG + 2.7, ZG + 3, AZU, 0); muro(B, FN, 0, FN.L, zb, ZT, V, BLA); }
  /* albardilla, bajantes y juntas */
  for (const [F, a] of [[FW, LU], [FE, FE.L], [FS, FS.L], [FN, FN.L]]) { caj(B, F, -.06, a + .06, -.35, .06, ZT - .02, ZT + .13, C('#e4d6cc')); pano(B, F, a, 0, -.35, ZT - 1, ZT, C('#c9bcb4')); }
  for (const u of [40.6, 88.4]) { caj(L, FW, LU - u - .06, LU - u + .06, 0, .13, ZG, ZT - .3, C('#d9d7cf'), 0); caj(L, FW, LU - u - .17, LU - u + .17, 0, .2, ZT - .75, ZT - .4, C('#d9d7cf'), 0); }

  /* ── 2. la cubierta: lámina clara, tres pozos de luz y los equipos ── */
  const zc = ZT - .55, pozos = [[13, 12], [25, 12.1], [37.6, 12.2]].map(([u, v]) => [[u - 2.7, v - 2.5], [u + 2.7, v - 2.5], [u + 2.7, v + 2.5], [u - 2.7, v + 2.5]]); O.tapa(PX, pozos.map(XY), zc, O.T.met, 2.4, caja(PX), C('#d5ded8'));
  for (const Q of pozos) { Q.forEach((a, k) => { const b = Q[(k + 1) % 4], F = FR(a, b); pano(B, F, 0, F.L, 0, zc - 5.5, zc + .5, C('#b9aca4')); caj(L, F, -.12, F.L + .12, -.12, .12, zc + .4, zc + .55, GRI); }); O.tapa(XY(Q), null, zc - 5.5, lis, 1, caja(XY(Q)), OSC); }
  cub(L, 75.5, 81.5, 10.4, 15.4, zc, zc + 2.9, BEI); cub(L, 75.3, 81.7, 10.2, 15.6, zc + 2.9, zc + 3.05, GRI); cub(L, 60.5, 66, 17, 23.4, zc, zc + 3.6, GRI); cub(L, 60.3, 66.2, 16.8, 23.6, zc + 3.6, zc + 3.78, CON);
  for (const [u, v] of [[66, 10.6], [70, 10.6], [66, 14.4], [70, 14.4], [52, 18.5], [55.4, 18.5]]) { cub(L, u - 1.5, u + 1.5, v - 1.1, v + 1.1, zc + .3, zc + 2, C('#c4c8c8')); for (const d of [-.7, .7]) cyl(O.parts, xy(u + d, v), zc + 2, .5, .5, .16, O.M.oscuro, 12, false); for (let q = 0; q < 5; q++) cub(L, u - 1.52, u + 1.52, v - 1.12, v + 1.12, zc + .55 + q * .26, zc + .6 + q * .26, C('#8b9092')); }
  cub(L, 68, 75, 11.7, 12.5, zc + .4, zc + 1, C('#b9bdbd')); cub(L, 58, 60.6, 18.2, 18.9, zc + .4, zc + 1, C('#b9bdbd')); for (const [u, v] of [[45, 6], [48, 19], [84, 8], [86, 18], [20, 5], [31, 20], [7, 18]]) { cyl(O.parts, xy(u, v), zc, .13, .13, .9, O.M.poste, 8, false); cyl(O.parts, xy(u, v), zc + .9, .26, .26, .16, O.M.poste, 8, false); }
  cyl(O.parts, xy(63, 20), zc + 3.7, .06, .03, 7, O.M.poste, 5, false);

  /* ── 3. los dos pórticos ── */
  POR.forEach((p, q) => { const { u0, u1 } = p, w = 1.2, g = .7, zl = ZG + 3.45, zt = ZG + HP;
    for (const [a, b, c, d] of [[u0, u0 + w, VP, VP + w], [u1 - w, u1, VP, VP + w], [u0, u0 + w, -.55, 0], [u1 - w, u1, -.55, 0]]) cub(B, a, b, c, d, ZG - 1, zl, BLA);
    /* dinteles: faja de ladrillo, una hilada de canto más clara y la albardilla */
    for (const [a, b, c, d] of [[u0, u1, VP, VP + g], [u0, u0 + g, VP + g, 0], [u1 - g, u1, VP + g, 0]]) { cub(B, a, b, c, d, zl, zt, BLA); cub(B, a - .05, b + .05, c - .05, d + (d ? .05 : 0), zt, zt + .12, C('#e4d6cc')); }
    /* marcos azules escalonados de los tres vanos */
    const marco = (F, s0, s1) => { for (const [d, e0, e1, h] of [[0, -g - .05, .05, .3], [.3, -g + .12, -.12, .24]]) { caj(L, F, s0 + d, s1 - d, e0, e1, zl - d - h, zl - d, d ? AZO : AZU); caj(L, F, s0 + d, s0 + d + h, e0, e1, ZG - .3, zl - d - h, d ? AZO : AZU); caj(L, F, s1 - d - h, s1 - d, e0, e1, ZG - .3, zl - d - h, d ? AZO : AZU); } };
    const FF = FR([u1, VP], [u0, VP]), FB = FR([u0, VP], [u0, 0]), FC = FR([u1, 0], [u1, VP]); marco(FF, w, u1 - u0 - w); marco(FB, w, 11.45); marco(FC, .55, 12 - w);
    const T = XY([[u0 + g, VP + g], [u1 - g, VP + g], [u1 - g, 0], [u0 + g, 0]]); O.tapa(T, null, zl + .25, lis, 1, caja(T), CIE); O.tapa(T, null, zt - .4, O.T.gris, 3, caja(T)); for (const u of [u0 + 3.2, (u0 + u1) / 2, u1 - 3.2]) for (const v of [-9, -5.5, -2.2]) luz(u, v, zl + .18, 1.2, .3);
    pon(D, A, FF, q ? 'a-urg' : 'a-ent', .9, 5.3, zl + .05, zl + 1.5, .16); caj(L, FF, .88, 5.32, 0, .14, zl + .03, zl + 1.52, C('#cfd3d6'), 0); if (!q) { pon(D, A, FF, 'a-com', 6.2, 11.2, zl + .35, zl + 1.25, .08); }
    pon(D, A, q ? FB : FC, q ? 'a-urg' : 'a-ent', q ? 3 : 5, q ? 6.6 : 8.6, zl + .15, zl + 1.38, .06); cyl(O.parts, xy(u0 + .3, VP - .16), zl + .7, .1, .1, .28, O.M.blanco, 8, false);
    for (const s of [w + .75, u1 - u0 - w - .75]) cyl(O.parts, FF.pt(s, .9), ZG, .09, .09, .95, M.tubo, 8); });

  /* ── 4. andén, jardinera corrida, seto y baranda de tubo azul ── */
  const tramos = [[.6, 8.6], [22.8, 52.6], [67.4, 84.5]], an = XY([[-1, -4.4], [86, -4.4], [86, 0], [-1, 0]]);
  O.losa(an, null, .15, lapiso, 1.6); cub(L, -1, 86, -4.6, -4.4, ZG - .3, ZG + .17, CON); O.losa(XY([[86, -3.2], [103.5, -3.2], [103.5, -.6], [86, -.6]]), null, .13, lapiso, 1.6);
  for (const [a, b] of tramos) { cub(B, a, b, -1.75, -1.5, ZG - .3, ZG + .85, BLA); for (const u of [a, b - .25]) cub(B, u, u + .25, -1.5, 0, ZG - .3, ZG + .85, BLA); cub(verde, a + .25, b - .25, -1.48, -.35, ZG + .5, ZG + 1.3, BLA);
    for (let u = a + 2; u < b - 1; u += 3.43) arbol(...xy(u, -.95), .8 + R() * .5, R() < .3 ? 'flor' : 'arbusto', { z: ZG + .95 });
    for (let u = a + .3; u < b - 1.4; u += 1.75) { for (const d of [0, 1.35]) cyl(O.parts, xy(u + d, -2.15), ZG + .1, .035, .035, .75, M.tubo, 6, false); box(O.parts, xy(u + .675, -2.15), ZG + .83, 1.42, .07, .07, DU, M.tubo); box(O.parts, xy(u + .675, -2.15), ZG + .5, 1.35, .3, .05, DU, M.tubo); } }
  for (const [u, v] of [[23.6, -3.9], [46, -3.9], [69, -3.9]]) for (const d of [0, .75]) { box(O.parts, xy(u + d, v), ZG + .15, .6, .6, 1, DU, O.M[d ? 'poste' : 'madera']); box(O.parts, xy(u + d, v), ZG + 1.15, .66, .66, .07, DU, O.M.oscuro, false); }

  /* ── 5. el parqueadero del frente ── */
  O.losa(LOTE, null, .05, O.S.asf, 6, null, 2.2);
  const raya = (a, b, w, mat, dz) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * w / 2, y = (b[0] - a[0]) / l * w / 2; O.losa([[a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y], [a[0] + x, a[1] + y]], null, dz || .1, mat, 1, null, 4); };
  /* una fila de plazas del punto a al b, de fondo 5 m, con el morro hacia el lado izquierdo (o el derecho si m < 0) */
  const fila = (a, b, m, ocup, o) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1] * m, d[0] * m], c = Math.floor(l / 2.55), q = (s, e) => [a[0] + d[0] * s + n[0] * e, a[1] + d[1] * s + n[1] * e];
    for (let k = 0; k <= c; k++) { raya(q(k * 2.55, -2.45), q(k * 2.55, 2.45), .11, o && o.col || M.ama); if (k < c && R() < ocup) { const p = q((k + .5) * 2.55, (R() - .5) * .5); poner(p, R() < .75 ? n : [-n[0], -n[1]], zs(p) + .07, { taxi: !!(o && o.taxi && R() < o.taxi) }); CLIN.carros++; } }
    raya(q(0, 2.45), q(c * 2.55, 2.45), .11, o && o.col || M.ama); };
  const fu = (u0, u1, v, m, oc, o) => fila(xy(u0, v), xy(u1, v), m, oc, o);
  fu(23, 53, -16, 1, .82); fu(67, 78, -16, 1, .8); fu(50, 82, -28.3, 1, .86); fu(50, 82, -33.3, -1, .86); fu(51, 80, -42, 1, .84); fu(57, 78, -57.8, -1, .84); fu(50, 72, -67.2, 1, .8, { taxi: .35 }); fu(3, 20, -14.8, 1, .5, { taxi: .3 }); fila(xy(86, -64), xy(86, -40), 1, .8);
  /* plazas azules junto a la entrada */
  for (const u of [55.2, 58.8, 62.4]) { const Q = XY([[u, -18.4], [u + 3.4, -18.4], [u + 3.4, -13.4], [u, -13.4]]); O.losa(Q, null, .075, M.azul, 1, null, 2); Q.forEach((a, k) => raya(a, Q[(k + 1) % 4], .12, M.bla, .13)); }
  const letrero = (k, u, v, dir, w, h) => { const p = xy(u, v), z = zs(p) + .13, r = [dir[1], -dir[0]], q = (a, b) => [p[0] + r[0] * a + dir[0] * b, p[1] + r[1] * a + dir[1] * b, z]; DS.quad(q(-w / 2, -h / 2), q(w / 2, -h / 2), q(w / 2, h / 2), q(-w / 2, h / 2), A.uv(k)); };
  for (const u of [56.9, 60.5, 64.1]) letrero('s-dis', u, -15.4, NV, 1.5, 1.7); for (const u of [27, 48, 73]) letrero('s-fl', u, -9, NU, 1, 3); for (const u of [36, 80]) letrero('s-np', u, -7, NV, 1.7, 1.7); letrero('s-ns', 88, -22, NU, 3.4, 1.3); letrero('s-pare', 47, -22.5, DU, 2.6, 1.3); for (const u of [58, 76]) letrero('s-fl', u, -22.3, DU, 1, 3); for (const u of [60, 74]) letrero('s-fl', u, -46.5, NU, 1, 3); letrero('s-fl', 97, -30, DV, 1, 3);
  /* cebra frente a la sede vecina */
  for (let q = 0; q < 8; q++) raya(xy(93 + q * 1.1, -20), xy(93 + q * 1.1, -16.6), .5, M.bla);
  /* islas de bordillo amarillo con pasto */
  for (const Q of [[[49, -50], [80, -50], [80, -53.6], [49, -53.6]], [[82.6, -26.5], [84.2, -26.5], [84.2, -35], [82.6, -35]], [[48, -26.5], [49.6, -26.5], [49.6, -44], [48, -44]], [[53.4, -18.2], [54.8, -18.2], [54.8, -13.8], [53.4, -13.8]], [[33, -28.6], [47, -28.6], [47, -30], [33, -30]]]) { const X = XY(Q); X.forEach((a, k) => { const b = X[(k + 1) % 4], F = lado(a, b), z = Math.max(zs(a), zs(b)); caj(L, F, 0, F.L, -.1, .1, z - .4, z + .2, C('#d8ab22')); }); O.losa(X, null, .17, O.S.pas, 4); }
  for (const [x, y, h, e] of [[4385, 2700.5, 9.5, 'acacia'], [4376.2, 2720.4, 9, 'guayacan'], [4391.5, 2714, 7.5, 'acacia'], [4366.5, 2707.5, 8.5, 'guayacan'], [...xy(91, -4.6), 7.5, 'acacia'], [4372, 2679, 7, 'acacia'], [4361, 2729.5, 7, 'guayacan']]) arbol(x, y, h, e);
  for (const u of [52, 58, 64, 72, 77]) arbol(...xy(u, -51.8), .9, R() < .5 ? 'duranta' : 'flor', { dz: .2 });
  /* motos bajo el árbol grande */
  const MO = [];
  for (const v of [-32.6, -38.2]) { for (let u = 33.5; u < 47; u += .92) if (R() < .8) { const p = xy(u + R() * .12, v + R() * .2), d = v < -35 ? DV : NV, t = (R() - .5) * .16; MO.push({ p, z: zs(p) + .06, dir: [d[0] - d[1] * t, d[1] + d[0] * t] }); } raya(xy(33, v - 1.3), xy(47, v - 1.3), .1, M.ama); raya(xy(33, v + 1.3), xy(47, v + 1.3), .1, M.ama); }
  O.extra.push(motosAparcadas(MO, .2));
  /* torres de luz */
  for (const [x, y] of [[4356, 2719.5], [4379.4, 2722.4], [4371.2, 2697.6]]) { const p = [x, y], z = zs(p); cyl(O.parts, p, z - .3, .4, .4, .9, O.M.hormigon, 10); cyl(O.parts, p, z, .17, .09, 14, O.M.poste, 8); box(O.parts, p, z + 13.7, 2.2, .12, .12, DU, O.M.poste, false); for (const d of [-.95, -.32, .32, .95]) { const c = [x + DU[0] * d + DV[0] * .2, y + DU[1] * d + DV[1] * .2]; box(O.parts, c, z + 13.75, .5, .3, .42, DU, O.M.oscuro, false); box(O.parts, [c[0] + DV[0] * .17, c[1] + DV[1] * .17], z + 13.8, .42, .04, .32, DU, O.M.luz, false); } }
  /* el aviso alto */
  { const p = [4381.5, 2738.5], z = zs(p); cyl(O.parts, p, z - .3, .3, .22, 5.2, O.M.oscuro, 12); const F = lado([p[0] - DV[0] * 1.5, p[1] - DV[1] * 1.5], [p[0] + DV[0] * 1.5, p[1] + DV[1] * 1.5]), F2 = lado(F.b, F.a); caj(L, F, 0, 3, -.16, .16, z + 4.8, z + 9, AZO); pon(D, A, F, 'a-tot', 0, 3, z + 4.8, z + 9, .18); pon(D, A, F2, 'a-tot', 0, 3, z + 4.8, z + 9, .18); }
  /* la portería: cubierta de cornisa naranja sobre dos machones, caseta azul y talanqueras */
  { const Q = [[4366.2, 2742.6], [4369.8, 2740.4], [4379.6, 2751.2], [4376.4, 2753.4]], F = lado(Q[1], Q[2]), F2 = lado(Q[3], Q[0]), z = zs([4373, 2747]), n = [F.n[0], F.n[1]]; O.tapa(Q, null, z + 5.1, O.T.gris, 3, caja(Q)); O.tapa(Q, null, z + 4.45, lis, 1, caja(Q), CIE); Q.forEach((a, k) => { const G1 = lado(a, Q[(k + 1) % 4]); caj(L, G1, 0, G1.L, -.15, .06, z + 4.4, z + 5.25, NAR); caj(L, G1, 0, G1.L, -.15, .1, z + 5.25, z + 5.35, AZU); });
    for (const [s, w] of [[.3, .8], [F.L / 2 - .4, .8], [F.L - 1.1, .8]]) caj(B, F, s, s + w, -2.4, -1.6, z - .6, z + 4.4, BLA); pon(D, A, F, 'a-ing', 1.5, 3.7, z + 4.38, z + 5.28, .1); pon(D, A, F, 'a-sal', F.L - 4, F.L - 1.8, z + 4.38, z + 5.28, .1); pon(D, A, F2, 'a-ing', F2.L - 4, F2.L - 1.8, z + 4.38, z + 5.28, .1); pon(D, A, F2, 'a-sal', 1.5, 3.7, z + 4.38, z + 5.28, .1);
    const s = F.L / 2 + .6; caj(L, F, s, s + 1.8, -2.9, -1.1, z, z + 2.6, AZU); for (const [G1, a] of [[F, s], [F2, F2.L - s - 1.8]]) pon(D, A, G1, 'v2', a + .2, a + 1.6, z + 1, z + 2.3, G1 === F ? -1.08 : -Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]) + 2.92);
    for (const [a, b] of [[1.3, F.L / 2 - .6], [F.L / 2 + 2.6, F.L - 1.3]]) { const p = F.pt(a, -2); box(O.parts, p, z, .35, .35, 1.05, F.d, O.M.blanco); const N = 6; for (let q = 0; q < N; q++) { const c = F.pt(a + (b - a) * (q + .5) / N, -2); box(O.parts, c, z + .92, (b - a) / N, .07, .09, F.d, q & 1 ? O.M.rojo : O.M.blanco, false); } }
    for (let q = 1; q < 4; q++) box(O.parts, F.pt(F.L * q / 4, -2), z + 4.36, 1.2, .3, .06, F.d, O.M.luz, false); }
  /* reja azul hacia la avenida */
  const reja = P => { for (let k = 0; k < P.length - 1; k++) { const F = lado(P[k], P[k + 1]), n = Math.max(1, Math.round(F.L / 2.2)); for (let q = 0; q < n; q++) { const a = F.pt(F.L * q / n), b = F.pt(F.L * (q + 1) / n), s0 = F.L * q / n, s1 = F.L * (q + 1) / n, z = Math.max(zs(a), zs(b)); caj(B, F, s0, s1, -.12, .12, z - .8, z + .45, BLA); cyl(O.parts, a, z, .045, .045, 1.9, M.tubo, 6); for (const h of [.6, 1.75]) caj(L, F, s0, s1, -.02, .02, z + h, z + h + .05, AZU); for (let t = s0 + .16; t < s1; t += .17) caj(L, F, t, t + .025, -.012, .012, z + .6, z + 1.8, AZU); } } };
  reja([[4353, 2722.6], [4365.8, 2740.6]]); reja([[4358.4, 2690.5], [4348, 2705.4]]);
  for (let k = 0; k < 8; k++) arbol(4355.2 + k * 1.45, 2723.6 + k * 2.05, 1.2, 'duranta');
  /* la tapia verde del suroccidente */
  { const P = [[4358.2, 2690], [4356.2, 2677], [4359.4, 2655], [4362.6, 2640.6], [4372.5, 2631.8]]; for (let k = 0; k < P.length - 1; k++) { const F = lado(P[k], P[k + 1]), n = Math.round(F.L / 4); for (let q = 0; q < n; q++) { const s0 = F.L * q / n, s1 = F.L * (q + 1) / n, z = Math.min(zs(F.pt(s0)), zs(F.pt(s1))); caj(L, F, s0, s1, -.1, .1, z - .7, z + 2.5, VER); caj(L, F, s0, s1, -.15, .15, z + 2.5, z + 2.6, GRI); } } }

  /* ── 6. el prado del norte con el letrero y las tres astas ── */
  O.losa(PRADO, null, .2, O.S.pas, 4); PRADO.forEach((a, k) => { const b = PRADO[(k + 1) % PRADO.length], F = lado(a, b), n = Math.max(1, Math.round(F.L / 3)); for (let q = 0; q < n; q++) { const s0 = F.L * q / n, s1 = F.L * (q + 1) / n, z = Math.max(zs(F.pt(s0)), zs(F.pt(s1))); caj(B, F, s0, s1, -.13, .13, z - .8, z + .42, BLA); } });
  { const F = FR([95.5, -10.8], [87, -10.3]), z = zs(F.pt(4)); caj(B, F, 0, F.L, -.18, .18, z - .5, z + 1.5, BLA); pon(D, A, F, 'a-clin', .45, 8.05, z + .4, z + 1.3, .2); }
  for (const u of [88.5, 91.2, 93.9]) { const p = xy(u, -7.4), z = zs(p); cyl(O.parts, p, z, .3, .3, .35, O.M.hormigon, 10, false); cyl(O.parts, p, z, .06, .035, 9, O.M.blanco, 8); cyl(O.parts, p, z + 9, .08, .08, .12, O.M.poste, 8, false); }
  for (const [u, v] of [[87.5, -4], [90, -3], [93, -3.4], [95.5, -5.5], [96, -8]]) arbol(...xy(u, v), 1 + R() * .5, R() < .5 ? 'flor' : 'duranta', { dz: .25 });

  /* ── 7. pasillo cubierto de teja, patio de ambulancias ── */
  O.losa(PATIO, null, .06, O.S.asf, 6, null, 2.2); O.losa(XY([[LU, -.6], [98.5, -.6], [97.5, 25.5], [LU - 1, 25.5]]), null, .09, lapiso, 1.6, null, 2.2);
  const techoC = P => { let S = 0; const N = P.map((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (k) S += Math.hypot(p[0] - P[k - 1][0], p[1] - P[k - 1][1]); return { p, n: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], s: S, z: zs(p) + 3 }; }), Bt = O.buf(O.T.teja), q = (c, e, z) => [c.p[0] + c.n[0] * e, c.p[1] + c.n[1] * e, c.z + z];
    for (let k = 1; k < N.length; k++) { const a = N[k - 1], b = N[k], u0 = a.s / 2.4, u1 = b.s / 2.4; for (const m of [1, -1]) { Bt.quad(q(a, 0, .5), q(b, 0, .5), q(b, 1.7 * m, 0), q(a, 1.7 * m, 0), [u0, 0, u1, 0, u1, .75, u0, .75]); L.quad(q(a, 1.7 * m, -.18), q(b, 1.7 * m, -.18), q(b, 1.7 * m, .02), q(a, 1.7 * m, .02), null, AZU); } }
    for (const c of N) for (const m of [1.4, -1.4]) { const p = [c.p[0] + c.n[0] * m, c.p[1] + c.n[1] * m], g = zs(p); cyl(O.parts, p, g - .3, .07, .07, c.z - g + .35, M.tubo, 8); } O.cinta(P, 1.5, .1, lapiso, 1.6); };
  { const rec = []; for (let q = 0; q <= 7; q++) rec.push([4423.4 + 23.2 * q / 7, 2711.8 - 15.6 * q / 7]); techoC(rec); techoC([[4448.6, 2694.4], [4452.4, 2697.6], [4455.6, 2701.4], [4457.6, 2705.6], [4457.4, 2710], [4454.8, 2713.6], [4451, 2715.8]]); }
  { const a = [4432.6, 2722.6], b = [4447.4, 2712.6], F = lado(a, b); for (let q = 0; q < 4; q++) { const s = q * 4.4, Q = [F.pt(s, 0), F.pt(s + 3.6, 0), F.pt(s + 3.6, 5.4), F.pt(s, 5.4)]; O.losa(Q, null, .1, M.azul, 1, null, 2); Q.forEach((p, k) => raya(p, Q[(k + 1) % 4], .12, M.bla, .13)); if (q !== 2) { const p = F.pt(s + 1.8, 2.7); poner(p, F.n, zs(p) + .13, {}); } } }
  /* ambulancias: furgón blanco, franja roja y barra de luces */
  const ambulancia = (p, d) => { const F = lado([p[0] - d[0] * 2.7, p[1] - d[1] * 2.7], [p[0] + d[0] * 2.7, p[1] + d[1] * 2.7]), z = zs(p) + .07, w = C('#f1f2f0'), roj = C('#c2292c'), v = C('#1f282e'); { const Q = [[0, .4], [5.45, .4], [5.5, .85], [5.35, 1.2], [4.8, 1.42], [4.15, 2.32], [3.75, 2.58], [.08, 2.58]], T3 = THREE.ShapeUtils.triangulateShape(Q.map(q => new THREE.Vector2(q[0], q[1])), []), lad2 = (P, e, col) => { const t = P === Q ? T3 : [[0, 1, 2], [0, 2, 3]]; for (const f of t) L.tri(...f.map(i => P3(F, P[i][0], e, z + P[i][1])), null, col); };
      for (const e of [-.97, .97]) { const m = Math.sign(e); lad2(Q, e, w); lad2([[3.35, 1.42], [4.62, 1.42], [4.08, 2.16], [3.35, 2.16]], e + m * .012, v); lad2([[1.1, 1.6], [2.7, 1.6], [2.7, 2.15], [1.1, 2.15]], e + m * .012, C('#aeb9bd')); lad2([[.02, .85], [5.46, .85], [5.42, 1.08], [.02, 1.08]], e + m * .01, roj); lad2([[.42, 1.4], [.64, 1.4], [.64, 2.1], [.42, 2.1]], e + m * .012, roj); lad2([[.18, 1.64], [.88, 1.64], [.88, 1.86], [.18, 1.86]], e + m * .012, roj); }
      Q.forEach((a, k) => { const b = Q[(k + 1) % Q.length]; L.quad(P3(F, a[0], -.97, z + a[1]), P3(F, a[0], .97, z + a[1]), P3(F, b[0], .97, z + b[1]), P3(F, b[0], -.97, z + b[1]), null, k === 0 ? v : w); }); L.quad(P3(F, 4.77, -.86, z + 1.5), P3(F, 4.77, .86, z + 1.5), P3(F, 4.22, .82, z + 2.26), P3(F, 4.22, -.82, z + 2.26), null, v); canto(L, F, -.012, -.8, .8, z + 1.5, z + 2.2, v); canto(L, F, 5.5, -.55, .55, z + .6, z + .85, v); for (const e of [-.78, .6]) canto(L, F, 5.47, e, e + .2, z + .9, z + 1.08, C('#dfe6e8')); caj(L, F, 3.2, 3.5, -.7, .7, z + 2.58, z + 2.72, roj); }
    for (const s of [.95, 4.5]) for (const e of [-.86, .86]) { const g = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .26, 16), M.rueda), c = F.pt(s, e); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(F.n[0], 0, -F.n[1])); g.position.set(c[0], z + .36, -c[1]); g.updateMatrix(); O.parts.add(g); } };
  ambulancia(xy(24.5, -8.2), NU); ambulancia(xy(15.6, -7), NU); ambulancia([4440.6, 2706.6], [.826, -.5636]);
  /* taxis a la espera junto a la entrada */
  for (const u of [70.5, 76]) { const p = xy(u, -5.8); poner(p, NU, ZG + .07, { taxi: true }); CLIN.carros++; }

  /* ── 8. por detrás: el nexo, el edificio bajo, la planta eléctrica y el parqueadero de abajo ── */
  const bloque = (Q, z1, pisos, tch) => { const X = XY(Q), n = X.length; X.forEach((a, k) => { const F = lado(X[(k + 1) % n], a), V = [], m = Math.max(1, Math.round(F.L / 3.6)); for (let q = 0; q < m && F.L > 6; q++) { const s = F.L * (q + .5) / m; for (const z of pisos) { if (z < zs(F.pt(s, 1)) + .4) continue; V.push({ s0: s - .95, s1: s + .95, z0: z, z1: z + 1.8 }); ventana(L, D, A, F, s - .95, s + .95, z, z + 1.8, cual()); } } muro(B, F, 0, F.L, z1 - 16, z1, V, BLA); caj(B, F, -.05, F.L + .05, -.3, .05, z1, z1 + .13, C('#e4d6cc')); }); O.tapa(X, null, z1 - .4, tch, 3, caja(X)); };
  bloque(BAJO, ZG + 3.4, [ZG + .5, ZG - 3.3, ZG - 6.9], O.T.gris); bloque(NEXO, ZG + 7, [ZG + 4, ZG + .5, ZG - 3.3], O.T.gris);
  { const X = PLANTA, z = Math.max(...X.map(zs)) + 3.2; X.forEach((a, k) => { const b = X[(k + 1) % 4], F = lado(a, b); pano(B, F, 0, F.L, 0, z - 9, z, BLA); caj(L, F, 0, F.L, -.2, .15, z - .25, z + .15, AZU); if (F.L > 9) for (let s = 1.5; s < F.L - 3; s += 4.2) { const g = zs(F.pt(s + 1.3, 1)); if (g < z - 2.6) { caj(L, F, s, s + 2.6, 0, .05, g, g + 2.4, C('#8b9092'), 0); for (let h = .15; h < 2.3; h += .2) caj(L, F, s + .1, s + 2.5, .05, .08, g + h, g + h + .06, C('#5e6467'), 0); } } }); O.tapa(X, null, z, O.T.gris, 3, caja(X)); for (const t of [.25, .5, .75]) cyl(O.parts, [4458 + 21 * t, 2655 + 20 * t], z, .22, .22, 1.8, O.M.poste, 10); }
  O.losa(ABAJO, null, .06, O.S.asf, 6, null, 3);
  for (const [a, b, m, o] of [[[4484, 2731.5], [4517, 2722], 1, .85], [[4490, 2722], [4515, 2711.5], -1, .85], [[4481, 2715], [4509, 2702.5], -1, .85], [[4520, 2693], [4537, 2676], -1, .85], [[4529, 2700], [4549, 2676], 1, .9], [[4534, 2704], [4554, 2680], -1, .9], [[4545, 2716], [4557.5, 2688], 1, .8]]) fila(a, b, m, o, { col: M.bla });
  for (const [x, y] of [[4497, 2716.5], [4526, 2705], [4541, 2688], [4472, 2727]]) { const p = [x, y], z = zs(p); cyl(O.parts, p, z - .3, .11, .07, 8.3, O.M.poste, 8); box(O.parts, [x + .7, y], z + 7.9, 1.6, .24, .12, [1, 0], O.M.oscuro, false); box(O.parts, [x + 1.1, y], z + 7.84, .8, .2, .06, [1, 0], O.M.luz, false); }
  /* la rampa curva de concreto que une los dos niveles */
  { const N = []; for (let q = 0; q <= 16; q++) { const t = q / 16, a = -1.9 + 1.75 * t; N.push([4483 + 21 * Math.cos(a) + 3, 2703 + 21 * Math.sin(a)]); } for (let k = 1; k < N.length; k++) { const F = lado(N[k - 1], N[k]), za = zs(N[k - 1]), zb1 = zs(N[k]); L.wall(N[k - 1], N[k], za + 1, zb1 + 1, za - 1, zb1 - 1, .24, 3, CON); } O.cinta(N.map(p => { const d = Math.hypot(p[0] - 4486, p[1] - 2703); return [4486 + (p[0] - 4486) * (d - 2) / d, 2703 + (p[1] - 2703) * (d - 2) / d]; }), 1.8, .1, O.S.con, 3); }

  /* ── 9. el costado sur de la sede vecina ── */
  { const F = lado(COMF[3], COMF[0]), e = .16, LA = 45.7, zp = Math.max(zs(F.pt(8, 4)), zs(F.pt(30, 4))) + .2, z1 = 1468.8, zr = zp + 4.1, pr = 5.6, F1 = lado(F.pt(0, e), F.pt(F.L, e));
    { const V = []; for (let q = 0; q < 10; q++) { const s = 1.1 + q * 4.46; V.push({ s0: s, s1: s + 4, z0: zp + 5.6, z1: zp + 6.9 }); pon(D, A, F1, 'cinta', s, s + 4, zp + 5.6, zp + 6.9, -.1); V.push({ s0: s, s1: s + 4, z0: zp, z1: zp + 3 }); pon(D, A, F1, q % 3 === 1 ? 'loc0' : 'loc1', s, s + 4, zp, zp + 3, -.1); } muro(B, F1, 0, LA, zp - 5, z1, V, BLA); canto(B, F1, LA, -14, 0, zp - 5, z1, BLA); canto(B, F1, 0, -1, 0, zp - 5, z1, BLA); }
    caj(L, F1, -.1, LA + .15, -.3, .35, z1 - .45, z1 + .25, AZU); caj(L, F1, -.1, LA + .15, -.3, .45, z1 + .25, z1 + .33, AZO); pon(D, A, F1, 'a-sede', 2, 10, zp + 7.2, zp + 8.5, .1); caj(L, F1, 1.95, 10.05, 0, .08, zp + 7.15, zp + 8.55, C('#cfd3d6'), 0);
    /* el corredor: piso, pilastras, dintel azul, faja de ladrillo y faldón de teja */
    caj(B, F1, 0, LA, 0, pr + .3, zp - 5, zp - .02, C('#c9bcb4'), 0); { const Q = [F1.pt(0, 0), F1.pt(LA, 0), F1.pt(LA, pr + .3), F1.pt(0, pr + .3)]; O.tapa(Q, null, zp, lapiso, 1.6, caja(Q)); O.tapa(Q, null, zr - .42, lis, 1, caja(Q), CIE); }
    for (let q = 0; q <= 10; q++) { const s = Math.min(LA - .55, q * (LA - .55) / 10); caj(B, F1, s, s + .55, pr - .55, pr, zp - .3, zr - .7, BLA); }
    caj(L, F1, 0, LA, pr - .5, pr + .04, zr - .75, zr - .4, AZU); caj(B, F1, 0, LA, pr - .55, pr, zr - .4, zr + .15, BLA); for (const s of [0, LA - .3]) { caj(B, F1, s, s + .3, 0, pr - .5, zr - .75, zr + .15, BLA); }
    O.buf(O.T.teja).quad(P3(F1, -.2, pr + .35, zr + .1), P3(F1, LA + .2, pr + .35, zr + .1), P3(F1, LA + .2, 0, zr + 1), P3(F1, -.2, 0, zr + 1), [0, 0, LA / 2.4, 0, LA / 2.4, 2.4, 0, 2.4]);
    for (let q = 0; q < 10; q++) box(O.parts, F1.pt(3 + q * 4.46, 2.8), zr - .5, 1.2, .3, .06, F.d, O.M.luz, false);
    /* jardinera con palmas, gradas y rampa de baranda azul */
    for (const [a, b] of [[1, 9.5], [16, 28], [34, 45]]) { caj(B, F1, a, b, pr + .5, pr + .75, zp - 4, zp + .5, BLA); caj(B, F1, a, b, pr + 1.7, pr + 1.95, zp - 4, zp + .5, BLA); for (const s of [a, b - .25]) caj(B, F1, s, s + .25, pr + .75, pr + 1.7, zp - 4, zp + .5, BLA); caj(verde, F1, a + .25, b - .25, pr + .75, pr + 1.7, zp, zp + .62, BLA); for (let s = a + 1.3; s < b - .5; s += 2.9) { const p = F1.pt(s, pr + 1.22); arbol(p[0], p[1], s % 2 < 1 ? 3.6 : 1.8, s % 2 < 1 ? 'areca' : 'flor', { z: zp + .3 }); } }
    for (const [a, b] of [[10, 15.5], [28.5, 33.5]]) for (let q = 0; q < 3; q++) caj(L, F1, a, b, pr + .3 + q * .35, pr + .65 + q * .35, zp - 4, zp - .15 * (q + 1), CON, 0);
    for (const s of [10, 15.5, 28.5, 33.5]) { for (const x of [pr + .4, pr + 1.4]) cyl(O.parts, F1.pt(s, x), zp - .6, .03, .03, 1.5, M.tubo, 6, false); caj(L, F1, s - .03, s + .03, pr + .4, pr + 1.4, zp + .84, zp + .9, AZU); }
    /* el cuerpo bajo del oriente */
    const z2 = 1466.9, V = []; for (const s of [50, 53]) { V.push({ s0: s, s1: s + .7, z0: z2 - 5.2, z1: z2 - 1.2 }); pon(D, A, F1, 'v0', s, s + .7, z2 - 5.2, z2 - 1.2, -.15); } for (const s of [60.5, 66.5]) { V.push({ s0: s - 1.2, s1: s + 1.2, z0: z2 - 4, z1: z2 - 1.6 }); ventana(L, D, A, F1, s - 1.2, s + 1.2, z2 - 4, z2 - 1.6, cual()); }
    { const g = zs(F1.pt(63.5, 1)); V.push({ s0: 62.2, s1: 64.8, z0: g, z1: g + 2.6 }); pon(D, A, F1, 'loc1', 62.2, 64.8, g, g + 2.6, -.1); caj(L, F1, 61.4, 65.6, 0, 2.2, g + 2.9, g + 3.1, AZU, 0); } muro(B, F1, LA, F.L, 1444, z2, V, BLA); caj(L, F1, LA, F.L + .1, -.3, .3, z2 - .3, z2 + .15, AZU); canto(B, F1, F.L, 0, -1, 1444, z2, BLA); }

  /* la luz sobre el piso: torres, pórticos, corredor de la sede, portería y postes de abajo */
  { const en = (x, y, r) => [x, y, zs([x, y]) + .12, r], LU2 = [en(4356, 2714, 15), en(4362, 2723, 12), en(4384, 2716, 15), en(4374, 2726, 12), en(4376, 2692, 14), en(4367, 2690, 12), en(4373, 2747, 7), en(4498, 2716.5, 11), en(4527, 2705, 11), en(4542, 2688, 11), en(4473, 2727, 11), en(4440, 2716, 9)];
    for (const p of POR) for (const v of [-9, -3.5]) { const c = xy((p.u0 + p.u1) / 2, v); LU2.push([...c, v > -4 ? Z0 + .03 : ZG + .12, 7]); } for (const u of [32, 44, 76]) LU2.push(en(...xy(u, -8), 7));
    kit(O).charcos(LU2); }

  const g = O.fin(); G.scene.add(g); CLIN.group = g; CLIN.tri = O.tri;
}
