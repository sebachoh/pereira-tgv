/* La cabina del Megacable: una Diamond de diez puestos, verde entera, vista de cerca en Street View (carrera 14, febrero de 2026).
   De perfil es un hexágono: techo angosto, lo más ancho a media altura y otra vez angosta en el piso. Las puertas, de dos hojas, van solo
   en el costado del andén (z positiva), con rejilla negra arriba, vidrio ahumado y panel verde abajo; el otro costado es un solo vidrio, el del ave (gfx/megaaves.js); topes negros en la parte más ancha, parachoques metálico bajo la puerta y brazo curvo por fuera del cable.
   Ejes: x, la marcha; y, arriba, con el cable en y = 0; z, hacia afuera de la línea. */
import * as THREE from 'three';

const VE = [.04, .262, .115], VO = [.026, .175, .078], NE = [.018, .02, .022], AC = [.42, .44, .45], GR = [.13, .14, .15], VI = [.035, .045, .05], CL = [.62, .64, .64], LU = [1, .93, .78], BR = [.17, .18, .19];
/* piezas sueltas con su color por vértice, sin índices y con una normal por cara */
export class Pz {
  constructor() { this.P = []; this.C = []; }
  tri(a, b, c, k) { this.P.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) this.C.push(...k); }
  quad(a, b, c, d, k, dos) { this.tri(a, b, c, k); this.tri(a, c, d, k); if (dos) { this.tri(a, c, b, k); this.tri(a, d, c, k); } }
  /* prisma de sección w × h que va de p a q; `n` marca hacia dónde mira h */
  barra(p, q, w, h, k, n = [0, 1, 0]) { const P = new THREE.Vector3(...p), D = new THREE.Vector3(...q).sub(P), d = D.clone().normalize(), N = new THREE.Vector3(...n); if (Math.abs(d.dot(N)) > .95) N.set(1, 0, 0); const s = new THREE.Vector3().crossVectors(d, N).normalize(), u = new THREE.Vector3().crossVectors(s, d), e = (t, i, j) => [P.x + D.x * t + s.x * i * w / 2 + u.x * j * h / 2, P.y + D.y * t + s.y * i * w / 2 + u.y * j * h / 2, P.z + D.z * t + s.z * i * w / 2 + u.z * j * h / 2];
    const A = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(c => e(0, ...c)), B = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(c => e(1, ...c)); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(A[i], B[i], B[j], A[j], k); } this.quad(A[0], A[1], A[2], A[3], k); this.quad(B[3], B[2], B[1], B[0], k); }
  caja(x, y, z, sx, sy, sz, k) { this.barra([x - sx / 2, y, z], [x + sx / 2, y, z], sz, sy, k); }
  tubo(L, r, k, m = 7) { const R = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), s = new THREE.Vector3(1, 0, 0); if (Math.abs(d.x) > .9) s.set(0, 1, 0); const u = new THREE.Vector3().crossVectors(d, s).normalize(), v = new THREE.Vector3().crossVectors(d, u); return Array.from({ length: m }, (_, q) => { const t = q / m * Math.PI * 2, c = Math.cos(t) * r, w = Math.sin(t) * r; return [p[0] + u.x * c + v.x * w, p[1] + u.y * c + v.y * w, p[2] + u.z * c + v.z * w]; }); });
    for (let i = 1; i < R.length; i++) for (let q = 0; q < m; q++) { const n = (q + 1) % m; this.quad(R[i - 1][q], R[i - 1][n], R[i][n], R[i][q], k); } }
  geo(color = true) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.computeVertexNormals(); return g; }
}

/* las tres secciones: techo, cintura y piso, con su medio largo y su medio ancho */
export const YM = -3.4;
const YT = -2.52, YP = -4.8, SEC = [[YT, .74, .82], [YM, 1.15, .97], [YP, .84, .86]];
const mitad = (y, i) => { const [a, b] = y > YM ? [SEC[0], SEC[1]] : [SEC[1], SEC[2]], f = (y - a[0]) / (b[0] - a[0]); return a[i] + (b[i] - a[i]) * f; };
export const xh = y => mitad(y, 1), zh = y => mitad(y, 2);

function arma(fina) {
  const O = new Pz(), V = fina ? new Pz() : O, cv = VI;
  /* banda de una cara, partida en la cintura para que siga el quiebre. lado = ±1; cara 'z' (puerta) o 'x' (frente y cola). Con `sal` sobresale un poco */
  const banda = (Z, cara, lado, y0, y1, a, b, k, sal = 0, dos = false) => { const cortes = y0 < YM && y1 > YM ? [[y0, YM], [YM, y1]] : [[y0, y1]]; for (const [p, q] of cortes) { const pt = (t, y) => { const v = typeof t === 'function' ? t(y) : t; return cara === 'z' ? [v, y, lado * (zh(y) + sal)] : [lado * (xh(y) + sal), y, v]; }, A = pt(a, p), B = pt(b, p), C = pt(b, q), D = pt(a, q); if ((cara === 'z') === (lado > 0)) Z.quad(A, B, C, D, k, dos); else Z.quad(B, A, D, C, k, dos); } };
  const canto = y => xh(y) - .03, menos = y => -canto(y), fz = y => zh(y) - .03, mz = y => -fz(y);
  for (const s of [-1, 1]) {
    /* costado del ave: un solo vidrio de marco a marco. De lejos no lleva el vinilo y se pinta de verde follaje */
    if (s < 0) { banda(O, 'z', s, YP + .02, -4.62, menos, canto, VE, 0, true); banda(O, 'z', s, YT - .1, YT, menos, canto, VE, 0, true); banda(V, 'z', s, -4.62, YT - .1, menos, canto, [.07, .13, .045]); const w = s * (zh(YP) + .05); if (fina) O.tubo([[-.9, YP + .06, w - s * .1], [-.84, YP - .03, w], [.84, YP - .03, w], [.9, YP + .06, w - s * .1]], .017, GR, 5); }
    /* costado de la puerta */
    if (s > 0) {
    banda(O, 'z', s, YP + .02, -4.3, menos, canto, VE, 0, true); banda(O, 'z', s, YT - .1, YT, menos, canto, VE, 0, true);
    for (const h of [-1, 1]) { const a = h < 0 ? menos : .5, b = h < 0 ? -.5 : canto; banda(V, 'z', s, -4.3, YT - .1, a, b, cv); }   /* vidrios de los lados, que siguen el hexágono */
    for (const h of [-1, 1]) { const a = h < 0 ? -.47 : .015, b = h < 0 ? -.015 : .47; banda(O, 'z', s, -4.66, -4.0, a, b, VE, .022, true); banda(V, 'z', s, -4.0, -2.86, a + .05, b - .05, cv, .012); banda(O, 'z', s, -2.86, -2.62, a, b, VE, .022, true);
      banda(O, 'z', s, -2.83, -2.66, a + .06, b - .06, NE, .028, fina); if (fina) for (let q = 1; q < 6; q++) { const x = a + .06 + (b - a - .12) * q / 6; banda(O, 'z', s, -2.82, -2.67, x - .012, x + .012, VO, .036); } 
      for (const x of [a + .025, b - .025]) banda(O, 'z', s, -4.0, -2.86, x - .025, x + .025, VE, .022, true); if (fina) banda(O, 'z', s, -3.32, -3.24, h * .13 - .035, h * .13 + .035, AC, .03); }
    banda(O, 'z', s, -4.66, -2.62, -.015, .015, NE, .024, true);
    for (const h of [-1, 1]) banda(O, 'z', s, -4.7, YT - .06, h * .5 - .03, h * .5 + .03, VE, .012, true);
    /* parachoques bajo la puerta y barra fina en el borde del piso */
    { const z = s * (zh(-4.45) + .07); O.barra([-.78, -4.47, z], [.78, -4.47, z], .1, .075, CL); if (fina) { for (const h of [-1, 1]) O.barra([h * .78, -4.47, z], [h * .86, -4.47, z - s * .1], .09, .07, CL); const w = s * (zh(YP) + .05); O.tubo([[-.9, YP + .06, w - s * .1], [-.84, YP - .03, w], [.84, YP - .03, w], [.9, YP + .06, w - s * .1]], .017, GR, 5); } }
    }
    /* frente y cola: vidrio arriba, panel verde abajo */
    banda(O, 'x', s, YP + .02, -4.08, mz, fz, VE, 0, true); banda(V, 'x', s, -4.08, YT - .1, mz, fz, cv); banda(O, 'x', s, YT - .1, YT, mz, fz, VE, 0, true); if (fina) banda(O, 'x', s, YM - .025, YM + .025, mz, fz, VE, .008, true);
    /* aristas del armazón, y los topes negros en la cintura */
    for (const h of [-1, 1]) { const e = (y) => [h * (xh(y) - .025), y, s * (zh(y) - .025)]; O.barra(e(YT), e(YM), .085, .085, VE, [0, 0, 1]); O.barra(e(YM), e(YP), .085, .085, VE, [0, 0, 1]); O.barra([h * 1.12, YM - .17, s * .93], [h * 1.12, YM + .13, s * .93], .12, .16, NE, [1, 0, 0]); }
  }
  /* techo y piso */
  { const [x, z] = [.76, .84]; O.caja(0, YT + .02, 0, x * 2, .07, z * 2, VE); O.caja(0, YT + .08, 0, 1.15, .07, 1.2, NE); O.caja(0, YP + .01, 0, .86 * 2, .06, .87 * 2, VO); }
  /* suspensión, brazo curvo por fuera y pinza sobre el cable */
  O.caja(0, YT + .15, 0, .62, .09, .3, GR); for (const x of [-.24, .24]) if (fina) O.caja(x, YT + .13, 0, .09, .12, .62, GR);
  O.tubo(fina ? [[0, YT + .1, 0], [0, -2.12, .03], [0, -1.85, .16], [0, -1.5, .29], [0, -1.05, .34], [0, -.6, .32], [0, -.27, .22], [0, -.08, .1]] : [[0, YT + .1, 0], [0, -1.8, .18], [0, -1.05, .34], [0, -.1, .1]], .062, BR, fina ? 9 : 4);
  O.caja(0, -.02, .09, .46, .15, .2, GR); O.caja(0, .06, 0, .3, .07, .12, GR);
  if (fina) { for (const x of [-.27, .27]) O.barra([x, .01, .05], [x, .01, .3], .13, .13, NE); O.barra([.02, .1, .1], [.02, .3, .36], .05, .05, GR); O.barra([0, .3, .36], [0, .3, .5], .1, .1, NE); }
  if (fina) {
    /* por dentro: piso, luz, dos bancas enfrentadas de cinco puestos y pasamanos */
    O.caja(0, YP + .05, 0, 1.64, .02, 1.68, [.09, .095, .1]); O.caja(0, YT - .03, 0, 1.42, .02, 1.58, CL); O.caja(0, YT - .05, 0, .5, .02, .9, LU);
    for (const x of [-1, 1]) { O.caja(x * .72, -4.29, 0, .44, .06, 1.6, [.05, .055, .06]); O.barra([x * .925, -4.24, 0], [x * 1.02, -3.72, 0], 1.6, .05, [.05, .055, .06], [1, 0, 0]); O.caja(x * .76, -4.54, 0, .05, .42, 1.4, GR); for (let q = 1; q < 5; q++) O.caja(x * .72, -4.255, -.8 + q * .32, .42, .012, .014, GR); O.tubo([[x * .32, YT - .06, -.7], [x * .32, -2.74, -.66], [x * .32, -2.74, .66], [x * .32, YT - .06, .7]], .018, CL, 6); }
  }
  return fina ? [O.geo(), V.geo(false)] : O.geo();
}
export const cabinaLejos = () => arma(false), cabinaCerca = () => arma(true);
