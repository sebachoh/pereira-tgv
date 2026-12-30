/* ───────── Expofuturo (Pereira): el centro de ferias y convenciones de la carrera 19 con calle 94 ─────────
   Cae sobre el borde occidental del recuadro del estadio (gfx/estadio.js), donde el suelo ya se fundía con el relieve lejano: este módulo
   pone un suelo propio de 5 m a un recuadro de 490 × 300 m, lo cose al estadio, a Cerritos y al relieve lejano, y rehace encima las calles.

   Medido (tools/expofuturo.py → expofuturodata.js): cotas, plantas de los edificios, plazoleta, parqueadero, sardineles y cercas, del IGAC 1:1.000;
   la altura de cada cubierta, también del IGAC; el color de las cubiertas, los paneles solares y el sitio y el ancho de cada copa, de la foto aérea.
   Visto en Street View (abril de 2024): el edificio de entrada con su celosía, sus aletas, la marquesina con la cercha curva y las letras
   ExpoFuturo; la valla entre las dos torres; el edificio bajo de zócalo gris; la fachada de paneles naranja y ocre del centro de
   convenciones por la calle 94; la culata blanca y la torre de antenas; las porterías y la malla de postes de concreto.
   Aproximado: lo que no se ve desde la calle (el frente de la plazoleta y del pabellón, los patios de atrás y los interiores), el reparto exacto de los
   paneles de color, los carros, las luminarias y la especie de los árboles. */
import * as THREE from 'three';
import { clamp, lerp, smooth, vnoise } from '../util.js';
import { W, M as META, gz } from '../world.js';
import { G } from './scene.js';
import { TERR } from './terrain.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, caja, dentro, dlinea, corrido, bbox, areaP, rnd, TILE } from './bloques.js';
import { arbol, ARB } from './arboles.js';
import { kit, dib, ruido } from './plazasol.js';
import { USO, tiendeVias, copas, dmP } from './matecana.js';
import { UNI } from './unilibre.js';
import { CAMPUS, SINT } from './unilibreplan.js';
import { ESTD } from './estadiodata.js';
import { EST } from './estadio.js';
import { CER } from './cerritos.js';
import { EXPD as D } from './expofuturodata.js';

export const EXPO = { ready: false, listo: false, group: null, H: null, tri: 0, casas: 0, arboles: 0, carros: 0 };
const X0 = D.x0, Y0 = D.y0, PS = D.paso, NX = D.nx, NY = D.ny, X1 = X0 + (NX - 1) * PS, Y1 = Y0 + (NY - 1) * PS, XE = ESTD.x0;   /* al oriente de XE había suelo del estadio; al occidente, relieve lejano */
const ZP = 1256.2, PI = Math.PI, lin = v => Math.pow(clamp(v, 0, 1), 2.2);

/* ───────── la planta (metros del juego, marco del IGAC) ───────── */
const CP = [-3921.5, 2592.7], RI = 41.3, RE = 54.5, RB = 47;          /* la plazoleta circular y su corredor */
const pol = (g, r) => [CP[0] + Math.cos(g * PI / 180) * r, CP[1] + Math.sin(g * PI / 180) * r];
const arco = (g0, g1, r, n) => Array.from({ length: n + 1 }, (_, k) => pol(lerp(g0, g1, k / n), r));
const CONV = [[-3986.7, 2648.7], [-3980, 2643.9], [-3979.4, 2638.7], [-3973.2, 2633.8], [-3959.6, 2617.7], [-3954.6, 2628.4], [-3943, 2637.5], [-3926.4, 2652.1], [-3934, 2657.7], [-3902.7, 2699], [-3894.4, 2691.9], [-3886.3, 2703.2], [-3892.6, 2704.4], [-3903.8, 2710.2], [-3914.6, 2715.6], [-3926.3, 2720.2], [-3932.9, 2720.1], [-3949, 2701.7], [-3966, 2679.4], [-3977.8, 2663.6]];
const FACH = [[-3932.9, 2720.1], [-3949, 2701.7], [-3966, 2679.4], [-3977.8, 2663.6], [-3986.7, 2648.7]];           /* su fachada a la calle 94, de norte a sur */
const SALON = [[-3968, 2658], [-3943, 2642.5], [-3906, 2692], [-3934, 2711]];                /* el salón grande, que sobresale de la cubierta */
const PAB = [[-3934, 2657.7], [-3878, 2620.5], [-3850.6, 2660.7], [-3902.7, 2699]];
const ANEXO = [[-3878, 2620.5], [-3870.1, 2622], [-3862.9, 2626], [-3856.5, 2632.6], [-3853, 2639.7], [-3851, 2647.1], [-3854.2, 2649.6], [-3851.1, 2653.7], [-3850.6, 2660.7]];
const OFIC = arco(-25, 16, RE, 8).concat([[-3855.6, 2612.5], [-3847.7, 2599.1], [-3844.7, 2584.3], [-3850.1, 2575.9], [-3857, 2567]]);
const LUCER = [[-3859.6, 2596.7], [-3861.6, 2574.4], [-3851.5, 2575.2], [-3846.4, 2583.6], [-3849.5, 2598]];
const NAVE = [[-3890.2, 2550.7], [-3878.1, 2534.5], [-3869.7, 2538.8], [-3861.4, 2544.6], [-3857.5, 2554.1], [-3853.8, 2560.5], [-3870, 2571.5], [-3884, 2557.4]];
const ENTR = [[-3929, 2525], [-3893.2, 2528.7], [-3900.1, 2545.6], [-3927.5, 2541.5]];
const BAJO = [[-3950.4, 2531.1], [-3946.4, 2525.4], [-3931.2, 2533.9], [-3929.4, 2541.6], [-3927.8, 2550.6], [-3935.9, 2544.7]];
const TRAS = [[-3927.4, 2545.6], [-3899.4, 2549.2], [-3899.8, 2553], [-3927.6, 2551]];
const PLAZA = D.duras[13575], PATIO = D.duras[13573], PARQ = D.duras[13577];
const PATIO_S = [[-3958, 2524], [-3957, 2516], [-3945, 2514.6], [-3886, 2517], [-3880.5, 2523], [-3892, 2531], [-3926, 2546], [-3932, 2543], [-3950.4, 2531.1]];
const TIERRA = [[-4031, 2587], [-4005, 2571], [-3987, 2588], [-4008, 2618], [-4017, 2621], [-4028, 2607], [-4033, 2598]];
const PATIO_N = [[-3887, 2705], [-3864, 2693.5], [-3855, 2682], [-3866, 2673], [-3893, 2692.6]];
const INTERNA = [[-3997, 2645], [-3990.5, 2652], [-3981.4, 2666], [-3969.6, 2682], [-3952.4, 2704.3], [-3938, 2721.5], [-3930, 2724.6], [-3921, 2724], [-3901.6, 2715.5], [-3884, 2707.7], [-3868, 2699], [-3857, 2690.5], [-3850, 2680], [-3847.4, 2667]];
const ACCESO = [[-4011.5, 2643], [-4000, 2638], [-3943, 2596.6]];
const C94 = [[-4046, 2601], [-4029.5, 2620], [-4013, 2640], [-3998, 2658.5], [-3981, 2680], [-3967, 2699.5], [-3952, 2720], [-3943.5, 2731], [-3931, 2743]];
const CRUCE = [[-4078, 2603], [-4082, 2596], [-4070, 2589], [-4052, 2573.5], [-4045, 2567], [-4035, 2568], [-4030, 2572], [-4040, 2581], [-4043.6, 2592], [-4041, 2602.5], [-4033, 2613], [-4040, 2619], [-4049, 2609], [-4058, 2601.6], [-4066, 2598.6]];
const LOTE = [[-4009, 2519], [-4021, 2506], [-4079, 2548], [-4069, 2562]];                    /* parqueadero del edificio de enfrente */
const BOSQUE = [[-4281, 2690], [-4223, 2742], [-4180, 2703], [-4163, 2660], [-4067, 2586], [-4050, 2569], [-4077, 2554], [-4022, 2505], [-4060, 2504], [-4080, 2504], [-4140, 2494], [-4158, 2482], [-4160, 2459], [-4237, 2459], [-4256, 2520], [-4263, 2560], [-4281, 2604]];
const ENFRENTE = D.manos[33540], CASETAS = [32981, 32987, 32940, 32933].map(k => D.manos[k]);

/* ───────── el suelo ───────── */
function sueloExp(x, y) {
  const H = EXPO.H, fx = clamp((x - X0) / PS, 0, NX - 1.0001), fy = clamp((y - Y0) / PS, 0, NY - 1.0001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * NX + i, a = H[k], d = H[k + NX + 1];
  return u >= v ? a + (H[k + 1] - a) * u + (d - H[k + 1]) * v : a + (d - H[k + NX]) * u + (H[k + NX] - a) * v;
}
const enZona = (x, y, m) => { const q = m || 0; return x > X0 + q && x < X1 - q && y > Y0 + q && y < Y1 - q; };
/* el rincón del recuadro que es de la Universidad Libre (el oriente de su campus y su cancha sintética): ahí el suelo, las calles y los árboles son los de unilibre.js.
   Se reparte por cuadros de 10 m, los de su malla, para que ninguno quede con dos suelos */
const lejosUni = (x, y) => !UNI.listo ? 1e9 : Math.min(...[CAMPUS, SINT].map(P => dentro(x, y, P) ? 0 : dlinea(x, y, P, true)));
const deUni = (x, y) => { const q = v => Math.floor(v / 10) * 10 + 5; return lejosUni(q(x), q(y)) < 12; };
/* explana: el suelo toma la cota z dentro del contorno (y 3,5 m alrededor, que la malla es de 5) y vuelve al relieve en b metros */
function aplana(d, z, b) { const H = EXPO.H; for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const e = d(X0 + i * PS, Y0 + j * PS); if (e < b) { const k = j * NX + i; H[k] = lerp(H[k], z, 1 - smooth(3.5, b, e)); } } }
const aPol = (...L) => (x, y) => { let d = 1e9; for (const P of L) d = Math.min(d, dentro(x, y, P) ? 0 : dlinea(x, y, P, true)); return d; };
const VIAS = D.vias.map(v => ({ P: dmP(v, 5), hw: v[0] < 5 ? 4.4 : 2.8 }));
const enVia = (x, y, m) => VIAS.some(v => dlinea(x, y, v.P, false) < v.hw + m) || dentro(x, y, CRUCE) || dlinea(x, y, INTERNA, false) < 3.4 + m || dlinea(x, y, ACCESO, false) < 3.2 + m;

export function prepExpofuturo() {
  if (!EST.listo || !CER.listo) return;
  const hb = atob(D.H), cb = atob(D.C), H = EXPO.H = new Float32Array(NX * NY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, w = cb.charCodeAt(k) / 255 * smooth(0, 45, x - X0) * smooth(0, 34, X1 - x) * smooth(0, 24, y - Y0) * smooth(0, 32, Y1 - y) * smooth(20, 45, lejosUni(x, y));
    H[k] = lerp(gz(x, y), 1000 + (hb.charCodeAt(k * 2) | (hb.charCodeAt(k * 2 + 1) << 8)) / 100, w); }
  aplana(aPol(PARQ), ZP + .15, 9);
  { const f = aPol(CONV, PAB, ANEXO, OFIC, NAVE, ENTR, BAJO, PLAZA, PATIO_S, PATIO_N, arco(0, 360, RE, 24)); aplana((x, y) => Math.min(f(x, y), dentro(x, y, PARQ) ? 9 : Math.max(0, dlinea(x, y, INTERNA, false) - 3)), ZP, 8); }
  /* el relieve lejano pierde el cuadro que tapa esta malla (los del estadio los quita mallaSuelo) */
  if (TERR.far) { const g = TERR.far.geometry, p = g.attributes.position, ix = g.index.array, out = [], en = q => { const x = p.getX(q), y = -p.getZ(q); return x > X0 - 1 && x < XE + 1 && y > Y0 - 1 && y < Y1 + 1; };
    for (let k = 0; k < ix.length; k += 3) if (!(en(ix[k]) && en(ix[k + 1]) && en(ix[k + 2]))) out.push(ix[k], ix[k + 1], ix[k + 2]);
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); }
  (W.pads = W.pads || []).push({ x0: X0, y0: Y0, x1: X1, y1: Y1, top: sueloExp, cut: sueloExp });
  /* lo que el módulo del estadio deja de dibujar: estas calles, estas manzanas y estos árboles */
  for (const v of D.vias) EST.sinVia.add(v[4]); for (const v of D.quita) EST.sinVia.add(v);
  ESTD.manz.forEach((m, q) => { let x = 0, y = 0; for (const p of m.P) { x += p[0] / m.P.length; y += p[1] / m.P.length; } if (enZona(x, y)) EST.sinManz.add(q); });
  ARB.lista = ARB.lista.filter(a => !enZona(a.x, a.y) || deUni(a.x, a.y));
  if (UNI.listo) UNI.cede = (x, y) => enZona(x, y) && !deUni(x, y);
  siembra(); EXPO.listo = true;
}

/* ───────── los árboles: cada copa de la foto aérea ───────── */
const MONTE = [];
function siembra() {
  const R = rnd(1994); let n = 0; const pon = (x, y, h, e) => { arbol(x, y, h, e); n++; };
  const casas = D.casas.concat(Object.values(D.manos)).map(c => ({ P: c.P, b: bbox(c.P, 4) })), enCasa = (x, y, m) => casas.some(c => x > c.b[0] && x < c.b[2] && y > c.b[1] && y < c.b[3] && (dentro(x, y, c.P) || dlinea(x, y, c.P, true) < m));
  const enPiso = (x, y) => dentro(x, y, PATIO_S) || dentro(x, y, PATIO_N) || dentro(x, y, LOTE) || (dentro(x, y, PLAZA) && dlinea(x, y, PLAZA, true) > 2.5) || (dentro(x, y, PARQ) && dlinea(x, y, PARQ, true) > 6);
  for (const a of D.arboles) { const x = a[0] / 10, y = a[1] / 10, r = a[2] / 10, q = R(), q2 = R(); if (deUni(x, y)) continue; if (enCasa(x, y, clamp(r * .65, .9, 3.2)) || enPiso(x, y)) continue;
    let dv = 1e9; for (const v of VIAS) dv = Math.min(dv, dlinea(x, y, v.P, false) - v.hw);
    if (dentro(x, y, BOSQUE) && dv > 26) { MONTE.push([x, y, r * 1.25 + .6, q]); continue; }
    if (enVia(x, y, .8)) continue;
    /* las matas de guadua del extremo norte, entre la calle 94 y la vía interna */
    if (x > -3966 && x < -3930 && y > 2700 && y < 2742 && dlinea(x, y, INTERNA, false) < 9) { pon(x, y, 5.5 + q * 2, 'guadua'); continue; }
    if (r < 2.1) { if (q < .5) pon(x, y, 1.4 + q2 * 1.4, q2 < .5 ? 'arbusto' : 'mata'); else pon(x, y, 3.6 + q2 * 1.8, q < .75 ? 'guayacan' : 'almendro'); continue; }
    const parq = dlinea(x, y, PARQ, true) < 13, h = clamp(3 + r * 2.1 + q2 * 1.6, 5, 15), e = parq ? (q < .55 ? 'ficus' : 'mango') : dentro(x, y, BOSQUE) ? ['yarumo', 'mango', 'guadua', 'ficus', 'saman'][(q * 5) | 0] : r > 4.4 ? (q < .5 ? 'saman' : 'mango') : ['mango', 'guayacan', 'almendro', 'ficus', 'casco', 'mango', 'yarumo'][(q * 7) | 0];
    pon(x, y, h, e); }
  /* palmas: las arecas del rincón de la entrada, las del talud y la isla de la carrera 19 */
  for (const [x, y, h] of [[-3931.6, 2529.6, 4.6], [-3932.6, 2531, 5.2], [-3931.4, 2531.6, 4], [-3933.4, 2532.2, 4.4]]) pon(x, y, h, 'plumosa');
  for (const [x, y, h] of [[-3921, 2499, 8], [-3903, 2500.5, 7], [-3879.5, 2518.5, 4.6], [-3877, 2522, 5.4], [-3875, 2526.5, 4.8], [-3873, 2531, 5]]) pon(x, y, h, h > 6 ? 'real' : 'plumosa');
  EXPO.arboles = n;
}

/* ───────── la malla del suelo ───────── */
function mallaSuelo(root) {
  EST.group.traverse(o => { if (!o.isMesh || o.material !== TERR.mat || !o.geometry.index) return; const p = o.geometry.attributes.position, ix = o.geometry.index.array, out = []; let quita = 0;
    for (let k = 0; k < ix.length; k += 3) { const a = ix[k], b = ix[k + 1], c = ix[k + 2]; if (enZona((p.getX(a) + p.getX(b) + p.getX(c)) / 3, -(p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3)) quita++; else out.push(a, b, c); }
    if (quita) { o.geometry.setIndex(out); EST.tri -= quita; } });
  /* y el monte del estadio que caía aquí */
  { const M4 = new THREE.Matrix4(), v = new THREE.Vector3(), cero = new THREE.Matrix4().makeScale(0, 0, 0); EST.group.traverse(o => { if (!o.isInstancedMesh || o.name !== 'bosque') return; for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, M4); v.setFromMatrixPosition(M4); if (enZona(v.x, -v.z)) o.setMatrixAt(k, cero); } o.instanceMatrix.needsUpdate = true; }); }
  const H = EXPO.H, h = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)], pos = [], nor = [], col = [], idx = [], EN = [ESTD.x0, ESTD.y0, ESTD.paso, ESTD.nx, ESTD.ny];
  const uEst = (x, y) => { const i = clamp(Math.round((x - EN[0]) / EN[2]), 0, EN[3] - 1), j = clamp(Math.round((y - EN[1]) / EN[2]), 0, EN[4] - 1); return USO[EST.U[j * EN[3] + i]]; };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, x = X0 + i * PS, y = Y0 + j * PS, dx = (h(i + 1, j) - h(i - 1, j)) / (2 * PS), dy = (h(i, j + 1) - h(i, j - 1)) / (2 * PS), sl = Math.hypot(dx, dy), l = Math.hypot(sl, 1);
    pos.push(x, H[k], -y); nor.push(-dx / l, 1 / l, dy / l);
    const b0 = dentro(x, y, BOSQUE) ? 1 : 4, nz = vnoise(x / 420, y / 420) * 34 + vnoise(x / 130 + 40, y / 130) * 18, me = x > XE ? smooth(0, 60, X1 - x) * smooth(0, 40, y - Y0) : 1, e = x > XE ? uEst(x, y) : USO[b0], wood = b0 === 1 ? .35 : clamp((sl - .36) * 1.6, 0, .5), seco = clamp(vnoise(x / 23 + 7, y / 23) * .9 - .1, 0, .55) * (b0 === 1 ? 0 : 1);
    let r = lerp(e[0], USO[b0][0], me), g = lerp(e[1], USO[b0][1], me), b = lerp(e[2], USO[b0][2], me); r = lerp(lerp(r, 46, wood), 132, seco) + nz * .8; g = lerp(lerp(g, 88, wood), 122, seco) + nz; b = lerp(lerp(b, 50, wood), 78, seco) + nz * .5;
    const nf = vnoise(x / 900, y / 900) * .08 + vnoise(x / 2600 + 3, y / 2600) * .08, t = smooth(0, .8, smooth(0, 60, x - X0) * smooth(0, 60, Y1 - y) * (x < XE ? smooth(0, 60, y - Y0) : 1));
    col.push(lerp(lin(.27 + nf), lin(r / 255), t), lerp(lin(.40 + nf), lin(g / 255), t), lerp(lin(.20 + nf * .6), lin(b / 255), t)); }
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { if (deUni(X0 + (i + .5) * PS, Y0 + (j + .5) * PS)) continue; const k = j * NX + i; idx.push(k, k + 1, k + NX + 1, k, k + NX + 1, k + NX); }
  /* faldón corto en el borde: tapa las rendijas con las mallas vecinas */
  { const an = []; for (let i = 0; i < NX; i++) an.push(i); for (let j = 1; j < NY; j++) an.push(j * NX + NX - 1); for (let i = NX - 2; i >= 0; i--) an.push((NY - 1) * NX + i); for (let j = NY - 2; j > 0; j--) an.push(j * NX);
    const s0 = pos.length / 3; for (const k of an) for (const dz of [0, -3]) { pos.push(pos[k * 3], pos[k * 3 + 1] + dz, pos[k * 3 + 2]); for (let q = 0; q < 3; q++) { nor.push(nor[k * 3 + q]); col.push(col[k * 3 + q]); } } an.forEach((_, q) => { const a = s0 + q * 2, b = s0 + ((q + 1) % an.length) * 2; idx.push(a, a + 1, b + 1, a, b + 1, b); }); }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ge.setIndex(idx); ge.computeBoundingSphere();
  const m = new THREE.Mesh(ge, TERR.mat); m.name = 'suelo-expofuturo'; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lejos = 0; root.add(m); EXPO.tri += idx.length / 3;
}

/* ───────── materiales ───────── */
const FN = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
function materiales() {
  const R = rnd(9302), DS = THREE.DoubleSide, M = {}, rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o)), liso = (c, o) => std(Object.assign({ color: c }, o || {}));
  const noche = (m, k) => { m.userData.night = k; TRK.nightMats = (TRK.nightMats || []).concat(m); return m; }, piso = (map, f) => std({ map, roughness: .94, polygonOffset: true, polygonOffsetFactor: f || -1.5, polygonOffsetUnits: (f || -1.5) * 2 });
  /* pañete blanco con el chorreado de las lluvias (una vuelta, 6 m) */
  M.pan = std({ vertexColors: true, side: DS, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 1600, ['rgba(90,90,80,.05)', 'rgba(255,255,255,.2)'], 6); for (let k = 0; k < 26; k++) { c.fillStyle = 'rgba(80,80,70,' + (.02 + R() * .03) + ')'; c.fillRect(R() * w, 0, 2 + R() * 9, h); } })) });
  /* cubiertas de lámina: la del pabellón, la del corredor y la de la nave del suroriente (una vuelta, 3 m) */
  const lam = (base, o) => std(Object.assign({ side: DS, roughness: .55, metalness: .2, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { c.fillStyle = 'rgba(0,0,0,.17)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(x + 3, 0, 3, h); } ruido(R, c, w, h, 700, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.05)'], 16); })) }, o || {}));
  M.teal = lam('#6d9088'); M.azul = lam('#3d7380'); M.turq = lam('#3b9c86'); M.oliva = lam('#8d9a68', { metalness: 0, roughness: .9 }); M.blanca = lam('#eceeed'); M.grisT = lam('#a9adab');
  /* adoquín gris, franja rojiza y piso del corredor */
  const adoq = (junta, C, n) => piso(rep(tex(256, 256, (c, w, h) => { c.fillStyle = junta; c.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); } ruido(R, c, w, h, n || 1500, ['rgba(40,38,34,.12)', 'rgba(230,226,214,.08)'], 5); for (let k = 0; k < 7; k++) { c.fillStyle = 'rgba(40,40,36,.05)'; c.beginPath(); c.arc(R() * w, R() * h, 12 + R() * 34, 0, 7); c.fill(); } })));
  M.ado = adoq('#66635c', ['#96938a', '#8c897f', '#a19d92', '#918d82', '#9a958b']); M.adoR = adoq('#5d4038', ['#9a6354', '#8c5649', '#a56d5c', '#925d4f']); M.bor = piso(rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#c9c5b8'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 900, ['rgba(60,60,55,.12)', 'rgba(255,255,250,.12)']); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 0, 2, h); c.fillRect(0, 0, w, 2); })), -2.5);
  M.tierra = piso(rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#8f7355'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 6000, ['rgba(70,50,32,.2)', 'rgba(205,180,145,.16)', 'rgba(110,120,70,.12)'], 7); })), -2.5);
  M.pint = std({ color: 0xdedbd0, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }); M.pinA = std({ color: 0xd9b422, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 });
  /* celosía color arena, calada en triángulos (una vuelta, 1,2 m) */
  M.celo = std({ side: DS, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#b79f74'; c.fillRect(0, 0, w, h); const s = w / 6; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const x = i * s, y = j * s, u = (i + j) & 1; c.fillStyle = 'rgba(52,42,28,.82)'; c.beginPath(); if (u) { c.moveTo(x + 3, y + s - 3); c.lineTo(x + s - 3, y + s - 3); c.lineTo(x + s / 2, y + 4); } else { c.moveTo(x + 3, y + 3); c.lineTo(x + s - 3, y + 3); c.lineTo(x + s / 2, y + s - 4); } c.fill(); c.fillStyle = 'rgba(255,240,205,.22)'; c.fillRect(x, y, s, 1.4); } })) });
  /* vidriera de la entrada: vano de 3,6 × 3,4 m, con el patio claro del otro lado */
  const vid = n => (c, X, Y, Rr, w) => { const g = c.createLinearGradient(0, Y(3.4), 0, Y(0)); if (n) { g.addColorStop(0, '#fff0cc'); g.addColorStop(.55, '#d8b777'); g.addColorStop(1, '#5d4a2c'); } else { g.addColorStop(0, '#2b343b'); g.addColorStop(.45, '#46535a'); g.addColorStop(.62, '#7d8a86'); g.addColorStop(1, '#4b4f4c'); } c.fillStyle = g; c.fillRect(0, 0, w, Y(0));
    if (!n) { for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(20,26,30,' + (.12 + R() * .25) + ')'; const x = R() * 3.4; c.fillRect(X(x), Y(2.6), X(.08 + R() * .3), Y(0) - Y(2.6)); } c.fillStyle = 'rgba(255,255,255,.09)'; c.beginPath(); c.moveTo(X(.3), Y(0)); c.lineTo(X(1.5), Y(3.4)); c.lineTo(X(2.2), Y(3.4)); c.lineTo(X(1), Y(0)); c.fill(); }
    for (const x of [0, .9, 1.8, 2.7]) Rr(x, 0, x + .05, 3.4, n ? '#1c1a16' : '#76828c'); Rr(0, 2.35, 3.6, 2.42, n ? '#1c1a16' : '#76828c'); Rr(0, 0, 3.6, .08, n ? '#000' : '#5f6a73'); };
  M.vid = noche(std({ map: rep(dib(512, 512, 3.6, 3.4, vid(0))), emissive: 0xffffff, emissiveMap: rep(dib(256, 256, 3.6, 3.4, vid(1))), emissiveIntensity: 0, roughness: .25, metalness: .15, side: DS }), .75);
  /* paneles de color de la calle 94: 24 × 3,3 m, planchas horizontales y unas pocas ventanas */
  const COL = ['#eeb878', '#e9ad68', '#f0c18a', '#dd9a4e', '#e6a860', '#c98740', '#c3c1b9', '#d2d0c8', '#8f5f4f', '#eeb878', '#f3cb9b'], PZ = []; for (let f = 0; f < 6; f++) for (let x = 0; x < 24;) { const l = Math.min(24 - x, 1.6 + ((R() * 5) | 0) * .8); PZ.push([x, f * .55, l, COL[(R() * COL.length) | 0]]); x += l; }
  const VN = [[2.2, 1.65, 2.4, .55], [8.6, 1.1, 1.6, .55], [13.4, 1.65, 3.2, .55], [19.6, .55, 1.2, 1.65]];
  M.color = noche(std({ side: DS, map: rep(dib(2048, 256, 24, 3.3, (c, X, Y, Rr) => { for (const p of PZ) { Rr(p[0], p[1], p[0] + p[2], p[1] + .55, p[3]); Rr(p[0], p[1], p[0] + .02, p[1] + .55, 'rgba(70,45,20,.35)'); } for (let f = 0; f < 12; f++) Rr(0, f * .275, 24, f * .275 + .015, 'rgba(80,50,20,' + (f & 1 ? .12 : .3) + ')'); for (const v of VN) { Rr(v[0] - .06, v[1] - .04, v[0] + v[2] + .06, v[1] + v[3] + .04, '#e9e8e3'); Rr(v[0], v[1], v[0] + v[2], v[1] + v[3], '#4a5a62'); for (let x = v[0] + .8; x < v[0] + v[2] - .1; x += .8) Rr(x, v[1], x + .04, v[1] + v[3], '#dfe2e2'); } })),
    emissive: 0xffffff, emissiveIntensity: 0, emissiveMap: rep(dib(1024, 128, 24, 3.3, (c, X, Y, Rr, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (const v of VN) Rr(v[0], v[1], v[0] + v[2], v[1] + v[3], '#ffe0a4'); })) }), .8);
  /* planta baja retranqueada de esa fachada (vano de 8 m) y frentes de los salones, el pabellón y las oficinas (vano de 7 m) */
  const baja = n => (c, X, Y, Rr, w, h) => { Rr(0, 0, 8, 3.8, n ? '#000' : '#dcdad3'); if (!n) ruido(R, c, w, h, 700, ['rgba(60,60,55,.06)'], 8); Rr(.8, .9, 3.4, 2.7, n ? '#c79a56' : '#2f3a41'); Rr(4.6, 0, 6.6, 2.6, n ? '#6e552e' : '#4a4038'); if (!n) { for (const x of [1.65, 2.5]) Rr(x, .9, x + .05, 2.7, '#b7bcbd'); Rr(5.58, 0, 5.62, 2.6, '#241e18'); Rr(0, 0, 8, .35, '#a9a69c'); } };
  M.baja = noche(std({ side: DS, map: rep(dib(512, 256, 8, 3.8, baja(0))), emissive: 0xffffff, emissiveMap: rep(dib(256, 128, 8, 3.8, baja(1))), emissiveIntensity: 0 }), .6);
  const frente = n => (c, X, Y, Rr, w, h) => { Rr(0, 0, 14, 4.6, n ? '#000' : '#efeee9'); if (!n) ruido(R, c, w, h, 900, ['rgba(60,60,55,.05)'], 8);
    Rr(.5, 0, 6.5, 3.1, n ? '#ffe3ab' : '#35444d'); Rr(7.7, 0, 10.7, 2.9, n ? '#0c0a07' : '#8d959a'); Rr(11.4, 1, 13.4, 2.5, n ? '#e9bd77' : '#3a4850');
    for (const x of [.5, 2, 3.45, 4.95, 6.45]) Rr(x, 0, x + .06, 3.1, n ? '#1a1712' : '#aeb5b8'); Rr(.5, 2.3, 6.5, 2.36, n ? '#1a1712' : '#aeb5b8'); if (!n) { for (let y = .15; y < 2.9; y += .2) Rr(7.7, y, 10.7, y + .03, 'rgba(0,0,0,.2)'); Rr(12.38, 1, 12.43, 2.5, '#cfd3d3'); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(X(.8), Y(3), X(1), Y(0) - Y(2.9)); Rr(0, 0, 14, .12, '#a8a59b'); Rr(0, 3.75, 14, 4.05, '#5e8f99'); } };
  M.frente = noche(std({ side: DS, map: rep(dib(1024, 340, 14, 4.6, frente(0))), emissive: 0xffffff, emissiveMap: rep(dib(512, 170, 14, 4.6, frente(1))), emissiveIntensity: 0 }), .8);
  /* lámina blanca del pabellón: vano de 8 × 10 m, con rejilla de ventilación arriba y zócalo de concreto; con y sin portón */
  const nave = pta => (c, X, Y, Rr, w, h) => { Rr(0, 0, 8, 10, '#e9ebe9'); for (let x = 0; x < 8; x += .33) { Rr(x, 1.2, x + .05, 10, 'rgba(0,0,0,.08)'); Rr(x + .05, 1.2, x + .1, 10, 'rgba(255,255,255,.35)'); } Rr(0, 0, 8, 1.2, '#b9b7ae'); ruido(R, c, w, h, 900, ['rgba(60,60,55,.05)'], 7); Rr(0, 7.6, 8, 8.9, '#8b9496'); for (let y = 7.7; y < 8.9; y += .2) Rr(0, y, 8, y + .09, '#c5cbcb'); Rr(0, 0, .3, 10, '#c9cbc7'); if (pta) { Rr(1.6, 0, 6.8, 5, '#5f7f86'); for (let y = .1; y < 5; y += .28) Rr(1.6, y, 6.8, y + .04, 'rgba(0,0,0,.18)'); Rr(1.45, 5, 6.95, 5.2, '#d3d5d2'); } };
  M.nave = std({ side: DS, map: rep(dib(256, 320, 8, 10, nave(0))) }); M.naveP = std({ side: DS, map: rep(dib(256, 320, 8, 10, nave(1))) });
  /* zócalo de piedra gris */
  M.zoc = std({ side: DS, map: rep(tex(256, 128, (c, w, h) => { c.fillStyle = '#6d7073'; c.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) { c.fillStyle = ['#84878a', '#7b7e82', '#8c8f91', '#75797c'][(R() * 4) | 0]; c.fillRect((i + (j & 1) * .5) * 64 + 1, j * 32 + 1, 62, 30); } ruido(R, c, w, h, 900, ['rgba(30,30,30,.1)', 'rgba(230,230,230,.08)']); })) });
  M.con = std({ side: DS, vertexColors: true, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#b5b3aa'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 3500, ['rgba(60,60,55,.09)', 'rgba(240,240,230,.1)']); for (let k = 0; k < 12; k++) { c.fillStyle = 'rgba(50,52,46,' + (.04 + R() * .07) + ')'; c.fillRect(R() * w, 0, 5 + R() * 16, h * (.3 + R() * .7)); } })) });
  M.malla = std({ side: DS, alphaTest: .4, roughness: .6, map: rep(tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(150,156,152,.95)'; c.lineWidth = 1.7; for (let k = -8; k < 16; k++) { c.beginPath(); c.moveTo(k * 8, 0); c.lineTo(k * 8 + h, h); c.moveTo(k * 8, h); c.lineTo(k * 8 + h, 0); c.stroke(); } c.fillStyle = '#8a918c'; c.fillRect(0, 0, w, 3); })) });
  M.gris = liso(0x8492a0, { roughness: .5, metalness: .35 }); M.aleta = liso(0xb9c0c5, { roughness: .45, metalness: .4 }); M.osc = liso(0x3a4147, { roughness: .5, metalness: .3 }); M.acero = liso(0xb4babd, { roughness: .35, metalness: .7 }); M.ama = liso(0xe3bd1c, { roughness: .6 }); M.rojo = liso(0xc23a2c, { roughness: .6 }); M.blan = liso(0xf1f0eb, { roughness: .7 }); M.pos = liso(0xa5a296); M.mad = liso(0x6f6354); M.cab = liso(0x1c1d1f, { roughness: .7 });
  /* letras metálicas de la entrada: 13 × 3,2 m; la última «o», un aro grande */
  const letras = f => (c, X, Y) => { c.clearRect(0, 0, 2048, 512); c.textBaseline = 'alphabetic'; const px = Y(0) - Y(1), g = c.createLinearGradient(0, Y(2.4), 0, Y(0)); g.addColorStop(0, f ? '#f4f6f7' : '#8b9398'); g.addColorStop(.5, f ? '#c3cace' : '#7a8287'); g.addColorStop(1, f ? '#e2e6e8' : '#6c7479'); c.fillStyle = g; c.strokeStyle = g; c.font = '500 ' + (2.35 * px) + 'px ' + FN; const t = 'ExpoFutur', an = c.measureText(t).width, esc = X(9.85) / an; c.save(); c.translate(X(.15), Y(.12)); c.scale(esc, 1); c.fillText(t, 0, 0); c.restore();
    c.lineWidth = X(.42); c.beginPath(); c.ellipse(X(11.62), Y(1.62), X(1.08), px * 1.3, 0, 0, 7); c.stroke(); };
  M.let = std({ map: dib(2048, 512, 13, 3.2, letras(1)), alphaTest: .5, roughness: .35, metalness: .5, side: DS }); M.letC = std({ map: dib(1024, 256, 13, 3.2, letras(0)), alphaTest: .5, roughness: .4, metalness: .5, side: DS }); 
  M.letN = noche(std({ map: dib(1024, 256, 13, 3.2, letras(1)), alphaTest: .5, emissive: 0xffffff, emissiveMap: M.let.map, emissiveIntensity: 0, side: DS }), .7);
  /* la valla azul noche entre las torres: 24 × 3 m */
  M.valla = noche(std({ side: DS, roughness: .6, emissive: 0xffffff, emissiveIntensity: 0, map: dib(2048, 256, 24, 3, (c, X, Y, Rr, w, h) => { Rr(0, 0, 24, 3, '#1d3140'); const onda = (col, y0, a, b, lw) => { c.strokeStyle = col; c.lineWidth = Y(0) - Y(lw); c.beginPath(); c.moveTo(X(-1), Y(y0)); c.bezierCurveTo(X(4), Y(y0 + a), X(7), Y(y0 - b), X(13), Y(y0 + 1.2)); c.stroke(); }; onda('#1f7f9a', .3, 3.2, .4, .5); onda('#8bbf3f', -.2, 3.4, 1, .22); onda('#2f9d8f', 1.2, 2.4, 1.8, .3); onda('#14506a', 2.4, -1.2, 1.5, .6);
    c.fillStyle = '#f2f5f5'; c.textBaseline = 'middle'; c.font = '600 ' + (1.35 * h / 3) + 'px ' + FN; c.fillText('ExpoFuturo', X(13.4), Y(1.45)); const an = c.measureText('ExpoFuturo').width; c.strokeStyle = '#49b7c4'; c.lineWidth = h * .06; c.beginPath(); c.arc(X(13.4) + an + X(1.3), Y(1.5), h * .26, .6, 5.6); c.stroke(); c.strokeStyle = '#8bbf3f'; c.beginPath(); c.arc(X(13.4) + an + X(1.3), Y(1.5), h * .15, 3.2, 8); c.stroke(); }) }), .28); M.valla.emissiveMap = M.valla.map;
  return M;
}

/* ───────── la obra ───────── */
function obra(root) {
  const O = new Obra('expofuturo'), K = kit(O), M = materiales(), R = rnd(1519), P3 = K.p3, mix = K.mix, un = K.un, LUCES = [], BL = [1, 1, 1], GR = [.86, .85, .82], zs = p => gz(p[0], p[1]);
  const cont = (P, z0, z1, mat, t, col, salta) => { const B = O.buf(mat); P.forEach((a, k) => { if (salta && salta.includes(k)) return; const b = P[(k + 1) % P.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .05) K.pano(B, a, b, z0, z1, z1, t || 6, col || BL); }); };
  /* la línea P corrida d metros a su derecha */
  const lado = (P, d) => P.map((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], t = un(a, b); return [p[0] + t[1] * d, p[1] - t[0] * d]; });
  /* paño con un lienzo de Wm × Hm metros que se ajusta a un número entero de vueltas */
  const lienzo = (mat, a, b, z0, H, Wm, k0) => { const B = O.buf(mat), n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / Wm)); for (let k = 0; k < n; k++) { const p = mix(a, b, k / n), q = mix(a, b, (k + 1) / n), u = (k0 || 0); B.quad(P3(p, z0), P3(q, z0), P3(q, z0 + H), P3(p, z0 + H), [u, 0, u + 1, 0, u + 1, 1, u, 1]); } };
  /* caja de planta cualquiera: muros de pañete, antepecho y cubierta */
  const cuerpo = (P, z0, z1, techo, o) => { const q = o || {}, pp = q.pp === undefined ? .55 : q.pp; if (areaP(P) < 0) P = P.slice().reverse(); if (!q.sinMuro) cont(P, z0, z1, q.mat || M.pan, q.t, q.col, q.salta); if (pp > 0) { const Q = corrido(P, -.22), B = O.buf(M.pan); P.forEach((a, k) => { const n = (k + 1) % P.length, b = P[n]; B.quad(P3(Q[n], z1 - pp), P3(Q[k], z1 - pp), P3(Q[k], z1), P3(Q[n], z1), null, GR); B.quad(P3(a, z1), P3(b, z1), P3(Q[n], z1), P3(Q[k], z1), null, BL); }); O.tapa(Q, null, z1 - pp, techo, 3, q.cj || caja(P)); } else O.tapa(P, null, z1, techo, 3, q.cj || caja(P)); };
  const maq = (x, y, z, l, w, h, dir) => { box(O.parts, [x, y], z, l, w, h, dir || [1, 0], O.M.blanco, false); box(O.parts, [x, y], z + h, l * .7, w * .7, .08, dir || [1, 0], M.osc, false); };

  /* ── centro de convenciones ── */
  { const z1 = ZP + 11.4, zl = ZP + 4.2, NF = FACH.length - 1, cj = { ...caja(SALON) };
    cont(CONV, ZP - .6, z1, M.pan, 6, BL, [16, 17, 18, 19]);          /* la fachada de la calle 94 va aparte */
    cuerpo(CONV, ZP, z1, M.blanca, { sinMuro: true, cj });
    cuerpo(SALON, z1 - .6, z1 + 1, M.blanca, { cj, pp: .25 });
    /* antepecho blanco, banda de paneles de color, repisa y planta baja retranqueada con muro bajo */
    const FI = lado(FACH, -2.4); O.losa(FACH.concat(FI.slice().reverse()), null, .12, M.bor, 2); for (const k of [0, NF]) for (const sg of [0, 1]) O.buf(M.pan).quad(P3(sg ? FACH[k] : FI[k], ZP - .5), P3(sg ? FI[k] : FACH[k], ZP - .5), P3(sg ? FI[k] : FACH[k], zl), P3(sg ? FACH[k] : FI[k], zl), null, GR);
    let s = 0; for (let k = 0; k < NF; k++) { const a = FACH[k], b = FACH[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = un(a, b), n = [t[1], -t[0]], des = (p, d) => [p[0] + n[0] * d, p[1] + n[1] * d];
      K.pano(O.buf(M.pan), a, b, ZP + 7.9, z1, z1, 6, BL); O.buf(M.color).quad(P3(des(a, -.08), zl + .4), P3(des(b, -.08), zl + .4), P3(des(b, -.08), ZP + 7.9), P3(des(a, -.08), ZP + 7.9), [s / 24, 0, (s + L) / 24, 0, (s + L) / 24, 1, s / 24, 1]);
      O.buf(M.pan).wall(des(a, .15), des(b, .15), zl + .45, zl + .45, zl - .5, zl - .5, 1, 6, BL);
      const ai = FI[k], bi = FI[k + 1]; O.buf(M.pan).quad(P3(ai, zl - .4), P3(a, zl - .4), P3(b, zl - .4), P3(bi, zl - .4), null, GR); O.buf(M.baja).quad(P3(ai, ZP), P3(bi, ZP), P3(bi, zl - .4), P3(ai, zl - .4), [s / 8, 0, (s + L) / 8, 0, (s + L) / 8, 1, s / 8, 1]);
      const m = Math.max(1, Math.round(L / 7.5)); for (let q = 0; q < m; q++) { const c0 = mix(a, b, q / m), c1 = mix(a, b, (q + 1) / m), pa = mix(c0, c1, .1), pb = mix(c0, c1, q % 3 === 1 ? .5 : .97); box(O.parts, des(c0, -.3), ZP - .3, .5, .5, 4.2, t, O.M.blanco); O.buf(M.pan).wall(des(pa, -.2), des(pb, -.2), ZP + 1.05, ZP + 1.05, ZP - .5, ZP - .5, .2, 6, BL); if (q % 2) LUCES.push([...des(c0, 1.5), ZP, 6]); }
      /* junta fina a media altura del antepecho */
      beam(O.parts, P3(des(a, .02), ZP + 9.6), P3(des(b, .02), ZP + 9.6), .05, .05, O.M.hormigon, false); s += L; }
    /* el extremo sur: ventana alta y panel naranja */
    { const a = CONV[0], b = CONV[1], t = un(a, b), n = [t[1], -t[0]], c = mix(a, b, .5), q = d => [c[0] + n[0] * d, c[1] + n[1] * d]; box(O.parts, q(.06), ZP + 5, 3.6, .1, 2.6, t, M.osc, false); box(O.parts, [c[0] + t[0] * 2.8 + n[0] * .05, c[1] + t[1] * 2.8 + n[1] * .05], ZP + 5, 1.2, .1, 2.6, t, liso(0xe9a55c), false); for (const e of [-1.1, 0, 1.1]) box(O.parts, [c[0] + t[0] * e + n[0] * .13, c[1] + t[1] * e + n[1] * .13], ZP + 5, .07, .06, 2.6, t, O.M.blanco, false); }
    /* frente a la plazoleta, detrás del corredor blanco */
    lienzo(M.frente, [CONV[4][0] + .06, CONV[4][1] - .03], [CONV[5][0] + .06, CONV[5][1] - .03], ZP, 4.6, 12); lienzo(M.frente, [CONV[5][0] + .05, CONV[5][1] - .06], [CONV[6][0] + .05, CONV[6][1] - .06], ZP, 4.6, 14); lienzo(M.frente, [CONV[6][0] + .05, CONV[6][1] - .06], [CONV[7][0] + .05, CONV[7][1] - .06], ZP, 4.6, 14);
    /* paneles solares: dos franjas en cuatro tramos, y los equipos de la cubierta */
    const S = [[-3957, 2650], [-3947.5, 2647.5], [-3911, 2693], [-3921, 2699.7]], zz = z1 + .95, bi = (u, v) => mix(mix(S[0], S[3], u), mix(S[1], S[2], u), v), cs = caja(S);
    for (let k = 0; k < 4; k++) for (const [v0, v1] of [[.03, .47], [.53, .97]]) { const u0 = k / 4 + .008, u1 = (k + 1) / 4 - .008, Q = [bi(u0, v0), bi(u0, v1), bi(u1, v1), bi(u1, v0)]; O.tapa(Q, null, zz + .32, O.T.sol, TILE.sol, cs); for (let q = 0; q < 4; q++) O.buf(M.grisT).quad(P3(Q[q], zz - .1), P3(Q[(q + 1) % 4], zz - .1), P3(Q[(q + 1) % 4], zz + .3), P3(Q[q], zz + .3)); }
    const d = un(SALON[0], SALON[3]); for (const [x, y, l, w, h] of [[-3971, 2647, 5, 3.6, 1.6], [-3963, 2630, 3.6, 2.4, 1.3], [-3971.5, 2661, 3, 2.4, 1.2], [-3917, 2707, 7, 5, 1.8], [-3911, 2702, 3.4, 3, 1.4], [-3898, 2702, 3, 2.2, 1.2], [-3950, 2635.5, 4, 3, 1.7]]) maq(x, y, z1 - .55, l, w, h, d); }

  /* ── pabellón ferial: nave de lámina de 65 × 48 m bajo una cubierta verde agua a dos aguas ── */
  { const cj = caja(PAB), ze = ZP + 10.2, pend = .105, B = O.buf(M.nave), Bp = O.buf(M.naveP), [so, ea, ne, nw] = PAB;
    const cara = (a, b, cual) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 8); for (let k = 0; k < n; k++) { const p = mix(a, b, k / n), q = mix(a, b, (k + 1) / n); (cual(k, n) ? Bp : B).quad(P3(p, ZP - .4), P3(q, ZP - .4), P3(q, ze), P3(p, ze)); } };
    cara(ea, ne, () => false); cara(ne, nw, (k, n) => k % 2 === 1 && k < n); cara(so, ea, () => false); cara(nw, so, () => false);
    O.dosAguas(cj, ze, M.teal, 3, 1, null, { vuelo: .8, pend });
    const half = cj.W / 2, rise = half * pend; for (const s of [-1, 1]) { const a = cj.pt(s * cj.L / 2, half), b = cj.pt(s * cj.L / 2, -half), c = cj.pt(s * cj.L / 2, 0); O.buf(M.pan).tri(P3(a, ze), P3(b, ze), P3(c, ze + rise), null, GR); beam(O.parts, P3(a, ze), P3(c, ze + rise), .3, .4, O.M.blanco, false); beam(O.parts, P3(b, ze), P3(c, ze + rise), .3, .4, O.M.blanco, false); }
    const zt = (x, y) => ze + rise - Math.abs(cj.uv(x, y)[1]) * pend; for (const [x, y, l] of [[-3914, 2671.7, 4.6], [-3894.7, 2668.7, 4.2], [-3881.9, 2657.1, 2.6], [-3875.3, 2653.2, 2.8], [-3870, 2647.9, 2.6]]) maq(x, y, zt(x, y) - .1, l, l * .75, 1.3, [cj.ux, cj.uy]);
    /* su frente, hacia el corredor: puertas de vidrio y persianas */
    const f = [cj.uy, -cj.ux], sg = (CP[0] - cj.cx) * f[0] + (CP[1] - cj.cy) * f[1] > 0 ? 1 : -1, d = p => [p[0] + f[0] * sg * .08, p[1] + f[1] * sg * .08]; lienzo(M.frente, d(so), d(ea), ZP, 4.6, 14); }

  /* ── anexo gris del oriente, oficinas de cubierta verde y nave turquesa ── */
  cuerpo(ANEXO, ZP - .5, ZP + 9.4, M.grisT, { mat: M.nave, t: 8, pp: 0 });
  { const z1 = ZP + 5.9, n = 8; cuerpo(OFIC, ZP - .5, z1, M.oliva, { pp: .4 }); for (let k = 0; k < n; k++) { const a = pol(lerp(-25, 16, k / n), RE - .07), b = pol(lerp(-25, 16, (k + 1) / n), RE - .07), u = (k % 2) / 2; O.buf(M.frente).quad(P3(b, ZP), P3(a, ZP), P3(a, ZP + 4.6), P3(b, ZP + 4.6), [u, 0, u + .5, 0, u + .5, 1, u, 1]); }
    cuerpo(LUCER, z1 - .5, z1 + 1.9, M.teal, { pp: 0 }); maq(-3866, 2602, z1 - .4, 3, 2, 1.1); maq(-3868, 2586, z1 - .4, 2.4, 2, 1); }
  { const z1 = ZP + 9; cuerpo(NAVE, ZP - 1.2, z1 + .4, M.turq, { pp: .4 });
    /* torre de concreto con las antenas */
    const c = [-3869.4, 2575.4], zt = ZP + 16.4; box(O.parts, c, ZP - .5, 3.6, 3.6, zt - ZP + .5, [.86, -.5], O.M.hormigon); box(O.parts, c, zt, 4, 4, .3, [.86, -.5], O.M.hormigon); for (let k = 0; k < 9; k++) { const g = k * 40 * PI / 180, p = [c[0] + Math.cos(g) * 1.9, c[1] + Math.sin(g) * 1.9]; cyl(O.parts, p, zt, .05, .05, 2.9 + (k % 3) * .3, O.M.poste, 6, false); box(O.parts, [p[0] + Math.cos(g) * .16, p[1] + Math.sin(g) * .16], zt + .9, .14, .3, 1.9, [Math.cos(g), Math.sin(g)], O.M.blanco, false); } cyl(O.parts, c, zt, .07, .03, 6, O.M.poste, 6, false); for (const z of [.7, 2.1]) for (let k = 0; k < 9; k++) { const p = g => [c[0] + Math.cos(g) * 1.9, c[1] + Math.sin(g) * 1.9, zt + z]; beam(O.parts, p(k * 40 * PI / 180), p((k + 1) * 40 * PI / 180), .05, .05, O.M.poste, false); } }

  /* ── corredor circular: cubierta azul verdosa sobre columnas al oriente; blanca y más angosta al norte y al sur ── */
  { const rayo = g => { for (let r = RI + 1; r < RE; r += .25) { const p = pol(g, r); if (dentro(p[0], p[1], PAB) || dentro(p[0], p[1], CONV) || dentro(p[0], p[1], ENTR)) return r - .1; } return RE; };
    const tramo = (g0, g1, rm, mat, z0, z1, junta) => { const n = Math.round((g1 - g0) / 2.5), B = O.buf(mat), Bb = O.buf(M.pan);
      for (let k = 0; k < n; k++) { const a = lerp(g0, g1, k / n), b = lerp(g0, g1, (k + 1) / n), ra = Math.min(rm, rayo(a)), rb = Math.min(rm, rayo(b)), zr = r => lerp(z0, z1, (r - RI) / (rm - RI)), ia = P3(pol(a, RI), z0), ib = P3(pol(b, RI), z0), ea = P3(pol(a, ra), zr(ra)), eb = P3(pol(b, rb), zr(rb)), v = q => [q[0], q[1], q[2] - .28], s0 = a * PI / 180 * RI / 3, s1 = b * PI / 180 * RI / 3;
        B.quad(ia, ea, eb, ib, [s0, 0, s0, (ra - RI) / 3, s1, (rb - RI) / 3, s1, 0]); Bb.quad(v(ib), v(eb), v(ea), v(ia), null, GR); Bb.quad(v(ib), v(ia), ia, ib, null, BL); Bb.quad(v(ea), v(eb), eb, ea, null, BL); Bb.quad(P3(pol(b, RI - .05), z0 - .5), P3(pol(a, RI - .05), z0 - .5), P3(pol(a, RI - .05), z0 + .12), P3(pol(b, RI - .05), z0 + .12), null, BL); Bb.quad(P3(pol(a, RI + .1), z0 - .5), P3(pol(b, RI + .1), z0 - .5), P3(pol(b, RI + .1), z0 - .2), P3(pol(a, RI + .1), z0 - .2), null, GR); }
      const c = Math.round((g1 - g0) / 8); for (let k = 0; k <= c; k++) { const g = lerp(g0, g1, k / c), re = Math.min(rm, rayo(g)); cyl(O.parts, pol(g, RI + .35), ZP - .2, .2, .2, z0 - ZP, M.gris, 12); if (re > RI + 7) cyl(O.parts, pol(g, re - .5), ZP - .2, .2, .2, z0 - ZP + .2, M.gris, 12); beam(O.parts, P3(pol(g, RI + .2), z0 - .42), P3(pol(g, re - .2), z0 - .3), .18, .3, M.gris, false); if (junta) beam(O.parts, P3(pol(g, RI), z0 + .04), P3(pol(g, re), lerp(z0, z1, (re - RI) / (rm - RI)) + .04), .16, .1, O.M.blanco, false); if (k % 2 === 0) { box(O.parts, pol(g + 4, RI + 2.6), z0 - .36, .9, .3, .08, un([0, 0], pol(g, 1).map((v, q) => v - CP[q])), O.M.luz, false); LUCES.push([...pol(g + 4, RI + 2.6), ZP, 6.5]); } } };
    tramo(-65, 58, RE, M.azul, ZP + 5, ZP + 5.5, true); tramo(58, 128, RB, M.blanca, ZP + 5, ZP + 5.35, false); tramo(-99, -65, RB, M.blanca, ZP + 5, ZP + 5.35, false);
    /* su piso, un dedo más alto que la plazoleta */
    const Bs = O.bs(M.bor); for (let g = -99; g < 128; g += 3) { const a = pol(g, RI - .3), b = pol(g, Math.min(RE, rayo(g))), c = pol(g + 3, Math.min(RE, rayo(g + 3))), d = pol(g + 3, RI - .3), t = p => [p[0] / 2, p[1] / 2]; Bs.quad(P3(a, ZP + .17), P3(b, ZP + .17), P3(c, ZP + .17), P3(d, ZP + .17), [...t(a), ...t(b), ...t(c), ...t(d)]); O.buf(M.con).quad(P3(d, ZP), P3(a, ZP), P3(a, ZP + .17), P3(d, ZP + .17), null, BL); } }

  /* ── edificio de entrada ── */
  { const Z = ZP + .12, H1 = 3.45, H2 = 6.35, [a, b, c, d] = ENTR, t = un(a, b), n = [t[1], -t[0]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = (s, o) => [a[0] + t[0] * s + n[0] * o, a[1] + t[1] * s + n[1] * o], AZ = M.gris;
    O.losa(corrido(ENTR, 1.2), null, .14, M.bor, 2, null, 5);
    for (const [p, r] of [[a, b], [b, c], [c, d], [d, a]]) { const l = Math.hypot(r[0] - p[0], r[1] - p[1]), u = un(p, r), nn = [u[1], -u[0]], m = Math.max(1, Math.round(l / 3.6)), w = l / m, at = (s, o) => [p[0] + u[0] * s + nn[0] * o, p[1] + u[1] * s + nn[1] * o];
      lienzo(M.vid, p, r, Z, H1, 3.6); O.buf(M.celo).quad(P3(p, Z + H1), P3(r, Z + H1), P3(r, Z + H2), P3(p, Z + H2), [0, 0, l / 1.2, 0, l / 1.2, (H2 - H1) / 1.2, 0, (H2 - H1) / 1.2]);
      for (let k = 0; k <= m; k++) box(O.parts, at(k * w, .22), Z - .1, .24, .34, H2, u, AZ);
      /* paños de celosía que bajan hasta el piso en algunos vanos, y las aletas claras de arriba */
      for (let k = 0; k < m; k++) if (k % 5 === 2 || k % 5 === 4 && p !== a) { const e = at(k * w + .3, .14), f = at((k + 1) * w - .3, .14); O.buf(M.celo).quad(P3(e, Z), P3(f, Z), P3(f, Z + H1), P3(e, Z + H1), [0, 0, w / 1.2, 0, w / 1.2, H1 / 1.2, 0, H1 / 1.2]); }
      const na = Math.round(l / .92); for (let k = 0; k <= na; k++) { const s = k * l / na; beam(O.parts, P3(at(s, .3), Z + H1 + .2), P3(at(s, .62), Z + H2 - .05), .07, .3, M.aleta, false); } }
    /* losa de cubierta con alero y franja gris */
    { const A = corrido(ENTR, 1), z = Z + H2; O.tapa(A, null, z + .38, M.blanca, 3, caja(ENTR)); cont(A, z, z + .4, M.con, 3, [.62, .66, .7]); O.buf(M.pan).quad(P3(A[3], z), P3(A[2], z), P3(A[1], z), P3(A[0], z), null, GR); for (const [s, o] of [[9, -8], [22, -9], [29, -8]]) { const p = q(s, o); maq(p[0], p[1], z + .38, 2.4, 1.6, 1, t); } }
    /* marquesina de todo el frente, que sigue 9 m más allá sobre columnas redondas */
    { const z = Z + H1 - .1, s0 = -1.2, s1 = L + 9, w = 3.4, Q = [q(s0, w), q(s1, w), q(s1, -.1), q(s0, -.1)]; const B = O.buf(M.grisT); B.quad(P3(Q[0], z + .26), P3(Q[1], z + .26), P3(Q[2], z + .26), P3(Q[3], z + .26), [0, 0, 16, 0, 16, 1, 0, 1]); B.quad(P3(Q[3], z), P3(Q[2], z), P3(Q[1], z), P3(Q[0], z), [0, 0, 16, 0, 16, 1, 0, 1]); cont(Q, z, z + .26, M.con, 3, [.6, .66, .74]);
      for (let s = 1; s < s1; s += 6.2) { cyl(O.parts, q(s, w - .35), Z - .2, .11, .11, z - Z + .2, AZ, 10); if (s > L + .5) cyl(O.parts, q(s, .3), Z - .2, .11, .11, z - Z + .2, AZ, 10); }
      for (let s = 3; s < s1 - 1; s += 6.2) { box(O.parts, q(s, w / 2), z - .06, .9, .3, .08, t, O.M.luz, false); LUCES.push([...q(s, w / 2 + .8), ZP, 6.5]); }
      /* cercha curva sobre la marquesina, de las letras hacia la derecha */
      const zc = z + .55, al = 1.05, cu = s => w - .5 - 1.6 * Math.pow((s - 15) / (s1 - 16), 2), N = 22, pt = (k, e) => { const s = lerp(15, s1 - .6, k / N); return P3(q(s, cu(s)), zc + e * al); };
      for (let k = 0; k < N; k++) { beam(O.parts, pt(k, 0), pt(k + 1, 0), .09, .09, AZ, false); beam(O.parts, pt(k, 1), pt(k + 1, 1), .09, .09, AZ, false); beam(O.parts, pt(k, k & 1), pt(k + 1, k & 1 ? 0 : 1), .06, .06, AZ, false); if (k % 4 === 0) beam(O.parts, [pt(k, 0)[0], pt(k, 0)[1], z + .2], pt(k, 1), .07, .07, AZ, false); }
      /* las letras: caras delantera y trasera con canto */
      const A = (o, B2) => { const p = q(1.2, o), r = q(14.2, o); B2.quad(P3(p, z + .3), P3(r, z + .3), P3(r, z + 3.5), P3(p, z + 3.5)); }; for (let k = 0; k < 5; k++) A(w - .42 + k * .045, O.buf(M.letC, false)); A(w - .18, O.buf(M.let)); A(w - .175, O.buf(M.letN, false)); for (const s of [2, 5, 8, 11, 13]) beam(O.parts, P3(q(s, w - .4), z + .26), P3(q(s, w - .4), z + .7), .06, .06, M.osc, false); }
    /* las dos torres de concreto y la valla */
    { const T1 = [-3926.2, 2548.2], T2 = [-3901, 2551], u = un(T1, T2), nn = [u[1], -u[0]]; cuerpo(TRAS, ZP - .4, ZP + 4.7, M.blanca, { pp: .3 }); for (const p of [T1, T2]) { box(O.parts, p, ZP - .4, 3.2, 2.6, p === T1 ? 11.9 : 11, u, O.M.hormigon); box(O.parts, p, ZP + (p === T1 ? 11.5 : 10.6), 3.5, 2.9, .22, u, O.M.blanco, false); }
      const p = [T1[0] + u[0] * 1.6 + nn[0] * 1, T1[1] + u[1] * 1.6 + nn[1] * 1], r = [T2[0] - u[0] * 1.6 + nn[0], T2[1] - u[1] * 1.6 + nn[1]], z0 = ZP + 7.2; O.buf(M.valla).quad(P3(p, z0), P3(r, z0), P3(r, z0 + 2.9), P3(p, z0 + 2.9)); const e = [p[0] - nn[0] * .5, p[1] - nn[1] * .5], f = [r[0] - nn[0] * .5, r[1] - nn[1] * .5]; O.buf(M.con).quad(P3(f, z0), P3(e, z0), P3(e, z0 + 2.9), P3(f, z0 + 2.9), null, [.5, .55, .6]); for (const z of [z0, z0 + 2.9]) O.buf(M.con).quad(P3(p, z), P3(r, z), P3(f, z), P3(e, z), null, [.5, .55, .6]);
      for (let k = 1; k < 6; k++) { const m = mix(e, f, k / 6); beam(O.parts, P3(m, ZP + 4.4), P3(m, z0 + 2.7), .16, .16, O.M.poste, false); } } }
  /* edificio bajo de la izquierda: pañete blanco, zócalo de piedra gris y ventanas pequeñas con reja */
  { const z1 = ZP + 4.7; cuerpo(BAJO, ZP - .4, z1, M.oliva, { pp: .45 }); cont(corrido(BAJO, .06), ZP - .4, ZP + 1.35, M.zoc, 2, BL); const A = corrido(BAJO, .55); [0, 1, 5].forEach(k => { const a = A[k], b = A[(k + 1) % 6]; beam(O.parts, P3(a, ZP + 3.3), P3(b, ZP + 3.3), .9, .16, O.M.blanco, false); });
    const a = BAJO[1], b = BAJO[2], t = un(a, b), n = [t[1], -t[0]]; for (const [s, w, h, z] of [[3.4, 1.3, .7, 1.7], [6.6, 1.3, .7, 1.7], [12.6, 1.1, .7, 1.7], [9.8, 1, 2.2, .05]]) { const p = [a[0] + t[0] * s + n[0] * .08, a[1] + t[1] * s + n[1] * .08]; box(O.parts, p, ZP + z, w + .16, .08, h + .1, t, O.M.blanco, false); box(O.parts, [p[0] + n[0] * .05, p[1] + n[1] * .05], ZP + z + .05, w, .06, h, t, M.osc, false); } }

  /* ── pisos: plazoleta, patio de entrada con su franja rojiza, parqueadero, vía interna ── */
  O.losa(PLAZA, null, .07, M.ado, 1.7); O.losa(arco(-99, 128, RI, 40).concat([[-3946, 2625], [-3956, 2607], [-3949, 2602], [-3954, 2596], [-3921, 2570.5], [-3926, 2561]]), null, .09, M.ado, 1.7); O.losa(PATIO_S, null, .07, M.ado, 1.7); O.losa(PARQ, null, .08, M.ado, 1.7); O.losa(TIERRA, null, .11, M.tierra, 5); O.losa(PATIO_N, null, .06, O.S.con, 4);
  O.cinta(INTERNA, 3.4, .1, O.S.asf, 6); O.cinta(ACCESO, 3.1, .1, O.S.asf, 6); O.cinta([[-3961.5, 2516], [-3954, 2533], [-3946, 2546], [-3934.5, 2563]], 3.4, .1, M.ado, 1.7);
  O.cinta([[-3936.8, 2516], [-3932.6, 2532]], 1.1, .11, M.adoR, 2.2); for (const e of [-1.25, 1.25]) O.cinta([[-3936.8 + e, 2516], [-3932.6 + e, 2532]], .16, .12, M.bor, 2);
  O.cinta([[-3957, 2515.7], [-3945, 2514.5], [-3886.2, 2516.8], [-3880.4, 2522.2]], 1.6, .13, M.bor, 2);
  /* plazas pintadas y carros */
  { const u = un([-4012, 2608], [-3940, 2555]), n = [-u[1], u[0]], Bp = O.bs(M.pint); const raya = (p, d, l, w) => { const e = [p[0] + d[0] * l, p[1] + d[1] * l], v = [-d[1] * w / 2, d[0] * w / 2], z = x => gz(x[0], x[1]) + .13; const Q = [[p[0] - v[0], p[1] - v[1]], [e[0] - v[0], e[1] - v[1]], [e[0] + v[0], e[1] + v[1]], [p[0] + v[0], p[1] + v[1]]]; Bp.quad(...Q.map(x => P3(x, z(x)))); };
    const aparca = (p, d, z) => { O.carro(p, d, 0, z); EXPO.carros++; };
    for (const [a, lados] of [[[-4005, 2602.8], [1, -1]], [[-4000, 2583.5], [1, -1]]]) for (const s of lados) for (let k = 0; k < 24; k++) { const p = [a[0] + u[0] * k * 2.6 + n[0] * s * 3.1, a[1] + u[1] * k * 2.6 + n[1] * s * 3.1], d = [n[0] * s, n[1] * s], c = [p[0] + u[0] * 1.3 + d[0] * 2.4, p[1] + u[1] * 1.3 + d[1] * 2.4]; if (!dentro(c[0], c[1], PARQ) || dlinea(c[0], c[1], PARQ, true) < 3.4 || dentro(c[0], c[1], TIERRA)) continue; raya(p, d, 4.8, .1); if (R() < .42) aparca(c, R() < .7 ? d : [-d[0], -d[1]], ZP + .23); }
    for (let k = 0; k < 9; k++) if (R() < .8) aparca([-3950.2 + k * 1.55, 2535.5 + k * 2.55], un([0, 0], [.86, -.5]), ZP + .12);
    O.losa(LOTE, null, .08, O.S.asf, 6); const ul = un([-4012, 2511], [-4068, 2549]), nl = [-ul[1], ul[0]]; for (const s of [-1, 1]) for (let k = 0; k < 23; k++) { const p = [-4017 + ul[0] * k * 2.55 + nl[0] * s * 5, 2515.6 + ul[1] * k * 2.55 + nl[1] * s * 5]; if (!dentro(p[0], p[1], LOTE)) continue; raya([p[0] - ul[0] * 1.27 - nl[0] * s * 2.4, p[1] - ul[1] * 1.27 - nl[1] * s * 2.4], [nl[0] * s, nl[1] * s], 4.8, .1); if (R() < .82) aparca(p, [nl[0] * s, nl[1] * s], gz(p[0], p[1]) + .1); } }

  /* ── calles: el cruce de la 94 con la carrera 19, sardineles, andenes, cebras y postes ── */
  O.losa(CRUCE, null, .09, O.S.asf, 6); O.cinta(C94, 4.8, .08, O.S.asf, 6); O.cinta([[-3954, 2504], [-3945, 2509], [-3936, 2510.6], [-3895, 2512.6], [-3888, 2510.5], [-3879, 2501], [-3867, 2484]], 4, .08, O.S.asf, 6);
  { const c = [-4053, 2589.2], z = gz(...c), B = O.buf(M.con), n = 20, p = (k, r) => [c[0] + Math.cos(k / n * 2 * PI) * r, c[1] + Math.sin(k / n * 2 * PI) * r]; for (let k = 0; k < n; k++) { B.quad(P3(p(k, 2.4), z), P3(p(k + 1, 2.4), z), P3(p(k + 1, 2.2), z + .28), P3(p(k, 2.2), z + .28), null, k & 1 ? [1, .85, .2] : [.95, .95, .92]); B.tri(P3(p(k, 2.2), z + .28), P3(p(k + 1, 2.2), z + .28), P3(c, z + .4), null, [.85, .8, .72]); } }
  { const B = O.bs(M.pint), cebra = (a, b, w, col) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = un(a, b), v = [-t[1] * w / 2, t[0] * w / 2]; for (let s = .3; s < L - .4; s += 1) { const f = (e, g) => { const x = a[0] + t[0] * e + v[0] * g, y = a[1] + t[1] * e + v[1] * g; return [x, y, gz(x, y) + .2]; }; (col || B).quad(f(s, -1), f(s + .5, -1), f(s + .5, 1), f(s, 1)); } }; cebra([-4048.6, 2607], [-4039.4, 2601], 2.6); cebra([-4070, 2589.6], [-4078.5, 2600.5], 2.6); cebra([-4042.4, 2566.4], [-4032.4, 2574.4], 2.6); cebra([-3957, 2508.6], [-3964, 2517.6], 2.4); }
  { const B = O.buf(M.con, false); for (const P of D.bordes) for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .2 || L > 60) continue; const m = Math.ceil(L / 5); for (let q = 0; q < m; q++) { const p = mix(a, b, q / m), r = mix(a, b, (q + 1) / m), c = mix(p, r, .5); if (c[0] > -3843 && !VIAS.some(v => dlinea(c[0], c[1], v.P, false) < v.hw + 5)) continue;   /* el sendero del parque del oriente, que sigue fuera del recuadro */
      if (VIAS.some(v => dlinea(c[0], c[1], v.P, false) < v.hw - 2) || dlinea(c[0], c[1], INTERNA, false) < 2.4 || dlinea(c[0], c[1], ACCESO, false) < 2.6 || [CONV, PATIO_N, LOTE].some(Q => dentro(c[0], c[1], Q))) continue; const zp = zs(p), zr = zs(r); B.wall(p, r, zp + .24, zr + .24, zp - .2, zr - .2, .18, 3, [.92, .91, .87]); } } }
  { const and = lado(C94, 6.6), N = and.length; O.cinta([[-4034, 2606], ...and.slice(1, 2), [-4013.5, 2631.5]], .8, .14, M.bor, 2); O.cinta(and.slice(3, N), .8, .14, M.bor, 2); O.cinta(lado(C94, -7.4), .8, .14, M.bor, 2); O.cinta([[-4037, 2580], [-4020, 2565.5], [-3980, 2538.5], [-3966, 2528.5]], .9, .14, M.bor, 2);
    /* malla eslabonada con postes de concreto a lo largo de la 94 y alrededor del parqueadero */
    const cerca = (P, h) => { K.valla(O.buf(M.malla, false), P, h, 1, zs); for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / 3)), t = un(a, b); for (let q = 0; q < m; q++) { const p = mix(a, b, q / m), z = zs(p); box(O.parts, p, z - .3, .13, .13, h + .4, t, M.pos, false); beam(O.parts, P3(p, z + h + .05), [p[0] - t[1] * .35, p[1] + t[0] * .35, z + h + .4], .1, .1, M.pos, false); } } for (const e of [.15, .32]) for (let k = 0; k < P.length - 1; k++) { const o = p => { const t = un(P[k], P[k + 1]); return [p[0] - t[1] * e, p[1] + t[0] * e, zs(p) + h + .05 + e]; }; beam(O.parts, o(P[k]), o(P[k + 1]), .02, .02, O.M.poste, false); } };
    cerca([[-3967, 2533], [-3985, 2546.5], [-4008, 2562.5], [-4031, 2578.5], [-4038, 2589], [-4037.6, 2602], [-4028, 2614], [-4015.5, 2629.6]], 2.3); cerca([[-3999, 2650], ...lado(C94, 8.2).slice(4, 8)], 2.3); cerca([[-3936, 2731], [-3926, 2741.5], [-3917, 2743.5], [-3902, 2739.5], [-3880, 2728.5], [-3857, 2713], [-3829, 2692]], 2.1);
    /* postes de la energía por el costado oriental de la 94 */
    const pp = [[-4032.5, 2606], ...lado(C94, 5.9).slice(1)].filter((_, k) => k !== 2 && k !== 7); let an = null; for (const p of pp) { const z = zs(p); cyl(O.parts, p, z - .4, .17, .12, 10.4, M.mad, 8); const t = [.62, .78], e = [-t[1], t[0]]; box(O.parts, p, z + 9.2, 1.9, .1, .12, e, M.mad, false); const T = [-.85, 0, .85].map(s => [p[0] + e[0] * s, p[1] + e[1] * s, z + 9.4]).concat([[p[0], p[1], z + 7.4], [p[0], p[1], z + 6.9]]); if (an) T.forEach((q, k) => { let c0 = an[k]; for (let s = 1; s <= 4; s++) { const f = s / 4, c1 = [lerp(an[k][0], q[0], f), lerp(an[k][1], q[1], f), lerp(an[k][2], q[2], f) - .8 * 4 * f * (1 - f)]; beam(O.parts, c0, c1, k > 2 ? .05 : .025, k > 2 ? .05 : .025, M.cab, false); c0 = c1; } }); an = T; } }

  /* ── porterías ── */
  for (const c of CASETAS) { const z = Math.max(...c.P.map(zs)), h = 2.9; cuerpo(c.P, z - .8, z + h, M.blanca, { pp: 0 }); cont(corrido(areaP(c.P) < 0 ? c.P.slice().reverse() : c.P, .05), z - .8, z + .9, M.zoc, 2, BL); const Q = caja(c.P), o = corrido(areaP(c.P) < 0 ? c.P.slice().reverse() : c.P, .5); O.tapa(o, null, z + h + .16, M.blanca, 3, Q); cont(o, z + h, z + h + .18, M.pan, 6, BL); for (const s of [-1, 1]) { box(O.parts, Q.pt(0, s * (Q.W / 2 + .02)), z + 1.15, Math.max(1, Q.L * .55), .1, 1.05, [Q.ux, Q.uy], M.osc, false); box(O.parts, Q.pt(s * (Q.L / 2 + .02), 0), z + 1.15, Math.max(.8, Q.W * .45), .1, 1.05, [-Q.uy, Q.ux], M.osc, false); } }
  { const barrera = (p, d, l) => { const z = zs(p) + .1; box(O.parts, p, z, .35, .35, 1.05, d, M.ama); for (let k = 0; k < Math.round(l / .5); k++) box(O.parts, [p[0] + d[0] * (.3 + k * .5), p[1] + d[1] * (.3 + k * .5)], z + .9, .5, .06, .1, d, k & 1 ? M.rojo : M.blan, false); };
    barrera([-3958.6, 2526], [.86, -.5], 4); barrera([-3965.5, 2529], [-.62, -.78], 3.4); for (const [x, y] of [[-3957, 2520], [-3955.4, 2521.6], [-3960, 2521.4], [-3953.8, 2523.4]]) { const z = zs([x, y]) + .1; cyl(O.parts, [x, y], z, .17, .04, .7, liso(0xe8641e), 10, false); box(O.parts, [x, y], z, .42, .42, .05, [1, 0], liso(0xe8641e), false); }
    /* portón de malla de la calle 94, abierto */
    for (const [p, r] of [[[-4007.4, 2639.4], [-4003.6, 2635.6]], [[-4000.4, 2648.8], [-3996.2, 2651.6]]]) { K.valla(O.buf(M.malla, false), [p, r], 2.2, 1, q => zs(q) + .15); for (const q of [p, r]) cyl(O.parts, q, zs(q) - .2, .06, .06, 2.7, M.aleta, 8); beam(O.parts, P3(p, zs(p) + 2.35), P3(r, zs(r) + 2.35), .07, .07, M.aleta, false); beam(O.parts, P3(p, zs(p) + .2), P3(r, zs(r) + .2), .07, .07, M.aleta, false); } }

  /* ── luminarias ── */
  { const lum = (p, h, dir, r) => { K.luminaria(p, zs(p), dir, h, 1.6, O.M.poste); LUCES.push([p[0] + dir[0] * 1.6, p[1] + dir[1] * 1.6, zs(p), r]); };
    for (const g of [100, 135, 172, 205]) { const p = pol(g, 30); lum(p, 8, un(p, CP), 12); } for (const [x, y] of [[-3943.5, 2559.5], [-3966, 2574.5], [-3990, 2592]]) lum([x, y], 9, [-u0[0], -u0[1]], 14);
    for (const [x, y] of [[-3952, 2517.6], [-3916, 2517.6], [-3887, 2519]]) lum([x, y], 7, [0, 1], 10); lado(C94, -5.6).forEach((p, k) => { if (k % 2 === 0) lum(p, 9, [.78, -.62], 13); }); for (const [x, y] of [[-4025, 2559.5], [-3994, 2533.5], [-3965, 2506.5], [-3935, 2485]]) lum([x, y], 10, [.6, .8], 14);
    for (const [k, d] of [[2, 1], [4, 1], [8, 1], [10, 1]]) { const p = lado(INTERNA, -4.4 * d)[k]; if (p) lum(p, 6, un(p, INTERNA[k]), 9); } }
  K.charcos(LUCES);

  const g = O.fin(); g.traverse(o => { if (o.isMesh && o.userData.lejos === undefined) o.userData.lejos = 5000; }); EXPO.tri += O.tri; root.add(g);
}
const u0 = [.592, .806];      /* a través de las filas del parqueadero */
const liso = (() => { const C = new Map(); return c => C.get(c) || C.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: .8, metalness: 0 })).get(c); })();

/* ───────── los vecinos: Samanes de Belmonte, el edificio blanco de enfrente y las casas sueltas ───────── */
function vecinos(root) {
  const O = new Obra('vecinos-expofuturo'), T1 = [[.97, .9, .76], [.95, .93, .88], [.93, .85, .7]].map(c => c.map(lin));
  D.casas.forEach((c, q) => { if (deUni(c.P[0][0], c.P[0][1])) return; const a = Math.abs(areaP(c.P)), conj = c.id >= 33077 && c.id <= 33080 || c.id === 28605, n = a < 90 || c.z - c.g > 12.2 ? 1 : clamp(Math.round((c.z - c.g) / 3.3), 1, 4);
    try { const sp = conj ? { n: 2, e: 'cas', col: T1[q % 3], pp: .25 } : n >= 3 ? { n, e: 'res' } : { n, e: 'cas', col: T1[q % 3], pp: .3, r: 'gris' }; const r = O.edificio(c.P, c.H, sp, q + 5); if (conj) O.cuatroAguas(c.P, c.H, r.zT + .25, O.T.teja, 2.4, r.cj, { malla: 4, alto: 1.9, pend: .3 }); else if (c.id === 33286) O.cuatroAguas(c.P, c.H, r.zT + .25, O.T.fib, 3, r.cj, { malla: 5, alto: 1.6, pend: .2 }); EXPO.casas++; } catch (_) { /* una planta degenerada no detiene el resto */ } });
  try { O.edificio(ENFRENTE.P, ENFRENTE.H, { n: 3, e: 'bla', r: 'met', pp: .6 }, 41); EXPO.casas++; } catch (_) { /* ídem */ }
  for (const P of D.piscinas) O.losa(P, null, .16, O.S.agua, 4, null, 5);
  const g = O.fin(); g.traverse(o => { if (o.isMesh) o.userData.lejos = 5000; }); EXPO.tri += O.tri; root.add(g);
}

export function buildExpofuturo() {
  if (!EXPO.listo || !EST.group) return;
  const root = new THREE.Group(); root.name = 'expofuturo';
  mallaSuelo(root); tiendeVias(root, D.vias, gz, { nombre: '-expofuturo', corta: (x, y) => deUni(x, y) || !!EST.corta && EST.corta(x, y) });
  obra(root); vecinos(root); copas(root, MONTE, (x, y) => gz(x, y) + 2.2); EXPO.tri += MONTE.length * 20;
  if (META.labels && !META.labels.some(l => l[0] === 'Expofuturo')) META.labels.push(['Expofuturo', CP[0], CP[1], 2]);
  root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
  G.scene.add(root); EXPO.group = root; EXPO.ready = true;
}
