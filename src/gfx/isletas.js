/* Las isletas de la glorieta de la carrera 6.ª, bajo el acceso de Pereira al viaducto César Gaviria.

   Sobre Street View (abril de 2024, desde la calle 11 y desde los dos lados de la glorieta) y el satélite: la glorieta rodea una isleta
   ovalada de unos 55 m que pasa de lado a lado por debajo del tablero, con las pilas del acceso plantadas dentro. Es una jardinera
   elevada: sardinel alto de concreto, de unos 60 cm, hecho en tramos y ennegrecido por la lluvia; prado a ras de su coronación; palmas
   delgadas de 7 a 10 m, algún arbolito y matas redondas de hoja amarillenta junto al borde. Bajo el tablero no llueve y no crece nada:
   tierra pelada alrededor de las pilas. Al sur, entre el terraplén, la calle 11 y la glorieta, queda un triángulo de prado con palmas
   que continúa el talud del terraplén hasta los andenes, y delante del estribo, bajo el primer vano, un revestimiento de concreto.
   El mapa solo traía como parque la mitad oriental de la isleta, a ras de suelo; lo demás era la foto aérea estirada sobre un relieve
   que ahí hace una hondonada de más de un metro (ruido de la malla de 30 m).

   El contorno no se dibuja a mano: se tantea desde un punto interior, rumbo a rumbo, hasta la calzada (o el andén) más cercana de las que
   pinta city.js, de modo que el sardinel casa con las calles del juego aunque el mapa las traiga algo corridas. El prado de la isleta
   no sigue el relieve: se tiende entre las cotas del sardinel, con un bombeo suave en el centro.
   Se monta antes de que se siembre la primera celda de vegetación, porque pone sus palmas y matas entre los árboles del mapa. */
import * as THREE from 'three';
import { clamp, lerp, smooth, hash2, vnoise } from '../util.js';
import { W, M, gz, gzDraw, juncNear, CELL, RSZ } from '../world.js';
import { G } from './scene.js';
import { tex, K_ESTRIBO } from './landmarks.js';
import { Buf } from './victoria.js';
import { texPrado, texAnden } from './talud6a.js';

export const ISL = { ready: false, group: null, islas: [], plantas: 0, tri: 0 };
const SEMI = 13.4;       /* medio ancho del tablero */
const TALUD = 12, PEND = 1.8;   /* ancho y pendiente del talud del terraplén (landmarks.js) */
const N = 168;           /* rumbos del contorno */
const AROS = [1, .955, .9, .83, .74, .63, .51, .38, .25, .12];   /* aros del prado, del sardinel al centro */
const ANDEN = 1.9;       /* ancho de los andenes de city.js */

const azar = sd => () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
/* el suelo que se ve, y el más alto en un metro a la redonda (una malla tendida de vértice a vértice no debe quedar bajo una arista del relieve) */
const gt = (x, y) => Math.max(gz(x, y), gzDraw(x, y));
const gtAlto = (x, y) => Math.max(gt(x, y), gt(x + 1.2, y), gt(x - 1.2, y), gt(x, y + 1.2), gt(x, y - 1.2));
/* distancia al borde de la calzada a nivel más cercana (negativa dentro); los puentes no cuentan: el viaducto pasa por encima */
function aCalzada(x, y, lim) {
  const lx = W.lx, ly = W.ly, ci = clamp((x / CELL) | 0, 0, lx - 1), cj = clamp((y / CELL) | 0, 0, ly - 1); let bd = lim;
  for (let j = Math.max(0, cj - 1); j <= Math.min(ly - 1, cj + 1); j++) for (let i = Math.max(0, ci - 1); i <= Math.min(lx - 1, ci + 1); i++) {
    const R = W.cellR[j * lx + i]; if (!R) continue;
    for (let o = 0; o < R.length; o += RSZ) { if (R[o + 6] > 2 || (R[o + 8] & 2)) continue; const sx = R[o + 3] - R[o], sy = R[o + 4] - R[o + 1], sl = sx * sx + sy * sy || 1, t = clamp(((x - R[o]) * sx + (y - R[o + 1]) * sy) / sl, 0, 1), d = Math.hypot(R[o] + sx * t - x, R[o + 1] + sy * t - y) - Math.max(R[o + 7], 1.1); if (d < bd) bd = d; } }
  return bd;
}
/* el eje del viaducto: metros desde el cruce de la carrera 7.ª (al) y a su derecha, hacia el oriente (of) */
function eje() {
  const V = M.viaducto; if (!V || !V.p || V.p.length < 2) return null; const a = V.p[0], b = V.p[V.p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
  return { l, loc: (x, y) => [(x - a[0]) * ux + (y - a[1]) * uy, (x - a[0]) * uy - (y - a[1]) * ux], pt: (al, of) => [a[0] + ux * al + uy * of, a[1] + uy * al - ux * of], tablero: al => lerp(V.za, V.zb, clamp(al / l, 0, 1)) };
}
const treeNear = (x, y, r) => { const li = clamp((x / CELL) | 0, 0, W.lx - 1), lj = clamp((y / CELL) | 0, 0, W.ly - 1); for (let j = Math.max(0, lj - 1); j <= Math.min(W.ly - 1, lj + 1); j++) for (let i = Math.max(0, li - 1); i <= Math.min(W.lx - 1, li + 1); i++) { const P = W.cellPT[j * W.lx + i]; if (P) for (let k = 0; k < P.length; k += 2) if (Math.hypot(P[k] - x, P[k + 1] - y) < r) return true; } return false; };
/* un árbol puesto a mano; veg.js lee de W.forceTree la especie, el alto y lo demás (ancho, tinte, resalto sobre el relieve, permiso junto al viaducto) */
const forceTree = (x, y, h, sp, mas) => { const ci = Math.min(W.ly - 1, (y / CELL) | 0) * W.lx + Math.min(W.lx - 1, (x / CELL) | 0); (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); (W.forceTree = W.forceTree || new Map()).set(Math.round(x * 2) + '_' + Math.round(y * 2), Object.assign({ sp, h }, mas)); };

/* sardinel: concreto en tramos de 2,4 m, con la coronación gastada (franja de arriba del lienzo) y chorreras y verdín que suben desde la calzada */
function texSardinel() {
  const t = tex(256, 128, (c, w, h) => { const R = azar(977);
    c.fillStyle = '#93918a'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 2600; k++) { c.fillStyle = k % 3 ? 'rgba(40,40,36,.1)' : 'rgba(235,232,222,.09)'; c.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
    c.fillStyle = 'rgba(216,212,200,.34)'; c.fillRect(0, 0, w, h * .2);
    const g = c.createLinearGradient(0, h * .2, 0, h); g.addColorStop(0, 'rgba(30,32,26,0)'); g.addColorStop(.45, 'rgba(30,32,26,.26)'); g.addColorStop(1, 'rgba(22,24,20,.7)'); c.fillStyle = g; c.fillRect(0, h * .2, w, h * .8);
    for (let k = 0; k < 26; k++) { const x = R() * w, ww = 3 + R() * 9, y0 = h * (.2 + R() * .25), gr = c.createLinearGradient(0, y0, 0, h); gr.addColorStop(0, 'rgba(24,26,22,0)'); gr.addColorStop(1, `rgba(24,26,22,${(.22 + R() * .3).toFixed(2)})`); c.fillStyle = gr; c.fillRect(x, y0, ww, h - y0); }
    for (let k = 0; k < 40; k++) { const x = R() * w, y = h * (.3 + R() * .6), r = 5 + R() * 13, gr = c.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, 'rgba(58,78,40,.4)'); gr.addColorStop(1, 'rgba(58,78,40,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); }
    c.fillStyle = 'rgba(18,18,16,.85)'; c.fillRect(0, 0, 3, h); c.fillStyle = 'rgba(240,238,228,.25)'; c.fillRect(3, 0, 2, h); });
  t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

/* Una isleta. o.s: punto interior · o.rmax: tope del tanteo · o.libre(x, y): ¿sigue siendo isleta? · o.cota(x, y): calzada o suelo junto al borde
   o.H: resalto del sardinel sobre esa cota · o.A: ancho de su coronación · o.B: lo que su pie sale hacia fuera
   o.corona: bombeo del prado en el centro (null: el prado se tiende sobre el relieve, a o.H de alto) · o.color(x, y): tinte del prado */
function isleta(o, BP, BS) {
  const sx = o.s[0], sy = o.s[1]; if (!o.libre(sx, sy)) return null;
  /* contorno: por cada rumbo, lo más lejos que se llega sin salir */
  const P = [];
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a); let r0 = 0, r1 = -1;
    for (let r = .4; r <= o.rmax; r += .4) { if (!o.libre(sx + cx * r, sy + cy * r)) { r1 = r; break; } r0 = r; }
    if (r1 > 0) for (let k = 0; k < 9; k++) { const m = (r0 + r1) / 2; if (o.libre(sx + cx * m, sy + cy * m)) r0 = m; else r1 = m; }
    P.push([sx + cx * r0, sy + cy * r0]); }
  /* en cada punto: la normal hacia fuera, la cota del pie (zr), la coronación (zt) y su canto interior (q), donde empieza el prado */
  const R = P.map((p, i) => { const a = P[(i + N - 1) % N], b = P[(i + 1) % N], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = ty / l, ny = -tx / l, zr = o.cota(p[0] + nx * .25, p[1] + ny * .25);
    return { x: p[0], y: p[1], nx, ny, zr, zt: zr + o.H, qx: p[0] - nx * o.A, qy: p[1] - ny * o.A }; });
  const zc = R.reduce((s, r) => s + r.zt, 0) / N + (o.corona || 0);
  const zPrado = (x, y, f, zt) => (o.corona === null ? o.cota(x, y) + o.H : Math.max(lerp(zc, zt, f * f), gtAlto(x, y) + .25));
  /* dónde cae un punto: fracción del radio hasta el canto del sardinel en su rumbo */
  const en = (x, y) => { const dx = x - sx, dy = y - sy, t = ((Math.atan2(dy, dx) / (Math.PI * 2)) % 1 + 1) % 1 * N, i = Math.floor(t) % N, u = t - Math.floor(t), a = R[i], b = R[(i + 1) % N], rq = Math.hypot(lerp(a.qx, b.qx, u) - sx, lerp(a.qy, b.qy, u) - sy) || 1; return { r: Math.hypot(dx, dy), rq, zt: lerp(a.zt, b.zt, u) }; };
  /* sardinel: cara y coronación; las juntas caen enteras alrededor */
  const U = [0]; for (let i = 0; i < N; i++) { const a = R[i], b = R[(i + 1) % N]; U.push(U[i] + Math.hypot(b.x - a.x, b.y - a.y)); }
  const per = U[N], tramo = per / Math.max(1, Math.round(per / 2.4));
  for (let i = 0; i < N; i++) { const a = R[i], b = R[(i + 1) % N], u0 = U[i] / tramo, u1 = U[i + 1] / tramo; if (U[i + 1] - U[i] < .02) continue;
    BS.quad([a.x + a.nx * o.B, a.y + a.ny * o.B, a.zr - .3], [b.x + b.nx * o.B, b.y + b.ny * o.B, b.zr - .3], [b.x, b.y, b.zt], [a.x, a.y, a.zt], [u0, 0, u1, 0, u1, .78, u0, .78]);
    BS.quad([a.x, a.y, a.zt], [b.x, b.y, b.zt], [b.qx, b.qy, b.zt], [a.qx, a.qy, a.zt], [u0, .8, u1, .8, u1, 1, u0, 1]); }
  /* prado: aros hacia el centro, con vértices compartidos */
  const fila = AROS.map(f => R.map(r => { const x = sx + (r.qx - sx) * f, y = sy + (r.qy - sy) * f; return BP.v([x, y, zPrado(x, y, f, r.zt)], x / 6, y / 6, o.color(x, y)); }));
  const centro = BP.v([sx, sy, zPrado(sx, sy, 0, zc)], sx / 6, sy / 6, o.color(sx, sy));
  for (let j = 0; j < AROS.length - 1; j++) for (let i = 0; i < N; i++) { const i2 = (i + 1) % N, a = fila[j][i], b = fila[j][i2], c = fila[j + 1][i2], d = fila[j + 1][i]; BP.i.push(a, b, c, a, c, d); }
  { const L = fila[AROS.length - 1]; for (let i = 0; i < N; i++) BP.i.push(L[i], L[(i + 1) % N], centro); }
  return { s: o.s, R, per, zc,
    alto: (x, y) => { const e = en(x, y); return zPrado(x, y, Math.min(1, e.r / e.rq), e.zt); },
    dentro: (x, y, m) => { const e = en(x, y); return e.r < e.rq - (m || 0); },
    caja: () => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const r of R) { x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x); y1 = Math.max(y1, r.y); } return [x0, y0, x1, y1]; } };
}
/* fuera los árboles que el mapa traía dentro de la isleta, y nada silvestre: solo lo sembrado aquí */
function despeja(I) {
  const [x0, y0, x1, y1] = I.caja();
  for (let j = Math.max(0, (y0 / CELL) | 0); j <= Math.min(W.ly - 1, (y1 / CELL) | 0); j++) for (let i = Math.max(0, (x0 / CELL) | 0); i <= Math.min(W.lx - 1, (x1 / CELL) | 0); i++) { const ci = j * W.lx + i, T0 = W.cellPT[ci]; if (!T0) continue; const keep = []; for (let k = 0; k < T0.length; k += 2) if (!I.dentro(T0[k], T0[k + 1], -.6)) keep.push(T0[k], T0[k + 1]); W.cellPT[ci] = keep; }
  W.noWild = (W.noWild || []).concat([I.R.map(r => [r.x, r.y])]);
}
/* siembra en una rejilla con desorden: cual(x, y, r1, r2) devuelve [especie, alto, ancho] o nada; zs(x, y) es el suelo donde se apoya */
function siembra(I, paso, margen, cual, zs) {
  const [x0, y0, x1, y1] = I.caja(); let n = 0;
  for (let gy = Math.floor(y0 / paso); gy <= Math.ceil(y1 / paso); gy++) for (let gx = Math.floor(x0 / paso); gx <= Math.ceil(x1 / paso); gx++) {
    const hx = gx * paso, hy = gy * paso, x = Math.round((hx + (hash2(hx * .31 + 2.1, hy * .47) - .5) * paso * .6) * 2) / 2, y = Math.round((hy + (hash2(hx * .53, hy * .29 + 6.3) - .5) * paso * .6) * 2) / 2;
    if (!I.dentro(x, y, margen) || treeNear(x, y, paso * .55)) continue;
    const q = cual(x, y, hash2(x * .51 + 7.7, y * .73), hash2(x * 1.31 + 4.1, y * .29 + 8.8)); if (!q) continue;
    forceTree(x, y, q[1], q[0], { w: q[2], dz: zs(x, y) - gz(x, y) + .1, via: 1 }); n++; }
  return n;
}

export function buildIsletas() {
  const E = eje(); if (!E || !W.cellR || !W.cellPT) return;
  const BP = new Buf(), BS = new Buf(), fuera = (x, y) => Math.abs(E.loc(x, y)[1]) - SEMI;   /* metros fuera de la proyección del tablero (negativo debajo) */
  /* tinte del prado: manchas suaves; bajo el tablero, tierra seca */
  const prado = (x, y) => { const n1 = vnoise(x / 3.1 + 5.3, y / 3.1), n2 = vnoise(x / 11 + 1.7, y / 11 + 4.2), g = .82 + .22 * n2 + .1 * n1, t =(1 - smooth(-2.2, 1.2, fuera(x, y))) * (.8 + .2 * n1);
    return [g * lerp(1.03, 2.2, t), g * lerp(1.05, .98, t), g * lerp(.86, 1.75, t)]; };

  /* 1. la isleta central: todo lo que encierra el anillo de la glorieta, de sardinel a sardinel */
  const C = isleta({ s: E.pt(70.8, 7.4), rmax: 48, libre: (x, y) => aCalzada(x, y, 10) > 0, cota: (x, y) => gt(x, y) + .09, H: .62, A: .3, B: .07, corona: .3, color: prado }, BP, BS);
  if (C && C.per > 60 && C.per < 320) { despeja(C); ISL.islas.push(C);
    /* palmas y algún arbolito, a más de dos metros del tablero (las copas anchas, a más de cuatro); al occidente solo cabe una hilera */
    ISL.plantas += siembra(C, 5.4, 2.6, (x, y, r1, r2) => { const d = fuera(x, y), oeste = E.loc(x, y)[1] < 0; if (d < 2.3 || (!oeste && r1 > .8)) return null;
      if (r1 < .6 || d < 4.2 || oeste) { const h = 6.8 + r2 * 3.2; return [2, h, h * .95]; } const h = 4.2 + r2 * 2.2; return [0, h, h * 1.05]; }, C.alto);
    /* matas redondas junto al sardinel, cada tres metros, donde les llueve */
    { let prox = 1.2, s = 0; const R = C.R; for (let i = 0; i < N; i++) { const a = R[i], b = R[(i + 1) % N]; s += Math.hypot(b.x - a.x, b.y - a.y); if (s < prox) continue; prox = s + 2.7 + hash2(i * .37, 4.1) * .9;
        const x = Math.round((a.qx - a.nx * 1.05) * 2) / 2, y = Math.round((a.qy - a.ny * 1.05) * 2) / 2; if (fuera(x, y) < 1.3 || !C.dentro(x, y, .7) || treeNear(x, y, 1.7)) continue;
        const h = .85 + hash2(x * .7, y * .3) * .4; forceTree(x, y, h, 4, { w: h * 1.5, c: [.93, 1, .5], dz: C.alto(x, y) - gz(x, y) + .1, via: 1 }); ISL.plantas++; } } }

  /* 2. el triángulo de prado entre el terraplén, la calle 11 y la glorieta: del pie del talud a los andenes, con un bordillo bajo;
     pasa por delante de la aleta del estribo hasta el andén de la calzada que cruza bajo el primer vano */
  const taludZ = (al, of) => { const k = al / 10, w = TALUD * clamp((k - .3) / 1.6, .12, 1); return k < .5 || k > K_ESTRIBO || of < SEMI || of > SEMI + w ? -1e9 : E.tablero(al) - .2 - (of - SEMI) / PEND; };   /* la superficie del talud que tiende landmarks.js */
  const T = isleta({ s: E.pt(K_ESTRIBO * 10 - 5, SEMI + 7.6), rmax: 38, H: .2, A: .14, B: 0, corona: null, cota: gtAlto, color: prado,
    libre: (x, y) => { const q = E.loc(x, y); return q[1] > SEMI + .05 && q[0] > 2 && aCalzada(x, y, 10) > ANDEN + .1 && juncNear(x, y) > 3.2; } }, BP, BS);   /* ni bajo el terraplén ni sobre los andenes */
  if (T && T.per > 30 && T.per < 220) { despeja(T); ISL.islas.push(T);
    const piso = (x, y) => { const q = E.loc(x, y); return Math.max(taludZ(q[0], q[1]), T.alto(x, y)); };
    ISL.plantas += siembra(T, 6.2, 2, (x, y, r1, r2) => { const d = fuera(x, y); if (d < 2.3 || r1 > .84) return null; if (r1 < .64 || d < 5) { const h = 6.5 + r2 * 3; return [2, h, h * .95]; } const h = 4 + r2 * 2; return [0, h, h * 1.05]; }, piso); }

  /* 3. delante del estribo, bajo el primer vano: revestimiento de losas de concreto del muro al andén de la glorieta */
  const BA = new Buf(); { const a0 = K_ESTRIBO * 10 + .02; let prev = null;
    for (let of = -SEMI; of <= SEMI + 1e-6; of += SEMI / 10) { let a1 = a0; for (let al = a0 + .2; al < a0 + 14; al += .2) { const p = E.pt(al, of); if (aCalzada(p[0], p[1], 10) <= ANDEN + .08) break; a1 = al; }
      const fila = []; for (let j = 0; j <= 3; j++) { const al = lerp(a0, a1, j / 3), p = E.pt(al, of), g = .8 + vnoise(p[0] / 4, p[1] / 4) * .14; fila.push(BA.v([p[0], p[1], gtAlto(p[0], p[1]) + .1], of / 2.4, al / 2.4, [g, g, g * .97])); }
      if (prev) for (let j = 0; j < 3; j++) BA.i.push(prev[j], fila[j], fila[j + 1], prev[j], fila[j + 1], prev[j + 1]);
      prev = fila; } }

  if (!ISL.islas.length) return;
  const grp = new THREE.Group(); grp.name = 'isletas-glorieta-carrera-6a';
  const mp = BP.mesh(new THREE.MeshStandardMaterial({ map: texPrado(), vertexColors: true, roughness: .96, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 0, 1); if (mp) { mp.name = 'prado'; grp.add(mp); }
  const ms = BS.mesh(new THREE.MeshStandardMaterial({ map: texSardinel(), vertexColors: true, roughness: .93, metalness: 0, side: THREE.DoubleSide }), 1, 1); if (ms) { ms.name = 'sardinel'; grp.add(ms); }
  const ma = BA.mesh(new THREE.MeshStandardMaterial({ map: texAnden(), vertexColors: true, roughness: .92, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 0, 1); if (ma) { ma.name = 'revestimiento-estribo'; grp.add(ma); }
  G.scene.add(grp); ISL.group = grp; ISL.tri = (BP.i.length + BS.i.length + BA.i.length) / 3; ISL.ready = true;
}
