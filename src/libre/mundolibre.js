/* Mundo Libre: se baja uno del tablero y anda por la ciudad en tercera persona. Nace en el Parque Olaya; camina, corre con Mayús y salta;
   se sube al TGV en las estaciones y al MegaCable en cualquiera de sus cuatro paradas, y se baja donde quiera.
   main.js llama a YO.paso(dt) una vez por cuadro, después de mover el tren, y a YO.mira() para poner la cámara. */
import * as THREE from 'three';
import { $, clamp, lerp, angDiff, TAU } from '../util.js';
import { W, RSZ, CELL, gz, gzDraw } from '../world.js';
import { T, at } from '../track.js';
import { S, cars, poses, place, LEN } from '../sim.js';
import { G } from '../gfx/scene.js';
import { NEAR } from '../gfx/near.js';
import { EST } from '../gfx/estacion.js';
import { INT } from '../gfx/interior.js';
import { CABLE, cabinaEn, siguienteEst, enPlanta, aveDe } from '../gfx/megacable.js';
import { short, whereAt } from '../ui/hud.js';
import { Snd } from '../ui/sound.js';
import { COL, preparaCol, recoge, piso, empuja, empujaCaja, techo, rayo, rayoCaja } from './colision.js';
import { TRA, autosCerca } from './trafico.js';
import { preparaCarro, buscaCarro, pasoCarro, miraCarro, teclaCarro, movimientoSueltos, cierraCarro } from './conducir.js';
import { accionHiper } from '../gfx/carrefour.js';
import { ofreceHelado, sueltaPostura, llevaHelado, manoEnPrimeraPersona, conHelado } from './helado.js';
import { pega, pasoGolpe, limpiaGolpe, posaGolpe, pasoHelados, brazosALaVista } from './golpe.js';
import { PER, cargaPersona, animaPersona, ponPersona } from './persona.js';
import { preparaRopa, viste } from './ropa.js';
import { ESC, intenta, pasoEscala, posaEscala, limpiaEscala, mezclaEscala } from './escalar.js';
import { MB, preparaBus, pasoBus, ritmoBus, accionBus, chocaBus, dejaBus, paradas } from './megabus.js';
import { preparaMisiones, pasoMisiones, accionMision, sitioDe, hecha, recoge as recogeMesa, destino as destinoMision, puntos, abre, MISION } from './misiones.js';

const NACE = { x: 2806, y: 2944, h: .3 }, ANDA = 1.75, CORRE = 6, SALTO = 4.7, GRAV = 10.8, R = .3, ALTO = 1.8, SUBE = .48, PH = .62;
const CAMS = { pie: [3.3, 5.4, 0], cabina: [4.6, 9, 0], bus: [20, 13, 0], silla: [2.6, 0, 5], nado: [4.4, 7.5, 0] }, SENTADO = new Set(['cabina', 'bus', 'silla']);
export const YO = { on: false, modo: 'pie', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, v: 0, h: 0, aire: false, salto: -1, caida: 0, tierra: 9, golpe: 0, ocio: 0, zv: 0, lado: 0, cam: { yaw: 0, pitch: -.1, d: 3.3, n: 0, quieta: 9, fov: 60 }, c: -1, ritmo: 1, calma: -1, extra: 0, espera: false, accion: null, palanca: { x: 0, y: 0 }, listo: false, foco: { x: 0, y: 0, z: 0 } };
const oc = {}, P = {}, pt = { x: 0, y: 0, z: 0 }, v3 = new THREE.Vector3(); let D = null, fundido = null, prep = 0, pideSalto = -1, desde = null, parada = null, info = '', ayudaDe = null, marcas = null, cargando = false, saluda = 0;

export function preparaYo(deps) { D = deps; interfaz(); preparaMisiones(API, YO, $('#yo')); preparaCarro({ YO, pon, accion, info: t => { info = t; }, flash: t => D.flash(t), rotulos, mando, keys: D.keys, tope }); preparaRopa(deps, YO); }

/* lo que usan las misiones y el Megabús (misiones.js, megabus.js). YO.otro = { paso(dt), tecla(c) } es lo que manda cuando la persona va en algo suyo */
const API = { pasa: (f, ya) => pasa(() => { if (YO.modo === 'carro') cierraCarro(); f(); }, ya), pon: (...a) => pon(...a), accion: (...a) => accion(...a), info: t => { info = t; }, flash: m => D.flash(m), foco: () => D.foco(), oscuro: () => !!fundido, mando: () => mando(), tope: (...a) => tope(...a), cable: () => CABLE.est,
  anden: () => { if (S.atStation === T.ST[0] && estTren()) { const q = puerta(2, 3.6); return { x: q.x, y: q.y, z: q.z + .05, h: Math.atan2(-q.rx, -q.ry) }; } at(T.ST[0].s + 6, P); return { x: P.x + Math.cos(P.yaw) * 5.2, y: P.y - Math.sin(P.yaw) * 5.2, z: P.z + PH + .05, h: P.yaw - Math.PI / 2 }; }, alrededor };
/* sitios donde caer de pie alrededor de un punto, del más cercano al más lejano */
function alrededor(x, y, h, rm) { const L = []; for (const r of [0, 1.5, 3, 5, 8, 12, 17, 23, 29]) { if (r > rm) break; const n = r ? Math.min(14, 6 + Math.round(r / 2)) : 1; for (let k = 0; k < n; k++) { const a = h + k / n * TAU, X = x + Math.sin(a) * r, Y = y + Math.cos(a) * r; L.push([X, Y, Math.max(gz(X, Y), gzDraw(X, Y)) + .3, h, r]); } } return L; }
const reloj = () => G.time + YO.extra;
export const relojCable = reloj;

/* ───────── entrar y salir del modo ───────── */
export async function entraYo() {
  if (YO.on || cargando) return; cargando = true; const desdeCam = D.camara(); D.flash('Cargando el personaje…');
  try { await cargaPersona(new URL('../../assets/yo.glb', import.meta.url).href); } catch (e) { cargando = false; console.error(e); D.flash('No se pudo cargar el personaje; revisa la conexión y vuelve a intentarlo'); return; }
  await viste(); PER.pisada = v => Snd.paso(v); cargando = false; if (!marcas) { haceMarcas(); COL.pasos.push(...EST.pasos); preparaBus(API, YO); }
  YO.on = true; YO.modo = 'pie'; YO.ritmo = 1; YO.cam.n = 0; document.body.classList.add('yo'); D.setWarp(1); S.auto = true; PER.group.visible = true; marcas.visible = true; D.vista('yo'); saluda = 0;
  /* con la cámara suelta se aparece en el piso, justo debajo de ella; desde el tren, en el Parque Olaya */
  if (desdeCam) pasa(() => { YO.modo = 'pie'; const q = desdeCam; pon(q.x, q.y, null, q.h); YO.sitios = alrededor(q.x, q.y, q.h, 30); YO.cam.yaw = q.h; YO.cam.pitch = -.1; D.vista('yo'); }, true);
  else pasa(() => { nace(); place(T.ST[0], 1); S.wait = 12; }, true);
}
export function saleYo() {
  if (!YO.on) return; cierraCarro(); YO.modo = 'pie'; TRA.peaton = null; YO.on = false; YO.accion = null; YO.otro = null; dejaBus(); recogeMesa(); document.body.classList.remove('yo'); if (document.pointerLockElement) document.exitPointerLock(); PER.group.visible = false; marcas.visible = false; fundido = null; $('#yoFundido').classList.remove('on'); YO.espera = false; YO.palanca.x = YO.palanca.y = 0; D.setWarp(1);
  limpiaGolpe(); sueltaPostura(true);
  G.camera.near = .7; G.camera.updateProjectionMatrix();
}
function nace() { YO.modo = 'pie'; pon(NACE.x, NACE.y, null, NACE.h); YO.cam.yaw = NACE.h; YO.cam.pitch = -.1; D.vista('yo'); }
/* deja a la persona de pie en un punto; z sin dar = el suelo que haya */
function pon(x, y, z, h) { YO.x = x; YO.y = y; YO.z = z == null ? Math.max(gz(x, y), gzDraw(x, y)) + .3 : z; YO.zv = YO.z; YO.vx = YO.vy = YO.vz = YO.v = 0; if (h != null) YO.h = h; YO.aire = false; YO.salto = -1; YO.tierra = 9; YO.ocio = 0; desde = null; ESC.b = null; PER.group.visible = true; YO.asienta = z == null; }
/* de varios sitios posibles se queda con el primero en que se cabe de pie, sin nada encima ni dentro */
function acomoda() { const L = YO.sitios; YO.sitios = null; recoge(YO.x, YO.y); let b = null, bp = 1e9; for (const q of L) { recoge(q[0], q[1]); pt.x = q[0]; pt.y = q[1]; const g = piso(q[0], q[1], q[2], .7), bajo = q[4] != null && techo(q[0], q[1], g + 1.9, 60); pt.z = g; empuja(pt, R + .05, ALTO, SUBE); const e = Math.hypot(pt.x - q[0], pt.y - q[1]) * 4 + Math.max(0, Math.abs(g - q[2]) - .15) * 2 + (bajo ? 6 : 0);   /* dentro de un edificio, no: al que cae del cielo se le busca la calle */ if (e < bp) { bp = e; b = [q[0], q[1], g, q[3]]; } if (e < .02) break; } if (b) { pon(...b); YO.cam.yaw = b[3]; } }
/* fundido a negro: se cambia de sitio a oscuras y se vuelve cuando la ciudad de alrededor está lista */
function pasa(fn, ya) { if (fundido) return; fundido = { t: ya ? .3 : 0, fn, e: 0 }; $('#yoFundido').classList.add('on'); }

/* ───────── cada cuadro ───────── */
export function pasoYo(dt) {
  { const a = YO.modo !== 'tren' ? null : S.auto ? 'tren' : 'maquinista'; if (a !== ayudaDe) { ayudaDe = a; document.body.classList.toggle('maquinista', a === 'maquinista'); if (YO.modo !== 'carro') rotulos(a); } }   /* las teclas a la vista son las de lo que se esté haciendo */
  if (fundido) { fundido.t += dt;
    if (!fundido.e && fundido.t > .3) { fundido.fn(); fundido.e = 1; fundido.t = 0; fundido.ini = performance.now(); YO.espera = true; }
    else if (fundido.e === 1) { const q = performance.now() - fundido.ini; if ((prep === 0 && NEAR.pending === 0 && q > 350) || q > 9000) { if (YO.asienta) { recoge(YO.x, YO.y); YO.z = YO.zv = piso(YO.x, YO.y, YO.z + 2, 0); YO.asienta = false; } if (YO.sitios) acomoda(); fundido = null; YO.espera = false; $('#yoFundido').classList.remove('on'); if (!saluda) { saluda = 1; $('#yoAyuda').classList.add('on'); } } } }
  YO.accion = null; info = '';
  if (YO.modo === 'cabina') YO.extra += dt * (prisa() - 1);
  pasoBus(dt);   /* antes que quien va dentro, para que la persona y la cámara no vayan un cuadro por detrás del bus */
  if (YO.modo === 'tren') abordo(dt); else if (YO.modo === 'cabina') enCabina(dt); else if (YO.modo === 'carro') pasoCarro(dt); else if (YO.otro) { prep = preparaCol(YO.x, YO.y, YO.espera ? 40 : 3); recoge(YO.x, YO.y); YO.otro.paso(dt); anima(dt, 0); if (YO.otro && YO.otro.posa) YO.otro.posa(dt); } else aPie(dt);
  pasoMisiones(dt); pasoHelados(dt);
  movimientoSueltos(dt); TRA.peaton = YO.modo === 'pie' && !fundido ? YO : null;   /* el tráfico frena ante quien va a pie */
  if (YO.modo !== 'tren') { YO.foco.x = YO.x; YO.foco.y = YO.y; YO.foco.z = YO.z; }
  { const ad = YO.modo === 'cabina' || CABLE.est.some(e => Math.abs(YO.z - e.zp) < 1.5 && Math.hypot(e.arriba.x - YO.x, e.arriba.y - YO.y) < 45), l = G.night * (ad ? .75 : .34); PER.luz.value += (l - PER.luz.value) * (1 - Math.exp(-dt * 3)); }
  marca(dt); pinta(dt); botonGolpe();
}
const mando = () => { const k = D.keys, a = YO.palanca; let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + a.x, y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) + a.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return { x, y, l: Math.min(1, l), corre: k.has('ShiftLeft') || k.has('ShiftRight') || Math.hypot(a.x, a.y) > .93 }; };

function aPie(dt) {
  prep = preparaCol(YO.x, YO.y, YO.espera ? 40 : 3, 34, 95); recoge(YO.x, YO.y);
  const quieto = !!fundido || document.body.classList.contains('entrada'), m = quieto ? { x: 0, y: 0, l: 0 } : mando(), cy = Math.cos(YO.cam.yaw), sy = Math.sin(YO.cam.yaw), dx = m.x * cy + m.y * sy, dy = -m.x * sy + m.y * cy, vm = m.l > .05 ? (m.corre ? CORRE : ANDA * (m.l < .6 ? .7 : 1)) : 0, l = Math.hypot(dx, dy) || 1;
  if (quieto && !YO.aire) { anima(dt, 0); return; }
  /* escalando (escalar.js): manda el borde hasta que se llega arriba o se suelta */
  if (ESC.b) { const r = pasoEscala(YO, dt, { x: dx, y: dy }, pideSalto >= 0); pideSalto = -1; YO.zv = YO.z; if (r === 'arriba') { YO.tierra = .1; YO.golpe = .85; Snd.paso(3); } else if (r === 'suelta') { YO.aire = true; YO.vz = 0; YO.caida = 0; YO.salto = -1; } anima(dt, 0); return; }
  ESC.descanso -= dt; { const h = m.l > .05 ? Math.atan2(dx, dy) : YO.h; if (pideSalto >= 0 && !YO.aire ? intenta(YO, h, true) : YO.aire && (m.l > .05 || YO.salto >= 0) && YO.vz < 3.9 && intenta(YO, h, false)) { pideSalto = -1; YO.zv = YO.z; Snd.paso(2); anima(dt, 0); return; } }
  /* andar: la velocidad va detrás de lo que se pide; en el aire apenas se corrige */
  const e = 1 - Math.exp(-dt * (YO.aire ? 1.4 : vm ? 7.5 : 10)); YO.vx += (dx / l * vm - YO.vx) * e; YO.vy += (dy / l * vm - YO.vy) * e;
  if (m.l > .05) { const g = angDiff(Math.atan2(dx, dy), YO.h), q = g * (1 - Math.exp(-dt * (YO.aire ? 3 : 9.5))); YO.h += q; YO.lado += (clamp(q / Math.max(dt, .001) * YO.v * .009, -.16, .16) - YO.lado) * (1 - Math.exp(-dt * 8)); } else YO.lado *= Math.exp(-dt * 8);
  if (pideSalto >= 0) { pideSalto += dt; if (pideSalto > .09) { pideSalto = -1; if (!YO.aire) { YO.aire = true; YO.vz = SALTO; YO.caida = 0; Snd.paso(3); } } }
  const x0 = YO.x, y0 = YO.y, n = Math.max(1, Math.ceil(Math.hypot(YO.vx, YO.vy, YO.vz) * dt / .13)), h = dt / n;
  for (let i = 0; i < n; i++) {
    pt.x = YO.x + YO.vx * h; pt.y = YO.y + YO.vy * h; pt.z = YO.z; empuja(pt, R, ALTO, YO.aire ? .12 : SUBE); moviles(pt); if (i === 0 || Math.abs(YO.vx) + Math.abs(YO.vy) > .01 || YO.aire) { const flo = YO.y < -1000; YO.x = flo ? clamp(pt.x, 11640, 12800) : clamp(pt.x, -10230, W.lx * CELL - 30); YO.y = flo ? clamp(pt.y, -3220, -2060) : clamp(pt.y, 30, W.ly * CELL - 30); }
    if (YO.aire) { const za = YO.z; YO.vz -= GRAV * h; if (YO.vz > 0 && techo(YO.x, YO.y, za + ALTO - .15, .2)) YO.vz = 0; YO.z += YO.vz * h; YO.caida += h; if (YO.vz <= 0) { const g = piso(YO.x, YO.y, za, .16); if (YO.z <= g) { YO.golpe = clamp((-YO.vz - 2.4) / 5, .25, 1); YO.z = g; YO.vz = 0; YO.aire = false; YO.salto = -1; YO.tierra = 0; Snd.paso(4); } } }
    else { let g = piso(YO.x, YO.y, YO.z, SUBE); if (g < YO.z - .06) for (const [a, b] of [[.16, 0], [-.16, 0], [0, .16], [0, -.16]]) { const q = piso(YO.x + a, YO.y + b, YO.z, .1); if (q > g) g = q; }   /* que no se cuele por una rendija */
      if (g >= YO.z - .5) YO.z = g; else { YO.aire = true; YO.vz = 0; YO.caida = 0; YO.salto = -1; } }
  }
  if (YO.z < Math.min(gz(YO.x, YO.y), gzDraw(YO.x, YO.y)) - 60) pasa(nace);
  if (YO.aire && YO.salto >= 0) YO.salto += dt; else if (pideSalto >= 0) YO.salto = pideSalto; if (!YO.aire) YO.tierra += dt;
  const vr = dt > 0 ? Math.hypot(YO.x - x0, YO.y - y0) / dt : 0; YO.v += (Math.min(vr, 7) - YO.v) * (1 - Math.exp(-dt * 12)); if (vr < Math.hypot(YO.vx, YO.vy) * .5 && !YO.aire) { YO.vx *= .8; YO.vy *= .8; } YO.ocio = YO.v < .05 && !YO.aire ? YO.ocio + dt : 0;
  YO.zv += (YO.z - YO.zv) * (YO.aire ? 1 : 1 - Math.exp(-dt * 16)); if (Math.abs(YO.zv - YO.z) > .7) YO.zv = YO.z;
  pasoGolpe(YO, dt); anima(dt, YO.v); if (!fundido) busca();
  if (!fundido && !YO.accion && !info) info = ofreceHelado(YO, PER, accion, D.flash) || '';
  /* el tren espera en el andén mientras se ande cerca */
  if (S.atStation && S.auto && Math.hypot(poses[4].cx - YO.x, poses[4].cy - YO.y) < 380) S.wait = Math.max(S.wait, 8);
}
function anima(dt, v) {
  let x = YO.x, y = YO.y, z = YO.zv; if (desde) { desde.t += dt / .45; if (desde.t >= 1) desde = null; else { const f = desde.t * desde.t * (3 - 2 * desde.t); x = lerp(desde.x, x, f); y = lerp(desde.y, y, f); z = lerp(desde.z, z, f); } }
  ponPersona(x, y, z, YO.h, YO.lado); PER.mancha.visible = !YO.aire && YO.modo === 'pie' && !ESC.b; YO.dx = x; YO.dy = y; YO.dz = z;
  limpiaGolpe(); sueltaPostura(); limpiaEscala();
  animaPersona(dt, { v, aire: YO.aire || pideSalto >= 0, salto: pideSalto >= 0 ? pideSalto + .04 : YO.aire && YO.salto >= 0 ? YO.salto + .04 : -1, caida: YO.caida, tierra: YO.tierra, golpe: YO.golpe, ocio: YO.ocio, sentado: SENTADO.has(YO.modo), mezcla: ESC.b && YO.modo === 'pie' ? mezclaEscala() : null });
  if (ESC.b && YO.modo === 'pie') posaEscala(dt);
  llevaHelado(YO, PER); if (!ESC.b) posaGolpe(YO);
}
/* lo que se mueve también estorba: los coches del tren y las cabinas dentro de la estación */
function moviles(p) {
  for (let k = 0; k < cars.length; k++) { const c = poses[k]; if (Math.abs(c.cx - p.x) > 13 || Math.abs(c.cy - p.y) > 13 || p.z > c.cz + 4.1 || p.z + ALTO < c.cz + .3) continue; const l = Math.hypot(c.fx, c.fy) || 1; empujaCaja(p, R * .8, c.cx, c.cy, c.fx / l, c.fy / l, cars[k].len / 2 + .3, 1.47); }
  if (W.carrosCerca) for (const c of W.carrosCerca(p.x, p.y, 7)) if (p.z < c.z + c.alto && p.z + ALTO > c.z) empujaCaja(p, R * .8, c.x, c.y, c.fx, c.fy, c.largo / 2, c.ancho / 2);
  for (const c of autosCerca(p.x, p.y, 7)) if (p.z < c.z + c.alto && p.z + ALTO > c.z) empujaCaja(p, R * .8, c.x, c.y, c.fx, c.fy, c.largo / 2, c.ancho / 2);
  chocaBus(p, R * .8, ALTO);
  const e = CABLE.est.find(q => Math.hypot(q.arriba.x - p.x, q.arriba.y - p.y) < 60 && Math.abs(p.z - q.zp) < 2.4); if (e) for (let c = 0; c < CABLE.cabins.count; c++) { cabinaEn(c, reloj(), oc); if (Math.abs(oc.x - p.x) < 3 && Math.abs(oc.y - p.y) < 3) empujaCaja(p, R * .8, oc.x, oc.y, Math.cos(oc.yaw), Math.sin(oc.yaw), 1.05, .97); }
}

/* ───────── qué se puede hacer aquí ───────── */
const estTren = () => (S.atStation && Math.abs(S.v) < .05 ? S.atStation : null);
/* la puerta del coche k por el lado del andén (siempre a la derecha de la vía, mirando a Manizales) y a `o` metros de su eje */
function puerta(k, o) { const c = cars[k], p = poses[k], x = c.mir * (c.fin ? -5.95 : 5.95), s = S.dir > 0 ? -1 : 1, l = Math.hypot(p.lx, p.ly) || 1, rx = p.lx / l * s, ry = p.ly / l * s; return { x: p.cx + p.fx * x + rx * o, y: p.cy + p.fy * x + ry * o, z: p.cz + p.fz * x + PH, rx, ry }; }
const destino = () => short(T.ST[S.dir > 0 ? T.ST.length - 1 : 0].n);
const accion = (txt, sub, fn) => { YO.accion = { txt, sub, fn }; };
/* primero lo de cada sitio; si no hay nada, el carro o la moto que se tenga a mano */
function busca() { buscaSitio(); if (!YO.accion) buscaCarro(); }
function buscaSitio() {
  for (const e of CABLE.est) {
    const c = e.calle, a = e.arriba; if (Math.abs(c.x - YO.x) > 80 || Math.abs(c.y - YO.y) > 80) continue;
    if (Math.abs(YO.z - e.zp) < 1.2) {
      if (Math.hypot(a.x - YO.x, a.y - YO.y) < 1.7) return accion('Bajar a la calle', 'Ascensor · estación ' + e.n, () => pasa(() => { pon(c.x + Math.sin(c.h) * .6, c.y + Math.cos(c.h) * .6, null, c.h); YO.cam.yaw = c.h; }));
      let b = null, bd = 2.8; for (let q = 0; q < CABLE.cabins.count; q++) { cabinaEn(q, reloj(), oc); if (oc.st !== e.i) continue; const d = Math.hypot(oc.x - YO.x, oc.y - YO.y); if (d < bd) { bd = d; b = { q, i: oc.i, st: oc.st }; } }
      if (b) { const s = siguienteEst(b.i, b.st); return accion('Subir a la cabina', 'Hacia ' + CABLE.est[s.st].n, () => sube(b.q)); }
      info = 'Acércate a una cabina para subir'; }
    else if (Math.hypot(c.x - YO.x, c.y - YO.y) < 1.9 && Math.abs(YO.z - gz(c.x, c.y)) < 2.5) return accion('Subir al MegaCable', 'Ascensor al andén · estación ' + e.n, () => pasa(() => { pon(a.x + Math.sin(a.h) * 1.9, a.y + Math.cos(a.h) * 1.9, e.zp + .02, a.h); YO.cam.yaw = a.h; YO.cam.pitch = -.1; }));
  }
  const st = estTren(); if (st) for (let k = 0; k < cars.length; k++) { if (cars[k].power) continue; const q = puerta(k, 2.1); if (Math.abs(q.x - YO.x) < 2.4 && Math.abs(q.y - YO.y) < 2.4 && Math.hypot(q.x - YO.x, q.y - YO.y) < 2.2 && Math.abs(q.z - YO.z) < 1.3) return accion('Subir al TGV', 'Hacia ' + destino(), () => pasa(() => { YO.modo = 'tren'; PER.group.visible = false; parada = S.atStation; YO.sale = parada; S.wait = 6; D.rig.az = 0; D.rig.el = 0; D.rig.zoom = 1; D.vista('seat'); })); }
  for (const q of T.ST) { if (Math.abs(q.s - S.s) < 400 || Math.abs(T.X[q.i] - YO.x) > 130 || Math.abs(T.Y[q.i] - YO.y) > 130) continue; const o = enAnden(q); if (o) return accion('Llamar al TGV', 'Andén de ' + short(q.n), () => pasa(() => { place(q, q === T.ST[T.ST.length - 1] ? -1 : 1); S.auto = true; S.wait = 12; })); }
  accionBus() || accionMision() || accionHiper(YO.x, YO.y, accion);
}
function enAnden(q) { at(q.s, P); const a = (YO.x - P.x) * Math.sin(P.yaw) + (YO.y - P.y) * Math.cos(P.yaw); if (Math.abs(a) > 112) return false; at(q.s + a, P); const o = (YO.x - P.x) * Math.cos(P.yaw) - (YO.y - P.y) * Math.sin(P.yaw); return o > 1.6 && o < 8.4 && Math.abs(YO.z - (P.z + PH)) < 1; }

/* ───────── en el TGV ───────── */
function abordo(dt) {
  const p = poses[INT.car]; YO.x = YO.foco.x = p.cx; YO.y = YO.foco.y = p.cy; YO.z = YO.foco.z = p.cz; const st = estTren(), nx = S.next, sig = st ? T.ST[T.ST.indexOf(st) + S.dir] : null; if (fundido) return;
  if (st) { if (parada !== st) { parada = st; S.wait = Math.max(S.wait, 22); D.setWarp(1); D.flash('Llegaste a ' + st.n); }
    accion('Bajarte en ' + short(st.n), (sig ? 'o quédate para seguir hacia ' + short(sig.n) : 'fin de la línea: si te quedas, el tren regresa') + (S.auto ? ' · sale en ' + Math.max(0, Math.ceil(S.wait)) + ' s' : ''), () => pasa(() => { S.auto = true; if (st !== YO.sale) hecha('tren'); const q = puerta(INT.car, 3.4); YO.modo = 'pie'; pon(q.x, q.y, q.z + .05, Math.atan2(q.rx, q.ry)); YO.sitios = [3, 2, 4, 5, 6].flatMap(k => [3.3, 2.95, 3.8].map(o => { const u = puerta(k, o); return [u.x, u.y, u.z, Math.atan2(u.rx, u.ry)]; })); YO.cam.yaw = YO.h; D.setWarp(1); D.vista('yo'); })); }
  else { parada = null; if (nx) info = 'Próxima parada: ' + short(nx.st.n) + ' · ' + (nx.d > 950 ? (nx.d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(0, Math.round(nx.d)) + ' m') + ' · ' + Math.round(Math.abs(S.v) * 3.6) + ' km/h'; }
}

/* ───────── en el MegaCable ───────── */
/* el viaje se puede llevar al doble o al cuádruple. Al entrar en una estación vuelve solo al paso normal, para poder bajarse con calma, y al salir recupera
   el ritmo elegido; si se vuelve a pulsar dentro de la estación, también esa parada pasa deprisa */
const prisa = () => (YO.calma >= 0 ? 1 : YO.ritmo);
function ponRitmo(n) { if (YO.modo === 'bus') { ritmoBus(n); return; } if (YO.modo !== 'cabina') return; YO.ritmo = n; YO.calma = -1; }
function sube(c) { cabinaEn(c, reloj(), oc); YO.ritmo = 1; YO.calma = -1; YO.parada = null; desde = { x: YO.x, y: YO.y, z: YO.zv, t: 0 }; YO.c = c; YO.desdeEst = oc.st; YO.modo = 'cabina'; YO.vx = YO.vy = YO.v = 0; YO.aire = false; YO.cam.n = 0; YO.cy = null; Snd.paso(2); { const a = aveDe(c); D.flash('Cabina d' + (a.art === 'el' ? 'el ' : 'e la ') + a.n[0].toLowerCase() + a.n.slice(1)); } }
function enCabina(dt) {
  prep = preparaCol(YO.x, YO.y, oc.st >= 0 ? 6 : 2); recoge(YO.x, YO.y); cabinaEn(YO.c, reloj(), oc); const tx = Math.cos(oc.yaw), ty = Math.sin(oc.yaw), h = Math.atan2(tx, ty);
  if (YO.cy != null) YO.cam.yaw += angDiff(h, YO.cy); YO.cy = h; YO.h = h; YO.lado = 0;   /* la cámara gira con la cabina */
  YO.x = oc.x - tx * .5 + ty * .3; YO.y = oc.y - ty * .5 - tx * .3; YO.z = YO.zv = oc.z - 4.73; YO.centro = { x: oc.x, y: oc.y, z: oc.z - 3.7 }; const st = oc.st, s = siguienteEst(oc.i, st);
  anima(dt, 0);
  if (st !== YO.parada) { if (st >= 0 && YO.parada != null && YO.ritmo > 1) { YO.calma = st; D.flash('Llegando a ' + CABLE.est[st].n); } else if (st < 0) YO.calma = -1; YO.parada = st; }
  if (st >= 0) { const e = CABLE.est[st]; accion('Bajarte en ' + e.n, 'o quédate sentado: la cabina sigue hacia ' + CABLE.est[s.st].n, () => baja(e)); }
  else info = 'Próxima estación: ' + CABLE.est[s.st].n + ' · ' + tiempo(s.t / prisa());
}
const tiempo = t => (t >= 60 ? Math.floor(t / 60) + ' min ' : '') + Math.floor(t % 60) + ' s';
/* al bajar se busca, a los lados de la cabina, un sitio dentro del andén y lejos de las paredes y de las demás cabinas */
function baja(e) {
  const tx = Math.cos(oc.yaw), ty = Math.sin(oc.yaw); let b = null, bp = -1e9;
  /* las puertas quedan a la derecha de la marcha (o negativo); por el otro lado, el del ave, solo si ahí no hay andén */
  for (const o of [-2, -2.4, 2, 2.4]) for (const a of [0, 1.2, -1.2, 2.5, -2.5]) { const x = oc.x + tx * a - ty * o, y = oc.y + ty * a + tx * o; if (![[.7, 0], [-.7, 0], [0, .7], [0, -.7]].every(d => enPlanta(e.P, x + d[0], y + d[1]))) continue; let dc = 9; const u = {}; for (let q = 0; q < CABLE.cabins.count; q++) if (q !== YO.c) { cabinaEn(q, reloj(), u); dc = Math.min(dc, Math.hypot(u.x - x, u.y - y)); } const pu = Math.min(dc, 4) - Math.abs(a) * .3 - Math.hypot(x - e.arriba.x, y - e.arriba.y) * .06 - (o > 0 ? 4 : 0); if (pu > bp) { bp = pu; b = [x, y]; } }
  if (!b) { D.flash('Aquí no hay andén: espera a que la cabina entre del todo'); return; }
  const q = { x: YO.x, y: YO.y, z: YO.zv, t: 0 }, h = Math.atan2(b[0] - oc.x, b[1] - oc.y); if (e.i !== YO.desdeEst) hecha('cable'); YO.modo = 'pie'; YO.cam.n = 0; pon(b[0], b[1], e.zp + .02, h); desde = q; Snd.paso(2);
}

/* ───────── cámara ───────── */
/* hasta dónde puede echarse atrás la cámara: paredes, coches del tren y las demás cabinas */
function tope(x, y, z, dx, dy, dz, len) {
  let t = rayo(x, y, z, dx, dy, dz, len); for (let k = 0; k < cars.length; k++) { const c = poses[k]; if (Math.abs(c.cx - x) > 22 || Math.abs(c.cy - y) > 22) continue; const l = Math.hypot(c.fx, c.fy) || 1; t = Math.min(t, rayoCaja(x, y, z, dx, dy, dz, len, c.cx, c.cy, c.cz + 2.2, c.fx / l, c.fy / l, cars[k].len / 2 + .2, 1.5, 2.1)); }
  const e = CABLE.est.find(q => Math.hypot(q.arriba.x - x, q.arriba.y - y) < 60 && z > q.zp); if (e) { const u = {}; for (let c = 0; c < CABLE.cabins.count; c++) if (c !== YO.c || YO.modo !== 'cabina') { cabinaEn(c, reloj(), u); if (Math.abs(u.x - x) < 12 && Math.abs(u.y - y) < 12) t = Math.min(t, rayoCaja(x, y, z, dx, dy, dz, len, u.x, u.y, u.z - 3.6, Math.cos(u.yaw), Math.sin(u.yaw), 1.05, 1, 1.2)); } }
  return t;
}
export function miraYo(dt, pos, tgt, up, cam) {
  if (YO.modo === 'carro') return miraCarro(dt, pos, tgt, up, cam);
  const C = YO.cam, k = D.keys, L = CAMS[YO.modo] || CAMS.pie, dist = L[C.n % L.length], r = dt * 1.7; C.quieta += dt; if (k.has('KeyQ')) C.yaw -= r; if (k.has('KeyX')) C.yaw += r;
  /* andando de lado, la cámara se va colocando sola detrás */
  if (YO.modo === 'pie' && C.quieta > 1.4 && YO.v > .6 && !document.pointerLockElement) { const g = angDiff(YO.h, C.yaw); if (Math.abs(g) < 2.3) C.yaw += g * (1 - Math.exp(-dt * .9)); }
  C.pitch = clamp(C.pitch, -1.35, 1.1); const cp = Math.cos(C.pitch), fx = Math.sin(C.yaw) * cp, fy = Math.cos(C.yaw) * cp, fz = Math.sin(C.pitch), rx = Math.cos(C.yaw), ry = -Math.sin(C.yaw);
  let x = YO.dx, y = YO.dy, z = YO.dz + 1.52, d = dist; const cab = SENTADO.has(YO.modo), prim = dist === 0;
  if (prim) { z = YO.dz + (cab ? 1.2 : 1.68); if (!cab) { x += Math.sin(YO.h) * .12; y += Math.cos(YO.h) * .12; } else { x += Math.sin(YO.h) * .12; y += Math.cos(YO.h) * .12; } if (YO.otro && YO.otro.ojo) [x, y, z] = YO.otro.ojo(); }
  else { if (cab) { x = lerp(x, YO.centro.x, .6); y = lerp(y, YO.centro.y, .6); z = YO.centro.z + .1; } else { const la = Math.min(.36, Math.max(0, rayo(x, y, z, rx, ry, 0, .7) - .3)); x += rx * la; y += ry * la; }
    d = Math.min(dist, tope(x, y, z, -fx, -fy, -fz, dist + .3) - .28);
    /* desde la cabina se mira también lo que viene y lo que acaba de pasar: así la cámara se recoge poco a poco al cruzar una pilona, sin salto */
    if (YO.modo === 'cabina') { const u = {}, t0 = reloj(), T = .4 / clamp(Math.hypot(cabinaEn(YO.c, t0 + .1, u).x - oc.x, u.y - oc.y) * 10, .4, 6);   /* segundos por cada 40 cm de recorrido */
      for (let q = -14; q <= 14; q++) if (q) { cabinaEn(YO.c, t0 + q * T, u); const g = angDiff(Math.PI / 2 - u.yaw, YO.h), cg = Math.cos(g), sg = Math.sin(g); d = Math.min(d, rayo(x + u.x - oc.x, y + u.y - oc.y, z + u.z - oc.z, -fx * cg - fy * sg, -fy * cg + fx * sg, -fz, dist + .3) - .28 + Math.max(0, Math.abs(q) * .4 - .5) * dist * .11); } }
    d = Math.max(.35, d);
    /* si detrás no hay sitio (la boca de una estación), en vez de pegarse al vidrio la vista pasa al asiento, y vuelve afuera cuando se despeja */
    if (YO.modo === 'cabina') { C.asiento = d < (C.asiento ? 2.9 : 2.1); C.dentro = clamp((C.dentro || 0) + (C.asiento ? dt : -dt) * 2.6, 0, 1); const f = C.dentro * C.dentro * (3 - 2 * C.dentro); if (f) { x = lerp(x, YO.dx + Math.sin(YO.h) * .12, f); y = lerp(y, YO.dy + Math.cos(YO.h) * .12, f); z = lerp(z, YO.dz + 1.2, f); d *= 1 - f; } } }
  if (YO.modo !== 'cabina' || prim) { C.dentro = 0; C.asiento = false; }
  C.d = d < C.d ? lerp(C.d, d, 1 - Math.exp(-dt * 30)) : lerp(C.d, d, 1 - Math.exp(-dt * 5)); if (dt === 0 || fundido) C.d = d; if (prim || C.dentro === 1) C.d = 0; else if (C.d > d + .4) C.d = d;
  let X = x - fx * C.d, Y = y - fy * C.d, Zc = z - fz * C.d; const g = gzDraw(X, Y); if (!prim && YO.z > gzDraw(YO.x, YO.y) - 1) Zc = Math.max(Zc, g + .28);
  PER.group.visible = !prim || cab && (YO.modo !== 'bus' || Math.abs(angDiff(C.yaw, YO.h)) < 1.2); if (PER.group.visible && !cab && C.d < .55) PER.group.visible = false; if ((prim || C.dentro > .6) && PER.cabeza) PER.cabeza.scale.setScalar(.001); else if (PER.cabeza) PER.cabeza.scale.setScalar(1);
  if (prim && !cab && (manoEnPrimeraPersona() || brazosALaVista())) PER.group.visible = true;
  pos.set(X, Zc, -Y); tgt.set(X + fx * 20, Zc + fz * 20, -(Y + fy * 20)); up.set(0, 1, 0); cam.x = X; cam.y = Y; cam.z = Zc; cam.yaw = C.yaw;
  C.fov += ((YO.otro && YO.otro.fov || (prim ? 68 : 58)) + clamp((YO.v - 3) * 2.2, 0, 7) - C.fov) * (1 - Math.exp(-dt * 5)); const c = G.camera, nr = prim || (cab && C.d < 1.6) ? .12 : .35; if (c.near !== nr) { c.near = nr; c.updateProjectionMatrix(); } return C.fov;
}
export function giraYo(dx, dy) { const C = YO.cam; C.yaw += dx * .0027; C.pitch -= dy * .0023; C.quieta = 0; }

/* el clic (golpe.js): lanza el helado que se lleve o, sin él, pega; con el botón derecho pega siempre */
export function clicYo(derecho) { if (YO.on && YO.modo === 'pie' && !YO.otro && !fundido && !ESC.b && !document.body.classList.contains('ropa')) pega(YO, derecho ? 'puño' : ''); }

/* ───────── teclas ───────── devuelve true si la tecla era suya */
export function teclaYo(c) {
  if (c === 'KeyH') return false;
  if (c === 'KeyV') { D.sale(); return true; } if (fundido) return true;
  if (YO.modo === 'carro' && c !== 'KeyL') { teclaCarro(c); return true; }
  if (YO.otro && YO.otro.tecla(c)) return true;
  if (c === 'KeyE') { if (YO.accion) YO.accion.fn(); }
  else if (c === 'KeyF') clicYo();
  else if (c === 'KeyL') abre(!MISION.abierta);
  else if (c === 'Space') { if (YO.modo === 'pie') { if (!YO.aire && pideSalto < 0) { pideSalto = 0; YO.ocio = 0; } } else if (YO.modo === 'tren' && S.auto && estTren() && S.wait > .5) S.wait = .2; }
  else if (c === 'KeyC') { if (YO.modo !== 'tren') YO.cam.n = (YO.cam.n + 1) % 3; }
  else if (c === 'KeyT') { if (YO.modo === 'cabina') ponRitmo(YO.calma >= 0 ? YO.ritmo : YO.ritmo % 4 + 1); }
  else if (c === 'KeyR') { if (YO.modo === 'pie') pasa(nace); }
  else if (c === 'KeyB') Snd.horn();
  return true;
}

/* ───────── marcas en el suelo, a lo GTA ───────── */
function haceMarcas() {
  const cv = document.createElement('canvas'); cv.width = 8; cv.height = 128; const c = cv.getContext('2d'), gr = c.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.12, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 8, 128); const t = new THREE.CanvasTexture(cv);
  marcas = new THREE.Group(); marcas.name = 'marcas-libre'; const geo = new THREE.CylinderGeometry(.75, .75, 1, 32, 1, true).translate(0, .5, 0), una = col => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, color: col, transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.renderOrder = 7; m.visible = false; marcas.add(m); return m; };
  marcas.cable = CABLE.est.flatMap(e => [e.calle, e.arriba].map((p, k) => { const m = una(0x33e08a); m.userData.p = p; m.userData.z = k ? e.zp + .02 : null; return m; })); marcas.tren = cars.map((c, k) => { if (c.power) return null; const m = una(0xffc02e); m.userData.k = k; return m; }).filter(Boolean); marcas.mis = [0, 1, 2, 3, 4, 5, 6, 7].map(() => una(0xffe27a)); G.scene.add(marcas);
}
function marca() {
  { const L = YO.modo === 'pie' ? puntos().filter(p => Math.hypot(p.x - YO.x, p.y - YO.y) < 130) : []; marcas.mis.forEach((m, k) => { const p = L[k]; m.visible = !!p; if (p) { m.position.set(p.x, p.z != null ? p.z + .02 : Math.max(gz(p.x, p.y), gzDraw(p.x, p.y)) + .1, -p.y); m.scale.set(.8, .9 + Math.sin(G.time * 3) * .08, .8); } }); }
  const s = 1 + Math.sin(G.time * 3) * .05, st = estTren();
  for (const m of marcas.cable) { const p = m.userData.p, d = Math.hypot(p.x - YO.x, p.y - YO.y); m.visible = d < 220 && YO.modo === 'pie'; if (!m.visible) continue; let z = m.userData.z; if (z == null) { if (d < 4.5 && !m.userData.zz) m.userData.zz = piso(p.x, p.y, gz(p.x, p.y) + 1.2, 0); z = m.userData.zz || Math.max(gz(p.x, p.y), gzDraw(p.x, p.y)) + .1; } m.position.set(p.x, z, -p.y); m.scale.set(s, m.userData.z == null ? 1.5 : .8, s); }
  for (const m of marcas.tren) { m.visible = !!st && YO.modo === 'pie' && Math.hypot(poses[m.userData.k].cx - YO.x, poses[m.userData.k].cy - YO.y) < 160; if (!m.visible) continue; const q = puerta(m.userData.k, 2.75); m.position.set(q.x, q.z + .02, -q.y); m.scale.set(s * .8, .8, s * .8); }
}

/* ───────── lo que se ve en pantalla: aviso de acción, sitio, ayuda, radar y mandos táctiles ───────── */
let el = {}, ultimo = '', ut = '';
const TECLAS = [['W A S D', 'caminar'], ['Mayús', 'correr'], ['Espacio', 'saltar y escalar'], ['Ratón', 'mirar'], ['Clic', 'pegar o lanzar'], ['E', 'subir o robar carro o moto'], ['C', 'cámara'], ['L', 'misiones'], ['V', 'cámara Libre'], ['H', 'todas las teclas']], TCARRO = [['W', 'acelerar'], ['S', 'frenar y reversa'], ['A D', 'girar'], ['Espacio', 'freno de mano'], ['B', 'pito'], ['C', 'cámara'], ['R', 'volver a la calle'], ['E', 'bajarte del carro']],
  TTREN = [['1 2 3 4 5', 'cámaras (o C)'], ['W A S D', 'mirar'], ['P', 'conducir tú'], ['T', 'ritmo'], ['B', 'bocina'], ['Espacio', 'salir ya del andén'], ['E', 'bajarte en la estación']], TMAQ = [['W', 'acelerar'], ['S', 'frenar'], ['Espacio', 'freno de emergencia'], ['R', 'invertir la marcha'], ['P', 'piloto automático'], ['1 2 3 4 5', 'cámaras (o C)'], ['E', 'bajarte en la estación']];
/* la ayuda y los botones táctiles dicen lo que hacen a pie o al volante */
function rotulos(carro) { $('#yoAyuda').innerHTML = (carro === 'moto' ? TCARRO.map(q => [q[0], q[0] === 'Espacio' ? 'freno a fondo' : q[1] === 'bajarte del carro' ? 'bajarte de la moto' : q[1]]) : carro === 'tren' ? TTREN : carro === 'maquinista' ? TMAQ : carro ? TCARRO : TECLAS).map(([k, x]) => '<span>' + k.split(' ').map(q => '<kbd>' + q + '</kbd>').join('') + ' ' + x + '</span>').join(''); $('#yoBot [data-k=Space]').textContent = carro === 'tren' || carro === 'maquinista' ? 'Salir ya' : carro ? 'Freno' : 'Saltar'; $('#yoBot [data-k=KeyT]').textContent = carro === 'moto' || carro === 'carro' ? 'Pito' : 'Ritmo'; }
function interfaz() {
  const d = document.createElement('div'); d.id = 'yo'; d.innerHTML = '<div id="yoFundido"></div><div id="yoSitio"><b></b><span></span></div><button type="button" id="yoAcc" hidden><kbd>E</kbd><span><b></b><small></small></span></button><div id="yoInfo" hidden></div>'
    + '<div id="yoRitmo" role="group" aria-label="Velocidad del viaje" hidden><span>Velocidad</span><button type="button" data-n="1">×1</button><button type="button" data-n="2">×2</button><button type="button" data-n="3">×3</button><button type="button" data-n="4">×4</button><kbd>T</kbd></div>'
    + '<div id="yoAyuda" class="glass"></div>'
    + '<div id="yoTactil"><div id="yoPal"><i></i></div><div id="yoBot"><button type="button" data-k="Space">Saltar</button><button type="button" data-k="KeyC">Cámara</button><button type="button" data-k="KeyT">Ritmo</button><button type="button" data-k="KeyF" hidden>Pegar</button></div></div>';
  $('#stage').appendChild(d); el = { acc: $('#yoAcc'), at: $('#yoAcc b'), as: $('#yoAcc small'), info: $('#yoInfo'), sb: $('#yoSitio b'), ss: $('#yoSitio span'), rit: $('#yoRitmo'), pega: $('#yoBot [data-k=KeyF]'), ritmo: $('#yoBot [data-k=KeyT]') }; for (const b of d.querySelectorAll('#yoRitmo button')) b.onclick = () => { ponRitmo(+b.dataset.n); D.foco(); };
  rotulos(false); el.acc.onclick = () => { teclaYo('KeyE'); D.foco(); }; for (const b of d.querySelectorAll('#yoBot button')) { const fuera = () => D.keys.delete('Space'); b.addEventListener('pointerdown', e => { e.preventDefault(); if (YO.modo === 'carro' && b.dataset.k === 'Space') { D.keys.add('Space'); return; } D.tecla(YO.modo === 'carro' && b.dataset.k === 'KeyT' ? 'KeyB' : b.dataset.k); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) if (b.dataset.k === 'Space') b.addEventListener(n, fuera); }
  const p = $('#yoPal'), i = p.firstChild, mueve = e => { const r = p.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } YO.palanca.x = x; YO.palanca.y = y; i.style.transform = `translate(${x * 34}px,${-y * 34}px)`; }, suelta = () => { YO.palanca.x = YO.palanca.y = 0; i.style.transform = ''; };
  p.addEventListener('pointerdown', e => { e.preventDefault(); try { p.setPointerCapture(e.pointerId); } catch (_) { /* sin captura */ } mueve(e); }); p.addEventListener('pointermove', e => { if (e.buttons || e.pressure > 0) mueve(e); }); p.addEventListener('pointerup', suelta); p.addEventListener('pointercancel', suelta);
}
/* a pie, el botón de ritmo deja su sitio al de pegar */
let up = ''; function botonGolpe() { const t = YO.modo !== 'pie' ? '' : conHelado() ? 'Lanzar' : 'Pegar'; if (t === up) return; up = t; el.pega.hidden = !t; el.ritmo.hidden = !!t; el.pega.textContent = t; }
let ur = ''; function pinta() { const bus = YO.modo === 'bus', rt = bus ? MB.ritmo : YO.ritmo, cal = bus ? MB.calma : YO.calma >= 0, kr = (bus || YO.modo === 'cabina') && !fundido ? rt + '|' + cal : ''; if (kr !== ur) { ur = kr; el.rit.hidden = !kr; for (const b of el.rit.querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.n === rt); el.rit.classList.toggle('calma', cal); }
  const a = fundido ? null : YO.accion, k = a ? a.txt + '|' + a.sub : ''; if (k !== ultimo) { ultimo = k; el.acc.hidden = !a; if (a) { el.at.textContent = a.txt; el.as.textContent = a.sub; } } const i = fundido ? '' : info; if (i !== ut) { ut = i; el.info.hidden = !i; el.info.textContent = i; } }
/* radar: la ciudad de alrededor, girada como la cámara, con las estaciones del TGV y del MegaCable; las lejanas se quedan en el borde */
export function radarYo(cam) {
  const cv = $('#mini'), c = cv.getContext('2d'), M = 88, esc = YO.modo === 'pie' ? .62 : .3, rg = M / esc * 1.45, X = YO.foco.x, Y = YO.foco.y; c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = 'rgba(14,24,21,.9)'; c.clearRect(0, 0, 176, 176); c.fillRect(0, 0, 176, 176); c.save(); c.translate(M, M); c.rotate(-cam.yaw); c.scale(esc, esc); c.lineCap = 'round';
  const a0 = clamp(((X - rg) / CELL) | 0, 0, W.lx - 1), a1 = clamp(((X + rg) / CELL) | 0, 0, W.lx - 1), b0 = clamp(((Y - rg) / CELL) | 0, 0, W.ly - 1), b1 = clamp(((Y + rg) / CELL) | 0, 0, W.ly - 1), G3 = [[], [], [], []]; for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const Q = W.cellR[j * W.lx + i]; if (Q) for (let o = 0; o < Q.length; o += RSZ) { const k = Q[o + 6]; G3[k === 3 ? 3 : k <= 0 ? 0 : k >= 5 ? 2 : 1].push(Q[o] - X, Y - Q[o + 1], Q[o + 3] - X, Y - Q[o + 4]); } }
  [[2, 'rgba(255,255,255,.16)', 2], [1, 'rgba(255,255,255,.34)', 6], [0, 'rgba(255,255,255,.55)', 10], [3, 'rgba(96,160,220,.9)', 8]].forEach(([k, col, w]) => { const L = G3[k]; c.beginPath(); for (let q = 0; q < L.length; q += 4) { c.moveTo(L[q], L[q + 1]); c.lineTo(L[q + 2], L[q + 3]); } c.strokeStyle = col; c.lineWidth = w; c.stroke(); });
  const traza = (n, x, y, col, w) => { let d = false; c.beginPath(); for (let i = 0; i < n; i++) { const dx = x(i) - X, dy = Y - y(i); if (Math.abs(dx) > rg || Math.abs(dy) > rg) { d = false; continue; } if (d) c.lineTo(dx, dy); else c.moveTo(dx, dy); d = true; } c.strokeStyle = col; c.lineWidth = w; c.stroke(); }; traza(T.n, i => T.X[i], i => T.Y[i], '#ff4d6d', 5); traza(CABLE.SX.length, i => CABLE.SX[i], i => CABLE.SY[i], '#33e08a', 4);
  c.restore(); const cs = Math.cos(cam.yaw), sn = Math.sin(cam.yaw), punto = (x, y, t, col, siempre) => { const dx = x - X, dy = y - Y; let u = (dx * cs - dy * sn) * esc, w = (dx * sn + dy * cs) * esc; const l = Math.max(Math.abs(u), Math.abs(w)); if (l > 78) { if (!siempre) return; u *= 78 / l; w *= 78 / l; } c.beginPath(); c.arc(M + u, M - w, 8, 0, TAU); c.fillStyle = col; c.fill(); c.lineWidth = 1.4; c.strokeStyle = '#0a1210'; c.stroke(); c.fillStyle = '#0a1210'; c.font = '800 10px "Barlow Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, M + u, M - w + .5); };
  let bt = null, bm = null, d1 = 1e9, d2 = 1e9; for (const s of T.ST) { const d = Math.hypot(T.X[s.i] - X, T.Y[s.i] - Y); if (d < d1) { d1 = d; bt = s; } } for (const e of CABLE.est) { const d = Math.hypot(e.calle.x - X, e.calle.y - Y); if (d < d2) { d2 = d; bm = e; } } if (bt) punto(T.X[bt.i], T.Y[bt.i], 'T', '#ffc02e', true); for (const q of paradas()) punto(q.x, q.y, 'B', '#a5e06a'); { const q = destinoMision(); if (q) punto(q.x, q.y, '★', '#ffffff', true); } if (bm) punto(bm.calle.x, bm.calle.y, 'M', '#33e08a', true); punto(X + sn * 0 - 0, Y + 1e5, 'N', '#f6f1e2', true);
  c.save(); c.translate(M, M); c.rotate(angDiff(YO.h, cam.yaw)); c.beginPath(); c.moveTo(0, -8); c.lineTo(5.5, 6.5); c.lineTo(0, 3.5); c.lineTo(-5.5, 6.5); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#0a1210'; c.stroke(); c.restore(); c.textAlign = 'left';
  letrero(sitioDe(X, Y), whereAt(X, Y));
}
/* el letrero bajo el radar: el barrio en grande; debajo, el sitio o la calle, la ciudad y la hora (de cinco en cinco minutos). Al entrar a otro barrio, resalta un momento */
let ub = '', us = ''; function letrero(sitio, w) {
  const m = Math.floor(G.tod * 12 + 1e-6) * 5, h = Math.floor(m / 60) % 24, b = w[0] || (sitio ? sitio[0] : 'Pereira'), donde = sitio && sitio[0] !== b ? sitio[0] : w[2], s = [donde, w[1], String(h).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')].filter(Boolean).join(' · ');
  if (b !== ub) { el.sb.textContent = b; if (ub) { el.sb.classList.remove('nuevo'); void el.sb.offsetWidth; el.sb.classList.add('nuevo'); } ub = b; } if (s !== us) el.ss.textContent = us = s;
}
