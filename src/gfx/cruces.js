/* Las esquinas. Cada cruce de calles a nivel se arma con sus brazos de verdad —hacia dónde sale cada calle y qué ancho tiene— en vez de con un disco:
   · la calzada del cruce es el polígono que forman los bordes de las calles, con las esquinas redondeadas;
   · el andén dobla la esquina con ella, a su mismo ancho, y en una T sigue derecho por el lado de enfrente;
   · la cebra va detrás de la esquina, en las bocas que dan a una vía principal;
   · donde solo sale una vía de servicio (la entrada de un parqueadero) no hay cruce: la calle sigue con sus líneas y el andén se rebaja.
   Los cruces que ya arma un lugar hecho a mano, los que van en rampa, los que tocan la vía del tren y los empalmes en ángulo muy cerrado
   conservan la losa redonda de siempre (city.js). */
import { clamp, lerp } from '../util.js';
import { W, gz, cellAt } from '../world.js';
import { nearest, atGrade } from '../track.js';

const ANCHO = 1.9, TAU = Math.PI * 2;
export const CRUCES = { nuevos: 0, menores: 0, redondos: 0, cebras: 0 };

/* los brazos de cada nudo; deja en cada vía sus cortes (dónde partir la cinta) y sus cruces */
export function prepCruces(urbano) {
  const JN = new Map(), usa = P => (P.cls <= 2 || P.cls === 6) && !P.rio && !P.covered && !P.park; for (const J of W.junc) { J.br = []; J.nuevo = J.menor = false; JN.set(J.nid, J); }
  for (const P of W.ways) { if (!usa(P) || !P.nid) continue; const n = P.length / 2, s = new Float32Array(n); for (let k = 1; k < n; k++) s[k] = s[k - 1] + Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]);
    for (let k = 0; k < n; k++) { const J = JN.get(P.nid[k]); if (!J) continue;
      for (const d of [1, -1]) { let q = k + d, L = 0; if (q < 0 || q >= n) continue; while (q > 0 && q < n - 1 && !JN.has(P.nid[q])) q += d; L = Math.abs(s[q] - s[k]); if (L < .4) continue;
        /* el rumbo se toma a unos 7 m del nudo: los primeros puntos vienen redondeados al metro */
        let e = k + d; const lim = Math.min(7, L); while (Math.abs(s[e] - s[k]) < lim - .01) e += d; const f = clamp((lim - Math.abs(s[e - d] - s[k])) / (Math.abs(s[e] - s[e - d]) || 1), 0, 1), x = lerp(P[(e - d) * 2], P[e * 2], f) - P[k * 2], y = lerp(P[(e - d) * 2 + 1], P[e * 2 + 1], f) - P[k * 2 + 1], l = Math.hypot(x, y) || 1;
        J.br.push({ P, k, d, s: s[k], L, tx: x / l, ty: y / l, a: Math.atan2(y, x), hw: Math.max(P.hw, 1.1), cls: P.cls, alta: P.lift[k] > .12 || !!P.sinks || !!(P.fl & 2), otroJ: JN.has(P.nid[q]) }); } } }
  /* ¿va en ciudad cada tramo de vía? Por mayoría a lo largo de él, para que el andén no aparezca y desaparezca a cada cuadro del mapa de usos */
  for (const r of W.roads) { const P = r.P; if (r.cls > 2 || !usa(P)) continue; let si = 0, no = 0; for (let k = r.a + 1; k <= r.b; k++) { const l = Math.hypot(P[k * 2] - P[k * 2 - 2], P[k * 2 + 1] - P[k * 2 - 1]), m = Math.max(1, Math.round(l / 20)); for (let q = 0; q < m; q++) { const f = (q + .5) / m; if (urbano(lerp(P[k * 2 - 2], P[k * 2], f), lerp(P[k * 2 - 1], P[k * 2 + 1], f))) si += l / m; else no += l / m; } } r.urb = si >= no * .6; (P.trozos || (P.trozos = [])).push(r); }
  const enCiudad = b => { const T = b.P.trozos, N = b.P.nid; if (!T) return false; let k = b.k; for (const r of T) if (b.d > 0 ? r.a <= k && k < r.b : r.a < k && k <= r.b) return r.urb; return false; };
  /* donde una vía acaba y sigue otra, las dos cintas comparten el corte: a bisel, sin cuña ni escalón */
  { const F = new Map(); for (const P of W.ways) { if (!usa(P) || !P.nid) continue; const n = P.length / 2; for (let k = 0; k < n; k++) { const i = P.nid[k]; if (i < 0 || JN.has(i)) continue; if (k === 0 || k === n - 1) (F.get(i) || F.set(i, []).get(i)).push(P, k); else F.set(i, [0, 0, 0, 0, 0, 0]); } }
    for (const L of F.values()) { if (L.length !== 4) continue; const D = [0, 2].map(o => { const P = L[o], k = L[o + 1], q = k ? k - 1 : 1, x = P[q * 2] - P[k * 2], y = P[q * 2 + 1] - P[k * 2 + 1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }), tx = D[1][0] - D[0][0], ty = D[1][1] - D[0][1], l = Math.hypot(tx, ty); if (l < 1.2) continue;
      for (const o of [0, 2]) { const P = L[o], k = L[o + 1], d = D[o / 2], s = (d[0] * tx + d[1] * ty) * (k ? -1 : 1) > 0 ? 1 : -1; (P.puntas || (P.puntas = [null, null]))[k ? 1 : 0] = [tx / l * s, ty / l * s]; } } }
  /* cuánto del brazo puede ocupar el cruce: hasta media cuadra si al otro lado hay otro; el paso corto entre dos calzadas gemelas es todo cruce */
  const parte = b => (!b.otroJ ? .9 : b.L < 14 ? .62 : .49);
  const pone = (b, f) => { const P = b.P; if (!P.cruces) { P.cortes = []; P.EV = []; P.cruces = vista(P.EV); } f(P.cortes, P.EV); };
  for (const J of W.junc) {
    const B = J.br.sort((p, q) => p.a - q.a), n = B.length; if (n < 2 || J.lift < -1) continue;
    const ap = (p, q) => p.tx * q.tx + p.ty * q.ty, dentro = b => { const P = b.P, x = J.x + b.tx * 6, y = J.y + b.ty * 6; return (P.sinAnden && (P.sinAnden(J.x, J.y) || P.sinAnden(x, y))) || (P.sinCalzada && (P.sinCalzada(J.x, J.y) || P.sinCalzada(x, y))) || (P.sinAndenSeg && P.sinAndenSeg(J.x, J.y, x, y)); };
    if (J.sinAnden || J.plano || J.lift > .12 || B.some(b => b.alta || dentro(b))) { CRUCES.redondos++; continue; }
    const cel = cellAt(J.x, J.y); if (W.gm[cel]) { const nr = nearest(J.x, J.y, J.r + 14); if (nr && (atGrade(nr.i) || nr.d < J.r + 6)) { CRUCES.redondos++; continue; } }
    /* solo entradas de servicio sobre una calle que sigue */
    const G = B.filter(b => b.cls <= 2), S = B.filter(b => b.cls === 6);
    if (S.length && G.length === 2 && ap(G[0], G[1]) < -.85) { J.menor = true; CRUCES.menores++; const hw = Math.min(G[0].hw, G[1].hw);
      for (const b of S) { const sen = Math.max(.35, Math.abs(b.tx * G[0].ty - b.ty * G[0].tx)), D = Math.min(hw / sen, b.L * .9); pone(b, (C, E) => { C.push(b.s + b.d * D); E.push({ s0: Math.min(b.s, b.s + b.d * D), s1: Math.max(b.s, b.s + b.d * D), topa: 1 }); }); }
      const m = Math.max(...S.map(b => b.hw)) + .2; for (const b of G) pone(b, (C, E) => { if (b.L > m + 1.2) { C.push(b.s + b.d * m, b.s + b.d * (m + 1)); E.push({ s0: b.s - m - .1, s1: b.s + m + .1, baja: 1 }); } }); continue; }
    if (n < 3 || n > 6) { CRUCES.redondos++; continue; }
    let bien = true; const Q = [];
    for (let i = 0; i < n && bien; i++) { const p = B[i], q = B[(i + 1) % n]; let g = q.a - p.a; if (i === n - 1) g += TAU;
      if (g < .2) { bien = false; break; }
      if (g > 2.85) { Q.push({ g, a: 0, b: 0, recto: true }); continue; }
      /* corte de los dos bordes: el izquierdo de p y el derecho de q */
      const sn = Math.sin(g), co = Math.cos(g), a = (q.hw + p.hw * co) / sn, b = (p.hw + q.hw * co) / sn; let ro = p.cls === 6 || q.cls === 6 ? 2.2 : Math.max(p.cls, q.cls) <= 1 ? 5 : 3.6; if (g < .55) ro = .7;   /* bifurcación: la punta entre las dos calzadas va afilada */
      let t = ro / Math.tan(g / 2);
      const cabe = Math.min(p.L * parte(p) - a, q.L * parte(q) - b); if (cabe < .05) { bien = false; break; } if (t > cabe) { t = cabe; ro = t * Math.tan(g / 2); }
      Q.push({ g, a: a + t, b: b + t, ro, a0: a, b0: b }); }
    if (!bien) { CRUCES.redondos++; continue; }
    for (const b of B) b.urb = enCiudad(b);
    J.nuevo = true; J.Q = Q; CRUCES.nuevos++;
    for (let i = 0; i < n; i++) { const b = B[i], iz = Q[i].recto ? 0 : Q[i].a, de = Q[(i + n - 1) % n].recto ? 0 : Q[(i + n - 1) % n].b; b.iz = iz; b.de = de; b.D = Math.max(iz, de, .6); if (b.otroJ && b.L < 14 && J.cls <= 1) b.D = Math.max(b.D, b.L / 2 + .05); }   /* el paso corto entre dos calzadas lo cubren los dos cruces a medias: no queda un retazo de otro material */
    for (const b of B) { const otra = B.some(c => c !== b && c.cls <= 1 && Math.abs(ap(b, c)) < .8), ceb = b.cls <= 2 && otra && b.L > b.D + (b.otroJ ? 8 : 4.5) && b.urb;
      pone(b, (C, E) => { const en = v => b.s + b.d * v, tr = (v, o) => E.push({ s0: Math.min(b.s, en(v)), s1: Math.max(b.s, en(v)), ...o }); C.push(en(b.D * .5), en(b.D)); if (b.iz > .3 && b.iz < b.D - .3) C.push(en(b.iz)); if (b.de > .3 && b.de < b.D - .3) C.push(en(b.de));
        /* izquierda del brazo: la de la vía si el brazo va en su sentido */
        tr(b.D, { liso: 1 }); if (J.cls <= 1 && b.cls > 1 && !W.gm[cellAt(J.x, J.y)]) tr(b.D, { topa: 1 });   /* la calle de concreto no sigue por debajo del asfalto del cruce: asomaría a retazos */
        if (b.iz) tr(b.iz, { esq: b.d }); if (b.de) tr(b.de, { esq: -b.d }); if (ceb) { C.push(en(b.D + 3.8)); tr(b.D + 3.8, { liso: 1 }); E.push({ s0: 0, s1: -1, cebra: en(b.D + 1.9) }); CRUCES.cebras++; } }); }
  }
}
/* lo que city.js pregunta de una vía a la distancia s de su origen */
function vista(E) {
  const hay = (k, s) => { for (const e of E) if (e[k] && s > e.s0 && s < e.s1) return e; return null; };
  return { liso: s => !!hay('liso', s), topa: s => !!hay('topa', s), baja: s => !!hay('baja', s), esquina: (s, sd) => { for (const e of E) if (e.esq === sd && s > e.s0 && s < e.s1) return true; return false; }, get cebras() { return E.filter(e => e.cebra !== undefined).map(e => ({ s: e.cebra })); } };
}
/* tiende la calzada y los andenes de los cruces nuevos */
export function tiendeCruces({ buf, keyOf, dqn, PLAIN, PLAINA, WALK, dFoso, hayFoso }) {
  for (const J of W.junc) { if (!J.nuevo) continue; const B = J.br, n = B.length, key = keyOf(J.x, J.y), up = dqn.get(J.nid) || 0, PJ = J.cls <= 1 ? PLAINA : PLAIN; if (hayFoso && dFoso(J.x, J.y) < 4.3) continue;
    const at = (b, u, o) => [J.x + b.tx * u - b.ty * o, J.y + b.ty * u + b.tx * o], z = (p, h) => gz(p[0], p[1]) + up * clamp(1.15 - Math.hypot(p[0] - J.x, p[1] - J.y) * .08 / Math.max(up, .01), 0, 1) + h, R = [], AN = [];
    for (let i = 0; i < n; i++) { const b = B[i], c = B[(i + 1) % n], q = J.Q[i]; R.push(at(b, b.D, -b.hw), at(b, b.D, 0), at(b, b.D, b.hw));
      if (q.recto) { R.push(at(b, 0, b.hw), at(c, 0, -c.hw)); continue; }
      /* arco de la esquina: centro a `ro` de los dos bordes, del lado de la manzana */
      const O = at(b, q.a, b.hw + q.ro), a0 = Math.atan2(-b.tx, b.ty), giro = Math.PI - q.g, m = Math.max(3, Math.ceil(giro * 3.2)), arco = [];
      for (let k = 0; k <= m; k++) { const f = a0 - giro * k / m, u = [Math.cos(f), Math.sin(f)]; arco.push([O[0] + u[0] * q.ro, O[1] + u[1] * q.ro, u]); } R.push(...arco); AN.push({ O, arco, ro: q.ro, b, c }); }
    const V = buf(key, 5), o = V.pos.length / 3, mete = p => { V.pos.push(p[0], z(p, .125), -p[1]); V.uv.push(lerp(PJ[0], PJ[1], .5 + .48 * Math.sin((p[0] - J.x) * .35)), p[1] / 12); }, m = R.length; mete([J.x, J.y]);
    for (const p of R) mete([lerp(J.x, p[0], .5), lerp(J.y, p[1], .5)]); for (const p of R) mete(p);
    for (let k = 0; k < m; k++) { const k1 = (k + 1) % m; V.idx.push(o, o + 1 + k, o + 1 + k1, o + 1 + k, o + 1 + m + k, o + 1 + m + k1, o + 1 + k, o + 1 + m + k1, o + 1 + k1); }
    /* andén de la esquina: del sardinel a 1,9 m, con su canto. Con la esquina muy cerrada el borde de atrás se junta en un punto */
    const w = buf(key, 0); for (const A of AN) { if (!A.b.urb || !A.c.urb || A.b.cls === 6 || A.c.cls === 6 || (A.b.P.fl & 8) || (A.c.P.fl & 8)) continue; const rin = A.ro - ANCHO, K = A.arco.length, dentro = rin >= .15 ? rin : .15; let cum = 0; const o2 = w.pos.length / 3;
      const fin = rin >= .15 ? null : [at(A.b, J.Q[B.indexOf(A.b)].a, A.b.hw + ANCHO), at(A.c, J.Q[B.indexOf(A.b)].b, -A.c.hw - ANCHO)];
      for (let k = 0; k < K; k++) { const [x, y, u] = A.arco[k], p = [x, y], v = fin ? [lerp(fin[0][0], fin[1][0], k / (K - 1)), lerp(fin[0][1], fin[1][1], k / (K - 1))] : [A.O[0] + u[0] * dentro, A.O[1] + u[1] * dentro]; if (k) cum += Math.hypot(x - A.arco[k - 1][0], y - A.arco[k - 1][1]) / 12;
        for (const [q, h, uu] of [[p, .02, WALK[0]], [p, .25, WALK[0] + .004], [v, .25, WALK[1]]]) { w.pos.push(q[0], z(q, h), -q[1]); w.uv.push(uu, cum); } }
      for (let k = 0; k < K - 1; k++) { const a = o2 + k * 3, c = a + 3; w.idx.push(a, a + 1, c + 1, a, c + 1, c, a + 1, a + 2, c + 2, a + 1, c + 2, c + 1); } } }
}
