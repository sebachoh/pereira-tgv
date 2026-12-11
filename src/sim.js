/* El tren: composición, física, piloto automático y la postura de cada coche sobre la vía. */
import { clamp } from './util.js';
import { T, at, lim as limAt, RAIL } from './track.js';

export const LT = 18.7, LP = 19, GAPC = .45, BOGF = 5.4, BOGR = -6.3, BOGE = 6.9, PIV = (LT + GAPC) / 2;
/* Rama articulada, como un TGV de verdad: cada motriz va sobre dos bogies propios y los ocho remolques comparten bogie bajo cada fuelle
   (los dos de los extremos llevan además uno propio junto a la motriz). `sup` son los dos apoyos de la caja sobre su eje x (adelante) y `mir` = −1
   si va vuelta: las dos mitades de la rama son simétricas. */
export const cars = []; { let o = LP / 2; cars.push({ power: true, len: LP, off: o, mir: 1, sup: [BOGF, BOGR] }); o += LP / 2;
  for (let k = 0; k < 8; k++) { o += GAPC + LT / 2; const fin = k === 0 || k === 7; cars.push({ power: false, len: LT, off: o, mir: k < 4 ? 1 : -1, k, fin, sup: [fin ? BOGE : PIV, -PIV] }); o += LT / 2; }
  o += GAPC + LP / 2; cars.push({ power: true, len: LP, off: o, mir: -1, sup: [BOGF, BOGR] }); }
/* los bogies, a tantos metros de la cabeza: 0 portador compartido · 1 motor · 2 portador de extremo */
export const bogies = []; for (const c of cars) { const u = x => c.off - c.mir * x; if (c.power) bogies.push({ off: u(BOGF), tipo: 1 }, { off: u(BOGR), tipo: 1 }); else { if (c.fin) bogies.push({ off: u(BOGE), tipo: 2 }); if (c.k < 7) bogies.push({ off: c.off + PIV, tipo: 0 }); } }
export const LEN = cars[cars.length - 1].off + LP / 2;
export const S = { s: 0, v: 0, dir: 1, thr: 0, brk: 0, emer: false, auto: !matchMedia('(prefers-reduced-motion: reduce)').matches, wait: 0, msg: '', over: false, skip: null, buffer: false, lim: 0, grade: 0, z: 0, kap: 0, next: null, atStation: null, acc: 0, odo: 0 };
const pa = {}, pb = {}, MASS = 440e3, FMAX = 330e3, PWR = 8.0e6;

function gradeUnder() { let g = 0; for (let k = 0; k < 5; k++) g += at(S.s - S.dir * LEN * k / 4, pa).grade; return g / 5 * S.dir; }
function limitAhead() { let l = 999; for (let k = 0; k <= 4; k++) l = Math.min(l, limAt((S.s - S.dir * LEN * k / 4) / 10)); return l; }
/* la velocidad que permite frenar a tiempo ante la siguiente restricción o parada, y la deceleración que eso pide ya */
function target() {
  const v = Math.abs(S.v), dec = .6; let vt = limitAhead() / 3.6, aff = 0;
  for (let d = 20; d < 1500; d += 20) { const sp = S.s + S.dir * d; if (sp < 2 || sp > T.len - 2) break; const l = limAt(sp / 10) / 3.6; vt = Math.min(vt, Math.sqrt(l * l + 2 * dec * d)); if (v > l) aff = Math.max(aff, (v * v - l * l) / (2 * d)); }
  let best = null; for (const st of T.ST) { if (st === S.skip) continue; const d = (st.s + S.dir * LEN / 2 - S.s) * S.dir; if (d > -12 && (!best || d < best.d)) best = { d, st }; }
  if (best) { vt = Math.min(vt, Math.sqrt(2 * dec * Math.max(0, best.d - 1.5)) + (best.d > 1.5 ? .5 : 0)); aff = Math.max(aff, v * v / (2 * Math.max(best.d - 1.2, .4))); }
  return { vt, next: best, aff };
}
export function step(dt, input) {
  if (S.skip && Math.abs(S.skip.s + S.dir * LEN / 2 - S.s) > 40) S.skip = null;
  const tg = target(); S.next = tg.next;
  if (input.thr || input.brk || input.emer) { S.auto = false; S.wait = 0; }
  const v = Math.abs(S.v), V = v * 3.6, lim = limitAhead(), g = gradeUnder();
  const res = (2.7 + .0336 * V + .000535 * V * V) * 1000, grav = MASS * 9.81 * g, Fav = Math.min(FMAX, PWR / Math.max(v, 2));
  S.lim = lim; S.grade = g; S.over = V > lim + 9;
  if (S.auto) {
    S.emer = false;
    if (S.wait > 0) {
      S.wait -= dt; S.thr = 0; S.brk = 1;
      if (S.wait <= 0) { const st = tg.next && tg.next.d < 15 ? tg.next.st : null, end = (S.dir > 0 && S.s > T.len - 400) || (S.dir < 0 && S.s < 400); if (end) reverse(); S.skip = st; }
    } else if (!tg.next && v < .1 && ((S.dir > 0 && S.s > T.len - 60) || (S.dir < 0 && S.s < 60))) reverse();
    else {
      const ades = clamp((tg.vt - v) * .6, -1, .7) - (tg.aff > .2 ? Math.min(tg.aff, 1.3) : 0), Fr = MASS * 1.04 * ades + grav + res;
      S.thr = Fr > 0 ? clamp(Fr / Fav, 0, 1) : 0; S.brk = Fr < 0 ? clamp(-Fr / (MASS * 1.05), 0, 1) : 0;
      if (tg.next && tg.next.d < 2.5 && v < .4) { S.v = 0; S.wait = 7; S.msg = tg.next.st.n; }
    }
  } else {
    S.thr = input.thr ? 1 : 0; S.brk = input.brk ? 1 : 0; S.emer = !!input.emer;
    if (S.over) { S.thr = 0; S.brk = Math.max(S.brk, .8); }   /* control de velocidad */
  }
  const F = S.thr * Fav, bk = (S.emer ? 1.7 : S.brk * 1.05) * MASS;
  let a = (F - grav) / (MASS * 1.04);
  if (S.thr === 0 && Math.abs(S.v) < .08) { S.v = 0; a = 0; }   /* parado y sin tracción: frenos puestos */
  else { let vn = S.v + a * dt; const drag = (res + bk) / (MASS * 1.04) * dt; vn = Math.abs(vn) <= drag ? 0 : vn - Math.sign(vn) * drag; if (vn < 0) vn = 0; S.acc = (vn - S.v) / Math.max(dt, 1e-4); S.v = vn; }
  S.s += S.dir * S.v * dt; S.odo += S.v * dt;
  const lo = S.dir > 0 ? LEN + 1 : 1, hi = S.dir > 0 ? T.len - 1 : T.len - LEN - 1; S.buffer = false; if (S.s < lo) { S.s = lo; S.v = 0; S.buffer = S.dir < 0; } if (S.s > hi) { S.s = hi; S.v = 0; S.buffer = S.dir > 0; }
  at(S.s, pa); S.z = pa.z; S.kap = pa.kap * S.dir;
  S.atStation = null; for (const st of T.ST) if (Math.abs(st.s + S.dir * LEN / 2 - S.s) < 30 && Math.abs(S.v) < .3) S.atStation = st;
}
export function reverse() { if (Math.abs(S.v) > .4) return false; S.s -= S.dir * LEN; S.dir = -S.dir; S.v = 0; S.wait = 0; S.skip = null; return true; }
export function place(st, dir) { S.dir = dir || 1; S.s = S.dir > 0 ? clamp(st.s + LEN / 2, LEN + 1, T.len - 1) : clamp(st.s - LEN / 2, 1, T.len - LEN - 1); S.v = 0; S.wait = 0; S.skip = null; }
/* postura de un coche: su origen (a la altura del carril), adelante, izquierda y arriba, con el peralte de la curva. Cada caja descansa en sus dos
   apoyos, así que en curva y en cambio de rasante gira como una de verdad, y dos remolques vecinos coinciden siempre en el bogie que comparten. */
const nueva = () => ({ cx: 0, cy: 0, cz: 0, fx: 0, fy: 1, fz: 0, lx: -1, ly: 0, lz: 0, ux: 0, uy: 0, uz: 1, roll: 0, sc: 0 });
export const poses = cars.map(nueva), bposes = bogies.map(nueva);
/* de los puntos pa (hacia la cabeza) y pb: t es la fracción del tramo pb → pa donde cae el origen */
function asienta(o, t) {
  let fx = pa.x - pb.x, fy = pa.y - pb.y, fz = pa.z - pb.z; const l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l;
  let lx = -fy, ly = fx; const ll = Math.hypot(lx, ly) || 1; lx /= ll; ly /= ll;
  const ux = -fz * ly, uy = fz * lx, uz = fx * ly - fy * lx, roll = clamp((pa.kap + pb.kap) / 2 * S.dir * 13, -.105, .105), cr = Math.cos(roll), sr = Math.sin(roll);
  o.cx = pb.x + (pa.x - pb.x) * t; o.cy = pb.y + (pa.y - pb.y) * t; o.cz = pb.z + (pa.z - pb.z) * t; o.fx = fx; o.fy = fy; o.fz = fz; o.roll = roll;
  o.lx = lx * cr - ux * sr; o.ly = ly * cr - uy * sr; o.lz = -uz * sr; o.ux = ux * cr + lx * sr; o.uy = uy * cr + ly * sr; o.uz = uz * cr;
}
export function updatePoses() {
  for (let k = 0; k < cars.length; k++) {
    const car = cars[k], ua = car.mir * car.sup[0], ub = car.mir * car.sup[1], u1 = Math.max(ua, ub), u2 = Math.min(ua, ub), sc = S.s - S.dir * car.off;
    at(sc + S.dir * u1, pa); at(sc + S.dir * u2, pb); asienta(poses[k], -u2 / (u1 - u2)); poses[k].sc = sc;
  }
  for (let k = 0; k < bogies.length; k++) { const sb = S.s - S.dir * bogies[k].off; at(sb + S.dir * 1.43, pa); at(sb - S.dir * 1.43, pb); asienta(bposes[k], .5); }   /* cada bogie sigue la vía por sus dos ejes */
}
export { RAIL };
