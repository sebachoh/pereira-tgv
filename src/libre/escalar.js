/* Escalar en Mundo Libre. Al saltar contra algo que se alcanza —un muro, un quiosco, un camión, el borde de una terraza— la persona se agarra.
   Lo bajo (hasta 1,25 m) se trepa de una vez; de lo alto se queda colgada: hacia delante o saltando sube, hacia atrás se suelta, de lado se corre
   por el borde. No hay lista de sitios: el borde se busca en la misma geometría con que se choca (colision.js), y solo vale si arriba se cabe.
   Los movimientos no vienen en el modelo: brazos y piernas se doblan aquí, por cinemática inversa, hasta el borde de verdad. */
import * as THREE from 'three';
import { clamp, lerp, angDiff } from '../util.js';
import { piso, empuja, techo, rayo } from './colision.js';
import { PER } from './persona.js';

const ALTO = 1.8, BAJO = 1.25, CUELGA = 1.9, PARED = .4, R = .3, suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const pt = { x: 0, y: 0, z: 0 };

/* el borde que hay delante de (x, y, z) hacia el rumbo h, entre min y max por encima de los pies; null si no hay o no se puede subir */
export function borde(x, y, z, h, min, max, lejos = .85) {
  const ux = Math.sin(h), uy = Math.cos(h); let g0 = piso(x, y, z, .48), hz = null;
  for (let d = .22; d <= lejos + .12; d += .045) { const g = piso(x + ux * d, y + uy * d, z, max); if (g > z + min && g - g0 > .38) { hz = [d, g]; break; } g0 = g; }
  if (!hz) return null; const zb = hz[1], zr = zb - .09, rx = uy, ry = -ux;
  /* la pared de debajo del borde: a qué distancia está y hacia dónde mira */
  const c = rayo(x, y, zr, ux, uy, 0, lejos + .3), l = rayo(x - rx * .2, y - ry * .2, zr, ux, uy, 0, lejos + .5), r = rayo(x + rx * .2, y + ry * .2, zr, ux, uy, 0, lejos + .5); let hh = h, D = Math.min(hz[0], c);
  if (l < lejos + .45 && r < lejos + .45) { const a = Math.atan2(l - r, .4); if (Math.abs(a) > 1.05) return null; hh = h + a; const q = rayo(x, y, zr, Math.sin(hh), Math.cos(hh), 0, lejos + .3); if (q < lejos + .28) D = q; }
  if (D > lejos) return null; return cabe(x + Math.sin(hh) * D, y + Math.cos(hh) * D, zb, hh, x, y, z);
}
/* con el borde en (ex, ey, hz): ¿hay por dónde subir y dónde quedar de pie? */
function cabe(ex, ey, hz, h, x, y, z) {
  const ux = Math.sin(h), uy = Math.cos(h), cab = z + ALTO - .1; if (hz + .3 > cab && techo(x, y, cab, hz + .3 - cab)) return null;
  for (const o of [.34, .12, .05]) { const qx = ex + ux * o, qy = ey + uy * o, g = piso(qx, qy, hz, .22); if (Math.abs(g - hz) > .24) continue; if (techo(qx, qy, g + .3, ALTO - .25)) return null; pt.x = qx; pt.y = qy; pt.z = g; empuja(pt, R, ALTO, .48); if (Math.hypot(pt.x - qx, pt.y - qy) > .22) continue;
    /* que no haya una reja o un vidrio de por medio */
    if ([.35, .8, 1.35].some(k => rayo(ex - ux * PARED, ey - uy * PARED, hz + k, ux, uy, 0, PARED + o + .12) < PARED + o + .1)) continue; return { ex, ey, hz, h, ux, uy, qx: pt.x, qy: pt.y, qz: g }; }
  return null;
}

/* ───────── el gesto ───────── */
export const ESC = { b: null, f: '', t: 0, u: 0, dur: 1, x0: 0, y0: 0, z0: 0, h0: 0, descanso: 0, vaiven: 0, w: 0 };
/* si se puede, empieza a escalar y devuelve true. suelo: se está de pie (y se acaba de pedir el salto) */
export function intenta(YO, h, suelo) {
  if (ESC.descanso > 0) return false; const b = suelo ? borde(YO.x, YO.y, YO.z, h, .5, BAJO, .95) : borde(YO.x, YO.y, YO.z, h, .35, CUELGA + .2, .7); if (!b) return false;
  Object.assign(ESC, { b, t: 0, u: 0, x0: YO.x, y0: YO.y, z0: YO.z, h0: YO.h, vaiven: Math.min(1, YO.v / 5) }); const alto = b.hz - YO.z; ESC.f = alto > BAJO ? 'agarra' : 'sube'; ESC.dur = lerp(.62, .95, clamp((alto - .4) / .85, 0, 1)); YO.vx = YO.vy = YO.vz = YO.v = 0; YO.aire = false; YO.salto = -1; YO.lado = 0; YO.ocio = 0; return true;
}
const cuerpo = b => [b.ex - b.ux * PARED, b.ey - b.uy * PARED, b.hz - CUELGA];
/* un paso. m = { x, y } en planta, lo que se pide con las teclas; salta = se pidió saltar. Devuelve '' o, al acabar, 'arriba' o 'suelta' */
export function pasoEscala(YO, dt, m, salta) {
  const E = ESC, b = E.b, C = cuerpo(b), ad = m.x * b.ux + m.y * b.uy, la = m.x * b.uy - m.y * b.ux; E.t += dt; YO.h = E.h0 + angDiff(b.h, E.h0) * suave(E.t / .16);
  if (E.f === 'agarra') { const f = suave(E.t / .16); YO.x = lerp(E.x0, C[0], f); YO.y = lerp(E.y0, C[1], f); YO.z = lerp(E.z0, C[2], f); if (E.t >= .16) { E.f = 'cuelga'; E.t = 0; E.h0 = b.h; } return ''; }
  if (E.f === 'cuelga') {
    E.vaiven *= Math.exp(-dt * 1.6); YO.h = b.h; E.la = 0;
    if (Math.abs(la) > .4 && Math.abs(ad) < .75) { const p = Math.sign(la) * dt * .8, nx = b.ex + b.uy * p, ny = b.ey - b.ux * p, s = Math.sign(la) * .3; if (Math.abs(piso(nx + b.uy * s + b.ux * .1, ny - b.ux * s + b.uy * .1, b.hz, .2) - b.hz) < .12) { const q = cabe(nx, ny, b.hz, b.h, C[0], C[1], C[2]); if (q && rayo(C[0], C[1], b.hz - .5, b.uy * Math.sign(la), -b.ux * Math.sign(la), 0, .5) > .42) { E.b = q; E.la = Math.sign(la); E.fase = (E.fase || 0) + dt * 5; } } }
    const D = cuerpo(E.b); YO.x = D[0]; YO.y = D[1]; YO.z = D[2];
    if (ad < -.5 && E.t > .25) { E.descanso = .7; E.b = null; YO.x -= b.ux * .06; YO.y -= b.uy * .06; return 'suelta'; }
    if ((ad > .5 && E.t > .3) || (salta && E.t > .12)) { E.f = 'sube'; E.t = 0; E.x0 = YO.x; E.y0 = YO.y; E.z0 = YO.z; E.h0 = b.h; E.dur = 1.25; } return '';
  }
  const u = E.u = Math.min(1, E.t / E.dur), za = suave(u / .74), xa = suave((u - .46) / .54), qa = suave(u / .3); YO.z = lerp(E.z0, b.qz, za); YO.x = lerp(lerp(E.x0, C[0], qa), b.qx, xa); YO.y = lerp(lerp(E.y0, C[1], qa), b.qy, xa);
  if (u < 1) return ''; YO.x = b.qx; YO.y = b.qy; YO.z = b.qz; E.b = null; E.descanso = .15; return 'arriba';
}

/* ───────── la postura ───────── */
export const HU = {}; const v = Array.from({ length: 9 }, () => new THREE.Vector3()), q = Array.from({ length: 5 }, () => new THREE.Quaternion());
export function huesos() { if (HU.listo) return HU.ok; HU.listo = true; PER.modelo.traverse(o => { if (o.isBone) HU[o.name.replace(/^Bip01[ _]?/, '').replace(/[ _]/g, '')] = o; }); return HU.ok = !!(HU.LUpperArm && HU.LForearm && HU.LHand && HU.LThigh && HU.LCalf && HU.LFoot && HU.Spine1); }
/* gira el hueso A para que el punto P, que cuelga de él, mire hacia D; w, cuánto */
function apunta(A, P, D, w) { A.getWorldPosition(v[0]); v[1].copy(P).sub(v[0]).normalize(); v[2].copy(D).sub(v[0]).normalize(); q[0].setFromUnitVectors(v[1], v[2]); A.getWorldQuaternion(q[1]); A.parent.getWorldQuaternion(q[2]).invert(); q[3].copy(q[2]).multiply(q[0]).multiply(q[1]); A.quaternion.slerp(q[3], w); A.updateWorldMatrix(false, true); }
/* dobla la extremidad A–B–C para que C llegue a T con la articulación hacia `polo` */
export function dobla(A, B, C, T, polo, w) {
  if (w < .01) return; const a = A.getWorldPosition(v[3]), b = B.getWorldPosition(v[4]), c = C.getWorldPosition(v[5]), l1 = a.distanceTo(b), l2 = b.distanceTo(c), n = v[6].copy(T).sub(a), d = clamp(n.length(), Math.abs(l1 - l2) + .02, l1 + l2 - .004); n.normalize();
  const p = v[7].copy(polo).addScaledVector(n, -polo.dot(n)).normalize(), co = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), codo = v[8].copy(a).addScaledVector(n, l1 * co).addScaledVector(p, l1 * Math.sqrt(1 - co * co)); apunta(A, b, codo, w); apunta(B, C.getWorldPosition(v[5]), T, w);
}
/* inclina un hueso de la espalda hacia delante */
function inclina(B, a, ux, uy) { v[0].set(uy, 0, ux); q[0].setFromAxisAngle(v[0], -a); B.getWorldQuaternion(q[1]); B.parent.getWorldQuaternion(q[2]).invert(); B.quaternion.copy(q[2].multiply(q[0]).multiply(q[1])); B.updateWorldMatrix(false, true); }
const T = new THREE.Vector3(), PO = new THREE.Vector3(), W = new THREE.Vector3();
/* el mezclador solo reescribe los huesos que cambian: antes de cada cuadro se devuelven como estaban, para que la postura no se acumule */
const TOCA = ['Spine', 'Spine1', 'Head', ...['L', 'R'].flatMap(l => ['UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot'].map(n => l + n))], ANTES = new Map();
export const guarda = ns => { for (const n of ns) if (HU[n] && !ANTES.has(HU[n])) ANTES.set(HU[n], HU[n].quaternion.clone()); };   /* quien dobla huesos por su cuenta los apunta aquí primero */
export function limpiaEscala() { for (const [o, k] of ANTES) o.quaternion.copy(k); ANTES.clear(); }
/* qué movimientos del modelo van debajo de la postura */
export const mezclaEscala = () => { const E = ESC, k = E.f === 'sube' ? suave((E.u - .52) / .3) : 0; return { quieto: 1 - k, aterriza: k, t: .1 }; };
export function posaEscala(dt) {
  const E = ESC, b = E.b; if (!b || !huesos()) return; for (const n of TOCA) if (HU[n]) ANTES.set(HU[n], HU[n].quaternion.clone()); const { ux, uy } = b, rx = uy, ry = -ux, su = E.f === 'sube', u = su ? E.u : 0, bajo = su && E.z0 > b.hz - BAJO - .05; PER.group.updateMatrixWorld(true); const y0 = PER.group.position.y;
  /* w: brazos; de lo bajo las manos llegan al borde en un instante */
  const w = su ? (bajo ? suave(u / .18) : 1) * (1 - suave((u - .68) / .2)) : E.f === 'agarra' ? suave(E.t / .12) : 1, pi = su ? 1 - suave((u - .74) / .2) : E.f === 'agarra' ? suave(E.t / .16) : 1, le = su ? Math.sin(Math.PI * clamp((u - .12) / .82, 0, 1)) : 0;
  if (le) { inclina(HU.Spine, le * .42, ux, uy); inclina(HU.Spine1, le * .3, ux, uy); if (HU.Head) inclina(HU.Head, -le * .4, ux, uy); } else if (HU.Head) inclina(HU.Head, -.22 * w, ux, uy);
  const pon = (o, fr, lado, z) => o.set(b.ex + ux * fr + rx * lado, z, -(b.ey + uy * fr + ry * lado)), va = E.vaiven * Math.sin(E.t * 4.6) * .22;
  for (const s of [-1, 1]) {
    const L = s < 0 ? 'L' : 'R', cor = E.la ? Math.max(0, Math.sin((E.fase || 0) + (s > 0 ? Math.PI : 0))) : 0;
    pon(T, .03, s * (.23 + cor * .07), b.hz + .035 + cor * .05); PO.set(-ux * .55 + rx * s * .7, su ? lerp(-.5, .9, suave(u / .6)) : -.8, -(-uy * .55 + ry * s * .7)); dobla(HU[L + 'UpperArm'], HU[L + 'Forearm'], HU[L + 'Hand'], T, PO, w);
    /* la mano, tendida sobre el canto */
    const M = HU[L + 'Finger2'] || HU[L + 'Finger1']; if (M && w > .01) { HU[L + 'Hand'].getWorldPosition(T); W.set(ux, -.12, -uy).multiplyScalar(.2).add(T); apunta(HU[L + 'Hand'], M.getWorldPosition(PO), W, w); }
    /* piernas: las puntas contra la pared, una más alta; al subir, la derecha pisa el borde y la otra empuja */
    const gana = su ? suave((u - .3) / .2) * (1 - suave((u - .78) / .2)) : 0, paso = su ? Math.sin(u * 9 + (s > 0 ? 0 : 2.2)) * .1 : Math.sin(E.t * 1.3 + s) * .012;
    if (s > 0 && gana > 0) { pon(T, -.17, .15, y0 + .3); pon(W, .16, .15, b.hz + .1); T.lerp(W, gana); } else pon(T, -.17 - Math.abs(va) * .5, s * .12 + va, Math.min(b.hz - .12, y0 + (s > 0 ? .3 : .14) + paso)); PO.set(ux * .9 + rx * s * .3, .25, -(uy * .9 + ry * s * .3)); dobla(HU[L + 'Thigh'], HU[L + 'Calf'], HU[L + 'Foot'], T, PO, pi * (bajo ? suave(u / .25) : .92));
  }
}
