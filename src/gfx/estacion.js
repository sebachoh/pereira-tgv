/* Estación de salida, «Pereira Olaya Herrera», vestida como una estación de la SNCF. La estación es inventada (en el parque no hay
   andén), así que aquí no se copia un sitio real sino un vocabulario: el de los andenes y vestíbulos franceses.
   · andén de asfalto con bordillo claro, línea blanca y banda podotáctil;
   · marquesina «en mariposa» sobre pilares en Y, con lucernario, canalón central y regletas de luz;
   · señalética azul noche con letra blanca: nombre de la estación, vía, letras de referencia A–H, salida y acceso a los trenes;
   · pantallas de salida y reloj de esfera colgados (marcan la hora del juego), cartel de composición del tren, carteles amarillos
     de salidas y blancos de llegadas, validadoras amarillas, máquinas de billetes, papeleras de aro con bolsa transparente,
     bancos de listones, apoyos isquiáticos, refugios acristalados, farolas, reja de fondo y fin de andén;
   · en la vía: tope con traviesa roja y blanca, cartel de parada «TGV» y señal de salida de pantalla negra ribeteada de blanco;
   · vestíbulo acristalado con lamas de madera, gran alero, taquilla, panel de salidas y tótem; como el andén queda unos dos
     metros por encima del parque, baja a él por una escalinata y una rampa.
   Los textos van en castellano. El letrero «SNCF» es solo texto, como en la librea del tren. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { gz } from '../world.js';
import { T, RAIL } from '../track.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { Geo } from './landmarks.js';

export const EST = { group: null, relojes: [], ctx: null, tx: null, min: -1, dest: '', paradas: [], pasos: [] };
const PH = .62, AW = 2048, AH = 1024, REG = {}, F1 = '"Barlow","Barlow Condensed","Arial",sans-serif', F2 = '"Barlow Condensed","Arial Narrow",sans-serif';
const NAVY = '#0b1f3f', AMA = '#ffd200', CARMIN = '#c4003c', BLANCO = '#f5f6f4';
const RD = { anden: [0, .5, 1, 1], sala: [0, 48 / 512, 1, .5], verde: [2 / 512, 2 / 512, 42 / 512, 42 / 512], rojo: [50 / 512, 2 / 512, 90 / 512, 42 / 512], calida: [110 / 512, 20 / 512, 110 / 512, 20 / 512] };
let I0 = 0;
/* sistema del andén: a, metros a lo largo de la vía desde el centro de la estación; o, a la derecha del eje; h, sobre el piso del andén */
const fr = a => { const f = clamp(I0 + a / 10, 0, T.n - 1.001), k = f | 0, t = f - k, yw = lerp(T.YAW[k], T.YAW[k + 1], t); return { x: lerp(T.X[k], T.X[k + 1], t), y: lerp(T.Y[k], T.Y[k + 1], t), z: lerp(T.Z[k], T.Z[k + 1], t) + RAIL + PH, ux: Math.sin(yw), uy: Math.cos(yw), sx: Math.cos(yw), sy: -Math.sin(yw) }; };
const P = (a, o, h) => { const f = fr(a); return [f.x + f.sx * o, f.y + f.sy * o, f.z + (h || 0)]; };
const SW = n => { const r = REG[n], u = (r[0] + r[2]) / 2, v = (r[1] + r[3]) / 2; return [u, v, u, v]; };
/* caja alineada con la vía: la (a lo largo) × lo (a lo ancho) × lh (alto), centrada en (a, o, h) */
const caja = (g, a, o, h, la, lo, lh, uv) => { const f = fr(a), n0 = g.uv.length; g.box(f.x + f.sx * o, f.y + f.sy * o, f.z + h, la, lo, lh, Math.atan2(f.uy, f.ux)); if (uv) for (let k = n0; k < g.uv.length; k += 2) { g.uv[k] = uv[0]; g.uv[k + 1] = uv[1]; } };
/* barra de sección w (horizontal) × t entre dos puntos cualesquiera */
export function viga(g, a, b, w, t, uv) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, ex = dx / L, ey = dy / L, ez = dz / L; let lx = -ey, ly = ex; const ll = Math.hypot(lx, ly); if (ll < 1e-4) { lx = 1; ly = 0; } else { lx /= ll; ly /= ll; }
  const nx = -ez * ly, ny = ez * lx, nz = ex * ly - ey * lx, q = (p, s1, s2) => [p[0] + lx * w / 2 * s1 + nx * t / 2 * s2, p[1] + ly * w / 2 * s1 + ny * t / 2 * s2, p[2] + nz * t / 2 * s2];
  const S = [[-1, -1], [1, -1], [1, 1], [-1, 1]], A = S.map(s => q(a, s[0], s[1])), B = S.map(s => q(b, s[0], s[1])), u = uv || [0, 0, 1, 1];
  for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; g.quad(A[k], A[j], B[j], B[k], u[0], u[1], u[2], u[3]); }
  g.quad(A[3], A[2], A[1], A[0], u[0], u[1], u[2], u[3]); g.quad(B[0], B[1], B[2], B[3], u[0], u[1], u[2], u[3]);
}
/* cartel vertical de w × hh que mira hacia (da, dn) —componentes a lo largo y a lo ancho—, adelantado e metros; dos: también por detrás */
const cartel = (g, a, o, h, w, hh, da, dn, uv, dos, e) => { const f = fr(a), nx = f.ux * da + f.sx * dn, ny = f.uy * da + f.sy * dn, cx = f.x + f.sx * o + nx * (e || 0), cy = f.y + f.sy * o + ny * (e || 0), rx = -ny * w / 2, ry = nx * w / 2, z = f.z + h;
  g.quad([cx - rx, cy - ry, z - hh / 2], [cx + rx, cy + ry, z - hh / 2], [cx + rx, cy + ry, z + hh / 2], [cx - rx, cy - ry, z + hh / 2], uv[0], uv[1], uv[2], uv[3]); if (dos) cartel(g, a, o, h, w, hh, -da, -dn, uv, false, e); };
const lienzo = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
const textura = (cv, rep) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* ───────── el atlas de la señalética ───────── */
function atlas(nombre, dest) {
  const cv = lienzo(AW, AH), c = cv.getContext('2d'); c.fillStyle = '#2a2f34'; c.fillRect(0, 0, AW, AH);
  const reg = (n, x, y, w, h, draw) => { REG[n] = [x / AW, 1 - (y + h) / AH, (x + w) / AW, 1 - y / AH]; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); draw(w, h); c.restore(); };
  const t = (s, x, y, px, col, al, wt, mw, f) => { c.font = (wt || 600) + ' ' + px + 'px ' + (f || F1); c.fillStyle = col; c.textAlign = al || 'left'; c.textBaseline = 'middle'; if (mw) c.fillText(s, x, y, mw); else c.fillText(s, x, y); };
  const rr = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const fondo = (w, h, col) => { c.fillStyle = col; c.fillRect(0, 0, w, h); };
  const flecha = (x, y, s, ang, col) => { c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = col; c.lineWidth = s * .16; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-s * .4, 0); c.lineTo(s * .4, 0); c.moveTo(s * .08, -s * .32); c.lineTo(s * .4, 0); c.lineTo(s * .08, s * .32); c.stroke(); c.restore(); };
  const tren = (x, y, s, col, bg) => { rr(x - s * .3, y - s * .42, s * .6, s * .7, s * .14, col); rr(x - s * .21, y - s * .32, s * .42, s * .26, s * .05, bg); c.fillStyle = bg; for (const d of [-.15, .15]) { c.beginPath(); c.arc(x + s * d, y + s * .12, s * .05, 0, 7); c.fill(); }
    c.strokeStyle = col; c.lineWidth = s * .07; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - s * .16, y + s * .3); c.lineTo(x - s * .3, y + s * .46); c.moveTo(x + s * .16, y + s * .3); c.lineTo(x + s * .3, y + s * .46); c.stroke(); };
  const marco = (w, h, lw, col) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(lw * 1.6, lw * 1.6, w - lw * 3.2, h - lw * 3.2); };
  reg('name', 0, 0, 1024, 160, (w, h) => { fondo(w, h, NAVY); t(nombre, w / 2, h / 2 + 4, 96, BLANCO, 'center', 600, w - 70); });
  reg('via', 1040, 0, 160, 160, (w, h) => { fondo(w, h, NAVY); marco(w, h, 5, BLANCO); t('Vía', w / 2, 46, 34, BLANCO, 'center', 500); t('1', w / 2, 106, 92, BLANCO, 'center', 600); });
  reg('tgv', 1216, 0, 160, 160, (w, h) => { fondo(w, h, '#0d58a8'); marco(w, h, 5, BLANCO); t('TGV', w / 2, 66, 64, BLANCO, 'center', 700, 0, F2); t('200 m', w / 2, 118, 32, BLANCO, 'center', 600, 0, F2); });
  reg('acc', 1392, 0, 640, 160, (w, h) => { fondo(w, h, NAVY); flecha(64, h / 2, 76, -Math.PI / 2, BLANCO); tren(166, h / 2 - 4, 96, BLANCO, NAVY); t('Acceso a los trenes', 240, 58, 46, BLANCO, 'left', 600, 380); t('Vía 1 · ' + dest, 240, 112, 34, '#c9d3e4', 'left', 500, 380); });
  'ABCDEFGH'.split('').forEach((L, k) => reg('r' + L, k * 128, 176, 128, 128, (w, h) => { fondo(w, h, NAVY); marco(w, h, 4, BLANCO); t(L, w / 2, h / 2 + 6, 92, BLANCO, 'center', 600); }));
  for (const [n, x, d] of [['salD', 1040, 1], ['salI', 1552, -1]]) reg(n, x, 176, 496, 128, (w, h) => { fondo(w, h, NAVY); flecha(d > 0 ? w - 60 : 60, h / 2, 70, d > 0 ? 0 : Math.PI, BLANCO); const x0 = d > 0 ? 28 : 122; t('Salida', x0, 44, 48, BLANCO, 'left', 600); t('Parque Olaya Herrera · Megacable', x0, 96, 25, '#c9d3e4', 'left', 500, 346); });
  reg('comp', 0, 320, 640, 320, (w, h) => { fondo(w, h, '#f4f4f0'); c.fillStyle = NAVY; c.fillRect(0, 0, w, 62); t('Composición de los trenes', 22, 33, 34, BLANCO, 'left', 600); t('Vía 1', w - 22, 33, 30, AMA, 'right', 600);
    t('TGV INOUI 1007', 22, 96, 30, NAVY, 'left', 600); t(dest, 252, 96, 30, '#222', 'left', 500); t('Sitúese en el andén según el número de su coche', 22, 132, 19, '#555', 'left', 400);
    const x0 = 30, cw = (w - 60) / 10, y = 168; for (let k = 0; k < 10; k++) { const motriz = k === 0 || k === 9, x = x0 + k * cw; rr(x + 2, y, cw - 4, 46, motriz ? 14 : 5, motriz ? CARMIN : '#e3e5e8'); c.strokeStyle = '#8a8f96'; c.lineWidth = 1.5; c.strokeRect(x + 2, y, cw - 4, 46); if (!motriz) { t(String(k), x + cw / 2, y + 17, 22, NAVY, 'center', 600); c.fillStyle = k <= 3 ? CARMIN : '#1d7a4a'; c.fillRect(x + 6, y + 33, cw - 12, 7); } }
    t('1.ª clase', x0 + cw * 2.5, y + 66, 18, CARMIN, 'center', 600); t('Bar', x0 + cw * 4.5, y + 66, 18, '#555', 'center', 500); t('2.ª clase', x0 + cw * 7, y + 66, 18, '#1d7a4a', 'center', 600);
    c.strokeStyle = NAVY; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, 266); c.lineTo(w - x0, 266); c.stroke(); 'ABCDEFGH'.split('').forEach((L, k) => { const x = x0 + (k + .5) * (w - 60) / 8; rr(x - 17, 249, 34, 34, 4, NAVY); t(L, x, 267, 24, BLANCO, 'center', 600); }); t('Letras de referencia colgadas sobre el andén', w / 2, 302, 17, '#555', 'center', 400); });
  reg('fascia', 656, 320, 1392, 144, (w, h) => { fondo(w, h, '#22272c'); rr(40, 30, 196, 84, 16, CARMIN); c.save(); c.transform(1, 0, -.18, 1, 14, 0); t('SNCF', 136, 74, 62, BLANCO, 'center', 700, 0, F2); c.restore(); t(nombre, 286, 76, 86, BLANCO, 'left', 600, w - 330); });
  reg('reloj', 656, 480, 256, 256, (w, h) => { fondo(w, h, '#22272c'); c.fillStyle = '#fbfbf8'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.strokeStyle = '#16191c'; for (let k = 0; k < 60; k++) { const a = k * Math.PI / 30, r0 = k % 5 ? 108 : 90; c.lineWidth = k % 5 ? 3 : 9; c.beginPath(); c.moveTo(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0); c.lineTo(128 + Math.sin(a) * 116, 128 - Math.cos(a) * 116); c.stroke(); } });
  reg('compost', 928, 480, 128, 224, (w, h) => { fondo(w, h, AMA); rr(10, 10, w - 20, 58, 6, NAVY); t('Valide', w / 2, 29, 22, BLANCO, 'center', 600); t('su billete', w / 2, 51, 19, BLANCO, 'center', 500); rr(22, 92, w - 44, 16, 4, '#1b1d20'); flecha(w / 2, 144, 42, Math.PI / 2, NAVY); c.fillStyle = '#27c25a'; c.beginPath(); c.arc(w - 22, 198, 6, 0, 7); c.fill(); });
  reg('maq', 1072, 480, 224, 416, (w, h) => { fondo(w, h, AMA); c.fillStyle = NAVY; c.fillRect(0, 0, w, 58); t('Billetes', w / 2, 30, 34, BLANCO, 'center', 600); rr(22, 78, w - 44, 138, 6, '#10233f'); c.fillStyle = '#2f6fb5'; c.fillRect(34, 90, w - 68, 26); c.fillStyle = '#dfe7f1'; for (let k = 0; k < 3; k++) c.fillRect(34, 126 + k * 28, w - 68, 20);
    rr(30, 236, 70, 70, 5, '#3a3d42'); c.fillStyle = '#c8ccd0'; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) c.fillRect(38 + i * 20, 244 + j * 20, 14, 14); rr(124, 240, 70, 14, 3, '#1b1d20'); rr(124, 272, 70, 30, 4, '#2c2f33'); rr(30, 330, w - 60, 48, 6, '#1b1d20'); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, h - 22, w, 22); });
  reg('taq', 1312, 480, 576, 224, (w, h) => { fondo(w, h, NAVY); t('Billetes · Información', 24, 34, 36, BLANCO, 'left', 600); tren(w - 44, 34, 46, BLANCO, NAVY); for (let k = 0; k < 3; k++) { const x = 24 + k * 180; rr(x, 76, 164, 88, 6, '#cfe0ea'); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 8, 82, 60, 76); rr(x + 54, 60, 56, 26, 5, AMA); t(String(k + 1), x + 82, 74, 22, NAVY, 'center', 600); } c.fillStyle = AMA; c.fillRect(0, 172, w, 8); c.fillStyle = '#16294b'; c.fillRect(0, 180, w, h - 180); });
  for (const [n, x, bg, tit] of [['posA', 0, AMA, 'Salidas'], ['posB', 320, '#f6f6f2', 'Llegadas']]) reg(n, x, 656, 304, 368, (w, h) => { fondo(w, h, '#5a5f66'); c.fillStyle = bg; c.fillRect(8, 8, w - 16, h - 16); t(tit, 22, 40, 36, '#111', 'left', 600); t((n === 'posA' ? 'hacia ' : 'desde ') + dest + ' · todos los días', 22, 70, 15, '#222', 'left', 500, w - 44); c.fillStyle = '#111'; c.fillRect(22, 84, w - 44, 2);
    for (let k = 0; k < 17; k++) { const y = 100 + k * 15.2, hh = 5 + k, mm = n === 'posA' ? (k % 2 ? 34 : 4) : (k % 2 ? 22 : 52); t(String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'), 22, y, 13, '#111', 'left', 600); t(n === 'posA' ? dest : 'Pereira', 72, y, 13, '#111', 'left', 500); t('TGV ' + (1001 + k * 2 + (n === 'posA' ? 0 : 1)), 170, y, 12, '#333', 'left', 400); t(k % 5 === 2 ? 'L a V' : '', 238, y, 11, '#444', 'left', 400); } });
  reg('prohib', 656, 752, 256, 112, (w, h) => { fondo(w, h, '#f7f7f3'); marco(w, h, 4, '#c8102e'); t('PROHIBIDO', w / 2, 36, 30, '#c8102e', 'center', 700, 0, F2); t('CRUZAR LAS VÍAS', w / 2, 65, 26, '#c8102e', 'center', 700, 0, F2); t('Peligro: alta tensión', w / 2, 91, 15, '#222', 'center', 500); });
  reg('senal', 928, 720, 128, 304, (w, h) => { fondo(w, h, '#15171a'); rr(0, 0, w, h, 26, BLANCO); rr(7, 7, w - 14, h - 14, 21, '#0c0d0f'); for (let k = 0; k < 3; k++) { const y = 66 + k * 86; c.fillStyle = '#1d2023'; c.beginPath(); c.arc(w / 2, y, 30, 0, 7); c.fill(); c.fillStyle = k === 0 ? '#06220f' : k === 1 ? '#2a0808' : '#2b2406'; c.beginPath(); c.arc(w / 2, y, 21, 0, 7); c.fill(); c.strokeStyle = '#000'; c.lineWidth = 6; c.beginPath(); c.arc(w / 2, y - 2, 31, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } });
  reg('nf', 1072, 912, 96, 96, (w, h) => { fondo(w, h, '#f7f7f3'); marco(w, h, 2, '#111'); t('Nf', w / 2, h / 2 + 3, 54, '#111', 'center', 700, 0, F2); });
  reg('totem', 1904, 480, 144, 544, (w, h) => { fondo(w, h, NAVY); rr(22, 20, 100, 100, 14, BLANCO); tren(72, 70, 84, NAVY, BLANCO); c.save(); c.translate(w / 2 + 4, 446); c.rotate(-Math.PI / 2); t(nombre, 0, 0, 46, BLANCO, 'left', 600, 306); c.restore(); c.fillStyle = CARMIN; c.fillRect(0, h - 84, w, 84); t('SNCF', w / 2, h - 40, 44, BLANCO, 'center', 700, 0, F2); });
  [['navy', NAVY], ['ama', AMA], ['carmin', CARMIN], ['blanco', '#eef0ee'], ['negro', '#111316'], ['rojo', '#c8102e'], ['verde', '#2a8a4a'], ['gris', '#9aa0a5'], ['bolsa', '#cfe3d6']].forEach(([n, col], k) => reg(n, 1312 + k * 64, 720, 64, 64, (w, h) => fondo(w, h, col)));
  reg('franja', 1312, 800, 256, 64, (w, h) => { fondo(w, h, '#f3f3ef'); c.fillStyle = '#c8102e'; for (let x = -64; x < w; x += 64) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 32, h); c.lineTo(x + 96, 0); c.lineTo(x + 64, 0); c.fill(); } });
  return textura(cv);
}
/* lo que cambia con la hora: la pantalla del andén y el panel de salidas del vestíbulo */
function pantallas(min) {
  const c = EST.ctx, hm = m => { m = ((m % 1440) + 1440) % 1440; return String((m / 60) | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }, sal = Math.ceil((min + 3) / 10) * 10;
  const t = (s, x, y, px, col, al, wt, mw, f) => { c.font = (wt || 600) + ' ' + px + 'px ' + (f || F1); c.fillStyle = col; c.textAlign = al || 'left'; c.textBaseline = 'middle'; if (mw) c.fillText(s, x, y, mw); else c.fillText(s, x, y); };
  c.fillStyle = '#06122b'; c.fillRect(0, 0, 512, 256); t(hm(sal), 22, 46, 66, AMA, 'left', 600); t('TGV INOUI 1007', 490, 34, 26, '#fff', 'right', 600); t('en ' + (sal - min) + ' min', 490, 66, 22, '#9fb4d6', 'right', 500);
  t(EST.dest, 22, 118, 62, '#fff', 'left', 600, 468); t('Paradas: ' + EST.paradas.join(' · '), 22, 172, 21, '#c9d6ec', 'left', 500, 468); c.fillStyle = '#0d58a8'; c.fillRect(0, 204, 512, 52); t('Vía 1', 22, 231, 32, '#fff', 'left', 600); t(hm(min), 490, 231, 32, '#fff', 'right', 600);
  c.fillStyle = '#0d58a8'; c.fillRect(0, 256, 512, 40); t('Salidas', 16, 277, 28, '#fff', 'left', 600); t(hm(min), 496, 277, 26, '#fff', 'right', 600);
  [[0, EST.dest, 'TGV INOUI 1007', 'Embarque'], [30, EST.dest, 'TGV INOUI 1009', 'A la hora'], [60, EST.paradas[1] || EST.dest, 'TGV INOUI 2031', 'A la hora'], [90, EST.dest, 'TGV INOUI 1011', 'A la hora']].forEach((r, k) => { const y = 296 + k * 42; c.fillStyle = k % 2 ? '#0e3468' : '#0a2550'; c.fillRect(0, y, 512, 42);
    t(hm(sal + r[0]), 14, y + 22, 27, AMA, 'left', 600); t(r[1], 100, y + 22, 27, '#fff', 'left', 600, 170); t(r[2], 280, y + 22, 17, '#c9d6ec', 'left', 500, 104); c.fillStyle = '#fff'; c.fillRect(394, y + 8, 26, 26); t('1', 407, y + 22, 21, '#0a2550', 'center', 600); t(r[3], 502, y + 22, 17, k ? '#c9d6ec' : '#7dffa0', 'right', 500); });
  for (const [x, a, b] of [[2, '#b8ffc8', '#18d050'], [50, '#ffc0b0', '#f02a18']]) { c.fillStyle = '#000'; c.fillRect(x, 468, 42, 42); const gr = c.createRadialGradient(x + 21, 489, 1, x + 21, 489, 19); gr.addColorStop(0, a); gr.addColorStop(.6, b); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.beginPath(); c.arc(x + 21, 489, 19, 0, 7); c.fill(); }
  c.fillStyle = '#fff1d2'; c.fillRect(98, 468, 30, 42);
}
export function updateEstacion() {
  if (!EST.tx) return; const tod = (((G.tod || 0) % 24) + 24) % 24, min = Math.floor(tod * 12) * 5, c = G.camera.position;   /* un minuto del juego es un tercio de segundo: las pantallas van de cinco en cinco, y solo si hay alguien cerca para leerlas */
  for (const r of EST.relojes) { r.h.rotation.z = -(tod % 12) / 12 * Math.PI * 2; r.m.rotation.z = -(tod * 60 % 60) / 60 * Math.PI * 2; }
  if (min !== EST.min && (EST.min < 0 || Math.hypot(c.x - T.X[I0], -c.z - T.Y[I0]) < 900)) { EST.min = min; pantallas(min); EST.tx.needsUpdate = true; }
}

export function buildEstacion() {
  const st = T.ST && T.ST[0]; if (!st || st.i < 2) return; I0 = st.i;
  const nombre = st.n + ' Olaya Herrera'; EST.dest = T.ST[T.ST.length - 1].n; EST.paradas = T.ST.slice(1, -1).map(s => s.n);
  const tA = atlas(nombre, EST.dest), cvD = lienzo(512, 512); EST.ctx = cvD.getContext('2d'); EST.tx = textura(cvD); EST.tx.userData.vivo = true;
  const tMad = textura((() => { const cv = lienzo(256, 256), c = cv.getContext('2d'); for (let x = 0; x < 256; x += 16) { const j = Math.random() * 26; c.fillStyle = `rgb(${168 + j},${118 + j * .8},${70 + j * .5})`; c.fillRect(x, 0, 13, 256); c.fillStyle = '#3a2a1c'; c.fillRect(x + 13, 0, 3, 256); for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(90,56,26,.14)'; c.fillRect(x + Math.random() * 11, Math.random() * 256, 1.5, 20 + Math.random() * 60); } } return cv; })(), true);
  const tLosa = textura((() => { const cv = lienzo(512, 512), c = cv.getContext('2d'); c.fillStyle = '#b9b7b0'; c.fillRect(0, 0, 512, 512); for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { const q = (Math.random() - .5) * 16; c.fillStyle = `rgb(${190 + q},${188 + q},${181 + q})`; c.fillRect(i * 51.2 + 1, j * 51.2 + 1, 49.2, 49.2); } for (let k = 0; k < 5000; k++) { c.fillStyle = Math.random() < .5 ? 'rgba(70,68,62,.10)' : 'rgba(240,238,230,.12)'; c.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); } return cv; })(), true);
  const tReja = textura((() => { const cv = lienzo(128, 128), c = cv.getContext('2d'); c.clearRect(0, 0, 128, 128); c.fillStyle = '#3a4046'; for (let x = 4; x < 128; x += 16) c.fillRect(x, 6, 5, 118); c.fillRect(0, 6, 128, 8); c.fillRect(0, 104, 128, 7); return cv; })(), true);
  const DS = THREE.DoubleSide, std = o => new THREE.MeshStandardMaterial(o), noche = (m, k) => { m.userData.night = k; TRK.nightMats = (TRK.nightMats || []).concat(m); return m; };
  const M = { acero: std({ color: 0x2d3338, roughness: .5, metalness: .6, side: DS }), blanco: noche(std({ color: 0xe8eaeb, roughness: .55, metalness: .15, side: DS, emissive: 0xffe6c0, emissiveIntensity: 0 }), .34), zinc: std({ color: 0x7d8589, roughness: .4, metalness: .7, side: DS }),
    vidrio: std({ color: 0xa9cddb, roughness: .08, metalness: .3, transparent: true, opacity: .3, side: DS, depthWrite: false }), cristal: noche(std({ color: 0x3c5c6c, roughness: .06, metalness: .5, transparent: true, opacity: .4, side: DS, depthWrite: false, envMapIntensity: 1.2, emissive: 0xffd9a0, emissiveIntensity: 0 }), .2),
    madera: std({ map: tMad, roughness: .75, side: DS }), maderaI: noche(std({ map: tMad, roughness: .75, side: DS, emissive: 0xffd9a0, emissiveMap: tMad, emissiveIntensity: 0 }), .55), interior: noche(std({ color: 0xe9e4d8, roughness: .8, side: DS, emissive: 0xffe2b0, emissiveIntensity: 0 }), .6),
    luz: noche(std({ map: tA, roughness: .45, emissive: 0xffffff, emissiveMap: tA, emissiveIntensity: 0 }), 1), pinta: std({ map: tA, roughness: .55, metalness: .1, side: DS }), pant: new THREE.MeshBasicMaterial({ map: EST.tx }),
    conc: std({ color: 0xbdb9ae, roughness: .92, side: DS }), losa: noche(std({ map: tLosa, roughness: .7, side: DS, emissive: 0xffe2b0, emissiveMap: tLosa, emissiveIntensity: 0 }), .3), charco: noche(new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xffe2b4, emissiveMap: textura((() => { const cv = lienzo(128, 128), c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); return cv; })()), emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: DS }), .42), reja: std({ map: tReja, alphaTest: .5, side: DS, roughness: .6, metalness: .4 }) };
  const Q = {}; for (const k in M) Q[k] = new Geo();
  const Ga = Q.acero, Gs = Q.luz, Gp = Q.pinta, Gd = Q.pant, Gc = Q.conc, nav = SW('navy'), calida = RD.calida;
  const led = (a, o, h, la, lo) => caja(Gd, a, o, h, la, lo, .035, calida);

  /* ── marquesina en mariposa: 140 m sobre quince pilares en Y ── */
  const hT = o => lerp(4.0, 4.9, (5.4 - o) / 3.2), hB = o => lerp(4.0, 4.7, (o - 5.4) / 2.8);
  for (let k = 0; k < 14; k++) { const a0 = -70 + k * 10, a1 = a0 + 10, tira = (g, oa, ob, hf, dz) => g.quad(P(a0, oa, hf(oa) + dz), P(a1, oa, hf(oa) + dz), P(a1, ob, hf(ob) + dz), P(a0, ob, hf(ob) + dz), 0, 0, 1, 1);
    for (const [oa, ob] of [[5.4, 4.6], [3.0, 2.2]]) { tira(Q.zinc, oa, ob, hT, .11); tira(Q.blanco, oa, ob, hT, 0); } tira(Q.vidrio, 4.6, 3.0, hT, .07); tira(Q.zinc, 5.4, 8.2, hB, .11); tira(Q.blanco, 5.4, 8.2, hB, 0);
    for (const o of [4.6, 3.0]) viga(Ga, P(a0, o, hT(o) + .04), P(a1, o, hT(o) + .04), .07, .14); for (let q = 0; q < 4; q++) viga(Ga, P(a0 + q * 2.5 + 1.25, 4.6, hT(4.6) + .04), P(a0 + q * 2.5 + 1.25, 3.0, hT(3.0) + .04), .05, .1);
    viga(Ga, P(a0, 2.2, 4.94), P(a1, 2.2, 4.94), .1, .24); viga(Ga, P(a0, 8.2, 4.74), P(a1, 8.2, 4.74), .1, .24); viga(Ga, P(a0, 5.4, 3.96), P(a1, 5.4, 3.96), .36, .2);
    led(a0 + 5, 3.9, hT(3.9) - .04, 6, .1); led(a0 + 5, 6.9, hB(6.9) - .04, 6, .1); }
  for (let k = 0; k < 15; k++) { const a = -70 + k * 10; caja(Ga, a, 5.4, 1.8, .2, .34, 3.6); caja(Ga, a, 5.4, .03, .42, .56, .06); viga(Ga, P(a, 5.4, 3.5), P(a, 2.4, hT(2.4) - .1), .16, .24); viga(Ga, P(a, 5.4, 3.5), P(a, 8.0, hB(8.0) - .1), .16, .24); }
  const cuelga = (a, o, h0, hf) => viga(Ga, P(a, o, h0), P(a, o, hf(o)), .035, .035);
  /* ── señalética ── */
  /* nombre de la estación, en cajón de dos caras al fondo del andén, con la vía al lado */
  for (const a of [-95, -60, -40, 40, 60, 95]) { caja(Ga, a, 7.5, 2.55, 3.9, .1, .66); cartel(Gs, a, 7.5, 2.55, 3.84, .6, 0, -1, REG.name, true, .052); for (const d of [-1.7, 1.7]) caja(Ga, a + d, 7.5, 1.12, .08, .08, 2.24);
    caja(Ga, a + 2.5, 7.5, 2.55, .66, .1, .66); cartel(Gs, a + 2.5, 7.5, 2.55, .6, .6, 0, -1, REG.via, false, .052); caja(Ga, a + 2.5, 7.5, 1.12, .08, .08, 2.24); }
  /* letras de referencia: colgadas de la marquesina o, fuera de ella, en su poste */
  'ABCDEFGH'.split('').forEach((L, k) => { const a = -91 + k * 26, bajo = Math.abs(a) <= 70, o = bajo ? 3.25 : 6.9; caja(Ga, a, o, 2.95, .05, .56, .56); cartel(Gs, a, o, 2.95, .5, .5, 1, 0, REG['r' + L], true, .027);
    if (bajo) { cuelga(a, o - .2, 3.22, hT); cuelga(a, o + .2, 3.22, hT); } else { caja(Ga, a, 7.3, 1.65, .09, .09, 3.3); viga(Ga, P(a, 7.3, 3.2), P(a, o, 3.2), .05, .05); } });
  /* pantallas de salida, reloj y rótulos de salida, colgados */
  for (const a of [-35, 35]) { caja(Ga, a, 4.0, 2.86, .12, 1.38, .74); cartel(Gd, a, 4.0, 2.86, 1.3, .65, 1, 0, RD.anden, true, .062); cuelga(a, 3.5, 3.22, hT); cuelga(a, 4.5, 3.22, hT); }
  for (const [a, da] of [[-12, 1], [12, -1]]) { caja(Ga, a, 4.0, 2.92, .08, 2.06, .56); cartel(Gs, a, 4.0, 2.92, 2.0, .516, da, 0, REG.salD, false, .042); cartel(Gs, a, 4.0, 2.92, 2.0, .516, -da, 0, REG.salI, false, .042); cuelga(a, 3.2, 3.2, hT); cuelga(a, 4.8, 3.2, hT); }
  { const c = P(0, 4.0, 3.0), f = fr(0), th = Math.atan2(f.ux, -f.uy), gr = new THREE.Group(); gr.position.set(c[0], c[2], -c[1]); gr.rotation.y = th;
    gr.add(new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .16, 32).rotateX(Math.PI / 2), M.acero)); const cara = new THREE.CircleGeometry(.385, 40), uv = cara.attributes.uv, R = REG.reloj; for (let k = 0; k < uv.count; k++) uv.setXY(k, lerp(R[0], R[2], uv.getX(k)), lerp(R[1], R[3], uv.getY(k)));
    const mAg = new THREE.MeshBasicMaterial({ color: 0x15171a }); for (const s of [1, -1]) { const lado = new THREE.Group(); lado.rotation.y = s > 0 ? 0 : Math.PI; const esf = new THREE.Mesh(cara, M.luz); esf.position.z = .082; lado.add(esf);
      const h = new THREE.Mesh(new THREE.BoxGeometry(.04, .23, .008).translate(0, .085, 0), mAg), m = new THREE.Mesh(new THREE.BoxGeometry(.026, .34, .008).translate(0, .14, 0), mAg); h.position.z = .088; m.position.z = .094; lado.add(h, m); EST.relojes.push({ h, m }); gr.add(lado); }
    gr.traverse(o => { o.castShadow = false; }); EST.reloj = gr; cuelga(0, 3.85, 3.4, hT); cuelga(0, 4.15, 3.4, hT); }
  /* ── mobiliario del andén ── */
  const banco = (a, o, g) => { caja(g || Q.madera, a, o, .46, 1.9, .46, .05); caja(g || Q.madera, a, o + .25, .78, 1.9, .05, .36); for (const d of [-.85, 0, .85]) { caja(Ga, a + d, o, .22, .05, .44, .44); caja(Ga, a + d, o - .02, .66, .05, .4, .04); } caja(Ga, a, o + .25, .5, 1.9, .04, .06); };
  for (const a of [-65, -45, -25, 25, 45, 65]) banco(a, 7.0);
  for (const a of [-55, 55]) { viga(Ga, P(a - 1.1, 6.7, .82), P(a + 1.1, 6.7, .82), .12, .06); viga(Ga, P(a - 1.1, 6.95, 1.05), P(a + 1.1, 6.95, 1.05), .05, .05); for (const d of [-1.1, 1.1]) { caja(Ga, a + d, 6.7, .41, .05, .05, .82); caja(Ga, a + d, 6.95, .52, .05, .05, 1.05); } }
  for (const a of [-62, -32, 28, 58, -98, 98]) { caja(Ga, a, 6.3, .5, .05, .05, 1.0); caja(Gp, a, 6.08, .98, .36, .36, .04, SW('verde')); caja(Gp, a, 6.08, .66, .3, .3, .58, SW('bolsa')); }
  for (const a of [-4.9, 0, 4.9]) { caja(Ga, a, 7.45, .5, .08, .08, 1.0); caja(Gp, a, 7.45, 1.2, .3, .2, .52, SW('ama')); cartel(Gp, a, 7.45, 1.2, .3, .52, 0, 1, REG.compost, true, .102); }
  { caja(Ga, -19.5, 7.3, 1.45, 1.68, .08, .88); cartel(Gp, -19.5, 7.3, 1.45, 1.6, .8, 0, -1, REG.comp, false, .042); for (const d of [-.7, .7]) caja(Ga, -19.5 + d, 7.3, .5, .07, .07, 1.0);
    for (const [d, r] of [[0, 'posA'], [.9, 'posB']]) { caja(Ga, 19.4 + d, 7.3, 1.5, .84, .07, 1.0); cartel(Gp, 19.4 + d, 7.3, 1.5, .78, .94, 0, -1, REG[r], false, .037); } for (const d of [-.38, 1.28]) caja(Ga, 19.4 + d, 7.3, .5, .06, .06, 1.0); }
  /* refugios acristalados y farolas fuera de la marquesina */
  for (const a of [-86, 86]) { for (const [d, o] of [[-2, 6.1], [2, 6.1], [-2, 7.5], [2, 7.5]]) caja(Ga, a + d, o, 1.25, .07, .07, 2.5); caja(Ga, a, 6.7, 2.54, 4.3, 1.9, .08); caja(Gp, a, 5.77, 2.42, 4.3, .04, .2, nav);
    Q.vidrio.quad(P(a - 2, 7.5, .1), P(a + 2, 7.5, .1), P(a + 2, 7.5, 2.4), P(a - 2, 7.5, 2.4), 0, 0, 1, 1); for (const d of [-2, 2]) Q.vidrio.quad(P(a + d, 6.4, .1), P(a + d, 7.5, .1), P(a + d, 7.5, 2.4), P(a + d, 6.4, 2.4), 0, 0, 1, 1); banco(a, 7.05); led(a, 6.8, 2.48, 2.4, .08); }
  for (const a of [-106, -76, 76, 106]) { caja(Ga, a, 7.3, 2.75, .12, .12, 5.5); viga(Ga, P(a, 7.3, 5.42), P(a, 5.7, 5.6), .07, .07); caja(Ga, a, 5.3, 5.6, .26, .9, .07); led(a, 5.3, 5.55, .2, .7); }
  /* reja de fondo y fin de andén */
  for (const [a0, a1] of [[-110, -20], [20, 110]]) for (let a = a0; a < a1; a += 10) Q.reja.quad(P(a, 7.64, 0), P(a + 10, 7.64, 0), P(a + 10, 7.64, 1.15), P(a, 7.64, 1.15), 0, 0, 10, 1);
  for (const a of [-110, 110]) { Q.reja.quad(P(a, 2.5, 0), P(a, 7.64, 0), P(a, 7.64, 1.15), P(a, 2.5, 1.15), 0, 0, 5, 1); const d = a < 0 ? 1 : -1; caja(Ga, a, 5, 1.55, .05, 1.06, .5); cartel(Gp, a, 5, 1.55, 1.0, .44, d, 0, REG.prohib, false, .03); }
  /* ── en la vía: tope, cartel de parada y señal de salida ── */
  { const a = -117, hr = -PH, rojo = SW('rojo'); for (const o of [-.72, .72]) { viga(Gp, P(a - 1.9, o, hr + .05), P(a, o, hr + 1.05), .14, .16, rojo); viga(Gp, P(a + .1, o, hr), P(a + .1, o, hr + 1.2), .16, .16, rojo); viga(Gp, P(a - 1.9, o, hr + .08), P(a + .1, o, hr + .08), .14, .14, rojo); }
    caja(Gp, a + .24, 0, hr + 1.0, .2, 2.5, .34, SW('blanco')); cartel(Gp, a + .24, 0, hr + 1.0, 2.5, .34, 1, 0, REG.franja, false, .102); caja(Ga, a + .1, 0, hr + 1.45, .1, .1, .5); cartel(Gd, a + .1, 0, hr + 1.62, .22, .22, 1, 0, RD.rojo, false, .06); }
  { const a = -104, o = -2.75; caja(Ga, a, o, .55, .07, .07, 3.4); caja(Ga, a, o, 2.0, .04, .64, .64); cartel(Gp, a, o, 2.0, .6, .6, 1, 0, REG.tgv, false, .022); }
  { const a = 113, o = -2.95; caja(Ga, a, o, 1.4, .14, .14, 5.2); caja(Ga, a, o, -1.1, .5, .5, .2); caja(Ga, a, o, 3.5, .1, .62, 1.52); cartel(Gp, a, o, 3.5, .6, 1.42, -1, 0, REG.senal, false, .052); cartel(Gd, a, o, 3.5 + 1.42 * (.5 - 66 / 304), .2, .2, -1, 0, RD.verde, false, .056);
    caja(Ga, a, o, 2.42, .03, .34, .34); cartel(Gp, a, o, 2.42, .3, .3, -1, 0, REG.nf, false, .017); for (const h of [1.0, 2.0, 3.0]) viga(Ga, P(a + .08, o - .2, h), P(a + .08, o + .2, h), .03, .03); }
  /* ── vestíbulo: zócalo, escalinata, rampa y pabellón acristalado ── */
  const A0 = -17, A1 = 17, O0 = 8.3, O1 = 17.3, HV = 4.15, HT = 5.0;
  { const pz = [P(-20, 7.7, -.02), P(20, 7.7, -.02), P(20, 19.3, -.02), P(-20, 19.3, -.02)]; Q.losa.quad(pz[0], pz[1], pz[2], pz[3], 0, 0, 6.667, 1.933);
    for (const [p, q] of [[pz[1], pz[2]], [pz[2], pz[3]], [pz[3], pz[0]]]) Gc.quad([p[0], p[1], p[2] - 3.4], [q[0], q[1], q[2] - 3.4], q, p, 0, 0, 1, 1); }
  /* escalinata al parque: quince peldaños entre dos zancas, con pasamanos */
  { const N = 15, hu = .16, pr = .32; for (let k = 0; k < N; k++) { const o = 19.3 + (k + .5) * pr, h = -.02 - (k + 1) * hu; caja(Gc, 0, o, h - .6, 16, pr, 1.2); for (const a of [-8.2, 8.2]) caja(Gc, a, o, h - .25, .4, pr, 1.9); }
    for (const a of [-8.2, 0, 8.2]) { viga(Ga, P(a, 19.4, .93), P(a, 19.3 + N * pr, .93 - N * hu), .05, .05); for (let k = 0; k <= N; k += 5) viga(Ga, P(a, 19.4 + k * pr, .93 - k * hu), P(a, 19.4 + k * pr, -.1 - k * hu), .04, .04); } }
  /* rampa al 6 %, pegada al zócalo, con murete y pasamanos */
  { const aF = -40, pf = P(aF, 20.2, 0), zf = gz(pf[0], pf[1]) + .04, hf = zf - fr(aF).z; caja(Gc, -9.3, 20.2, -1.62, 2.4, 1.8, 3.2);
    const r0 = P(-10.5, 19.3, -.02), r1 = P(-10.5, 21.1, -.02), r2 = P(aF, 21.1, hf), r3 = P(aF, 19.3, hf); Q.losa.quad(r0, r1, r2, r3, 0, 0, 5, .3); for (const [p, q] of [[r1, r2], [r3, r0]]) Gc.quad([p[0], p[1], p[2] - 3.2], [q[0], q[1], q[2] - 3.2], q, p, 0, 0, 1, 1);
    for (const o of [19.4, 21.0]) { viga(Gc, P(-10.5, o, .2), P(aF, o, hf + .22), .2, .44); viga(Ga, P(-10.5, o, .95), P(aF, o, hf + .97), .05, .05); for (let q = 0; q <= 10; q++) { const a = lerp(-10.5, aF, q / 10), h = lerp(-.02, hf, q / 10); viga(Ga, P(a, o, h + .4), P(a, o, h + .95), .04, .04); } } }
  /* barandilla del zócalo */
  const baranda = (a0, o0, a1, o1) => { const n = Math.max(1, Math.round(Math.hypot(a1 - a0, o1 - o0) / 1.9)); for (const h of [1.05, .55]) viga(Ga, P(a0, o0, h), P(a1, o1, h), .05, .05); for (let q = 0; q <= n; q++) { const a = lerp(a0, a1, q / n), o = lerp(o0, o1, q / n); viga(Ga, P(a, o, 0), P(a, o, 1.05), .045, .045); } };
  baranda(-19.9, 7.9, -19.9, 19.2); baranda(-19.9, 19.2, -10.6, 19.2); baranda(8.5, 19.2, 19.9, 19.2); baranda(19.9, 19.2, 19.9, 7.9);
  /* pabellón: pilares, vidrio, lamas, cubierta volada y rótulo */
  for (let k = 0; k <= 8; k++) { const a = A0 + k * 4.25; for (const o of [O0, O1]) { caja(Ga, a, o, HT / 2, .18, .18, HT); if (k < 8) { Q.cristal.quad(P(a, o, .06), P(a + 4.25, o, .06), P(a + 4.25, o, HV), P(a, o, HV), 0, 0, 1, 1); caja(Ga, a + 2.125, o, HV / 2, .06, .08, HV); caja(Ga, a + 2.125, o, .04, 4.25, .1, .08); caja(Ga, a + 2.125, o, 2.35, 4.25, .08, .07);
        Q.madera.quad(P(a, o, HV), P(a + 4.25, o, HV), P(a + 4.25, o, HT), P(a, o, HT), 0, 0, 2.8, .5); } } }
  for (const a of [A0, A1]) { Q.madera.quad(P(a, O0, 0), P(a, O1, 0), P(a, O1, HT), P(a, O0, HT), 0, 0, 6, 1); }
  for (const a of [-2.125, 2.125]) for (const o of [O0, O1]) { { const f = fr(a), q = P(a, o, 0); EST.pasos.push({ x: q[0], y: q[1], ux: f.ux, uy: f.uy, ml: .82, ma: .62 }); } for (const d of [-1.05, 1.05]) caja(Ga, a + d, o, 1.2, .1, .14, 2.3); caja(Gp, a, o, 2.5, 2.3, .14, .32, nav); }
  caja(Ga, 0, 13.45, HT + .25, 37.4, 13.2, .5); caja(Ga, 0, 19.95, HT + .85, 37.4, .2, 1.2); Q.maderaI.quad(P(-18.6, 6.95, HT - .01), P(18.6, 6.95, HT - .01), P(18.6, 19.9, HT - .01), P(-18.6, 19.9, HT - .01), 0, 0, 24, 3); cartel(Gs, 0, 19.95, HT + .85, 11.2, 1.16, 0, 1, REG.fascia, false, .104);
  /* cubierta: lámina clara y tres hileras de paneles solares */
  Q.zinc.quad(P(-18.5, 7.05, HT + .51), P(18.5, 7.05, HT + .51), P(18.5, 19.8, HT + .51), P(-18.5, 19.8, HT + .51), 0, 0, 1, 1); for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) { caja(Gp, -15.4 + i * 2.8, 9.4 + j * 3.4, HT + .66, 2.5, 1.7, .05, nav); caja(Ga, -15.4 + i * 2.8, 9.4 + j * 3.4, HT + .57, 2.3, .1, .12); }
  for (let k = 0; k < 6; k++) led(-13.75 + k * 5.5, 12.8, HT - .05, 3.6, .12); for (const a of [-12, 0, 12]) led(a, 18.6, HT - .05, 3.6, .1);
  /* dentro: taquilla, local, panel de salidas, rótulo de acceso, máquinas y bancos */
  caja(Gp, -14.2, 12.8, 1.5, 5.4, 8.7, 3.0, nav); cartel(Gp, -11.5, 12.8, 1.42, 5.8, 2.25, 1, 0, REG.taq, false, .01); caja(Q.maderaI, 14.4, 12.8, 1.5, 5, 8.7, 3.0); caja(Q.interior, 11.85, 12.8, 1.0, .12, 5.2, .9);
  caja(Ga, 0, 12.8, 3.42, 3.5, .14, 1.5); cartel(Gd, 0, 12.8, 3.42, 3.4, 1.38, 0, 1, RD.sala, true, .072); for (const d of [-1.5, 1.5]) viga(Ga, P(d, 12.8, 4.17), P(d, 12.8, HT), .04, .04);
  caja(Ga, 0, 8.75, 3.0, 3.3, .08, .86); cartel(Gs, 0, 8.75, 3.0, 3.2, .8, 0, 1, REG.acc, false, .042); for (const d of [-1.4, 1.4]) viga(Ga, P(d, 8.75, 3.43), P(d, 8.75, HT), .04, .04);
  for (const a of [7.3, 8.4]) { caja(Gp, a, 15.6, .75, .76, .56, 1.5, SW('ama')); cartel(Gp, a, 15.6, .8, .74, 1.38, 0, 1, REG.maq, false, .282); }
  banco(-5.5, 11.2, Q.maderaI); banco(-5.5, 14.4, Q.maderaI); banco(5, 10.6, Q.maderaI);
  /* tótem en lo alto de la escalinata */
  { caja(Gp, 10.6, 18.55, 1.82, .97, .22, 3.64, nav); cartel(Gs, 10.6, 18.55, 1.82, .95, 3.6, 0, 1, REG.totem, true, .112); }

  /* de noche: el charco de luz de cada regleta de la marquesina, de las farolas y del vestíbulo */
  const charco = (a, o, la, lo, h) => Q.charco.quad(P(a - la / 2, o + lo / 2, h), P(a + la / 2, o + lo / 2, h), P(a + la / 2, o - lo / 2, h), P(a - la / 2, o - lo / 2, h), 0, 0, 1, 1);
  for (let k = 0; k < 14; k++) charco(-65 + k * 10, 4.85, 13, 6.8, .03); for (const a of [-106, -76, 76, 106]) charco(a, 5.2, 9, 6.6, .03); for (const a of [-86, 86]) charco(a, 6.4, 6, 3.6, .035); for (const a of [-12, -4, 4, 12]) charco(a, 12.8, 11, 10.5, 0); charco(0, 18.6, 34, 4, .005);
  const g = new THREE.Group(); g.name = 'estacion-sncf';
  for (const k in Q) { if (!Q[k].pos.length) continue; const m = Q[k].mesh(M[k], !/vidrio|cristal|pant|luz|reja|charco/.test(k)); if (/vidrio|cristal/.test(k)) m.renderOrder = 3; if (k === 'charco') { m.renderOrder = 9; m.receiveShadow = false; } g.add(m); }
  g.add(EST.reloj); pantallas(600); EST.tx.needsUpdate = true; EST.group = g; G.scene.add(g);
}
