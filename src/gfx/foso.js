/* La vía en foso bajo la avenida del Ferrocarril (Pereira, PK 1,05–1,48).

   El trazado heredado salía de la mediana de la avenida cortando en diagonal la calzada oriental, a nivel, justo en el cruce de la
   carrera 9. La variante (track.js) hunde la rasante en vez de subir la loma: la vía baja por la mediana entre dos muros, pasa en cajón
   bajo el cruce y la calle 9 y vuelve a salir a cielo abierto por el corredor del ferrocarril viejo, hasta que la ladera la alcanza.

   · Foso: una trinchera de 6,9 m entre muros de pantalla, con su pretil de un metro a ras de calle. No hay talud: las calzadas siguen
     a cuatro metros del eje, como estaban. El relieve de 30 m y su malla de 6 m no saben hacer una zanja así de estrecha, de modo que,
     como en la glorieta de la calle 17, el suelo se define con una explanada (W.pads): `top` es la plataforma de la vía dentro del
     foso y el relieve de siempre fuera; `cut` hunde la malla de siempre por debajo de todo en una franja de 18 m, y encima se teje un
     suelo fino en bandas paralelas a la vía que llega justo hasta el muro.
   · Cajón: donde hay 7,25 m entre el plano de la vía y la calle, el foso se cubre con losa. Arriba no cambia nada (calzadas, cruce y
     pasarela siguen donde estaban, ya sin paso a nivel); abajo, sección rectangular con los mismos muros, techo y dos líneas de luz.
     Los dinteles de las dos bocas llevan el pretil de la calle.
   Hay tres (T.fosos): este y, en Dosquebradas, el de la glorieta de Makro (PK 3,6–4,02) y el de la de Postobón (PK 4,3–5,25), que se
   construyen igual.
   Los muros usan el atlas de la glorieta: paneles de hormigón y, a la altura de los ojos del maquinista, la franja de rombos. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, gz, gzRaw, groundColor } from '../world.js';
import { T, at, RAIL, dFoso, FQ } from '../track.js';
import { G } from './scene.js';
import { Buf } from './victoria.js';
import { TERR } from './terrain.js';
import { atlasMuros, uvB } from './glorieta.js';

export const FOSO = { group: null, ready: false, tri: 0, largo: 0, cajon: 0, hondo: 0 };
const HW = 3.45;     /* del eje a la cara interior del muro: el poste de la catenaria (3,3 m) queda adosado */
const TH = .4;       /* espesor del muro en coronación */
const PRET = 1.05;   /* lo que sube el muro sobre la calle */
const LIBRE = 6.15;  /* del carril al techo del cajón (el hilo de contacto va a 5,3 m) */
const PASO = 2.5, EXT = 24, lin = v => Math.pow(clamp(v, 0, 1), 2.2);

/* ── el suelo ──────────────────────────────────────────────────────────────────────────────────────────────────────── */
/* el que se pisa: dentro del foso abierto, la plataforma de la vía */
/* (las celdas de 8 m que toca el foso abierto, para descartar de un vistazo: esta función se llama en cada consulta de cota de la zona,
   y no puede usar `nearest`, que devuelve un objeto compartido que quien pregunta la cota puede tener a medio leer) */
const CEL = new Set(), cel = (x, y) => Math.floor(x / 8) * 8192 + Math.floor(y / 8);
function suelo(x, y, z) { return CEL.has(cel(x, y)) && dFoso(x, y) < HW && !FQ.boca ? Math.min(z, FQ.z - .32) : z; }
/* cuánto manda aquí el foso (1 junto a él, 0 a 18 m del muro): hasta ahí llega el suelo fino y se rebaja la malla de siempre */
const DOM = HW + TH + 14, dominio = (x, y) => clamp((DOM - dFoso(x, y)) / 8, 0, 1);
const ANILLO = [[0, 0]]; for (const [r, m] of [[4.5, 8], [9, 12]]) for (let k = 0; k < m; k++) ANILLO.push([Math.cos(k / m * 6.2832) * r, Math.sin(k / m * 6.2832) * r]);
const CORTE = new Map();
/* el relieve de siempre, bajo el suelo fino: por debajo de todo lo que haya a 9 m a la redonda (su malla es de 6 m y no sabe de muros) */
function corte(x, y, z) {
  const fijo = x % 6 === 0 && y % 6 === 0, key = fijo ? x * 8192 + y : 0; if (fijo) { const v = CORTE.get(key); if (v !== undefined) return z + v; }
  const wd = dominio(x, y); let r = z;
  if (wd > 0) { const z0 = gzRaw(x, y); let m = z; for (const a of ANILLO) { const s = suelo(x + a[0], y + a[1], z + gzRaw(x + a[0], y + a[1]) - z0); if (s < m) m = s; } r = lerp(z, m - .5, Math.min(1, wd * 4)); }
  if (fijo) CORTE.set(key, r - z); return r;
}
/* se llama con el relieve recién cargado y la vía ya trazada, antes de asentar calles y casas */
export function padFoso() { for (const F of T.fosos) pad(F); }
function pad(F) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = F.a; i <= F.b; i++) { x0 = Math.min(x0, T.X[i]); x1 = Math.max(x1, T.X[i]); y0 = Math.min(y0, T.Y[i]); y1 = Math.max(y1, T.Y[i]); }
  for (let i = F.a; i < F.b; i++) { if (i >= F.t0 && i < F.t1) continue; for (let t = 0; t <= 1.001; t += .2) { const x = lerp(T.X[i], T.X[i + 1], t), y = lerp(T.Y[i], T.Y[i + 1], t); for (const dx of [-4.5, 0, 4.5]) for (const dy of [-4.5, 0, 4.5]) CEL.add(cel(x + dx, y + dy)); } }
  (W.pads = W.pads || []).push({ x0: x0 - 34, y0: y0 - 34, x1: x1 + 34, y1: y1 + 34, top: suelo, cut: corte });
  FOSO.ready = true;
}

/* ── construcción ──────────────────────────────────────────────────────────────────────────────────────────────────── */
export function buildFoso() {
  if (!T.fosos.length || !FOSO.ready || !TERR.mat) return;
  const root = new THREE.Group(); root.name = 'foso'; FOSO.group = root;
  const atlas = atlasMuros();
  const mMuro = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: .93, metalness: 0, side: THREE.DoubleSide });
  /* dentro del cajón no entra el sol: el hormigón se ve por sus propias luminarias */
  const mDentro = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: .95, metalness: 0, side: THREE.DoubleSide, envMapIntensity: .1, emissive: 0xffe0b0, emissiveMap: atlas, emissiveIntensity: .2 });
  const mLuz = new THREE.MeshBasicMaterial({ color: 0xfff4d6, toneMapped: false, side: THREE.DoubleSide });
  let hondo = 0;
  for (const F of T.fosos) {
  const sa = F.a * 10, sb = F.b * 10, s0 = F.t0 * 10, s1 = F.t1 * 10, o = {};
  const tipo = s => s < sa || s > sb ? 0 : s > s0 && s < s1 ? 2 : 1;   /* 0: vía a ras de suelo · 1: foso abierto · 2: cajón */
  const P = (e, off) => [e.x + e.rx * off, e.y + e.ry * off], p3 = (e, off, z) => [e.x + e.rx * off, e.y + e.ry * off, z];
  /* secciones cada 2,5 m, con una justo en cada extremo y en cada boca */
  const ST = [];
  { const B = [sa - EXT, sa, s0, s1, sb, sb + EXT];
    for (let q = 0; q < B.length - 1; q++) { const m = Math.max(1, Math.round((B[q + 1] - B[q]) / PASO)); for (let k = q ? 1 : 0; k <= m; k++) { const s = lerp(B[q], B[q + 1], k / m); at(clamp(s, 0, T.len - .01), o);
        const c = Math.cos(o.yaw), sn = Math.sin(o.yaw), e = { s, x: o.x, y: o.y, zr: o.z, zf: o.z - RAIL - .32, rx: c, ry: -sn }, pl = P(e, -(HW + TH + .15)), pr = P(e, HW + TH + .15);
        e.gl = gz(pl[0], pl[1]); e.gr = gz(pr[0], pr[1]); e.tl = e.gl + PRET; e.tr = e.gr + PRET; e.zs = e.zr + LIBRE; ST.push(e); } } }
  const NST = ST.length, conSuelo = e => (e.s >= sa - EXT - .01 && e.s <= s0 + EXT) || (e.s >= s1 - EXT && e.s <= sb + EXT + .01);

  /* 1. el suelo fino: bandas paralelas a la vía, del muro a 21 m, a la cota de la calle; sobre el cajón y más allá de los extremos, también por el centro */
  { const OFF = [HW + TH, 4.7, 6.2, 8.2, 10.8, 14, 17.5, 21], NO = OFF.length, NV = NO * 2 + 1, pos = [], col = [], idx = [], c3 = [0, 0, 0], GRIS = [lin(.4), lin(.4), lin(.38)];
    const vert = (e, off, pav, zc) => { const p = P(e, off), z = zc === undefined ? gz(p[0], p[1]) : zc; pos.push(p[0], z + .02, -p[1]); groundColor(p[0], p[1], z, 0, c3); const t = pav ? .6 : 0; col.push(lerp(lin(c3[0]), GRIS[0], t), lerp(lin(c3[1]), GRIS[1], t), lerp(lin(c3[2]), GRIS[2], t)); };
    for (const e of ST) { for (let k = 0; k < NO; k++) vert(e, -OFF[k], k < 2); for (let k = 0; k < NO; k++) vert(e, OFF[k], k < 2);
      /* por el centro, sobre la losa: la cota se toma un paso dentro del cajón, no en el plano mismo de la boca */
      if (e.s > s0 - .01 && e.s < s1 + .01) { at(clamp(e.s, s0 + .5, s1 - .5), o); vert(e, 0, false, gz(o.x, o.y)); } else vert(e, 0, false); }
    const tri = (a, b, c) => { const ux = pos[b * 3] - pos[a * 3], uz = pos[b * 3 + 2] - pos[a * 3 + 2], vx = pos[c * 3] - pos[a * 3], vz = pos[c * 3 + 2] - pos[a * 3 + 2]; if (uz * vx - ux * vz > 0) idx.push(a, b, c); else idx.push(a, c, b); };   /* cara hacia arriba */
    for (let k = 0; k < NST - 1; k++) { const A = ST[k], B = ST[k + 1]; if (!conSuelo(A) || !conSuelo(B)) continue; const a = k * NV, b = a + NV;
      for (const h of [0, NO]) for (let q = 0; q < NO - 1; q++) { tri(a + h + q, b + h + q, b + h + q + 1); tri(a + h + q, b + h + q + 1, a + h + q + 1); }
      if (tipo((A.s + B.s) / 2) !== 1) for (const h of [0, NO]) { tri(a + h, b + h, b + NV - 1); tri(a + h, b + NV - 1, a + NV - 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, TERR.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = -8; m.userData.keep = true; FOSO.suelo3 = m; FOSO.tri += idx.length / 3; root.add(m); }

  /* 2. muros, solera, techo y luces */
  const bm = new Buf(), bd = new Buf(), bl = new Buf(), OSC = [.5, .5, .48], TECHO = [.62, .62, .6], tv = h => .3 + Math.min(.7, h / 5);
  for (let k = 0; k < NST - 1; k++) { const A = ST[k], B = ST[k + 1], tp = tipo((A.s + B.s) / 2); if (!tp) continue; const ua = A.s / 40, ub = B.s / 40, buf = tp === 2 ? bd : bm;
    for (const sd of [-1, 1]) { const ga = sd < 0 ? A.gl : A.gr, gb = sd < 0 ? B.gl : B.gr, ta = tp === 2 ? A.zs : ga + PRET, tb = tp === 2 ? B.zs : gb + PRET, fa = A.zf - .2, fb = B.zf - .2, oi = sd * HW, oo = sd * (HW + TH);
      const cara = (za0, zb0, za1, zb1, b, v0, v1a, v1b) => buf.quad(p3(A, oi, za0), p3(B, oi, zb0), p3(B, oi, zb1), p3(A, oi, za1), [ua, uvB(b, v0), ub, uvB(b, v0), ub, uvB(b, v1b), ua, uvB(b, v1a)]);
      hondo = Math.max(hondo, ga - A.zf);
      if (Math.min(ta - fa, tb - fb) > 4.6) { cara(fa, fb, A.zf + 1.2, B.zf + 1.2, 3, 0, .28, .28); cara(A.zf + 1.2, B.zf + 1.2, A.zf + 3.7, B.zf + 3.7, 1, .25, .75, .75); cara(A.zf + 3.7, B.zf + 3.7, ta, tb, 3, .3, tv(ta - A.zf - 3.7), tv(tb - B.zf - 3.7)); }
      else cara(fa, fb, ta, tb, 3, 0, (ta - fa) / 5, (tb - fb) / 5);
      if (tp === 1) {   /* coronación y cara de la calle */
        buf.quad(p3(A, oi, ta), p3(B, oi, tb), p3(B, oo, tb), p3(A, oo, ta), [ua, uvB(3, .52), ub, uvB(3, .52), ub, uvB(3, .58), ua, uvB(3, .58)]);
        buf.quad(p3(A, oo, ga - .3), p3(B, oo, gb - .3), p3(B, oo, tb), p3(A, oo, ta), [ua, uvB(3, .2), ub, uvB(3, .2), ub, uvB(3, .2 + (tb - gb + .3) / 5), ua, uvB(3, .2 + (ta - ga + .3) / 5)]); } }
    buf.quad(p3(A, -HW, A.zf - .02), p3(A, HW, A.zf - .02), p3(B, HW, B.zf - .02), p3(B, -HW, B.zf - .02), [ua, uvB(3, .52), ua, uvB(3, .62), ub, uvB(3, .62), ub, uvB(3, .52)], OSC);
    if (tp === 2) { bd.quad(p3(A, -HW, A.zs), p3(B, -HW, B.zs), p3(B, HW, B.zs), p3(A, HW, A.zs), [ua, uvB(3, .1), ub, uvB(3, .1), ub, uvB(3, .9), ua, uvB(3, .9)], TECHO);
      if (k % 3 === 0) { const f = Math.min(1, 1.7 / (B.s - A.s)), C = { x: lerp(A.x, B.x, f), y: lerp(A.y, B.y, f), rx: lerp(A.rx, B.rx, f), ry: lerp(A.ry, B.ry, f) }, zc = lerp(A.zs, B.zs, f) - .04;
        for (const sd of [-1, 1]) bl.quad(p3(A, sd * (HW - .55), A.zs - .04), p3(A, sd * (HW - .22), A.zs - .04), p3(C, sd * (HW - .22), zc), p3(C, sd * (HW - .55), zc)); } } }
  /* 3. dinteles de las dos bocas: una viga de lado a lado con el pretil de la calle encima */
  for (const [sp, dir] of [[s0, 1], [s1, -1]]) { const e = ST.find(q => Math.abs(q.s - sp) < .01); if (!e) continue;
    const W2 = HW + TH, fx = -e.ry * .9 * dir, fy = e.rx * .9 * dir, zt = Math.max(e.gl, e.gr) + PRET, zg = Math.min(e.gl, e.gr) - .3, h = zt - e.zs, q = (off, z, d) => [e.x + e.rx * off + fx * d, e.y + e.ry * off + fy * d, z], u1 = W2 * 2 / 40;
    bm.quad(q(-W2, e.zs, 0), q(W2, e.zs, 0), q(W2, zt, 0), q(-W2, zt, 0), [0, uvB(3, .08), u1, uvB(3, .08), u1, uvB(3, .08 + h / 5), 0, uvB(3, .08 + h / 5)]);
    bm.quad(q(-W2, e.zs, 0), q(-W2, e.zs, 1), q(W2, e.zs, 1), q(W2, e.zs, 0), [0, uvB(3, .52), 0, uvB(3, .6), u1, uvB(3, .6), u1, uvB(3, .52)], OSC);
    bm.quad(q(-W2, zt, 0), q(W2, zt, 0), q(W2, zt, 1), q(-W2, zt, 1), [0, uvB(3, .52), u1, uvB(3, .52), u1, uvB(3, .58), 0, uvB(3, .58)]);
    bm.quad(q(W2, zg, 1), q(-W2, zg, 1), q(-W2, zt, 1), q(W2, zt, 1), [0, uvB(3, .2), u1, uvB(3, .2), u1, uvB(3, .2 + (zt - zg) / 5), 0, uvB(3, .2 + (zt - zg) / 5)]); }
  for (const [b, mat, cast] of [[bm, mMuro, true], [bd, mDentro, false], [bl, mLuz, false]]) { const m = b.mesh(mat, cast); if (m) { m.userData.keep = true; root.add(m); FOSO.tri += b.i.length / 3; } }
  FOSO.largo += Math.round(sb - sa); FOSO.cajon += Math.round(s1 - s0); }
  FOSO.hondo = Math.round(hondo * 10) / 10;
  G.scene.add(root);
}
