/* Los sitios de las misiones que el mapa no traía: el mirador Tambo El Privilegio y las Arepas del Cardal.
   · Tambo El Privilegio (alto de Boquerón, vía a Santa Rosa de Cabal): sitio, planta y dos pisos del café, tienda, mirador (mira al rumbo 235) y la
     taza de café gigante, de OpenStreetMap (vías 1078060350 y vecina, nodos 4782111524 y 11034514594). Lo demás es aproximado: la estructura
     de guadua, la cubierta de teja, la terraza y sus barandas.
   · Arepas del Cardal: calle 86 n.º 38-227, en Cuba (dirección publicada en Waze). El trazado de la calle es el de OpenStreetMap; el local es
     inventado, y alrededor el mapa todavía no tiene el barrio.
   Los letreros son letra de palo, sin logotipos. */
import * as THREE from 'three';
import { W, gz, gzDraw } from '../world.js';
import { G } from '../gfx/scene.js';
import { tex, findBld } from '../gfx/landmarks.js';
import { Buf, box, cyl, beam } from '../gfx/victoria.js';
import { mergeStatic } from '../gfx/merge.js';
import { arbol } from '../gfx/arboles.js';

export const SIT = { listo: false, group: null, tambo: null, cardal: null };
const marco = (o, ang) => { const ux = Math.sin(ang), uy = Math.cos(ang), vx = uy, vy = -ux; const f = (a, b) => [o[0] + ux * a + vx * b, o[1] + uy * a + vy * b]; f.u = [ux, uy]; f.v = [vx, vy]; return f; };   /* a, hacia el rumbo ang; b, a su derecha */
const suelo = (x, y) => Math.max(gz(x, y), gzDraw(x, y));

/* antes de levantar la ciudad: fuera los volúmenes genéricos del café y su tienda */
export function prepSitios() { for (const [x, y] of [[9278, 8094], [9280, 8085]]) { const b = findBld(x, y, 6); if (b >= 0) W.bHide[b] = 1; } }

let M = null;
function materiales() {
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o)), rep = (t, a, b) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(a, b); return t; };
  const madera = c => tex(256, 256, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 8; k++) { x.fillStyle = `rgba(${r() < .5 ? '30,16,8' : '255,225,180'},${.05 + r() * .09})`; x.fillRect(k * 32, 0, 32, h); x.fillStyle = 'rgba(20,10,4,.6)'; x.fillRect(k * 32, 0, 1.6, h); } for (let k = 0; k < 260; k++) { x.fillStyle = `rgba(40,20,8,${.05 + r() * .12})`; x.fillRect(r() * w, r() * h, .8, 20 + r() * 70); } });
  const guadua = tex(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#8d6f34'); g.addColorStop(.45, '#d8b56a'); g.addColorStop(1, '#7d6130'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let y = 20; y < h; y += 64) { x.fillStyle = 'rgba(70,48,18,.8)'; x.fillRect(0, y, w, 4); x.fillStyle = 'rgba(240,226,180,.65)'; x.fillRect(0, y - 4, w, 4); } });
  const teja = tex(256, 256, (x, w, h) => { let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0), q = r() * 30; g.addColorStop(0, `rgb(${112 + q},${52 + q * .5},${32 + q * .3})`); g.addColorStop(.5, `rgb(${190 + q},${98 + q * .6},${62 + q * .4})`); g.addColorStop(1, `rgb(${96 + q},${44 + q * .4},28)`); x.fillStyle = g; x.fillRect(i * 32, j * 32, 32, 32); x.fillStyle = 'rgba(30,10,4,.5)'; x.fillRect(i * 32, j * 32, 32, 3); } });
  const DS = THREE.DoubleSide; M = { piso: std({ map: rep(madera('#8a5f3a'), 3, 5) }), tabla: std({ map: madera('#7a4e2c') }), guadua: std({ map: guadua, roughness: .6 }), teja: std({ map: rep(teja, 1, 1), side: DS }), blanco: std({ color: 0xf0ece2 }), crema: std({ color: 0xe6d3a8 }), verde: std({ color: 0x2f6b46 }), rojo: std({ color: 0xb8301f, roughness: .5 }), concreto: std({ color: 0xa9a69c, roughness: .95 }), negro: std({ color: 0x1d1d1f, roughness: .6 }), acero: std({ color: 0xb9bdc0, metalness: .7, roughness: .35 }), cafe: std({ color: 0x3a1f10, roughness: .25 }), loza: std({ color: 0xf6f3ea, roughness: .25 }), arepa: std({ color: 0xe0b45e, roughness: .9 }), queso: std({ color: 0xfbf3d2, roughness: .7 }), torta: std({ color: 0x5a2f1a, roughness: .6 }), crema2: std({ color: 0xf7e6dc, roughness: .5 }), vidrio: new THREE.MeshStandardMaterial({ color: 0x9fc0c4, transparent: true, opacity: .3, roughness: .06, metalness: .2 }), brasa: std({ color: 0x2a0e06, emissive: 0xff5a1a, emissiveIntensity: .9 }), asfalto: std({ color: 0x4a4b4d, roughness: .97, side: DS, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), raya: std({ color: 0xd9b422, side: DS, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -14 }), plastico: std({ color: 0xc02a22, roughness: .45 }), luz: std({ color: 0xfff1cf, emissive: 0xffd890, emissiveIntensity: .5 }) };
}
function letrero(g, p, z, w, h, ang, txt, bg, fg, sub) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ roughness: .6, emissive: 0xffffff, emissiveIntensity: .12, map: null })); const t = tex(1024, Math.round(1024 * h / w), (c, W2, H2) => { c.fillStyle = bg; c.fillRect(0, 0, W2, H2); c.strokeStyle = fg; c.lineWidth = H2 * .025; c.strokeRect(H2 * .06, H2 * .06, W2 - H2 * .12, H2 * .88); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${H2 * (sub ? .46 : .58)}px "Barlow Condensed","Arial Narrow",sans-serif`; c.fillText(txt, W2 / 2, H2 * (sub ? .4 : .53), W2 * .92); if (sub) { c.font = `600 ${H2 * .2}px "Barlow Condensed","Arial Narrow",sans-serif`; c.fillText(sub, W2 / 2, H2 * .76, W2 * .9); } }); m.material.map = m.material.emissiveMap = t; m.position.set(p[0], z + h / 2, -p[1]); m.rotation.y = Math.PI - ang + Math.PI; m.userData.sinChoque = true; m.name = 'letrero'; g.add(m); }
/* mesa con sus sillas: ang = hacia dónde mira la silla de la persona, que queda en el lado de atrás. Devuelve el puesto */
function mesa(g, p, z, ang, o) {
  const f = marco(p, ang), mat = o.mat || M.tabla; cyl(g, p, z + .72, .42, .42, .035, o.tapa || mat, 20); cyl(g, p, z, .04, .04, .72, M.negro, 8); cyl(g, p, z, .25, .22, .025, M.negro, 14);
  for (const s of o.sillas || [-1, 1]) { const q = f(s * .78, 0), at = f(s * .99, 0); box(g, q, z + .43, .42, .42, .035, f.v, mat); for (const a of [-.18, .18]) for (const b of [-.18, .18]) { const c = f(s * .78 + a, b); cyl(g, c, z, .016, .016, .43, M.negro, 5, false); } box(g, at, z + .46, .42, .035, .42, f.v, mat); }
  const plato = (q, que) => { cyl(g, q, z + .757, .1, .125, .016, M.loza, 18, false); if (que === 'arepa') { cyl(g, q, z + .775, .092, .092, .02, M.arepa, 16, false); cyl(g, q, z + .795, .07, .07, .014, M.queso, 12, false); } else if (que === 'torta') { box(g, q, z + .775, .11, .075, .065, f.u, M.torta, false); box(g, q, z + .84, .11, .075, .014, f.u, M.crema2, false); } }; if (o.come) { plato(f(-.2, 0), o.come); const t = f(-.12, .22); cyl(g, t, z + .757, .03, .038, .075, M.loza, 12, false); cyl(g, t, z + .826, .034, .034, .006, M.cafe, 12, false); }
  const q = f(-.72, 0); return { x: q[0], y: q[1], z, h: ang };
}
/* cubierta a cuatro aguas sobre un rectángulo 2a × 2b en el marco f */
function cubierta(g, f, a, b, z, alto, mat) {
  const B = new Buf(), P = (x, y, h) => { const p = f(x, y); return [p[0], p[1], z + h]; }, c = Math.max(0, a - b), L = Math.hypot(b, alto), t = 1.6, q = (A1, B1, C1, D1, la, lb) => B.quad(A1, B1, C1, D1, [0, 0, la / t, 0, (la + lb) / 2 / t, L / t, (la - lb) / 2 / t, L / t]);
  q(P(a, b, 0), P(-a, b, 0), P(-c, 0, alto), P(c, 0, alto), 2 * a, 2 * c); q(P(-a, -b, 0), P(a, -b, 0), P(c, 0, alto), P(-c, 0, alto), 2 * a, 2 * c); B.tri(P(a, -b, 0), P(a, b, 0), P(c, 0, alto), [0, 0, 2 * b / t, 0, b / t, L / t, 0, 0]); B.tri(P(-a, b, 0), P(-a, -b, 0), P(-c, 0, alto), [0, 0, 2 * b / t, 0, b / t, L / t, 0, 0]);
  g.add(B.mesh(mat, true, 0)); for (const s of [-1, 1]) { beam(g, P(-a, s * b, -.02), P(a, s * b, -.02), .12, .14, M.guadua); beam(g, P(s * a, -b, -.02), P(s * a, b, -.02), .12, .14, M.guadua); }
}
function baranda(g, a, b, za, zb) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.6)); for (let k = 0; k <= n; k++) { const t = k / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; cyl(g, p, za + (zb - za) * t, .055, .05, 1.1, M.guadua, 8); } for (const h of [.35, .7, 1.08]) beam(g, [...a, za + h], [...b, zb + h], h > 1 ? .1 : .06, h > 1 ? .1 : .06, M.guadua); }

/* ───────── mirador Tambo El Privilegio ───────── */
function tambo(g) {
  const O = [9278.2, 8094.3], f = marco(O, -.47), A = 6.6, B = 3.6, TW = 9.5;   /* a hacia el nor-noroccidente, a lo largo; b hacia el oriente: la terraza va en b < 0 */
  let zp = -1e9; for (let a = -9; a <= 9; a += 1.5) for (let b = -B - TW; b <= B + .8; b += 1.5) { const p = f(a, b); zp = Math.max(zp, suelo(p[0], p[1])); } zp += .08; const X0 = -B - TW, z2 = zp + 3.1;
  /* plataforma y terraza de tabla sobre pilotes de guadua */
  { const c = f(0, (X0 + B + .8) / 2); box(g, c, zp - .22, 18, B + .8 - X0, .22, f.u, M.piso); for (let a = -8.6; a <= 8.7; a += 4.3) for (let b = X0 + .3; b <= B; b += 3) { const p = f(a, b), q = suelo(p[0], p[1]) - .8; if (zp - .22 - q > .05) cyl(g, p, q, .15, .14, zp - .22 - q, M.guadua, 9); } }
  /* el café: piso bajo de bahareque blanco con zócalo verde, abierto a la terraza; arriba, salón abierto con su baranda */
  const muro = (a0, b0, a1, b1, z, h, m, t) => { const p = f((a0 + a1) / 2, (b0 + b1) / 2), l = Math.hypot(a1 - a0, b1 - b0), d = Math.abs(a1 - a0) > Math.abs(b1 - b0) ? f.u : f.v; box(g, p, z, l, t || .16, h, d, m); };
  for (const [z, h, m] of [[zp, .9, M.verde], [zp + .9, 2, M.blanco]]) { muro(-A, B, -1.2, B, z, h, m); muro(1.2, B, A, B, z, h, m); muro(-A, -B, -A, B, z, h, m); muro(A, -B, A, B, z, h, m); muro(-A, -B, -4.6, -B, z, h, m); muro(4.6, -B, A, -B, z, h, m); }
  for (const a of [-A, -3.3, 0, 3.3, A]) for (const b of [-B, B]) { const p = f(a, b); cyl(g, p, zp, .13, .12, 5.9, M.guadua, 10); } for (const b of [-B, B]) for (const z of [z2 - .28, zp + 5.75]) beam(g, [...f(-A, b), z], [...f(A, b), z], .16, .2, M.guadua);
  box(g, f(0, -.9), z2 - .16, 2 * A + .4, 2 * B - 1.6, .16, f.u, M.piso); box(g, f(2.8, B - .8), z2 - .16, 2 * A - 5.2, 1.6, .16, f.u, M.piso);
  /* escalera al segundo piso, por dentro, junto al muro del oriente */
  { const n = 14, w = 1.2, a0 = -A + 5.4; for (let k = 0; k < n; k++) { const h = (k + 1) * 3.1 / n, p = f(a0 - 4 + k * .3 + .15, B - .8); if (k < n) box(g, p, zp + h - .06, .32, w, .06, f.u, M.tabla); } beam(g, [...f(a0 - 4, B - 1.45), zp + 1], [...f(a0 + .2, B - 1.45), z2 + 1], .07, .07, M.guadua); }
  baranda(g, f(-A, -B), f(A, -B), z2, z2); baranda(g, f(-A, -B), f(-A, B), z2, z2); baranda(g, f(A, -B), f(A, B), z2, z2); baranda(g, f(.2, B), f(A, B), z2, z2); baranda(g, f(-A, B), f(.2, B), z2, z2); baranda(g, f(-.9, B - 1.7), f(-A, B - 1.7), z2, z2);
  cubierta(g, f, A + 1.5, B + 1.6, zp + 5.85, 2.3, M.teja); letrero(g, f(0, -B - .32), zp + 2.62, 6.4, .95, Math.atan2(-f.v[0], -f.v[1]), 'TAMBO EL PRIVILEGIO', '#f3ead2', '#5a2f16', 'Café de altura · alto de Boquerón'); letrero(g, f(0, B + .3), zp + 2.45, 4.6, .8, Math.atan2(f.v[0], f.v[1]), 'TAMBO EL PRIVILEGIO', '#f3ead2', '#5a2f16', 'Mirador');
  /* barra del café con su máquina y las mesas */
  box(g, f(2.6, 1.1), zp, 4.4, .7, 1.05, f.u, M.tabla); box(g, f(2.6, 1.1), zp + 1.05, 4.6, .85, .05, f.u, M.negro); box(g, f(3.6, 1.1), zp + 1.1, .8, .5, .45, f.u, M.acero); for (let k = 0; k < 4; k++) cyl(g, f(1 + k * .3, 1), zp + 1.1, .035, .045, .09, M.loza, 10, false); for (const a of [-3.4, 0, 3.4]) { cyl(g, f(a, 0), z2 - .75, .16, .05, .3, M.luz, 12, false); cyl(g, f(a, 0), zp + 5.1, .16, .05, .3, M.luz, 12, false); }
  const oc = Math.atan2(-f.v[0], -f.v[1]); for (const [a, b] of [[-5.6, -B - 3], [5.6, -B - 3], [-2.6, -B - 2.6], [2.8, -B - 2.6]]) mesa(g, f(a, b), zp, oc + (a > 0 ? .5 : -.5), { come: a < 0 && 'torta' }); for (const a of [-4, 0, 4]) mesa(g, f(a, -1.6), z2, oc, {});
  /* la terraza: baranda de guadua y dos catalejos */
  baranda(g, f(-9, X0), f(9, X0), zp, zp); baranda(g, f(-9, X0), f(-9, B + .8), zp, zp); baranda(g, f(9, X0), f(9, B + .8), zp, zp); for (const a of [-3.5, 3.5]) { const p = f(a, X0 + .55); cyl(g, p, zp, .1, .06, 1.25, M.acero, 10); const q = f(a, X0 + .25), r = f(a, X0 + .85); beam(g, [...r, zp + 1.38], [...q, zp + 1.42], .2, .16, M.verde); }
  baranda(g, f(-9, B + .8), f(-2.2, B + .8), zp, zp); baranda(g, f(2.2, B + .8), f(9, B + .8), zp, zp);
  /* rampa hacia el parqueadero */
  { const Bf = new Buf(), b1 = B + 7.8, h = b => { let m = -1e9; for (const a of [-2, 0, 2]) { const p = f(a, b); m = Math.max(m, suelo(p[0], p[1])); } return m; }, n = 6; let z0 = zp; for (let k = 0; k < n; k++) { const b0 = B + .8 + 7 * k / n, bb = B + .8 + 7 * (k + 1) / n, zz = zp + (h(b1) + .1 - zp) * (k + 1) / n, zq = Math.max(zz, h(bb) + .06), P = (a, b, z) => [...f(a, b), z]; Bf.quad(P(-2.1, b0, z0), P(-2.1, bb, zq), P(2.1, bb, zq), P(2.1, b0, z0), [0, 0, 1, 0, 1, 2, 0, 2]); for (const s of [-1, 1]) { const q = [P(s * 2.1, b0, z0 - 2.5), P(s * 2.1, bb, zq - 2.5), P(s * 2.1, bb, zq), P(s * 2.1, b0, z0)]; if (s < 0) q.reverse(); Bf.quad(...q); } z0 = zq; } const m = Bf.mesh(M.concreto, false, 0); m.material.side = THREE.DoubleSide; m.receiveShadow = true; g.add(m); }
  /* la taza de café gigante */
  { const p = [9286.7, 8056.4], z = suelo(...p); cyl(g, p, z - 1, 3, 3, 1.35, M.concreto, 28); const L = [[0, 0], [1, 0], [1.12, .12], [1.55, .7], [1.95, 1.6], [2.1, 2.6], [2.12, 3], [2, 3], [1.96, 2.6]].map(q => new THREE.Vector2(...q)), t = new THREE.Mesh(new THREE.LatheGeometry(L, 40), M.loza); t.material.side = THREE.DoubleSide; t.position.set(p[0], z + .55, -p[1]); t.castShadow = true; g.add(t); cyl(g, p, z + .35, 1.7, 2.6, .22, M.loza, 40); cyl(g, p, z + 3.1, 1.95, 1.98, .06, M.cafe, 32); const as = new THREE.Mesh(new THREE.TorusGeometry(.75, .16, 10, 24, Math.PI * 1.1), M.loza); as.position.set(p[0] + 1.85, z + 2.2, -p[1]); as.rotation.z = -Math.PI * .55; as.castShadow = true; g.add(as); }
  const pm = f(-1.2, X0 + .8); SIT.tambo = { x: pm[0], y: pm[1], z: zp, h: oc, llega: [...f(0, B + 7.2), Math.atan2(-f.v[0], -f.v[1])], zp };
}
/* ───────── Arepas del Cardal ───────── */
const C86 = [[-1699.9, 945.5], [-1690.9, 942], [-1652.1, 928.3], [-1599.9, 902.8], [-1581.8, 890.8], [-1562, 880.6], [-1530, 865.5], [-1500, 852]];
function cardal(g) {
  /* la calle 86: calzada, andenes y línea central, tendidos sobre el relieve */
  const cinta = (o0, o1, dz, mat) => { const B = new Buf(), V = []; for (let k = 1; k < C86.length; k++) { const a = C86[k - 1], b = C86[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 5); for (let q = k === 1 ? 0 : 1; q <= n; q++) V.push([a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n]); } const N = V.map((p, i) => { const a = V[Math.max(0, i - 1)], b = V[Math.min(V.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), P = (i, o) => { const x = V[i][0] + N[i][0] * o, y = V[i][1] + N[i][1] * o; return [x, y, suelo(V[i][0], V[i][1]) + dz]; }; for (let i = 1; i < V.length; i++) B.quad(P(i - 1, o1), P(i, o1), P(i, o0), P(i - 1, o0)); const m = B.mesh(mat, false, 0); m.receiveShadow = true; g.add(m); };
  cinta(-3.6, 3.6, .3, M.asfalto); cinta(-.07, .07, .32, M.raya); for (const s of [-1, 1]) { cinta(s < 0 ? -5.4 : 3.6, s < 0 ? -3.6 : 5.4, .44, M.concreto); }
  const ang = Math.atan2(.83, -.55), f = marco([-1597.4, 887], ang); /* a, a lo largo de la calle, hacia el oriente; b, hacia el sur: la calle queda en b < 0 */ let z = -1e9; for (let a = -9; a <= 9; a += 3) for (let b = -8; b <= 6; b += 2) { const p = f(a, b); z = Math.max(z, suelo(p[0], p[1])); } z += .42; box(g, f(0, -1), z - 2, 18, 15, 2, f.u, M.concreto); const calle = Math.atan2(-f.v[0], -f.v[1]);
  /* el local: muro del fondo y costados, mostrador con vitrina, parrilla de carbón y techo de teja sobre guadua */
  box(g, f(0, 5), z, 12, .18, 3, f.u, M.crema); for (const s of [-1, 1]) box(g, f(s * 6, 2.6), z, .18, 5, 3, f.u, M.crema); box(g, f(0, 5.1), z, 12.05, .1, .9, f.u, M.rojo); for (const a of [-6, -2, 2, 6]) for (const b of [-5.6, 0]) cyl(g, f(a, b), z, .12, .11, 3.05, M.guadua, 9);
  box(g, f(-1, 1.6), z, 7, .7, 1.02, f.u, M.rojo); box(g, f(-1, 1.6), z + 1.02, 7.2, .85, .05, f.u, M.acero); box(g, f(-2.6, 1.6), z + 1.07, 2.6, .6, .5, f.u, M.vidrio, false); for (let k = 0; k < 6; k++) cyl(g, f(-3.6 + k * .4, 1.55), z + 1.08, .11, .11, .035, M.arepa, 14, false);
  box(g, f(4.3, 1.8), z, 2, .8, .85, f.u, M.negro); box(g, f(4.3, 1.8), z + .85, 1.8, .6, .02, f.u, M.brasa, false); for (let k = 0; k < 9; k++) beam(g, [...f(3.45 + k * .21, 1.45), z + .96], [...f(3.45 + k * .21, 2.15), z + .96], .012, .012, M.acero, false); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) cyl(g, f(3.55 + i * .3, 1.63 + j * .32), z + .967, .115, .115, .028, M.arepa, 14, false);
  cubierta(g, f, 7, 6.6, z + 3.05, 1.9, M.teja); letrero(g, f(0, -5.95), z + 2.35, 6.6, .95, calle, 'AREPAS DEL CARDAL', '#b8301f', '#fff3d6', 'Asadas al carbón · calle 86 n.º 38-227'); for (const a of [-3, 1, 4.5]) cyl(g, f(a, -1.5), z + 2.5, .16, .05, .28, M.luz, 12, false);
  let puesto = null; for (const [a, b, c] of [[-4, -3.4, 1], [0, -3.2, 0], [4, -3.4, 0], [-3.6, -.9, 0], [3.4, -1, 0]]) { const p = mesa(g, f(a, b), z, calle, { mat: M.plastico, tapa: M.blanco, come: 'arepa' }); if (c) puesto = p; }
  for (const [x, y, h] of [[-1620, 893, 8], [-1575, 868, 9], [-1561, 899, 7], [-1640, 943, 9], [-1612, 926, 8], [-1545, 853, 7], [-1586, 912, 7]]) arbol(x, y, h, 'mango');
  SIT.cardal = { puesto, x: puesto.x, y: puesto.y, z, sale: [...f(-4, -5.2), z, calle], llega: [...f(1, -10.2), Math.atan2(f.v[0], f.v[1])], pide: [...f(-1, .7), z] };
}
/* una torta y un café sobre la mesa que queda delante del puesto s; zt, alto del tablero. Se quita al levantarse */
export function sirve(s, zt) {
  const g = new THREE.Group(), f = marco([s.x, s.y], s.h), p = f(.52, 0), t = f(.6, .2), z = s.z + zt; g.name = 'marcas-libre'; cyl(g, p, z, .1, .125, .016, M.loza, 18, false); box(g, p, z + .018, .11, .075, .065, f.u, M.torta, false); box(g, p, z + .083, .11, .075, .014, f.u, M.crema2, false);
  cyl(g, t, z, .03, .038, .075, M.loza, 12, false); cyl(g, t, z + .069, .034, .034, .006, M.cafe, 12, false); G.scene.add(g); return () => { G.scene.remove(g); g.traverse(o => o.geometry && o.geometry.dispose()); };
}
export function buildSitios() {
  materiales(); const out = new THREE.Group(); out.name = 'sitios-misiones'; SIT.group = out;
  for (const [n, haz] of [['tambo', tambo], ['cardal', cardal]]) { const r = new THREE.Group(); try { haz(r); } catch (e) { console.error('sitio ' + n, e); continue; } const L = r.children.filter(o => o.userData.sinChoque); for (const o of L) r.remove(o); const m = mergeStatic(r); m.name = n; for (const o of L) m.add(o); m.traverse(o => { if (o.isMesh) { o.userData.lejos = 2500; } }); out.add(m); }
  G.scene.add(out); SIT.listo = true;
}
