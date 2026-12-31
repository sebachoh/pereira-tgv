/* La banca desde donde se ven despegar los aviones de Matecaña, al borde de la pista (misión «aviones»). Sitio y muebles, puestos por el juego. */
import * as THREE from 'three';
import { gz, gzDraw } from '../world.js';
import { G } from './scene.js';
import { so, dSO } from './matecanaeje.js';
import { box, cyl, beam } from './victoria.js';
import { mergeStatic } from './merge.js';

export const MIRA = { puesto: null, sale: null, llega: null, group: null, s: 1330, o: -118 };
export function buildMirador() {
  const c = so(MIRA.s, MIRA.o), u = dSO(1, 0), n = dSO(0, 1), h = Math.atan2(n[0], n[1]), f = (a, b) => [c[0] + u[0] * a + n[0] * b, c[1] + u[1] * a + n[1] * b], zs = p => Math.max(gz(p[0], p[1]), gzDraw(p[0], p[1])); let z = -1e9; for (const a of [-3.4, 0, 3.4]) for (const b of [-2.4, 0, 2.4]) z = Math.max(z, zs(f(a, b))); z += .12;
  const g = new THREE.Group(), std = (c2, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c2, roughness: .85 }, o)), con = std(0xa9a69c), mad = std(0x7a4e2c), ver = std(0x2c6b48, { roughness: .6 }), zin = std(0xb8bcbc, { roughness: .5, metalness: .3 });
  box(g, f(0, 0), z - 2.5, 7, 5, 2.5, u, con); for (const a of [-1.8, 1.8]) { box(g, f(a, -.6), z + .4, 1.9, .45, .06, u, mad); box(g, f(a, -.86), z + .55, 1.9, .06, .42, u, mad); for (const s of [-.75, .75]) box(g, f(a + s, -.6), z, .08, .42, .42, u, ver); }
  for (const a of [-3.2, 3.2]) for (const b of [-2.1, 1.4]) cyl(g, f(a, b), z, .06, .06, 2.7, ver, 8); box(g, f(0, -.35), z + 2.7, 7.2, 4.4, .08, u, zin); for (const e of [.55, 1.05]) beam(g, [...f(-3.4, 2.3), z + e], [...f(3.4, 2.3), z + e], .05, .05, ver); for (const a of [-3.4, -1.7, 0, 1.7, 3.4]) cyl(g, f(a, 2.3), z, .03, .03, 1.08, ver, 6);
  /* rampa por detrás */
  { const L = 6, a = f(0, -2.5), b = f(0, -2.5 - L), zb = zs(b) + .05; const m = beam(g, [a[0], a[1], z - .06], [b[0], b[1], zb - .06], 2.4, .12, con); m.castShadow = false; }
  const m = MIRA.group = mergeStatic(g); m.name = 'mirador-aviones'; m.traverse(o => { o.userData.lejos = 700; }); G.scene.add(m);
  const p = f(-1.8, -.42), q = f(-1.8, .6); MIRA.puesto = { x: p[0], y: p[1], z: z + .01, h }; MIRA.sale = [q[0], q[1], z + .02, h]; MIRA.llega = [...f(1, -2), h, z + .02];
}
