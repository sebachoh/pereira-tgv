/* Robar un carro e irse manejando, dentro de Mundo Libre. mundolibre.js pregunta en buscaCarro() si hay uno a mano, y mientras YO.modo es 'carro'
   llama a pasoCarro(dt), miraCarro() y teclaCarro(). El carro es un cuerpo con cuatro ruedas que tantean el piso y tres círculos que chocan contra
   la misma geometría con la que tropieza quien va a pie (colision.js). El tráfico de alrededor es de trafico.js. */
import * as THREE from 'three';
import * as SK from 'three/addons/utils/SkeletonUtils.js';
import { clamp, lerp, angDiff } from '../util.js';
import { W, CELL, gz, gzDraw, nearRoad } from '../world.js';
import { cars, poses } from '../sim.js';
import { G } from '../gfx/scene.js';
import { carroEn, quitar, modelo, rueda } from '../gfx/carros.js';
import { Snd } from '../ui/sound.js';
import { preparaCol, recoge, piso, pisoEn, listaEn, empuja, empujaCaja } from './colision.js';
import { MOTOS } from '../gfx/motos.js';
import { PER } from './persona.js';
import { montado, preparaJinete } from './jinete.js';
import { WMOD, alVolante } from './willys.js';
import { TRA, autosCerca, quitaAuto, golpea, coloca } from './trafico.js';

const VMAX = 36, ATRAS = 8, DIST = [6.4, 9.6, 0], DISTM = [4.3, 7, 0], GR = 9.8;
let YO = null, D = null, A = null, entra = 0, golpeT = 0, sacude = 0, prep = 0;
const pt = { x: 0, y: 0, z: 0 };
/* D: { YO, pon, accion, info, flash, mando, keys, tope } — lo que presta mundolibre.js */
const mod = c => c.willys ? WMOD : c.moto ? MOTOS[c.k] : modelo(c.k);
export function preparaCarro(d) { D = d; TRA.cae = c => { if (YO.on) echa(c); }; YO = d.YO; TRA.pito = c => Snd.pito(clamp(1 - Math.hypot(c.x - YO.x, c.y - YO.y) / 90, 0, 1), c.id); }

/* ───────── robar ───────── */
const nombre = c => { const m = mod(c); return c.taxi ? 'taxi ' + m.marca + ' ' + m.n : m.marca + ' ' + m.n; };
/* el carro más a mano, si está parado o casi: de los que circulan, de los abandonados o de los parqueados */
export function buscaCarro() {
  if (YO.aire) return false; let b = null, bd = 2.9; for (const q of autosCerca(YO.x, YO.y, 7)) { if (Math.abs(q.z - YO.z) > 1.2 || q.c.v > 2) continue; const dx = YO.x - q.x, dy = YO.y - q.y, d = Math.hypot(Math.max(0, Math.abs(dx * q.fx + dy * q.fy) - q.largo / 2), Math.max(0, Math.abs(-dx * q.fy + dy * q.fx) - q.ancho / 2)); if (d < bd) { bd = d; b = q.c; } }
  const p = carroEn(YO.x, YO.y, Math.min(bd, 1.1)); if (p && Math.abs(p.z - YO.z) < 1.2) { D.accion('Robar el carro', nombre(p) + ' · parqueado', () => sube(p, 'quieto')); return true; }
  if (!b) return false; const gente = !!b.e, ro = gente || b.parq; D.accion(b.moto ? (ro ? 'Robar la moto' : 'Subir a la moto') : gente ? 'Robar el carro' : 'Subir al carro', nombre(b) + (gente ? ' · el conductor se baja' : b.parq ? ' · parqueada' : ''), () => sube(b, gente ? 'trafico' : 'suelto')); return true;
}
function sube(c, de) {
  const m = mod(c), h = de === 'quieto' ? Math.atan2(c.dx, c.dy) : c.h;
  A = { willys: c.willys, casa: c.casa, moto: !!c.moto, casco: c.casco, ropa: c.ropa, lean: 0, k: c.k, col: c.col, taxi: c.taxi, pla: c.pla, L: m.L, W: m.W, H: m.H, eje: m.wf - m.wr, r: m.r, rod: c.rod || 0, vira: c.vira || 0, x: c.x, y: c.y, z: c.z, h, v: 0, vl: 0, giro: 0, vz: 0, aire: 0, edad: 0, pend: c.pend || 0, lado: c.lado || 0, m: new THREE.Matrix4(), parado: 0, freno: 1, gas: 0, n: nombre(c), id: c.id || 0 };
  if (de === 'quieto') quitar([c]); else quitaAuto(c); if (A.casa) A.casa.auto = A; TRA.mio = A; coloca(A);
  if (de === 'trafico') echa(A); entra = .42; YO.modo = 'carro'; YO.v = YO.vx = YO.vy = YO.vz = 0; YO.aire = false; YO.lado = 0; YO.cam.n = 0; YO.cam.quieta = 9; Snd.puerta(); D.rotulos(A.moto ? 'moto' : 'carro');
  YO.ax = YO.x; YO.ay = YO.y;
}
/* punto junto a la puerta: lado 1 izquierda, −1 derecha; av metros hacia delante del centro */
const junto = (c, lado, sep, av = .15) => [c.x + Math.sin(c.h) * av - Math.cos(c.h) * (c.W / 2 + sep) * lado, c.y + Math.cos(c.h) * av + Math.sin(c.h) * (c.W / 2 + sep) * lado];
export function bajaCarro(fuerza) {
  if (!A) return true; if (Math.abs(A.v) > 3 && !fuerza) { D.flash('Frena para bajarte'); return false; }
  recoge(A.x, A.y, 9); let b = null, bp = 1e9; for (const [l, av] of [[1, .15], [-1, .15], [1, -1.4], [-1, -1.4], [1, 1.6], [-1, 1.6]]) for (const s of [.42, .7]) { const q = junto(A, l, s, av), z = piso(q[0], q[1], A.z, .6); pt.x = q[0]; pt.y = q[1]; pt.z = z; empuja(pt, .3, 1.8, .48); for (const o of autosCerca(q[0], q[1], 6)) empujaCaja(pt, .3, o.x, o.y, o.fx, o.fy, o.largo / 2, o.ancho / 2); const e = Math.hypot(pt.x - q[0], pt.y - q[1]) * 5 + Math.abs(z - A.z) * 1.5 + (l < 0 ? .2 : 0) + Math.abs(av) * .1; if (e < bp) { bp = e; b = [q[0], q[1], z]; } }
  A.v = A.vl = 0; A.freno = 0; if (A.moto) { montado(null); if (!fuerza || fuerza === true) A.lado = -.15; A.giro = -.35; coloca(A); } TRA.sueltos.push(A); TRA.mio = null; const h = A.h; A = null; YO.modo = 'pie'; YO.cam.n = 0; D.pon(b[0], b[1], b[2] + .02, h); D.rotulos(false); Snd.motor(0, 0, false); Snd.puerta(); return true;
}
export function teclaCarro(c) {
  if (c === 'KeyE') bajaCarro(); else if (c === 'KeyC') YO.cam.n = (YO.cam.n + 1) % 3; else if (c === 'KeyB') Snd.pito(1, A ? A.k : 0);
  else if (c === 'KeyR' && A) { const r = nearRoad(A.x, A.y, 2, 60); if (r) { const s = r.ex * Math.sin(A.h) + r.ey * Math.cos(A.h) < 0 ? -1 : 1; A.x = r.px + r.ey * s * r.hw * .45; A.y = r.py - r.ex * s * r.hw * .45; A.h = Math.atan2(r.ex * s, r.ey * s); A.z = Math.max(gz(A.x, A.y), gzDraw(A.x, A.y)) + .6; A.v = A.vl = A.vz = 0; YO.cam.yaw = A.h; } }
}

/* ───────── manejar ───────── */
/* un golpe fuerte a uno parqueado lo saca de su sitio: deja de ser de la ciudad y queda suelto */
function arranca(o) { const c = carroEn(o.x, o.y, .5); if (!c) return null; quitar([c]); const m = modelo(c.k), n = { moto: false, k: c.k, col: c.col, taxi: c.taxi, pla: c.pla, L: m.L, W: m.W, H: m.H, x: c.x, y: c.y, z: c.z, h: Math.atan2(c.dx, c.dy), v: 0, pend: 0, lado: 0, m: new THREE.Matrix4(), gx: 0, gy: 0, freno: 0 }; TRA.sueltos.push(n); coloca(n); return n; }
const ruedas = [[1, 1], [1, -1], [-1, 1], [-1, -1]], Z4 = [0, 0, 0, 0];
/* al volante, acelerar y girar no se reparten la fuerza como al caminar */
const volante = () => { const m = D.mando(), a = YO.palanca; return Math.abs(a.x) + Math.abs(a.y) > .01 ? { x: Math.sign(m.x) * Math.max(0, Math.abs(m.x) - .12) / .88, y: Math.abs(m.y) < .2 ? 0 : m.y } : { x: Math.sign(m.x), y: Math.sign(m.y) }; };
export function pasoCarro(dt) {
  if (!A) { YO.modo = 'pie'; return; } const hx0 = Math.sin(A.h), hy0 = Math.cos(A.h); prep = preparaCol(A.x + hx0 * A.v * .75, A.y + hy0 * A.v * .75, 6, 42, 0); recoge(A.x, A.y, 9);
  A.edad += dt; if (entra > 0) entra -= dt; const m = entra > 0 ? { x: 0, y: 0 } : volante(), mano = entra <= 0 && D.keys.has('Space') || A.manoT > 0; if (A.manoT > 0) A.manoT -= dt;
  /* motor y frenos */
  let v = A.v; A.gas += ((m.y > .05 && v > -.3 ? m.y : 0) - A.gas) * (1 - Math.exp(-dt * 6)); const mt = A.moto, tope = mt ? 31 : VMAX * (.9 + .1 * modelo(A.k).L / 4.2); let fren = 0;
  if (m.y > .05) { if (v < -.3) { v = Math.min(0, v + 9 * dt); fren = 1; } else v += (mt ? 6.2 : 5.4) * m.y * Math.max(0, 1 - Math.pow(Math.max(0, v) / tope, 1.6)) * dt; } else if (m.y < -.05) { if (v > .3) { v = Math.max(0, v + 10 * m.y * dt); fren = 1; } else v = Math.max(mt ? -1.6 : -ATRAS, v + (mt ? 2.5 : 4) * m.y * dt); }
  if (mano) { v -= Math.sign(v) * Math.min(Math.abs(v), 6.5 * dt); fren = 1; }
  v -= Math.sign(v) * Math.min(Math.abs(v), (.35 + (Math.abs(m.y) < .05 ? .9 : 0) + v * v * .0011) * dt); if (!A.aire && (Math.abs(v) > .4 || Math.abs(m.y) > .05)) v -= GR * Math.sin(A.pend) * .45 * dt; else if (Math.abs(m.y) < .05 && Math.abs(v) < .4) v = 0; if (Math.abs(v) < .3 && Math.abs(m.y) < .05) fren = 1; A.freno += (fren - A.freno) * (1 - Math.exp(-dt * 10));
  /* dirección: de lado no se agarra más de lo que dan las llantas, y a fondo el volante pide justo eso, así que gira todo lo que puede a cualquier velocidad */
  const va = Math.max(3, Math.abs(v)), lim = Math.min(mt ? 2.1 : 1.9, (mano && !mt ? 18 : mt ? 12.5 : 14) / va), gm = Math.min(mt ? .62 : .75, Math.atan(lim * A.eje / va) * 1.05), q = m.x * gm, dg = dt * Math.max(gm, Math.abs(A.giro)) / (Math.abs(q) < Math.abs(A.giro) || q * A.giro < 0 ? .13 : .22); A.giro += clamp(q - A.giro, -dg, dg); let w = v * Math.tan(A.giro) / A.eje; w = clamp(w * (mano && !mt && Math.abs(v) > 5 ? 1.7 : 1), -lim, lim); if (A.aire) w *= .15;
  /* la velocidad no gira con el carro: lo que sobra de lado se va perdiendo, y con el freno de mano, despacio */
  const dh = w * dt, vl = A.vl; A.h += dh; { const c = Math.cos(dh), s = Math.sin(dh), f = v * c + vl * s, l = -v * s + vl * c, ag = A.aire ? 0 : mano ? (mt ? 4 : 1.5) : mt ? 14 : 11, l2 = l * Math.exp(-dt * ag); v = f + Math.sign(f) * (Math.abs(l) - Math.abs(l2)) * .75; A.vl = l2; }
  const hx = Math.sin(A.h), hy = Math.cos(A.h), n = Math.max(1, Math.ceil(Math.hypot(v, A.vl) * dt / .28)), h = dt / n, listo = listaEn(A.x, A.y) && listaEn(A.x + hx * 4 * Math.sign(v || 1), A.y + hy * 4 * Math.sign(v || 1)); if (!listo) v = clamp(v, -6, 16);
  let vx = hx * v + hy * A.vl, vy = hy * v - hx * A.vl, choque = 0; const zi = A.z;
  for (let i = 0; i < n; i++) {
    A.x = clamp(A.x + vx * h, -10230, W.lx * CELL - 30); A.y = clamp(A.y + vy * h, A.y < -1000 ? -3220 : 30, A.y < -1000 ? -2060 : W.ly * CELL - 30); if (A.y < -1000) A.x = clamp(A.x, 11640, 12800);
    if (listo) for (const a of mt ? [.66, -.62] : [A.L / 2 - A.W / 2, -(A.L / 2 - A.W / 2), 0]) {
      const cx = pt.x = A.x + Math.sin(A.h) * a, cy = pt.y = A.y + Math.cos(A.h) * a, r = mt ? .3 : A.W / 2 - .02; pt.z = A.z + Math.sin(A.pend) * a; empuja(pt, r, mt ? 1.6 : 1.9 * r + .5, .4); let ex = pt.x - cx, ey = pt.y - cy; const topa = (e, f, otro) => { const l = Math.hypot(e, f); if (l < 1e-4) return; const nx = e / l, ny = f / l; A.x += e; A.y += f; A.h += clamp((Math.cos(A.h) * e - Math.sin(A.h) * f) * a / (a * a + 1.6) * .8, -.06, .06); const vn = vx * nx + vy * ny; if (vn < 0) { const k = otro && !mt ? .62 : 1.12; vx -= nx * vn * k; vy -= ny * vn * k; const ro = otro ? 1 : .985; vx *= ro; vy *= ro; if (-vn > choque) choque = -vn; if (otro) { const c = otro.largo ? -vn > 2.2 ? arranca(otro) : null : otro; if (c) golpea(c, nx * vn * .62, ny * vn * .62); } } };
      topa(ex, ey);
      const caja = (o, otro) => { if (A.z > o.z + o.alto || o.z > A.z + A.H) return; pt.x = A.x + Math.sin(A.h) * a; pt.y = A.y + Math.cos(A.h) * a; const px = pt.x, py = pt.y; if (empujaCaja(pt, r, o.x, o.y, o.fx, o.fy, o.largo / 2, o.ancho / 2)) topa(pt.x - px, pt.y - py, otro); };
      if (W.carrosCerca) for (const o of W.carrosCerca(A.x, A.y, 8)) caja(o, o); for (const o of autosCerca(A.x, A.y, 8)) caja(o, o.c); if (W.busesCerca) for (const o of W.busesCerca(A.x, A.y, 16, true)) caja(o);
      for (let k = 0; k < cars.length; k++) { const c = poses[k]; if (Math.abs(c.cx - A.x) > 16 || Math.abs(c.cy - A.y) > 16) continue; const l = Math.hypot(c.fx, c.fy) || 1; caja({ x: c.cx, y: c.cy, z: c.cz, alto: 4, fx: c.fx / l, fy: c.fy / l, largo: cars[k].len + .6, ancho: 2.94 }); } } }
  { const X = Math.sin(A.h), Y = Math.cos(A.h); v = vx * X + vy * Y; A.vl = vx * Y - vy * X; }
  golpeT -= dt; if (choque > 1.6 && golpeT <= 0) { golpeT = .25; Snd.choque(clamp(choque / 14, .15, 1)); sacude = Math.min(1, choque / 12); } sacude *= Math.exp(-dt * 5);
  if (mt && choque > 7.5) return tumba(vx, vy, choque);
  /* las cuatro ruedas tantean el piso */
  const X = Math.sin(A.h), Y = Math.cos(A.h), b = A.eje / 2, t = mt ? .12 : A.W * .42; if (!listo) { A.z += v * Math.sin(A.pend) * dt; const g = pisoEn(A.x, A.y, A.z, 1); if (g !== null && Math.abs(g - A.z) < 1.5) A.z = g; }
  else { ruedas.forEach(([a, l], i) => { const zr = A.z + Math.sin(A.pend) * a * b; Z4[i] = piso(A.x + X * a * b - Y * l * t, A.y + Y * a * b + X * l * t, zr, .44); if (Z4[i] < A.z - 1.6) Z4[i] = A.z - 1.6; });
    const za = (Z4[0] + Z4[1]) / 2, zb = (Z4[2] + Z4[3]) / 2, zl = (Z4[0] + Z4[2]) / 2, zd = (Z4[1] + Z4[3]) / 2, g = (za + zb) / 2; A.vz -= GR * dt; const z = A.z + A.vz * dt;
    if (z > g + (A.aire ? 0 : .16)) { A.z = z; A.aire = (A.aire || 0) + dt; A.pend += (-.12 - A.pend) * dt * .8; }
    else { if (A.aire > .22 && A.vz < -2.5) { Snd.choque(clamp(-A.vz / 14, .1, .7)); sacude = Math.min(1, -A.vz / 9); } A.aire = 0; const k = 1 - Math.exp(-dt * 16); A.z += (g - A.z) * (g > A.z ? Math.max(k, 1 - .12 / Math.max(.12, g - A.z)) : k); A.pend += (clamp(Math.atan2(za - zb, 2 * b), -.6, .6) - A.pend) * k; if (!mt) A.lado += (clamp(Math.atan2(zl - zd, 2 * t), -.5, .5) + clamp(w * v * .0045, -.05, .05) - A.lado) * k; A.vz = clamp(v * Math.sin(A.pend), -9, 9); } }
  if (A.z < Math.min(gz(A.x, A.y), gzDraw(A.x, A.y)) - 40) teclaCarro('KeyR');
  if (mt) { A.lado += (clamp(Math.atan(w * v / GR) * 1.05, -.85, .85) + (Math.abs(v) < .6 ? -.05 : 0) - A.lado) * (1 - Math.exp(-dt * 6.5)); }
  A.v = v; A.parado = Math.abs(v) < .4 ? A.parado + dt : 0; rueda(A, mano && !mt && Math.abs(v) < 6 ? 0 : v, A.r, dt); { const f = clamp(A.giro / gm, -1, 1) * lerp(.6, .22, clamp(Math.abs(v) / 22, 0, 1)); A.vira += (f - A.vira) * (1 - Math.exp(-dt * 18)); } coloca(A); if (mt) montado(A); else if (A.willys) alVolante(A, dt);
  YO.x = A.x; YO.y = A.y; YO.z = YO.zv = A.z; YO.h = A.h; YO.v = Math.abs(v); YO.vx = X * v; YO.vy = Y * v; Snd.motor(Math.abs(v), A.gas, true, mt ? 1.75 : 1);
  if (entra <= 0 && Math.abs(v) < 2.2 && Math.abs(m.y) < .05) D.accion(mt ? 'Bajarte de la moto' : 'Bajarte del carro', A.n, () => bajaCarro()); D.info(A.n + ' · ' + Math.round(Math.abs(v) * 3.6) + ' km/h' + (v < -.4 ? ' · reversa' : ''));
}
/* un golpe seco en moto: la moto queda tirada y uno sale por el aire */
function tumba(vx, vy, k) {
  const h = A.h, x = A.x, y = A.y, z = A.z, B = A; Snd.choque(1); bajaCarro('caida'); B.lado = Math.random() < .5 ? 1.2 : -1.2; B.v = 0; B.gx = vx * .5; B.gy = vy * .5; coloca(B); D.pon(x, y, z + .85, h); const f = Math.min(5, k * .3); YO.vx = Math.sin(h) * f * .4 + vx * .4; YO.vy = Math.cos(h) * f * .4 + vy * .4; YO.vz = 2.6; YO.aire = true; YO.caida = 0; YO.salto = -1; D.flash('¡Te caíste de la moto!');
}
export function movimientoSueltos(dt) { if (PER.ready) preparaJinete(); for (const c of TRA.sueltos) { if (!c.gx && !c.gy) continue; c.x += c.gx * dt; c.y += c.gy * dt; if (A && Math.hypot(c.x - A.x, c.y - A.y) < 7) { pt.x = c.x; pt.y = c.y; pt.z = c.z; empuja(pt, c.W / 2, 1.9, .5); c.x = pt.x; c.y = pt.y; } const k = Math.exp(-dt * 1.7); c.gx *= k; c.gy *= k; if (Math.hypot(c.gx, c.gy) < .05) c.gx = c.gy = 0; const g = pisoEn(c.x, c.y, c.z, .5); if (g !== null) c.z = g; coloca(c); } mueveConductor(dt); }
export const cierraCarro = () => { if (A) bajaCarro(true); Snd.motor(0, 0, false); if (CO) CO.g.visible = false; };

/* ───────── cámara ───────── */
export function miraCarro(dt, pos, tgt, up, cam) {
  const C = YO.cam, k = D.keys; if (!A) return 58; const dist = (A.moto ? DISTM : DIST)[C.n % 3], prim = dist === 0, r = dt * 1.7; C.quieta += dt; if (k.has('KeyQ')) { C.yaw -= r; C.quieta = 0; } if (k.has('KeyX')) { C.yaw += r; C.quieta = 0; }
  if (C.quieta > .9 && (Math.abs(A.v) > .8 || prim || A.edad < 1.5)) { const atras = A.v < -1.2 && !prim ? Math.PI : 0, e = 1 - Math.exp(-dt * (prim ? 14 : 3.8)); C.yaw += angDiff(A.h + atras, C.yaw) * e; C.pitch += ((prim ? A.pend * .8 - .03 : -.17 + A.pend * .6) - C.pitch) * e; }
  C.pitch = clamp(C.pitch, -1.2, .5); const cp = Math.cos(C.pitch), fx = Math.sin(C.yaw) * cp, fy = Math.cos(C.yaw) * cp, fz = Math.sin(C.pitch); let x = A.x, y = A.y, z = A.z + 1.35;
  if (prim && A.moto) { const l = Math.sin(A.lado) * 1.6; x += Math.sin(A.h) * -.02 + Math.cos(A.h) * l; y += Math.cos(A.h) * -.02 - Math.sin(A.h) * l; z = A.z + 1.62 * Math.cos(A.lado); C.d = 0; }
  else if (prim) { const a = .55; x += Math.sin(A.h) * a; y += Math.cos(A.h) * a; z = A.z + A.H * .5 + .62 + Math.sin(A.pend) * a; C.d = 0; }
  else { const d = Math.max(2.4, Math.min(dist, D.tope(x, y, z, -fx, -fy, -fz, dist + .4) - .3)); C.d = d < C.d ? lerp(C.d, d, 1 - Math.exp(-dt * 20)) : lerp(C.d, d, 1 - Math.exp(-dt * 3.5)); if (dt === 0) C.d = d; }
  if (entra > 0 && YO.ax !== undefined) { const f = clamp(entra / .42, 0, 1); x = lerp(x, YO.ax, f * f); y = lerp(y, YO.ay, f * f); }
  const s = sacude * .09; let X = x - fx * C.d + (Math.random() - .5) * s, Y = y - fy * C.d + (Math.random() - .5) * s, Z = z - fz * C.d + (Math.random() - .5) * s; if (!prim) { const g = gzDraw(X, Y); if (A.z > gzDraw(A.x, A.y) - 1) Z = Math.max(Z, g + .35); }
  PER.group.visible = (A.moto || A.willys) && !prim; A.capo = prim; pos.set(X, Z, -Y); tgt.set(X + fx * 20, Z + fz * 20, -(Y + fy * 20)); { const l = A.moto ? A.lado * (prim ? .55 : .14) : 0; up.set(Math.cos(C.yaw) * Math.sin(l), Math.cos(l), Math.sin(C.yaw) * Math.sin(l)); } cam.x = X; cam.y = Y; cam.z = Z; cam.yaw = C.yaw;
  C.fov += ((prim ? 70 : 58) + clamp(Math.abs(A.v) * .5, 0, 15) - C.fov) * (1 - Math.exp(-dt * 4)); const c = G.camera, nr = prim ? .2 : .35; if (c.near !== nr) { c.near = nr; c.updateProjectionMatrix(); } return C.fov;
}

/* ───────── el conductor al que se le roba el carro: sale por su puerta y echa a correr ───────── */
let CO = null; const ROPA = [[1.5, 2.3, 3.8], [3.6, 1.7, 1.4], [1.6, 2.9, 1.7], [3.4, 3.2, 2.6]];
function echa(c) {
  if (!PER.ready) return; if (!CO) { const o = SK.clone(PER.modelo), g = new THREE.Group(); g.name = 'persona'; g.add(o); const mats = []; { const q = o.getObjectByName('cucurucho-lucerna'); if (q) q.removeFromParent(); } o.traverse(m => { if (!m.isMesh) return; const f = t => { const q = t.clone(); q.onBeforeCompile = t.onBeforeCompile; q.customProgramCacheKey = t.customProgramCacheKey; if (t.name === 'ropa') mats.push(q); return q; }; m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material); m.frustumCulled = false; m.castShadow = true; });
    o.traverse(b => { if (b.isBone && PER.cabeza && b.name === PER.cabeza.name) b.scale.setScalar(1); }); o.rotation.z = 0; const mix = new THREE.AnimationMixer(o), acc = {}; for (const n of ['quieto', 'corre']) { const a = mix.clipAction(PER.A[n].getClip()); a.play(); a.setEffectiveWeight(n === 'corre' ? 0 : 1); acc[n] = a; } G.scene.add(g); CO = { g, mix, acc, mats, t: 99, x: 0, y: 0, z: 0, h: 0 }; }
  /* por la puerta del conductor, o por la otra si ahí está quien roba */
  const a = junto(c, 1, .5), b = junto(c, -1, .5), l = Math.hypot(a[0] - YO.x, a[1] - YO.y) > .9 ? 1 : -1, p = l > 0 ? a : b; CO.x = p[0]; CO.y = p[1]; CO.z = c.z; CO.t = 0; CO.h = c.h - l * Math.PI / 2; CO.lado = l; CO.ch = c.h; for (const m of CO.mats) m.color.setRGB(...ROPA[c.id % ROPA.length]); CO.g.visible = true;
}
function mueveConductor(dt) {
  if (!CO || !CO.g.visible) return; CO.t += dt; const t = CO.t, f = clamp((t - .7) / .5, 0, 1); if (t > 14 || Math.hypot(CO.x - G.camera.position.x, CO.y + G.camera.position.z) > 90) { CO.g.visible = false; return; }
  /* primero se aparta hacia el andén y luego huye calle atrás */
  const meta = t < 1.5 ? CO.ch - CO.lado * Math.PI / 2 : CO.ch + Math.PI + CO.lado * .06; CO.h += angDiff(meta, CO.h) * (1 - Math.exp(-dt * 6)); const v = f * 4.6, nx = CO.x + Math.sin(CO.h) * v * dt, ny = CO.y + Math.cos(CO.h) * v * dt, alto = pisoEn(nx + Math.sin(CO.h) * .5, ny + Math.cos(CO.h) * .5, CO.z, 2.2);
  if (alto === null || alto - CO.z < .55) { CO.x = nx; CO.y = ny; } else CO.h += CO.lado * dt * 5; const z = pisoEn(CO.x, CO.y, CO.z, .5); if (z !== null && z > CO.z - 3) CO.z += (z - CO.z) * (1 - Math.exp(-dt * 14));
  CO.acc.corre.setEffectiveWeight(f); CO.acc.quieto.setEffectiveWeight(1 - f); CO.acc.corre.timeScale = .8; CO.mix.update(dt); CO.g.position.set(CO.x, CO.z, -CO.y); CO.g.rotation.set(0, Math.PI - CO.h, 0);
}
