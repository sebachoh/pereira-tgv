/* Cabina de conducción. Antes, la vista «Cabina» era una cámara suelta delante del morro: se veía la vía y nada del tren.
   Ahora el conductor va sentado en su puesto, en el eje, detrás de un parabrisas muy tendido:
   · pupitre envolvente en arco, de color antracita, con la visera de instrumentos y cuatro pantallas que funcionan (tracción y freno,
     velocímetro con la velocidad permitida, ruta con la próxima estación y la rampa, y estado del tren);
   · manipulador de tracción y freno a la izquierda, que se mueve con el mando; freno de urgencia (seta roja) a la derecha, fila de
     pulsadores, hoja de ruta y teléfono de radio en las consolas laterales;
   · parabrisas con sus dos montantes gruesos, la plancha negra antirreflejos hasta el pie del vidrio, el limpiaparabrisas en reposo,
     la cortinilla recogida, ventanillas laterales, techo, pared trasera con su puerta y suelo.
   Del TGV M solo está publicado que el puesto es central, que casi todas las interfaces son pantallas y que se diseñó con conductores
   (Alstom, 2021–2022): la disposición es la de un pupitre moderno de alta velocidad, no una copia de fotos del tren.
   Se dibuja como la sala de pasajeros: en una segunda pasada, encima del paisaje, con su cámara de plano cercano corto. */
import * as THREE from 'three';
import { clamp, lerp, RAD } from '../util.js';
import { G } from './scene.js';

export const CAB = { on: true, scene: null, group: null, mgroup: null, mask: null, vent: null, cam: null, eye: [5.2, 0, 2.95], ctx: null, tex: null, mPan: null, amb: null, sol: null, mVid: null, mRef: null, pal: null, palM: new THREE.Matrix4(), mando: 0, tri: 0 };
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
/* un lote de triángulos con color por vértice (coordenadas del puesto: x hacia delante, y a la izquierda, z arriba, origen en el ojo) */
class Lote {
  constructor() { this.pos = []; this.col = []; this.uv = null; }
  tri(a, b, c, k) { this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i++) this.col.push(k[0], k[1], k[2]); }
  quad(a, b, c, d, k) { this.tri(a, b, c, k); this.tri(a, c, d, k); }
  /* caja orientada: centro, semiejes, giro en planta (yaw) y cabeceo hacia el conductor (pitch) */
  caja(c, s, k, yaw = 0, pitch = 0) { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), P = (x, y, z) => { const x1 = x * cp - z * sp, z1 = x * sp + z * cp; return [c[0] + x1 * cy - y * sy, c[1] + x1 * sy + y * cy, c[2] + z1]; }, v = [];
    for (const z of [-1, 1]) for (const y of [-1, 1]) for (const x of [-1, 1]) v.push(P(x * s[0], y * s[1], z * s[2]));
    for (const f of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) this.quad(v[f[0]], v[f[1]], v[f[2]], v[f[3]], k); }
  malla(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); if (this.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.computeVertexNormals(); CAB.tri += this.pos.length / 9; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m; }
}
const pol = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z], MAN = 33 * RAD;   /* punto del arco del pupitre: radio, ángulo (izquierda > 0) y altura */

export function buildCabina() {
  const grp = CAB.group = new THREE.Group(); grp.matrixAutoUpdate = false; const L = new Lote();
  const NEG = C(0x121315), ANT = C(0x2b2e32), OSC = C(0x1c1e21), PIL = C(0x232528), CLA = C(0xb6b8b4), TEC = C(0xd2d3cf), SUE = C(0x24262a), PUE = C(0x8e9195), ZOC = C(0x35383c);
  /* la caja, vista desde el ojo: pie y dintel del parabrisas (WB, WT), la mejilla triangular de cada lado (WB · MB · MT), que es la
     ventanilla en cuña típica de un TGV, y la pared recta de detrás (de MB/MT a la pared trasera), con la ventanilla del conductor */
  const WB = [2.0, 1.12, -.5], WT = [.5, .92, .58], MB = [.5, 1.3, -.5], MT = [.5, 1.02, .58], X1 = -1.3, Z0 = -1.25, RT = [X1, 1.02, .72];
  const bar = (A, B, D, a, b, d) => [A[0] * a + B[0] * b + D[0] * d, A[1] * a + B[1] * b + D[1] * d, A[2] * a + B[2] * b + D[2] * d];
  const anillo = (P, o, i, k) => { L.quad(P(o[0], o[1]), P(o[2], o[1]), P(i[2], i[1]), P(i[0], i[1]), k); L.quad(P(o[2], o[1]), P(o[2], o[3]), P(i[2], i[3]), P(i[2], i[1]), k); L.quad(P(o[2], o[3]), P(o[0], o[3]), P(i[0], i[3]), P(i[2], i[3]), k); L.quad(P(o[0], o[3]), P(o[0], o[1]), P(i[0], i[1]), P(i[0], i[3]), k); };
  CAB.vent = [];   /* huecos de vidrio, para el velo: triángulos */
  /* plancha antirreflejos, del pupitre al pie del parabrisas */
  L.quad([WB[0], WB[1], WB[2]], [WB[0], -WB[1], WB[2]], [MB[0], -MB[1], -.46], [MB[0], MB[1], -.46], NEG);
  for (const s of [1, -1]) {
    const m = p => [p[0], p[1] * s, p[2]], A = m(WB), B = m(MB), D = m(MT), T = m(WT);
    L.tri(A, T, D, PIL);   /* cara interior del montante, entre el canto del parabrisas y la mejilla */
    L.quad(A, T, [T[0] + .03, T[1] - s * .045, T[2] - .02], [A[0] - .04, A[1] - s * .045, A[2] + .03], NEG);   /* junta del parabrisas */
    /* mejilla: marco oscuro alrededor de la ventanilla en cuña */
    const a = bar(A, B, D, .79, .08, .13), b = bar(A, B, D, .07, .80, .13), d = bar(A, B, D, .09, .08, .83);
    L.quad(A, B, b, a, PIL); L.quad(B, D, d, b, PIL); L.quad(D, A, a, d, PIL); CAB.vent.push(a, b, d);
    /* pared baja (zócalo) hasta el suelo */
    L.quad(A, B, [B[0], B[1], Z0], [A[0], A[1], Z0], ZOC); L.quad(B, [X1, B[1], B[2]], [X1, B[1], Z0], [B[0], B[1], Z0], ZOC);
    /* pared alta con la ventanilla del conductor: paño claro, junta negra */
    const P = (u, v) => { const x = lerp(MB[0], X1, u), y0 = MB[1], y1 = lerp(MT[1], RT[1], u), z1 = lerp(MT[2], RT[2], u); return [x, s * lerp(y0, y1, v), lerp(MB[2], z1, v)]; }, h = [.1, .25, .6, .86];
    anillo(P, [0, 0, 1, 1], [h[0] - .012, h[1] - .02, h[2] + .012, h[3] + .02], CLA); anillo(P, [h[0] - .012, h[1] - .02, h[2] + .012, h[3] + .02], h, NEG); CAB.vent.push(P(h[0], h[1]), P(h[2], h[1]), P(h[2], h[3]), P(h[0], h[1]), P(h[2], h[3]), P(h[0], h[3]));
    /* consola lateral, a la altura del tablero */
    L.caja([-.28, s * 1.08, -.47], [.56, .21, .085], ANT); L.caja([-.28, s * 1.08, -.9], [.54, .2, .35], OSC);
  }
  /* techo, dintel del parabrisas con la cortinilla recogida, pared trasera con la puerta y suelo */
  L.quad([MT[0], MT[1], MT[2]], [MT[0], -MT[1], MT[2]], [X1, -RT[1], RT[2]], [X1, RT[1], RT[2]], TEC); L.caja([.5, 0, .57], [.04, 1.0, .03], PIL); L.caja([.56, 0, .5], [.03, .7, .028], OSC);
  L.caja([-.45, 0, .665], [.3, .12, .012], C(0xf4f1e6));   /* luz del techo (apagada en marcha) */
  L.quad([X1, MB[1], Z0], [X1, -MB[1], Z0], [X1, -MB[1], MB[2]], [X1, MB[1], MB[2]], CLA); L.quad([X1, MB[1], MB[2]], [X1, -MB[1], MB[2]], [X1, -RT[1], RT[2]], [X1, RT[1], RT[2]], CLA);
  L.quad([X1 + .006, .36, Z0], [X1 + .006, -.36, Z0], [X1 + .006, -.36, .56], [X1 + .006, .36, .56], PUE); L.quad([X1 + .012, .2, .05], [X1 + .012, -.2, .05], [X1 + .012, -.2, .42], [X1 + .012, .2, .42], NEG);
  L.quad([WB[0], WB[1], Z0], [WB[0], -WB[1], Z0], [X1, -MB[1], Z0], [X1, MB[1], Z0], SUE); L.quad([WB[0], WB[1], Z0], [MB[0], MB[1], Z0], [X1, MB[1], Z0], [X1, MB[1] - .01, Z0], SUE); L.quad([WB[0], -WB[1], Z0], [MB[0], -MB[1], Z0], [X1, -MB[1], Z0], [X1, -MB[1] + .01, Z0], SUE);
  L.quad([WB[0], WB[1], Z0], [WB[0], -WB[1], Z0], [WB[0], -WB[1], WB[2]], [WB[0], WB[1], WB[2]], OSC);   /* frente bajo el parabrisas */
  /* pupitre en arco: faldón, canto, tablero, frente de instrumentos y visera */
  const A0 = 64 * RAD, N = 16, alto = a => lerp(-.105, -.27, clamp((Math.abs(a) - 41 * RAD) / (23 * RAD), 0, 1));
  for (let i = 0; i < N; i++) { const a = -A0 + 2 * A0 * i / N, b = -A0 + 2 * A0 * (i + 1) / N, za = alto(a), zb = alto(b);
    L.quad(pol(.48, a, Z0), pol(.48, b, Z0), pol(.48, b, -.47), pol(.48, a, -.47), OSC); L.quad(pol(.48, a, -.47), pol(.48, b, -.47), pol(.5, b, -.385), pol(.5, a, -.385), NEG);
    L.quad(pol(.5, a, -.385), pol(.5, b, -.385), pol(.74, b, -.33), pol(.74, a, -.33), ANT); L.quad(pol(.74, a, -.33), pol(.74, b, -.33), pol(.8, b, zb), pol(.8, a, za), NEG);
    L.quad(pol(.8, a, za), pol(.8, b, zb), pol(1.05, b, zb - .07), pol(1.05, a, za - .07), OSC); L.quad(pol(1.05, a, za - .07), pol(1.05, b, zb - .07), pol(1.07, b, -.46), pol(1.07, a, -.46), NEG); }
  /* pulsadores: una fila corrida en la franja del frente bajo las pantallas, otra sobre el tablero a los lados, y el teclado del centro */
  const BOT = [0x8f9296, 0x1f6b3a, 0x2a2c2f, 0xa88a1c, 0x2a2c2f, 0x8f9296, 0x8a2622, 0x2a2c2f, 0x1e4a8a, 0x2a2c2f];
  for (let i = -14; i <= 14; i++) { const a = i * 4 * RAD; L.caja(pol(.75, a, -.297), [.004, .009, .009], C(BOT[(i * 7 + 98) % 10]), a, -.26); }
  for (let i = -9; i <= 9; i++) { if (Math.abs(i) < 3) continue; const a = i * 5.6 * RAD; L.caja(pol(.69, a, -.339), [.007, .007, .003], C(BOT[(i * 3 + 27) % 10]), a, -.22); L.caja(pol(.655, a, -.348), [.006, .006, .005], C(i % 3 ? 0x0c0d0e : 0x6c6f73), a, -.22); }
  L.caja(pol(.625, 0, -.354), [.05, .095, .005], C(0x0d0e10), 0, -.22); for (let i = -3; i <= 3; i++) for (let j = -1; j <= 1; j++) L.caja(pol(.625 + j * .028, i * .038, -.3485 + j * .0062), [.009, .013, .002], C(0x3c3f44), i * .038, -.22);
  /* base del manipulador (izquierda), con su sector graduado; a la derecha, el freno directo y el freno de urgencia, seta roja sobre base amarilla */
  { const a = MAN; L.caja(pol(.6, a, -.353), [.058, .036, .012], OSC, a, -.22); L.caja(pol(.6, a + .075, -.345), [.05, .004, .004], C(0xd8d8d2), a, -.22); for (let k = -2; k <= 2; k++) L.caja(pol(.6 + k * .022, a + .075, -.343 + k * .005), [.002, .009, .003], C(k > 0 ? 0x2fa456 : k < 0 ? 0xe89a1e : 0xe8e8e2), a, -.22); }
  L.caja(pol(.6, -29 * RAD, -.352), [.03, .018, .016], OSC, -29 * RAD, -.22); L.caja(pol(.6, -29 * RAD, -.318), [.007, .007, .03], C(0x8c8e90), -29 * RAD, -.5); L.caja(pol(.615, -29 * RAD, -.29), [.012, .03, .012], C(0x3a3d42), -29 * RAD, -.22);
  L.caja(pol(.6, -39 * RAD, -.354), [.03, .03, .006], C(0xc9a312), -39 * RAD, -.22); L.caja(pol(.6, -39 * RAD, -.338), [.018, .018, .012], C(0xa81a1a), -39 * RAD, -.22);
  L.caja([-.12, 1.07, -.382], [.15, .105, .003], C(0xeeece4), .12); for (let i = 0; i < 9; i++) L.caja([-.12 + (i - 4) * .028, 1.07 + (i - 4) * .0034, -.378], [.004, .085, .001], C(0x55585c), .12);
  L.caja([-.2, -1.07, -.372], [.05, .1, .014], NEG, -.1); L.caja([-.2, -1.07, -.352], [.028, .075, .012], OSC, -.1); L.caja([.12, -1.07, -.378], [.06, .045, .008], C(0x0a0b0c)); L.caja([.12, -1.07, -.369], [.045, .032, .001], C(0x1d4c7a));
  /* limpiaparabrisas en reposo, por fuera del vidrio, tumbado junto al pie */
  L.caja([WB[0] - .1, .42, WB[2] + .1], [.012, .44, .012], NEG, .1); L.caja([WB[0] - .02, 0, WB[2] + .03], [.05, .05, .02], NEG);
  for (const g of [27, 9, -9, -27]) L.caja(pol(.7608, g * RAD, -.1879), [.012, .112, .087], C(0x08090a), g * RAD, -.26);   /* marcos de las pantallas */
  const casco = L.malla(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); grp.add(casco);   /* todo es mate: un material sencillo, que la cabina tapa media pantalla */
  /* la misma malla, solo en profundidad y pegada al plano cercano: se pinta antes que el paisaje para no dibujar lo que tapa la cabina */
  { const mg = CAB.mgroup = new THREE.Group(); mg.matrixAutoUpdate = false; const mm = new THREE.Mesh(casco.geometry, new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: 'void main() { gl_FragDepth = 0.0; gl_FragColor = vec4( 0.0 ); }', colorWrite: false, side: THREE.DoubleSide })); mm.frustumCulled = false; mg.add(mm); CAB.mask = new THREE.Scene(); CAB.mask.add(mg); }
  /* manipulador de tracción y freno: palanca con empuñadura en T; se inclina hacia delante al traccionar y hacia atrás al frenar */
  { const P = new Lote(); P.caja([0, 0, .045], [.006, .006, .045], C(0x7c7f83)); P.caja([0, 0, .098], [.013, .04, .013], C(0x2c2f33)); const m = P.malla(new THREE.MeshLambertMaterial({ vertexColors: true })); m.matrixAutoUpdate = false; CAB.pal = m; grp.add(m); }
  /* pantallas: un lienzo de 1024 × 192 repartido en cuatro, sobre el frente de instrumentos, mirando al conductor */
  { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192; CAB.ctx = cv.getContext('2d'); CAB.tex = new THREE.CanvasTexture(cv); CAB.tex.colorSpace = THREE.SRGBColorSpace; CAB.tex.anisotropy = 8;
    const pos = [], uv = [], hw = .1, hh = .075, ul = Math.hypot(.06, .225), ur = .06 / ul, uz = .225 / ul;
    [27, 9, -9, -27].forEach((g, k) => { const a = g * RAD, c = pol(.7478, a, -.1842), t = [-Math.sin(a), Math.cos(a), 0], u = [Math.cos(a) * ur, Math.sin(a) * ur, uz], q = (i, j) => [c[0] + t[0] * hw * i + u[0] * hh * j, c[1] + t[1] * hw * i + u[1] * hh * j, c[2] + u[2] * hh * j];
      const a0 = q(1, -1), a1 = q(-1, -1), a2 = q(-1, 1), a3 = q(1, 1), u0 = k / 4, u1 = (k + 1) / 4; pos.push(...a0, ...a1, ...a2, ...a0, ...a2, ...a3); uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    CAB.mPan = new THREE.MeshBasicMaterial({ map: CAB.tex, fog: false, toneMapped: false, side: THREE.DoubleSide }); const m = new THREE.Mesh(g, CAB.mPan); m.frustumCulled = false; grp.add(m); }
  /* vidrios: un velo verdoso muy leve en las ventanillas y, en el parabrisas, lo que devuelve del pupitre (una sola capa: cubre media pantalla) */
  { const pos = [], uv = [], q = (a, b, c, d) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); };
    q([WB[0], WB[1], WB[2]], [WB[0], -WB[1], WB[2]], [WT[0], -WT[1], WT[2]], [WT[0], WT[1], WT[2]]); const np = pos.length, pv = []; for (const p of CAB.vent) pv.push(p[0], p[1], p[2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); CAB.mVid = new THREE.MeshBasicMaterial({ color: 0x9cc8bc, transparent: true, opacity: .06, side: THREE.DoubleSide, depthWrite: false, fog: false }); const m = new THREE.Mesh(g, CAB.mVid); m.renderOrder = 2; m.frustumCulled = false; grp.add(m);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256);
    const g1 = c.createLinearGradient(0, 256, 0, 0); g1.addColorStop(0, 'rgba(150,160,170,.5)'); g1.addColorStop(.3, 'rgba(130,140,150,.3)'); g1.addColorStop(.62, 'rgba(90,100,110,.05)'); g1.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g1; c.fillRect(0, 0, 256, 256);
    for (const [x, col] of [[70, '90,150,255'], [112, '120,190,255'], [146, '120,190,255'], [188, '90,150,255']]) { const g2 = c.createRadialGradient(x, 168, 2, x, 168, 30); g2.addColorStop(0, `rgba(${col},.5)`); g2.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g2; c.fillRect(x - 32, 136, 64, 64); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos.slice(0, np), 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    CAB.mRef = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false }); const mr = new THREE.Mesh(g2, CAB.mRef); mr.renderOrder = 3; mr.frustumCulled = false; grp.add(mr); }
  CAB.scene = new THREE.Scene(); CAB.scene.add(grp);
  CAB.amb = new THREE.HemisphereLight(0xffffff, 0x70747a, 1); CAB.sol = new THREE.DirectionalLight(0xffffff, 1); CAB.scene.add(CAB.amb, CAB.sol, CAB.sol.target);
  CAB.cam = new THREE.PerspectiveCamera(66, 16 / 9, .03, 30); cabScreens({ v: 0, thr: 0, brk: 0, lim: 0, grade: 0, odo: 0 }, '', 0);
}

/* la cabina viaja con la motriz: se coloca en el ojo del conductor con los ejes del coche; la luz del día entra por el parabrisas,
   de noche y en túnel queda la penumbra y el brillo de las pantallas; el manipulador sigue al mando */
const F3 = new THREE.Vector3(), L3 = new THREE.Vector3(), U3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), uno = new THREE.Vector3(1, 1, 1);
export function updateCabina(p, cam, night, tunnel, S, dt) {
  F3.set(p.fx, p.fz, -p.fy); L3.set(p.lx, p.lz, -p.ly); U3.set(p.ux, p.uz, -p.uy); m4.makeBasis(F3, L3, U3); m4.setPosition(cam.position); CAB.group.matrix.copy(m4); CAB.group.matrixWorldNeedsUpdate = true; CAB.mgroup.matrix.copy(m4); CAB.mgroup.matrixWorldNeedsUpdate = true;
  const c = CAB.cam; c.position.copy(cam.position); c.quaternion.copy(cam.quaternion); if (c.fov !== cam.fov || c.aspect !== cam.aspect) { c.fov = cam.fov; c.aspect = cam.aspect; c.updateProjectionMatrix(); }
  const k = Math.max(night, tunnel); CAB.amb.intensity = lerp(1.25, .16, k); CAB.amb.color.setRGB(1, lerp(1, .95, k), lerp(1.02, 1.1, k));
  CAB.sol.color.copy(G.sun.color); CAB.sol.intensity = G.sun.intensity * (1 - tunnel) * (1 - .85 * night) * .45; CAB.sol.target.position.copy(cam.position); CAB.sol.position.copy(cam.position).addScaledVector(G.sunDir, 20); CAB.sol.target.updateMatrixWorld();
  CAB.mPan.color.setScalar(lerp(1, .72, k)); CAB.mVid.opacity = .06 + .05 * k; CAB.mRef.opacity = .12 + .3 * k;
  const obj = S.emer ? -1 : S.thr - S.brk; CAB.mando += (obj - CAB.mando) * (1 - Math.exp(-dt * 7));
  const a = MAN, b = pol(.6, a, -.34); e3.set(0, -.22 + CAB.mando * .5, a, 'ZYX'); q4.setFromEuler(e3); v3.set(b[0], b[1], b[2]); CAB.pal.matrix.compose(v3, q4, uno); CAB.pal.matrixWorldNeedsUpdate = true;
}

/* pantallas del pupitre: tracción y freno · velocímetro · ruta · tren. Se repintan unas diez veces por segundo */
const F = '"Barlow Condensed","Arial Narrow",sans-serif';
export function cabScreens(S, prox, hora) {
  const c = CAB.ctx, V = Math.abs(S.v) * 3.6, lim = S.lim || 0, W = 256, H = 192; c.textBaseline = 'middle';
  c.fillStyle = '#050a14'; c.fillRect(0, 0, 1024, H); for (let k = 0; k < 4; k++) { c.fillStyle = '#081426'; c.fillRect(k * W + 4, 4, W - 8, H - 8); }
  const tit = (k, t) => { c.fillStyle = '#7f93ad'; c.font = '600 15px ' + F; c.textAlign = 'left'; c.fillText(t, k * W + 14, 18); };
  /* 0 · tracción y freno: esfuerzo en barras, catenaria y potencia */
  { tit(0, 'TRACCIÓN · FRENO'); const x = 24, y0 = 100; c.fillStyle = '#0f2138'; c.fillRect(x, 36, 34, 128); c.fillRect(x + 50, 36, 34, 128);
    c.fillStyle = '#35d07f'; c.fillRect(x, y0 - 64 * S.thr, 34, 64 * S.thr); c.fillStyle = S.emer ? '#ff3b30' : '#ff9d2e'; const bk = S.emer ? 1 : S.brk; c.fillRect(x + 50, y0, 34, 64 * bk);
    c.strokeStyle = '#9fb2c8'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 6, y0); c.lineTo(x + 90, y0); c.stroke(); c.fillStyle = '#9fb2c8'; c.font = '500 13px ' + F; c.textAlign = 'center'; c.fillText('T', x + 17, 174); c.fillText('F', x + 67, 174);
    c.textAlign = 'left'; c.fillStyle = '#e8eef6'; c.font = '700 30px ' + F; c.fillText('25 kV', 132, 58); c.fillStyle = '#35d07f'; c.font = '600 15px ' + F; c.fillText('PANTÓGRAFO ARRIBA', 132, 84, 112);
    const kw = Math.round(Math.min(8000, S.thr * 330 * Math.max(Math.abs(S.v), 2)) / 10) * 10; c.fillStyle = '#e8eef6'; c.font = '700 34px ' + F; c.fillText(kw.toLocaleString('es-CO'), 132, 124, 112); c.fillStyle = '#7f93ad'; c.font = '600 15px ' + F; c.fillText('kW EN LLANTA', 132, 150, 112); }
  /* 1 · velocímetro: aguja, cifra en el cubo y arco de velocidad permitida (naranja si se pasa) */
  { const cx = W + 128, cy = 104, R = 76, ang = v => (-234 + 288 * clamp(v, 0, 200) / 200) * RAD, pasa = lim > 0 && V > lim + 3;
    c.lineWidth = 5; c.strokeStyle = '#1b3250'; c.beginPath(); c.arc(cx, cy, R, ang(0), ang(200)); c.stroke(); if (lim > 0) { c.strokeStyle = pasa ? '#ff9d2e' : '#dfe6ee'; c.beginPath(); c.arc(cx, cy, R, ang(0), ang(lim)); c.stroke(); }
    c.fillStyle = '#dfe6ee'; c.font = '600 13px ' + F; c.textAlign = 'center'; for (let v = 0; v <= 200; v += 10) { const a = ang(v), g = v % 20 === 0, r0 = R - (g ? 13 : 8); c.strokeStyle = '#dfe6ee'; c.lineWidth = g ? 2 : 1; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * (R - 3), cy + Math.sin(a) * (R - 3)); c.stroke(); if (v % 40 === 0) c.fillText(String(v), cx + Math.cos(a) * (R - 25), cy + Math.sin(a) * (R - 25)); }
    const a = ang(V); c.strokeStyle = pasa ? '#ff9d2e' : '#c9d2dc'; c.lineWidth = 5; c.beginPath(); c.moveTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20); c.lineTo(cx + Math.cos(a) * (R - 15), cy + Math.sin(a) * (R - 15)); c.stroke();
    c.fillStyle = pasa ? '#ff9d2e' : '#c9d2dc'; c.beginPath(); c.arc(cx, cy, 24, 0, 7); c.fill(); c.fillStyle = '#050a14'; c.font = '700 26px ' + F; c.fillText(String(Math.round(V)), cx, cy + 1);
    c.fillStyle = '#7f93ad'; c.font = '600 13px ' + F; c.fillText('km/h', cx, cy + 46); if (lim > 0) { c.strokeStyle = '#d83a34'; c.lineWidth = 3; c.fillStyle = '#f4f4f0'; c.beginPath(); c.arc(W + 222, 160, 17, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#111'; c.font = '700 17px ' + F; c.fillText(String(Math.round(lim)), W + 222, 161); } }
  /* 2 · ruta: próxima estación, rampa y hora */
  { const x = 2 * W + 14; tit(2, 'RUTA · PEREIRA – MANIZALES'); c.textAlign = 'left'; c.fillStyle = '#7f93ad'; c.font = '600 14px ' + F; c.fillText('PRÓXIMA ESTACIÓN', x, 46); c.fillStyle = '#ffd24a'; c.font = '700 27px ' + F; c.fillText(prox || '—', x, 72, W - 28);
    const g = (S.grade || 0) * 1000; c.fillStyle = '#7f93ad'; c.font = '600 14px ' + F; c.fillText('RAMPA', x, 106); c.fillText('HORA', x + 118, 106); c.fillStyle = '#e8eef6'; c.font = '700 28px ' + F; c.fillText((g >= 0 ? '+' : '−') + Math.abs(g).toFixed(0) + ' ‰', x, 132);
    const hh = Math.floor(hora) % 24, mm = Math.floor((hora % 1) * 60); c.fillText(String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'), x + 118, 132);
    c.strokeStyle = '#35d07f'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 170); c.lineTo(x + 90, 170 - clamp(g, -40, 40) * .45); c.stroke(); c.strokeStyle = '#1b3250'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 170); c.lineTo(x + 220, 170); c.stroke(); }
  /* 3 · tren: composición, puertas y recorrido */
  { const x = 3 * W + 14, ab = !!S.atStation && V < 1; tit(3, 'TREN · TGV M'); for (let k = 0; k < 9; k++) { c.fillStyle = k === 0 || k === 8 ? '#b8173f' : ab ? '#ffd24a' : '#2a7fd0'; c.fillRect(x + k * 25, 40, 22, 16); }
    c.textAlign = 'left'; c.fillStyle = ab ? '#ffd24a' : '#35d07f'; c.font = '700 22px ' + F; c.fillText(ab ? 'PUERTAS ABIERTAS' : 'PUERTAS CERRADAS', x, 84, 228); c.fillStyle = '#7f93ad'; c.font = '600 14px ' + F; c.fillText('RECORRIDO', x, 116); c.fillText('FRENO', x + 118, 116);
    c.fillStyle = '#e8eef6'; c.font = '700 26px ' + F; c.fillText(((S.odo || 0) / 1000).toFixed(1).replace('.', ',') + ' km', x, 142); c.fillText(S.emer ? 'URGENCIA' : '5,0 bar', x + 118, 142, 112); c.fillStyle = '#7f93ad'; c.font = '500 13px ' + F; c.fillText('VIGILANCIA ACTIVA · RADIO EN SERVICIO', x, 172, 228); }
  CAB.tex.needsUpdate = true;
}
