/* ¿En qué barrio estamos? Los barrios de Pereira y Dosquebradas (data/pereira-barrios.js, de tools/barrios.py) según la posición.
   Dentro de un límite manda ese barrio (el más pequeño, si uno encierra a otro; los conjuntos solo cuentan donde no hay barrio). Entre dos
   límites, el barrio más cercano a menos de 350 m; donde solo hay un punto con el nombre, se le supone un radio de 90 m. Después, la comuna y el municipio. */
const CIUDAD = ['Pereira', 'Dosquebradas'], CERCA = 350, RADIO = 90, MARGEN = 7;
let B = null, C = null, U = null, P = null;

function forma(anillos) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, a = 0;
  for (const R of anillos) { let s = 0; for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) { x0 = Math.min(x0, R[i]); x1 = Math.max(x1, R[i]); y0 = Math.min(y0, R[i + 1]); y1 = Math.max(y1, R[i + 1]); s += R[j] * R[i + 1] - R[i] * R[j + 1]; } a = Math.max(a, Math.abs(s / 2)); }
  return { R: anillos, x0, y0, x1, y1, a };
}
function prepara() {
  const D = typeof PBARRIOS === 'undefined' ? { b: [], p: [], c: [], m: [[], []] } : PBARRIOS;
  B = D.b.map(b => Object.assign(forma(b[3]), { n: b[0], m: b[1], conj: b[2] })).sort((p, q) => p.conj - q.conj || p.a - q.a);
  C = D.c.map(c => Object.assign(forma(c[1]), { n: c[0] })); U = D.m.map(forma); P = D.p;
}
const lejos = (f, x, y) => Math.hypot(Math.max(f.x0 - x, 0, x - f.x1), Math.max(f.y0 - y, 0, y - f.y1));   /* a la caja que lo encierra */
function dentro(f, x, y) {
  if (x < f.x0 || x > f.x1 || y < f.y0 || y > f.y1) return false; let d = false;
  for (const R of f.R) for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) if ((R[i + 1] > y) !== (R[j + 1] > y) && x < (R[j] - R[i]) * (y - R[i + 1]) / (R[j + 1] - R[i + 1]) + R[i]) d = !d;
  return d;
}
function distancia(f, x, y) {
  let m = 1e18; for (const R of f.R) for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) { const ux = R[i] - R[j], uy = R[i + 1] - R[j + 1], t = Math.max(0, Math.min(1, ((x - R[j]) * ux + (y - R[j + 1]) * uy) / (ux * ux + uy * uy || 1))), dx = R[j] + ux * t - x, dy = R[j + 1] + uy * t - y; m = Math.min(m, dx * dx + dy * dy); }
  return Math.sqrt(m);
}

/* { n: nombre, c: ciudad, tipo } o null fuera de los dos municipios. tipo: 'barrio' (dentro del límite), 'cerca' (el más próximo), 'comuna' o 'rural' (n vacío) */
export function buscaBarrio(x, y) {
  if (!B) prepara();
  for (const b of B) if (dentro(b, x, y)) return { n: b.n, c: CIUDAD[b.m], tipo: 'barrio', b };
  const m = U.findIndex(u => dentro(u, x, y)); if (m < 0) return null;
  let d = CERCA, r = null;
  for (const b of B) if (b.m === m && !b.conj && lejos(b, x, y) < d) { const q = distancia(b, x, y); if (q < d) { d = q; r = b.n; } }
  for (const p of P) if (p[1] === m) { const q = (Math.hypot(p[2] - x, p[3] - y) - RADIO) / (p[4] ? 2.5 : 1); if (q < d) { d = q; r = p[0]; } }   /* las veredas y caseríos (p[4]) alcanzan más lejos */
  if (r) return { n: r, c: CIUDAD[m], tipo: 'cerca' };
  const c = C.find(c => dentro(c, x, y)); return c ? { n: 'Comuna ' + c.n, c: CIUDAD[m], tipo: 'comuna' } : { n: '', c: CIUDAD[m], tipo: 'rural' };
}

/* lo mismo, para llamarlo en cada cuadro: solo recalcula al moverse y, en la raya entre dos barrios, no cambia hasta haber pasado MARGEN metros */
let ux = 1e9, uy = 1e9, ult = null;
export function barrioEn(x, y) {
  const d = Math.hypot(x - ux, y - uy); if (d < 3) return ult; const salto = d > 60; ux = x; uy = y;
  const r = buscaBarrio(x, y); if (!salto && ult && ult.b && r && r.b !== ult.b && !(r.b && r.b.a < ult.b.a && dentro(ult.b, x, y)) && distancia(ult.b, x, y) < MARGEN) return ult;
  return ult = r;
}
