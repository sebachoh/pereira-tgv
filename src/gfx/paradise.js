/* ───────── Discoteca Paradise (Dosquebradas) ─────────
   Paradise Centro de Eventos, calle 9 # 1-57, en la curva de la variante Turín-La Popa. El mapa no traía nada en ese costado: la vía cruzaba un
   potrero, y el relieve de radar la dejaba hasta 7 m por encima de su cota.

   · Planta, cotas de cubierta, cotas de la vía y lindero: IGAC 1:1.000 (construcción 18600 y vecinas). Fachadas y cerramiento: Street View de abril
     de 2024. Aviso, marquesina y salón: fotos públicas del lugar (2019 a 2026). Cubiertas y parqueadero: foto aérea.
   · Afuera: caja blanca con la rotonda del escenario al occidente, dos marquesinas grises (la de la entrada, sobre pilares en V), el aviso de
     letras cromadas con su palma, que de noche se recorta contra un halo blanco, y las palmas del frente.
   · Arriba: bóveda central; la mitad del escenario es el techo corredizo, de lámina translúcida, y de noche deja ver la luz de adentro.
   · Adentro (se entra por la puerta): pista, tarima con sus pantallas y cerchas, reservados, mesas y la barra del fondo.
   · Alrededor: parqueadero de gravilla sobre su barranca, murete de ladrillo con malla, portón, valla y los vecinos de la variante.

   El nombre va en letra dibujada aquí, parecida a la del aviso, no es el logotipo. Aproximado: el reparto del salón, los colores de las luces, los
   costados norte y occidental (no se ven desde la vía), los carros y las construcciones vecinas, que son volúmenes sencillos. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, dentro, dlinea, suelo } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';
import { kit, planta, rep, sm, ruido } from './plazasol.js';

export const PARA = { ready: false, group: null, tri: 0 };

/* ───────── ejes: u a lo largo del salón, de la rotonda (u = 0) a la barra; v hacia el norte (la vía queda en v negativo) ───────── */
const C0 = [1686.5, 4664.5], DU = [.976, .2178], DV = [-.2178, .976], NU = [-DU[0], -DU[1]], NV = [-DV[0], -DV[1]];
const P = (u, v) => [C0[0] + DU[0] * u + DV[0] * v, C0[1] + DU[1] * u + DV[1] * v], PL = Q => Q.map(q => P(q[0], q[1]));
const ZP = 1419.1, ZT = ZP + 4.7, RR = 12.6, BV = 8, LB = 40.7;   /* piso del salón, coronación de los muros, radio de la rotonda, media luz de la bóveda y fin del salón */
const tabla = (T, s) => { if (s <= T[0][0]) return T[0][1]; let k = 0; while (k < T.length - 2 && T[k + 1][0] < s) k++; return lerp(T[k][1], T[k + 1][1], clamp((s - T[k][0]) / (T[k + 1][0] - T[k][0]), 0, 1)); };

/* ───────── el suelo ─────────
   La variante sube de 1.409 m a 1.423 hacia el oriente (cotas del IGAC); el lote va a un nivel propio, sobre una barranca que se acaba en el portón. */
const VIA = [[1452, 4608], [1537, 4557], [1556, 4554], [1607, 4565], [1629, 4573], [1645, 4585], [1683, 4616], [1696, 4624], [1714, 4631], [1733, 4632], [1848, 4620], [1950, 4626]];
const ZV = [[1452, 6.4], [1482, 7.2], [1518, 8.9], [1556, 9.7], [1605, 10.6], [1640, 10.7], [1672, 11.3], [1690, 11.75], [1700, 12.4], [1711, 13.8], [1724, 15], [1733, 15.8], [1742, 17], [1753, 18], [1776, 20.1], [1798, 21.3], [1816, 22.2], [1836, 23], [1857, 23.4], [1890, 24.2]];
const ZL = [[1612, 16.2], [1640, 16.8], [1672, 18.5], [1700, 18.95], [1732, 18.95], [1760, 19.3], [1780, 20.8], [1798, 21.7], [1840, 23.2], [1880, 24]];
const DT = [[1600, 14], [1640, 12.5], [1700, 8.4], [1736, 8.2], [1752, 11], [1780, 9]];   /* a qué distancia del eje corona la barranca */
const ANDEN = 5.7;
function via(x, y) {   /* distancia al eje (positiva hacia el norte) y abscisa del pie */
  let b = 1e9, s = 1, fx = x; for (let k = 0; k < VIA.length - 1; k++) { const a = VIA[k], c = VIA[k + 1], dx = c[0] - a[0], dy = c[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1), px = a[0] + dx * t, py = a[1] + dy * t, d = Math.hypot(x - px, y - py); if (d < b) { b = d; fx = px; s = dx * (y - a[1]) - dy * (x - a[0]) >= 0 ? 1 : -1; } }
  return [b * s, fx];
}
/* la línea paralela al eje, d(x) metros al norte, entre dos abscisas */
function paralela(d, x0, x1, paso) { const L = [], nor = k => { const a = VIA[k], b = VIA[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  for (let x = x0; x < x1 + paso * .5; x += paso) { const q = Math.min(x, x1); let k = 0; while (k < VIA.length - 2 && VIA[k + 1][0] < q) k++; const a = VIA[k], b = VIA[k + 1], t = (q - a[0]) / (b[0] - a[0]), n0 = nor(k), n1 = t < .5 ? nor(Math.max(0, k - 1)) : nor(Math.min(VIA.length - 2, k + 1)), w = Math.abs(t - .5), nx = n0[0] * (1 - w) + n1[0] * w, ny = n0[1] * (1 - w) + n1[1] * w, l = Math.hypot(nx, ny), e = typeof d === 'function' ? d(q) : d; L.push([q + nx / l * e, a[1] + (b[1] - a[1]) * t + ny / l * e]); }
  return L; }
const corona = x => tabla(DT, x);
const BORDE = paralela(corona, 1650, 1752, 6), PIE = paralela(ANDEN, 1650, 1752, 6), PORTON = [[1752.7, 4641], [1759.4, 4641.6]];
const FONDO = [[1758.6, 4670], [1756.5, 4702.4], [1726.1, 4695.8], [1660.6, 4680.8], [1658.6, 4705.6], [1618.5, 4699.5], [1612.5, 4688], [1622.5, 4656], [1632.6, 4634]];
const LOTE = BORDE.concat(PORTON, FONDO), CUB = paralela(4.5, 1650, 1752, 6).concat([[1761, 4635.4]], [PORTON[1]], FONDO);
function meta(x, y, d, fx) {
  const zr = tabla(ZV, fx);
  if (d >= 0) return lerp(zr, tabla(ZL, x), clamp((d - ANDEN) / (corona(fx) - ANDEN), 0, 1));
  return lerp(zr, Math.min(zr, 11.3), sm((-d - 6.2) / 13));
}
function mezcla(x, y, d) { const kx = sm((x - 1486) / 74) * (1 - sm((x - 1800) / 76)); if (kx <= 0) return 0; let f = d >= 0 ? d - 14 : -d - 30; if (d > 14) f = dentro(x, y, LOTE) ? 0 : Math.min(f, dlinea(x, y, LOTE, true)); return kx * (1 - sm(f / 42)); }
const alto = (x, y, z) => { const [d, fx] = via(x, y); if (d > 150 || d < -74) return z; const k = mezcla(x, y, d); return k > 0 ? lerp(z, 1400 + meta(x, y, d, fx), k) : z; };
export function padParadise() {
  const pad = { x0: 1484, y0: 4480, x1: 1878, y1: 4752, calles: true, top: alto, cut: (x, y, z) => { const t = alto(x, y, z); if (!dentro(x, y, CUB)) return t; const [d, fx] = via(x, y), e = dlinea(x, y, CUB, true), c = corona(fx); let q = t - .5 * sm(e / 3); if (d < c + 2) { const zr = 1400 + tabla(ZV, fx), s = clamp((d - ANDEN) / (c + 2 - ANDEN), 0, 1); q = Math.min(q, zr - .8 + (t - zr + .3) * s * s); } return q; } };
  (W.pads = W.pads || []).push(pad); PARA.pad = pad;
}

/* ───────── antes de levantar la ciudad ───────── */
const VECINOS = { verde: [[1727.5, 4616.3], [1708.3, 4611.8], [1697.1, 4609.3], [1694.5, 4615.4], [1702.7, 4620.1], [1712.3, 4623.2], [1723.5, 4625], [1728.4, 4622.6], [1729.2, 4619.6]].reverse(),
  fonda: [[1689.5, 4597.4], [1691.8, 4592.4], [1725.2, 4592], [1724.7, 4600]], negra: [[1644, 4567.1], [1654.9, 4552.7], [1678.3, 4567.3], [1691, 4579.8], [1681.8, 4592.8], [1674.5, 4592.8]],
  asadero: [[1763, 4638.3], [1777, 4637.4], [1776.4, 4660], [1763.2, 4660]], asadero2: [[1778.4, 4637.8], [1791.6, 4637], [1790.6, 4661], [1777.6, 4660.6]],
  nave: [[1816.8, 4640], [1828.2, 4641], [1822.6, 4680], [1812.8, 4678.2]], galpon: [[1658.2, 4685], [1654.9, 4704.6], [1631.6, 4700.8], [1634, 4681.4]], galpon2: [[1623.7, 4671.3], [1639.8, 4673.8], [1638.2, 4682.2], [1621.9, 4680.4]] };
export function prepParadise() {
  if (!PARA.pad || !W.cellPT || !W.bHide) return;
  const m = new Mascara(1590, 4540, 1840, 4720, 2); m.poli(CUB, 1.5); for (const k in VECINOS) m.poli(VECINOS[k], 2); m.aplica();
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || dentro(x, y, CUB); }
  if (META.labels) META.labels.push(['Discoteca Paradise', 1706, 4668, 2]);
  /* palmas del frente y del costado del parqueadero; al borde occidental, el monte de la ladera */
  for (const [u, v, h] of [[10.4, -18.6, 5.6], [12.8, -18.2, 4.9], [19.6, -18.4, 6.6], [21.6, -19, 5], [-6.5, -15.6, 5.2], [-2.8, -16.8, 5.6], [44.6, -10.4, 6.4], [45.2, -8, 6.9]]) planta(P(u, v), h, 'real', PARA_ARB);
  for (const [x, y, h, e] of [[1616, 4703, 7, 'guadua'], [1609, 4679, 8, 'yarumo'], [1617, 4655, 6, 'matorral'], [1672, 4690, 6, 'guadua'], [1697, 4699, 5, 'platano'], [1741, 4707, 6, 'mango'], [1688, 4606, 5, 'platano'], [1734, 4611, 6.5, 'mango']]) planta([x, y], h, e, PARA_ARB);
}
const PARA_ARB = { arboles: 0 };

/* ───────── el nombre: letras de trazo ancho, abiertas, con la palma en lugar del cuerpo de la I. Caja de 0 a 8,1 de ancho y 1 de alto ───────── */
const LETRAS = [[0, 'P'], [1.06, 'A'], [2.12, 'R'], [3.18, 'A'], [4.24, 'D'], [5.5, 'I'], [6.1, 'S'], [7.16, 'E']], AN = 8.1;
function nombre(c, X, Y, col, g) {
  c.save(); c.strokeStyle = c.fillStyle = col; c.lineWidth = g; c.lineCap = 'butt'; c.lineJoin = 'miter';
  const T = (x, L) => { c.beginPath(); L.forEach((q, k) => { const px = X(x + q[0] * .9), py = Y(q[1]); if (q.length === 4) c.quadraticCurveTo(X(x + q[2] * .9), Y(q[3]), px, py); else k ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); };
  for (const [x, k] of LETRAS) {
    if (k === 'P') T(x, [[.07, 0], [.07, .5], [.75, .5], [.95, .72, .95, .5], [.75, .93, .95, .93], [0, .93]]);
    else if (k === 'A') T(x, [[.06, 0], [.06, .7], [.28, .93, .06, .93], [.93, .93], [.93, 0]]), T(x, [[.3, .42], [.93, .42]]);
    else if (k === 'R') T(x, [[.07, 0], [.07, .46], [.75, .46], [.95, .7, .95, .46], [.75, .93, .95, .93], [0, .93]]), T(x, [[.55, .46], [.95, 0]]);
    else if (k === 'D') T(x, [[.07, .62], [.07, .07], [.7, .07], [.95, .3, .95, .07], [.95, .7], [.7, .93, .95, .93], [0, .93]]);
    else if (k === 'S') T(x, [[1, .93], [.25, .93], [.07, .72, .07, .93], [.25, .5, .07, .5], [.75, .5], [.93, .28, .93, .5], [.75, .07, .93, .07], [0, .07]]);
    else if (k === 'E') T(x, [[1, .93], [.25, .93], [.07, .72, .07, .93], [.07, .28], [.25, .07, .07, .07], [1, .07]]), T(x, [[.1, .5], [.95, .5]]);
    else { /* la palma */
      c.beginPath(); c.moveTo(X(x - .12), Y(0)); c.quadraticCurveTo(X(x + .16), Y(.7), X(x + .1), Y(1.5)); c.lineTo(X(x + .24), Y(1.5)); c.quadraticCurveTo(X(x + .32), Y(.7), X(x + .22), Y(0)); c.fill();
      for (const [a, l] of [[.15, .85], [.75, .8], [1.45, .62], [2.2, .75], [2.95, .85], [-.5, .75], [3.65, .75]]) { const ox = x + .17, oy = 1.5, ex = ox + Math.cos(a) * l, ey = oy + Math.sin(a) * l * .8 - .12, mx = ox + Math.cos(a) * l * .5, my = oy + Math.sin(a) * l * .55 + .22, nx = -(ey - oy) * .16, ny = (ex - ox) * .16; c.beginPath(); c.moveTo(X(ox), Y(oy)); c.quadraticCurveTo(X(mx + nx), Y(my + ny), X(ex), Y(ey)); c.quadraticCurveTo(X(mx - nx), Y(my - ny - .06), X(ox), Y(oy)); c.fill(); } }
  }
  c.restore();
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(5571), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0 }, o || {})), mapa = (w, h, f, o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .88, metalness: 0, side: DS, map: rep(tex(w, h, f)) }, o || {}));
  M.blanco = mapa(256, 256, (c, w, h) => { c.fillStyle = '#e6e7e6'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 900, ['rgba(80,85,85,.035)', 'rgba(255,255,255,.1)'], 9); for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(70,76,72,' + (.015 + R() * .035) + ')'; c.fillRect(R() * w, 0, 2 + R() * 6, h * (.2 + R() * .5)); } });
  M.gris = mapa(256, 128, (c, w, h) => { c.fillStyle = '#5d6872'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 500, ['rgba(255,255,255,.04)', 'rgba(20,25,30,.05)'], 8); c.fillStyle = 'rgba(25,30,36,.4)'; c.fillRect(0, 0, 1.5, h); }, { roughness: .6 });
  M.sofito = liso(0xb9bdbf); M.osc = liso(0x17191c, { roughness: .6 }); M.metal = liso(0x2b2f33, { roughness: .5, metalness: .4 }); M.pilar = liso(0x6b757e, { roughness: .6 });
  M.lamina = mapa(256, 128, (c, w, h) => { c.fillStyle = '#e3e6e6'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x + 3, 0, 3, h); } ruido(R, c, w, h, 400, ['rgba(90,80,60,.05)'], 14); }, { roughness: .5, metalness: .2 });
  /* techo corredizo: teja translúcida gris, que de noche deja pasar la luz del salón */
  const trans = tex(256, 128, (c, w, h) => { c.fillStyle = '#aeb2b0'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x + 3, 0, 4, h); } ruido(R, c, w, h, 700, ['rgba(70,64,50,.08)', 'rgba(255,255,255,.06)'], 12); });
  M.trans = new THREE.MeshStandardMaterial({ map: rep(trans), emissiveMap: trans, emissive: 0xb02a78, emissiveIntensity: 0, roughness: .55, side: DS }); M.trans.userData.night = .55;
  M.ladr = mapa(256, 256, (c, w, h) => { c.fillStyle = '#8d8279'; c.fillRect(0, 0, w, h); const C = ['#a94f36', '#9d4730', '#b4583d', '#a3492f']; for (let j = 0; j < 12; j++) for (let i = -1; i < 4; i++) { c.fillStyle = C[(R() * 4) | 0]; c.fillRect((i + (j & 1) * .5) * 64 + 2, j * h / 12 + 2, 60, h / 12 - 4); } });
  const malla = tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#25282a'; c.lineWidth = 1.7; for (let k = -8; k < 16; k++) { c.beginPath(); c.moveTo(k * 16, 0); c.lineTo(k * 16 + h, h); c.moveTo(k * 16, h); c.lineTo(k * 16 + h, 0); c.stroke(); } }); malla.wrapS = malla.wrapT = THREE.RepeatWrapping;
  M.malla = new THREE.MeshStandardMaterial({ map: malla, transparent: true, depthWrite: false, side: DS, roughness: .7 });
  const piso = (w, h, f) => mapa(w, h, f, { roughness: .96, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3 });
  M.grava = piso(512, 512, (c, w, h) => { c.fillStyle = '#98938a'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 26000, ['rgba(60,56,50,.22)', 'rgba(225,220,208,.22)', 'rgba(140,122,96,.22)', 'rgba(105,105,102,.25)'], 4); for (let k = 0; k < 14; k++) { const x = R() * w, y = R() * h, r = 30 + R() * 70, gr = c.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, 'rgba(95,85,68,.16)'); gr.addColorStop(1, 'rgba(95,85,68,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, 2 * r, 2 * r); } });
  M.barro = piso(512, 512, (c, w, h) => { c.fillStyle = '#6b6242'; c.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { const x = R() * w, y = R() * h, r = 25 + R() * 60, gr = c.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, k % 3 ? 'rgba(74,104,44,.4)' : 'rgba(120,98,66,.4)'); gr.addColorStop(1, 'rgba(90,90,50,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, 2 * r, 2 * r); } c.lineWidth = 1.2; for (let k = 0; k < 16000; k++) { const x = R() * w, y = R() * h; c.strokeStyle = ['rgba(48,42,26,.35)', 'rgba(168,150,100,.3)', 'rgba(78,112,46,.45)', 'rgba(122,140,70,.3)'][k & 3]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + R() * 6 - 3, y - 3 - R() * 7); c.stroke(); } }); M.barro.side = DS;
  M.salon = mapa(256, 256, (c, w, h) => { c.fillStyle = '#55565a'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 5000, ['rgba(20,20,24,.09)', 'rgba(200,200,205,.04)'], 3); }, { roughness: .45 });
  M.azul = liso(0x1f2f6e, { side: DS }); M.rojo = liso(0x9c2333, { roughness: .6 }); M.cuero = liso(0xe5e2dc, { roughness: .55 }); M.madera = liso(0x5b3c26, { roughness: .6 }); M.crema = liso(0xd8c9a4, { side: DS });
  /* halo del aviso y charcos de color: solo suman luz, y solo de noche */
  const suma = (map, col, n) => { const m = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: col, emissiveMap: map, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); m.userData.night = n; return m; };
  M.halo = suma(tex(640, 340, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const s = w / 10.1, X = x => (x + 1) * s, Y = y => h - (y + 1.35) * s; c.filter = 'blur(13px)'; nombre(c, X, Y, '#ffffff', 46); c.fillRect(X(0), Y(-.35), X(AN) - X(0), 14); c.filter = 'blur(5px)'; nombre(c, X, Y, '#ffffff', 26); c.filter = 'none'; }), 0xe6eeff, 1.15);
  M.foco = suma(tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#7d7d7d'); g.addColorStop(1, '#000000'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), 0xffffff, .5); M.foco.vertexColors = false;
  M.focos = [[0xff2f8e, .6], [0x3a5cff, .7], [0xffa040, .5]].map(([k, n]) => { const m = M.foco.clone(); m.emissive = new THREE.Color(k); m.userData.night = n; return m; });
  return M;
}

/* ───────── calcas ───────── */
function calcas() {
  const A = new Lienzo(1024, 1536), s = 4.1 / AN;   /* metros por unidad de letra */
  const letrero = (k, cara) => A.add(k, 4.3, 1.65, 200, d => { const X = x => d.X(.1 + x * s), Y = y => d.Y(.32 + y * s), g = .115 * d.sx;
    let col = '#5a6067'; if (cara) { col = d.c.createLinearGradient(0, Y(1), 0, Y(0)); col.addColorStop(0, '#9aa3ab'); col.addColorStop(.45, '#4b535b'); col.addColorStop(.55, '#dfe4e8'); col.addColorStop(1, '#6d757d'); }
    nombre(d.c, X, Y, col, g); nombre(d.e, X, Y, '#0a0f1e', g); });
  letrero('par', true); letrero('parS', false);
  A.add('ceS', 4.1, .2, 200, d => { const tx = (c, col) => { c.fillStyle = col; c.fillRect(d.X(0), d.Y(.115), d.X(1.15), .03 * d.sy); c.fillRect(d.X(2.95), d.Y(.115), d.X(1.15), .03 * d.sy); c.font = '700 ' + Math.round(.19 * d.sy) + 'px ' + PALO; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('CENTRO DE EVENTOS', d.X(2.05), d.Y(.03), d.X(1.7)); }; tx(d.c, '#4a5158'); tx(d.e, '#0a0f1e'); });
  A.add('priv', 1.5, 2, 110, d => { d.r(0, 0, 1.5, 2, '#d9b51e'); d.luz(0, 0, 1.5, 2, '#3a2f06'); d.r(.04, 1.05, 1.42, .025, '#1d1a10'); d.texto('PARQUEADERO', .75, 1.55, .17, '#1d1a10', '700', PALO); d.texto('PRIVADO', .75, 1.22, .2, '#1d1a10', '700', PALO); d.texto('EXCLUSIVO', .75, .74, .16, '#1d1a10', '700', PALO); d.texto('CLIENTES', .75, .5, .16, '#1d1a10', '700', PALO); d.texto('PARADISE', .75, .22, .18, '#1d1a10', '700', PALO); });
  A.add('valla', 7.6, 3.4, 60, d => { d.grad(0, 0, 7.6, 3.4, '#262b45', '#7b2f63'); d.luz(0, 0, 7.6, 3.4, '#3c1c36'); const k = 5.2 / AN, X = x => d.X(1.2 + x * k), Y = y => d.Y(1.35 + y * k); nombre(d.c, X, Y, '#f2f3f6', .15 * d.sx); nombre(d.e, X, Y, '#c8ccd8', .15 * d.sx); d.texto('CENTRO DE EVENTOS', 3.8, .7, .36, '#f0d9e8', '700', PALO); });
  A.add('vent', 2, 1, 80, d => { d.r(0, 0, 2, 1, '#8b9398'); d.grad(.06, .06, 1.88, .88, '#1f262b', '#4b5960'); d.r(.98, .06, .04, .88, '#8b9398'); d.luz(.06, .06, 1.88, .88, '#5a3a55'); });
  A.add('taq', 1.3, 1, 90, d => { d.r(0, 0, 1.3, 1, '#20262a'); d.r(.06, .06, 1.18, .88, '#33525a'); d.luz(.06, .06, 1.18, .88, '#8fb6bd'); });
  A.add('bares', 1.1, 1.7, 90, d => { d.r(0, 0, 1.1, 1.7, '#e6e2d8'); d.r(.04, .04, 1.02, 1.62, '#59394a'); d.luz(.04, .04, 1.02, 1.62, '#2a1822'); d.texto('HOY', .55, 1.2, .24, '#f3d9a0', '700', PALO); d.texto('RUMBA', .55, .82, .24, '#f7f3ea', '700', PALO); d.texto('9 p. m.', .55, .4, .16, '#f7f3ea', '400', PALO); });
  return A;
}
/* lo que está encendido adentro a cualquier hora: pantallas, pista, aviso de la barra y botellas */
function luminosos() {
  const A = new Lienzo(1024, 512), R = rnd(77), dos = (d, f) => { f(d.c); f(d.e); };
  const olas = (d, C) => dos(d, c => { const w = d.X(d.Wm), h = d.Y(0), q = rnd(19); c.fillStyle = C[0]; c.fillRect(0, 0, w, h); for (let k = 0; k < 16; k++) { c.strokeStyle = C[1 + k % (C.length - 1)]; c.lineWidth = 5 + q() * 13; c.beginPath(); const y = h * (k + .5) / 16, a = 14 + q() * 24, f = q() * 6; for (let x = 0; x <= w; x += 8) { const yy = y + Math.sin(x / w * 7 + f) * a; x ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke(); } });
  A.add('p1', 5, 2.6, 80, d => { olas(d, ['#3a0a10', '#d8431f', '#f0902a', '#8e1c3c', '#f4c04a']); }); A.add('p2', 1.8, 2.6, 80, d => olas(d, ['#16082e', '#a0287e', '#4b2ea6', '#e04a8a']));
  A.add('barra', 5, 2, 90, d => dos(d, c => { c.fillStyle = '#1b2a66'; c.fillRect(0, 0, d.X(5), d.Y(0)); const k = 4 / AN; nombre(c, x => d.X(.5 + x * k), y => d.Y(.5 + y * k), '#eef2ff', .12 * d.sx); }));
  A.add('bot', 4, 1.2, 90, d => { d.r(0, 0, 4, 1.2, '#2a211c'); d.luz(0, 0, 4, 1.2, '#33261a'); for (const y of [.05, .62]) { for (let x = .06; x < 3.9; x += .1 + R() * .04) { const h = .26 + R() * .18, k = ['#7a4a1c', '#2f6b3c', '#c9a14a', '#b9c7cc', '#8c2f2a'][(R() * 5) | 0]; d.r(x, y, .07, h, k); d.luz(x, y, .07, h, k); } d.r(0, y - .04, 4, .04, '#d9c39a'); d.luz(0, y - .04, 4, .04, '#d9c39a'); } });
  A.add('pista', 4, 4, 60, d => { const K = ['#5a1846', '#2a1f63', '#7a1f2e', '#3a1a5c', '#19305e']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = K[(i * 3 + j * 2) % 5]; d.r(i, j, 1, 1, '#1a1a1f'); d.r(i + .03, j + .03, .94, .94, k); d.luz(i + .03, j + .03, .94, .94, k); } });
  return A;
}

/* ───────── la obra ───────── */
export function buildParadise() {
  if (!PARA.pad) return;
  const O = new Obra('discoteca-paradise'), T = O.T, SL = O.S, R = rnd(9041), M = materiales(), A = calcas(), L = luminosos(), cal = A.mat(.9), lum = L.mat(.9), K = kit(O), { p3, rotulo, valla, charcos } = K;
  delete lum.userData.night; lum.emissiveIntensity = .85; TRK.nightMats = (TRK.nightMats || []).concat([cal, M.trans, M.halo, ...M.focos]);
  const Bc = O.buf(cal, false), Bl = O.buf(lum, false), LUCES = [], zs = p => suelo(p[0], p[1]), Z = h => ZP + h, zf = ZP - 1.3;
  const cara = (m, u0, v0, u1, v1, z0, z1, t) => K.pano(O.buf(m), P(u0, v0), P(u1, v1), z0, z1, z1, t || 4);
  const cubo = (m, u0, v0, u1, v1, z0, h, s) => box(O.parts, P((u0 + u1) / 2, (v0 + v1) / 2), z0, Math.abs(u1 - u0), Math.abs(v1 - v0), h, DU, m, s);
  const eje = { uv: (x, y) => { const a = x - C0[0], b = y - C0[1]; return [a * DU[0] + b * DU[1], a * DV[0] + b * DV[1]]; } };
  const tapa = (Q, z, m, t, H) => O.tapa(PL(Q), H ? [PL(H)] : null, z, m, t || 4, eje);

  /* ── 1. suelos: gravilla, barranca y rampa del portón ── */
  O.losa(paralela(x => corona(x) + .4, 1650, 1752, 6).concat(PORTON, FONDO), null, .05, M.grava, 5, null, 5);
  { const B = O.buf(M.barro, false, 2); for (let k = 0; k < PIE.length - 1; k++) { const n = 3, a = PIE[k], b = PIE[k + 1], c = BORDE[k + 1], d = BORDE[k], z = p => suelo(p[0], p[1]), mx = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let j = 0; j < n; j++) { const q = (p0, p1, t) => { const g = mx(p0, p1, t), bulto = t > 0 && t < 1 ? .12 + .16 * Math.sin(g[0] * 1.7 + t * 5) : 0; return p3(g, lerp(z(p0), z(p1) + .06, Math.pow(t, .75)) + bulto + (t ? 0 : .04)); }, s = k * 6 / 5, r = t => t * 1.1; B.quad(q(a, d, j / n), q(b, c, j / n), q(b, c, (j + 1) / n), q(a, d, (j + 1) / n), [s, r(j / n), s + 1.2, r(j / n), s + 1.2, r((j + 1) / n), s, r((j + 1) / n)]); } } }
  O.losa([PIE[PIE.length - 1], [1761, 4635.4], PORTON[1], PORTON[0], BORDE[BORDE.length - 1]], null, .05, M.grava, 5, null, 2);
  /* murete de ladrillo con malla, desde el occidente hasta el portón, y malla sola por el fondo y el oriente */
  { const cerca = (Q, muro) => { if (muro) valla(O.buf(M.ladr), Q, .45, 1, zs, .16); valla(O.buf(M.malla, false), Q, muro ? 2.3 : 2, 1, p => zs(p) + (muro ? .42 : 0)); for (let k = 0; k < Q.length - 1; k++) { const a = Q[k], b = Q[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 3)); for (let j = 0; j < n; j++) { const p = K.mix(a, b, j / n), q = K.mix(a, b, (j + 1) / n), h = muro ? 2.75 : 2.05; cyl(O.parts, p, zs(p) - .2, .035, .035, h + .2, M.metal, 6, false); beam(O.parts, p3(p, zs(p) + h - .03), p3(q, zs(q) + h - .03), .05, .05, M.metal, false); } } };
    const S = BORDE.slice(); S[S.length - 1] = PORTON[0]; cerca(S, true); cerca([PORTON[1], FONDO[0], FONDO[1], FONDO[2], FONDO[3]]); }
  /* portón de dos hojas de malla, abierto hacia adentro */
  { for (const p of PORTON) box(O.parts, p, zs(p) - .4, .22, .22, 4.8, DU, M.osc); const dirs = [[-.35, .94], [.02, 1]]; PORTON.forEach((p, i) => { const e = [p[0] + dirs[i][0] * 3.2, p[1] + dirs[i][1] * 3.2], z = zs(p) + .12; valla(O.buf(M.malla, false), [p, e], 1.75, 1, () => z); for (const h of [0, .85, 1.72]) beam(O.parts, p3(p, z + h), p3(e, z + h), .05, .05, M.osc, false); beam(O.parts, p3(e, z), p3(e, z + 1.75), .05, .05, M.osc, false); if (i) for (const s of [-1, 1]) rotulo(Bc, A, 'priv', [(p[0] + e[0]) / 2 - .06 * -s, (p[1] + e[1]) / 2], [s, 0], 1.35, 1.6, z + .08); }); }

  /* ── 2. la caja blanca ── */
  const ARCO = []; for (let k = 0; k <= 24; k++) { const a = lerp(Math.PI * 1.5, Math.PI * .56, k / 24); ARCO.push([Math.cos(a) * RR, Math.sin(a) * RR]); }   /* de sur a norte por el occidente */
  { const h = ZT; const m = M.blanco, w = (a, b, c, d, z0, z1) => cara(m, a, b, c, d, z0 === undefined ? zf : z0, z1 || h);
    for (let k = 0; k < 24; k++) w(ARCO[k + 1][0], ARCO[k + 1][1], ARCO[k][0], ARCO[k][1]);
    const nx = ARCO[24]; w(-2, 15.9, nx[0], nx[1]);
    w(0, -RR, .6, -RR); w(.6, -RR, 2.2, -RR); w(2.2, -RR, 6.6, -RR, Z(2.45)); w(6.6, -RR, 8.5, -RR); w(8.5, -RR, 8.5, -15.5); w(8.5, -15.5, 23, -15.5); w(23, -15.5, 23, -17.4); w(23, -17.4, 30.6, -17.4);   /* frente y paño del aviso */
    w(30.6, -17.4, 30.6, -14.6); w(30.6, -14.6, 35, -14.6, Z(2.5)); w(35, -14.6, 35, -13.8); w(35, -13.8, 40.8, -13.8);
    w(40.8, -13.8, 40.8, -4.4); w(40.8, -4.4, 43.8, -4.4); w(43.8, -4.4, 43.8, 4.9); w(43.8, 4.9, 40.7, 4.9); w(40.7, 4.9, 40.7, 12.65); w(40.7, 12.65, 35.5, 15.9); w(35.5, 15.9, -2, 15.9);
    cubo(M.blanco, 35, -16.9, 35.3, -14, zf, Z(3) - zf);   /* el muro que separa la puerta del pórtico de carros */
    /* techos planos de los costados, un poco por debajo del antepecho, y anillo de la rotonda */
    const zr = ZT - .4, An = []; for (let k = 0; k <= 12; k++) { const a = lerp(Math.PI * 1.5, Math.PI * .5, k / 12); An.push([Math.cos(a) * BV, Math.sin(a) * BV]); }
    for (let k = 0; k < 24; k++) { const a0 = lerp(Math.PI * 1.5, Math.PI * .56, k / 24), a1 = lerp(Math.PI * 1.5, Math.PI * .56, (k + 1) / 24), q = (r, a) => [Math.cos(a) * r, Math.sin(a) * r]; tapa([q(BV, a0), q(RR, a0), q(RR, a1), q(BV, a1)], zr, M.lamina, 2.4); }
    { const q = ARCO[24], a = Math.PI * .56; tapa([[0, BV], [LB, BV], [LB, 12.65], [35.5, 15.9], [-2, 15.9], [q[0], q[1]], [Math.cos(a) * BV, Math.sin(a) * BV]], zr, M.lamina, 2.4); }
    tapa([[0, -BV], [0, -RR], [8.5, -RR], [8.5, -15.5], [23, -15.5], [23, -17.4], [30.6, -17.4], [30.6, -14.6], [35, -14.6], [35, -13.8], [40.8, -13.8], [LB, -BV]], zr, M.lamina, 2.4); tapa([[40.7, -4.4], [43.8, -4.4], [43.8, 4.9], [40.7, 4.9]], zr, M.lamina, 2.4);
    /* piso del salón y sus zócalos */
    tapa(ARCO.concat([[-2, 15.9], [35.5, 15.9], [LB, 12.65], [LB, 4.9], [43.8, 4.9], [43.8, -4.4], [40.8, -4.4], [40.8, -13.8], [35, -13.8], [35, -17], [30.6, -17], [30.6, -17.4], [23, -17.4], [23, -15.5], [8.5, -15.5], [8.5, -RR]]), ZP, M.salon, 4); }

  /* ── 3. bóveda: media cúpula sobre la tarima, techo corredizo y tramo fijo, con sus arcos ── */
  { const zr = ZT - .45, H = 2.95, n = 12, arco = (r, h, a) => [Math.cos(a) * r, zr + Math.sin(a) * h], tramo = (m, u0, u1, r, h) => { const B = O.buf(m); for (let k = 0; k < n; k++) { const a = arco(r, h, Math.PI * (k + 1) / n), b = arco(r, h, Math.PI * k / n), s0 = k * 1.9 / 2.4, s1 = s0 + .8; B.quad(p3(P(u0, b[0]), b[1]), p3(P(u1, b[0]), b[1]), p3(P(u1, a[0]), a[1]), p3(P(u0, a[0]), a[1]), [u0 / 2.4, s0, u1 / 2.4, s0, u1 / 2.4, s1, u0 / 2.4, s1]); } };
    tramo(M.trans, 0, 21.5, BV - .25, H - .2); tramo(M.lamina, 21, LB, BV, H);
    /* la cúpula: gajos planos, como la del escenario */
    { const B = O.buf(M.lamina), q = (i, j) => { const a = lerp(Math.PI * .5, Math.PI * 1.5, i / 10), b = Math.PI * .5 * j / 4, r = BV * Math.cos(b); return p3(P(Math.cos(a) * r, Math.sin(a) * r), zr + Math.sin(b) * H); }; for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) { const U = [i, j, i + 1, j, i + 1, j + 1, i, j + 1].map(x => x * .9); if (j === 3) B.tri(q(i, 3), q(i + 1, 3), q(0, 4), U); else B.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), U); }
      for (let i = 0; i <= 10; i++) for (let j = 0; j < 4; j++) { const d = p => [p[0], p[1], p[2] - .1]; beam(O.parts, d(q(i, j)), d(q(i, j + 1)), .07, .07, M.metal, false); } }
    for (let u = 0; u <= LB; u += 5.08) { const r = BV - .4, h = H - .35; for (let k = 0; k < n; k++) { const a = arco(r, h, Math.PI * k / n), b = arco(r, h, Math.PI * (k + 1) / n); beam(O.parts, p3(P(u, a[0]), a[1]), p3(P(u, b[0]), b[1]), .1, .12, M.metal, false); } for (const s of [-1, 1]) if (!(s < 0 && u > 29 && u < 36)) cyl(O.parts, P(u, s * (BV + .1)), ZP, .1, .1, zr - ZP, M.metal, 8, false); }
    /* tímpano del oriente, sobre el muro del bar, y las vigas de borde */
    { const B = O.buf(M.blanco); for (let k = 0; k < n; k++) { const a = arco(BV, H, Math.PI * k / n), b = arco(BV, H, Math.PI * (k + 1) / n); B.quad(p3(P(LB, b[0]), zr), p3(P(LB, a[0]), zr), p3(P(LB, a[0]), a[1]), p3(P(LB, b[0]), b[1]), [b[0] / 4, 0, a[0] / 4, 0, a[0] / 4, .6, b[0] / 4, .6]); } }
    for (const s of [-1, 1]) cubo(M.blanco, 0, s * BV - .12, LB, s * BV + .12, zr - .35, .55, false); }

  /* ── 4. marquesinas, puerta, aviso y ventanas ── */
  { const mar = (u0, v0, u1, v1, z0, z1) => { cara(M.gris, u0, v0, u1, v0, z0, z1, 3); cara(M.gris, u1, v0, u1, v1, z0, z1, 3); cara(M.gris, u1, v1, u0, v1, z0, z1, 3); cara(M.gris, u0, v1, u0, v0, z0, z1, 3); tapa([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], z1 - .12, T.losa, 6); tapa([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], z0, M.sofito, 4); };
    mar(28.4, -20.3, 44, -13.6, Z(2.75), Z(3.75)); mar(.2, -18.2, 8.7, -12.5, Z(2.5), Z(3.35));
    const uve = (u, v, h) => { for (const s of [-1, 1]) { const a = P(u + .15 * s, v), b = P(u + 1.25 * s, v); beam(O.parts, p3(a, ZP - .6), p3(b, Z(h) + .05), .3, .34, M.pilar); } };
    uve(42.3, -19.8, 2.75); uve(42.3, -14.4, 2.75); uve(1.7, -17.7, 2.5); uve(7.2, -17.7, 2.5);
    O.losa(PL([[30.6, -20.2], [44, -20.2], [44, -13.9], [35.4, -13.9], [35.4, -17], [30.6, -17]]), null, .1, SL.con, 3, null, 3); O.losa(PL([[.2, -18], [8.6, -18], [8.6, -12.7], [.2, -12.7]]), null, .1, SL.con, 3, null, 3);
    { const B = O.buf(O.M.hormigon); B.wall(P(9, -16.7), P(22.8, -16.7), Z(.02), Z(.02), zf, zf, .12, 2); B.wall(P(22.4, -18.5), P(30.4, -18.5), Z(.02), Z(.02), zf, zf, .12, 2); }
    O.losa(PL([[9, -16.7], [22.9, -16.7], [22.9, -15.6], [9, -15.6]]), null, .08, M.barro, 3); O.losa(PL([[22.4, -18.4], [30.4, -18.4], [30.4, -17.5], [22.4, -17.5]]), null, .08, M.barro, 3);
    /* hojas negras abiertas y marcos */
    for (const [u, h, v] of [[30.7, 2.5, -14.6], [34.9, 2.5, -14.6], [2.3, 2.45, -RR], [6.5, 2.45, -RR]]) { cubo(M.osc, u - .05, v, u + .05, v + 2, ZP + .02, h - .05); }
    cubo(M.osc, 30.6, -14.7, 35, -14.5, Z(2.42), .16); cubo(M.osc, 2.2, -RR - .1, 6.6, -RR + .1, Z(2.37), .16);
    for (const [u, v] of [[31.8, -17.6], [33.8, -17.6], [37, -17], [39.8, -17], [2.8, -15.4], [6, -15.4]]) cubo(O.M.luz, u - .16, v - .16, u + .16, v + .16, Z(v < -15.5 || u > 9 ? 2.7 : 2.45), .05, false);
    LUCES.push([...P(33, -19), ZP - .15, 7], [...P(39.5, -17.5), ZP - .15, 6], [...P(4.4, -17), ZP - .15, 6], [...P(27, -20), ZP - .15, 6]);
    /* aviso: letras en relieve separadas del muro y su halo */
    const uc = 27.35, n = NV, rot = (k, u, v, e, an, al, z0) => { const p = P(u, v); rotulo(Bc, A, k, [p[0] + n[0] * e, p[1] + n[1] * e], n, an, al, z0); };
    for (let i = 0; i < 5; i++) rot(i < 4 ? 'parS' : 'par', uc, -17.4, .07 + i * .022, 4.3, 1.65, Z(1.62)); rot('ceS', uc, -17.4, .1, 4.1, .2, Z(1.62));
    { const B = O.buf(M.halo, false, 8), s = 4.1 / AN, an = 10.1 * s, al = an * 340 / 640, q = P(uc - .05, -17.44), a = [q[0] - DU[0] * an / 2, q[1] - DU[1] * an / 2], b = [q[0] + DU[0] * an / 2, q[1] + DU[1] * an / 2], z0 = Z(1.62) + .32 - 1.35 * s; B.quad(p3(a, z0), p3(b, z0), p3(b, z0 + al), p3(a, z0 + al)); }
    rot('taq', 37.6, -13.8, .04, 1.3, 1, Z(1.1)); rot('bares', 40, -13.8, .04, 1.1, 1.7, Z(.5)); for (const u of [10.6, 14, 17.4]) rot('vent', u, -15.5, .04, 2, .75, Z(3.2));
    /* oriente: rendija y puerta de carga */
    { const q = (k, v, an, al, z0) => rotulo(Bc, A, k, P(k === 'vent' ? 43.84 : 40.84, v), DU, an, al, z0); q('vent', 2.4, 1.6, .7, Z(3)); cubo(M.osc, 40.78, -9.2, 40.86, -8.95, Z(.8), 2.6); cubo(M.metal, 43.78, -3.4, 43.86, -.4, zf, Z(2.7) - zf); }
    cubo(M.metal, 14, 15.88, 17, 15.96, zf, Z(2.6) - zf); cubo(M.metal, 28, 15.88, 29.2, 15.96, zf, Z(2.2) - zf);
    for (const [u, v] of [[16, 11.5], [27, -11.5], [30, 11.5]]) { cubo(O.M.poste, u - .8, v - .6, u + .8, v + .6, ZT - .4, 1.1); } }

  /* ── 5. el salón ── */
  { const lona = (k, u, v, nr, an, al, z0) => rotulo(Bl, L, k, P(u, v), nr, an, al, z0);
    /* tarima, pantallas, cabina y cerchas */
    tapa([[-9, -5.5], [-1, -6.6], [-1, 6.6], [-9, 5.5]], Z(1), M.osc, 4); cara(M.osc, -1, -6.6, -1, 6.6, ZP, Z(1)); cara(M.osc, -9, -5.5, -1, -6.6, ZP, Z(1)); cara(M.osc, -1, 6.6, -9, 5.5, ZP, Z(1)); for (let j = 0; j < 3; j++) cubo(M.metal, -1 + j * .32, 4.8, -1 + (j + 1) * .32, 6.2, ZP, 1 - (j + 1) * .25);
    cubo(M.osc, -8.3, -2.7, -8.12, 2.7, Z(1.3), 2.85); lona('p1', -8.08, 0, DU, 5, 2.6, Z(1.42)); for (const s of [-1, 1]) { cubo(M.osc, -6.1, s * 4.7 - .98, -5.95, s * 4.7 + .98, Z(1.15), 2.85); lona('p2', -5.9, s * 4.7, DU, 1.8, 2.6, Z(1.28)); }
    cubo(M.osc, -5.2, -1.4, -4.4, 1.4, Z(1), 1.05); cubo(M.metal, -5.1, -1.2, -4.5, 1.2, Z(2.05), .1);
    const cercha = (a, b) => { const A3 = new THREE.Vector3(...a), B3 = new THREE.Vector3(...b), n = Math.round(A3.distanceTo(B3) / .55), ver = Math.abs(a[2] - b[2]) > 1, o = ver ? [[.15, .15, 0], [-.15, .15, 0], [-.15, -.15, 0], [.15, -.15, 0]] : [[.15, 0, .15], [-.15, 0, .15], [-.15, 0, -.15], [.15, 0, -.15]], pt = (k, t) => [lerp(a[0], b[0], t) + o[k][0], lerp(a[1], b[1], t) + o[k][1], lerp(a[2], b[2], t) + o[k][2]]; for (let k = 0; k < 4; k++) beam(O.parts, pt(k, 0), pt(k, 1), .045, .045, O.M.poste, false); for (let j = 0; j < n; j++) for (const k of [0, 2]) beam(O.parts, pt(k, j / n), pt((k + 1) % 4, (j + 1) / n), .025, .025, O.M.poste, false); };
    for (const s of [-1, 1]) { cercha(p3(P(-.4, s * 7), ZP), p3(P(-.4, s * 7), Z(4.6))); cubo(M.osc, .1, s * 6.4 - .4, .8, s * 6.4 + .4, Z(2.3), 2); } cercha(p3(P(-.4, -7), Z(4.7)), p3(P(-.4, 7), Z(4.7))); cercha(p3(P(6, -6.8), Z(5)), p3(P(6, 6.8), Z(5)));
    for (const u of [-.4, 6]) for (let v = -5; v < 5.1; v += 2) { cubo(M.osc, u - .13, v - .13, u + .13, v + .13, Z(u < 0 ? 4.1 : 4.4), .34, false); }
    /* pista, reservados, mesas altas y barra */
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const u = 1.5 + i * 4, v = -6 + j * 4; Bl.quad(p3(P(u, v), Z(.03)), p3(P(u + 4, v), Z(.03)), p3(P(u + 4, v + 4), Z(.03)), p3(P(u, v + 4), Z(.03)), L.uv('pista')); }
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const u = 10.4 + k * 4.4, v = s * 11.6; if (s < 0 && u > 22) continue; cubo(M.cuero, u, v + s * 1.2, u + 3.4, v + s * 1.9, ZP, .95); cubo(M.cuero, u, v + s * .6, u + 3.4, v + s * 1.2, ZP, .45); cubo(M.rojo, u - .3, v - s * 1.7, u - .15, v + s * 1.9, ZP, 1.05); cubo(M.osc, u + 1, v - s * .6, u + 2.4, v - s * .05, ZP + .42, .06); cubo(M.metal, u + 1.6, v - s * .4, u + 1.8, v - s * .25, ZP, .42); }
    for (const [u, v] of [[16.5, -4.5], [16.5, 0], [16.5, 4.5], [20.5, -5.5], [20.5, -1.8], [20.5, 2], [20.5, 5.6], [24.8, -3.6], [24.8, .2], [24.8, 4], [28.8, 2], [28.8, 5.8]]) { cyl(O.parts, P(u, v), ZP, .05, .05, 1.05, M.metal, 8, false); cyl(O.parts, P(u, v), Z(1.05), .38, .38, .05, M.osc, 14, false); for (const [a, b] of [[.75, 0], [-.75, 0], [0, .75], [0, -.75]]) { cubo(M.osc, u + a - .17, v + b - .17, u + a + .17, v + b + .17, Z(.72), .06, false); cubo(M.metal, u + a - .035, v + b - .035, u + a + .035, v + b + .035, ZP, .72, false); } }
    cubo(M.madera, 36, -5.8, 36.7, 5.8, ZP, 1.1); cubo(M.osc, 35.85, -6, 36.85, 6, Z(1.1), .07); for (let v = -5; v < 5.2; v += 1) { cubo(M.cuero, 35, v - .17, 35.34, v + .17, Z(.75), .07, false); cubo(M.metal, 35.1, v - .07, 35.24, v + .07, ZP, .75, false); }
    cara(M.azul, 39.8, BV, 39.8, -BV, ZP, ZT - .4); cara(M.azul, 39.8, -BV, LB, -BV, ZP, ZT - .4); cara(M.azul, LB, BV, 39.8, BV, ZP, ZT - .4); lona('barra', 39.74, 0, NU, 4.6, 1.84, Z(2.45)); for (const v of [-2.6, 2.6]) lona('bot', 39.7, v, NU, 4, 1.2, Z(.95)); }

  /* luces de la rumba: manchas de color en el piso y en los muros, solo de noche */
  { const F = M.focos.map(m => O.buf(m, false, 8)), piso = (k, u, v, r) => F[k].quad(p3(P(u - r, v - r), Z(.06)), p3(P(u + r, v - r), Z(.06)), p3(P(u + r, v + r), Z(.06)), p3(P(u - r, v + r), Z(.06))), muro = (k, u, v, w, s) => { const a = P(u + w * s, v), b = P(u - w * s, v); F[k].quad(p3(a, Z(.1)), p3(b, Z(.1)), p3(b, Z(4.2)), p3(a, Z(4.2))); };
    [[0, 3, -3, 6], [1, 6, 4, 6], [0, 12, 3, 6], [2, 11, -5, 5], [1, 18, -4, 6], [0, 20, 4, 6], [2, 26, 0, 6], [1, 30, 6, 5], [2, 32.5, -10, 5], [0, 30, -5, 5], [2, 33.5, 1, 5], [1, 5, -10, 4]].forEach(q => piso(...q)); [1, 0, 2, 0, 1].forEach((k, i) => muro(k, 2 + i * 7.4, 15.75, 3.6, 1)); [0, 1].forEach((k, i) => muro(k, 12 + i * 7, -15.35, 3.4, -1)); }

  /* reflectores cálidos sobre el muro del frente */
  { const B = O.buf(M.focos[2], false, 8), w = (u, v, r) => { const a = P(u - r, v), b = P(u + r, v); B.quad(p3(a, Z(-1.6)), p3(b, Z(-1.6)), p3(b, Z(4.6)), p3(a, Z(4.6))); }; for (const u of [11.6, 15.8, 20]) w(u, -15.56, 3); w(26, -17.45, 3); }
  /* postes de concreto y cables de la variante */
  { const Q = [1652, 1678, 1704, 1731, 1762].map(x => paralela(5.1, x, x, 1)[0]), hp = 9.2; Q.forEach((p, i) => { const z = zs(p); cyl(O.parts, p, z - .4, .17, .11, hp + .4, O.M.hormigon, 9); const q = Q[Math.min(i + 1, Q.length - 1)], o = Q[Math.max(i - 1, 0)], l = Math.hypot(q[0] - o[0], q[1] - o[1]), d = [(q[0] - o[0]) / l, (q[1] - o[1]) / l]; box(O.parts, p, z + hp - .5, .1, 1.8, .1, d, M.metal, false); if (i % 2) cyl(O.parts, [p[0] - d[1] * .4, p[1] + d[0] * .4], z + 7, .26, .26, .9, O.M.poste, 10, false); if (i < Q.length - 1) for (const [s, h] of [[-.8, 8.8], [0, 8.8], [.8, 8.8], [.12, 6.9], [.12, 6.5]]) { const zq = zs(q), n = [-d[1] * s, d[0] * s]; let a = null; for (let k = 0; k <= 7; k++) { const t = k / 7, b = [lerp(p[0], q[0], t) + n[0], lerp(p[1], q[1], t) + n[1], lerp(z, zq, t) + h - 2.4 * t * (1 - t)]; if (a) beam(O.parts, a, b, .03, .03, M.osc, false); a = b; } } }); }

  /* ── 6. carros, valla y los vecinos de la variante ── */
  { const c = (p, d) => O.carro(p, d, 0, zs(p) + .06); [4650, 4653, 4659, 4662, 4668.2, 4671.2, 4677.4, 4683.4, 4686.4].forEach((y, i) => c([1754.6 - (y > 4690 ? 1 : 0), y], i % 3 ? NU : DU)); [1741, 1747.2, 1735].forEach(x => c([x, 4692.4], NV)); c(P(46.6, 0), DV); for (const x of [1668, 1671, 1677, 1683]) c([x, 4637], [-.45, .893]); c(P(12.5, -27.5), DU);
    const p = [1672.5, 4625.5], z = zs(p), D = [.72, .69], N = [D[1], -D[0]]; cyl(O.parts, p, z - .5, .32, .26, 7.5, M.osc, 12); box(O.parts, p, z + 6.7, 7.8, .5, 3.6, D, M.osc); for (const s of [1, -1]) rotulo(Bc, A, 'valla', [p[0] + N[0] * s * .28, p[1] + N[1] * s * .28], [N[0] * s, N[1] * s], 7.6, 3.4, z + 6.8);
    const V = VECINOS;
    O.edificio(V.asadero, null, { n: 1, e: 'cas', r: 'dos', m: 'teja', col: [.92, .86, .74] }, 3); O.edificio(V.asadero2, null, { n: 1, e: 'cas', r: 'dos', m: 'roja', col: [.8, .74, .66] }, 5); O.edificio(V.nave, null, { n: 1, e: 'nav', r: 'dos', m: 'met' }, 7);
    O.edificio(V.galpon, null, { n: 1, e: 'nav', r: 'dos', m: 'met' }, 11); O.edificio(V.fonda, null, { n: 1, e: 'cas', r: 'dos', m: 'teja', col: [.95, .8, .6] }, 13); O.edificio(V.negra, null, { n: 1, e: 'cas', r: 'gris', col: [.45, .45, .47], pp: .4 }, 17); O.cobertizo(V.galpon2, { h: 3, m: 'met' });
    /* el restaurante de techo verde, al otro lado de la curva: cubierta sobre postes, con antepecho */
    { const Q = V.verde, zt = 1417.7; O.tapa(Q, null, zt, T.verde, 2.4, eje); Q.forEach((a, k) => { const b = Q[(k + 1) % Q.length], za = zs(a); K.pano(O.buf(T.verde), a, b, zt - .35, zt, zt, 2.4); cyl(O.parts, a, za - .3, .09, .09, zt - za + .3, O.M.madera, 8); }); const p0 = 1414.2; O.tapa(Q, null, p0, T.losa, 3, eje); Q.forEach((a, k) => { const b = Q[(k + 1) % Q.length]; K.pano(O.buf(M.ladr), a, b, 1410, p0, p0, 1); K.pano(O.buf(M.crema), a, b, p0, p0 + .95, p0 + .95, 3); }); } }

  /* luces del parqueadero */
  for (const [p, d] of [[[1727, 4642.4], [-.1, .99]], [[1756.6, 4675], [-1, 0]], [[1690, 4641], [0, 1]], [[1660, 4655], [1, 0]]]) { const z = zs(p); K.luminaria(p, z, d, 7, 1.4, O.M.poste); LUCES.push([p[0] + d[0] * 1.4, p[1] + d[1] * 1.4, z - .1, 10]); }
  charcos(LUCES);
  const g = O.fin(); G.scene.add(g); PARA.group = g; PARA.tri = O.tri; PARA.P = P; PARA.ready = true;
}
