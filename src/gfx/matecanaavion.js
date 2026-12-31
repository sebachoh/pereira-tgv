/* Aeropuerto Matecaña: los aviones y los vehículos de plataforma.
   Tres reactores de pasillo único en los puestos 8, 9 y 11, con la pasarela en la puerta; otro en los puestos remotos del
   oriente; dos turbohélices de ala alta; avionetas frente a los hangares; y, cada pocos minutos, uno que despega por la
   pista 08. Alrededor, lo que los atiende: tractores con sus carretas de equipaje, cintas, cisternas, plantas de
   arranque, tractores de empuje, escaleras, el bus de plataforma y las máquinas de bomberos frente a su estación.

   Todo esto es ambientación: las medidas son las de los tipos corrientes (37,6 m de largo y 35,8 de envergadura el
   reactor; 27,2 y 27 el turbohélice; 8,3 y 11 la avioneta) y las libreas son inventadas, sin marcas ni matrículas reales. */
import * as THREE from 'three';
import { clamp } from '../util.js';
import { tex } from './landmarks.js';
import { Obra } from './bloques.js';
import { auto } from './coomnes.js';
import { so, aSO, dSO, C, rnd, LP, ATRAQUE } from './matecanaeje.js';

const TAU = Math.PI * 2;
/* malla con normales propias: lisas en fuselajes y motores, planas en lo demás. Coordenadas del avión: x hacia la nariz,
   y hacia la izquierda, z hacia arriba, con el origen en la nariz, a ras de suelo */
class Malla {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(q, nr, uv, col) { this.p.push(q[0], q[2], -q[1]); this.n.push(nr[0], nr[2], -nr[1]); this.u.push(uv[0], uv[1]); this.c.push(col[0], col[1], col[2]); return this.p.length / 3 - 1; }
  /* cuadrilátero con normales dadas (o plana, si faltan): se ordena solo para que su cara mire hacia la normal */
  quad(P, N, uv, col) { const a = P[0], b = P[1], d = P[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let f = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(f[0], f[1], f[2]) || 1; f = [f[0] / l, f[1] / l, f[2] / l];
    const nn = N || [f, f, f, f], o = this.p.length / 3, U = uv || [this.w, this.w, this.w, this.w]; for (let k = 0; k < 4; k++) this.v(P[k], nn[k], U[k], col || [1, 1, 1]);
    if (!N || f[0] * N[0][0] + f[1] * N[0][1] + f[2] * N[0][2] >= 0) this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); else this.i.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  tri(a, b, c, col) { this.quad([a, b, c, c], null, null, col); }
  caja(x0, x1, y0, y1, z0, z1, col) { const q = (x, y, z) => [x, y, z]; this.quad([q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1)], null, null, col); this.quad([q(x0, y1, z0), q(x1, y1, z0), q(x1, y0, z0), q(x0, y0, z0)], null, null, col);
    this.quad([q(x0, y0, z0), q(x1, y0, z0), q(x1, y0, z1), q(x0, y0, z1)], null, null, col); this.quad([q(x1, y1, z0), q(x0, y1, z0), q(x0, y1, z1), q(x1, y1, z1)], null, null, col); this.quad([q(x1, y0, z0), q(x1, y1, z0), q(x1, y1, z1), q(x1, y0, z1)], null, null, col); this.quad([q(x0, y1, z0), q(x0, y0, z0), q(x0, y0, z1), q(x0, y1, z1)], null, null, col); }
  /* cuerpo de revolución a lo largo de x: estaciones [x, radio, y, z] */
  tubo(E, n, col, uvf, tapas) { for (let i = 0; i < E.length - 1; i++) { const a = E[i], b = E[i + 1]; for (let k = 0; k < n; k++) { const t0 = -Math.PI / 2 + k / n * TAU, t1 = -Math.PI / 2 + (k + 1) / n * TAU, pt = (e, t) => [e[0], e[2] + Math.cos(t) * e[1], e[3] + Math.sin(t) * e[1]], nr = t => [0, Math.cos(t), Math.sin(t)];
      this.quad([pt(a, t0), pt(b, t0), pt(b, t1), pt(a, t1)], [nr(t0), nr(t0), nr(t1), nr(t1)], uvf ? [uvf(a, t0), uvf(b, t0), uvf(b, t1), uvf(a, t1)] : null, col); } }
    for (const [e, sg, c] of tapas || []) for (let k = 0; k < n; k++) { const t0 = k / n * TAU, t1 = (k + 1) / n * TAU; this.quad([[e[0], e[2], e[3]], [e[0], e[2] + Math.cos(t0) * e[1], e[3] + Math.sin(t0) * e[1]], [e[0], e[2] + Math.cos(t1) * e[1], e[3] + Math.sin(t1) * e[1]], [e[0], e[2], e[3]]], [[sg, 0, 0], [sg, 0, 0], [sg, 0, 0], [sg, 0, 0]], null, c); } }
  /* superficie alar: borde de ataque en la raíz (a) y en la punta (b), cuerdas y espesores */
  ala(a, ca, ta, b, cb, tb, col) { const A = [a[0], a[1], a[2] + ta / 2], A2 = [a[0] - ca, a[1], a[2] + ta / 2], B = [b[0], b[1], b[2] + tb / 2], B2 = [b[0] - cb, b[1], b[2] + tb / 2], lo = (p, t) => [p[0], p[1], p[2] - t];
    this.quad([A, A2, B2, B], null, null, col); this.quad([lo(A, ta), lo(B, tb), lo(B2, tb), lo(A2, ta)], null, null, col); this.quad([A, B, lo(B, tb), lo(A, ta)], null, null, col); this.quad([A2, lo(A2, ta), lo(B2, tb), B2], null, null, col); this.quad([B, B2, lo(B2, tb), lo(B, tb)], null, null, col); }
  /* deriva: superficie vertical en el plano de simetría */
  deriva(x0, z0, c0, x1, z1, c1, t, col) { for (const sg of [-1, 1]) this.quad([[x0, sg * t, z0], [x0 - c0, sg * t, z0], [x1 - c1, sg * t * .4, z1], [x1, sg * t * .4, z1]], null, null, col);
    this.quad([[x0, -t, z0], [x0, t, z0], [x1, t * .4, z1], [x1, -t * .4, z1]], null, null, col); this.quad([[x1, -t * .4, z1], [x1, t * .4, z1], [x1 - c1, t * .4, z1], [x1 - c1, -t * .4, z1]], null, null, col); }
  rueda(x, y, r, w, col) { const n = 10; for (let k = 0; k < n; k++) { const t0 = k / n * TAU, t1 = (k + 1) / n * TAU, p = (t, yy, rr) => [x + Math.cos(t) * rr, yy, r + Math.sin(t) * rr]; this.quad([p(t0, y - w, r), p(t1, y - w, r), p(t1, y + w, r), p(t0, y + w, r)], null, null, col); for (const yy of [y - w, y + w]) this.quad([p(0, yy, 0), p(t0, yy, r), p(t1, yy, r), p(0, yy, 0)], null, null, col); } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/* libreas: una fila del lienzo por avión; el fuselaje se pinta de nariz (izquierda) a cola, de la panza (abajo) al lomo */
const LIB = [['#c4202b', '#8e1620'], ['#1e428f', '#e2b21a'], ['#0e8377', '#9bc53d'], ['#e07a1c', '#3b3f45'], ['#5b2d86', '#d9d9de']], NF = LIB.length;
function lienzo() {
  return tex(1024, 128 * NF, (c, w) => { LIB.forEach((L, r) => { const y0 = r * 128, corto = r === 3;
    c.fillStyle = '#f3f3f0'; c.fillRect(0, y0, w, 128); c.fillStyle = '#c4c8cc'; c.fillRect(0, y0 + 98, w, 30);
    /* cola de color con una onda que baja hacia el ala, y una línea bajo las ventanas */
    c.fillStyle = L[0]; c.beginPath(); c.moveTo(w, y0); c.lineTo(790, y0); c.bezierCurveTo(770, y0 + 50, 700, y0 + 92, 600, y0 + 100); c.lineTo(w, y0 + 100); c.closePath(); c.fill();
    c.fillStyle = L[1]; c.beginPath(); c.moveTo(770, y0); c.lineTo(790, y0); c.bezierCurveTo(770, y0 + 50, 700, y0 + 92, 600, y0 + 100); c.lineTo(560, y0 + 100); c.bezierCurveTo(670, y0 + 90, 750, y0 + 50, 770, y0); c.closePath(); c.fill();
    c.fillStyle = L[0]; c.fillRect(110, y0 + 66, 480, 3);
    /* ventanillas, parabrisas y puertas */
    c.fillStyle = '#17212b'; for (let x = corto ? 170 : 150; x < (corto ? 760 : 800); x += corto ? 19 : 14) c.fillRect(x, y0 + 46, corto ? 8 : 6, 9);
    c.beginPath(); c.moveTo(30, y0 + 44); c.lineTo(46, y0 + 30); c.lineTo(80, y0 + 28); c.lineTo(84, y0 + 44); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(60,66,72,.8)'; c.lineWidth = 1.5; for (const x of corto ? [780] : [128, 818]) c.strokeRect(x, y0 + 36, 20, 46); c.fillStyle = '#f3f3f0'; c.fillRect(300, y0 + 4, 200, 12); }); });
}
const vFila = (r, v) => 1 - (r + 1 - clamp(v, .03, .97)) / NF;

const TIPOS = {
  jet: { L: 37.6, est: [[0, .12, 3.55], [.5, .72, 3.6], [1.4, 1.22, 3.72], [2.8, 1.66, 3.88], [4.6, 1.93, 3.98], [6.2, 1.98, 4], [24.5, 1.98, 4], [28.5, 1.78, 4.2], [32, 1.3, 4.62], [35, .72, 5.05], [37.2, .28, 5.3], [37.6, .1, 5.35]],
    ala: [[11.6, 1.5, 2.72], 6.8, .62, [19.4, 17, 4.1], 1.65, .2], punta: 2.4, mot: { y: 5.75, z: 1.74, x0: 10.3, x1: 14.9, r: 1.12 }, estab: [[31.8, .5, 5.35], 3.8, .26, [35, 6.2, 5.9], 1.5, .1], der: [29.9, 5.75, 6.4, 34.9, 11.75, 2.4, .24],
    tren: [[5.1, .28, .38, 2], [17.9, 3.8, .57, 3.1]], nav: [19.6, 17.2, 4.3] },
  helice: { L: 27.2, est: [[0, .1, 2.3], [.5, .55, 2.36], [1.5, 1, 2.5], [3, 1.34, 2.62], [4.4, 1.43, 2.65], [17, 1.43, 2.65], [20.5, 1.2, 2.95], [24, .7, 3.5], [26.6, .3, 3.9], [27.2, .12, 3.98]],
    ala: [[10.9, 0, 4.02], 2.75, .34, [11.6, 13.5, 4.02], 1.55, .16], helices: { y: 4.05, z: 3.7, x0: 8.4, x1: 12.6, r: .58, rp: 1.95 }, estabT: [[24.9, 0, 7.55], 2, .14, [25.4, 3.65, 7.55], 1.1, .08], der: [20.9, 3.9, 4.6, 25.1, 7.55, 2.5, .18],
    tren: [[2.5, .2, .28, 1.3], [12.2, 2.05, .42, 1.5]], carena: true, nav: [11.4, 13.6, 4.05] },
  avioneta: { L: 8.3, est: [[0, .22, 1.42], [.35, .48, 1.4], [1.3, .6, 1.42], [3.3, .62, 1.5], [4.6, .44, 1.55], [6.6, .22, 1.62], [8.2, .1, 1.66]],
    ala: [[1.75, 0, 2.28], 1.55, .2, [1.75, 5.5, 2.4], 1.2, .12], helice1: .95, estab: [[7, 0, 1.68], 1.1, .08, [7.15, 1.7, 1.68], .75, .05], der: [6.5, 1.75, 1.5, 7.7, 2.75, .75, .05], tren: [[.75, 0, .2, 1], [2.55, 1.25, .22, 1]], fija: true, nav: [1.7, 5.5, 2.45] }
};
/* la geometría de un avión de un tipo y una librea */
function geoAvion(tipo, r) {
  const T = TIPOS[tipo], B = new Malla(), col = C(LIB[r][0]), col2 = C(LIB[r][1]), BL = [1, 1, 1], GR = [.56, .58, .61], OSC = [.03, .03, .035], AL = [.72, .74, .77]; B.w = [.39, vFila(r, .93)];
  B.tubo(T.est.map(e => [-e[0], e[1], 0, e[2]]), 16, BL, tipo === 'avioneta' ? null : (e, t) => [-e[0] / T.L, vFila(r, (Math.sin(t) + 1) / 2)]);
  for (const sg of [-1, 1]) { const A = T.ala, m = p => [-p[0], sg * p[1], p[2]]; B.ala(m(A[0]), A[1], A[2], m(A[3]), A[4], A[5], AL);
    if (T.punta) { const b = m(A[3]); B.quad([[b[0], b[1], b[2]], [b[0] - A[4], b[1], b[2]], [b[0] - A[4] - .7, b[1] + sg * .5, b[2] + T.punta], [b[0] - 1.5, b[1] + sg * .5, b[2] + T.punta]], null, null, col); }
    for (const E of [T.estab, T.estabT]) if (E) B.ala(m(E[0]), E[1], E[2], m(E[3]), E[4], E[5], E === T.estabT ? BL : AL);
    if (T.mot) { const M = T.mot, e = (x, rr) => [-x, rr, sg * M.y, M.z]; B.tubo([e(M.x0 + .35, M.r), e(M.x0 + 2.6, M.r * .98), e(M.x0 + 3.5, M.r * .76), e(M.x1, M.r * .5)], 14, BL, null, [[e(M.x0 + .15, M.r * .86), 1, OSC], [e(M.x1, M.r * .5), -1, OSC]]);
      B.tubo([e(M.x0, M.r * .9), e(M.x0 + .35, M.r)], 14, col); B.caja(-M.x0 - 4.2, -M.x0 - 1.2, sg * M.y - .16, sg * M.y + .16, M.z + M.r * .8, T.ala[0][2] + .35, AL); }
    if (T.helices) { const H = T.helices, e = (x, rr) => [-x, rr, sg * H.y, H.z]; B.tubo([e(H.x0 - .55, .08), e(H.x0 - .2, .3), e(H.x0, H.r * .8), e(H.x0 + 1.2, H.r), e(H.x1 - .8, H.r * .8), e(H.x1, .2)], 10, BL); B.tubo([e(H.x0 - .55, .08), e(H.x0 - .2, .3)], 10, OSC);
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + sg, c = Math.cos(a), s = Math.sin(a), x = -H.x0 + .25, w = .16; B.quad([[x, sg * H.y + c * .25 - s * w, H.z + s * .25 + c * w], [x, sg * H.y + c * .25 + s * w, H.z + s * .25 - c * w], [x - .06, sg * H.y + c * H.rp + s * w * .6, H.z + s * H.rp - c * w * .6], [x - .06, sg * H.y + c * H.rp - s * w * .6, H.z + s * H.rp + c * w * .6]], null, null, OSC); } }
    if (T.carena) B.tubo([[-10.8, .2, sg * 1.75, 1.55], [-11.6, .62, sg * 1.75, 1.6], [-13, .62, sg * 1.75, 1.6], [-14.2, .2, sg * 1.75, 1.6]], 8, BL);
    if (T.fija) { B.quad([[-2.1, sg * .55, 1.05], [-2.6, sg * .55, 1.05], [-2.7, sg * 1.25, .42], [-2.4, sg * 1.25, .42]], null, null, BL); B.quad([[-1.9, sg * .55, 1.1], [-2.0, sg * .55, 1.1], [-2.35, sg * 2.6, 2.28], [-2.25, sg * 2.6, 2.28]], null, null, GR); }
    /* tren principal */
    const tr = T.tren[1]; for (const dy of tr[2] > .5 ? [-.44, .44] : tr[2] > .3 ? [-.3, .3] : [0]) B.rueda(-tr[0], sg * tr[1] + dy, tr[2], tr[2] * .32, OSC); if (!T.fija) B.caja(-tr[0] - .12, -tr[0] + .12, sg * tr[1] - .1, sg * tr[1] + .1, tr[2], tr[3], GR);
  }
  { const D = T.der; B.deriva(-D[0], D[1], D[2], -D[3], D[4], D[5], D[6], col); const tn = T.tren[0]; for (const dy of tn[2] > .3 ? [-tn[1], tn[1]] : [0]) B.rueda(-tn[0], dy, tn[2], tn[2] * .34, OSC); B.caja(-tn[0] - .09, -tn[0] + .09, -.08, .08, tn[2], tn[3], GR);
    if (T.helice1) { for (let k = 0; k < 2; k++) { const a = .6 + k * Math.PI, c = Math.cos(a), s = Math.sin(a), w = .07; B.quad([[.06, -s * w, 1.42 + c * w], [.06, s * w, 1.42 - c * w], [.06, c * T.helice1 + s * w, 1.42 + s * T.helice1 - c * w], [.06, c * T.helice1 - s * w, 1.42 + s * T.helice1 + c * w]], null, null, OSC); }
      B.quad([[-.95, -.5, 1.72], [-.95, .5, 1.72], [-1.75, .46, 2.2], [-1.75, -.46, 2.2]], null, null, [.05, .08, .1]); B.caja(-3.3, -1.2, -.625, .625, 1.36, 1.5, col); B.caja(-3.2, -1.3, -.5, .5, 2, 2.3, BL); for (const sg of [-1, 1]) B.quad([[-1.35, sg * .64, 1.6], [-3, sg * .64, 1.6], [-3, sg * .56, 2.02], [-1.5, sg * .56, 2.02]], null, null, [.05, .08, .1]); } }
  return B.geo();
}

export const VUELO = { m: null, seg: () => 0, pide() {}, paso() {} };
export function buildAviones(g, ctx) {
  const suelo = ctx.suelo, R = rnd(905), grp = new THREE.Group(); grp.name = 'aviones'; let tri = 0;
  const mAv = new THREE.MeshStandardMaterial({ map: lienzo(), vertexColors: true, roughness: .38, metalness: .12, side: THREE.DoubleSide }), GEO = new Map();
  const geo = (tipo, r) => { const k = tipo + r; if (!GEO.has(k)) GEO.set(k, geoAvion(tipo, r)); return GEO.get(k); };
  const BLN = [1, 1, .95], lista = [];
  /* un avión con la nariz en el punto p (ejes de pista), mirando hacia `rumbo` (grados desde +s, antihorario) */
  const avion = (tipo, r, s, o, rumbo, lejos) => { const p = so(s, o), a = rumbo * Math.PI / 180, d = dSO(Math.cos(a), Math.sin(a)), m = new THREE.Mesh(geo(tipo, r), mAv), T0 = TIPOS[tipo], z = (suelo(p[0] - d[0] * T0.tren[0][0], p[1] - d[1] * T0.tren[0][0]) + suelo(p[0] - d[0] * T0.tren[1][0], p[1] - d[1] * T0.tren[1][0])) / 2 + .09;
    m.position.set(p[0], z, -p[1]); m.rotation.y = Math.atan2(d[1], d[0]); m.updateMatrix(); m.matrixAutoUpdate = false; m.castShadow = true; m.receiveShadow = true; m.name = 'avion-' + tipo; m.userData.lejos = lejos || 6500; grp.add(m); tri += m.geometry.index.count / 3;
    const T = TIPOS[tipo], n = [-d[1], d[0]], at = (x, y) => [p[0] - d[0] * x + n[0] * y, p[1] - d[1] * x + n[1] * y];
    { const q = at(T.nav[0], T.nav[1]); ctx.L2.pon(q[0], q[1], z + T.nav[2], [1, .1, .08]); const q2 = at(T.nav[0], -T.nav[1]); ctx.L2.pon(q2[0], q2[1], z + T.nav[2], [.1, 1, .3]); const q3 = at(T.L, 0); ctx.L2.pon(q3[0], q3[1], z + T.est[T.est.length - 1][2], BLN); }
    const e = { tipo, p, d, n, z, at, T }; lista.push(e); return e; };
  /* puestos de la terminal: la nariz donde el mapa pone el puesto, de frente al edificio */
  const puesto = ref => { const q = ctx.puestos.find(p => p[0] === String(ref)); return q ? aSO(q[1], q[2]) : null; }, atracados = [];
  for (const ref in ATRAQUE) { const q = puesto(ref); if (q) atracados.push(avion('jet', ATRAQUE[ref], q[0], q[1], 90)); }
  { const q = puesto(13); if (q) avion('helice', 3, q[0] + 1, q[1] - 4, 90); }
  const remoto = avion('jet', 4, 1433, 176, 90), remoto2 = avion('helice', 3, 1492, 168, 90);
  /* aviación general: frente a los hangares y las bodegas del occidente */
  for (const [s, o, rb, r] of [[1000, 103, -90, 1], [1022, 100, -78, 0], [1052, 103, -98, 2], [1071, 103, -90, 4], [1116, 104, -62, 3], [933, 92, -90, 2], [950, 92, -90, 0]]) avion('avioneta', r, s, o, rb, 3000);

  /* ── vehículos de plataforma ── */
  const O = new Obra('aeropuerto-vehiculos'), mV = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .2, side: THREE.DoubleSide }), Bv = O.buf(mV), M = { pintura: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .3 }) };
  const BLA = C(0xeeeeea), AMA = C(0xe6b41c), OSC = C(0x24272b), GRI = C(0x8a8f94), ROJ = C(0xc22a22), LIMA = C(0xc8d42c), AZU = C(0x2a5fa8), VID = [.03, .05, .07], MAL = [C(0x2b4a7a), C(0x8a2f2a), C(0x3a3a3e), C(0x1f6b4a), C(0x7a5a2a), C(0x555a60)];
  /* caja en ejes del vehículo: centro c, rumbo d, x adelante, y a la izquierda */
  const veh = (c, d) => { const n = [-d[1], d[0]], z0 = suelo(c[0], c[1]) + .08, P = (x, y, z) => [c[0] + d[0] * x + n[0] * y, c[1] + d[1] * x + n[1] * y, z0 + z];
    const caja = (x0, x1, y0, y1, za, zb, col) => { Bv.quad(P(x0, y0, zb), P(x1, y0, zb), P(x1, y1, zb), P(x0, y1, zb), null, col); Bv.quad(P(x0, y0, za), P(x1, y0, za), P(x1, y0, zb), P(x0, y0, zb), null, col); Bv.quad(P(x1, y1, za), P(x0, y1, za), P(x0, y1, zb), P(x1, y1, zb), null, col); Bv.quad(P(x1, y0, za), P(x1, y1, za), P(x1, y1, zb), P(x1, y0, zb), null, col); Bv.quad(P(x0, y1, za), P(x0, y0, za), P(x0, y0, zb), P(x0, y1, zb), null, col); };
    const ruedas = (xs, y, r) => { for (const x of xs) for (const sy of [-1, 1]) caja(x - r, x + r, sy * y - .14, sy * y + .14, 0, r * 2, OSC); };
    return { P, caja, ruedas, quad: (a, b, c2, d2, col) => Bv.quad(a, b, c2, d2, null, col) }; };
  const tractor = (c, d, col) => { const v = veh(c, d); v.caja(-1.3, 1.3, -.62, .62, .28, .95, col || BLA); v.caja(-.9, -.35, -.45, .45, .95, 1.3, OSC); for (const [x, y] of [[-1.15, -.56], [-1.15, .56], [.25, -.56], [.25, .56]]) v.caja(x - .04, x + .04, y - .04, y + .04, .95, 1.85, OSC); v.caja(-1.25, .35, -.64, .64, 1.85, 1.92, col || BLA); v.ruedas([-.8, .8], .6, .3); };
  const carreta = (c, d, k) => { const v = veh(c, d); v.caja(-1.5, 1.5, -.75, .75, .38, .5, GRI); v.ruedas([-1.1, 1.1], .7, .19);
    if (k % 3 === 0) v.caja(-1.4, 1.4, -.72, .72, .5, 2.05, C(0xc9ccd0)); else for (let i = 0; i < 7; i++) { const x = -1.2 + (i % 4) * .78, y = i < 4 ? -.32 : .3, h = .35 + R() * .3; v.caja(x - .33, x + .33, y - .26, y + .26, .5 + (i > 4 ? .0 : 0), .5 + h, MAL[(R() * MAL.length) | 0]); } };
  const tren = (c, d, n, col) => { tractor(c, d, col); for (let k = 1; k <= n; k++) carreta([c[0] - d[0] * (k * 3.5 + .3), c[1] - d[1] * (k * 3.5 + .3)], d, k + (R() * 3 | 0)); };
  const cisterna = (c, d) => { const v = veh(c, d); v.caja(2.5, 4.3, -1.2, 1.2, .5, 2.75, BLA); v.quad(v.P(4.32, -1.05, 1.6), v.P(4.32, 1.05, 1.6), v.P(4.32, 1.05, 2.55), v.P(4.32, -1.05, 2.55), VID); v.caja(-4.4, 2.4, -1.15, 1.15, .7, 1.05, OSC);
    for (let k = 0; k < 8; k++) { const a0 = k / 8 * TAU, a1 = (k + 1) / 8 * TAU, q = (x, a) => v.P(x, Math.cos(a) * 1.2, 2.1 + Math.sin(a) * 1.05); v.quad(q(-4.3, a0), q(2.3, a0), q(2.3, a1), q(-4.3, a1), k === 1 || k === 2 ? AZU : BLA); for (const x of [-4.3, 2.3]) v.quad(v.P(x, 0, 2.1), q(x, a0), q(x, a1), v.P(x, 0, 2.1), BLA); } v.ruedas([-3.4, -2.3, 3.2], 1.08, .5); };
  const cinta = (c, d) => { const v = veh(c, d); v.caja(-2.6, 2.4, -.95, .95, .35, .95, BLA); v.caja(.9, 2.2, -.9, -.1, .95, 1.7, BLA); v.ruedas([-1.8, 1.6], .9, .34); for (const y of [.1, .9]) v.quad(v.P(-3.9, y, 1), v.P(3.6, y, 2.75), v.P(3.6, y, 2.95), v.P(-3.9, y, 1.2), GRI); v.quad(v.P(-3.9, .1, 1.2), v.P(-3.9, .9, 1.2), v.P(3.6, .9, 2.95), v.P(3.6, .1, 2.95), OSC); };
  const empuje = (c, d) => { const v = veh(c, d); v.caja(-3.2, 3.2, -1.35, 1.35, .32, 1.2, BLA); v.caja(.6, 2.2, -1.2, 1.2, 1.2, 1.95, BLA); v.quad(v.P(2.22, -1.1, 1.3), v.P(2.22, 1.1, 1.3), v.P(2.22, 1.1, 1.85), v.P(2.22, -1.1, 1.85), VID); v.caja(-3.25, -3.1, -1.37, 1.37, .32, .6, AMA); v.caja(3.1, 3.25, -1.37, 1.37, .32, .6, AMA); v.ruedas([-2, 2], 1.25, .55); };
  const planta = (c, d) => { const v = veh(c, d); v.caja(-1.4, 1.4, -.8, .8, .4, 1.55, BLA); v.caja(-1.42, 1.42, -.82, .82, .4, .6, AMA); v.ruedas([-.9, .9], .78, .24); };
  const escalera = (c, d) => { const v = veh(c, d); v.caja(-3.6, 3.2, -1.05, 1.05, .4, 1, BLA); v.caja(1.6, 3.2, -1, 1, 1, 2.3, BLA); v.quad(v.P(3.22, -.9, 1.3), v.P(3.22, .9, 1.3), v.P(3.22, .9, 2.2), v.P(3.22, -.9, 2.2), VID); v.ruedas([-2.4, 2.2], 1, .42);
    for (const y of [-.8, .8]) { v.quad(v.P(-3.6, y, 1), v.P(-3.6, y, 1.3), v.P(.4, y, 4.45), v.P(.4, y, 3.45), BLA); v.quad(v.P(.4, y, 3.45), v.P(.4, y, 4.45), v.P(1.7, y, 4.45), v.P(1.7, y, 3.45), BLA); } for (let k = 0; k < 10; k++) { const x0 = -3.6 + k * .4, z = 1 + (k + 1) * .245; v.quad(v.P(x0, -.8, z), v.P(x0 + .4, -.8, z), v.P(x0 + .4, .8, z), v.P(x0, .8, z), GRI); } v.quad(v.P(.4, -.8, 3.45), v.P(1.7, -.8, 3.45), v.P(1.7, .8, 3.45), v.P(.4, .8, 3.45), GRI); };
  const bus = (c, d) => { const v = veh(c, d); v.caja(-6, 6, -1.27, 1.27, .32, 3.05, BLA); for (const sy of [-1, 1]) { v.quad(v.P(-5.6, sy * 1.29, 1.3), v.P(5.2, sy * 1.29, 1.3), v.P(5.2, sy * 1.29, 2.45), v.P(-5.6, sy * 1.29, 2.45), VID); v.quad(v.P(-6, sy * 1.29, .55), v.P(6, sy * 1.29, .55), v.P(6, sy * 1.29, .8), v.P(-6, sy * 1.29, .8), AZU); } v.quad(v.P(6.02, -1.15, 1.2), v.P(6.02, 1.15, 1.2), v.P(6.02, 1.15, 2.6), v.P(6.02, -1.15, 2.6), VID); v.ruedas([-3.8, 3.9], 1.15, .48); };
  const bombero = (c, d, col) => { const v = veh(c, d); v.caja(-5.4, 2.6, -1.45, 1.45, .7, 3.25, col); v.caja(2.6, 5.4, -1.45, 1.45, .7, 2.9, col); v.quad(v.P(5.42, -1.3, 1.6), v.P(5.42, 1.3, 1.6), v.P(5.42, 1.3, 2.75), v.P(5.42, -1.3, 2.75), VID); for (const sy of [-1, 1]) { v.quad(v.P(3, sy * 1.47, 1.7), v.P(5.2, sy * 1.47, 1.7), v.P(5.2, sy * 1.47, 2.7), v.P(3, sy * 1.47, 2.7), VID); v.quad(v.P(-5.4, sy * 1.47, 1.5), v.P(2.6, sy * 1.47, 1.5), v.P(2.6, sy * 1.47, 1.75), v.P(-5.4, sy * 1.47, 1.75), BLA); }
    v.caja(1, 2.2, -.4, .4, 3.25, 3.6, GRI); v.caja(2.2, 4.2, -.09, .09, 3.45, 3.6, GRI); v.caja(-5.5, 5.5, -1.3, 1.3, .45, .7, OSC); v.ruedas([-3.9, -2.4, 3.7], 1.32, .66); };
  /* lo que atiende a cada reactor atracado: cinta y carretas a la derecha (la pasarela va a la izquierda), cisterna bajo el ala, planta y tractor de empuje en la nariz */
  atracados.concat([remoto]).forEach((a, k) => { const dd = a.d, nn = a.n, neg = [-dd[0], -dd[1]], der = [-nn[0], -nn[1]];
    cinta(a.at(25.5, -5.4), der.map((v, i) => v * -1)); tren(a.at(27.5, -11.5), k % 2 ? dd : neg, 3, k % 2 ? AMA : BLA); if (k !== 1) cisterna(a.at(15.5, -13.5), dd); planta(a.at(3.5, -4.2), dd); empuje(a.at(-4.6, 0), neg);
    if (k === 0) tren(a.at(9.5, -6.2), neg, 2, BLA); if (a === remoto) { escalera(a.at(5.3, 3.75), der); escalera(a.at(31, 3.6), der); } });
  { const q = remoto2; planta(q.at(3, -3.4), q.d); tren(q.at(17, -6.5), q.d, 2, AMA); }
  /* por la calle de servicio: el bus de plataforma y dos carros de seguimiento; frente a los bomberos, sus máquinas */
  bus(so(1370, 196.5), dSO(-1, 0)); tren(so(1150, 196), dSO(1, 0), 4, BLA); auto(O, M, so(1408, 194), dSO(1, 0), 0, suelo(...so(1408, 194)) + .08); auto(O, M, so(1238, 124), dSO(1, .05), 7, suelo(...so(1238, 124)) + .08);
  bombero(so(852, 112), dSO(0, -1), ROJ); bombero(so(866, 110), dSO(0, -1), LIMA); bombero(so(880, 112), dSO(.1, -1), ROJ);
  const gv = O.fin(); gv.traverse(o => { if (o.isMesh) o.userData.lejos = 3200; }); grp.add(gv); tri += O.tri;

  /* ── el que despega: cada tres minutos y medio rueda desde la cabecera 08, rota y se pierde subiendo hacia el oriente ── */
  { const m = new THREE.Mesh(geo('jet', 1), mAv), CICLO = 210, d1 = dSO(1, 0), yaw = Math.atan2(d1[1], d1[0]); let t0 = performance.now(); m.name = 'avion-despegue'; m.castShadow = true; m.frustumCulled = false; m.userData.lejos = 0; m.rotation.order = 'YZX'; grp.add(m); tri += m.geometry.index.count / 3;
    const zs = s => suelo(...so(clamp(s, -100, LP), 0)) + .09;
    /* 30 s alineado en la cabecera; 34 s de carrera a 2,1 m/s² (rota a 71 m/s, 139 nudos, con 1 260 m rodados); después sube a 13 m/s */
    const paso = seg => { const t = (seg === undefined ? (performance.now() - t0) / 1000 : seg) % CICLO, u = t - 30, TR = 34, A = 2.1; let s = 63, alt = 0, cab = 0;
      if (u > 0 && u < TR) s = 63 + .5 * A * u * u; else if (u >= TR) { const w = u - TR, k = Math.max(0, w - 2.5); s = 63 + .5 * A * TR * TR + A * TR * w + .5 * w * w; cab = Math.min(.21, w * .055); alt = k < 4.33 ? 1.5 * k * k : 28.1 + 13 * (k - 4.33); }
      const p = so(s, 0); m.position.set(p[0], u > TR + 46 ? -9000 : zs(s - 12) + alt + Math.sin(cab) * 17.9, -p[1]); m.rotation.set(0, yaw, cab); };
    m.onBeforeRender = () => paso(); paso(); ctx.despegue = paso;
    /* la misión de ver aviones (libre/misiones2.js) pide uno: si no hay ninguno rodando, el siguiente sale en 8 s */
    VUELO.m = m; VUELO.paso = paso; VUELO.seg = () => ((performance.now() - t0) / 1000) % CICLO; VUELO.pide = () => { if (VUELO.seg() > 40 || VUELO.seg() < 22) t0 = performance.now() - 22000; }; }

  g.add(grp);
  return { tri: Math.round(tri), lista, grupo: grp, despegue: ctx.despegue };
}
