/* Interior de un coche: sala alta de segunda clase de un TGV M, vista desde un asiento de ventanilla.
   Asientos 2+2, ventanales, portaequipajes con su línea de luz, tabiques con puerta de vidrio y pantalla de información.
   Se dibuja en una segunda pasada, con su propia cámara de plano cercano muy corto, encima del paisaje ya pintado:
   así el mundo conserva toda su precisión de profundidad y las ventanas son huecos de verdad. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp } from '../util.js';

export const INT = { scene: null, group: null, cam: null, mat: null, glass: null, screen: null, sctx: null, stex: null, car: 3, eye: [1.07, .985, 3.56], floor: 2.36, last: '' };
/* ventanas del piso alto: las mismas que por fuera */
export const WIN = { x0: -6.5, pitch: 1.86, w: 1.5, n: 7, z0: 2.95, z1: 3.62 };
/* semiancho exterior de la caja a cada altura (el mismo perfil que la carrocería) */
const PROF = [[1.6, 1.455], [2.5, 1.455], [3.08, 1.45], [3.56, 1.38], [4.02, 1.16], [4.25, .72], [4.32, 0]];
export function halfW(z) { for (let k = 0; k < PROF.length - 1; k++) if (z <= PROF[k + 1][0]) { const a = PROF[k], b = PROF[k + 1]; return a[1] + (b[1] - a[1]) * clamp((z - a[0]) / (b[0] - a[0]), 0, 1); } return 0; }
const inW = z => halfW(z) - .07;

/* color por vértice con una sombra suave según hacia dónde mira la cara: da volumen sin luces */
function paint(g, r, gg, b, flat) {
  g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); const n = g.attributes.position.count, N = g.attributes.normal, c = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { const s = flat ? 1 : .66 + .34 * (N.getZ(k) * .5 + .5) + .05 * N.getX(k); c[k * 3] = r * s; c[k * 3 + 1] = gg * s; c[k * 3 + 2] = b * s; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g;
}
const box = (w, d, h, x, y, z, col, flat) => paint(new THREE.BoxGeometry(w, d, h).translate(x, y, z), col[0], col[1], col[2], flat);
/* cinta a lo largo del coche con un perfil (y, z) dado; sg = lado */
function strip(prof, x0, x1, sg, col) {
  const pos = []; for (let k = 0; k < prof.length - 1; k++) { const a = prof[k], b = prof[k + 1], ya = a[0] * sg, yb = b[0] * sg; pos.push(x0, ya, a[1], x1, ya, a[1], x1, yb, b[1], x0, ya, a[1], x1, yb, b[1], x0, yb, b[1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  /* la normal ha de mirar hacia dentro del coche */
  const N = g.attributes.normal, P = g.attributes.position; for (let k = 0; k < N.count; k++) if (N.getY(k) * P.getY(k) > 0 && Math.abs(N.getY(k)) > .3) { N.setXYZ(k, -N.getX(k), -N.getY(k), -N.getZ(k)); } else if (N.getZ(k) > .5 && P.getZ(k) > 3.7) N.setXYZ(k, -N.getX(k), -N.getY(k), -N.getZ(k));
  /* sin sombreado por normal (haría aguas en la bóveda): un degradado suave con la altura */
  const c = new Float32Array(N.count * 3); for (let k = 0; k < N.count; k++) { const z = P.getZ(k), s = z < 3 ? .9 + .1 * (z - 2.36) / .64 : 1 - .07 * clamp((z - 3.6) / .6, 0, 1); c[k * 3] = col[0] * s; c[k * 3 + 1] = col[1] * s; c[k * 3 + 2] = col[2] * s; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
/* asiento: perfil lateral extruido a lo ancho, con reposacabezas, mesita trasera y pie */
function seatGeo() {
  const s = new THREE.Shape(); s.moveTo(.46, .30); s.quadraticCurveTo(.49, .38, .46, .44); s.quadraticCurveTo(.30, .475, .07, .44); s.quadraticCurveTo(.02, .46, .0, .56); s.quadraticCurveTo(-.045, .82, -.07, 1.02); s.quadraticCurveTo(-.075, 1.14, -.095, 1.22); s.quadraticCurveTo(-.13, 1.27, -.185, 1.24); s.quadraticCurveTo(-.2, 1.0, -.15, .62); s.quadraticCurveTo(-.11, .40, -.05, .30); s.closePath();
  const FAB = [.13, .27, .42], SHELL = [.2, .21, .23], body = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 2, curveSegments: 6 }).rotateX(Math.PI / 2).translate(0, .21, 0);
  const parts = [paint(body, ...FAB)];
  parts.push(box(.03, .30, .16, -.065, 0, 1.13, [.86, .78, .34]));                       /* funda amarilla del reposacabezas */
  parts.push(box(.02, .36, .50, -.2, 0, .86, SHELL));                                    /* carcasa trasera */
  parts.push(box(.016, .30, .19, -.214, 0, .93, [.62, .64, .66]), box(.014, .28, .1, -.214, 0, .66, [.1, .1, .11]));   /* mesita plegada y bolsillo */
  parts.push(box(.14, .08, .30, .2, 0, .15, [.16, .17, .19]), box(.34, .34, .03, .2, 0, .015, [.16, .17, .19]));      /* pie */
  for (const y of [-.235, .235]) parts.push(box(.34, .045, .045, .2, y, .62, [.12, .12, .13]), box(.04, .04, .16, .34, y, .54, [.12, .12, .13]));   /* reposabrazos */
  return mergeGeometries(parts, false);
}
export function buildInterior() {
  const F = INT.floor, X0 = -7.25, X1 = 7.25, parts = [], WALL = [.84, .85, .84], LOW = [.70, .72, .73], CEIL = [.93, .93, .91], DARK = [.1, .1, .11], WARM = [1, .93, .78];
  /* suelo: moqueta con un pasillo algo más claro */
  parts.push(box(X1 - X0, 2.8, .04, 0, 0, F - .02, [.13, .15, .2]), box(X1 - X0, .52, .005, 0, 0, F + .003, [.2, .22, .27]));
  for (const sg of [1, -1]) {
    parts.push(strip([[inW(F), F], [inW(2.75), 2.75], [inW(WIN.z0) + .015, WIN.z0]], X0, X1, sg, LOW));                     /* zócalo y repisa de la ventana */
    parts.push(strip([[inW(WIN.z1), WIN.z1], [inW(3.74), 3.74], [inW(4.02), 4.02], [.62, 4.185], [0, 4.22]], X0, X1, sg, CEIL));   /* dintel y bóveda del techo */
    /* montantes entre ventanas */
    const pil = (a, b) => parts.push(strip([[inW(WIN.z0), WIN.z0], [inW(3.08), 3.08], [inW(3.56), 3.56], [inW(WIN.z1), WIN.z1]], a, b, sg, WALL));
    pil(X0, WIN.x0); for (let k = 0; k < WIN.n - 1; k++) pil(WIN.x0 + k * WIN.pitch + WIN.w, WIN.x0 + (k + 1) * WIN.pitch); pil(WIN.x0 + (WIN.n - 1) * WIN.pitch + WIN.w, X1);
    /* marcos: goma oscura alrededor de cada hueco, del forro a la piel exterior */
    for (let k = 0; k < WIN.n; k++) { const a = WIN.x0 + k * WIN.pitch, b = a + WIN.w, ym = (inW(3.3) + halfW(3.3)) / 2 * sg;
      parts.push(box(.04, .16, WIN.z1 - WIN.z0 + .06, a - .005, ym, (WIN.z0 + WIN.z1) / 2, DARK), box(.04, .16, WIN.z1 - WIN.z0 + .06, b + .005, ym, (WIN.z0 + WIN.z1) / 2, DARK));
      parts.push(box(WIN.w + .06, .12, .035, (a + b) / 2, (inW(WIN.z0) + .05) * sg, WIN.z0 - .012, DARK), box(WIN.w + .06, .2, .035, (a + b) / 2, (inW(WIN.z1) + .07) * sg, WIN.z1 + .012, DARK)); }
    /* portaequipajes: balda, frente y línea de luz */
    parts.push(box(X1 - X0 - .5, .44, .025, 0, (inW(3.8) - .2) * sg, 3.8, [.72, .76, .78]), box(X1 - X0 - .5, .03, .07, 0, (inW(3.8) - .42) * sg, 3.815, [.5, .52, .55]), box(X1 - X0 - .5, .05, .012, 0, (inW(3.8) - .4) * sg, 3.772, WARM, true));
    /* lamparita amarilla junto a cada fila, en el montante */
    for (let k = 0; k < WIN.n; k++) parts.push(box(.05, .03, .09, WIN.x0 + k * WIN.pitch - .18, (inW(3.3) - .02) * sg, 3.3, [1, .86, .3], true));
  }
  parts.push(box(X1 - X0 - .6, .16, .012, 0, 0, 4.212, WARM, true));                                                  /* luz central */
  /* tabiques de los extremos, con su puerta de vidrio y el marco de la pantalla */
  for (const x of [X0, X1]) { const d = x < 0 ? 1 : -1;
    for (const sg of [1, -1]) parts.push(box(.06, .98, 1.9, x, sg * .9, F + .95, [.78, .8, .8]));
    parts.push(box(.06, .84, .38, x, 0, F + 1.9 - .19 + .0, [.3, .31, .33]), box(.05, 2.8, .5, x, 0, 4.05, CEIL), box(.07, .05, 1.55, x + d * .01, .42, F + .78, DARK), box(.07, .05, 1.55, x + d * .01, -.42, F + .78, DARK)); }
  /* asientos: 15 filas de 2+2 mirando hacia delante */
  const seat = seatGeo(), SEATS = [];
  for (let r = 0; r < 15; r++) for (const y of [-.985, -.505, .505, .985]) SEATS.push(seat.clone().translate(-6.35 + r * .93, y, F));
  parts.push(mergeGeometries(SEATS, false));
  const geo = mergeGeometries(parts.map(g => { if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'color') g.deleteAttribute(k); return g; }), false);
  const mat = INT.mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });
  const group = INT.group = new THREE.Group(); group.matrixAutoUpdate = false; group.add(new THREE.Mesh(geo, mat));
  /* vidrios: un velo casi invisible y las puertas de los tabiques */
  { const pos = []; for (const sg of [1, -1]) for (let k = 0; k < WIN.n; k++) { const a = WIN.x0 + k * WIN.pitch, b = a + WIN.w, y0 = (halfW(WIN.z0) - .012) * sg, y1 = (halfW(WIN.z1) - .012) * sg; pos.push(a, y0, WIN.z0, b, y0, WIN.z0, b, y1, WIN.z1, a, y0, WIN.z0, b, y1, WIN.z1, a, y1, WIN.z1); }
    for (const x of [X0, X1]) pos.push(x, -.4, F, x, .4, F, x, .4, F + 1.72, x, -.4, F, x, .4, F + 1.72, x, -.4, F + 1.72);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); INT.glass = new THREE.MeshBasicMaterial({ color: 0xa8cfe0, transparent: true, opacity: .07, side: THREE.DoubleSide, depthWrite: false, fog: false }); group.add(new THREE.Mesh(g, INT.glass)); }
  /* pantalla de información sobre la puerta de delante */
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; INT.sctx = cv.getContext('2d'); INT.stex = new THREE.CanvasTexture(cv); INT.stex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, .2), new THREE.MeshBasicMaterial({ map: INT.stex, fog: false, toneMapped: false })); m.position.set(X1 - .04, 0, F + 1.9); m.rotation.set(Math.PI / 2, -Math.PI / 2, 0, 'YXZ'); group.add(m);
    const m2 = m.clone(); m2.position.x = X0 + .04; m2.rotation.set(Math.PI / 2, Math.PI / 2, 0, 'YXZ'); group.add(m2); INT.screen = m; }
  INT.scene = new THREE.Scene(); INT.scene.add(group); INT.cam = new THREE.PerspectiveCamera(62, 16 / 9, .04, 80);
  return group;
}
/* texto de la pantalla: solo se repinta cuando cambia */
export function screenText(a, b) {
  const key = a + '|' + b; if (key === INT.last) return; INT.last = key; const c = INT.sctx; c.fillStyle = '#0b0f17'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#b8173f'; c.fillRect(0, 0, 10, 128);
  c.textBaseline = 'middle'; c.fillStyle = '#f2efe6'; c.font = '700 46px "Barlow Condensed","Arial Narrow",sans-serif'; c.fillText(a, 28, 42); c.fillStyle = '#ffd24a'; c.font = '600 34px "Barlow Condensed","Arial Narrow",sans-serif'; c.fillText(b, 28, 94); INT.stex.needsUpdate = true;
}
/* luz ambiente del interior: de día entra por las ventanas; de noche y en túnel, la de las lámparas */
export function interiorLight(night, tunnel) { const k = Math.max(night, tunnel); INT.mat.color.setRGB(1 - .2 * k, 1 - .26 * k, 1 - .38 * k); INT.glass.opacity = .07 + .1 * k; }
