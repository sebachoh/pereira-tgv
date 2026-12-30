/* Fachadas pintadas a mano: lo que comparten los módulos que rehacen cuadras enteras sobre fotos (avenida.js, encuentro.js).
   · utilidades sobre los edificios del mapa (su contorno, el muro que mira a un punto, corregir altura y color);
   · el pincel: dibuja en metros sobre un lienzo —vanos, vidrios, cortinas, rejas, letreros, grafitis— y, aparte, lo que se enciende de noche;
   · el atlas: reparte todas las fachadas de un módulo en un solo lienzo y devuelve la malla, un rectángulo por fachada. */
import * as THREE from 'three';
import { W } from '../world.js';

export const rnd = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const ringOf = b => { const n = W.bN[b], o = W.bOff[b] * 2, P = []; for (let k = 0; k < n; k++) P.push([W.V[o + k * 2], W.V[o + k * 2 + 1]]); let a = 0; for (let k = 0; k < n; k++) { const q = P[(k + 1) % n]; a += P[k][0] * q[1] - q[0] * P[k][1]; } return { P, ccw: a > 0 }; };
export const edgeNear = (b, mx, my) => { const P = ringOf(b).P; let bk = 0, bd = 1e9; for (let k = 0; k < P.length; k++) { const q = P[(k + 1) % P.length], d = Math.hypot((P[k][0] + q[0]) / 2 - mx, (P[k][1] + q[1]) / 2 - my); if (d < bd) { bd = d; bk = k; } } return bk; };

/* altura, color y clase de un edificio (0 = no tocar la altura); queda con cubierta plana */
export function fix(b, h, col, kind) {
  if (b < 0) return b; if (h) { W.bZ1[b] += h - W.bH[b]; W.bH[b] = h; } if (kind !== undefined) W.bKind[b] = kind; W.bRect[b] = 0;
  if (col) { W.bAttr[b] |= 16; W.bRGB[b * 3] = col[0]; W.bRGB[b * 3 + 1] = col[1]; W.bRGB[b * 3 + 2] = col[2]; } return b;
}
/* el edificio c se ensancha hasta pegarse al muro del a que mira al punto (mx, my): el mapa dejaba un solar entre los dos */
export function widen(c, a, mx, my) {
  if (c < 0 || a < 0) return; const A = ringOf(a).P, ke = edgeNear(a, mx, my), n = W.bN[c], o = W.bOff[c] * 2, V = W.V;
  for (const p of [A[ke], A[(ke + 1) % A.length]]) { let bk = -1, bd = 12; for (let k = 0; k < n; k++) { const d = Math.hypot(V[o + k * 2] - p[0], V[o + k * 2 + 1] - p[1]); if (d < bd) { bd = d; bk = k; } } if (bk >= 0) { V[o + bk * 2] = p[0]; V[o + bk * 2 + 1] = p[1]; } }
  let sx = 0, sy = 0, r = 0; for (let k = 0; k < n; k++) { sx += V[o + k * 2]; sy += V[o + k * 2 + 1]; } sx /= n; sy /= n; for (let k = 0; k < n; k++) r = Math.max(r, Math.hypot(V[o + k * 2] - sx, V[o + k * 2 + 1] - sy)); W.bCx[c] = sx; W.bCy[c] = sy; W.bR[c] = r;
}

/* ───────── pincel: todo en metros, x desde la izquierda del muro, y desde el andén hacia arriba ───────── */
export function pen(c, e, ppm, ax, ay, hp, below, seed) {
  const X = x => ax + x * ppm, Y = y => ay + hp - (y + below) * ppm, R = rnd(seed);
  const d = {
    R, ppm,
    f: (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(X(x), Y(y + h), w * ppm, h * ppm); },
    /* degradado: c0 arriba (o a la izquierda), c1 abajo (o a la derecha) */
    g: (x, y, w, h, c0, c1, hz) => { const gr = hz ? c.createLinearGradient(X(x), 0, X(x + w), 0) : c.createLinearGradient(0, Y(y + h), 0, Y(y)); gr.addColorStop(0, c0); gr.addColorStop(1, c1); c.fillStyle = gr; c.fillRect(X(x), Y(y + h), w * ppm, h * ppm); },
    lit: (x, y, w, h, col) => { e.fillStyle = col; e.fillRect(X(x) / 2, Y(y + h) / 2, w * ppm / 2, h * ppm / 2); },
    poly: (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])))); c.closePath(); c.fill(); },
    el: (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(X(x), Y(y), rx * ppm, ry * ppm, 0, 0, 6.2832); c.fill(); },
    clip: (x, y, w, h, fn) => { c.save(); c.beginPath(); c.rect(X(x), Y(y + h), w * ppm, h * ppm); c.clip(); fn(); c.restore(); },
    /* texto de alto hh (mayúsculas), centrado en (x, y); o.mw lo encoge a ese ancho; o.lit lo enciende de noche */
    t: (s, x, y, hh, col, o) => {
      o = o || {};
      for (const [cx, k, cl] of [[c, 1, col], [e, .5, o.lit]]) {
        if (!cl) continue; cx.save(); cx.font = `${o.it ? 'italic ' : ''}${o.wt || 'bold'} ${hh * ppm * 1.39 * k}px ${o.ff || 'Arial, Helvetica, sans-serif'}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = cl;
        cx.translate(X(x) * k, Y(y) * k); if (o.rot) cx.rotate(o.rot); const tw = cx.measureText(s).width, mw = (o.mw || 1e3) * ppm * k; if (tw > mw) cx.scale(mw / tw, 1); cx.fillText(s, 0, 0); cx.restore();
      }
    },
    /* motas de textura: k por metro cuadrado */
    n: (x, y, w, h, k, cols, s0, s1) => { for (let q = 0, m = k * w * h; q < m; q++) { c.fillStyle = cols[(R() * cols.length) | 0]; const s = (s0 + R() * (s1 - s0)) * ppm; c.fillRect(X(x + R() * w), Y(y + R() * h), s, s * (.4 + R() * .6)); } },
    /* vidrio: o.m separación de parales, o.tr alturas de travesaños, o.lit color de la luz de noche */
    gl: (x, y, w, h, o) => {
      o = o || {}; d.g(x, y, w, h, o.c0 || '#6e8798', o.c1 || '#1f2a33'); const mw = o.mw || .05, fr = o.fr || '#e8e8e4';
      d.clip(x, y, w, h, () => { c.fillStyle = 'rgba(255,255,255,.09)'; for (let q = x - h; q < x + w; q += (o.rf || 3.1)) { c.beginPath(); c.moveTo(X(q + h * .9), Y(y + h)); c.lineTo(X(q + h * .9 + .55), Y(y + h)); c.lineTo(X(q + .55), Y(y)); c.lineTo(X(q), Y(y)); c.fill(); } });
      if (o.m) for (let q = x + o.m; q < x + w - .08; q += o.m) d.f(q - mw / 2, y, mw, h, fr); if (o.tr) for (const ty of o.tr) d.f(x, y + ty, w, mw, fr);
      d.f(x, y + h - mw, w, mw, fr); d.f(x, y, w, mw, fr); d.f(x, y, mw, h, fr); d.f(x + w - mw, y, mw, h, fr); if (o.lit) d.lit(x, y, w, h, o.lit);
    },
    /* cortina enrollable */
    sh: (x, y, w, h, col) => { d.f(x, y, w, h, col); for (let q = 0; q < h; q += .11) { d.f(x, y + q, w, .03, 'rgba(0,0,0,.28)'); d.f(x, y + q + .03, w, .02, 'rgba(255,255,255,.12)'); } d.f(x, y + h - .06, w, .06, 'rgba(0,0,0,.4)'); },
    /* reja de barrotes */
    bars: (x, y, w, h, col, st) => { for (let q = x; q <= x + w + .001; q += st || .14) d.f(q - .02, y, .04, h, col); d.f(x, y, w, .05, col); d.f(x, y + h - .05, w, .05, col); d.f(x, y + h * .5, w, .04, col); },
    /* grafitis: manchas de color con borde */
    graf: (x, y, w, h, n) => {
      const PAL = ['#e8402c', '#2f7fd0', '#f2c230', '#3da35a', '#e6e6e6', '#9a4fc0', '#f08a24', '#30b8c0', '#e85a9a'];
      d.clip(x, y, w, h, () => { c.lineJoin = 'round';
        for (let q = 0; q < n; q++) { const cx0 = x + R() * w, cy0 = y + h * (.3 + R() * .4), sx = h * (.5 + R() * .7), sy = h * (.3 + R() * .3), m = 6 + ((R() * 5) | 0); c.beginPath(); for (let i = 0; i < m; i++) { const a = i / m * 6.2832, rr = .5 + R() * .7, px = X(cx0 + Math.cos(a) * sx * rr), py = Y(cy0 + Math.sin(a) * sy * rr); if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.closePath(); c.fillStyle = PAL[(R() * PAL.length) | 0]; c.fill(); c.lineWidth = Math.max(1.5, .07 * ppm); c.strokeStyle = R() < .7 ? '#16161a' : '#f4f4f4'; c.stroke(); } });
    },
    /* rayones de aerosol */
    scr: (x, y, w, h, n, col) => {
      d.clip(x, y, w, h, () => { c.lineWidth = Math.max(1, .05 * ppm); c.lineCap = 'round'; c.lineJoin = 'round';
        for (let q = 0; q < n; q++) { c.strokeStyle = col || (R() < .7 ? 'rgba(16,16,20,.85)' : 'rgba(240,240,240,.85)'); let px = x + R() * w * .85, py = y + h * (.2 + R() * .6); c.beginPath(); c.moveTo(X(px), Y(py)); for (let i = 0; i < 9; i++) { px += (R() - .2) * h * .45; py = y + h * (.1 + R() * .8); c.lineTo(X(px), Y(py)); } c.stroke(); } });
    },
  };
  return d;
}

/* Atlas de fachadas. Cada elemento de Q: p0 y p1 (pie del muro, de izquierda a derecha visto desde fuera), z0 (andén), z1 (coronación),
   paint(pincel, ancho, alto), below (metros pintados bajo el andén), w, h y, si acaso, k (factor de resolución).
   Un solo lienzo SW × SH para todas: se reparten por filas, de la más alta a la más baja; si no caben, se pintan algo más pequeñas. */
export function atlas(Q, SW, SH) { const G = atlasPorPartes(Q, SW, SH); let r; while (!(r = G.next()).done); return r.value; }
/* lo mismo, a trozos: cede el paso después de cada fachada, para pintar repartido en varios cuadros */
export function* atlasPorPartes(Q, SW, SH) {
  let scale = 1;
  const PAD = 6, ord = Q.filter(q => !q.como).sort((p, q) => q.h + q.below - p.h - p.below);
  for (let sc = 1; sc > .3; sc *= .94) { let x = PAD, y = PAD, sh = 0, ok = true;
    for (const q of ord) { q.ppm = Math.min(54, 2000 / q.w, 700 / (q.h + q.below)) * sc * (q.k || 1); q.wp = Math.max(8, Math.ceil(q.w * q.ppm)); q.hp = Math.max(8, Math.ceil((q.h + q.below) * q.ppm)); if (x + q.wp + PAD > SW) { x = PAD; y += sh + PAD; sh = 0; } q.ax = x; q.ay = y; x += q.wp + PAD; sh = Math.max(sh, q.hp); if (y + sh + PAD > SH) { ok = false; break; } }
    if (ok) { scale = sc; break; } }
  for (const q of Q) if (q.como) for (const k of ['ppm', 'wp', 'hp', 'ax', 'ay']) q[k] = q.como[k];   /* como: usa el dibujo de otra fachada igual */
  const cv = document.createElement('canvas'), ev = document.createElement('canvas'); cv.width = SW; cv.height = SH; ev.width = SW / 2; ev.height = SH / 2; const c = cv.getContext('2d'), e = ev.getContext('2d'); c.fillStyle = '#6a6a6a'; c.fillRect(0, 0, SW, SH); e.fillStyle = '#000'; e.fillRect(0, 0, SW / 2, SH / 2);
  if (scale === 1 && ord.some(q => q.ay === undefined)) console.error("atlas: no caben " + ord.filter(q => q.ay === undefined).length + " fachadas en " + SW + "x" + SH);
  for (let i = 0; i < Q.length; i++) { const q = Q[i]; if (q.como) continue;
    c.save(); c.beginPath(); c.rect(q.ax, q.ay, q.wp, q.hp); c.clip(); e.save(); e.beginPath(); e.rect(q.ax / 2, q.ay / 2, q.wp / 2, q.hp / 2); e.clip();
    q.paint(pen(c, e, q.ppm, q.ax, q.ay, q.hp, q.below, 1000 + i * 77), q.w, q.h); c.restore(); e.restore();
    /* el borde se repite hacia fuera, para que al alejarse no se cuele el color del vecino */
    c.drawImage(cv, q.ax, q.ay, 1, q.hp, q.ax - 3, q.ay, 3, q.hp); c.drawImage(cv, q.ax + q.wp - 1, q.ay, 1, q.hp, q.ax + q.wp, q.ay, 3, q.hp); c.drawImage(cv, q.ax - 3, q.ay, q.wp + 6, 1, q.ax - 3, q.ay - 3, q.wp + 6, 3); c.drawImage(cv, q.ax - 3, q.ay + q.hp - 1, q.wp + 6, 1, q.ax - 3, q.ay + q.hp, q.wp + 6, 3); yield;
  }
  /* de noche la luz no tapa lo pintado: se multiplica por el propio dibujo aclarado, y así se siguen viendo estantes, carros y parales */
  { const tv = document.createElement('canvas'); tv.width = SW / 2; tv.height = SH / 2; const t = tv.getContext('2d'); t.drawImage(cv, 0, 0, SW / 2, SH / 2); t.fillStyle = 'rgba(255,255,255,.42)'; t.fillRect(0, 0, SW / 2, SH / 2);
    e.globalCompositeOperation = 'multiply'; e.drawImage(tv, 0, 0); e.globalCompositeOperation = 'source-over'; }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; const em = new THREE.CanvasTexture(ev); em.colorSpace = THREE.SRGBColorSpace; em.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: .85, metalness: 0, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }); mat.userData.night = 1.7;
  /* 3. la malla: un rectángulo por fachada */
  const pos = [], nor = [], uv = [], idx = [];
  for (const q of Q) { const ex = q.p1[0] - q.p0[0], ey = q.p1[1] - q.p0[1], l = Math.hypot(ex, ey) || 1, nx = ey / l, ny = -ex / l, o = pos.length / 3, zb = q.z0 - q.below, u0 = q.ax / SW, u1 = (q.ax + q.wp) / SW, v0 = 1 - (q.ay + q.hp) / SH, v1 = 1 - q.ay / SH;
    const [d0, d1] = q.dz || [0, 0];   /* dz: muro que baja con la calle (calle19.js) */ pos.push(q.p0[0], zb + d0, -q.p0[1], q.p1[0], zb + d1, -q.p1[1], q.p1[0], q.z1 + d1, -q.p1[1], q.p0[0], q.z1 + d0, -q.p0[1]); for (let k = 0; k < 4; k++) nor.push(nx, 0, -ny); uv.push(u0, v0, u1, v0, u1, v1, u0, v1); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.name = 'fachadas';
  return { mesh, mat, canvas: cv, scale };
}
