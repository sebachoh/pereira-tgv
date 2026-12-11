/* Los ríos que se ven desde el tren, sobre el cauce que prepara ../rios.js. Referencia: el Otún desde el puente de la calle 3 de Pereira
   (Street View, abril de 2024) y la foto de satélite: 15–20 m de ancho, agua gris verdosa en rápidos casi continuos, bolos grises
   redondeados en las orillas y en mitad del cauce, playas angostas de cantos y, encima, guadua y monte (o los muros de las casas).
   · lámina de agua: plana a lo ancho y siempre cuesta abajo, con la corriente animada (dos texturas que corren a distinto paso)
     y más clara y revuelta donde el perfil se quiebra;
   · espuma: una segunda lámina transparente que solo se ve en los rápidos;
   · orillas: una cinta de cantos rodados tendida sobre el relieve, mojada junto al agua y que se pierde en la hierba;
   · piedras: bolos dentro del cauce (asoman un tercio) y en las playas.
   Lejos de la vía (o donde el cauce no llega a excavarse) esos mismos ríos siguen como una cinta tendida sobre el relieve, por el eje
   ya asentado. Los demás ríos y las quebradas los sigue tendiendo city.js, ahora con esta misma agua (aguaLejos). */
import * as THREE from 'three';
import { gz, gzDraw, nearRoad } from '../world.js';
import { RIO, aLaVista } from '../rios.js';
import { G } from './scene.js';
import { clamp, lerp, hash2, vnoise, smooth } from '../util.js';

export const RIOS = { group: null, bloques: [], tAgua: null, nAgua: null, tEsp: null, mAgua: null, mLejos: null, piedras: 0, tri: 0, on: true };
const BL = 480, lin = c => Math.pow(c / 255, 2.2);

/* Campo de ondas que casa por los cuatro bordes: suma de senos de frecuencias enteras. Con ax > ay las ondas cambian más deprisa a lo
   ancho que a lo largo, y salen vetas tendidas en el sentido de la corriente. (El ruido de celdas dejaba el agua a cuadros.) */
function campo(n, semilla, K, ax, ay, pot) {
  let s = semilla; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, H = new Float32Array(n * n);
  for (let q = 0; q < K; q++) { let kx = 0, ky = 0; while (!kx && !ky) { kx = Math.round((rnd() * 2 - 1) * ax); ky = Math.round((rnd() * 2 - 1) * ay); } const f = rnd() * 6.2832, a = 1 / Math.pow(Math.hypot(kx / ax, ky / ay) * 4 + .6, pot);
    for (let y = 0; y < n; y++) { const b = 6.2832 * ky * y / n + f, o = y * n; for (let x = 0; x < n; x++) H[o + x] += Math.sin(6.2832 * kx * x / n + b) * a; } }
  let m = 0; for (let k = 0; k < H.length; k++) m = Math.max(m, Math.abs(H[k])); for (let k = 0; k < H.length; k++) H[k] /= m; return H;
}
function dato(n, pix, color) { const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) pix(x, y, d, (y * n + x) * 4); const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
/* la corriente: claros y oscuros en vetas con hilos de espuma; el rizo (mapa de normales); y la espuma de los rápidos, en red */
function texturas() {
  if (RIOS.tAgua) return; const n = 256, A = campo(n, 11, 34, 26, 7, 1), B = campo(n, 29, 30, 30, 10, .6), C = campo(n, 53, 40, 22, 11, .8), D = campo(n, 71, 36, 24, 12, .7), at = (F, x, y) => F[((y + n) % n) * n + (x + n) % n];
  RIOS.tAgua = dato(n, (x, y, d, o) => { const hilo = Math.pow(1 - Math.min(1, Math.abs(at(B, x, y)) * 3.4), 3), g = clamp(.8 + at(A, x, y) * .36 + hilo * .3, 0, 1) * 255; d[o] = g; d[o + 1] = g; d[o + 2] = g; d[o + 3] = 255; }, true);
  RIOS.nAgua = dato(n, (x, y, d, o) => { const dx = (at(C, x + 1, y) - at(C, x - 1, y)) * 3.2, dy = (at(C, x, y + 1) - at(C, x, y - 1)) * 3.2, l = Math.hypot(dx, dy, 1); d[o] = (-dx / l * .5 + .5) * 255; d[o + 1] = (-dy / l * .5 + .5) * 255; d[o + 2] = (1 / l * .5 + .5) * 255; d[o + 3] = 255; }, false);
  RIOS.tEsp = dato(n, (x, y, d, o) => { const red = 1 - Math.min(1, Math.abs(at(D, x, y)) * 2.8), al = clamp((red * .62 + at(B, x, y) * 1.2 - .22) * 3.2, 0, 1) * (.7 + .3 * hash2(x * 1.31, y * 2.17)); d[o] = 246; d[o + 1] = 249; d[o + 2] = 246; d[o + 3] = al * 255; }, true);
}
/* cantos rodados: guijarros grises y pardos sobre arena, con su sombra y su brillo */
function cantos() {
  const c = document.createElement('canvas'), n = 512; c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#857f70'; x.fillRect(0, 0, n, n);
  for (let k = 0; k < 9000; k++) { x.fillStyle = Math.random() < .5 ? 'rgba(52,48,42,.2)' : 'rgba(214,208,192,.2)'; x.fillRect(Math.random() * n, Math.random() * n, 2, 2); }
  const tonos = ['#6e6d68', '#8d8b84', '#a5a39a', '#b9b6ab', '#7a766c', '#8c7d6a', '#5d5b57', '#9a978c', '#75736e'];
  for (let k = 0; k < 620; k++) { const px = Math.random() * n, py = Math.random() * n, rx = 5 + Math.pow(Math.random(), 2.2) * 30, ry = rx * (.55 + Math.random() * .4), an = Math.random() * 3.14, t = tonos[(Math.random() * tonos.length) | 0];
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { if (px + ox < -40 || px + ox > n + 40 || py + oy < -40 || py + oy > n + 40) continue; x.save(); x.translate(px + ox, py + oy); x.rotate(an);
      x.fillStyle = 'rgba(30,28,24,.42)'; x.beginPath(); x.ellipse(1.6, 2.4, rx, ry, 0, 0, 7); x.fill(); x.fillStyle = t; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,252,240,.16)'; x.beginPath(); x.ellipse(-rx * .22, -ry * .26, rx * .55, ry * .45, 0, 0, 7); x.fill(); x.restore(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
/* el agua de los ríos lejanos y de las quebradas (city.js): las mismas texturas, sin color por vértice */
export function aguaLejos() { texturas(); return RIOS.mLejos || (RIOS.mLejos = new THREE.MeshStandardMaterial({ map: RIOS.tAgua, normalMap: RIOS.nAgua, normalScale: new THREE.Vector2(.5, .5), color: 0x6f7c68, roughness: .28, metalness: .02, envMapIntensity: .9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); }

class Buf {
  constructor(nc) { this.pos = []; this.uv = []; this.col = []; this.idx = []; this.nc = nc; }
  v(x, y, z, u, w, r, g, b, a) { this.pos.push(x, z, -y); this.uv.push(u, w); if (this.nc === 4) this.col.push(r, g, b, a); else if (this.nc) this.col.push(r, g, b); return this.pos.length / 3 - 1; }
  malla(mat, orden, llano) { if (!this.idx.length) return null; const g = new THREE.BufferGeometry(), n = this.pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); if (this.nc) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, this.nc));
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    if (llano) { const nr = new Float32Array(n * 3); for (let k = 0; k < n; k++) nr[k * 3 + 1] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); } else g.computeVertexNormals();
    g.computeBoundingSphere(); RIOS.tri += this.idx.length / 3; const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = orden; return m; }
}
/* un bolo: esfera aplastada y abollada, con las normales de la esfera (liso, sin facetas) */
function bolo(det) { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, nr = g.attributes.normal; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), f = 1 + (hash2(Math.round(x * 50) + Math.round(z * 50) * 3.3, Math.round(y * 50) * 1.7) - .5) * .4, l = Math.hypot(x, y / .72, z); p.setXYZ(k, x * f, y * f * .72, z * f); nr.setXYZ(k, x / l, y / .72 / l, z / l); } return g; }

export function buildRios() {
  if (!RIO.tramos.length) return;
  texturas(); const grp = RIOS.group = new THREE.Group(); grp.name = 'rios';
  const mAgua = RIOS.mAgua = new THREE.MeshStandardMaterial({ map: RIOS.tAgua, normalMap: RIOS.nAgua, normalScale: new THREE.Vector2(.6, .6), roughness: .4, metalness: .02, envMapIntensity: .6, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const mEsp = new THREE.MeshStandardMaterial({ map: RIOS.tEsp, transparent: true, depthWrite: false, vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const mOri = new THREE.MeshStandardMaterial({ map: cantos(), transparent: true, depthWrite: false, vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 });
  const mRoca = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 }), gCh = bolo(0), gGr = bolo(1);
  const DS = [-2.2, -.2, 1.6, 3.4, 5.6], TN = [.5, .72, 1, 1, 1], AL = [1, 1, 1, .8, 0];   /* la orilla a lo ancho: distancia al borde del agua, tono (mojado) y opacidad */
  const B = new Map(), blo = (x, y) => { const a = Math.floor(x / BL), b = Math.floor(y / BL), k = a * 4096 + b; let q = B.get(k); if (!q) B.set(k, q = { x: (a + .5) * BL, y: (b + .5) * BL, agua: new Buf(3), esp: new Buf(4), ori: new Buf(4), lej: new Buf(0), ch: [], gr: [] }); return q; };
  /* colores del agua (lineales): honda, somera junto a la orilla, y revuelta */
  const HON = [lin(86), lin(100), lin(82)], SOM = [lin(134), lin(132), lin(104)], REV = [lin(196), lin(202), lin(190)];
  for (const t of RIO.tramos) {
    const n = t.n, vis = new Uint8Array(n); for (let k = 0; k < n; k++) vis[k] = t.F[k] > .2 && aLaVista(t, k) ? 1 : 0;
    for (let k = 0; k < n - 1; k++) {
      const q = blo(t.X[k], t.Y[k]);
      if (!vis[k] || !vis[k + 1]) {
        /* sin cauce a la vista: lejos de la vía, la cinta tendida sobre el relieve (el eje en el fondo y las orillas hasta 1,2 m más altas);
           bajo el terraplén de la vía o el cajón de una calle, nada */
        if (t.F[k] >= .999 && t.F[k + 1] >= .999) continue; const L = q.lej, f = [];
        for (const i of [k, k + 1]) { const w = t.W[i], x = t.X[i], y = t.Y[i], lx = t.NX[i] * w, ly = t.NY[i] * w, zc = gz(x, y), v = t.S[i] / 16; f.push(L.v(x - lx, y - ly, Math.min(gz(x - lx, y - ly), zc + 1.2) + .3, 0, v), L.v(x, y, zc + .3, .5, v), L.v(x + lx, y + ly, Math.min(gz(x + lx, y + ly), zc + 1.2) + .3, 1, v)); }
        L.idx.push(f[0], f[4], f[1], f[0], f[3], f[4], f[1], f[5], f[2], f[1], f[4], f[5]); continue; }
      const A = q.agua, E = q.esp, O = q.ori, espuma = Math.max(t.R[k], t.R[k + 1]) > .06;
      /* agua y espuma: cinco puntos a lo ancho; el borde se mete bajo la playa y la orilla la dibuja el relieve */
      const fa = [], fe = []; for (const i of [k, k + 1]) { const w = t.W[i], r = t.R[i], off = [-(w + 2), -w * .5, 0, w * .5, w + 2], par = .3 + .7 * smooth(.3, .7, vnoise(t.S[i] / 34 + t.X[0] * .013, 7.3) + .5);   /* la espuma va a rachas: un rápido, un remanso */
        for (let j = 0; j < 5; j++) { const x = t.X[i] + t.NX[i] * off[j], y = t.Y[i] + t.NY[i] * off[j], e = j === 0 || j === 4 ? 1 : j === 2 ? 0 : .35, m = clamp(r * .5 * par + (j === 2 ? .05 : 0), 0, 1), c0 = lerp(lerp(HON[0], SOM[0], e), REV[0], m), c1 = lerp(lerp(HON[1], SOM[1], e), REV[1], m), c2 = lerp(lerp(HON[2], SOM[2], e), REV[2], m);
          fa.push(A.v(x, y, t.Z[i], off[j] / 16 + .5, t.S[i] / 16, c0, c1, c2)); if (espuma) fe.push(E.v(x, y, t.Z[i] + .03, off[j] / 9 + .5, t.S[i] / 9, 1, 1, 1, clamp(.15 + r * .85, 0, 1) * par * (j === 0 || j === 4 ? .7 : 1))); } }
      for (let j = 0; j < 4; j++) { const a = fa[j], b = fa[j + 1], c = fa[5 + j + 1], d = fa[5 + j]; A.idx.push(a, c, b, a, d, c); if (espuma) E.idx.push(fe[j], fe[5 + j + 1], fe[j + 1], fe[j], fe[5 + j], fe[5 + j + 1]); }
      /* orillas: de 2 m bajo el agua a 5,6 m fuera; se desvanecen hacia fuera y se cortan donde hay una calle. Cada punto toma la cota
         más alta del relieve dibujado a su alrededor: con la cota justa, los quiebros de la malla de 6 m asomaban por encima */
      if (t.FC[k] > .5 && t.FC[k + 1] > .5) for (const sg of [1, -1]) { const fo = []; for (const i of [k, k + 1]) { const w = t.W[i], nx = t.NX[i], ny = t.NY[i]; let corte = 1;
          for (let j = 0; j < 5; j++) { const d = w + DS[j], x = t.X[i] + nx * sg * d, y = t.Y[i] + ny * sg * d; if (j > 1 && corte) { const rd = nearRoad(x, y, 2, 12); if (rd && rd.d < rd.hw + 1.4) corte = 0; }
            const z = Math.max(gzDraw(x, y), gzDraw(x - ny * 2.3, y + nx * 2.3), gzDraw(x + ny * 2.3, y - nx * 2.3), gzDraw(x + nx * .9, y + ny * .9), gzDraw(x - nx * .9, y - ny * .9)) + .06;
            fo.push(O.v(x, y, z, d / 4.6, t.S[i] / 4.6, TN[j], TN[j], TN[j], AL[j] * (j > 1 ? corte : 1))); } }
        for (let j = 0; j < 4; j++) { const a = fo[j], b = fo[j + 1], c = fo[5 + j + 1], d = fo[5 + j]; if (sg > 0) O.idx.push(a, c, b, a, d, c); else O.idx.push(a, b, c, a, c, d); } }
      /* piedras: bolos en el cauce (más en los rápidos; asoman algo menos de la mitad) y en las dos playas; lejos de la vía, menos */
      const lejos = t.D[k] > 150, tx = -t.NY[k], ty = t.NX[k], w = t.W[k], hk = hash2(k * 5.3 + t.X[0] * .02, t.Y[0] * .02 + 1.7), nIn = (hk < (lejos ? .35 : .75) ? 1 : 0) + (t.R[k] > .45 ? 1 : 0), nOr = lejos ? 1 : 2;
      for (let e = 0; e < nIn; e++) { const h1 = hash2(k * 3.7 + e * 11.3, t.X[0] * .01 + e), h2 = hash2(k * 1.9 + e * 5.1, t.Y[0] * .013 + 7), h3 = hash2(k * .77 + e, 3.3 + e * 2.1), r = .34 + h3 * h3 * 1.15, o = (h1 * 2 - 1) * w * .86, s = (h2 - .5) * 7, x = t.X[k] + t.NX[k] * o + tx * s, y = t.Y[k] + t.NY[k] * o + ty * s, c = .15 + h1 * .13;
        (r >= .8 ? q.gr : q.ch).push(x, y, t.Z[k] - r * .14, r, h2 * 6.28, .85 + h1 * .5, .7 + h3 * .3, c, c * 1.01, c * .96); }
      for (const sg of [1, -1]) for (let e = 0; e < nOr; e++) { const h1 = hash2(k * 2.3 + e * 7.9 + sg, t.X[0] * .017 + e * 3), h2 = hash2(k * 4.1 + e * 3.3, t.Y[0] * .011 + sg * 5), h3 = hash2(k * 1.3 + e * 9.7 + sg * 2, 8.8); if (lejos && h1 > .6) continue;
        const r = .3 + h3 * h3 * 1.0, d = w - 1.4 + h1 * 4.4, s = (h2 - .5) * 7, x = t.X[k] + t.NX[k] * sg * d + tx * s, y = t.Y[k] + t.NY[k] * sg * d + ty * s, c = .23 + h2 * .2, cal = (h1 - .5) * .04;
        (r >= .8 ? q.gr : q.ch).push(x, y, Math.max(gzDraw(x, y), t.Z[k] - .5) + r * .12, r, h1 * 6.28, .85 + h2 * .5, .66 + h3 * .3, c + cal, c, c - cal); }
    }
  }
  const mt = new THREE.Matrix4(), ps = new THREE.Vector3(), qt = new THREE.Quaternion(), sc = new THREE.Vector3(), eu = new THREE.Euler(), col = new THREE.Color();
  for (const q of B.values()) { const g = new THREE.Group(); g.matrixAutoUpdate = false;
    const M3 = []; for (const [bf, mat, ord, llano] of [[q.agua, mAgua, 1, true], [q.esp, mEsp, 3, true], [q.ori, mOri, 2, false]]) { const m = bf.malla(mat, ord, llano); if (m) g.add(m); M3.push(m); }
    const lej = q.lej.malla(aguaLejos(), 1, false); if (lej) grp.add(lej);
    const R2 = [null, null]; let nq = 0;
    for (const [L, geo] of [[q.ch, gCh], [q.gr, gGr]]) { const n = L.length / 10, cual = nq++; if (!n) continue; const im = new THREE.InstancedMesh(geo, mRoca, n);
      for (let k = 0; k < n; k++) { const o = k * 10, r = L[o + 3]; ps.set(L[o], L[o + 2], -L[o + 1]); eu.set((L[o + 4] * 1.7) % .5 - .25, L[o + 4], (L[o + 4] * 2.3) % .5 - .25); qt.setFromEuler(eu); sc.set(r * L[o + 5], r * L[o + 6], r * (1.7 - L[o + 5])); mt.compose(ps, qt, sc); im.setMatrixAt(k, mt); col.setRGB(L[o + 7], L[o + 8], L[o + 9]); im.setColorAt(k, col); }
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); im.receiveShadow = true; im.matrixAutoUpdate = false; g.add(im); R2[cual] = im; RIOS.piedras += n; RIOS.tri += n * geo.attributes.position.count / 3; }
    if (g.children.length) grp.add(g); RIOS.bloques.push({ x: q.x, y: q.y, g, lej, esp: M3[1], ori: M3[2], ch: R2[0], gr: R2[1] }); }
  G.scene.add(grp);
}
/* la corriente corre; los bloques lejanos se apagan por partes: primero las piedras menudas, luego las grandes, la espuma y las orillas, y al final el agua */
export function updateRios(t, x, y) {
  if (!RIOS.tAgua) return; RIOS.tAgua.offset.y = -((t * .13) % 1); RIOS.nAgua.offset.y = -((t * .22) % 1); RIOS.nAgua.offset.x = Math.sin(t * .31) * .015; RIOS.tEsp.offset.y = -((t * .3) % 1);
  for (const b of RIOS.bloques) { const d = Math.max(Math.abs(b.x - x), Math.abs(b.y - y)); b.g.visible = RIOS.on && d < 1700; if (b.lej) b.lej.visible = RIOS.on && d < 5200; if (b.esp) b.esp.visible = d < 950; if (b.ori) b.ori.visible = d < 950; if (b.gr) b.gr.visible = d < 800; if (b.ch) b.ch.visible = d < 420; }
}
