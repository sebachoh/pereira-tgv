/* El clic a pie en Mundo Libre: con las manos vacías da un puño; con el helado de La Lucerna en la mano, lo lanza hacia donde mira la cámara.
   El botón derecho pega siempre, con la izquierda si la derecha lleva el helado. En el celular lo hace el botón «Pegar» / «Lanzar».

   · Los gestos no vienen en el modelo: los brazos se doblan por cinemática inversa, como al escalar (escalar.js), encima de la marcha.
   · El helado vuela con su peso y da contra lo que se ve: calles y fachadas (colision.js), troncos, carros, motos y buses. En una pared se queda
     pegado y chorrea mientras la galleta se cae; en el piso queda la galleta clavada en la bola. En un carro, viaja con él.
   · Lo tirado se va derritiendo y a los dos minutos desaparece; nunca hay más de OCHO a la vez. */
import * as THREE from 'three';
import { clamp, lerp, angDiff, TAU } from '../util.js';
import { W, gzDraw } from '../world.js';
import { G } from '../gfx/scene.js';
import { Snd } from '../ui/sound.js';
import { rayo, rayoCaja, rayoEn, pisoEn, troncosCerca } from './colision.js';
import { TRA, autosCerca, golpea } from './trafico.js';
import { PER } from './persona.js';
import { HU, huesos, dobla } from './escalar.js';
import { conHelado, helado, sueltaHelado } from './helado.js';

const OCHO = 8, DP = .46, DL = .82, SUELTA = .37, GRAV = 9.8, suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const GOL = { g: null, t: 0, lado: 1, dio: false, tirados: [] };

/* pide el gesto; fuerza = 'puño' para pegar aunque se lleve el helado. Devuelve true si empieza */
export function pega(YO, fuerza) {
  if (GOL.g || YO.modo !== 'pie' || !huesos()) return false; const h = conHelado();
  GOL.g = h && !fuerza ? 'lanza' : 'puño'; GOL.t = 0; GOL.dio = false; GOL.lado = GOL.g === 'lanza' ? 1 : h ? -1 : -GOL.lado; YO.ocio = 0; return true;
}
/* se llama en cada cuadro: gira el cuerpo hacia donde se mira y lleva el tiempo del gesto */
export function pasoGolpe(YO, dt) {
  if (!GOL.g) return; if (YO.modo !== 'pie') { GOL.g = null; return; }
  GOL.t += dt; YO.ocio = 0; if (GOL.t < .5) YO.h += angDiff(YO.cam.yaw, YO.h) * (1 - Math.exp(-dt * 16));
  if (GOL.g === 'puño' && !GOL.dio && GOL.t > .17) { GOL.dio = true; conecta(YO); }
  if (GOL.t > (GOL.g === 'puño' ? DP : DL)) GOL.g = null;
}
export const brazosALaVista = () => !!GOL.g;

/* ───────── el puño ───────── */
function conecta(YO) {
  const cp = Math.cos(YO.cam.pitch * .6), dx = Math.sin(YO.h) * cp, dy = Math.cos(YO.h) * cp, dz = Math.sin(YO.cam.pitch * .6), z = YO.z + 1.4, L = 1; let t = rayo(YO.x, YO.y, z, dx, dy, dz, L), c = null; const duro = t < L;
  for (const q of vehiculos(YO.x, YO.y, 8)) { const s = rayoCaja(YO.x, YO.y, z - .35, dx, dy, dz, L, q.x, q.y, q.z + q.alto / 2, q.fx, q.fy, q.largo / 2, q.ancho / 2, q.alto / 2); if (s < t) { t = s; c = q; } }
  if (c) { Snd.choque(.12); protesta(c.c, dx, dy, .3); } else if (duro) Snd.golpe(.8); else Snd.golpe(.18);   /* al aire solo suena la manga */
}
/* el que va manejando frena y pita */
function protesta(c, dx, dy, k) { if (!c || !c.e) return; golpea(c, dx * k, dy * k); if (TRA.pito) TRA.pito(c); }
const vehiculos = (x, y, r) => [...autosCerca(x, y, r), ...(W.carrosCerca ? W.carrosCerca(x, y, r) : []), ...(W.busesCerca ? W.busesCerca(x, y, r, true) : [])];

/* ───────── la postura ───────── */
const ANTES = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), EJE = new THREE.Vector3(0, 1, 0);
/* antes de cada cuadro se devuelven los huesos como estaban: el mezclador solo reescribe los que cambian */
export function limpiaGolpe() { for (const [o, k] of ANTES) o.quaternion.copy(k); ANTES.clear(); }
const guarda = o => { if (o && !ANTES.has(o)) ANTES.set(o, o.quaternion.clone()); };
function tuerce(o, a) { if (!o) return; guarda(o); q0.setFromAxisAngle(EJE, a); o.getWorldQuaternion(q1); o.parent.getWorldQuaternion(q2).invert(); o.quaternion.copy(q2.multiply(q0).multiply(q1)); o.updateWorldMatrix(false, true); }
/* recorrido de la mano: [t, adelante, hacia su lado, altura sobre los pies] */
const PUÑO = [[0, .2, .24, 1.2], [.1, .06, .27, 1.24], [.18, .72, .03, 1.44], [.24, .7, .03, 1.43], [DP, .22, .22, 1.18]], GUARDIA = [.27, .13, 1.33];
const LANZA = [[0, .26, .24, 1.3], [.2, -.16, .4, 1.62], [.28, -.18, .38, 1.76], [SUELTA, .4, .2, 1.86], [.46, .56, .02, 1.5], [.58, .42, -.1, 1.12], [DL, .2, .14, 1.02]];
function enRuta(L, t) { let k = 0; while (k < L.length - 2 && t > L[k + 1][0]) k++; const a = L[k], b = L[k + 1], f = suave((t - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(i => lerp(a[i], b[i], f)); }
/* un punto en metros respecto al cuerpo, al sistema de three */
const lugar = (o, YO, f, l, z) => { const ux = Math.sin(YO.h), uy = Math.cos(YO.h), p = PER.group.position; return o.set(p.x + ux * f + uy * l, p.y + z, p.z - (uy * f - ux * l)); };
function brazo(YO, s, m, w) {
  const L = s < 0 ? 'L' : 'R', a = HU[L + 'UpperArm'], b = HU[L + 'Forearm'], c = HU[L + 'Hand']; guarda(a); guarda(b); guarda(c); const ux = Math.sin(YO.h), uy = Math.cos(YO.h);
  B.set(uy * s * .7 - ux * .25, -.75, -(-ux * s * .7 - uy * .25)); dobla(a, b, c, lugar(A, YO, m[0], m[1] * s, m[2]), B, w);
}
function cierra(s, w) { const L = s < 0 ? 'L' : 'R'; for (let i = 1; i <= 4; i++) for (const [j, a] of [['', 1.25], ['1', 1.5], ['2', 1]]) { const d = HU[L + 'Finger' + i + j]; if (d) { guarda(d); d.rotation.z = lerp(d.rotation.z, a, w); } } const p = HU[L + 'Finger0']; if (p) { guarda(p); p.rotation.z = lerp(p.rotation.z, .5, w); } }

/* se aplica encima de la marcha y de la mano que lleva el helado. En el instante de soltarlo, el helado sale de donde esté la mano */
export function posaGolpe(YO) {
  if (!GOL.g) return; PER.group.updateMatrixWorld(true); const s = GOL.lado, t = GOL.t;
  if (GOL.g === 'puño') {
    const w = suave(t / .07) * (1 - suave((t - .3) / (DP - .3))), giro = t < .1 ? -suave(t / .1) * .25 : lerp(-.25, .5, suave((t - .1) / .08)), e = clamp(YO.cam.pitch, -.7, .5) * .55, m = enRuta(PUÑO, t); m[2] += e * m[0];
    tuerce(HU.Spine1, giro * s * w); brazo(YO, s, m, w); cierra(s, w); if (!(s < 0 && conHelado())) { brazo(YO, -s, GUARDIA, w); cierra(-s, w); }
  } else {
    const w = suave(t / .1) * (1 - suave((t - .52) / (DL - .52))), giro = t < .28 ? -suave(t / .28) * .5 : lerp(-.5, .45, suave((t - .28) / .14));
    tuerce(HU.Spine1, giro * w); brazo(YO, 1, enRuta(LANZA, t), w); if (t >= SUELTA && !GOL.dio) { GOL.dio = true; sale(YO); }
  }
}

/* ───────── el helado tirado ───────── */
let geoMancha = null, geoChorro = null, geoGota = null; const va = new THREE.Vector3(), vb = new THREE.Vector3(), m1 = new THREE.Matrix4();
const CREMA = [.94, .87, .64], MORA = [.8, .13, .27];
/* la bola aplastada: un domo bajo de borde irregular, crema por fuera y mora por dentro, con salpicaduras alrededor. +Z sale de la superficie */
function haceMancha() {
  const P = [], C = [], I = [], NA = 44, NR = 9, on = a => 1 + .07 * Math.sin(a * 3 + .7) + .06 * Math.sin(a * 5 + 2.1) + .035 * Math.sin(a * 11) + .02 * Math.sin(a * 17), pon = (x, y, z, k) => { P.push(x, y, z); const f = clamp(k, 0, 1), s = .93 + .07 * Math.sin(x * 190 + y * 130) * Math.sin(y * 170); for (let i = 0; i < 3; i++) C.push(lerp(CREMA[i], MORA[i], f) * s); return P.length / 3 - 1; };
  const domo = (cx, cy, r, h, mora, na, nr, bor) => { const o = pon(cx, cy, h, mora ? 1 : 0); for (let j = 1; j <= nr; j++) for (let i = 0; i < na; i++) { const a = i / na * TAU, f = j / nr, R = r * f * (1 + (bor(a) - 1) * f), x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, z = h * Math.pow(Math.max(0, 1 - f * f), .55) * (1 + .16 * Math.sin(a * 4 + f * 7) * f) - (j === nr ? .008 : 0), d = Math.hypot(x - .01, y - .012) / .1; pon(x, y, z, mora ? (1.08 + .09 * Math.sin(a * 5) + .06 * Math.sin(a * 9 + 1) - d) * 6 : 0); }
    for (let i = 0; i < na; i++) { const k = (i + 1) % na; I.push(o, o + 1 + i, o + 1 + k); for (let j = 0; j < nr - 1; j++) { const q = o + 1 + j * na; I.push(q + i, q + na + i, q + na + k, q + i, q + na + k, q + k); } } };
  domo(0, 0, .135, .046, true, NA, NR, on); for (let k = 0; k < 17; k++) { const a = k * 2.4 + Math.sin(k * 7) * .4, d = .165 + .15 * Math.abs(Math.sin(k * 3.7)), r = .005 + .011 * Math.abs(Math.sin(k * 5.3)); domo(Math.cos(a) * d, Math.sin(a) * d, r, r * .45, false, 8, 2, () => 1); }
  return arma(P, C, I);
}
/* un chorro de 1 m hacia −Y que se encoge o estira al derretirse, con la gota en la punta */
function haceChorro() { const P = [], C = [], I = [], N = 9, M = 6; for (let j = 0; j <= N; j++) { const f = j / N, r = (f < .8 ? lerp(.013, .007, f / .8) : .007 + .004 * Math.sin((f - .8) / .2 * Math.PI)) * (j === N ? .15 : 1); for (let i = 0; i <= M; i++) { const a = i / M * Math.PI; P.push(Math.cos(a) * r, -f, Math.sin(a) * r * .8 - .001); C.push(...CREMA.map((c, k) => lerp(c, MORA[k], .3))); } } for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i, b = a + M + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } return arma(P, C, I); }
function arma(P, C, I) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
const malla = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.userData.sinChoque = true; return o; };

function sale(YO) {
  const H = helado(); if (!H) return; H.cono.updateWorldMatrix(true, false); const o = malla(H.cono.geometry, H.cono.material), g = new THREE.Group(); H.cono.matrixWorld.decompose(o.position, o.quaternion, va); g.name = 'helado-tirado'; g.userData.sinChoque = true; g.add(o); G.scene.add(g); sueltaHelado();
  /* hacia el centro de la vista, un poco por encima para compensar la caída */
  const C = YO.cam, cp = Math.cos(C.pitch), f = [Math.sin(C.yaw) * cp, Math.cos(C.yaw) * cp, Math.sin(C.pitch)], k = G.camera.position, x = o.position.x, y = -o.position.z, z = o.position.y, tr = troncosCerca(x, y, 40), V = 13;
  /* lo que haya en el centro de la vista, desde la persona en adelante; si no hay nada a 16 m, al aire */
  const s0 = C.d + .5, X = k.x + f[0] * s0, Y = -k.z + f[1] * s0, Z = k.y + f[2] * s0, b = choca({ tr }, X, Y, Z, f[0], f[1], f[2], 16), s = b ? b.t : 14, dx = X + f[0] * s - x, dy = Y + f[1] * s - y, dz = Z + f[2] * s - z, l = Math.hypot(dx, dy, dz) || 1;
  const p = { g, o, x, y, z, vx: dx / l * V + YO.vx * .6, vy: dy / l * V + YO.vy * .6, vz: dz / l * V + (b ? .5 * GRAV * l / V : 1.7), t: 0, fase: 'vuela', eje: new THREE.Vector3(Math.cos(YO.h), 0, Math.sin(YO.h)), tr, luz: H.cono.material, galleta: H.galleta };
  GOL.tirados.push(p); while (GOL.tirados.length > OCHO) quita(GOL.tirados[0]); Snd.golpe(.2);
  /* si la mano ya atravesaba una pared, se estrella ahí mismo */
  const ox = YO.x, oy = YO.y, oz = YO.z + 1.5, a = Math.hypot(x - ox, y - oy, z - oz); if (a > .05) { const h = choca(p, ox, oy, oz, (x - ox) / a, (y - oy) / a, (z - oz) / a, a); if (h) estrella(p, h); }
}
function quita(p) { G.scene.remove(p.g); const i = GOL.tirados.indexOf(p); if (i >= 0) GOL.tirados.splice(i, 1); if (p.gotas) p.gotas.dispose(); }

/* lo primero que encuentra un tramo recto: { t, n: normal hacia fuera, c: el carro que se mueve } */
function choca(p, x, y, z, dx, dy, dz, len) {
  let b = rayoEn(x, y, z, dx, dy, dz, len);
  for (const q of p.tr) { const ex = x - q.x, ey = y - q.y, A2 = dx * dx + dy * dy, B2 = ex * dx + ey * dy, C2 = ex * ex + ey * ey - q.r * q.r, D = B2 * B2 - A2 * C2; if (A2 < 1e-6 || D < 0) continue; const t = (-B2 - Math.sqrt(D)) / A2; if (t < 0 || t > (b ? b.t : len) || z + dz * t < q.z || z + dz * t > q.z + q.alto) continue; b = { t, n: [(ex + dx * t) / q.r, (ey + dy * t) / q.r, 0] }; }
  for (const q of vehiculos(x, y, 12)) {
    const tb = b ? b.t : len, s = rayoCaja(x, y, z, dx, dy, dz, len, q.x, q.y, q.z + q.alto / 2, q.fx, q.fy, q.largo / 2 + .1, q.ancho / 2 + .1, q.alto / 2 + .1); if (s >= tb) continue;
    const bus = !!(W.busesCerca && !q.c && q.largo > 6);
    if (bus) { const X = x + dx * s, Y = y + dy * s, a = (X - q.x) * q.fx + (Y - q.y) * q.fy, w = -(X - q.x) * q.fy + (Y - q.y) * q.fx; b = { t: s, n: z + dz * s > q.z + q.alto + .05 ? [0, 0, 1] : Math.abs(a) > q.largo / 2 ? [Math.sign(a) * q.fx, Math.sign(a) * q.fy, 0] : [-q.fy * Math.sign(w), q.fx * Math.sign(w), 0], cae: q.v > .3 }; continue; }
    const h = chapa(x, y, z, dx, dy, dz, tb, q); if (h) b = { t: h.t, n: h.n, c: q.c || null };
  }
  return b;
}
/* la lata de verdad de un carro o una moto: los triángulos que se dibujan, no su caja */
const iv = new THREE.Matrix4(), ro = new THREE.Vector3(), rd = new THREE.Vector3(), t0 = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), RY = new THREE.Ray(), hit = new THREE.Vector3(), no = new THREE.Vector3(); let flota = null;
function chapa(x, y, z, dx, dy, dz, len, q) {
  if (!flota || !flota.length) { flota = []; for (const h of G.scene.children) if (h.name === 'carros' || h.name === 'motos') h.traverse(o => { if (o.isInstancedMesh && o.geometry.index && !o.material.transparent) flota.push(o); }); }
  let best = len, n = null; for (const o of flota) { if (!o.count || !o.visible) continue; const M = o.instanceMatrix.array, P = o.geometry.attributes.position.array, I = o.geometry.index.array; if (!M || !P || !I) continue;
    for (let k = 0; k < o.count; k++) { if (Math.hypot(M[k * 16 + 12] - q.x, -M[k * 16 + 14] - q.y) > .9) continue; m1.fromArray(M, k * 16); iv.copy(m1).invert(); ro.set(x, z, -y).applyMatrix4(iv); rd.set(dx, dz, -dy).transformDirection(iv); RY.set(ro, rd);
      for (let i = 0; i < I.length; i += 3) { t0.fromArray(P, I[i] * 3); t1.fromArray(P, I[i + 1] * 3); t2.fromArray(P, I[i + 2] * 3); if (!RY.intersectTriangle(t0, t1, t2, false, hit)) continue; const d = hit.distanceTo(ro); if (d >= best) continue; best = d; no.copy(t1).sub(t0).cross(t2.sub(t0)).normalize(); if (no.dot(rd) > 0) no.negate(); n = no.transformDirection(m1).clone(); } } }
  return n ? { t: best, n: [n.x, -n.z, n.y] } : null;
}

/* se estrella: la bola se aplasta contra la superficie y salpica */
function estrella(p, h) {
  if (!geoMancha) { geoMancha = haceMancha(); geoChorro = haceChorro(); geoGota = new THREE.SphereGeometry(1, 7, 5); { const n = geoGota.attributes.position.count; geoGota.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => CREMA.map((c, k) => lerp(c, MORA[k], .45))).flat(), 3)); } }
  p.fase = 'queda'; p.t = 0; p.piso = h.n[2] > .62; p.cae = h.cae; const v = Math.hypot(p.vx, p.vy, p.vz) || 1, n = va.set(h.n[0], h.n[2], -h.n[1]).normalize().clone(), arriba = Math.abs(n.y) > .96 ? vb.set(p.vx, 0, -p.vy).normalize() : vb.set(0, 1, 0), ex = arriba.clone().cross(n).normalize(), ey = n.clone().cross(ex); p.g.clear(); p.n = n;
  p.m = new THREE.Matrix4().makeBasis(ex, ey, n).setPosition(p.x + h.n[0] * .003, p.z + h.n[2] * .003, -(p.y + h.n[1] * .003)); p.g.matrixAutoUpdate = false; p.g.matrix.copy(p.m); p.g.matrixWorldNeedsUpdate = true; p.auto = h.c || null; if (p.auto) p.rel = new THREE.Matrix4().copy(p.auto.m).invert().multiply(p.m);
  p.mancha = malla(geoMancha, p.luz); p.mancha.rotation.z = p.piso ? Math.random() * TAU : (Math.random() - .5) * .8; p.g.add(p.mancha); p.chorros = []; const k = 1 - Math.abs(n.y); if (k > .25) for (let i = 0; i < 5; i++) { const c = malla(geoChorro, p.luz); c.position.set((i - 2) * .04 + (Math.random() - .5) * .02, -.07 - Math.random() * .02 + Math.abs(i - 2) * .02, .002); c.scale.set(.8 + Math.random() * .7, .01, .9); c.userData.l = (.1 + Math.random() * .3) * k; c.userData.r = .25 + Math.random() * .5; p.g.add(c); p.chorros.push(c); }
  /* la galleta: en el piso queda clavada boca abajo; en lo demás aguanta un momento y se cae */
  p.con = malla(p.galleta, p.luz); if (p.piso) { p.con.position.set(.012, .02, .115); p.con.rotation.set(-Math.PI / 2 + .42, 0, .3); p.g.add(p.con); } else { const C = p.C = { x: p.x + h.n[0] * .1, y: p.y + h.n[1] * .1, z: p.z + h.n[2] * .1, vx: h.n[0] * .7, vy: h.n[1] * .7, vz: -.2, t: 0, g: Math.random() * TAU }; p.con.quaternion.setFromUnitVectors(EJE, vb.copy(n).negate()); p.con.position.set(C.x, C.z, -C.y); G.scene.add(p.con); const suelta = p.con; p.g.addEventListener('removed', () => G.scene.remove(suelta)); }
  /* salpicaduras */
  { const N = 16; p.gotas = new THREE.InstancedMesh(geoGota, p.luz, N); p.gotas.frustumCulled = false; p.gotas.castShadow = true; p.gotas.userData.sinChoque = true; p.G = Array.from({ length: N }, () => ({ x: p.x + h.n[0] * .03, y: p.y + h.n[1] * .03, z: p.z + h.n[2] * .03, vx: h.n[0] * (.8 + Math.random() * 1.6) + (Math.random() - .5) * 3, vy: h.n[1] * (.8 + Math.random() * 1.6) + (Math.random() - .5) * 3, vz: h.n[2] * 1.5 + Math.random() * 2, r: .004 + Math.random() * .007 })); G.scene.add(p.gotas); const q = p.gotas; p.g.addEventListener('removed', () => G.scene.remove(q)); }
  Snd.chaf(clamp(1.2 - Math.hypot(p.x - G.camera.position.x, p.y + G.camera.position.z) / 45, .1, 1)); if (p.auto) protesta(p.auto, p.vx / v, p.vy / v, .08);
}

/* todo lo tirado, en cada cuadro */
export function pasoHelados(dt) {
  if (!dt) return;
  for (const p of [...GOL.tirados]) {
    p.t += dt;
    if (p.fase === 'vuela') {
      const n = Math.max(1, Math.ceil(dt / .02)), h = dt / n; for (let i = 0; i < n && p.fase === 'vuela'; i++) { p.vz -= GRAV * h; const v = Math.hypot(p.vx, p.vy, p.vz), l = v * h, q = choca(p, p.x, p.y, p.z, p.vx / v, p.vy / v, p.vz / v, l + .03); if (q) { const a = Math.max(0, q.t); p.x += p.vx / v * a; p.y += p.vy / v * a; p.z += p.vz / v * a; estrella(p, q); } else { p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; } }
      if (p.fase === 'vuela') { p.o.position.set(p.x, p.z, -p.y); q0.setFromAxisAngle(p.eje, -dt * 6.5); p.o.quaternion.premultiply(q0); if (p.t > 7) quita(p); } continue;
    }
    if (p.t > 125 || (p.auto && Math.hypot(p.auto.x - G.camera.position.x, p.auto.y + G.camera.position.z) > 260)) { quita(p); continue; }
    if (p.auto && !TRA.autos.includes(p.auto) && !TRA.sueltos.includes(p.auto) && TRA.mio !== p.auto) { quita(p); continue; }
    if (p.auto) { p.g.matrix.multiplyMatrices(p.auto.m, p.rel); p.g.matrixWorldNeedsUpdate = true; } if (p.cae && p.t > .15) p.mancha.visible = false, p.chorros.forEach(c => { c.visible = false; });
    /* aplastarse al llegar, derretirse después y secarse al final */
    { const a = lerp(.45, 1, suave(p.t / .09)), d = suave(p.t / 70), f = 1 - suave((p.t - 110) / 14); p.mancha.scale.set(a * (1 + d * .22) * f + .001, a * (1 + d * .22) * f + .001, lerp(2.1, 1, suave(p.t / .13)) * lerp(1, .22, d) * f + .001); for (const c of p.chorros) c.scale.y = .01 + c.userData.l * (1 - Math.exp(-p.t * c.userData.r * .35)) * f; }
    if (p.C && !p.C.fin) { const C = p.C; C.t += dt; if (C.t > .35) { C.vz -= GRAV * dt; C.x += C.vx * dt; C.y += C.vy * dt; C.z += C.vz * dt; const g = pisoEn(C.x, C.y, C.z, .35) ?? gzDraw(C.x, C.y); if (C.z < g + .045) { C.z = g + .045; if (C.vz < -1.2) { C.vz *= -.28; C.vx *= .5; C.vy *= .5; C.g += .8; Snd.golpe(.12); } else C.fin = true; } va.set(Math.sin(C.g), C.z > g + .06 ? .5 * Math.sin(C.t * 9) : -.12, Math.cos(C.g)).normalize(); q0.setFromUnitVectors(EJE, va); p.con.quaternion.slerp(q0, C.fin ? 1 : 1 - Math.exp(-dt * 12)); } else if (p.auto) { va.setFromMatrixPosition(p.g.matrix); C.x = va.x + p.n.x * .1; C.y = -va.z - p.n.z * .1; C.z = va.y + p.n.y * .1; } p.con.position.set(C.x, C.z, -C.y); }
    if (p.gotas) { if (p.t > .9) { G.scene.remove(p.gotas); p.gotas.dispose(); p.gotas = null; } else { p.G.forEach((q, i) => { q.vz -= GRAV * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const r = q.r * (1 - suave((p.t - .55) / .35)) + 1e-5; p.gotas.setMatrixAt(i, m1.compose(va.set(q.x, q.z, -q.y), q1.identity(), vb.set(r, r, r))); }); p.gotas.instanceMatrix.needsUpdate = true; } }
  }
}
