/* La segunda tanda de misiones: correr en La Julita, ver despegar un avión, nadar en la Villa Olímpica, subir al Alto del Oso, comerse un cholao,
   ir a La Florida, manejar un Willys, tomar avena en La Exquisita, darles de comer a las aves de La Pradera y jugar en Canaán.
   La lista, el marcador y las piezas comunes (sentarse, comer) están en misiones.js, que llama a preparaMis2, accionMis2 y pasoMis2. */
import * as THREE from 'three';
import { clamp, angDiff } from '../util.js';
import { G } from '../gfx/scene.js';
import { SIT2, sirve2 } from './sitios2.js';
import { FLO } from '../gfx/laflorida.js';
import { MIRA } from '../gfx/mirador.js';
import { VUELO } from '../gfx/matecanaavion.js';
import { PER } from './persona.js';
import { HU, huesos, dobla, guarda } from './escalar.js';
import { TRA } from './trafico.js';
import { pasoWillys, dondeWillys, aqui } from './willys.js';
import { AVES, preparaAves, pasoAves, echaMaiz } from './aves.js';

const JUL = { x: 3800, y: 2010, r: 430, m: 500, ini: [3731, 2003, 2.9] }, KW = 1000, NMAIZ = 5, META = 50, GOLES = 3;
const LAGO = { x: 5279, y: 4721.1, h: .73 };
export const MIS2 = [
  { id: 'julita', t: 'Ir a correr a La Julita', d: 'Corre ' + JUL.m + ' m por las vías del sector: Mayús, o la palanca a fondo', sitio: () => JUL.ini },
  { id: 'aviones', t: 'Ver aviones despegar', d: 'En la banca junto a la pista del aeropuerto Matecaña', sitio: () => MIRA.llega },
  { id: 'nadar', t: 'Nadar en la Villa Olímpica', d: 'Nada ' + META + ' m en la piscina olímpica', sitio: () => SIT2.piscina && SIT2.piscina.llega },
  { id: 'oso', t: 'Ir al Alto del Oso', d: 'El mirador de la Virgen, arriba de Dosquebradas', sitio: () => SIT2.oso && SIT2.oso.llega },
  { id: 'cholao', t: 'Comerse un cholao Peter', d: 'En la plazoleta del parque La Rebeca', sitio: () => SIT2.peter && SIT2.peter.llega },
  { id: 'florida', t: 'Irse a La Florida', d: 'El pueblo del valle del Otún; siéntate en la banca del letrero', sitio: () => FLO.sitio && FLO.sitio.llega },
  { id: 'willys', t: 'Manejar un Willys', d: 'Hay uno rojo junto al Parque Olaya; dale una vuelta de 1 km', sitio: () => dondeWillys() },
  { id: 'avena', t: 'Tomar avena en La Exquisita', d: 'Panadería de la calle 28, en el centro', sitio: () => SIT2.exquisita && SIT2.exquisita.llega },
  { id: 'aves', t: 'Dar de comer a las aves', d: 'En el Lago de La Pradera: echa ' + NMAIZ + ' puñados de maíz', sitio: () => [LAGO.x - Math.sin(LAGO.h) * 3.2, LAGO.y - Math.cos(LAGO.h) * 3.2, LAGO.h] },
  { id: 'canaan', t: 'Jugar en Canaán', d: 'Cancha sintética: haz ' + GOLES + ' goles en el arco del norte', sitio: () => SIT2.canaan && SIT2.canaan.llega },
];
export const M2 = { corrido: 0, nadado: 0, km: 0, maiz: 0, goles: 0, bal: null };
let API = null, YO = null, X = null;
export function preparaMis2(api, yo, x) { API = api; YO = yo; X = x; }
const lejosDe = (x, y) => Math.hypot(YO.x - x, YO.y - y), cerca = (p, r, dz = 1.6) => p && lejosDe(p.x, p.y) < r && (p.z == null || Math.abs(YO.z - p.z) < dz);
export const sitio2De = (x, y) => { const en = (p, r) => p && Math.hypot(p.x - x, p.y - y) < r; return en(SIT2.piscina, 75) ? ['Piscinas', 'Villa Olímpica'] : en(SIT2.canaan, 95) ? ['Canaán', 'Canchas sintéticas'] : en(SIT2.oso, 90) ? ['Alto del Oso', 'Dosquebradas'] : en(SIT2.exquisita, 12) ? ['La Exquisita', 'Calle 28'] : y < -1000 ? ['La Florida', 'Valle del Otún'] : null; };
export const puntos2 = () => { const L = [], h = X.hechas, si = (p, x) => p && L.push(x || { x: p.x, y: p.y, z: p.z }); si(MIRA.puesto); si(SIT2.oso); si(SIT2.peter); si(SIT2.exquisita); if (FLO.sitio) si(FLO.sitio.puesto); if (SIT2.piscina) L.push({ x: SIT2.piscina.x, y: SIT2.piscina.y, z: SIT2.piscina.z }); L.push({ x: LAGO.x, y: LAGO.y }); if (!h.has('willys')) for (const w of aqui()) L.push(w); return L; };

/* ───────── nadar ───────── crol por la superficie; quieto, se queda flotando de pie */
let fase = 0, ten = 0; const T = new THREE.Vector3(), PO = new THREE.Vector3(), S0 = new THREE.Vector3();
function entraAgua() {
  const p = SIT2.piscina, q = p.q; YO.modo = 'nado'; YO.vx = YO.vy = YO.vz = YO.v = 0; YO.aire = false; YO.lado = 0; YO.cam.n = 0; YO.cam.quieta = 9; ten = 0; let vel = 0;
  const [a0, b0] = p.inv(YO.x, YO.y), a = clamp(a0, q[0] + 1, q[1] - 1.2), b = clamp(b0, q[2] + .8, q[3] - .8); [YO.x, YO.y] = p.f(a, b);
  YO.otro = { ojo: () => [YO.x + Math.sin(YO.h) * .9 * ten, YO.y + Math.cos(YO.h) * .9 * ten, YO.z + .28],
    paso(dt) { const m = API.oscuro() ? { x: 0, y: 0, l: 0 } : API.mando(), cy = Math.cos(YO.cam.yaw), sy = Math.sin(YO.cam.yaw), dx = m.x * cy + m.y * sy, dy = -m.x * sy + m.y * cy, vm = m.l > .05 ? (m.corre ? 2.3 : 1.35) : 0;
      if (vm) YO.h += angDiff(Math.atan2(dx, dy), YO.h) * (1 - Math.exp(-dt * 3.2)); vel += (vm - vel) * (1 - Math.exp(-dt * (vm > vel ? 1.8 : 1.1))); ten += ((vel > .35 ? 1 : 0) - ten) * (1 - Math.exp(-dt * 3)); fase += dt * (1.2 + vel * 2.1);
      const x0 = YO.x, y0 = YO.y, [a2, b2] = p.inv(YO.x + Math.sin(YO.h) * vel * dt, YO.y + Math.cos(YO.h) * vel * dt); [YO.x, YO.y] = p.f(clamp(a2, q[0] + .9, q[1] - .9), clamp(b2, q[2] + .5, q[3] - .5)); const d = Math.hypot(YO.x - x0, YO.y - y0); if (d < vel * dt * .5) vel *= .9; M2.nadado += Math.min(d, vel * dt * 1.2);
      YO.z = YO.zv = p.za + Math.sin(fase * .7) * .025; YO.v = 0; if (M2.nadado >= META) X.hecha('nadar'); API.info('Nadando · ' + Math.floor(M2.nadado) + ' m' + (X.hechas.has('nadar') ? '' : ' de ' + META)); API.accion('Salir del agua', 'Mayús: nadar más rápido', saleAgua); },
    posa: posaNado, tecla: c => c === 'Space' };
}
function saleAgua() { const p = SIT2.piscina, q = p.q; API.pasa(() => { YO.otro = null; YO.modo = 'pie'; PER.modelo.rotation.x = 0; PER.modelo.position.set(0, 0, 0); const [a, b] = p.inv(YO.x, YO.y), s = b > 0 ? q[3] + 1.6 : q[2] - 1.6, [x, y] = p.f(clamp(a, q[0] + 1, q[1] - 7), s); API.pon(x, y, p.z + .03, YO.h); }); }
export function sueltaNado() { if (PER.modelo && PER.modelo.rotation.x) { PER.modelo.rotation.x = 0; PER.modelo.position.set(0, 0, 0); } }
function posaNado() {
  /* tendido boca abajo a ras del agua; al parar, el cuerpo se hunde de pie y solo asoma la cabeza */
  const o = PER.modelo, k = ten; o.rotation.x = k * 1.5; o.position.set(0, -1.42 * (1 - k) - .1 * k, -.95 * k); PER.mancha.visible = false; PER.group.updateMatrixWorld(true); if (!huesos()) return;
  guarda(['Head', 'LUpperArm', 'LForearm', 'LHand', 'RUpperArm', 'RForearm', 'RHand', 'LThigh', 'LCalf', 'LFoot', 'RThigh', 'RCalf', 'RFoot']); const fx = Math.sin(YO.h), fy = Math.cos(YO.h), rx = fy, ry = -fx, pon = (v, a, b, z) => v.set(S0.x + fx * a + rx * b, S0.y + z, S0.z - fy * a - ry * b);
  for (const s of [-1, 1]) { const L = s < 0 ? 'L' : 'R', f = fase * 2.3 + (s < 0 ? Math.PI : 0); HU[L + 'UpperArm'].getWorldPosition(S0);
    const c = Math.cos(f), e = Math.sin(f), al = .54; if (k > .5) { pon(T, c * al, s * (.1 + (e > 0 ? .14 : 0)), e * (e > 0 ? .34 : .44)); PO.set(rx * s * (e > 0 ? .5 : 1) - fx * .2, e > 0 ? 1.4 : .3, -(ry * s * (e > 0 ? .5 : 1) - fy * .2)); } else { pon(T, .28 + Math.sin(f * .5) * .08, s * (.36 + Math.cos(f * .5) * .12), -.16); PO.set(rx * s, -.8, -ry * s); } dobla(HU[L + 'UpperArm'], HU[L + 'Forearm'], HU[L + 'Hand'], T, PO, 1);
    HU[L + 'Thigh'].getWorldPosition(S0); const p = Math.sin(f * 2.2); if (k > .5) { pon(T, -.84, 0, p * .15 - .02); PO.set(0, -1, 0); } else { pon(T, p * .16, s * .1, -.8); PO.set(fx, .1, -fy); } dobla(HU[L + 'Thigh'], HU[L + 'Calf'], HU[L + 'Foot'], T, PO, 1); }
}

/* ───────── la cancha de Canaán ───────── balón, arquero y dos defensas en metros de la cancha: a, hacia el arco del norte; b, al oriente */
let IM = null, J = [], tg = 0, ng = 0, pat = 0; const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), U = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
function preparaCancha() {
  if (IM) return; const g = new THREE.Group(), mt = () => new THREE.MeshStandardMaterial({ roughness: .8 }), inst = (n, geo, c) => { const m = IM[n] = new THREE.InstancedMesh(geo, mt(), c); m.castShadow = true; m.frustumCulled = false; g.add(m); }; IM = { g }; g.name = 'partido';
  J = [{ a: 41, b: 0, h: 0, v: 0, f: 0, arq: true, c: 0x1f9a55, p: 0x15151a, piel: 0xa8744e }, { a: 22, b: -7, h: 0, v: 0, f: 1, c: 0x2464a8, p: 0xf1f1ee, piel: 0x6b4530 }, { a: 27, b: 8, h: 0, v: 0, f: 2, c: 0x2464a8, p: 0xf1f1ee, piel: 0xc08a62 }]; const n = J.length;
  inst('torso', new THREE.CapsuleGeometry(.17, .3, 3, 8).scale(1.15, 1, .72), n); inst('cad', new THREE.CapsuleGeometry(.16, .1, 2, 8).scale(1, 1, .75), n); inst('cab', new THREE.SphereGeometry(.115, 12, 9).scale(.92, 1.15, 1), n); inst('pelo', new THREE.SphereGeometry(.12, 10, 6, 0, 6.3, 0, 1.5).scale(.95, 1.12, 1.03), n); inst('brazo', new THREE.CapsuleGeometry(.05, .48, 2, 6).translate(0, -.27, 0), n * 2); inst('muslo', new THREE.CapsuleGeometry(.082, .3, 2, 7).translate(0, -.2, 0), n * 2); inst('pierna', new THREE.CapsuleGeometry(.058, .32, 2, 7).translate(0, -.21, 0), n * 2);
  J.forEach((j, i) => { IM.torso.setColorAt(i, col.set(j.c)); IM.cad.setColorAt(i, col.set(j.p)); IM.cab.setColorAt(i, col.set(j.piel)); IM.pelo.setColorAt(i, col.set(0x17110d)); for (const q of [0, 1]) { IM.brazo.setColorAt(i * 2 + q, col.set(j.arq ? j.c : j.piel)); IM.muslo.setColorAt(i * 2 + q, col.set(j.piel)); IM.pierna.setColorAt(i * 2 + q, col.set(j.c)); } });
  const t = document.createElement('canvas'); t.width = 128; t.height = 64; { const c = t.getContext('2d'); c.fillStyle = '#f6f6f2'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#1b1b1f'; for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) { c.beginPath(); c.arc(x * 22 + (y & 1) * 11 + 8, y * 22 + 10, 5.5, 0, 7); c.fill(); } } const tx = new THREE.CanvasTexture(t); tx.colorSpace = THREE.SRGBColorSpace; const b = IM.bal = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), new THREE.MeshStandardMaterial({ map: tx, roughness: .45 })); b.castShadow = true; g.add(b); G.scene.add(g); saca();
}
function saca() { M2.bal = { a: 0, b: 0, z: .12, va: 0, vb: 0, vz: 0 }; ng = 0; }
function patea() { const B = M2.bal, h = YO.cam.yaw, u = SIT2.canaan.f, dx = Math.sin(h), dy = Math.cos(h), a = dx * u.u[0] + dy * u.u[1], b = dx * u.v[0] + dy * u.v[1], v = 17 + Math.min(5, YO.v); B.va = a * v; B.vb = b * v; B.vz = 2.6 + clamp(YO.cam.pitch + .25, 0, .5) * 9; pat = .35; YO.h = h; }
function pasoCancha(dt) {
  const C = SIT2.canaan, c = C.c; preparaCancha(); dt = Math.min(dt, .05); const B = M2.bal, [ya, yb] = C.inv(YO.x, YO.y), pie = YO.modo === 'pie' && Math.abs(YO.z - C.z) < 1, dentro = pie && Math.abs(ya) < c.L / 2 + 1 && Math.abs(yb) < c.W / 2 + 1, A = c.L / 2 - .25, W2 = c.W / 2 + 1.4; tg += dt; pat -= dt;
  const vy = [YO.vx * C.f.u[0] + YO.vy * C.f.u[1], YO.vx * C.f.v[0] + YO.vy * C.f.v[1]], sp = Math.hypot(...vy);
  /* el toque de quien juega: al correr contra el balón se lo lleva por delante */
  const da = B.a - ya, db = B.b - yb, d = Math.hypot(da, db);
  if (dentro && !ng && pat <= 0 && B.z < .8 && d < .62) { const nx = sp > .3 ? vy[0] / sp : da / (d || 1), ny = sp > .3 ? vy[1] / sp : db / (d || 1), v = Math.max(1.6, sp * 1.22); B.va = nx * v + da * 1.2; B.vb = ny * v + db * 1.2; }
  /* vuelo y rebotes */
  B.vz -= 9.8 * dt; B.a += B.va * dt; B.b += B.vb * dt; B.z += B.vz * dt; if (B.z < .12) { B.z = .12; B.vz = B.vz < -1.2 ? -B.vz * .52 : 0; } const ro = Math.exp(-dt * (B.z < .14 ? .75 : .1)); B.va *= ro; B.vb *= ro;
  if (Math.abs(B.b) > W2) { B.b = Math.sign(B.b) * W2; B.vb *= -.55; } const enArco = Math.abs(B.b) < C.wa - .1 && B.z < C.ha - .08;
  if (Math.abs(B.a) > A + .12) { const s = Math.sign(B.a); if (enArco && !ng) { ng = 1.9; if (s > 0) { M2.goles++; API.flash(M2.goles < GOLES && !X.hechas.has('canaan') ? '¡Gol! Llevas ' + M2.goles + ' de ' + GOLES : '¡Golazo!'); if (M2.goles >= GOLES) X.hecha('canaan'); } else API.flash('Ese era tu arco: ataca el del norte'); }
    if (ng) { if (Math.abs(B.a) > A + 1.25) { B.a = s * (A + 1.25); B.va *= -.1; } B.va *= .9; B.vb *= .8; } else if (Math.abs(B.a) > A + 1.6) { B.a = s * (A + 1.6); B.va *= -.5; } }
  if (ng > 0 && (ng -= dt) <= 0) saca();
  /* rivales */
  J.forEach((j, i) => { let a, b, v; if (j.arq) { a = 40.6; b = clamp(B.b * .5 + (B.a > 24 ? clamp(B.b, -2.4, 2.4) * .5 : 0), -2.5, 2.5); v = 3.1; } else { const otro = J[3 - i], mio = Math.hypot(B.a - j.a, B.b - j.b) <= Math.hypot(B.a - otro.a, B.b - otro.b); if (B.a > 4 && mio && dentro) { a = B.a + .3; b = B.b; v = 3.7; } else { a = clamp(B.a + 13, 16, 33); b = clamp(B.b * .5 + (i === 1 ? -5 : 5), -18, 18); v = 3; } }
    const x = a - j.a, y = b - j.b, l = Math.hypot(x, y), vm = l < .3 ? 0 : Math.min(v, l * 2.5); j.v += (vm - j.v) * (1 - Math.exp(-dt * 5)); if (l > .05) { j.a += x / l * Math.min(l, j.v * dt); j.b += y / l * Math.min(l, j.v * dt); } const hh = !j.arq && j.v > 1 ? Math.atan2(y, x) : Math.atan2(B.b - j.b, B.a - j.a); j.h += angDiff(hh, j.h) * (1 - Math.exp(-dt * 8)); j.f += dt * j.v * 2.9;
    const ea = B.a - j.a, eb = B.b - j.b, e = Math.hypot(ea, eb); if (!ng && e < (j.arq ? .72 : .6) && B.z < (j.arq ? 2.1 : 1) && (j.t || 0) < tg) { j.t = tg + .9; if (j.arq) { B.va = -7 - Math.random() * 4; B.vb = (B.b >= j.b ? 1 : -1) * (3 + Math.random() * 5); B.vz = 2.5; } else { B.va = -6 - Math.random() * 3; B.vb = (Math.random() - .5) * 10; B.vz = 1; } } });
  dibuja(C, dt);
  if (dentro && !ng && d < 1.7 && B.z < 1.2) API.accion('Patear al arco', 'El balón sale hacia donde miras', patea); if (dentro) API.info('Canaán · ' + (X.hechas.has('canaan') ? M2.goles + (M2.goles === 1 ? ' gol' : ' goles') : M2.goles + ' de ' + GOLES + ' goles') + ' · ataca el arco del norte');
}
function dibuja(C, dt) {
  const r = Math.atan2(C.f.u[0], C.f.u[1]), B = M2.bal, [bx, by] = C.f(B.a, B.b); IM.bal.position.set(bx, C.z + B.z, -by); { const wx = B.va * C.f.u[0] + B.vb * C.f.v[0], wy = B.va * C.f.u[1] + B.vb * C.f.v[1], v = Math.hypot(wx, wy); if (v > .05) { Q.setFromAxisAngle(V.set(-wy / v, 0, -wx / v), -v * dt / .12); IM.bal.quaternion.premultiply(Q); } }
  J.forEach((j, i) => { const [x, y] = C.f(j.a, j.b), h = r + j.h, z = C.z, sw = Math.sin(j.f) * clamp(j.v / 4, 0, 1) * .85, bo = Math.abs(Math.cos(j.f)) * j.v * .012; Q.setFromEuler(E.set(0, Math.PI - h, 0)); const P = (n, k, dx, dy, dz, rx, rz) => { V.set(dx, dy, dz).applyQuaternion(Q); Q2.setFromEuler(E.set(rx, 0, rz || 0)).premultiply(Q); M4.compose(V.add(S0.set(x, z + bo, -y)), Q2, U); IM[n].setMatrixAt(k, M4); };
    P('torso', i, 0, 1.2, 0, j.v * .03); P('cad', i, 0, .92, 0, 0); P('cab', i, 0, 1.63, .03, 0); P('pelo', i, 0, 1.65, .02, 0); for (const q of [0, 1]) { const s = q ? 1 : -1, w = sw * s, ro = Math.max(0, -Math.sin(j.f + (q ? .9 : .9 + Math.PI))) * clamp(j.v / 4, 0, 1) * 1.1; if (j.arq) P('brazo', i * 2 + q, s * .23, 1.42, 0, -.5, s * .75); else P('brazo', i * 2 + q, s * .23, 1.42, 0, w * .9, s * .12); P('muslo', i * 2 + q, s * .1, .88, 0, -w, 0); const ky = .88 - Math.cos(w) * .42, kz = Math.sin(w) * .42; P('pierna', i * 2 + q, s * .1, ky, kz, -w + ro, 0); } }); for (const n of ['torso', 'cad', 'cab', 'pelo', 'brazo', 'muslo', 'pierna']) IM[n].instanceMatrix.needsUpdate = true;
}

/* ───────── lo que se puede hacer aquí, a pie ───────── */
export function accionMis2() {
  const p = SIT2.piscina; if (p) { const [a, b] = p.inv(YO.x, YO.y), q = p.q; if (a > q[0] - 2.2 && a < q[1] + 2.2 && b > q[2] - 2.2 && b < q[3] + 2.2 && Math.abs(YO.z - p.z) < 1.8) { API.accion('Nadar', 'Piscina olímpica · ' + META + ' m para cumplir la misión', () => API.pasa(() => { M2.nadado = X.hechas.has('nadar') ? M2.nadado : 0; entraAgua(); YO.cam.yaw = YO.h = b > 0 && a > q[1] - 6 ? Math.atan2(-p.f.u[0], -p.f.u[1]) : Math.atan2(-p.f.u[0], -p.f.u[1]); if (a < 0) YO.cam.yaw = YO.h = Math.atan2(p.f.u[0], p.f.u[1]); YO.cam.pitch = -.2; })); return true; } }
  if (cerca(MIRA.puesto, 3)) { API.accion('Sentarte a ver aviones', 'Pista del aeropuerto Matecaña', () => X.sienta({ p: MIRA.puesto, sale: MIRA.sale, n: 1, fov: 46, pitch: 0, txt: 'Levantarte', sub: 'El avión ya está en la cabecera', listo: '¡Qué despegue!', ini: () => VUELO.pide(), paso: (t, dt) => { VUELO.paso(); const v = VUELO.m && VUELO.m.position, u = VUELO.seg(); if (YO.cam.quieta > 2.5 && v && v.y > -100) { const x = v.x - MIRA.puesto.x, y = -v.z - MIRA.puesto.y, k = 1 - Math.exp(-dt * 2.2); YO.cam.yaw += angDiff(Math.atan2(x, y), YO.cam.yaw) * k; YO.cam.pitch += (Math.atan2(v.y - YO.z - 1.2, Math.hypot(x, y)) - YO.cam.pitch) * k; } const fue = u > 70 && t > 10; if (fue) X.hecha('aviones'); API.info(u < 30 ? 'El avión está alineado en la cabecera' : u < 64 ? 'Carrera de despegue…' : u < 105 ? '¡Despegó!' : 'El próximo sale en ' + Math.max(1, Math.round((210 - u) / 60)) + ' min'); return fue; } })); return true; }
  if (cerca(SIT2.oso, 3.4)) { const o = SIT2.oso; API.accion('Mirar la ciudad', 'Alto del Oso · Pereira y Dosquebradas al fondo', () => { YO.h = YO.cam.yaw = o.h; YO.cam.pitch = -.08; YO.cam.n = 0; X.hecha('oso'); }); return true; }
  if ((cerca(SIT2.peter, 2.6) || cerca(SIT2.peter.puesto, 1.6))) { API.accion('Pedir un cholao', 'Cholaos Peter · hielo, fruta y leche condensada', () => X.comida('cholao', SIT2.peter, 'Cholao con todo', SIT2.peter.zt, 'cholao')); return true; }
  if ((cerca(SIT2.exquisita, 3.2) || cerca(SIT2.exquisita.puesto, 1.8))) { API.accion('Pedir una avena', 'La Exquisita · avena fría y un pan', () => X.comida('avena', SIT2.exquisita, 'Avena bien fría con pan', SIT2.exquisita.zt, 'avena')); return true; }
  if (FLO.sitio && cerca(FLO.sitio.puesto, 3)) { API.accion('Sentarte en la banca', 'La Florida · valle del río Otún', () => X.sienta({ p: FLO.sitio.puesto, sale: FLO.sitio.sale, gira: 2.5, pitch: -.05, txt: 'Levantarte', sub: 'Se oye el río', listo: 'Qué buen aire', paso: t => { if (t > 4) X.hecha('florida'); API.info('La Florida · 1.700 m'); return t > 4; } })); return true; }
  if (lejosDe(LAGO.x, LAGO.y) < 2.6) { API.accion('Echar maíz', X.hechas.has('aves') ? 'A las aves del lago' : 'Llevas ' + M2.maiz + ' de ' + NMAIZ + ' puñados', () => { YO.h = LAGO.h; echaMaiz(YO.x, YO.y, YO.z + 1.3, LAGO.h); M2.maiz++; if (M2.maiz >= NMAIZ) X.hecha('aves'); }); return true; }
  return false;
}

export function pasoMis2(dt) {
  pasoWillys(YO.x, YO.y); if (YO.modo !== 'nado') sueltaNado();
  /* correr: cuenta lo que se avance trotando o más rápido, a pie y dentro del sector */
  if (!X.hechas.has('julita') && lejosDe(JUL.x, JUL.y) < JUL.r && YO.modo === 'pie' && !YO.otro) { if (YO.v > 2.6) M2.corrido += YO.v * dt; if (M2.corrido >= JUL.m) X.hecha('julita'); else if (M2.corrido > 1 || lejosDe(JUL.ini[0], JUL.ini[1]) < 40) API.info('Corre por La Julita · ' + Math.floor(M2.corrido) + ' de ' + JUL.m + ' m'); }
  if (YO.modo === 'carro' && TRA.mio && TRA.mio.willys && !X.hechas.has('willys')) { M2.km += YO.v * dt; if (M2.km >= KW) X.hecha('willys'); else API.info('Willys · llevas ' + Math.floor(M2.km / 10) * 10 + ' de ' + KW + ' m · ' + Math.round(YO.v * 3.6) + ' km/h'); }
  if (lejosDe(LAGO.x, LAGO.y) < 260) { preparaAves([LAGO.x + Math.sin(LAGO.h) * 9, LAGO.y + Math.cos(LAGO.h) * 9]); AVES.grupo.visible = true; pasoAves(dt); } else if (AVES.grupo) AVES.grupo.visible = false;
  const c = SIT2.canaan; if (c && lejosDe(c.x, c.y) < 170) { pasoCancha(dt); IM.g.visible = true; } else if (IM) IM.g.visible = false;
}
export const LUGARES = { JUL, LAGO };
