/* Los Willys, los camperos del Eje Cafetero: tres quedan parqueados en Pereira (y uno en La Florida) para montarse y manejarlos.
   Andan con la misma mecánica de los demás carros (conducir.js, trafico.js), pero se dibujan aquí, porque son abiertos y se ve a quien maneja.
   La forma es la del campero clásico: trompa angosta de rejilla vertical, guardafangos planos, parabrisas abatible y platón con bancas. */
import * as THREE from 'three';
import { gz, gzDraw, nearRoad } from '../world.js';
import { G } from '../gfx/scene.js';
import { tex } from '../gfx/landmarks.js';
import { mergeStatic } from '../gfx/merge.js';
import { TRA, coloca } from './trafico.js';
import { listaEn, pisoEn } from './colision.js';
import { PER, animaPersona } from './persona.js';
import { HU, huesos, dobla, guarda, limpiaEscala } from './escalar.js';

export const WMOD = { marca: 'Willys', n: 'CJ', L: 3.5, W: 1.56, H: 1.75, wf: 1.02, wr: -1.0, r: .37 };
/* dónde amanecen: punto, y si va arrimado a la calle más cercana */
const CASAS = [{ n: 'olaya', p: [2826, 2914], h: 1.69, c: 0xb3261e }, { n: 'exquisita', p: [2103, 3778], c: 0x1f4f9a }, { n: 'lago', p: [5190, 4700], c: 0xe0b21c }, { n: 'florida', p: [12196, -2776], h: 1.8, c: 0x2f7a3f }];
export const WIL = { listo: false, casas: CASAS, g: [] };

function arma(color) {
  const g = new THREE.Group(), std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .45, metalness: .15 }, o)), pin = std(color, { side: THREE.DoubleSide }), neg = std(0x1b1b1d, { roughness: .8, metalness: 0 }), cro = std(0xc9ccd0, { metalness: .8, roughness: .3 }), sil = std(0x6b4a2f, { roughness: .8, metalness: 0 }), vid = new THREE.MeshStandardMaterial({ color: 0xa9c3c9, transparent: true, opacity: .28, roughness: .05 }), faro = std(0xfffbe8, { emissive: 0xfff2c8, emissiveIntensity: .25 }), rojo = std(0xb81d18, { emissive: 0xb81d18, emissiveIntensity: .2 });
  const c = (x0, x1, y0, y1, z0, z1, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); q.castShadow = q.receiveShadow = true; g.add(q); return q; }, par = (f) => { f(1); f(-1); };
  const barra = (a, b, r, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 7), m); q.position.copy(A).add(B).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); q.castShadow = true; g.add(q); };
  c(-1.6, 1.62, .4, .5, -.34, .34, neg);                                                    /* chasis */
  /* trompa: capó angosto que se cierra hacia delante, y la rejilla con sus ranuras y las farolas redondas */
  { const s = new THREE.Shape(); s.moveTo(.42, -.5); s.lineTo(1.5, -.4); s.lineTo(1.5, .4); s.lineTo(.42, .5); const q = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .46, bevelEnabled: true, bevelSize: .03, bevelThickness: .04, bevelSegments: 2 }).rotateX(-Math.PI / 2), pin); q.position.y = .54; q.castShadow = true; g.add(q); }
  c(1.5, 1.56, .5, 1.03, -.44, .44, pin); for (let k = -4; k <= 4; k++) c(1.555, 1.57, .62, .96, k * .06 - .016, k * .06 + .016, neg); par(s => { const f = new THREE.Mesh(new THREE.CylinderGeometry(.095, .095, .06, 16).rotateZ(Math.PI / 2), faro), a = new THREE.Mesh(new THREE.TorusGeometry(.1, .014, 6, 18).rotateY(Math.PI / 2), cro); f.position.set(1.57, .84, s * .345); a.position.set(1.6, .84, s * .345); g.add(f, a); });
  c(1.66, 1.75, .44, .58, -.72, .72, cro); par(s => c(1.5, 1.68, .47, .55, s * .3 - .04, s * .3 + .04, neg));
  /* guardafangos planos, bien del Willys; estribo y caja abierta */
  par(s => { const z = [s * .42, s * .78].sort((a, b) => a - b); c(.62, 1.5, .84, .88, ...z, pin); const p = c(.36, .7, .62, .66, ...z, pin); p.rotation.z = -.72; p.position.set(.52, .72, s * .6); c(1.44, 1.5, .7, .88, ...z, pin); });
  c(-1.6, .44, .48, .55, -.76, .76, pin); par(s => { c(-1.6, -.42, .55, 1.03, s * .75 - .02, s * .75 + .02, pin); c(-.42, .34, .55, .74, s * .75 - .02, s * .75 + .02, pin); const q = c(-.62, -.36, .72, 1.03, s * .75 - .02, s * .75 + .02, pin); q.rotation.z = .5; q.position.y = .82; c(-1.45, -.55, .72, 1.02, s * .48 - .16, s * .48 + .24 * (s > 0 ? 1 : 1), pin); c(-1.5, -.62, 1.02, 1.09, s * .54 - .18, s * .54 + .18, sil); });
  c(-1.62, -1.58, .55, 1.03, -.76, .76, pin); c(.36, .44, .5, 1.06, -.76, .76, pin); c(.3, .36, .94, 1.08, -.7, .7, neg);
  /* sillas de adelante, volante y palanca */
  par(s => { c(-.42, .02, .74, .86, s * .36 - .22, s * .36 + .22, sil); const e = c(-.5, -.42, .84, 1.28, s * .36 - .22, s * .36 + .22, sil); e.rotation.z = .16; c(-.36, -.04, .55, .74, s * .36 - .18, s * .36 + .18, neg); });
  { const v = new THREE.Mesh(new THREE.TorusGeometry(.19, .016, 8, 26), neg); v.position.set(.17, 1.12, -.36); v.rotation.set(0, Math.PI / 2, 0); v.rotateX(-.5); g.add(v); barra([.17, 1.12, -.36], [.36, .92, -.36], .02, neg); for (const a of [.2, 2.3, 4.4]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .19, 5), cro); q.position.copy(v.position); q.quaternion.copy(v.quaternion); q.rotateZ(a); q.translateY(.095); g.add(q); } barra([.1, .55, 0], [-.02, .92, .02], .012, cro); }
  /* parabrisas de marco plano y la carpa sobre sus arcos */
  c(.38, .43, 1.06, 1.12, -.7, .7, pin); c(.38, .43, 1.66, 1.72, -.7, .7, pin); for (const z of [-.7, 0, .7]) c(.38, .43, 1.06, 1.72, z - .025, z + .025, pin); { const q = c(.4, .41, 1.12, 1.66, -.68, .68, vid); q.castShadow = false; }
  const lona = std(0xd8cba6, { roughness: 1, metalness: 0, side: THREE.DoubleSide }); par(s => { for (const x of [-1.55, -.58]) barra([x, 1.0, s * .73], [x, 1.78, s * .68], .018, neg); }); { const q = c(-1.62, .46, 1.78, 1.825, -.74, .74, lona); q.receiveShadow = true; } par(s => c(-1.62, .4, 1.68, 1.79, s * .735 - .008, s * .735 + .008, lona));
  /* repuesto atrás, canecas de luz y placas */
  { const r = rueda(); r.scale.setScalar(.96); r.rotation.y = Math.PI / 2; r.position.set(-1.72, .92, .22); g.add(r); } par(s => c(-1.64, -1.61, .84, .93, s * .64 - .05, s * .64 + .05, rojo));
  { const t = tex(128, 64, (x, w, h) => { x.fillStyle = '#f2c61f'; x.fillRect(0, 0, w, h); x.fillStyle = '#16161a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 40px "Barlow Condensed","Arial Narrow",sans-serif'; x.fillText('WLP 045', w / 2, h / 2 + 3); }), m = std(0xffffff, { map: t }); c(1.75, 1.76, .43, .59, -.16, .16, m).rotation.y = 0; c(-1.645, -1.63, .6, .75, -.55, -.25, m); }
  const o = mergeStatic(g); o.name = 'willys'; o.traverse(q => { q.userData.sinChoque = true; }); o.ru = [[WMOD.wf, -.62], [WMOD.wf, .62], [WMOD.wr, -.62], [WMOD.wr, .62]].map(([x, z], k) => { const e = new THREE.Group(), r = rueda(); e.position.set(x, WMOD.r, z); e.add(r); e.traverse(q => { q.userData.sinChoque = true; }); o.add(e); return { e, r, del: k < 2 }; });
  o.matrixAutoUpdate = false; o.visible = false; G.scene.add(o); return o;
}
let GR = null;
function rueda() {
  if (!GR) { const g = new THREE.Group(), n = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: .95 }), b = new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: .5 }); const t = new THREE.Mesh(new THREE.CylinderGeometry(.37, .37, .17, 20).rotateX(Math.PI / 2), n); t.castShadow = true; g.add(t); const l = new THREE.Mesh(new THREE.CylinderGeometry(.21, .21, .18, 16).rotateX(Math.PI / 2), b); g.add(l); const c = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .2, 10).rotateX(Math.PI / 2), n); g.add(c); for (let k = 0; k < 20; k++) { const q = new THREE.Mesh(new THREE.BoxGeometry(.05, .03, .18), n), a = k * Math.PI / 10; q.position.set(Math.cos(a) * .375, Math.sin(a) * .375, 0); q.rotation.z = a + Math.PI / 2; g.add(q); } GR = mergeStatic(g); }
  return GR.clone();
}

/* arrimado al sardinel de la calle más cercana, en el sentido en que va */
function sitio(c) {
  if (c.s) return c.s; let [x, y] = c.p, h = c.h; if (h == null) { const r = nearRoad(x, y, 2, 45); h = .3; if (r) { const l = Math.hypot(r.ex, r.ey) || 1, ex = r.ex / l, ey = r.ey / l, sd = (x - r.px) * ey - (y - r.py) * ex < 0 ? -1 : 1, o = Math.max(.9, r.hw - .95) * sd; x = r.px + ey * o; y = r.py - ex * o; h = Math.atan2(ex * sd, ey * sd); } }
  return c.s = { x, y, h, z: Math.max(gz(x, y), gzDraw(x, y)) + .12 };
}
/* el Willys de la misión: el del Olaya, esté donde esté */
export function dondeWillys() { const c = CASAS[0], s = c.auto || sitio(c); return [s.x + Math.cos(s.h) * 2.2, s.y - Math.sin(s.h) * 2.2, s.h - Math.PI / 2, s.z + .1]; }
export const aqui = () => CASAS.filter(c => c.auto && c.auto !== TRA.mio).map(c => ({ x: c.auto.x, y: c.auto.y }));

export function pasoWillys(x, y) {
  CASAS.forEach((c, i) => { const s = sitio(c); let a = c.auto;
    if (a && a !== TRA.mio && !TRA.sueltos.includes(a)) a = c.auto = null;
    if (!a && Math.hypot(s.x - x, s.y - y) < 190) { a = c.auto = { willys: true, moto: false, k: 0, col: 0, taxi: false, pla: 0, L: WMOD.L, W: WMOD.W, H: WMOD.H, x: s.x, y: s.y, z: s.z, h: s.h, v: 0, pend: 0, lado: 0, m: new THREE.Matrix4(), gx: 0, gy: 0, freno: 0, casa: c, posa: 1 }; TRA.sueltos.push(a); coloca(a); }
    if (a && a.posa && listaEn(a.x, a.y)) { const b = 1, hx = Math.sin(a.h) * b, hy = Math.cos(a.h) * b, f = pisoEn(a.x + hx, a.y + hy, a.z + .6, 1), t = pisoEn(a.x - hx, a.y - hy, a.z + .6, 1); if (f !== null && t !== null) { a.z = (f + t) / 2; a.pend = Math.atan2(f - t, 2 * b); coloca(a); a.posa = 0; } }
    let g = WIL.g[i]; const cerca = a && Math.hypot(a.x - G.camera.position.x, a.y + G.camera.position.z) < 420; if (!cerca) { if (g) g.visible = false; return; } if (!g) g = WIL.g[i] = arma(c.c); g.visible = true; g.matrix.copy(a.m); g.matrixWorldNeedsUpdate = true;
    for (const r of g.ru) { r.e.rotation.y = r.del ? -(a.vira || 0) : 0; r.r.rotation.z = -(a.rod || 0); r.r.matrixAutoUpdate = true; } });
}
/* quien maneja, sentado al volante */
const SILLA = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-.2, .3, -.36), Q = new THREE.Matrix4(), T = new THREE.Vector3(), PO = new THREE.Vector3(), ESC1 = new THREE.Vector3();
export function alVolante(A, dt) {
  limpiaEscala(); PER.modelo.rotation.set(0, 0, 0); PER.modelo.position.set(0, 0, 0); animaPersona(dt, { v: 0, aire: false, salto: -1, caida: 0, tierra: 9, golpe: 0, ocio: 0, sentado: true }); PER.mancha.visible = false; Q.multiplyMatrices(A.m, SILLA).decompose(PER.group.position, PER.group.quaternion, ESC1); PER.group.updateMatrixWorld(true);
  if (!huesos()) return; guarda(['LUpperArm', 'LForearm', 'LHand', 'RUpperArm', 'RForearm', 'RHand']); const g = (A.vira || 0) * 2.2; for (const s of [-1, 1]) { const L = s < 0 ? 'L' : 'R', a = g + (s < 0 ? Math.PI - .35 : .35); T.set(.1 + Math.sin(a) * .08, 1.15 + Math.sin(a) * .17, -.36 + Math.cos(a) * .18).applyMatrix4(A.m); PO.set(-.2, -1, s * .6).transformDirection(A.m); dobla(HU[L + 'UpperArm'], HU[L + 'Forearm'], HU[L + 'Hand'], T, PO, 1); }
}
