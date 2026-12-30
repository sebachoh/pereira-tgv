/* El Megabús en marcha (Mundo Libre): la troncal 1 por la avenida 30 de Agosto, entre el Parque Olaya y El Jardín, por su carril y con sus
   paradas de verdad (rutabus.js, de OpenStreetMap). Como el MegaCable, va con horario: dónde está cada bus depende solo del reloj.
   Solo se dibuja en Mundo Libre. W.busesCerca(x, y, r) dice qué buses hay cerca, con la misma forma que W.carrosCerca. */
import * as THREE from 'three';
import { clamp } from '../util.js';
import { W, gz, gzDraw } from '../world.js';
import { G } from '../gfx/scene.js';
import { Buf } from '../gfx/victoria.js';
import { bus } from '../gfx/carrera10.js';
import { BUS } from '../gfx/megabus.js';
import { RUTA } from './rutabus.js';
import { piso, empujaCaja } from './colision.js';
import { hecha } from './misiones.js';

const N = 5, VM = 12.5, AC = 1.05, PARA = 16, EJE = 6, LARGO = 9.05, ANCHO = 1.27;
export const MB = { listo: false, TT: 0, grupo: null, buses: [], extra: 0, abordo: null, rapido: false };
let LIN = null, API = null, YO = null; const reloj = () => G.time + MB.extra;
/* nombre corto de una parada: sin la calle con que la distingue el mapa */
const corto = n => n.replace(/ (CL|K)[ \d-].*$/, '');

export function preparaBus(api, yo) {
  API = api; YO = yo; if (MB.listo) return; MB.listo = true; let t0 = 0;
  LIN = RUTA.map(r => { const S = [0]; for (let k = 1; k < r.P.length; k++) S.push(S[k - 1] + Math.hypot(r.P[k][0] - r.P[k - 1][0], r.P[k][1] - r.P[k - 1][1]));
    /* horario: parada, tramo con arranque y frenada, parada… */
    const par = r.par.map(([n, s]) => { const e = BUS.list.find(q => q.name === n); return { n: corto(n), s, e, t: 0 }; }), L = { P: r.P, S, par, t0 }; par.forEach((p, k) => { p.t = t0; t0 += PARA; if (k < par.length - 1) { p.d = par[k + 1].s - p.s; const ta = VM / AC; p.vm = p.d > VM * ta ? VM : Math.sqrt(p.d * AC); p.ta = p.vm / AC; p.tv = 2 * p.ta + (p.d - p.vm * p.ta) / p.vm; t0 += p.tv; } }); L.t1 = t0; return L; });
  MB.TT = t0; const g = MB.grupo = new THREE.Group(); g.name = 'megabus-movil'; const B = new Buf(); bus(B, 1); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .15, envMapIntensity: .8 }); const ref = B.mesh(m, true, 0);
  for (let k = 0; k < N; k++) { const o = new THREE.Mesh(ref.geometry, m); o.castShadow = o.receiveShadow = true; o.rotation.order = 'YZX'; g.add(o); MB.buses.push({ k, o, x: 0, y: 0, z: 0, h: 0, fx: 0, fy: 1, L: null, s: 0, par: -1, falta: 0, dz: .16, ptz: null }); }
  G.scene.add(g); g.visible = false; mueve(true);
}
const en = (L, s, o) => { const { P, S } = L; s = clamp(s, 0, S[S.length - 1]); let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const f = (s - S[a]) / (S[b] - S[a] || 1); o.x = P[a][0] + (P[b][0] - P[a][0]) * f; o.y = P[a][1] + (P[b][1] - P[a][1]) * f; return o; };
const A = {}, C = {};
/* dónde va el bus k ahora mismo */
function pon(b) {
  const t = ((reloj() + b.k * MB.TT / N) % MB.TT + MB.TT) % MB.TT, L = t < LIN[0].t1 ? LIN[0] : LIN[1], Q = L.par; let i = Q.length - 1; while (i > 0 && Q[i].t > t) i--; const p = Q[i], q = t - p.t; b.L = L; b.i = i;
  if (q < PARA) { b.s = p.s; b.v = 0; b.par = i; b.falta = PARA - q; } else { const u = q - PARA, r = p.tv - u; b.par = -1; b.falta = r; b.v = u < p.ta ? AC * u : r < p.ta ? AC * r : p.vm; b.s = p.s + (u < p.ta ? AC * u * u / 2 : r < p.ta ? p.d - AC * r * r / 2 : p.vm * p.ta / 2 + p.vm * (u - p.ta)); }
  en(L, b.s + EJE, A); en(L, b.s - EJE, C); const l = Math.hypot(A.x - C.x, A.y - C.y) || 1; b.x = (A.x + C.x) / 2; b.y = (A.y + C.y) / 2; b.fx = (A.x - C.x) / l; b.fy = (A.y - C.y) / l; b.h = Math.atan2(b.fx, b.fy);
}
const suelo = (x, y) => Math.max(gz(x, y), gzDraw(x, y));
function mueve(todo) {
  for (const b of MB.buses) { pon(b); const d = Math.hypot(b.x - YO.x, b.y - YO.y); b.o.visible = d < 1200; if (!b.o.visible && !todo) continue;
    const za = suelo(b.x + b.fx * EJE, b.y + b.fy * EJE), zb = suelo(b.x - b.fx * EJE, b.y - b.fy * EJE), zm = (za + zb) / 2;
    /* junto a la persona se conoce la calzada dibujada: se guarda cuánto sube sobre el relieve */
    if (d < 4) { const p = piso(b.x, b.y, zm + 1.2, 0); if (Math.abs(p - zm) < 1.3) b.dz += (p - zm - b.dz) * .06; } else b.dz += (.16 - b.dz) * .01;
    b.z = zm + b.dz; b.o.position.set(b.x, b.z, -b.y); b.o.rotation.set(0, Math.atan2(b.fy, b.fx), Math.atan2(za - zb, 2 * EJE)); }
}
/* una vez por cuadro */
export function pasoBus(dt) { if (!MB.listo) return; MB.grupo.visible = YO.on; if (!YO.on) return; if (MB.rapido && MB.abordo) MB.extra += dt * 3; mueve(false); }
export const busesCerca = (x, y, r) => { const L = []; if (MB.listo && YO.on) for (const b of MB.buses) if (Math.hypot(b.x - x, b.y - y) < r + 9) L.push({ x: b.x, y: b.y, z: b.z, fx: b.fx, fy: b.fy, largo: LARGO * 2, ancho: ANCHO * 2, alto: 3.1, v: b.v }); return L; };
W.busesCerca = busesCerca;
/* el bus estorba a quien va a pie */
export function chocaBus(p, r, alto) { for (const c of busesCerca(p.x, p.y, 3)) if (p.z < c.z + c.alto && p.z + alto > c.z) empujaCaja(p, r, c.x, c.y, c.fx, c.fy, LARGO, ANCHO); }

/* ¿está la persona en la parada p de la línea L? En el andén de la estación o en la acera de al lado */
const enParada = (L, p) => { en(L, p.s, A); if (Math.hypot(A.x - YO.x, A.y - YO.y) < 8.5) return true; const e = p.e; if (!e) return false; const dx = YO.x - e.cx, dy = YO.y - e.cy; return Math.abs(dx * e.ux + dy * e.uy) < e.L / 2 + 9 && Math.abs(dy * e.ux - dx * e.uy) < e.Wd / 2 + 1.6 && Math.hypot(A.x - e.cx, A.y - e.cy) < 32; };
export function accionBus() {
  if (!MB.listo) return false;
  for (const b of MB.buses) { if (b.par < 0 || b.falta < .6) continue; const dx = YO.x - b.x, dy = YO.y - b.y; if (Math.hypot(dx, dy) > 40 || Math.abs(YO.z - b.z) > 3) continue; const p = b.L.par[b.par], a = Math.abs(dx * b.fx + dy * b.fy), o = Math.abs(dx * b.fy - dy * b.fx); if (!(a < LARGO + 1.5 && o < ANCHO + 3) && !enParada(b.L, p)) continue;
    const ult = b.par === b.L.par.length - 1, L2 = ult ? LIN[1 - LIN.indexOf(b.L)] : b.L; API.accion('Subir al Megabús', 'Estación ' + p.n + ' · hacia ' + L2.par[L2.par.length - 1].n, () => API.pasa(() => sube(b))); return true; }
  for (const L of LIN) for (const p of L.par) { if (!enParada(L, p)) continue; let m = 1e9; for (const b of MB.buses) { const t = ((reloj() + b.k * MB.TT / N) % MB.TT + MB.TT) % MB.TT; m = Math.min(m, ((p.t - t) % MB.TT + MB.TT) % MB.TT); }
    API.accion('Esperar el Megabús', 'Estación ' + p.n + ' · llega en ' + (m > 60 ? Math.floor(m / 60) + ' min ' : '') + Math.round(m % 60) + ' s', () => API.pasa(() => { MB.extra += Math.max(0, m - 1.5); })); return true; }
  return false;
}
function sube(b) { MB.abordo = b; MB.rapido = false; b.desde = b.L.par[b.par].n; b.giro = false; YO.modo = 'bus'; YO.otro = VIAJE; YO.vx = YO.vy = YO.v = 0; YO.aire = false; YO.cam.n = 0; YO.cam.yaw = b.h; YO.cam.pitch = -.2; YO.hb = null; }
const VIAJE = {
  /* en primera persona se mira por el parabrisas: el bus del centro es una carrocería sin interior */
  ojo() { const b = MB.abordo; return [b.x + b.fx * (LARGO + .3), b.y + b.fy * (LARGO + .3), b.z + 1.95]; },
  paso(dt) {
    const b = MB.abordo; if (YO.hb != null) { let g = b.h - YO.hb; g = Math.atan2(Math.sin(g), Math.cos(g)); if (Math.abs(g) < 1) YO.cam.yaw += g; else YO.cam.yaw = b.h; } YO.hb = b.h; YO.h = b.h; YO.lado = 0;
    YO.x = b.x + b.fx * 3 + b.fy * .75; YO.y = b.y + b.fy * 3 - b.fx * .75; YO.z = YO.zv = b.z + .62; YO.centro = { x: b.x, y: b.y, z: b.z + 2.2 }; const Q = b.L.par, ult = b.par === Q.length - 1;
    if (b.par >= 0) { MB.rapido = false; const p = Q[b.par], n = ult ? LIN[1 - LIN.indexOf(b.L)].par[1] : Q[b.par + 1];
      API.accion('Bajarte en ' + p.n, 'o quédate para seguir hacia ' + n.n + ' · sale en ' + Math.ceil(b.falta) + ' s', () => API.pasa(() => baja(b, p)));
      if (ult && b.falta < .4 && !b.giro) { b.giro = true; API.pasa(() => { MB.extra += .5; YO.hb = null; }); } if (!ult) b.giro = false; }
    else { const p = Q[b.i + 1]; API.info('Próxima parada: ' + p.n + ' · ' + Math.round(b.falta / (MB.rapido ? 4 : 1)) + ' s · ' + Math.round(b.v * 3.6) + ' km/h' + (MB.rapido ? ' · ×4' : '')); }
  },
  tecla(c) { if (c === 'KeyT') { MB.rapido = !MB.rapido && MB.abordo.par < 0; return true; } return false; }
};
/* al bajar: el andén de la estación si queda a mano; si no, la acera de uno u otro lado */
function baja(b, p) {
  const L = [], e = p.e; if (e) { const nx = -e.uy, ny = e.ux; if (Math.hypot(e.cx - b.x, e.cy - b.y) < 14) L.push([e.cx, e.cy, gz(e.cx, e.cy) + 1.05, Math.atan2(nx, ny)]); }
  for (const o of [2.6, -2.6, 3.4, -3.4, 4.4, -4.4, 6, -6]) for (const a of [3, 0, -3, 6, -6]) { const x = b.x + b.fx * a + b.fy * o, y = b.y + b.fy * a - b.fx * o; L.push([x, y, suelo(x, y) + .25, Math.atan2(b.fy * o, -b.fx * o)]); }
  if (b.desde !== p.n) hecha('megabus'); MB.abordo = null; MB.rapido = false; YO.otro = null; YO.modo = 'pie'; YO.cam.n = 0; API.pon(...L[0]); YO.sitios = L; }
export function dejaBus() { MB.abordo = null; MB.rapido = false; if (MB.grupo) MB.grupo.visible = false; }
/* para el radar: las paradas de los dos sentidos */
export const paradas = () => (LIN ? LIN.flatMap(L => L.par.map(p => { en(L, p.s, A); return { n: p.n, x: A.x, y: A.y }; })) : []);
export const trazaBus = () => RUTA.map(r => r.P);
