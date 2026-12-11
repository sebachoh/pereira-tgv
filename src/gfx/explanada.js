/* Explanadas con corredores: el suelo de diseño de un nudo de calles a varias cotas, que el relieve de 30 m no ve.

   Nació para el intercambiador de la calle 17 (glorieta.js) y lo comparte la avenida de La Popa (popa.js). Cada calzada es un corredor:
   p: eje (x, y del mapa) · z: perfil [distancia, cota] (null: la del relieve en ese punto) · f: peso [distancia, 0–1] (0: el corredor no
   manda) · rl, rr: a izquierda y derecha del sentido del eje, ancho del talud con que vuelve al terreno de alrededor (0: muro) ·
   w: medio ancho de la plataforma [distancia, metros] · plano: la plataforma acaba en seco en su último punto (estribo).
   Distancias negativas: el final del eje. El suelo sale de mezclarlos: sobre una plataforma manda su perfil (si se pisan dos, la de
   abajo) y fuera cada corredor tira del terreno hacia su cota con un peso que cae a lo ancho de su talud.

   explanada({ bultos, post, w }) devuelve { COR, PAD, suelo, dominio, corte, init }: `init(DEF)` arma los corredores (con el relieve
   ya cargado); `suelo` y `corte` son el `top` y el `cut` de la explanada de W.pads. Con `local`, el suelo fino llega
   a cada lado hasta donde llega el talud de ese lado (y no el más ancho de todo el corredor). `bultos` son retoques del relieve de fondo
   [x, y, radio x, radio y, metros]; `post(x, y, z, enPlataforma, zn)` deja retocar el resultado (el lomo sobre el túnel de La Popa). */
import { clamp, lerp } from '../util.js';
import { gzRaw } from '../world.js';

export const tabla = (t, L) => { const T = t.map(e => [e[0] < 0 ? L : e[0], e[1]]), n = T.length; return d => { if (d <= T[0][0]) return T[0][1]; if (d >= T[n - 1][0]) return T[n - 1][1]; let i = 1; while (T[i][0] < d) i++; const a = T[i - 1], b = T[i]; return lerp(a[1], b[1], (d - a[0]) / (b[0] - a[0] || 1)); }; };
/* el punto del eje más cercano a (x, y): deja en el corredor la distancia a lo largo (qd), la distancia al eje (qr), el lado (qs: 1 a la
   izquierda), si (x, y) queda más allá de uno de los dos extremos (qx) y el propio punto del eje (qfx, qfy) */
export function cerca(c, x, y) {
  const p = c.p, n = c.n; let bd = 1e18, bk = 1, bt = 0, bu = 0;
  for (let k = 1; k < n; k++) { const ax = p[k * 2 - 2], ay = p[k * 2 - 1], sx = p[k * 2] - ax, sy = p[k * 2 + 1] - ay, u = ((x - ax) * sx + (y - ay) * sy) / (sx * sx + sy * sy || 1), t = u < 0 ? 0 : u > 1 ? 1 : u, dx = ax + sx * t - x, dy = ay + sy * t - y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; bk = k; bt = t; bu = u; } }
  const ax = p[bk * 2 - 2], ay = p[bk * 2 - 1], sx = p[bk * 2] - ax, sy = p[bk * 2 + 1] - ay;
  c.qd = c.D[bk - 1] + (c.D[bk] - c.D[bk - 1]) * bt; c.qr = Math.sqrt(bd); c.qs = sx * (y - ay) - sy * (x - ax) >= 0 ? 1 : -1; c.qx = (bk === 1 && bu < 0) || (bk === n - 1 && bu > 1); c.qfx = ax + sx * bt; c.qfy = ay + sy * bt;
}
/* el relieve de siempre, bajo el suelo fino: rebajado hasta quedar por debajo de todo lo que haya a 9 m a la redonda (su malla es de 6 m
   y no sabe de muros) */
const ANILLO = [[0, 0]]; for (const [r, m] of [[4.5, 8], [9, 12]]) for (let k = 0; k < m; k++) ANILLO.push([Math.cos(k / m * 6.2832) * r, Math.sin(k / m * 6.2832) * r]);

export function explanada(opt) {
  const BULTOS = (opt && opt.bultos) || [], post = (opt && opt.post) || null, W0 = (opt && opt.w) || 4.1, LOCAL = !!(opt && opt.local);
  const COR = [], PAD = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, CORTE = new Map();
  const bultos = (x, y) => { let s = 0; for (const b of BULTOS) { const u = ((x - b[0]) / b[2]) ** 2 + ((y - b[1]) / b[3]) ** 2; if (u < 1) s += b[4] * (1 - u) * (1 - u); } return s; };
  function corredor(id, o) {
    const p = o.p, n = p.length / 2, D = new Float32Array(n); for (let k = 1; k < n; k++) D[k] = D[k - 1] + Math.hypot(p[k * 2] - p[k * 2 - 2], p[k * 2 + 1] - p[k * 2 - 1]);
    const L = D[n - 1], c = { id, p, n, D, L, plano: !!o.plano, ml: o.ml, mr: o.mr, qd: 0, qr: 0, qs: 1, qx: false };
    /* punto del eje a la distancia d, con su tangente */
    c.en = d => { d = clamp(d, 0, L); let k = 1; while (k < n - 1 && D[k] < d) k++; const l = D[k] - D[k - 1] || 1, t = (d - D[k - 1]) / l; return [lerp(p[k * 2 - 2], p[k * 2], t), lerp(p[k * 2 - 1], p[k * 2 + 1], t), (p[k * 2] - p[k * 2 - 2]) / l, (p[k * 2 + 1] - p[k * 2 - 1]) / l]; };
    c.z = tabla(o.z.map(e => { if (e[1] !== null) return e; const q = c.en(e[0] < 0 ? L : e[0]); return [e[0], gzRaw(q[0], q[1]) + bultos(q[0], q[1])]; }), L);
    c.f = tabla(o.f || [[0, 1]], L); c.rl = tabla(o.rl, L); c.rr = tabla(o.rr, L); c.w = tabla(o.w || [[0, W0]], L);
    const mx = t => Math.max(...t.map(e => e[1])); c.wm = mx(o.w || [[0, W0]]); c.rm = Math.max(mx(o.rl), mx(o.rr));
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = 0; k < n; k++) { x0 = Math.min(x0, p[k * 2]); x1 = Math.max(x1, p[k * 2]); y0 = Math.min(y0, p[k * 2 + 1]); y1 = Math.max(y1, p[k * 2 + 1]); }
    const m = c.wm + c.rm + .5, md = m + 10; c.bb = [x0 - m, y0 - m, x1 + m, y1 + m]; c.bd = [x0 - md, y0 - md, x1 + md, y1 + md];
    return c;
  }
  /* el suelo de diseño en (x, y), dado el relieve zn. Sobre una plataforma manda su perfil (si se pisan dos, la de abajo: la de arriba va en
     puente); fuera, cada corredor tira del terreno hacia su cota con un peso que cae a lo ancho de su talud, y donde hay muro no tira */
  function suelo(x, y, zn) {
    let zp = 1e9, sw = 1, sz = zn + bultos(x, y);
    for (let i = 0; i < COR.length; i++) { const c = COR[i], b = c.bb; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; cerca(c, x, y); if (c.plano && c.qx) continue;
      const d = c.qd, f = c.f(d); if (f <= 0) continue; const r = c.qr, w = c.w(d);
      if (r <= w) { const z = c.z(d); if (f >= 1) { if (z < zp) zp = z; } else { const q = 250 * f; sw += q; sz += q * z; } continue; }
      const R = c.qs > 0 ? c.rl(d) : c.rr(d); if (R < .75) continue; const k = 1 - (r - w) / R; if (k <= 0) continue; const q = f * k / (1.004 - k); sw += q; sz += q * c.z(d); }
    const r = zp < 1e9 ? zp : sz / sw; return post ? post(x, y, r, zp < 1e9, zn) : r;
  }
  /* cuánto manda aquí el diseño (1 dentro, 0 lejos): hasta dónde llega el suelo fino y dónde se rebaja el relieve de siempre */
  function dominio(x, y) {
    let w = 0;
    for (let i = 0; i < COR.length; i++) { const c = COR[i], b = c.bd; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; cerca(c, x, y); const R = LOCAL ? (c.qs > 0 ? c.rl(c.qd) : c.rr(c.qd)) : c.rm, v = (R + 10 - (c.qr - c.w(c.qd))) / 8; if (v > w) w = v; }
    for (const b of BULTOS) { const u = ((x - b[0]) / b[2]) ** 2 + ((y - b[1]) / b[3]) ** 2; if (u < 1) { const v = (1 - u) * (1 - u) * 6; if (v > w) w = v; } }
    return w > 1 ? 1 : w;
  }
  function corte(x, y, z) {
    const fijo = x % 6 === 0 && y % 6 === 0, key = fijo ? x * 8192 + y : 0; if (fijo) { const v = CORTE.get(key); if (v !== undefined) return z + v; }
    const wd = dominio(x, y); let r = z;
    if (wd > 0) { const z0 = gzRaw(x, y); let m = z; for (const a of ANILLO) { const s = suelo(x + a[0], y + a[1], z + gzRaw(x + a[0], y + a[1]) - z0); if (s < m) m = s; } r = lerp(z, m - .5, Math.min(1, wd * 4)); }
    if (fijo) CORTE.set(key, r - z); return r;
  }
  function init(DEF) {
    COR.length = 0; CORTE.clear(); for (const id in DEF) COR.push(corredor(id, DEF[id]));
    for (const c of COR) { PAD.x0 = Math.min(PAD.x0, c.bd[0]); PAD.y0 = Math.min(PAD.y0, c.bd[1]); PAD.x1 = Math.max(PAD.x1, c.bd[2]); PAD.y1 = Math.max(PAD.y1, c.bd[3]); }
    for (const b of BULTOS) { PAD.x0 = Math.min(PAD.x0, b[0] - b[2]); PAD.y0 = Math.min(PAD.y0, b[1] - b[3]); PAD.x1 = Math.max(PAD.x1, b[0] + b[2]); PAD.y1 = Math.max(PAD.y1, b[1] + b[3]); }
  }
  return { COR, PAD, BULTOS, bultos, suelo, dominio, corte, init };
}
