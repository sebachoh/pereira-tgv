/* Los nudos de la malla vial. El mapa empaquetado viene simplificado: a las calles rectas se les quitaron los puntos intermedios y, con ellos,
   los nudos donde otra calle las cruza o desemboca. De los cruces de Pereira y Dosquebradas, unos 990 en aspa y 1 300 en T no tenían punto común: cada calle
   se dibujaba por su cuenta, el andén de una atravesaba la calzada de la otra, las líneas seguían de largo y no había losa ni cebras.
   Aquí se devuelven, antes de trazar nada:
   · la punta suelta que muere a menos de TT metros del eje de otra calle pasa a ser un punto de esa calle (es lo que se había simplificado:
     contrastado con OpenStreetMap, 1 281 de 1 303 puntas así son un nudo de verdad);
   · dos calles que se cortan sin puente ni túnel de por medio ganan un punto común (980 de 990 coinciden con un nudo de OpenStreetMap a menos de 2 m).
   Los puentes, los pasos deprimidos y las vías de distinto nivel no se tocan. */
const TT = 2.2, JUNTO = 1.3, GR = 60;

/* V: vías { p: [x, y…], libre: true si va a nivel, capa }. Cambia sus puntos en el sitio y devuelve cuántos nudos ha puesto */
export function soldar(V) {
  const grid = new Map(), grado = new Map(), cl = (x, y) => Math.round(x * 4) * 200000 + Math.round(y * 4), suma = (x, y, n) => { const k = cl(x, y), v = (grado.get(k) || 0) + n; grado.set(k, v); return v; };
  V.forEach((v, i) => { const p = v.p, n = p.length / 2; let ant = -1; v.i = i;
    for (let k = 0; k < n; k++) { suma(p[k * 2], p[k * 2 + 1], k === 0 || k === n - 1 ? 1 : 2);
      if (!k) continue; const ax = p[k * 2 - 2], ay = p[k * 2 - 1], bx = p[k * 2], by = p[k * 2 + 1], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 20));
      for (let q = 0; q <= m; q++) { const c = ((ax + (bx - ax) * q / m) / GR | 0) * 4096 + ((ay + (by - ay) * q / m) / GR | 0); if (c === ant) continue; ant = c; const L = grid.get(c); if (!L) grid.set(c, [i]); else if (L[L.length - 1] !== i) L.push(i); } } });
  const mete = (v, k, x, y) => { v.p.splice(k * 2, 0, x, y); suma(x, y, 2); }, tiene = (v, x, y) => { for (let k = 0; k < v.p.length; k += 2) if (v.p[k] === x && v.p[k + 1] === y) return true; return false; };
  /* hace pasar la vía v por (x, y), que cae sobre su tramo k-1 → k: con un punto nuevo, o llevando ahí el que ya tenía al lado si no es nudo de nadie más.
     Si al lado hay un nudo de otros, no se mueve: devuelve ese nudo para que sea el otro el que se acerque */
  const pasa = (v, k, x, y) => {
    const p = v.p, n = p.length / 2; let b = -1, bd = JUNTO; for (const q of [k - 1, k]) { const d = Math.hypot(p[q * 2] - x, p[q * 2 + 1] - y); if (d < bd) { bd = d; b = q; } }
    if (b < 0) { mete(v, k, x, y); return null; }
    const ox = p[b * 2], oy = p[b * 2 + 1]; if (b === 0 || b === n - 1 || grado.get(cl(ox, oy)) > 2) return [ox, oy];
    p[b * 2] = x; p[b * 2 + 1] = y; grado.set(cl(ox, oy), 0); suma(x, y, 2); return null;
  };
  let enT = 0, enX = 0;
  /* puntas sueltas */
  for (const v of V) for (const fin of [0, 1]) {
    const e = fin ? v.p.length / 2 - 1 : 0, x = v.p[e * 2], y = v.p[e * 2 + 1]; if (!v.libre || grado.get(cl(x, y)) !== 1) continue;
    let bd = TT, b = null, bk = 0; const gx = x / GR | 0, gy = y / GR | 0, vis = new Set();
    for (let i = gx - 1; i <= gx + 1; i++) for (let j = gy - 1; j <= gy + 1; j++) for (const q of grid.get(i * 4096 + j) || []) { const w = V[q]; if (w === v || !w.libre || w.capa !== v.capa || vis.has(q)) continue; vis.add(q);
      for (let k = 1; k < w.p.length / 2; k++) { const ax = w.p[k * 2 - 2], ay = w.p[k * 2 - 1], sx = w.p[k * 2] - ax, sy = w.p[k * 2 + 1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * sx + (y - ay) * sy) / (sx * sx + sy * sy || 1))), d = Math.hypot(ax + sx * t - x, ay + sy * t - y); if (d < bd) { bd = d; b = w; bk = k; } } }
    if (!b) continue; const o = pasa(b, bk, x, y); enT++; if (o) { grado.set(cl(x, y), 0); v.p[e * 2] = o[0]; v.p[e * 2 + 1] = o[1]; suma(o[0], o[1], 1); }
  }
  /* cruces en aspa */
  const corta = (A, B) => {
    const p = A.p, r = B.p;
    for (let i = 1; i < p.length / 2; i++) { const ax = p[i * 2 - 2], ay = p[i * 2 - 1], bx = p[i * 2], by = p[i * 2 + 1], x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by);
      for (let j = 1; j < r.length / 2; j++) { const cx = r[j * 2 - 2], cy = r[j * 2 - 1], dx = r[j * 2], dy = r[j * 2 + 1]; if (Math.max(cx, dx) < x0 || Math.min(cx, dx) > x1 || Math.max(cy, dy) < y0 || Math.min(cy, dy) > y1) continue;
        if ((ax === cx && ay === cy) || (ax === dx && ay === dy) || (bx === cx && by === cy) || (bx === dx && by === dy)) continue;
        const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, den = rx * sy - ry * sx; if (Math.abs(den) < 1e-6) continue; const t = ((cx - ax) * sy - (cy - ay) * sx) / den, u = ((cx - ax) * ry - (cy - ay) * rx) / den; if (t < 0 || t > 1 || u < 0 || u > 1) continue;
        const x = Math.round((ax + rx * t) * 4) / 4, y = Math.round((ay + ry * t) * 4) / 4, o = pasa(A, i, x, y);
        if (!o) { const o2 = pasa(B, j, x, y); if (o2 && !tiene(A, o2[0], o2[1])) { for (let k = 0; k < A.p.length / 2; k++) if (A.p[k * 2] === x && A.p[k * 2 + 1] === y) { A.p[k * 2] = o2[0]; A.p[k * 2 + 1] = o2[1]; grado.set(cl(x, y), 0); suma(o2[0], o2[1], 2); break; } } }
        else if (!tiene(B, o[0], o[1])) { const o2 = pasa(B, j, o[0], o[1]); if (o2) return false; }
        return true; } }
    return false;
  };
  const hecho = new Set();
  for (const L of grid.values()) for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const A = V[L[a]], B = V[L[b]], k = L[a] * 65536 + L[b]; if (!A.libre || !B.libre || A.capa !== B.capa || hecho.has(k)) continue; hecho.add(k); for (let q = 0; q < 8 && corta(A, B); q++) enX++; }
  return { enT, enX };
}
