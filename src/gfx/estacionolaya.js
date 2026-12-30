/* Estación Parque Olaya Herrera del Megacable, sobre Street View (carrera 14, febrero de 2026) y la planta de OpenStreetMap.
   Caja blanca de láminas levantada sobre columnas de concreto; al centro, la cubierta metálica acanalada que sale en diagonal hacia el cable, abierta por debajo
   (vigas oscuras, polea motriz roja y un machón mucho más grueso con su columna de acero); al oriente, el cuerpo de la escalera, con su vacío recortado.
   Ejes: (u, v) = a lo largo de la fachada, hacia el oriente, y hacia adentro; (a, b) = hacia afuera por el cable y hacia su derecha. Alturas desde el suelo. */
import * as THREE from 'three';
import { Geo, tex } from './landmarks.js';
import { gz } from '../world.js';
import { mergeStatic } from './merge.js';
import { TRK } from './trackgfx.js';

const O = [2676.1, 2921.4], U = [.9918, -.128], V = [.128, .9918];
/* punta de la cubierta, en el eje del cable (rumbo hacia la torre siguiente) */
export const PUNTA = [2710.65, 2910.65], EJE_A = [.511, -.8595]; const EJE_B = [-.8595, -.511];
export const uv = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v], ab = (a, b) => [PUNTA[0] + EJE_A[0] * a + EJE_B[0] * b, PUNTA[1] + EJE_A[1] * a + EJE_B[1] * b];
const LU = 43, LV = 19.35, E0 = 24.8, E1 = 37, ES = 40.4, VS = 16.7;   /* caja occidental 0–24,8; bahía 24,8–37; escalera 37–40,4 y corredor del ascensor */
export const ALZA = 4.2, PISO = 4.6 + ALZA;
/* el andén: es por donde se camina y donde se puede bajar de una cabina */
export const LOSA = [[0, 0], [E0, 0], [E0, -1], [E1, -1], [E1, VS], [ES, VS], [ES, 0], [LU, 0], [LU, LV], [0, LV]].map(p => uv(...p));

export function estacionOlaya(g, IN, zg, dEje, ascensor) {
  const T = new THREE.Group(), std = o => new THREE.MeshStandardMaterial(o), zp = zg + PISO, Q = IN.Q;
  /* láminas blancas horizontales de 2,4 × 0,48 m (un metro del modelo = 1/9,6 de lienzo) y chapa acanalada vertical */
  const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, tLam = rep(tex(1024, 1024, (c, w, h) => { c.fillStyle = '#e4e7e8'; c.fillRect(0, 0, w, h); for (let j = 0; j < 20; j++) for (let i = 0; i < 4; i++) { const q = 224 + ((i * 7 + j * 13) % 11), y = j * h / 20, x = i * w / 4 + (j % 2) * w / 8; c.fillStyle = `rgb(${q},${q + 3},${q + 4})`; c.fillRect(x, y, w / 4, h / 20); c.fillStyle = 'rgba(70,80,88,.3)'; c.fillRect(x % w, y, 1.6, h / 20); }
    for (let j = 0; j < 20; j++) { const y = j * h / 20; c.fillStyle = 'rgba(58,68,76,.42)'; c.fillRect(0, y, w, 2.6); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(0, y + 2.6, w, 2); } }));
  const tAca = rep(tex(512, 64, (c, w, h) => { for (let k = 0; k < 16; k++) { const x = k * 32, gr = c.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, '#878e92'); gr.addColorStop(.14, '#d8dcde'); gr.addColorStop(.62, '#cfd4d6'); gr.addColorStop(.8, '#8c9397'); gr.addColorStop(1, '#a4abaf'); c.fillStyle = gr; c.fillRect(x, 0, 32, h); } }));
  const tCon = rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#b3b0a7'; c.fillRect(0, 0, w, h); for (let k = 0; k < 1500; k++) { const q = Math.random(); c.fillStyle = q < .5 ? 'rgba(84,82,74,.05)' : 'rgba(236,234,226,.06)'; c.fillRect(Math.random() * w, Math.random() * h, 4 + Math.random() * 50, 2 + Math.random() * 14); } for (let k = 0; k < 50; k++) { c.fillStyle = 'rgba(70,68,60,.05)'; c.fillRect(Math.random() * w, 0, 3 + Math.random() * 9, h); } c.fillStyle = 'rgba(70,68,62,.4)'; c.fillRect(0, 0, w, 3); c.fillRect(0, h / 2, w, 2); }));
  const mB = std({ map: tLam, roughness: .55, metalness: .12 }), mA = std({ map: tAca, roughness: .42, metalness: .4, side: THREE.DoubleSide }), mC = std({ map: tCon, roughness: .92 }), mO = std({ color: 0x9b917f, roughness: .95 }), mS = std({ color: 0x33383d, roughness: .5, metalness: .6 }), mG = std({ color: 0x99a2a7, roughness: .4, metalness: .6 }), mR = std({ color: 0xb3221c, roughness: .45, metalness: .3 }), mN = std({ color: 0x1b1d1f, roughness: .9 });
  const mV = std({ color: 0x35444d, roughness: .08, metalness: .55, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false });
  /* de noche la estación queda iluminada: fachadas bañadas de luz cálida, ventanas encendidas y la polea roja a la vista */
  for (const [m, k, c, t] of [[mB, .2, 0xffeed6, tLam], [mA, .1, 0xffeed6, tAca], [mC, .1, 0xffe6c4, tCon], [mV, .55, 0xffdfa8], [mR, .22, 0xb3221c], [mO, .1, 0x9b917f], [mS, .1, 0x4a4f55]]) { m.emissive = new THREE.Color(c); if (t) m.emissiveMap = t; m.emissiveIntensity = 0; m.userData.night = k; TRK.nightMats = (TRK.nightMats || []).concat(m); }
  /* muro con vacíos: contorno y huecos en (d, z), con d medido desde p hacia q; el grueso queda a la izquierda del avance */
  const esc = (ge, f) => { const A = ge.attributes.uv.array; for (let i = 0; i < A.length; i++) A[i] *= f; return ge; };
  const muro = (p, q, borde, huecos, mat, gr = .3, f = 1 / 9.6) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / l, ey = (q[1] - p[1]) / l, s = new THREE.Shape(borde(l).map(e => new THREE.Vector2(...e))); for (const H of huecos || []) s.holes.push(new THREE.Path(H.map(e => new THREE.Vector2(...e)))); const m = new THREE.Mesh(esc(new THREE.ExtrudeGeometry(s, { depth: gr, bevelEnabled: false }), f), mat); m.matrixAutoUpdate = true; m.position.set(p[0], zg, -p[1]); m.rotation.y = Math.atan2(ey, ex); m.translateZ(-gr); m.castShadow = m.receiveShadow = true; T.add(m); return { ex, ey, l }; };
  const rect = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]], caja = (z0, z1) => l => rect(0, l, z0, z1);
  const bloque = (p, z0, z1, sx, sy, yaw, m) => { const o = new THREE.Mesh(esc(new THREE.BoxGeometry(sx, z1 - z0, sy), m === mC ? Math.max(sx, sy, z1 - z0) / 5 : 1), m); o.position.set(p[0], zg + (z0 + z1) / 2, -p[1]); o.rotation.y = yaw; o.castShadow = o.receiveShadow = true; T.add(o); return o; };
  const col = (p, z0, z1, r, m, n = 24, r2 = r) => { const ge = new THREE.CylinderGeometry(r2, r, z1 - z0, n), A = ge.attributes.uv.array; for (let i = 0; i < A.length; i += 2) { A[i] *= r * 1.4; A[i + 1] *= (z1 - z0) / 5; } const o = new THREE.Mesh(ge, m); o.position.set(p[0], zg + (z0 + z1) / 2, -p[1]); o.castShadow = o.receiveShadow = true; T.add(o); return o; };
  /* viga recta entre dos puntos a cualquier altura */
  const viga = (p, z0, q, z1, w, h, m) => { const D = new THREE.Vector3(q[0] - p[0], z1 - z0, -(q[1] - p[1])), l = D.length(), o = new THREE.Mesh(new THREE.BoxGeometry(l, h, w), m); D.normalize(); const X = D, Y = new THREE.Vector3(0, 1, 0).addScaledVector(X, -X.y).normalize(), Z = new THREE.Vector3().crossVectors(X, Y); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); o.position.set((p[0] + q[0]) / 2, zg + (z0 + z1) / 2, -(p[1] + q[1]) / 2); o.castShadow = o.receiveShadow = true; T.add(o); };
  const yu = Math.atan2(U[1], U[0]), ya = Math.atan2(EJE_A[1], EJE_A[0]);

  /* ── caja occidental: láminas sobre el vacío de la planta baja, ventana corrida corta, franja en sombra y cornisa que la enmarca ── */
  const cinta = (p, q, d0, d1, z0, z1, m) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / l, ey = (q[1] - p[1]) / l, P = d => [p[0] + ex * d - ey * .16, p[1] + ey * d + ex * .16], G = new Geo(); G.wall(P(d0), P(d1), zg + z0, zg + z1, 0, 0, 1, 1); const w = G.mesh(mV, false); w.renderOrder = 4; g.add(w); for (let k = 0; k <= m; k++) bloque(P(d0 + (d1 - d0) * k / m), z0, z1, .08, .12, Math.atan2(ey, ex), mG); for (const z of [z0, z1]) viga(P(d0), z, P(d1), z, .14, .08, mG); };
  { const p = uv(.9, -.35), q = uv(E0, -.35), h = rect(12.4, 23.1, 11.3, 12.75); muro(p, q, caja(7, 15.2), [h], mB); cinta(p, q, 12.4, 23.1, 11.3, 12.75, 6); }
  muro(uv(0, LV), uv(0, -.35), caja(7, 19.2), null, mB, .9);
  { const p = uv(E1, LV), q = uv(0, LV), h = rect(3, 33, 10, 13); muro(p, q, caja(7, 17.2), [h], mB); cinta(p, q, 3, 33, 10, 13, 15); }
  muro(uv(.9, 0), uv(E0, 0), caja(17.3, 19.2), null, mB, .5); muro(uv(E1, LV), uv(0, LV), caja(17.2, 19.2), null, mB, .5);
  muro(uv(E0, 0), uv(E1, 0), caja(17.3, 19.2), null, mB, .4);
  for (let k = 1; k < 6; k++) col(uv(E0 * k / 6, .8), 15.2, 17.4, .22, mC, 14);   /* columnas de la terraza en sombra */
  { const P = [[0, 0], [LU, 0], [LU, LV], [0, LV]].map(p => uv(...p)), R = new Geo(), S = new Geo(); R.poly(P, zg + 18.7, true); S.poly(P, zg + 17.6, false); g.add(R.mesh(mC)); g.add(S.mesh(std({ color: 0x9ba3a7, roughness: .8 }))); }
  muro(uv(.9, 2.6), uv(E0, 2.6), caja(15, 17.6), null, std({ color: 0x59636a, roughness: .7 }), .12);   /* fondo de la franja en sombra */
  { const R = new Geo(), P = [[.3, -.3], [E0, -.3], [E0, LV - .2], [.3, LV - .2]].map(p => uv(...p)); R.poly(P, zg + 7.02, false); g.add(R.mesh(mC)); }
  for (const u of [3.4, 11.4, 19.6]) for (const v of [2.6, 16.4]) col(uv(u, v), -1.2, 7.05, .82, mC);
  bloque(uv(7.6, 9.5), -1, 7.05, 2.6, 8.5, yu, mB);   /* cuarto blanco de la planta baja */
  for (const u of [3.4, 11.4, 19.6]) for (const v of [2.6, 16.4]) col(uv(u, v), PISO, 17.6, .3, mC, 16);

  /* ── andén ── */
  Q.piso.poly(LOSA, zp + .02, true); for (let k = Q.piso.uv.length - LOSA.length * 2; k < Q.piso.uv.length; k++) Q.piso.uv[k] *= 1.25;
  { const s = new THREE.Shape(LOSA.map(p => new THREE.Vector2(p[0], p[1]))), m = new THREE.Mesh(esc(new THREE.ExtrudeGeometry(s, { depth: .75, bevelEnabled: false }), 1 / 5), mC); m.rotation.x = -Math.PI / 2; m.position.y = zp - .76; m.castShadow = m.receiveShadow = true; T.add(m); }
  /* baranda de malla, con pasos para las cabinas */
  const barr = (p, q, paso) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 1.2)), at = f => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], yw = Math.atan2(q[1] - p[1], q[0] - p[0]); for (let k = 0; k < n; k++) { const a = at(k / n), b = at((k + 1) / n), c = at((k + .5) / n), d = Math.abs(dEje(c[0], c[1]) - 2.9); if (paso && d < 1.75) continue; Q.vidrio.wall(a, b, zp, zp + 1.15, 0, 0, 1, 1); Q.acero.box(c[0], c[1], zp + 1.15, l / n + .06, .07, .06, yw); Q.acero.box(c[0], c[1], zp + .12, l / n, .05, .05, yw); for (const e of [a, b]) Q.acero.box(e[0], e[1], zp + .58, .06, .06, 1.16, yw); } };
  barr(uv(E0, -.92), uv(E1, -.92), true); barr(uv(E1 - .08, -.9), uv(E1 - .08, VS - .1)); barr(uv(ES + .08, .1), uv(ES + .08, VS - .1)); barr(uv(ES, .1), uv(LU, .1));

  /* ── apoyos de la bahía: machón facetado bajo la polea, columnas y diagonales de concreto ── */
  col(ab(-10, 0), -1.2, PISO - .7, 1.75, mC, 6); col(ab(-10, 0), -.6, .95, 1.86, mN, 6);
  for (const [u, v] of [[25.6, 1.2], [25.6, 16.4], [36, 1], [36, 16.4], [34, 8.6]]) col(uv(u, v), -1.2, PISO - .7, .72, mC);
  for (const v of [1, 16.4]) viga(uv(2, v), 7.75, uv(LU - .4, v), 7.75, .7, .95, mC); viga(uv(28, 15.2), .2, uv(35.6, 15.2), 7.7, 1.3, .8, mC);
  /* el machón grueso de la punta, con la base ocre, y la columna de acero que sostiene la estructura */
  col(ab(-1.9, 0), 2.7, 8.3, 1.8, mC, 40); col(ab(-1.9, 0), -1.5, 2.7, 1.83, mO, 40); col(ab(-1.9, 0), 8.3, 14.3, .43, mG, 24); col(ab(-1.9, 0), 8.3, 8.5, .75, mG, 24);

  /* ── cubierta acanalada: dos costados altos, techo y la boca oscura ── */
  const zc = 9.4 + ALZA, z1 = zc + .7, z2 = zc + 4.9, LW = 11.7, LE = 4.2, BB = 4.75;   /* zc: altura del cable */
  muro(ab(-LW, BB), ab(0, BB), caja(z1, z2), null, mA, .16, 1 / 3.2); muro(ab(0, -BB), ab(-LE, -BB), caja(z1, z2), null, mA, .16, 1 / 3.2);
  { const R = new Geo(), P = [ab(0, -BB), ab(-LE - .2, -BB), ab(-LW, BB), ab(0, BB)]; R.poly(P, zg + z2, true); g.add(R.mesh(mA)); const D = new Geo(); D.poly(P, zg + z2 - .12, false); D.poly(P, zg + zc + 2.35, false); g.add(D.mesh(mS)); }
  { const L = 20, s = (a, b, z) => [ab(a, b), z]; for (const b of [-4.45, -1.35, 1.35, 4.45]) { const a0 = b > 3 ? -LW - 1 : b < -3 ? -LE - 1 : -L; for (const z of Math.abs(b) > 3 ? [z1 + .1, z2 - .3] : [zc + .95, zc + 1.6]) viga(...s(a0, b, z), ...s(-.05, b, z), .2, .28, mS); }
    for (let a = -.15; a > -11.5; a -= 1.9) { const e = a < -LE ? Math.min(4.4, Math.max(1.3, (LW + a) / (LW - LE) * 8 - 3)) : 4.4; viga(...s(a, -e, zc + 1.25), ...s(a, 4.4, zc + 1.25), .14, .24, mS); if (a > -9) { viga(...s(a, -1.3, zc + 1.2), ...s(a - 1.9, 1.3, zc + 1.2), .09, .1, mS); viga(...s(a, 4.42, z1 + .2), ...s(a - 1.9, 4.42, z2 - .4), .1, .12, mS); } viga(...s(a, 4.4, z2 - .25), ...s(a, -e, z2 - .25), .12, .2, mS); }
    viga(...s(-1.9, -4.4, zc + .85), ...s(-1.9, 4.4, zc + .85), .34, .5, mS); for (const b of [-4.45, 4.45]) viga(...s(-.05, b, z1), ...s(-.05, b, z2), .2, .2, mS);
    for (const b of [-2.2, 2.2]) { const R = new Geo(), P = [ab(0, b - .55), ab(0, b + .55), ab(-8, b + .55), ab(-8, b - .55)]; R.poly(P, zg + zc + 1.42, true); R.poly(P, zg + zc + 1.36, false); g.add(R.mesh(mG)); }   /* pasarelas del mantenimiento */
    /* tubos de lanzado: ruedas de goma en fila sobre cada ramal, que frenan y aceleran las cabinas */
    for (const b of [-2.9, 2.9]) for (let a = -.6; a > -9.5; a -= .52) { const o = col(ab(a, b * .87), zc + .3, zc + .46, .23, mN, 12); o.position.y = zg + zc + .55; o.rotation.set(Math.PI / 2, 0, ya); } }
  /* cuerpo de la máquina, a lo largo del eje, con sus cajones */
  viga(ab(-9, 0), zc + 1.75, ab(-.6, 0), zc + 1.75, 1.9, .8, mS); for (let a = -1; a > -9; a -= 1.35) for (const b of [-3.1, 3.1]) bloque(ab(a, b), zc + 1.45, zc + 2.1, .9, 1.7, ya, mS);
  /* polea motriz roja: llanta ancha, ocho radios anchos y el eje hacia el motor */
  { const c = ab(-10, 0), y = zg + zc, w = new THREE.Group(); w.position.set(c[0], y, -c[1]); const pon = (ge, m, h = 0, r = 0) => { const o = new THREE.Mesh(ge, m); o.position.y = h; o.rotation.y = r; o.castShadow = true; w.add(o); return o; }; pon(new THREE.CylinderGeometry(2.78, 2.78, .1, 56, 1, true), mN); for (const s of [-1, 1]) pon(new THREE.TorusGeometry(2.72, .1, 8, 56).rotateX(Math.PI / 2), mR, s * .1); pon(new THREE.RingGeometry(2.1, 2.72, 56).rotateX(Math.PI / 2), mR, -.09); pon(new THREE.RingGeometry(2.1, 2.72, 56).rotateX(-Math.PI / 2), mR, .09);
    for (let k = 0; k < 8; k++) { const o = pon(new THREE.BoxGeometry(1.9, .16, .62), mR, 0, k * Math.PI / 4), t = k * Math.PI / 4; o.position.set(Math.cos(t) * 1.3, 0, -Math.sin(t) * 1.3); } pon(new THREE.CylinderGeometry(.62, .62, .3, 24), mR); pon(new THREE.CylinderGeometry(.3, .3, 1.6, 16), mG, .8); pon(new THREE.CylinderGeometry(1, 1, .9, 28), mG, 1.9); pon(new THREE.CylinderGeometry(.14, .2, .7, 12), mG, -.4); T.add(w); }

  /* ── cuerpo de la escalera: láminas blancas con el vacío en trapecio ── */
  const hueco = [[1.7, 12.2], [6.4, 10.4], [6.4, 16], [3.2, 16]];
  muro(uv(LU, -.4), uv(LU, LV), caja(4.2, 19.2), null, mB, .35);
  muro(uv(E1 + .1, 7.6), uv(E1 + .1, -.4), l => [[0, 9.9], [l, 4.2], [l, 19.2], [0, 19.2]], [hueco.map(([d, z]) => [8 - d, z])], mB, .35);
  muro(uv(E1 - .25, -.4), uv(LU, -.4), caja(13.6, 19.2), null, mB, .35); muro(uv(LU, LV), uv(E1, LV), caja(4.2, 19.2), [rect(1, 5, 10, 13)], mB, .35);
  viga(uv(E1, -.1), 4.75, uv(LU - .2, -.1), 4.75, .5, 1.1, mC); viga(uv(E1 - 1.2, -.1), 8.4, uv(LU - .3, -.1), 8.4, .55, .9, mC); viga(uv(E1 + .3, .2), 12.7, uv(LU - .3, .2), 12.7, .4, .6, mC);
  /* escalera recta con un descanso: se sube andando de la plazoleta al andén */
  { const u0 = E1 + .35, w = ES - E1 - .7, uc = u0 + w / 2, zb = Math.min(gz(...uv(uc, .5)), gz(...uv(uc, 1.5))) - zg, n = Math.ceil((PISO - zb) / .172), hs = (PISO - zb) / n, md = Math.floor(n / 2), hu = (VS - .35 - 1.5) / (n - 1); let v = .35;
    for (let k = 1; k < n; k++) { const z = zb + hs * k, largo = k === md ? hu + 1.5 : hu; bloque(uv(uc, v + largo / 2 + .02), Math.max(z - .42, zb - .4), z, w, largo + .04, yu, mC); v += largo; }
    const vm = .35 + hu * (md - 1), zm = zb + hs * md, tramo = [[.2, zb + .05, vm, zm - hs], [vm, zm - hs + .1, vm + 1.7, zm - hs + .1], [vm + 1.7, zm, VS, PISO - hs]]; for (const u of [u0 - .1, u0 + w + .1]) for (const [va, za, vb, zz] of tramo) { viga(uv(u, va), za - .1, uv(u, vb), zz - .1, .18, .75, mC); for (const h of [.65, 1.05]) viga(uv(u, va), za + h, uv(u, vb), zz + h, .05, .05, mG); const c = Math.max(1, Math.round((vb - va) / 1.3)); for (let q = 0; q <= c; q++) { const f = q / c; bloque(uv(u, va + (vb - va) * f), za + (zz - za) * f, za + (zz - za) * f + 1.05, .045, .045, yu, mG); } } }
  /* rótulo colgado sobre la entrada, bolardos y aviso del andén */
  const F = '"Barlow Condensed","Arial Narrow",sans-serif', rotulo = tex(2048, 256, (c, w, h) => { c.fillStyle = '#f4f5f3'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; const V1 = '#1d8a55', R1 = '#c5281f', t = (s, x, y, f, k, m = 290) => { c.fillStyle = k; c.font = f + 'px ' + F; c.fillText(s, x, y, m); };
    for (const x of [0, w - 330]) { c.fillStyle = V1; c.fillRect(x, 0, 330, h); t('SALIDA', x + 165, 172, '700 54', '#fff'); t('ESCALERAS', x + 165, 222, '700 50', '#fff'); c.fillStyle = '#ffd21a'; c.beginPath(); c.moveTo(x + 125, 62); c.lineTo(x + 205, 62); c.lineTo(x + 165, 132); c.fill(); c.fillRect(x + 150, 20, 30, 46); }
    t('MEGA', 480, 92, '800 104', V1); t('CABLE', 480, 184, '800 104', R1); c.fillStyle = V1; c.fillRect(640, 0, 720, h / 2); c.fillStyle = R1; c.fillRect(640, h / 2, 720, h / 2); t('ESTACIÓN PARQUE OLAYA', 1000, 68, '700 78', '#fff', 680); t('Entrada por la escalera o el ascensor', 1000, 190, '600 46', '#fff', 680); t('MEGABÚS', 1540, 128, '800 84', V1); });
  { const mt = std({ map: rotulo, roughness: .5, emissive: 0xffffff, emissiveMap: rotulo, emissiveIntensity: .18 }), G = new Geo(), a = uv(E1 + .2, -.55), b = uv(ES + 1.2, -.55), a2 = uv(E1 + .2, -.5), b2 = uv(ES + 1.2, -.5); G.wall(a, b, zg + 3.1, zg + 3.68, 0, 0, 1, 1); G.wall(b2, a2, zg + 3.1, zg + 3.68, 0, 0, 1, 1); g.add(G.mesh(mt, false)); for (const u of [E1 + .9, ES + .5]) bloque(uv(u, -.52), 3.68, 4.3, .04, .04, yu, mN); }
  for (const [u, v] of [[29, -9.4], [32, -9.6], [41.5, -4.4], [44, -3], [44.4, .4], [26.5, -7.2]]) { const p = uv(u, v), z = gz(...p) - zg; col(p, z - .3, z + .78, .1, mS, 14); col(p, z + .78, z + .9, .105, mB, 14); }
  /* luces del andén, colgadas bajo la cubierta */
  for (const v of [3.2, 9.4, 15.6]) for (let u = 2.6; u < LU - 1; u += 4.4) { const p = uv(u, v); if (dEje(p[0], p[1]) > 4.2 || v > 9) Q.led.box(p[0], p[1], zg + 17.45, 2.2, .18, .08, yu); }
  g.add(mergeStatic(T));
  return ascensor(uv(41.75, 1.45), U, zp - .02);
}
