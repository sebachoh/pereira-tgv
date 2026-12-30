/* La entrada del juego: desde lo alto, con Pereira y sus montañas delante, la cámara baja hasta la persona, que espera en el Parque Olaya Herrera.
   Cualquier tecla o toque la acorta. Con ?entrada=no se empieza directamente en el parque. */
import { $, clamp, lerp } from '../util.js';
import { gz } from '../world.js';
import { YO, entraYo } from './mundolibre.js';

const DUR = 11.5; export const ENT = { on: false, t: 0, prisa: 1 };
/* por dónde pasa: metros hacia delante y a la derecha de la persona, y altura sobre ella; y hacia dónde mira. El último tramo rodea por la izquierda el árbol que hay detrás y acaba en la cámara de siempre */
const RUTA = [[-1050, -520, 330, 420, 60, 0], [-640, -210, 215, 200, 40, 0], [-310, -70, 118, 60, 10, 0], [-115, -42, 52, 12, 2, 0], [-33, -25, 21, 1, 0, 0], [-7.5, -12.5, 7, 0, 0, .2]];
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/* se llama al acabar de cargar, todavía con el letrero puesto */
export async function entrada() {
  const carga = $('#loading'), fuera = () => { if (carga.hidden) return; carga.classList.add('sale'); setTimeout(() => { carga.hidden = true; const v = $('#cine'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } }, 1550);   /* y se suelta el vídeo: ya no gasta */
  };
  let q = 'si'; try { q = new URLSearchParams(location.search).get('entrada') || 'si'; } catch (_) { /* sin dirección */ }
  const vuela = q !== 'no' && !matchMedia('(prefers-reduced-motion: reduce)').matches; if (vuela) document.body.classList.add('entrada');
  try { await entraYo(); } catch (e) { console.error(e); } if (!YO.on) { document.body.classList.remove('entrada'); fuera(); return; }
  const t0 = performance.now(); while ((YO.espera || $('#yoFundido').classList.contains('on')) && performance.now() - t0 < 15000) await new Promise(r => setTimeout(r, 60));
  if (vuela && YO.on) { Object.assign(ENT, { on: true, t: 0, prisa: 1 }); const s = document.createElement('div'); s.id = 'entSalta'; s.textContent = matchMedia('(pointer:coarse)').matches ? 'Toca para saltar la entrada' : 'Pulsa una tecla para saltar la entrada'; $('#stage').appendChild(s); } else document.body.classList.remove('entrada'); fuera();
}
/* devuelve true si la entrada estaba en marcha: la tecla o el toque se gastan en acortarla */
export function saltaEntrada() { if (!ENT.on) return document.body.classList.contains('entrada'); ENT.prisa = 9; return true; }
function acaba() { ENT.on = false; document.body.classList.remove('entrada'); const s = $('#entSalta'); if (s) s.remove(); }

/* recibe la cámara de la persona ya puesta en pos y tgt y la cambia por la del vuelo; devuelve el ángulo de visión */
export function miraEntrada(dt, pos, tgt, cam, fov) {
  if (!YO.on || YO.modo !== 'pie') { acaba(); return fov; }
  ENT.t += dt * ENT.prisa; const f = clamp(ENT.t / DUR, 0, 1); if (f >= 1) { acaba(); return fov; }
  /* arranca y llega despacio */
  const e = f < .12 ? f * f / .24 : f - .06, g = clamp(e / .94, 0, 1), u = g < .8 ? g / .9 : .8889 + (1 - Math.pow(1 - (g - .8) / .2, 2)) * .1111, h = YO.cam.yaw, sx = Math.sin(h), cx = Math.cos(h), n = RUTA.length, k = u * n, i = Math.min(n - 1, Math.floor(k)), t = k - i;
  const fx = pos.x - YO.dx, fy = -pos.z - YO.dy, F = [fx * sx + fy * cx, fx * cx - fy * sx, pos.y - YO.dz], tx = tgt.x - YO.dx, ty = -tgt.z - YO.dy, M = [tx * sx + ty * cx, tx * cx - ty * sx, tgt.y - YO.dz], p = j => (j >= n ? F : RUTA[Math.max(0, j)].slice(0, 3)), q = j => (j >= n ? M : [RUTA[Math.max(0, j)][3], RUTA[Math.max(0, j)][4], RUTA[Math.max(0, j)][5] + 1]), c = [0, 0, 0], o = [0, 0, 0];
  for (let a = 0; a < 3; a++) { c[a] = cr(p(i - 1)[a], p(i)[a], p(i + 1)[a], p(i + 2)[a], t); const s = t * t * (3 - 2 * t); o[a] = lerp(q(i)[a], q(i + 1)[a], s); }
  const x = YO.dx + sx * c[0] + cx * c[1], y = YO.dy + cx * c[0] - sx * c[1], z = Math.max(YO.dz + c[2], gz(x, y) + 1.4); pos.set(x, z, -y); tgt.set(YO.dx + sx * o[0] + cx * o[1], YO.dz + o[2], -(YO.dy + cx * o[0] - sx * o[1])); cam.x = x; cam.y = y; cam.z = z; cam.yaw = Math.atan2(tgt.x - x, -tgt.z - y);
  return lerp(48, fov, clamp(u * 1.1 - .1, 0, 1));
}
