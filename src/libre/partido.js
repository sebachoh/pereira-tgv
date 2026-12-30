/* El partido del Deportivo Pereira en el Hernán Ramírez Villegas (Mundo Libre): once contra once, balón, tarjeta de tiempo y público en las
   graderías. Dura 90 «minutos» de 0,9 s. Se arma al acercarse al estadio y solo se mueve mientras se está cerca. El resultado es inventado. */
import * as THREE from 'three';
import { clamp, lerp, TAU } from '../util.js';
import { G } from '../gfx/scene.js';
import { C, Z0, oval, T1, R1, N1, H0 } from '../gfx/estadiogradas.js';

export const PART = { listo: false, min: 0, gol: [0, 0], fin: false, grupo: null, fiesta: 0, aviso: '' };
const GOLES = [[21, 0], [49, 1], [76, 0]], MIN = .9, NJ = 23, Z = Z0 + .06;
let J = [], bal = { x: 0, y: 0, z: .11, vx: 0, vy: 0, vz: 0, d: 0, t: 0, meta: null }, IM = {}, reloj = 0, ng = 0, saque = 0, seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), U = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
/* 4-4-2, en metros desde el centro: x a lo ancho, y hacia el arco contrario (−52 el propio) */
const FORM = [[0, -50], [-22, -34], [-8, -37], [8, -37], [22, -34], [-24, -12], [-8, -16], [8, -16], [24, -12], [-7, 4], [8, 6]];

/* el sitio de la persona: tribuna occidental, a la izquierda del centro, en la fila 9 */
export const PUESTO = (() => { const f = Math.PI - .072, a = oval(f, 8 * T1 + .52, H0 + 8 * R1); return { x: a[0], y: a[1], z: a[2], h: Math.atan2(C[0] - a[0], C[1] - a[1]) }; })();
export function preparaPartido() {
  if (PART.listo) return; PART.listo = true; const g = PART.grupo = new THREE.Group(); g.name = 'partido'; const mat = () => new THREE.MeshStandardMaterial({ roughness: .8 }), inst = (n, geo, c) => { const m = new THREE.InstancedMesh(geo, mat(), c); m.castShadow = true; m.frustumCulled = false; IM[n] = m; g.add(m); return m; };
  inst('torso', new THREE.CapsuleGeometry(.17, .3, 3, 8).scale(1.15, 1, .72), NJ); inst('cad', new THREE.CapsuleGeometry(.16, .1, 2, 8).scale(1, 1, .75), NJ); inst('cab', new THREE.SphereGeometry(.115, 10, 8).scale(.92, 1.15, 1), NJ); inst('pelo', new THREE.SphereGeometry(.12, 10, 6, 0, TAU, 0, 1.5).scale(.95, 1.12, 1.03), NJ);
  inst('brazo', new THREE.CapsuleGeometry(.05, .48, 2, 6).translate(0, -.27, 0), NJ * 2); inst('muslo', new THREE.CapsuleGeometry(.082, .3, 2, 7).translate(0, -.2, 0), NJ * 2); inst('pierna', new THREE.CapsuleGeometry(.058, .32, 2, 7).translate(0, -.21, 0), NJ * 2);
  { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.13, 2), new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: .5 })); b.castShadow = true; g.add(b); IM.bal = b; }
  const PIEL = [0x6b4530, 0x8a5a3c, 0xa8744e, 0xc08a62, 0x54331f], EQ = [{ c: 0xf2c312, p: 0xc8202a, m: 0xf2c312 }, { c: 0xf3f3f0, p: 0x1d2f6f, m: 0xf3f3f0 }], ARQ = [0x1f9a55, 0x8a3fb0]; J = [];
  for (let e = 0; e < 2; e++) FORM.forEach((f, k) => { const s = e ? -1 : 1; J.push({ e, k, bx: f[0] * s, by: f[1] * s, x: f[0] * s, y: f[1] * s * .6 - s * 3, h: e ? Math.PI : 0, v: 0, fa: R() * 6, r: R(), c: k ? EQ[e].c : ARQ[e], p: k ? EQ[e].p : 0x1a1a1c, m: k ? EQ[e].m : ARQ[e], piel: PIEL[(R() * 5) | 0] }); });
  J.push({ e: 2, k: 99, x: 6, y: -6, h: 0, v: 0, fa: 0, r: .5, c: 0x17181b, p: 0x17181b, m: 0x17181b, piel: PIEL[2] });
  J.forEach((j, i) => { IM.torso.setColorAt(i, col.set(j.c)); IM.cad.setColorAt(i, col.set(j.p)); IM.cab.setColorAt(i, col.set(j.piel)); IM.pelo.setColorAt(i, col.set(j.r < .15 ? 0xb08a4a : 0x17110d)); for (const q of [0, 1]) { IM.brazo.setColorAt(i * 2 + q, col.set(j.piel)); IM.muslo.setColorAt(i * 2 + q, col.set(j.p)); IM.pierna.setColorAt(i * 2 + q, col.set(j.m)); } });
  publico(g); saca(0); G.scene.add(g);
}
/* la hinchada: sentada en el anillo bajo, más llena en occidental y oriental, casi toda de amarillo y rojo */
function publico(g) {
  const P = []; for (let k = 0; k < N1; k++) for (let i = 0; i < 620; i++) { const f = i / 620 * TAU, lat = Math.abs(Math.cos(f)); if (R() > (lat > .8 ? .62 : .3) || (k < 5 && Math.abs(Math.atan2(Math.sin(f - Math.PI), Math.cos(f - Math.PI))) < .09)) continue; const a = oval(f, k * T1 + .5, H0 + k * R1); if (Math.hypot(a[0] - PUESTO.x, a[1] - PUESTO.y) < 1.5) continue; P.push(a); }
  const CO = [0xf2c312, 0xf2c312, 0xf2c312, 0xc8202a, 0xc8202a, 0xf3f3f0, 0x24407a, 0x2a2a2e, 0x6a8a5a], PI = [0x8a5a3c, 0xa8744e, 0xc08a62, 0xd0a07a], mk = (geo, n) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .9 }), n); m.frustumCulled = false; return m; }; PART.pub = [0, 1].map(() => new THREE.Group());
  for (const w of [0, 1]) { const L = P.filter((_, i) => i % 2 === w), t = mk(new THREE.CapsuleGeometry(.19, .3, 2, 6).scale(1.1, 1, .75).translate(0, .78, 0), L.length), c = mk(new THREE.SphereGeometry(.12, 7, 6).translate(0, 1.27, 0), L.length), p = mk(new THREE.BoxGeometry(.36, .16, .5).translate(0, .5, .22), L.length);
    L.forEach((a, i) => { E.set(0, Math.PI - Math.atan2(C[0] - a[0], C[1] - a[1]) + (R() - .5) * .3 + Math.PI, 0); Q.setFromEuler(E); const s = .92 + R() * .14; M4.compose(V.set(a[0], a[2] - .03, -a[1]), Q, U.set(s, s, s)); for (const m of [t, c, p]) m.setMatrixAt(i, M4); t.setColorAt(i, col.set(CO[(R() * CO.length) | 0])); c.setColorAt(i, col.set(PI[(R() * 4) | 0])); p.setColorAt(i, col.set([0x2c3a55, 0x22242a, 0x4a4e58][(R() * 3) | 0])); }); U.set(1, 1, 1); PART.pub[w].add(t, c, p); g.add(PART.pub[w]); }
}
export function reinicia() { reloj = 0; ng = 0; PART.gol = [0, 0]; PART.fin = false; PART.min = 0; PART.aviso = 'Empieza el partido'; PART.at = 3; for (const j of J) if (j.k < 11) { j.x = j.bx; j.y = j.by * .6 - (j.e ? -3 : 3); } saca(0); }
function saca(e) { bal.x = bal.y = 0; bal.z = .13; bal.vx = bal.vy = bal.vz = 0; bal.d = e * 11 + 9; bal.t = 1.2; bal.meta = null; saque = 2; const j = J[bal.d]; j.x = 0; j.y = e ? .6 : -.6; }
/* pase raso (o alto si es largo) a un punto */
function patea(x, y, v, alto) { const dx = x - bal.x, dy = y - bal.y, d = Math.hypot(dx, dy) || 1, t = d / v; bal.vx = dx / d * v; bal.vy = dy / d * v; bal.vz = alto ? 4.9 * t : 0; bal.ult = bal.d; bal.d = -1; bal.vuela = t; }
const cerca = (e, x, y, no) => { let b = -1, bd = 1e9; J.forEach((j, i) => { if (j.e !== e || i === no) return; const d = Math.hypot(j.x - x, j.y - y); if (d < bd) { bd = d; b = i; } }); return b; };

export function pasoPartido(dt) {
  if (!PART.listo) return; dt = Math.min(dt, .1); if (!PART.fin) reloj += dt; PART.min = Math.min(90, reloj / MIN); if (PART.at > 0 && (PART.at -= dt) <= 0) PART.aviso = '';
  if (PART.min >= 90 && !PART.fin) { PART.fin = true; PART.aviso = 'Final del partido'; PART.at = 1e9; PART.fiesta = 6; }
  if (saque > 0) saque -= dt;
  /* el balón */
  if (bal.d >= 0) { const j = J[bal.d], s = j.e ? -1 : 1; bal.x = j.x + Math.sin(j.h) * .55; bal.y = j.y + Math.cos(j.h) * .55; bal.z = .13; bal.t -= dt;
    const toca = ng < GOLES.length && PART.min >= GOLES[ng][0] && !PART.fin;
    if (toca && j.e !== GOLES[ng][1]) { bal.d = cerca(GOLES[ng][1], bal.x, bal.y); bal.t = .5; }
    else if (toca && s * bal.y > 26) { bal.meta = { e: j.e }; patea((R() - .5) * 5, s * 53.4, 25, false); bal.vz = 3.2; ng++; }
    else if (bal.t <= 0 && !PART.fin) { let b = -1, bp = -1e9; J.forEach((q, i) => { if (q.e !== j.e || i === bal.d || !q.k) return; const d = Math.hypot(q.x - j.x, q.y - j.y); if (d < 6 || d > 42) return; let p = s * (q.y - j.y) * (toca ? 1.6 : .7) - Math.abs(d - 17) * .5 + R() * 24; for (const r of J) if (r.e === 1 - j.e && Math.hypot(r.x - q.x, r.y - q.y) < 3) p -= 8; if (p > bp) { bp = p; b = i; } });
      if (!toca && R() < .22) b = cerca(1 - j.e, bal.x + s * 0, bal.y + s * 8); else if (b < 0) b = cerca(j.e, bal.x, bal.y, bal.d); const q = J[b], d = Math.hypot(q.x - j.x, q.y - j.y), v = clamp(9 + d * .35, 11, 21); bal.para = b; patea(q.x + Math.sin(q.h) * q.v * d / v * .7, q.y + Math.cos(q.h) * q.v * d / v * .7, v, d > 24); } }
  else { bal.x += bal.vx * dt; bal.y += bal.vy * dt; bal.vz -= 9.8 * dt; bal.z += bal.vz * dt; if (bal.z < .13) { bal.z = .13; bal.vz = Math.abs(bal.vz) > 1.5 ? -bal.vz * .5 : 0; } bal.vuela -= dt;
    if (bal.meta) { if (Math.abs(bal.y) > 53.6) { bal.vx *= .1; bal.vy = 0; if (!bal.meta.ok) { bal.meta.ok = 1; bal.meta.t = 4.2; const e = bal.meta.e; PART.gol[e]++; PART.aviso = e ? 'Gol del visitante' : '¡GOOOL DEL PEREIRA!'; PART.at = 4.5; PART.fiesta = e ? 0 : 5; } } if (bal.meta.ok && (bal.meta.t -= dt) <= 0) { const e = bal.meta.e; for (const j of J) if (j.k < 11) { j.x = lerp(j.x, j.bx, .7); j.y = lerp(j.y, j.by * .6 - (j.e ? -3 : 3), .8); } saca(1 - e); } }
    else { bal.x = clamp(bal.x, -33.5, 33.5); bal.y = clamp(bal.y, -51.5, 51.5); J.forEach((j, i) => { if (bal.d >= 0 || j.e > 1 || (i === bal.ult && bal.vuela > -1)) return; if (bal.z < 1.9 && Math.hypot(j.x - bal.x, j.y - bal.y) < (i === bal.para ? 1.3 : .75)) { bal.d = i; bal.t = .5 + R() * 1.5; } }); if (bal.d < 0 && bal.vuela < -.2) { bal.vx *= Math.exp(-dt * 1.5); bal.vy *= Math.exp(-dt * 1.5); } } }
  /* los jugadores: cada uno a su puesto, corrido hacia el balón; el más cercano de cada equipo, por él */
  const c0 = cerca(0, bal.x, bal.y), c1 = cerca(1, bal.x, bal.y);
  J.forEach((j, i) => { let x, y, vm = 5.4; const s = j.e ? -1 : 1;
    if (PART.fin) { x = j.x; y = j.y; vm = 0; } else if (bal.meta && bal.meta.ok) { if (j.e === bal.meta.e && j.k) { x = (i % 5 - 2) * 1.4 + 22 * s; y = s * 44 + (i % 3) * 1.3; vm = 6.5; } else { x = j.bx; y = j.by * .6; vm = 2; } }
    else if (j.e === 2) { x = bal.x * .7 + 7; y = bal.y * .8 - 6; vm = 4.5; } else if (!j.k) { x = clamp(bal.x * .12, -3, 3); y = j.by + s * clamp((s * bal.y + 52) * .08, 0, 7); vm = 4; }
    else if (i === bal.d) { x = j.x * .92; y = j.y + s * 12; vm = saque > 0 ? 0 : 5; } else if (bal.d < 0 && i === bal.para) { x = bal.x + bal.vx * .3; y = bal.y + bal.vy * .3; vm = 7.2; } else if ((i === c0 || i === c1) && saque <= 0) { x = bal.x + (J[bal.d] ? s * -.4 : 0); y = bal.y - s * 1.6; vm = 6.4; }
    else { x = j.bx * .92 + bal.x * .3 + Math.sin(reloj * .35 + j.r * 9) * 3; y = clamp(j.by * .72 + bal.y * .62 + Math.cos(reloj * .3 + j.r * 7) * 3, -49, 49); if (saque > 0) y = s * Math.min(s * y, -1); }
    const dx = x - j.x, dy = y - j.y, d = Math.hypot(dx, dy), v = d < .5 ? 0 : Math.min(vm, d * 1.5); j.v += (v - j.v) * (1 - Math.exp(-dt * 4)); const hh = j.v > .6 && d > .5 ? Math.atan2(dx, dy) : Math.atan2(bal.x - j.x, bal.y - j.y); let g = hh - j.h; g = Math.atan2(Math.sin(g), Math.cos(g)); j.h += g * (1 - Math.exp(-dt * 7)); if (d > .3) { j.x += dx / d * j.v * dt; j.y += dy / d * j.v * dt; } });
  for (let a = 0; a < J.length; a++) for (let b = a + 1; b < J.length; b++) { const p = J[a], q = J[b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d < .7 && d > .001) { const e = (.7 - d) / 2; p.x -= dx / d * e; p.y -= dy / d * e; q.x += dx / d * e; q.y += dy / d * e; } }
  dibuja(dt); if (PART.fiesta > 0) PART.fiesta -= dt; PART.pub.forEach((g, w) => { g.position.y = PART.fiesta > 0 ? Math.abs(Math.sin(reloj * 7 + w * 1.4 + PART.fiesta)) * .22 : 0; });
}
const B0 = new THREE.Matrix4(), B1 = new THREE.Matrix4();
function dibuja(dt) {
  J.forEach((j, i) => { const c = Math.min(1, j.v / 5); j.fa += j.v * dt * 2.05; const fe = PART.fiesta > 0 && j.e === 0 && j.v < 2, sa = fe ? Math.abs(Math.sin(reloj * 6 + i)) * .3 : 0, bo = Math.abs(Math.cos(j.fa)) * .05 * c + sa, inc = .16 * c; E.set(inc, Math.PI - j.h + Math.PI, 0, 'YXZ'); Q.setFromEuler(E); B0.compose(V.set(C[0] + j.x, Z + .92 + bo - .03 * c, -(C[1] + j.y)), Q, U);
    const pon = (m, k, x, y, z, rx, rz) => { E.set(rx || 0, 0, rz || 0, 'XYZ'); Q.setFromEuler(E); M4.compose(V.set(x, y, z), Q, U).premultiply(B0); m.setMatrixAt(k, M4); }; pon(IM.torso, i, 0, .36, 0); pon(IM.cad, i, 0, .02, 0); pon(IM.cab, i, 0, .79, .02); pon(IM.pelo, i, 0, .81, .005);
    for (const q of [0, 1]) { const f = j.fa + q * Math.PI, sw = Math.sin(f) * (.12 + .75 * c) * (j.v > .15 ? 1 : 0), ro = j.v > .15 ? Math.max(0, Math.cos(f)) * 1.35 * c + .08 : .02, sx = q ? 1 : -1; pon(IM.brazo, i * 2 + q, sx * .24, .55, 0, fe ? Math.PI * .95 : sw * .8, sx * .12);
      /* muslo y, colgada de la rodilla, la pierna */
      E.set(-sw, 0, 0); Q.setFromEuler(E); B1.compose(V.set(sx * .095, 0, 0), Q, U).premultiply(B0); IM.muslo.setMatrixAt(i * 2 + q, B1); E.set(ro, 0, 0); Q.setFromEuler(E); M4.compose(V.set(0, -.44, 0), Q, U).premultiply(B1); IM.pierna.setMatrixAt(i * 2 + q, M4); } });
  for (const k of ['torso', 'cad', 'cab', 'pelo', 'brazo', 'muslo', 'pierna']) IM[k].instanceMatrix.needsUpdate = true; IM.bal.position.set(C[0] + bal.x, Z + bal.z, -(C[1] + bal.y)); IM.bal.rotation.x += dt * 9;
}
export const balon = () => [C[0] + bal.x, C[1] + bal.y];
export const marcador = () => 'Pereira ' + PART.gol[0] + ' – ' + PART.gol[1] + ' Visitante · ' + (PART.fin ? 'final' : 'minuto ' + Math.floor(PART.min) + '’');
