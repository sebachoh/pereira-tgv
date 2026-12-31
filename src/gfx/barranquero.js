/* El puente Barranquero (Pereira): la calle 13 sobre la avenida del Ferrocarril, entre la Circunvalar y la calle 12. Abierto en diciembre de 2017.

   Lo que se sabe (Risaralda Hoy, diciembre de 2017; Pereira Virtual; Freyssinet) y lo que se ve en Street View (abril de 2024):
   · es un puente extradosado: 70 m en dos luces de 35, con una pila en el separador de la avenida y dos pilones bajos de hormigón, algo abiertos
     hacia fuera, de los que sale a cada lado un abanico corto de tirantes blancos hasta el muro que bordea la calzada;
   · 14,80 m de ancho: calzada de 7,20 m en un solo sentido (hacia el norte), ciclorruta de 2,20 m por el occidente, y andén de 2,20 m a cada lado;
   · la calle 13 sale de la Circunvalar a ras, cruza la carrera 12 Bis a nivel y solo entonces empieza a subir, suave; al otro lado baja en rampa.
   El perfil está en PERFILES (world.js). La ciudad (city.js) tiende la calzada; este módulo pone todo lo demás: la losa ancha, los andenes de
   adoquín, la ciclorruta con sus bolardos, muros, barandas, pilones, tirantes, pila, estribos y faroles. */
import * as THREE from 'three';
import { lerp, clamp } from '../util.js';
import { W, M as META, gz, gzDraw } from '../world.js';
import { G } from './scene.js';
import { Obra, Mascara } from './bloques.js';
import { beam, box, cyl } from './victoria.js';
import { tex } from './landmarks.js';
import { rep, ruido } from './plazasol.js';
import { rnd } from './pintadas.js';
import { via, eje, lado, baranda } from './puentesferro.js';

export const BARR = { ready: false, group: null, tri: 0 };
/* desvíos desde el eje de la calzada, en metros: positivo al occidente (izquierda de quien sube al norte) */
const CZ = 3.6, CI = 5.8, MO = 6.12, AO = 8.3, ME = -3.92, AE = -6.1, PILA = 64.5, LUZ = 35;
let P = null;
const suelo = (x, y) => Math.max(gz(x, y), gzDraw(x, y));

export function prepBarranquero() {
  P = via(1, 3424, 2953, 3430, 3050); if (!P) return;
  P.pret = -.02; P.noPier = true; P.struct = 0;   /* sin pretil macizo, sin pilas de serie y sin los cables de puente colgante */
  for (const l of META.labels) if (l[0] === 'Puente de la calle 13') l[0] = 'Puente Barranquero';
  if (!META.labels.some(l => l[0] === 'Puente Barranquero')) META.labels.push(['Puente Barranquero', 3427, 3012, 2]);
  const E = eje(P), m = new Mascara(3400, 2944, 3450, 3056, 1), a = E.at(0), b = E.at(E.tot); m.linea([[a[0], a[1]], [b[0], b[1]]], 9.5); m.aplica();
  BARR.ready = true;
}

export function buildBarranquero() {
  if (!BARR.ready) return;
  const O = new Obra('puente-barranquero'), g = O.parts, E = eje(P), R = rnd(1312), L = E.tot, D0 = PILA - LUZ, D1 = Math.min(L, PILA + LUZ);
  const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: 0 }, o || {}));
  const horm = rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#bdbab0'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 2600, ['rgba(80,74,60,.1)', 'rgba(245,240,225,.12)']); for (let k = 0; k < 26; k++) { c.fillStyle = 'rgba(70,66,56,.07)'; c.fillRect(R() * w, 0, 2 + R() * 8, h * (.3 + R() * .7)); } c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); }));
  const adoq = rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#7d5142'; c.fillRect(0, 0, w, h); const C = ['#a8644c', '#9c5b46', '#b26f55', '#a56049']; for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { c.fillStyle = C[(R() * 4) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); } ruido(R, c, w, h, 900, ['rgba(40,24,18,.12)', 'rgba(230,205,185,.08)']); }));
  const M = { horm: std(0xffffff, { map: horm, side: THREE.DoubleSide }), adoq: std(0xffffff, { map: adoq, side: THREE.DoubleSide }), cic: std(0x5a5a5c, { side: THREE.DoubleSide }), pint: std(0xeeeee6, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), ama: std(0xe2b21c), neg: std(0x202224), gris: std(0x9ba1a6, { roughness: .45, metalness: .4 }), tir: std(0xf5f5f0, { roughness: .5 }), pil: std(0xc2c0b8), luz: O.M.luz };
  /* cinta a lo largo del puente entre dos puntos de su sección ([desvío, alto sobre la calzada]); alto puede ser función de d */
  const v = (h, d) => (typeof h === 'function' ? h(d) : h);
  const tira = (mat, a, b, d0, d1, suelos) => { const B = O.buf(mat, !suelos), n = Math.max(1, Math.ceil((d1 - d0) / 4)); for (let k = 0; k < n; k++) { const p = lerp(d0, d1, k / n), q = lerp(d0, d1, (k + 1) / n), pt = (d, s) => { const w = lado(E, d, s[0], 1); return [w[0], w[1], w[2] + v(s[1], d)]; }; const A = pt(p, a), A2 = pt(q, a), C = pt(q, b), C2 = pt(p, b), w = Math.hypot(a[0] - b[0], v(a[1], p) - v(b[1], p)) / 2; B.quad(A, A2, C, C2, [0, p / 2, 0, q / 2, w, q / 2, w, p / 2]); } };
  /* prisma: la sección (desvío y alto, antihoraria vista desde el sur) corrida de d0 a d1 */
  const prisma = (mat, S, d0, d1) => { for (let k = 0; k < S.length; k++) tira(mat, S[k], S[(k + 1) % S.length], d0, d1); };
  const TOP = -.03;

  /* 1. la losa: canto de 1,5 m bajo la calzada y voladizos de andén más delgados, con nervios como los del puente */
  prisma(M.horm, [[AO, TOP], [AO, -.42], [4.6, -1.5], [-2.6, -1.5], [AE, -.42], [AE, TOP]], 0, L);
  for (let d = D0 + 2.5; d < D1; d += 3.5) for (const [o, s] of [[6.6, 1], [-4.5, -1]]) { const p = lado(E, d, o, 1); box(g, p, p[2] - .98, .3, 3, .62, [p[3], p[4]], M.pil, false); }

  /* 2. andenes de adoquín y ciclorruta, a la altura de la calzada en la punta sur y 15 cm por encima en cuanto arranca */
  const alza = d => .02 + .13 * clamp((d - 1) / 2, 0, 1), muro = d => .85 * clamp((d - 14) / 6, 0, 1), dM = 14;
  tira(M.adoq, [AO, alza], [MO, alza], 0, L, true); tira(M.adoq, [ME, alza], [AE, alza], 0, L, true);
  for (const [o, s] of [[CI, 1], [ME, -1]]) tira(M.horm, [o, alza], [o, -.03], 0, L);
  tira(M.cic, [CI, .012], [CZ, .012], 0, L, true); tira(M.horm, [MO, alza], [CI, alza], 0, dM + .1); tira(M.horm, [-CZ, alza], [ME, alza], 0, dM + .1);
  tira(M.pint, [CZ + .16, .03], [CZ, .03], 0, L, true); tira(M.pint, [-CZ + .32, .024], [-CZ + .2, .024], 0, L, true);
  for (let d = 5; d < L - 4; d += 14) { const p = (e, o) => { const q = lado(E, d + e, o, 1); return [q[0], q[1], q[2] + .035]; }, c = (CI + CZ) / 2, B = O.buf(M.pint, false);   /* flecha y rombo de bicicleta */
    B.quad(p(0, c + .07), p(0, c - .07), p(1.3, c - .07), p(1.3, c + .07), [0, 0, 1, 0, 1, 1, 0, 1]); B.tri(p(1.3, c + .32), p(1.3, c - .32), p(2.2, c), [0, 0, 1, 0, .5, 1]); }
  /* islote de entrada con borde amarillo y bolardos amarillos y negros entre la calzada y la ciclorruta */
  for (let k = 0; k < 16; k++) { const d = 1.2 + k * 2.3, p = lado(E, d, CZ + .32, 1); if (d > 38) break; for (let j = 0; j < 4; j++) cyl(g, p, p[2] + j * .2, .055, .055, .2, j & 1 ? M.neg : M.ama, 8, false); cyl(g, p, p[2], .12, .1, .05, M.neg, 8, false); }
  prisma(M.ama, [[CZ + .55, 0], [CZ + .12, 0], [CZ + .12, .14], [CZ + .55, .14]], 0, 5);

  /* 3. los muros que separan la calzada de los andenes, donde anclan los tirantes, con su tubo encima */
  for (const [a, b] of [[MO, CI], [-CZ, ME]]) { prisma(M.horm, [[a, 0], [b, 0], [b, muro], [a, muro]], dM, L); tira(M.ama, [a + .01, d => muro(d) + .005], [b - .01, d => muro(d) + .005], dM, dM + 5); }

  /* 4. barandas de tubo gris en los bordes, y en la esquina de la carrera 12 Bis, amarillas */
  const tubos = { base: .1, h: 1.12, paso: 2, wp: .07, rails: [[1.1, .075], [.85, .045], [.62, .045], [.39, .045]] };
  baranda(g, E, 1, 0, L, Object.assign({ off: AO - .1, mat: M.gris }, tubos)); baranda(g, E, 1, 9, L, Object.assign({ off: AE + .1, mat: M.gris }, tubos)); baranda(g, E, 1, 0, 9, Object.assign({ off: AE + .1, mat: M.ama }, tubos));
  for (const o of [AO - .1, AE + .1]) prisma(M.horm, [[o + .1, 0], [o - .1, 0], [o - .1, .3], [o + .1, .3]], 0, L);

  /* 5. el tramo macizo del sur: muros de contención hasta el suelo, y el estribo que cierra bajo la luz */
  for (const [o, s] of [[AO, 1], [AE, -1]]) { const B = O.buf(M.horm), n = 10; for (let k = 0; k < n; k++) { const f = d => { const p = lado(E, d, o, 1), q = lado(E, d, o + s * .4, 1); return [p[0], p[1], p[2] + TOP, Math.min(suelo(p[0], p[1]), suelo(q[0], q[1])) - .6]; }, a = f(D0 * k / n), b = f(D0 * (k + 1) / n), u0 = D0 * k / n / 2, u1 = D0 * (k + 1) / n / 2; B.quad([a[0], a[1], Math.min(a[3], a[2])], [b[0], b[1], Math.min(b[3], b[2])], [b[0], b[1], b[2]], [a[0], a[1], a[2]], [u0, 0, u1, 0, u1, (b[2] - b[3]) / 2, u0, (a[2] - a[3]) / 2]); } }
  for (const [d, s] of [[D0, 1], [L - .3, -1]]) { const c = lado(E, d, (AO + AE) / 2, 1), z = suelo(c[0], c[1]); box(g, c, z - 1.5, AO - AE, .7, c[2] - .45 - z + 1.5, [-c[4], c[3]], M.pil); box(g, [c[0] + c[3] * s * .7, c[1] + c[4] * s * .7], z - 1, 9, .8, c[2] - 1.55 - z + 1, [-c[4], c[3]], M.pil); }

  /* 6. la pila del separador: un fuste ancho con ménsula, y los dos pilones, que se abren hacia fuera y van engrosando al subir */
  { const a = lado(E, PILA, (CI - CZ) / 2, 1), n = [-a[4], a[3]], zg = suelo(a[0], a[1]), zd = a[2], HP = 6.4;
    box(g, a, zg - 1.5, 6.4, 2, zd - 1.5 - 1.6 - zg + 1.5, n, M.pil); box(g, a, zg - .2, 7.6, 3, .5, n, M.pil);
    { const B = O.buf(M.horm), w0 = 3.2, w1 = 6.6, z0 = zd - 3.1, z1 = zd - 1.5; for (const s of [1, -1]) { const q = (o, e, z) => [a[0] + n[0] * o + a[3] * e, a[1] + n[1] * o + a[4] * e, z]; B.quad(q(-w0, s, z0), q(w0, s, z0), q(w1, s, z1), q(-w1, s, z1), [0, 0, 3.2, 0, 3.2, .8, 0, .8]); B.quad(q(s * w0, -1, z0), q(s * w0, 1, z0), q(s * w1, 1, z1), q(s * w1, -1, z1), [0, 0, 1, 0, 1, 1.8, 0, 1.8]); } }
    for (const [o, s] of [[(MO + CI) / 2, 1], [(ME - CZ) / 2, -1]]) { const b = lado(E, PILA, o, 1), t = [b[0] + n[0] * s * 1.05, b[1] + n[1] * s * 1.05];
      for (let k = 0; k < 4; k++) { const f = k / 4, f2 = (k + 1) / 4; beam(g, [lerp(b[0], t[0], f), lerp(b[1], t[1], f), zd - .3 + HP * f], [lerp(b[0], t[0], f2), lerp(b[1], t[1], f2), zd - .3 + HP * f2 + .06], 1.5 + .22 * k, .62 + .05 * k, M.pil); }
      /* siete tirantes a cada lado, casi tendidos: el más largo sale de lo más alto */
      for (const dir of [1, -1]) for (let k = 0; k < 7; k++) { const d = PILA + dir * (7 + 3.4 * k); if (d < 2 || d > L - .6) continue; const q = lado(E, d, o, 1), u = .5 + .43 * k / 6; beam(g, [q[0], q[1], q[2] + muro(d) - .05], [lerp(b[0], t[0], u), lerp(b[1], t[1], u), zd - .3 + HP * u], .13, .13, M.tir, false); box(g, q, q[2] + muro(d) - .02, .34, .3, .16, [q[3], q[4]], M.gris, false); } } }

  /* 7. faroles de doble brazo en los andenes, con la base a franjas */
  for (const [d, s] of [[6, 1], [22, -1], [40, 1], [58, -1], [76, 1], [92, -1]]) { const o = s > 0 ? AO - .45 : AE + .45, p = lado(E, d, o, 1), H = 8.6; cyl(g, p, p[2] + .1, .1, .06, H, M.gris, 8); for (let j = 0; j < 5; j++) cyl(g, p, p[2] + .1 + j * .24, .13, .13, .24, j & 1 ? M.neg : M.ama, 8, false);
    for (const e of [1, -1]) { const t = [p[0] - p[4] * e * 1.7, p[1] + p[3] * e * 1.7]; beam(g, [p[0], p[1], p[2] + H - .5], [t[0], t[1], p[2] + H + .1], .06, .06, M.gris, false); box(g, t, p[2] + H + .05, .3, .62, .1, [p[3], p[4]], M.neg, false); box(g, t, p[2] + H + .02, .22, .5, .04, [p[3], p[4]], M.luz, false); } }

  /* 8. la rampa del norte: el tubo gris que remata los muros de la calzada (los tiende city.js) hasta donde bajan al suelo */
  for (const Q of W.ways) { const n = Q.length / 2; if (Q === P || (Q.fl & 2) || Q.cls !== 1 || !Q.lift) continue; let cerca = false; for (let k = 0; k < n; k++) if (Q[k * 2] > 3405 && Q[k * 2] < 3447 && Q[k * 2 + 1] > 3049 && Q[k * 2 + 1] < 3137 && Q.lift[k] > .7) cerca = true; if (!cerca) continue; const h = Q.hw + .35;
    for (let k = 0; k < n - 1; k++) { const ax = Q[k * 2], ay = Q[k * 2 + 1], bx = Q[k * 2 + 2], by = Q[k * 2 + 3], la = Q.lift[k], lb = Q.lift[k + 1], l = Math.hypot(bx - ax, by - ay); if (l < .5 || ay < 3049 || by < 3049 || ay > 3137 || Math.min(la, lb) < .9 || (ay < 3077 && Math.hypot(ax - 3432, ay - 3075) > 4 && Math.hypot(bx - 3432, by - 3075) > 4 && ay > 3052)) continue; const nx = -(by - ay) / l, ny = (bx - ax) / l;
      for (const s of [1, -1]) { const a = [ax + nx * h * s, ay + ny * h * s], b = [bx + nx * h * s, by + ny * h * s], za = gz(ax, ay) + la + .95, zb = gz(bx, by) + lb + .95; beam(g, [a[0], a[1], za + .3], [b[0], b[1], zb + .3], .07, .07, M.gris, false); box(g, a, za, .06, .06, .3, [nx, ny], M.gris, false); } } }

  const grp = O.fin(); G.scene.add(grp); BARR.group = grp; BARR.tri = O.tri;
}
