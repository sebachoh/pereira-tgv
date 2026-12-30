/* Aeropuerto Matecaña: los ejes de la pista y las utilidades que comparten matecanaaero.js (campo de vuelo),
   matecanaedif.js (terminal, torre, hangares) y matecanaavion.js (aviones y vehículos).
   Todo el aeropuerto está alineado con la pista, así que casi todo se dibuja en sus ejes: s a lo largo (0 en la cabecera
   08, creciendo hacia el oriente) y o a través (positivo hacia la terminal, al norte). */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
import { G } from './scene.js';
import { PROPS } from './props.js';
import { MAT_DATA as D } from './matecanadata.js';

export const A0 = [-3060.7, 3031.6], B0 = [-1131.2, 3655.4], LP = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), TX = (B0[0] - A0[0]) / LP, TY = (B0[1] - A0[1]) / LP;
export const so = (s, o) => [A0[0] + TX * s - TY * o, A0[1] + TY * s + TX * o];
export const aSO = (x, y) => [(x - A0[0]) * TX + (y - A0[1]) * TY, -(x - A0[0]) * TY + (y - A0[1]) * TX];
export const dSO = (ds, dn) => [TX * ds - TY * dn, TY * ds + TX * dn];   /* un rumbo dado en ejes de pista */
export const U26 = 1913;   /* umbral 26, desplazado */
export const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const pares = a => { const P = []; for (let k = 0; k < a.length; k += 2) P.push([a[k], a[k + 1]]); return P; };
export const rnd = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
export const dentro = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const tabla = T => s => { if (s <= T[0][0]) return T[0][1]; for (let k = 1; k < T.length; k++) if (s <= T[k][0]) return lerp(T[k - 1][1], T[k][1], (s - T[k - 1][0]) / (T[k][0] - T[k - 1][0])); return T[T.length - 1][1]; };
export { tabla };

/* perfil del eje de la pista en el IGAC (medias cada 150 m) y, con él, el plano de las plataformas: la del frente de la
   terminal va a la cota de la pista a su altura, con una caída suave hacia ella */
export const zPista = tabla([[600, 1333.8], [750, 1336.7], [900, 1338.2], [1050, 1340.5], [1200, 1342.5], [1350, 1343.9], [1500, 1345.4], [1650, 1346.3], [1800, 1346.8]]);
export const zPlat = (x, y) => { const q = aSO(x, y); return zPista(q[0]) - .6 + .9 * smooth(95, 200, q[1]); };

/* qué puestos de la terminal tienen avión (puesto → librea) y dónde queda su puerta delantera izquierda, medida desde
   la nariz: metros hacia atrás, hacia la izquierda y sobre el suelo. Lo usan las pasarelas y los aviones */
export const ATRAQUE = { 8: 0, 9: 1, 11: 2 }, AVION = { puerta: [5.3, 1.95, 3.45] };

/* la plataforma (para saber qué calles de servicio van pintadas sobre la losa y no como calle) */
const PLAT = D.aero.plataforma.map(pares);
export const enPlataforma = (x, y) => PLAT.some(P => dentro(P, x, y));

/* luces: puntos que solo se encienden de noche */
export class Luces {
  constructor(tam, px) { this.p = []; this.c = []; this.tam = tam || 2.6; this.px = px || 0; }
  pon(x, y, z, col) { this.p.push(x, z, -y); this.c.push(col[0], col[1], col[2]); }
  mesh(nombre, lejos) { if (!this.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere();
    const m = new THREE.PointsMaterial({ map: PROPS.mHalo ? PROPS.mHalo.map : null, vertexColors: true, size: this.tam, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), o = new THREE.Points(g, m);
    /* de lejos el halo no baja de unos pocos píxeles: una luz de pista se ve a kilómetros */
    if (this.px) { const px = this.px.toFixed(1);
      m.onBeforeCompile = sh => { sh.vertexShader = 'varying float vGan;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n\tvGan = 1.5 + 2.6 * clamp(1.0 - gl_PointSize / ' + px + ', 0.0, 1.0);\n\tgl_PointSize = max(gl_PointSize, ' + px + ');');
        sh.fragmentShader = 'varying float vGan;\n' + sh.fragmentShader.replace('#include <map_particle_fragment>', '#include <map_particle_fragment>\n\tdiffuseColor.a = min(1.0, diffuseColor.a * vGan);'); };
      m.customProgramCacheKey = () => 'luces-aeropuerto-' + px; }
    o.name = nombre; o.matrixAutoUpdate = false; o.renderOrder = 10; o.userData.lejos = lejos || 9000; o.onBeforeRender = () => { m.opacity = clamp(G.night * 1.2, 0, 1); }; return o; }
}

/* polígono (con huecos) tendido sobre el suelo del anexo. Cada triángulo del polígono se recorta contra los triángulos de la
   malla del suelo (10 m, diagonal de suroeste a noreste), así que la pieza queda exactamente a dz del relieve: ni lo
   atraviesa ni flota, y con muchos menos triángulos que partiéndola a ciegas */
export function tiende(buf, contorno, huecos, dz, uvf, suelo, paso) {   /* paso: el de la malla, si no es la de 10 m */
  const all = contorno.concat(...huecos), V = p => new THREE.Vector2(p[0], p[1]), tris = THREE.ShapeUtils.triangulateShape(contorno.map(V), huecos.map(h => h.map(V))), X0 = D.x0, Y0 = D.y0, PS = paso || D.paso;
  const corta = (P, ax, ay, bx, by) => { const out = [], n = P.length; for (let k = 0; k < n; k++) { const p = P[k], q = P[(k + 1) % n], dp = (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax), dq = (bx - ax) * (q[1] - ay) - (by - ay) * (q[0] - ax);
    if (dp >= 0) out.push(p); if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return out; };
  const vert = p => { const uv = uvf(p[0], p[1]); return buf.v([p[0], p[1], suelo(p[0], p[1]) + dz], uv[0], uv[1]); };
  for (const f of tris) {
    let a = all[f[0]], b = all[f[1]], c = all[f[2]]; const ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(ar) < 1e-4) continue; if (ar < 0) { const t = b; b = c; c = t; }
    const i0 = Math.floor((Math.min(a[0], b[0], c[0]) - X0) / PS), i1 = Math.floor((Math.max(a[0], b[0], c[0]) - X0) / PS), j0 = Math.floor((Math.min(a[1], b[1], c[1]) - Y0) / PS), j1 = Math.floor((Math.max(a[1], b[1], c[1]) - Y0) / PS);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + i * PS, y = Y0 + j * PS;
      for (const T of [[[x, y], [x + PS, y], [x + PS, y + PS]], [[x, y], [x + PS, y + PS], [x, y + PS]]]) {
        let P = corta(T, a[0], a[1], b[0], b[1]); if (P.length < 3) continue; P = corta(P, b[0], b[1], c[0], c[1]); if (P.length < 3) continue; P = corta(P, c[0], c[1], a[0], a[1]); if (P.length < 3) continue;
        let area = 0; for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length]; area += p[0] * q[1] - q[0] * p[1]; } if (area < .02) continue;
        const o = vert(P[0]); for (let k = 1; k < P.length; k++) vert(P[k]); for (let k = 1; k < P.length - 1; k++) buf.i.push(o, o + k, o + k + 1); } }
  }
}
