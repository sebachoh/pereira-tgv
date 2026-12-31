/* ───────── Centro comercial Pereira Plaza ─────────
   Calle 15 n.º 13-110, la manzana detrás del hotel Movich: carrera 15 al sur, calle 16 al occidente, calle 15 al oriente y la avenida
   Circunvalar al norte. El mapa dejaba el lote en grama, con dos bloques genéricos al norte.

   · Planta: OpenStreetMap. Fachadas: Street View de abril de 2024 (carrera 15, calles 15 y 16) y febrero de 2026 (Circunvalar).
     Cubiertas: foto aérea.
   · Carrera 15: arcada de columnas blancas redondas con anillo de acero, locales, terraza corrida con pérgola oscura y, en la esquina de la
     calle 15, el tambor de panel dorado con el letrero sobre la plazoleta de ladrillo.
   · Calle 16: columna suelta de la esquina, muro blanco con dilataciones, hendidura de vidrio, ventanas hundidas y muro del afiche.
   · Calle 15: terraza del café, garaje, escalera exterior, plataforma con el supermercado, cubierta gris plegada, entrada dorada y tienda de
     la esquina; la rampa del parqueadero con sus dos puentes de cercha y el bloque azul grisáceo con la torre de la escalera.
   · Circunvalar: la caja dorada del banco, con el marco gris del letrero, y la entrada de vidrio junto al hotel.

   Los avisos llevan el nombre en letra corriente con el color de la marca, no el logotipo; los afiches son dibujos propios. Aproximado: las
   alturas (a ojo, contando pisos), el reparto de locales y lo que hay sobre las cubiertas. Las carreras del mapa caían 6 m en la esquina de
   la calle 16 y subían de golpe por la 15: se suavizan a las cotas que da Street View. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, caja, rnd, dentro, suelo } from './bloques.js';
import { Lienzo, PALO } from './coomnes.js';
import { kit, planta, rep, sm, ruido } from './plazasol.js';

export const PPLA = { ready: false, group: null, tri: 0, ocultos: 0 };
const Z = 1400, tabla = (T, s) => { if (s <= T[0][0]) return T[0][1]; let k = 0; while (k < T.length - 2 && T[k + 1][0] < s) k++; return lerp(T[k][1], T[k + 1][1], clamp((s - T[k][0]) / (T[k + 1][0] - T[k][0]), 0, 1)); };

/* ───────── el suelo: la manzana como superficie reglada entre las dos calles (cotas sobre 1.400 m) ───────── */
const X16 = [[2765, 3122], [2823, 3128], [2879, 3134]], X15 = [[2765, 3217], [2812, 3230], [2841, 3239], [2866, 3247], [2925, 3265]];
const Z16 = [[2770, -1.8], [2800, -1.1], [2823, -.6], [2845, 1], [2879, 2.9]], Z15 = [[2765, 1.3], [2782, 1.8], [2800, 3.9], [2812, 5.2], [2841, 7.7], [2866, 9.5]];
const rasa = (x, y) => { const a = tabla(X16, y), b = tabla(X15, y); return Z + lerp(tabla(Z16, y), tabla(Z15, y), clamp((x - a) / (b - a), 0, 1)); };
const peso = (x, y) => sm((x - 3070) / 45) * (1 - sm((x - 3250) / 34)) * sm((y - 2726) / 34) * (1 - sm((y - 2850) / 24));
const alto = (x, y, z) => { const k = peso(x, y); return k > 0 ? lerp(z, rasa(x, y), k) : z; };
export function padPereiraPlaza() { const pad = { x0: 3068, y0: 2724, x1: 3286, y1: 2876, calles: true, top: alto, cut: alto }; (W.pads = W.pads || []).push(pad); PPLA.pad = pad; }

/* ───────── planta ───────── */
const tramo = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { L, u, n: [u[1], -u[0]], pt: (s, e) => [a[0] + u[0] * s - u[1] * e, a[1] + u[1] * s + u[0] * e] }; };   /* e: hacia dentro; n: normal hacia fuera */
const FS = tramo([3132.8, 2784.8], [3198.1, 2776.6]), S = FS.pt;   /* fachada de la carrera 15 */
/* la esquina redonda: circunferencia por el fin de la recta, el medio y el remate del mapa; cada punto con su normal hacia dentro */
const ESQ = (() => { const [ax, ay] = S(63, 0), [bx, by] = [3208.8, 2778.8], [cx, cy] = [3215.6, 2787], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)), q = (x, y) => x * x + y * y, ox = (q(ax, ay) * (by - cy) + q(bx, by) * (cy - ay) + q(cx, cy) * (ay - by)) / d, oy = (q(ax, ay) * (cx - bx) + q(bx, by) * (ax - cx) + q(cx, cy) * (bx - ax)) / d, r = Math.hypot(ax - ox, ay - oy), a0 = Math.atan2(ay - oy, ax - ox), a1 = Math.atan2(cy - oy, cx - ox), out = [];
  for (const s of [53, 58]) out.push([S(s, 0), [-FS.n[0], -FS.n[1]]]); for (let k = 0; k <= 12; k++) { const a = a0 + (a1 - a0) * k / 12; out.push([[ox + r * Math.cos(a), oy + r * Math.sin(a)], [-Math.cos(a), -Math.sin(a)]]); } return out; })();
const arco = e => ESQ.map(([p, n]) => [p[0] + n[0] * e, p[1] + n[1] * e]);
const lin = y => 3227 + (y - 2817.6) * .2946;                       /* borde oriental de la planta, bajo la cubierta plegada */
const CUERPO = [[3133.7, 2792.2], S(4, 5), S(53, 5), ...arco(5).slice(1), [3218.7, 2787], [3220.1, 2801.2], [3221, 2811.5], [3219.5, 2817.7], [3217.8, 2851], [3217.3, 2866.2], [3212.4, 2866.6], [3202.1, 2867.7], [3188.3, 2857.4], [3181.5, 2858], [3172.8, 2869.1], [3167.9, 2869.6], [3166.7, 2870.9], [3163.9, 2871.2], [3159.1, 2867.4], [3150.8, 2877.1], [3143.1, 2877.8], [3142, 2865.4], [3146.6, 2858.4], [3143.1, 2827.8], [3137.5, 2823.5]];
const PODIO = [[3221, 2811.5], [3223.6, 2811.5], [3224.6, 2818.3], [lin(2826) - 2.6, 2826], [lin(2826) - .2, 2826], [lin(2846) - .3, 2846], [lin(2846) - 2.6, 2846], [lin(2856.4) - 2.6, 2856.4], [lin(2856.4) - .2, 2856.4], [3240.3, 2864], [3217.3, 2866], [3217.8, 2851], [3219.5, 2817.7]];
const AZUL = [[3211.6, 2871.8], [3234.5, 2871], [3236, 2885], [3213, 2887]], ORO = [[3213.6, 2887], [3236, 2885.9], [3243, 2885.5], [3252.5, 2909.5], [3247.5, 2910.5], [3248, 2915], [3216.9, 2919.5], [3216.6, 2911.6], [3215, 2896]];
/* andenes: del edificio al bordillo de cada calle */
const bord = (T, y, d) => [tabla(T, y) + d, y];
const AND_S = [[3125.5, 2778.2], [3197.4, 2770.3], [3217.5, 2768.3], bord(X15, 2776, -3), bord(X15, 2787, -3), [3218.7, 2787], ...arco(5).slice(2).reverse(), S(57, 5), S(4, 5), [3133.7, 2792.2], [3126.6, 2790]];
const AND_E = [bord(X15, 2787, -3), bord(X15, 2800, -3), bord(X15, 2812, -3), bord(X15, 2841, -3), bord(X15, 2862.6, -3), [3240.4, 2864.2], [3217.5, 2865.8], [3219.5, 2818], [3221, 2811.5], [3220.1, 2801.2], [3218.7, 2787]];
const AND_N = [bord(X15, 2872.5, -3), bord(X15, 2890, -3), bord(X15, 2912, -3), [3258.4, 2919.5], [3240, 2926.6], [3217.8, 2932.8], [3215, 2929.5], [3216.2, 2919.6], [3216.9, 2919.5], [3248, 2915], [3247.5, 2910.5], [3252.5, 2909.5], [3243, 2885.5], [3236, 2885.9], [3234.5, 2871]];
const AND_O = [[3126.6, 2790], [3133.7, 2792.2], [3137.5, 2823.5], [3134, 2824.6], [3131.2, 2822]];
const AND_O2 = [[3131, 2821], [3137.3, 2822.2], [3137.5, 2823.5], [3143.1, 2827.8], [3146.6, 2858.4], [3142, 2865.4], [3143.1, 2877.8], [3138.2, 2878.4]];
const RAMPA = [bord(X15, 2863, -3), bord(X15, 2872.2, -3), [3234.5, 2871], [3218, 2871.8], [3217.4, 2866.2], [3240.4, 2864.2]];

/* ───────── antes de levantar la ciudad ───────── */
const EJE15 = x => tabla([[3123, 2775], [3197, 2767], [3217, 2765]], x);
const LOTE = [[3123, 2775], [3197, 2767], [3217, 2765], [3230, 2812], [3239, 2841], [3247, 2866], [3261, 2912], [3216, 2921], [3209, 2880], [3134, 2879], [3128, 2823]];
export function prepPereiraPlaza() {
  if (!PPLA.pad || !W.cellPT || !W.bHide) return;
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (!W.bHide[b] && x > 3130 && x < 3250 && y > 2780 && y < 2920 && (dentro(x, y, CUERPO) || dentro(x, y, AZUL) || dentro(x, y, ORO) || dentro(x, y, [[3209, 2866], [3218, 2866], [3218, 2874], [3211, 2874]]))) { W.bHide[b] = 1; PPLA.ocultos++; } }
  const gancho = (Q, k, f) => { const a = Q[k]; Q[k] = (x, y) => (a && a(x, y)) || f(x, y); }, ejes = (x, y) => (y > 2768 && y < 2912 && Math.abs(x - tabla(X15, y)) < 2.5) || (x > 3126 && x < 3214 && y > 2763 && y < 2777 && Math.abs(y - EJE15(x)) < 2.5),   /* el andén genérico va a la cota del eje y taparía el de aquí: en estos dos tramos los de ambos costados los pone este módulo */
    lote = (x, y) => dentro(x, y, LOTE);
  if (W.ways) W.ways.forEach(Q => { const n = Q.length / 2; if (n < 2 || Q.rio) return; let toca = 0, den = 0; for (let k = 0; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (x > 3080 && x < 3300 && y > 2730 && y < 2960) toca = 1; if (x > 3216 && x < 3248 && y > 2805 && y < 2870 && dentro(x - .5, y, LOTE)) den++; if (x > 3135 && x < 3148 && y > 2824 && y < 2856) den++; }
    if (!toca) return; if (Q.cls >= 5 && den) { Q.park = 1; for (const k of ['sinAnden', 'sinPoste', 'sinFarola']) Q[k] = () => true; return; }   /* rampas del parqueadero: las tiende este módulo */
    gancho(Q, 'sinAnden', ejes); for (const k of ['sinPoste', 'sinFarola']) gancho(Q, k, lote); });
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || lote(x, y); }
  const m = new Mascara(3110, 2755, 3270, 2935, 2); for (const Q of [LOTE, AND_S, AND_E]) m.poli(Q, 0); m.poli(AND_N, 0); m.aplica();
  if (META.labels) META.labels.push(['Pereira Plaza', 3182, 2818, 2]);
  const R = rnd(1515), en = (F, s, e, h, sp) => planta(F.pt(s, e), h, sp);
  for (const s of [5.5, 13, 28, 36, 43.5, 51]) en(FS, s, -.9, 6.5 + R() * 2.5, 'real'); for (const [x, y] of [[3200.4, 2773], [3206.4, 2773.8], [3213.6, 2776.4], [3219, 2781.6]]) planta([x, y], 5.5 + R() * 2, 'real');
  for (const [x, y, h] of [[3255, 2914.6, 1.4], [3144.4, 2832, 1.3], [3140.6, 2868, 1.6], [3140.2, 2874, 1.3]]) planta([x, y], h, 'arbusto');
  for (const [x, y, h, e] of [[3130.4, 2799, 5.5, 'real'], [3131.4, 2808, 6.5, 'real'], [3132.6, 2817, 6, 'real'], [3249.6, 2900.5, 7, 'almendro'], [3252.6, 2906.5, 5.5, 'real'], [3233, 2923, 7.5, 'almendro'], [3246, 2919.6, 6, 'real']]) planta([x, y], h, e);
  PPLA.ready = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(7741), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0, side: DS }, o || {})), mapa = (w, h, f, o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, side: DS, map: rep(tex(w, h, f)) }, o || {}));
  const chorreo = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = 'rgba(40,44,42,' + (.015 + R() * a) + ')'; c.fillRect(R() * w, 0, 2 + R() * 6, h); } };
  /* muro blanco con dilataciones horizontales cada metro (una vuelta, 4 m) */
  M.blanco = mapa(256, 256, (c, w, h) => { c.fillStyle = '#e9e8e3'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 900, ['rgba(80,85,80,.04)', 'rgba(255,255,255,.1)'], 10); chorreo(c, w, h, 16, .035); c.fillStyle = 'rgba(80,80,76,.42)'; for (let j = 0; j < 4; j++) c.fillRect(0, j * h / 4, w, 2); });
  /* panel dorado: hiladas de 60 cm con juntas oscuras y juntas verticales al azar (una vuelta, 4,8 m) */
  M.oro = mapa(512, 512, (c, w, h) => { const n = 8, f = h / n; for (let j = 0; j < n; j++) { let x = 0; while (x < w) { const l = w * (.25 + R() * .3), q = (R() - .5) * 12; c.fillStyle = `rgb(${214 + q},${172 + q},${112 + q})`; c.fillRect(x, j * f, l, f); c.fillStyle = 'rgba(60,45,25,.35)'; c.fillRect(x, j * f, 2, f); x += l; } c.fillStyle = 'rgba(255,240,205,.22)'; c.fillRect(0, j * f + 4, w, 3); c.fillStyle = 'rgba(48,36,20,.7)'; c.fillRect(0, j * f, w, 4); } ruido(R, c, w, h, 700, ['rgba(255,240,200,.05)', 'rgba(70,50,20,.05)'], 18); }, { roughness: .5, metalness: .15 });
  /* pañete azul grisáceo (3 m) y panel de aluminio gris de la cubierta plegada (una vuelta, 3,6 m) */
  M.azul = mapa(256, 256, (c, w, h) => { c.fillStyle = '#979b9e'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 1300, ['rgba(40,50,60,.05)', 'rgba(235,240,245,.05)'], 9); chorreo(c, w, h, 12, .02); });
  M.alum = mapa(256, 256, (c, w, h) => { c.fillStyle = '#9d9d9b'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; c.fillRect(i * w / 3, j * h / 3, w / 3, h / 3); } c.fillStyle = 'rgba(35,40,44,.5)'; for (let i = 0; i < 3; i++) { c.fillRect(i * w / 3, 0, 1.6, h); c.fillRect(0, i * h / 3, w, 1.6); } }, { roughness: .5, metalness: .2 });
  M.sofito = mapa(256, 256, (c, w, h) => { c.fillStyle = '#c3c6c6'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(60,64,66,.35)'; for (const q of [0, w / 2]) { c.fillRect(q, 0, 1.5, h); c.fillRect(0, q, w, 1.5); } c.fillStyle = '#26282a'; for (const x of [w / 4, w * 3 / 4]) { c.beginPath(); c.arc(x, h / 4, 7, 0, 6.3); c.fill(); } });
  { const t = tex(64, 64, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const g = c.createRadialGradient(16, 16, 1, 16, 16, 14); g.addColorStop(0, '#fff'); g.addColorStop(1, '#20180c'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); c.fillRect(32, 0, 32, 32); c.fillStyle = '#20180c'; c.fillRect(0, 32, w, 32); }); M.sofito.emissiveMap = rep(t); M.sofito.emissive = new THREE.Color(0xffe2b0); M.sofito.emissiveIntensity = 0; M.sofito.userData.night = .8; }
  M.madera = mapa(256, 128, (c, w, h) => { for (let k = 0; k < 16; k++) { const q = (R() - .5) * 26; c.fillStyle = `rgb(${134 + q},${90 + q * .8},${56 + q * .6})`; c.fillRect(k * 16, 0, 15, h); c.fillStyle = 'rgba(30,18,8,.6)'; c.fillRect(k * 16 + 15, 0, 1, h); } });
  M.estria = mapa(64, 64, (c, w, h) => { c.fillStyle = '#2c4038'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(160,190,175,.22)'; c.fillRect(x + 3, 0, 2, h); } }, { roughness: .5, metalness: .3 });
  M.verdeT = mapa(256, 256, (c, w, h) => { c.fillStyle = '#5c8a62'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(225,245,225,.12)'; c.fillRect(x + 3, 0, 5, h); } chorreo(c, w, h, 12, .06); }, { roughness: .5 });
  M.cafe = mapa(256, 256, (c, w, h) => { c.fillStyle = '#6a5a50'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,235,220,.1)'; c.fillRect(x + 4, 0, 4, h); } ruido(R, c, w, h, 300, ['rgba(30,30,28,.1)', 'rgba(200,190,175,.08)'], 26); });
  /* suelos */
  const piso = (w, h, f, k) => mapa(w, h, f, { roughness: .94, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2 - (k || 0), polygonOffsetUnits: -4 - (k || 0) * 2 });
  const adoq = (base, C) => (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { c.fillStyle = C[(R() * C.length) | 0]; c.fillRect((i + (j & 1) * .5) * 32 + 1, j * 16 + 1, 30, 14); } ruido(R, c, w, h, 600, ['rgba(40,30,24,.12)', 'rgba(255,230,210,.05)'], 4); };
  M.lad = piso(256, 256, adoq('#6e4a3c', ['#a05a44', '#96523e', '#aa644c', '#8c4e3c', '#a45f49'])); M.gris = piso(256, 256, adoq('#5d5852', ['#7a7269', '#716a62', '#827a70', '#6a645d'])); M.piedra = piso(256, 256, (c, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const q = (R() - .5) * 14; c.fillStyle = `rgb(${146 + q},${148 + q},${146 + q})`; c.fillRect(i * 64, j * 64, 63, 63); } ruido(R, c, w, h, 1500, ['rgba(40,42,42,.08)', 'rgba(240,240,235,.07)'], 4); });
  M.asf = piso(128, 128, (c, w, h) => { c.fillStyle = '#4b4c4d'; c.fillRect(0, 0, w, h); ruido(R, c, w, h, 2600, ['rgba(20,20,20,.16)', 'rgba(190,190,185,.08)'], 3); });
  /* barandas y pérgola recortadas: tubos grises (alto 1,05 m) y listones oscuros */
  const reja = f => { const t = rep(tex(128, 64, f)); return new THREE.MeshStandardMaterial({ map: t, alphaTest: .4, side: DS, roughness: .5, metalness: .3 }); };
  M.bar = reja((c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#9ba1a5'; for (const y of [1, 17, 32, 47]) c.fillRect(0, y, w, y === 1 ? 6 : 3.5); c.fillRect(0, 0, 6, h); });
  M.lou = reja((c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#3a3532'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 9, h); });
  M.cris = liso(0xaec9c9, { transparent: true, opacity: .3, roughness: .08, metalness: .3, depthWrite: false });
  M.osc = liso(0x25282b, { roughness: .5, metalness: .2 }); M.acero = liso(0xb9bec2, { roughness: .3, metalness: .7 }); M.bla = liso(0xe9e8e4); M.azulL = liso(0x979b9e); M.met = liso(0x8f9599, { roughness: .45, metalness: .4 }); M.conc = liso(0x9b9992); M.rojo = liso(0xc62a26, { roughness: .5 }); M.verde = mapa(128, 128, (c, w, h) => { c.fillStyle = '#5f8f2c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 1500; k++) { c.fillStyle = ['#8fbf3a', '#6fa22f', '#a9cf4c', '#41701f', '#335a1a'][(R() * 5) | 0]; c.beginPath(); c.ellipse(R() * w, R() * h, 2 + R() * 3, 1 + R() * 2, R() * 3, 0, 6.3); c.fill(); } }, { roughness: .95 }); M.bronce = liso(0x5a4630, { roughness: .45, metalness: .5 });
  M.pint = liso(0xe2b32a, { side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }); M.pinB = liso(0xd9d9d4, { side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 });
  return M;
}

/* ───────── calcas ───────── */
function calcas() {
  const A = new Lienzo(2048, 2048), R = rnd(2929), CAL = '#ffe2b0', NEG = '#23272a', ANCHA = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
  const txt = (d, t, x, y, al, col, o) => { o = o || {}; for (const [c, k] of [[d.c, col], [d.e, o.luz === undefined ? col : o.luz]]) { if (!k) continue; c.save(); c.fillStyle = k; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = (o.peso || '700') + ' ' + Math.round(al * d.sy * 1.38) + 'px ' + (o.fam || PALO); if (o.esp) c.letterSpacing = o.esp + 'px'; c.fillText(t, d.X(x), d.Y(y), (o.max || 99) * d.sx); c.restore(); } };
  const dentroL = (d, x, y, a, b, luz) => { d.grad(x, y, a, b, '#1f2629', '#45524f'); d.luz(x, y, a, b, luz); for (let q = x + .2; q < x + a - .5; q += .8 + R() * .6) { const h = b * (.2 + R() * .4), w = .4 + R() * .5; d.r(q, y, w, h, 'rgba(12,14,15,.5)'); d.luz(q, y, w, h, 'rgba(50,38,24,.5)'); } for (let q = x + .4; q < x + a - .6; q += 1.6) { d.r(q, y + b - .2, .8, .06, '#e6ebe6'); d.luz(q, y + b - .2, .8, .06, '#fff'); } d.c.fillStyle = 'rgba(200,220,225,.1)'; d.c.beginPath(); d.c.moveTo(d.X(x + a * .1), d.Y(y)); d.c.lineTo(d.X(x + a * .35), d.Y(y)); d.c.lineTo(d.X(x + a * .55), d.Y(y + b)); d.c.lineTo(d.X(x + a * .3), d.Y(y + b)); d.c.fill(); };
  const marco = (d, x, y, a, b, n, col, g) => { const t = g || .06; for (let k = 0; k <= n; k++) d.rr(x + (a - t) * k / n, y, t, b, col); d.rr(x, y, a, t, col); d.rr(x, y + b - t, a, t, col); };
  /* locales de la carrera 15 (6,9 × 3,9 m): vidriera, friso y aviso */
  const local = (k, f, col, t, o) => { o = o || {}; A.add(k, 6.9, 3.9, 62, d => { d.rr(0, 0, 6.9, 3.9, '#dedcd5'); dentroL(d, .2, 0, 6.5, 2.75, o.luz || CAL); marco(d, .2, 0, 6.5, 2.75, 5, o.marco || NEG); d.rr(.2, 2.1, 6.5, .05, o.marco || NEG); d.r(.2, 2.85, 6.5, .9, f); d.luz(.2, 2.85, 6.5, .9, o.fl || '#000'); txt(d, t, 3.45, 3.12, o.al || .36, col, { max: 5.8, fam: o.fam, peso: o.peso }); if (o.mas) o.mas(d); }); };
  const toldo = d => { for (let q = 0; q < 26; q++) d.rr(.2 + q * .25, 2.2, .25, .6, q & 1 ? '#1d1b1a' : '#e5701f'); };
  local('pana', '#e8731d', '#17130f', 'PANAMERICANA', { al: .4, fam: ANCHA, peso: '900', mas: toldo, fl: '#8a3d08' }); local('como', '#f1efe9', '#3b3f45', 'Comodísimos', { al: .42, fl: '#55534e' }); local('raiz', '#f0c51d', '#1f6b3c', 'Raíz Constructora', { fl: '#7a620a', marco: '#dfe1df' }); local('fine', '#14315c', '#f4f4f0', 'Finesa', { al: .42 }); local('sura', '#e6e9ea', '#1b3f98', 'SURA', { al: .44, fam: ANCHA, peso: '900', fl: '#4a4c50', marco: '#9aa0a4' });
  local('mode', '#2a2d30', '#e9e4d8', 'Moda y calzado', { al: .34 }); local('cafe', '#5a3a26', '#f1e2c4', 'Café y postres', { al: .34 });
  A.add('ofi', 5, 3.6, 60, d => { dentroL(d, 0, 0, 5, 3.6, '#f1ead2'); marco(d, 0, 0, 5, 3.6, 4, '#8f979b'); d.rr(0, 2.4, 5, .06, '#8f979b'); });
  /* terraza del segundo piso: vidriera y panel de madera (6,9 × 3,2 m) */
  A.add('terr', 6.9, 3.2, 60, d => { d.rr(0, 0, 6.9, 3.2, '#dddbd4'); dentroL(d, .1, 0, 4.4, 2.6, '#e8bf80'); marco(d, .1, 0, 4.4, 2.6, 4, NEG); for (let q = 0; q < 14; q++) d.rr(4.6 + q * .157, 0, .14, 3.1, ['#8d5d3a', '#7d5233', '#966642'][q % 3]); });
  /* el letrero: los dos recuadros desfasados */
  const pp = (k, col, luz) => A.add(k, 6, 2.7, 70, d => { const c = (x, y, a, b) => { for (const [q, l] of [[x, 0], [x + a - .07, 0]]) { d.r(q, y, .07, b, col); d.luz(q, y, .07, b, luz); } for (const q of [y, y + b - .07]) { d.r(x, q, a, .07, col); d.luz(x, q, a, .07, luz); } }; c(.05, 1.28, 4.3, 1.3); c(1.7, .08, 4.2, 1.3); txt(d, 'PEREIRA', 2.2, 1.6, .62, col, { luz, max: 3.8 }); txt(d, 'PLAZA', 3.8, .42, .62, col, { luz, max: 3.7 }); });
  pp('ppn', '#2b2520', '#ffdf9e'); pp('ppb', '#f3f2ec', '#fff6e0');
  A.add('segu', 7, 1.1, 60, d => { d.rr(0, 0, 7, 1.1, '#f1f2f2'); txt(d, 'SEGUROS SURA', 3.5, .32, .46, '#1b3f98', { max: 6.4 }); });
  A.add('cols', 11, 1.1, 60, d => { d.r(0, 0, 11, 1.1, '#1c63b4'); d.luz(0, 0, 11, 1.1, '#123f78'); for (const x of [0, 10.3]) { d.r(x, 0, .7, 1.1, '#f3c51c'); d.luz(x, 0, .7, 1.1, '#a5820c'); } txt(d, 'mercado Colsubsidio', 5.5, .36, .44, '#fbfbf8', { max: 8.8 }); });
  A.add('colv', 11, 3, 50, d => { dentroL(d, 0, 0, 11, 3, '#fff0cc'); for (let q = .4; q < 10; q += .5) for (let s = .3; s < 1.5; s += .35) { const k = ['#b8452f', '#d6a52a', '#3f7f54', '#3d64a0', '#c9c4b8'][(R() * 5) | 0]; d.r(q, s, .38, .24, k); d.luz(q, s, .38, .24, k); } marco(d, 0, 0, 11, 3, 8, '#c5cacc'); });
  A.add('donb', 6, .8, 60, d => { d.rr(0, 0, 6, .8, '#17181a'); txt(d, 'Don Buñuelo', 3, .24, .36, '#f5f3ea', { max: 5 }); });
  A.add('cafv', 9, 2.9, 50, d => { dentroL(d, 0, 0, 9, 2.9, '#ffd79a'); d.r(1, 0, 5, 1.05, '#c9b48c'); d.luz(1, 0, 5, 1.05, '#6b5836'); d.r(1, 1.05, 5, .5, '#e0b05a'); d.luz(1, 1.05, 5, .5, '#e6b45c'); marco(d, 0, 0, 9, 2.9, 4, NEG); });
  A.add('gara', 6.2, 3.7, 50, d => { d.rr(0, 0, 6.2, 3.7, '#7d8a97'); d.grad(.3, 0, 5.6, 2.7, '#131517', '#2b2e2f'); for (let q = 0; q < 3; q++) { d.r(.9 + q * 1.8, 2.3, .9, .06, '#dfe6e2'); d.luz(.9 + q * 1.8, 2.3, .9, .06, '#f2f5e8'); } d.r(.3, 2.85, 5.6, .75, '#e8731d'); d.luz(.3, 2.85, 5.6, .75, '#8a3d08'); txt(d, 'PANAMERICANA', 3.1, 3.06, .33, '#17130f', { fam: ANCHA, peso: '900', max: 5 }); });
  A.add('port', 5.4, 3, 44, d => { d.grad(0, 0, 5.4, 3, '#0f1113', '#26292a'); for (let q = 0; q < 6; q++) d.r(q * .9, 2.7, .45, .3, '#e2b32a'); d.r(1.6, 1.9, 2.2, .3, '#14315c'); txt(d, 'PARQUEADERO', 2.7, 1.98, .14, '#f4f4f0'); });
  A.add('puer', 6, 3, 60, d => { dentroL(d, 0, 0, 6, 3, '#ffe6b8'); marco(d, 0, 0, 6, 3, 6, '#1a1c1e'); d.rr(0, 2.3, 6, .07, '#1a1c1e'); for (const x of [2.85, 3.1]) d.r(x, .9, .04, .6, '#c9ccce'); });
  A.add('oxxo', 11, .8, 56, d => { d.r(0, 0, 11, .8, '#c8241f'); d.luz(0, 0, 11, .8, '#7d120f'); d.r(0, 0, 11, .1, '#f0b81c'); d.luz(0, 0, 11, .1, '#a87c08'); for (const x of [2.6, 8.4]) txt(d, 'OXXO', x, .24, .4, '#fbfaf4', { fam: ANCHA, peso: '900' }); });
  A.add('oxv', 6, 2.6, 56, d => { dentroL(d, 0, .5, 6, 2.1, '#fff2d0'); for (let q = .3; q < 5.6; q += .4) for (const s of [.7, 1.05]) { const k = ['#b8452f', '#d6a52a', '#3f7f54', '#3d64a0'][(R() * 4) | 0]; d.r(q, s, .3, .24, k); d.luz(q, s, .3, .24, k); } d.rr(0, 0, 6, .5, '#33373a'); marco(d, 0, .5, 6, 2.1, 4, '#2a2d30'); });
  /* ventanas de la calle 16, hendidura de vidrio y bloque azul */
  A.add('vpar', 2.6, 1.6, 50, d => { d.rr(0, 0, 2.6, 1.6, '#c9c8c2'); for (const x of [.08, 1.36]) { d.grad(x, .08, 1.16, 1.44, '#28343a', '#51636a'); if (R() < .6) d.luz(x, .08, 1.16, 1.44, '#d9b578'); d.r(x, 1.36, 1.16, .16, 'rgba(0,0,0,.35)'); } });
  A.add('vcaf', 2.1, 1.7, 50, d => { d.rr(0, 0, 2.1, 1.7, '#a9a8a2'); d.r(.12, .1, 1.86, 1.5, '#5d4633'); d.luz(.12, .1, 1.86, 1.5, '#3a2814'); for (let y = .14; y < 1.56; y += .09) d.r(.12, y, 1.86, .03, 'rgba(25,15,8,.55)'); d.r(.12, 1.4, 1.86, .2, 'rgba(0,0,0,.4)'); });
  A.add('vent', 1.3, .4, 50, d => { d.rr(0, 0, 1.3, .4, '#8d8f8e'); for (let y = .05; y < .36; y += .08) d.r(.05, y, 1.2, .04, '#3a3d3e'); });
  A.add('cort', 7, 11.5, 40, d => { for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { const q = R() * 18; d.grad(i * 1.4, j * 1.44, 1.4, 1.44, `rgb(${74 + q},${98 + q},${106 + q})`, `rgb(${46 + q},${64 + q},${72 + q})`); if (R() < .45) d.luz(i * 1.4, j * 1.44, 1.4, 1.44, '#d6b27a'); } for (let i = 0; i <= 5; i++) d.rr(clamp(i * 1.4 - .03, 0, 6.94), 0, .06, 11.5, '#c6cbce'); for (let j = 0; j <= 8; j++) d.rr(0, clamp(j * 1.44 - .03, 0, 11.44), 7, .06, '#c6cbce'); });
  A.add('band', 6, 1.5, 44, d => { d.rr(0, 0, 6, 1.5, '#5b656e'); for (let q = 0; q < 5; q++) { d.grad(.08 + q * 1.18, .08, 1.12, 1.34, '#2b383f', '#56686f'); if (R() < .5) d.luz(.08 + q * 1.18, .08, 1.12, 1.34, q & 1 ? '#e2c48c' : '#cfd8dc'); } });
  A.add('afi', 4.2, 6.4, 40, d => { d.grad(0, 0, 4.2, 6.4, '#f39a2b', '#e25a1c'); d.luz(0, 0, 4.2, 6.4, '#4a2006'); d.aro(2.1, 3.7, 1.25, '#fbe3b0', .16); d.aro(2.1, 3.7, .8, '#fff4dc', .1); d.r(1.5, 3.2, 1.2, 1, '#c8241f'); d.r(1.4, 4.2, 1.4, .22, '#fff4dc'); d.r(2.02, 3.2, .16, 1.22, '#fff4dc'); txt(d, 'Todo', 2.1, 1.5, .5, '#fff8ea', { luz: '#8a7a60' }); txt(d, 'en un lugar', 2.1, .8, .38, '#fff8ea', { luz: '#8a7a60', max: 3.6 }); });
  /* Circunvalar: banco, hotel, portada, escaleras */
  A.add('banc', 10.5, 2.7, 50, d => { dentroL(d, 0, 0, 10.5, 2.7, '#e9e6d2'); marco(d, 0, 0, 10.5, 2.7, 7, '#a7acaf'); d.rr(0, 1.95, 10.5, .75, '#12264f'); txt(d, 'Banco de Bogotá', 3.2, 2.16, .34, '#f5f5f1', { max: 5 }); txt(d, 'DECAMERON', 8, 2.18, .3, '#f5f5f1', { max: 3.6 }); });
  A.add('afis', 2, 1.5, 50, d => { d.grad(0, 0, 2, 1.5, '#2f8fc4', '#e8d8a8'); d.luz(0, 0, 2, 1.5, '#38505a'); d.r(.2, .2, 1.6, .3, '#f4f1e6'); d.aro(1.4, 1.05, .2, '#f7d24a', .12); });
  A.add('negr', 11, 6.4, 24, d => { d.rr(0, 0, 11, 6.4, '#1c1e20'); for (let q = 0; q < 11; q += 1.2) d.r(q, 0, .04, 6.4, '#2c2f32'); });
  A.add('porc', 6.4, 5, 50, d => { dentroL(d, 0, 0, 6.4, 5, '#ffdfa8'); marco(d, 0, 0, 6.4, 5, 5, '#1b1d1f'); for (const y of [2.4, 3.7]) d.rr(0, y, 6.4, .08, '#1b1d1f'); });
  A.add('esca', .9, 4.4, 44, d => { d.r(0, 0, .9, 4.4, '#c8241f'); d.r(.06, .06, .78, 4.28, '#f2f0ea'); d.luz(0, 0, .9, 4.4, '#3a3532'); d.r(.06, 3.5, .78, .84, '#c8241f'); 'ESCALERAS'.split('').forEach((q, i) => txt(d, q, .45, 3.1 - i * .37, .22, '#c8241f', { luz: null })); });
  A.add('nopa', .6, .6, 80, d => { d.rr(0, 0, .6, .6, '#f3f3ef'); d.aro(.3, .3, .22, '#c8241f', .05); txt(d, 'P', .3, .18, .22, '#1b1d1f', { luz: null }); d.linea(.15, .45, .45, .15, '#c8241f', .05); });
  A.add('taxi', 3.4, 1, 50, d => { txt(d, 'TAXIS', 1.7, .2, .55, '#e8c22a', { luz: null, peso: '900' }); });
  return A;
}

/* ───────── geometría ───────── */
export function buildPereiraPlaza() {
  if (!PPLA.ready) return; const O = new Obra('pereiraplaza'), M = materiales(), A = calcas(), cal = A.mat(.9), D = O.buf(cal, false, 1), K = kit(O), { p3 } = K; TRK.nightMats = (TRK.nightMats || []).concat([cal, M.sofito]);
  const B = m => O.buf(m), Q0 = Z + 5.7, Q1 = Z + 6.2, ZR = Z + 12.6, ZP = Z + 13.4, ZQ = Z + 9.4, ZO = Z + 10.6, ZA = .24, R = rnd(31), ejes = caja([S(0, 0), S(65, 0), S(65, 40), S(0, 40)]);
  /* muro de a a b (fuera, a la derecha), caja en un tramo, calca centrada en s y losa plana con su canto */
  const muro = (m, a, b, z0, z1, t, z1b) => K.pano(B(m), a, b, z0, z1, z1b === undefined ? z1 : z1b, t || 4), cad = (m, P, z0, z1, t, cierra) => { for (let k = 0; k < P.length - (cierra ? 0 : 1); k++) muro(m, P[k], P[(k + 1) % P.length], z0, z1, t); };
  const caj = (m, F, s0, s1, e0, e1, z0, z1, t) => { const q = [F.pt(s0, e0), F.pt(s1, e0), F.pt(s1, e1), F.pt(s0, e1)]; cad(m, q, z0, z1, t || 3, true); for (const z of [z0, z1]) B(m).quad(p3(q[0], z), p3(q[1], z), p3(q[2], z), p3(q[3], z), [s0 / 3, e0 / 3, s1 / 3, e0 / 3, s1 / 3, e1 / 3, s0 / 3, e1 / 3]); };
  const pon = (k, F, s, z, w, e) => { const m = A.m[k], a = w || m[0], h = m[1] * a / m[0], p = F.pt(s - a / 2, e === undefined ? -.05 : e), q = F.pt(s + a / 2, e === undefined ? -.05 : e); D.quad(p3(p, z), p3(q, z), p3(q, z + h), p3(p, z + h), A.uv(k)); };
  const losa = (m, P, z0, z1, mc, t) => { for (const z of [z0, z1]) O.tapa(P, null, z, m, t || 4, ejes); cad(mc || m, P, z0, z1, t || 4, true); };
  const baranda = (P, z) => { for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, zf = typeof z === 'function' ? z : () => z; B(M.bar).quad(p3(a, zf(a)), p3(b, zf(b)), p3(b, zf(b) + 1.05), p3(a, zf(a) + 1.05), [0, 0, L, 0, L, 1, 0, 1]); } };
  const columna = (p, z1, r) => { const z = suelo(p[0], p[1]) - .4; cyl(O.parts, p, z, r || .42, r || .42, z1 - z, M.bla, 18); cyl(O.parts, p, z1 - 1.15, (r || .42) + .03, (r || .42) + .03, .4, M.acero, 18, false); };
  const jardinera = (F, s0, s1, e0, e1, z, h, pie) => { caj(M.azul, F, s0, s1, e0, e1, z - (pie === undefined ? 1.2 : pie), z + h); caj(M.verde, F, s0 + .15, s1 - .15, e0 + .15, e1 - .15, z + h - .1, z + h + .35); };

  /* 1. el suelo: ladrillo al sur, adoquín gris al oriente y al norte, bahía de carros, rampa y bordillos */
  O.losa(AND_S, null, ZA, M.lad, 2); O.losa(AND_O, null, ZA, M.lad, 2); O.losa(AND_O2, null, ZA - .03, M.lad, 2); O.losa(AND_E, null, ZA, M.gris, 2.4); O.losa(AND_N, null, ZA, M.gris, 2.4); O.losa(RAMPA, null, .3, M.asf, 3); O.cinta([[3131.4, 2822.6], [3135.4, 2826.6], [3138.4, 2831.5], [3139.6, 2840], [3140.4, 2847.5], [3142.6, 2850.6], [3145.4, 2850.4]], 1.8, ZA + .06, M.asf, 3);
  for (const P of [[[3126.6, 2790], [3125.5, 2778.2], [3197.4, 2770.3], [3217.5, 2768.3], bord(X15, 2776, -3), bord(X15, 2800, -3), bord(X15, 2812, -3)], [bord(X15, 2817, -3), bord(X15, 2841, -3), bord(X15, 2862.6, -3)], [bord(X15, 2872.5, -3), bord(X15, 2890, -3), bord(X15, 2912, -3)]]) K.valla(B(M.conc), P, .5, 2, p => suelo(p[0], p[1]) - .5 + ZA, .18);
  for (const P of [[2772, 2790, 2801, 2812, 2826, 2841, 2853, 2866, 2890, 2911].map(y => bord(X15, y, 4.15)), [3127, 3150, 3175, 3197, 3211].map(x => [x, EJE15(x) - 3.95])]) { O.cinta(P, .95, ZA, M.gris, 2.4); for (const e of [-.98, .98]) { const Q = P.map((q, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], T = tramo(a, b); return [q[0] + T.n[0] * e, q[1] + T.n[1] * e]; }); K.valla(B(M.conc), Q, .5, 2, p => suelo(p[0], p[1]) - .5 + ZA, .12); } }
  { const bahia = [S(8, -6), S(52, -5.9), S(52, -1.9), S(8, -1.9)]; O.losa(bahia, null, ZA + .02, M.gris, 2); for (let k = 0; k <= 16; k++) O.losa([S(8.3 + k * 2.65, -5.9), S(8.42 + k * 2.65, -5.9), S(9.82 + k * 2.65, -2), S(9.7 + k * 2.65, -2)], null, ZA + .04, M.pinB, 2);
    for (const k of [0, 1, 3, 4, 5, 7, 8, 10, 11, 12, 14, 15]) { const p = S(10.4 + k * 2.65, -3.95); O.carro(p, [FS.u[0] * .34 - FS.n[0] * .94, FS.u[1] * .34 - FS.n[1] * .94], k, suelo(p[0], p[1]) + ZA + .04); } }
  { const P = [bord(X15, 2846, -5), bord(X15, 2846, -3.05), bord(X15, 2857, -3.05), bord(X15, 2857, -5)]; for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) % 4], t = tramo(a, b); O.losa([t.pt(0, 0), t.pt(t.L, 0), t.pt(t.L, .14), t.pt(0, .14)], null, .18, M.pint, 2); } const c = bord(X15, 2851.5, -4), z = suelo(c[0], c[1]) + .21, u = tramo(bord(X15, 2849, 0), bord(X15, 2855, 0)).u, v = [u[1], -u[0]], q = (s, e) => p3([c[0] + u[0] * s + v[0] * e, c[1] + u[1] * s + v[1] * e], z + s * u[1] * .072); D.quad(q(-1.7, .5), q(1.7, .5), q(1.7, -.5), q(-1.7, -.5), A.uv('taxi')); }

  /* 2. carrera 15: arcada, locales, terraza y pérgola */
  { const ord = ['pana', 'pana', 'como', 'raiz', 'fine', 'mode', 'sura'], n = 7, F = tramo(S(4, 5), S(53, 5)), w = F.L / n;
    for (let k = 0; k < n; k++) { const s = (k + .5) * w, p = F.pt(s, 0), z = suelo(p[0], p[1]) + ZA; muro(M.blanco, F.pt(k * w, 0), F.pt((k + 1) * w, 0), z - 2, Q0); pon(ord[k], F, s, z); pon('terr', F, s, Q1); }
    for (let k = 0; k <= n; k++) columna(S(4.4 + k * w * .994, .6), Z + 9.6);
    muro(M.blanco, F.pt(0, 0), F.pt(F.L, 0), Q1, ZP); losa(M.bla, [S(1.4, 0), S(53, 0), S(53, 5), S(4, 5), [3133.7, 2792.2]], Q0, Q1, M.blanco);
    caj(M.blanco, FS, 0, 53, .1, 1.1, Z + 9.6, Z + 10.5, 4); { const L = 49 / 3; B(M.lou).quad(p3(S(4, 1), Z + 10.1), p3(S(53, 1), Z + 10.1), p3(S(53, 5), Z + 10.1), p3(S(4, 5), Z + 10.1), [0, 0, L, 0, L, 1, 0, 1]); }
    baranda([S(1.6, .12), S(53, .12)], Q1); for (let k = 0; k < 6; k++) jardinera(FS, 5.4 + k * w, 8.2 + k * w, .3, .95, Q1, .5, 0);
    /* la columna suelta de la esquina de la calle 16 y el marco del vacío */
    columna([3133.8, 2785.9], ZP - .6, .62); const q = [[3133, 2785], S(5, 0), S(5, 5.2), [3133.7, 2792.6]]; cad(M.blanco, q, ZP - .8, ZP, 4, true); cad(M.blanco, [q[3], q[2], S(5, 1), [3134, 2786]], ZP - .8, ZP, 4, true);
    muro(M.blanco, [3133.7, 2792.2], S(4, 5), Z - 4, ZP); muro(M.blanco, S(5, .4), S(5, 5), Z + 10.5, ZP); }

  /* 3. la esquina redonda: vidriera de oficinas, tambor dorado, terraza alta y anillo */
  { const V = arco(5), C = arco(.75), N = V.length; for (let k = 0; k < N - 1; k++) { const F = tramo(V[k], V[k + 1]), z = suelo(V[k][0], V[k][1]) + ZA, r = A.uv('ofi'); muro(M.bla, V[k], V[k + 1], z - 2, Q0); const h = Math.min(3.5, Q0 - z - .1), f = k / (N - 1) * 5 % 1, u0 = lerp(r[0], r[2], f), u1 = lerp(r[0], r[2], Math.min(1, f + F.L / 5)); D.quad(p3(F.pt(0, -.05), z), p3(F.pt(F.L, -.05), z), p3(F.pt(F.L, -.05), z + h), p3(F.pt(0, -.05), z + h), [u0, r[1], u1, r[1], u1, r[5], u0, r[5]]); }
    for (const k of [1, 3, 6, 9, 12, 14]) columna(C[Math.min(k, N - 1)], Q0);
    const G0 = arco(0), T0 = [...G0, [3215.8, 2791], ...arco(5.2).reverse()], cinta = (P, m, z0, z1, t) => { let s = 0; for (let k = 0; k < P.length - 1; k++) { const l = Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]); B(m).quad(p3(P[k], z0), p3(P[k + 1], z0), p3(P[k + 1], z1), p3(P[k], z1), [s / t, z0 / t, (s + l) / t, z0 / t, (s + l) / t, z1 / t, s / t, z1 / t]); s += l; } };
    O.tapa(T0, null, Q0, M.bla, 4, ejes); O.tapa(T0, null, ZO - .1, M.azul, 4, ejes); cinta(G0, M.oro, Q0 - .15, ZO, 4.8); muro(M.oro, S(53, 5), S(53, 0), Q0, ZO, 4.8); muro(M.oro, G0[N - 1], [3218.7, 2786.9], Q0 - 4, ZO, 4.8); muro(M.bla, V[N - 1], G0[N - 1], Z - 1, Q0);
    muro(M.blanco, arco(3.2)[N - 1], [3218.7, 2786.9], ZO - .1, ZP); baranda(arco(.15), ZO); const I = arco(3.2); cinta(I, M.azul, ZO - .1, Z + 14, 3); muro(M.azul, S(53, 5), I[0], ZO - .1, Z + 14, 3); for (let k = 1; k < N - 1; k += 2) { const F = tramo(I[k], I[k + 1]), a = F.pt(F.L / 2 - .75, -.04), b = F.pt(F.L / 2 + .75, -.04); B(M.osc).quad(p3(a, ZO + .2), p3(b, ZO + .2), p3(b, ZO + 2.4), p3(a, ZO + 2.4)); }
    const alero = [...arco(1.6), [3217.6, 2792], [3205, 2806], S(56, 18), S(53, 6)]; losa(M.bla, alero, Z + 14, Z + 14.4, M.met); for (const k of [2, 5, 8, 11, 14]) cyl(O.parts, arco(1.9)[k], ZO - .1, .12, .12, 3.5, M.met, 10);
    /* el letrero, sobre el lomo del tambor */
    { const P = arco(-.12), r = A.uv('ppn'), L = []; let s = 0; for (let k = 4; k <= 9; k++) { if (k > 4) s += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); L.push(s); } const an = 7.4, e0 = (s - an) / 2; for (let k = 0; k < 5; k++) { const c0 = clamp((L[k] - e0) / an, 0, 1), c1 = clamp((L[k + 1] - e0) / an, 0, 1); if (c1 <= c0) continue; const w = L[k + 1] - L[k], m = q => K.mix(P[4 + k], P[5 + k], (e0 + q * an - L[k]) / w), a = m(c0), b = m(c1), z0 = Z + 6.6, z1 = z0 + 3.33; D.quad(p3(a, z0), p3(b, z0), p3(b, z1), p3(a, z1), [lerp(r[0], r[2], c0), r[1], lerp(r[0], r[2], c1), r[1], lerp(r[0], r[2], c1), r[5], lerp(r[0], r[2], c0), r[5]]); } }
    /* plazoleta: jardinera redonda con la escultura (una figura de mujer, en bronce) y bancas */
    const c = [3207.6, 2773.6], z = suelo(c[0], c[1]); cyl(O.parts, c, z - .6, 1.9, 1.9, 1.15, M.azulL, 28); cyl(O.parts, c, z + .5, 1.7, 1.6, .25, M.verde, 20); cyl(O.parts, c, z + .5, .42, .36, .7, M.conc, 12); cyl(O.parts, c, z + 1.2, .34, .15, .95, M.bronce, 10); cyl(O.parts, c, z + 2.1, .16, .22, .55, M.bronce, 10); cyl(O.parts, c, z + 2.68, .11, .12, .28, M.bronce, 10); beam(O.parts, p3([c[0] - .2, c[1]], z + 2.55), p3([c[0] - .5, c[1] - .2], z + 3.1), .09, .09, M.bronce); beam(O.parts, p3([c[0] + .2, c[1]], z + 2.55), p3([c[0] + .4, c[1] - .25], z + 2), .09, .09, M.bronce);
    for (const [x, y] of [[3203, 2774.2], [3212.6, 2774.8], [3216.5, 2779.6]]) { const q = suelo(x, y); box(O.parts, [x, y], q + .1, 1.7, .45, .48, FS.u, M.conc); } }

  /* 4. calle 16: muro blanco con vitrinas y ventanas en pareja, hendidura de vidrio, bloque de ventanas hundidas y muro del afiche */
  { const zB = Z - 4; let F = tramo([3137.5, 2823.5], [3133.7, 2792.2]); muro(M.blanco, F.pt(0, 0), F.pt(F.L, 0), zB, ZP); for (let k = 0; k < 3; k++) { const s = 13.4 + k * 7.1, p = F.pt(s, 0); pon('pana', F, s, suelo(p[0], p[1]) + .2, 6.2); } for (let k = 0; k < 7; k++) pon('vpar', F, 3.4 + k * 4.1, Z + 7.3); pon('segu', F, 7.5, Z + 10.4);
    F = tramo([3143.1, 2827.8], [3137.5, 2823.5]); { const r = A.uv('cort'), a = F.pt(0, 0), b = F.pt(F.L, 0), a1 = F.pt(0, -1.1), b1 = F.pt(F.L, -1.1), z0 = Z - .6, z1 = Z + 14.2; D.quad(p3(a, z0), p3(b, z0), p3(b1, z1), p3(a1, z1), r); for (const [p, q] of [[a, a1], [b, b1]]) B(M.bla).tri(p3(p, z0), p3(q, z1), p3(p, z1)); B(M.bla).quad(p3(a1, z1), p3(b1, z1), p3(b, z1), p3(a, z1)); muro(M.bla, b, a, ZR, z1); muro(M.bla, a, b, zB, z0); }
    F = tramo([3146.6, 2858.4], [3143.1, 2827.8]); muro(M.blanco, F.pt(0, 0), F.pt(F.L, 0), zB, ZP); for (let k = 0; k < 8; k++) { const s = 3 + k * 3.55; pon('vcaf', F, s, Z + 6.2); caj(M.bla, F, s - 1.2, s + 1.2, -.28, 0, Z + 7.95, Z + 8.1); caj(M.bla, F, s - 1.2, s + 1.2, -.28, 0, Z + 6.05, Z + 6.2); if (k > 1) pon('vent', F, s, Z + 4.6); } { const p = F.pt(8, 0), z = suelo(p[0], p[1]); pon('port', F, 8, z + .05); }
    for (let k = 0; k < 2; k++) jardinera(F, 14 + k * 8, 20.5 + k * 8, -1.5, -.2, suelo(...F.pt(17 + k * 8, -.8)), .7);
    F = tramo([3142, 2865.4], [3146.6, 2858.4]); muro(M.blanco, F.pt(0, 0), F.pt(F.L, 0), zB, ZP); pon('afi', F, 4.2, Z + 5.4); const p = F.pt(1.2, 0), z = suelo(p[0], p[1]) + .1; B(M.osc).quad(p3(F.pt(.7, -.05), z), p3(F.pt(1.7, -.05), z), p3(F.pt(1.7, -.05), z + 2.2), p3(F.pt(.7, -.05), z + 2.2));
    cad(M.blanco, [[3159.1, 2867.4], [3150.8, 2877.1], [3143.1, 2877.8], [3142, 2865.4]], zB, ZP); }

  /* 5. cubiertas: teja café, franja verde traslúcida, bandas blancas, los dos faldones verdes junto a la terraza del hotel */
  { O.tapa(CUERPO, null, ZR, M.cafe, 4, ejes); cad(M.blanco, CUERPO.slice(22, 32), Z + 9, ZP); 
    const F = tramo([0, 0], [1, 0]), el = (m, x0, y0, x1, y1, h) => caj(m, F, x0, x1, y0, y1, ZR - .1, ZR + h, 4); el(M.verdeT, 3140.8, 2794, 3147.6, 2824, .9); el(M.bla, 3171.5, 2799, 3177.5, 2822, .7); el(M.bla, 3177.5, 2813.5, 3208, 2820.5, .5); el(M.bla, 3148.5, 2792.4, 3169, 2794.4, .6); el(O.T.gris, 3178, 2822, 3208, 2846, .25); el(M.verdeT, 3143.8, 2836, 3160, 2845, .5); el(O.T.gris, 3160, 2828, 3174, 2834, .8);
    const fald = Q => { const z = [14.5, 14.5, 13, 13].map(h => Z + h); B(M.verdeT).quad(p3(Q[0], z[0]), p3(Q[1], z[1]), p3(Q[2], z[2]), p3(Q[3], z[3]), [0, 0, 5, 0, 5, 3, 0, 3]); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; B(M.bla).quad(p3(Q[k], ZR), p3(Q[j], ZR), p3(Q[j], z[j]), p3(Q[k], z[k])); } }; fald([[3164.6, 2870.3], [3179.4, 2857], [3169.6, 2846], [3157.5, 2862.5]]); fald([[3190.2, 2857.4], [3203, 2866.6], [3214.6, 2855.6], [3196.4, 2840.6]]);
    for (const [x, y] of [[3186, 2800], [3192, 2800], [3160, 2806], [3184, 2830], [3199, 2832], [3166, 2824]]) { box(O.parts, [x, y], ZR, 2, 1.5, 1.4, [1, 0], M.met); cyl(O.parts, [x, y], ZR + 1.4, .5, .5, .15, M.osc, 12, false); } for (const x of [3151, 3154]) cyl(O.parts, [x, 2851], ZR, 1.1, 1.1, 2, M.bla, 14); }

  /* 6. calle 15: muro blanco, café, garaje, plataforma, escalera y cubierta plegada */
  { muro(M.blanco, [3218.7, 2786.9], [3220.1, 2801.2], Z - 1, ZP); let F = tramo([3220.1, 2801.2], [3221, 2811.5]); muro(M.blanco, F.pt(0, 0), F.pt(F.L, 0), Z, ZP); const zc = Z + 4.9; pon('cafv', F, 5.1, zc);
    caj(M.azul, F, -.6, F.L, -3, 0, Z + 8.1, Z + 8.45); caj(M.bla, F, -.6, F.L, -3.1, -3, Z + 7.6, Z + 8.5); { const p = F.pt(5, -3.15); K.rotulo(D, A, 'donb', p, F.n, 6, .8, Z + 7.65); }
    caj(M.conc, F, -.4, F.L - .6, -2.6, 0, Z + 2.6, zc); caj(M.azul, F, -.4, F.L - 2.2, -2.9, -2.6, Z + 2.6, zc + .6); baranda([F.pt(-.4, -2.75), F.pt(F.L - 2.2, -2.75)], zc + .3); for (const s of [1.4, 4, 6.6]) { const p = F.pt(s, -1.5); cyl(O.parts, p, zc, .05, .05, .72, M.osc, 6, false); cyl(O.parts, p, zc + .72, .42, .42, .04, M.bla, 14); for (const e of [-.65, .65]) box(O.parts, F.pt(s + e, -1.5), zc, .4, .4, .45, F.u, M.osc); } for (const s of [0, 4.6, 9.4]) cyl(O.parts, F.pt(s, -2.75), zc - 1, .07, .07, 4.2, M.met, 8);
    F = tramo([3221, 2811.5], [3219.5, 2817.7]); muro(M.azul, F.pt(0, 0), F.pt(F.L, 0), Z, ZR); pon('gara', F, F.L / 2, suelo(...F.pt(3, -1)) + .05, 6);
    /* plataforma: piso de piedra, muros azules y barandas */
    O.tapa(PODIO, null, ZQ, M.piedra, 2, ejes); O.tapa(PODIO, null, ZQ - .45, M.bla, 4, ejes); cad(M.alum, PODIO.slice(0, 3), ZQ - .75, ZQ + .1); cyl(O.parts, [3222.4, 2811.9], ZQ - .8, .95, .95, 2.1, M.estria, 20);
    muro(M.azul, [3219.5, 2818.3], PODIO[2], Z + 3, ZQ, 3); cad(M.azul, PODIO.slice(2, 10), Z + 4, ZQ, 3); muro(M.azul, PODIO[9], PODIO[10], Z + 4, ZQ, 3); baranda(PODIO.slice(0, 4), ZQ); baranda(PODIO.slice(4, 6), ZQ);
    /* escalera exterior, pegada al muro: sube hacia el norte */
    { const T = tramo([lin(2818.6) - 1.55, 2818.6], [lin(2826) - 1.4, 2826]), z0 = suelo(...T.pt(0, 0)) + .1, n = Math.round((ZQ - z0) / .17), l = (T.L + .05) / n; for (let k = 0; k < n; k++) caj(M.conc, T, k * l, (k + 1) * l + .02, -1.15, 1.05, Z + 4, z0 + (k + 1) * (ZQ - z0) / n); const a = T.pt(0, -1.1), b = T.pt(T.L, -1.1); B(M.bar).quad(p3(a, z0), p3(b, ZQ), p3(b, ZQ + 1.05), p3(a, z0 + 1.05), [0, 0, 4, 0, 4, 1, 0, 1]); caj(M.azul, T, 0, T.L, -1.3, -1.15, Z + 4, z0 + .2); }
    /* gradas de la entrada */
    { const T = tramo([lin(2846) - 2.6, 2846], [lin(2856.4) - 2.6, 2856.4]); for (let k = 0; k < 9; k++) caj(M.conc, T, 0, T.L, -(k + 1) * .33, -k * .33, Z + 6, ZQ - (k + 1) * .17); }
    /* frente de la plataforma: supermercado, droguería y la entrada dorada */
    F = tramo([3219.5, 2817.7], [3217.8, 2851]); muro(M.azul, F.pt(0, 0), F.pt(F.L, 0), ZQ - 1, Z + 18, 3, Z + 14.4); pon('colv', F, 14, ZQ + .05, 13); pon('cols', F, 14, ZQ + 3.7, 13); pon('ofi', F, 4, ZQ + .05, 4.6);
    { const E = tramo([3222.2, 2844.5], [3222.6, 2856.4]); muro(M.oro, E.pt(0, 0), E.pt(E.L, 0), ZQ, Z + 13.6, 4.8); for (const s of [0, E.L]) muro(M.oro, s ? E.pt(s, 0) : E.pt(s, 5), s ? E.pt(s, 5) : E.pt(s, 0), ZQ, Z + 13.6, 4.8); pon('puer', E, 7.6, ZQ + .02, 6.4); pon('ppn', E, 2.5, ZQ + 1.6, 4); for (const s of [1, 4, 11.4]) { const p = E.pt(s, -.8); cyl(O.parts, p, ZQ, .28, .4, .7, M.osc, 12); for (let q = 0; q < 3; q++) cyl(O.parts, p, ZQ + .7 + q * .45, .55 - q * .13, .3 - q * .1, .5, M.verde, 9); } }
    /* la tienda de la esquina */
    { const a = [3225.4, 2857.2], b = [lin(2857.2) - 1, 2857.2], c = [3239.3, 2863.6], d = [3225.4, 2865]; for (const [p, q, n] of [[a, b, 1], [b, c, 1], [c, d, 1], [d, a, 0]]) { const T = tramo(p, q); muro(M.osc, p, q, ZQ, Z + 13.6); if (n) { const m = Math.max(1, Math.round(T.L / 6)), w = T.L / m; for (let k = 0; k < m; k++) { const r = A.uv('oxv'), x = T.pt(k * w, -.45), y = T.pt((k + 1) * w, -.45), x1 = T.pt(k * w, -.05), y1 = T.pt((k + 1) * w, -.05); D.quad(p3(x1, ZQ), p3(y1, ZQ), p3(y, ZQ + 2.6), p3(x, ZQ + 2.6), r); } const r = A.uv('oxxo'), u = T.L < 8 ? lerp(r[0], r[2], .5) : r[2]; caj(M.rojo, T, -.4, T.L + .4, -.6, 0, ZQ + 2.6, ZQ + 3.5); D.quad(p3(T.pt(-.4, -.65), ZQ + 2.65), p3(T.pt(T.L + .4, -.65), ZQ + 2.65), p3(T.pt(T.L + .4, -.65), ZQ + 3.45), p3(T.pt(-.4, -.65), ZQ + 3.45), [r[0], r[1], u, r[1], u, r[5], r[0], r[5]]); } } }
    /* cubierta plegada: baja de sur a norte en un triángulo y sigue plana sobre la tienda */
    { const V = [[3219.5, 2817.7, 18], [3227.4, 2817.4, 17], [3235.7, 2845.8, 14.3], [3217.8, 2851, 14.5], [3241, 2864.3, 14.3], [3217.3, 2866.2, 14.5]].map(v => [v[0], v[1], Z + v[2]]), T = [[0, 1, 2], [0, 2, 3], [3, 2, 4], [3, 4, 5]], ab = (v, h) => [v[0], v[1], v[2] - h], uv = v => [v[0] / 3.6, v[1] / 3.6]; for (const t of T) { const v = t.map(k => V[k]); O.buf(O.T.gris).tri(...v, v.flatMap(uv)); const w = v.map(q => ab(q, .85)); B(M.sofito).tri(w[0], w[2], w[1], [w[0], w[2], w[1]].flatMap(uv)); }
      for (const [i, j] of [[0, 1], [1, 2], [2, 4], [4, 5]]) { const a = V[i], b = V[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.6; B(M.alum).quad(ab(a, .95), ab(b, .95), b, a, [0, 0, L, 0, L, .26, 0, .26]); }
      cyl(O.parts, [3239.7, 2863], Z + 8, 1, 1, 6.2, M.osc, 20); for (const y of [2829, 2843]) { const p = [lin(y) - .9, y]; cyl(O.parts, p, ZQ - .5, .16, .16, (y < 2835 ? 15.1 : 13.7) - 8.9, M.met, 12); }
      /* el volumen dorado de detrás, que remata el pliegue */
      const a = [3219.5, 2817.7], b = [3217.8, 2851], c = [3217.3, 2866.2], a1 = [3209.5, 2817.4], b1 = [3208.5, 2851], c1 = [3208.4, 2866.8], za = Z + 18.7, zb = Z + 15.1; muro(M.oro, a, b, Z + 14, za, 4.8, zb); muro(M.oro, b, c, Z + 13, zb, 4.8); muro(M.oro, c, c1, ZR, zb, 4.8); muro(M.oro, c1, b1, ZR, zb, 4.8); muro(M.oro, b1, a1, ZR, zb, 4.8, za); muro(M.oro, a1, a, ZR - 3, za, 4.8); O.buf(O.T.gris).quad(p3(a, za - .4), p3(b, zb - .4), p3(b1, zb - .4), p3(a1, za - .4), [0, 0, 11, 0, 11, 3, 0, 3]); O.buf(O.T.gris).quad(p3(b, zb - .4), p3(c, zb - .4), p3(c1, zb - .4), p3(b1, zb - .4), [0, 0, 5, 0, 5, 3, 0, 3]); } }

  /* 7. la rampa del parqueadero: fondo oscuro, muros y los dos puentes de cercha */
  { const F = tramo([3218.4, 2866.2], [3218.6, 2871.9]); muro(M.azul, F.pt(0, 0), F.pt(F.L, 0), Z + 4, Z + 13.4, 3); { const z = suelo(3220, 2869); pon('port', F, F.L / 2, z + .05); } muro(M.azul, [3240.3, 2864.4], [3217.3, 2866.3], Z + 5, ZQ + .1, 3);
    for (const s of [3221.5, 3231]) { const T = tramo([s, 2864.5], [s + .3, 2872]); caj(M.alum, T, 0, T.L, -.9, .9, Z + 14.4, Z + 14.65); for (const e of [-.9, .9]) { for (const h of [14.6, 16.8]) beam(O.parts, p3(T.pt(0, e), Z + h), p3(T.pt(T.L, e), Z + h), .16, .16, M.met); for (let k = 0; k < 4; k++) { const a = T.L * k / 4, b = T.L * (k + 1) / 4; beam(O.parts, p3(T.pt(a, e), Z + 14.6), p3(T.pt(a, e), Z + 16.8), .1, .1, M.met, false); beam(O.parts, p3(T.pt(k & 1 ? b : a, e), Z + 14.6), p3(T.pt(k & 1 ? a : b, e), Z + 16.8), .1, .1, M.met, false); } B(M.cris).quad(p3(T.pt(0, e), Z + 14.6), p3(T.pt(T.L, e), Z + 14.6), p3(T.pt(T.L, e), Z + 16.8), p3(T.pt(0, e), Z + 16.8)); } } }

  /* 8. el bloque azul grisáceo con la torre de la escalera */
  { const zt = Z + 20.2; cad(M.azul, AZUL, Z + 5, zt, 3, true); O.tapa(AZUL, null, zt - .7, O.T.gris, 3, ejes);
    for (const [i, j] of [[0, 1], [1, 2]]) { const T = tramo(AZUL[i], AZUL[j]), m = Math.max(1, Math.floor(T.L / 6.6)); for (let q = 0; q < 3; q++) { if (i) continue; for (let k = 0; k < m; k++) pon('band', T, (k + .5) * T.L / m, Z + 11.3 + q * 2.9); } for (let q = 0; q < 4; q++) caj(M.bla, T, 0, T.L, -.14, 0, Z + 10.6 + q * 2.9, Z + 10.9 + q * 2.9); }
    cyl(O.parts, [3235.4, 2877.6], Z + 6, 3.3, 3.3, 15.4, M.azulL, 32); cyl(O.parts, [3235.4, 2877.6], Z + 21.4, 3.45, 3.45, .25, M.bla, 32); { const T = tramo([3238.75, 2876.9], [3238.75, 2878.3]); for (let q = 0; q < 4; q++) B(M.osc).quad(p3(T.pt(0, 0), Z + 11 + q * 2.6), p3(T.pt(T.L, 0), Z + 11 + q * 2.6), p3(T.pt(T.L, 0), Z + 12.7 + q * 2.6), p3(T.pt(0, 0), Z + 12.7 + q * 2.6)); }
    const T = tramo([3238, 2872], [3243, 2884.6]); jardinera(T, .5, T.L - .5, -1.1, 0, suelo(3240.5, 2878), .6); }

  /* 9. la caja dorada del banco y la entrada por la Circunvalar */
  { const zb = Z + 11.6, zt = Z + 21, z2 = Z + 14.6; const [n0, n1, n2, n3, n4, n5, n6, n7, n8] = ORO; O.tapa(ORO, null, zt - .6, O.T.losa, 8, ejes); O.tapa([n3, n4, n5, n6, n7], null, z2, M.sofito, 3.6, ejes);
    muro(M.azul, n0, n2, Z + 6, zb, 3); muro(M.oro, n0, n2, zb, zt, 4.8); const F = tramo(n2, n3); muro(M.azul, n2, n3, Z + 6, zb, 3); muro(M.oro, n2, n3, zb, zt, 4.8); cad(M.oro, [n3, n4, n5], z2, zt, 4.8); muro(M.oro, n5, n6, Z + 16.2, zt, 4.8); cad(M.oro, [n6, n7, n8, n0], Z + 6, zt, 4.8);
    /* marco gris con su paño negro y el letrero, hacia la calle 15 */
    const s0 = 2.6, s1 = 14.6, z0 = Z + 13, z1 = Z + 20.2, g = .55; for (const [a, b, c, d] of [[s0, s1, z0, z0 + g], [s0, s1, z1 - g, z1], [s0, s0 + g, z0, z1], [s1 - g, s1, z0, z1]]) caj(M.alum, F, a, b, -.6, 0, c, d, 3.6); pon('negr', F, (s0 + s1) / 2, z0 + .4, 11, -.06); pon('ppb', F, (s0 + s1) / 2, z0 + 2.1, 6.6, -.12);
    /* cinta de ventanas del banco, que dobla la esquina, y los afiches */
    pon('banc', F, 20.3, Z + 15.4, 10.4); { const H = tramo(n5, n6); pon('banc', H, 5.6, Z + 16.4, 10.2); caj(M.alum, H, -.3, H.L - 7.4, -.7, 0, Z + 19.3, Z + 20.1, 3.6); caj(M.alum, H, -.3, H.L - 7.4, -.7, 0, Z + 15.4, Z + 16.2, 3.6); for (let k = 0; k < 2; k++) pon('band', H, 14 + k * 6.3, Z + 16.9);
      /* planta baja remetida: columnas, vidriera y terraza del café */
      const E = tramo([3246, 2909], [3224, 2912.2]); muro(M.osc, E.pt(0, 0), E.pt(E.L, 0), Z + 9, z2 + 1.4); pon('cafv', E, 5.2, Z + 10.75); pon('cafe', E, 14.2, Z + 10.75, 6.6); muro(M.oro, n3, [3246, 2909], Z + 9, z2, 4.8); muro(M.oro, E.pt(E.L, 0), H.pt(H.L - 7.4, 0), Z + 9, Z + 16.2, 4.8);
      const piso = [[3246, 2909], n4, n5, H.pt(H.L - 7.4, 0), [3224, 2912.2]]; O.tapa(piso, null, Z + 10.75, M.piedra, 2, ejes); cad(M.azul, [n4, n5, H.pt(H.L - 7.4, 0)], Z + 8.5, Z + 10.75, 3); baranda([H.pt(6, .1), H.pt(H.L - 7.6, .1)], Z + 10.75); for (const s of [.6, 8, 15.6]) { const p = H.pt(s, .7); cyl(O.parts, p, Z + 9, .34, .34, 7, M.bla, 16); } for (let k = 0; k < 4; k++) caj(M.conc, H, .8, 5.6, -(k + 1) * .35, -k * .35, Z + 8.8, Z + 10.75 - (k + 1) * .15);
      for (const s of [3.4, 9.5, 12.6]) { const p = H.pt(s, 1.7); cyl(O.parts, p, Z + 10.75, .05, .05, .72, M.osc, 6, false); cyl(O.parts, p, Z + 11.47, .42, .42, .04, M.bla, 12); }
      /* portada de vidrio junto al hotel, con marco gris y marquesina */
      const sp = H.L - 3.7, zs = suelo(...H.pt(sp, -1)); muro(M.osc, H.pt(H.L - 7.4, .1), H.pt(H.L, .1), Z + 6, Z + 16.4); pon('porc', H, sp, zs + .05); for (const [a, b, c, d] of [[sp - 3.8, sp - 3.2, zs - .5, zs + 7.6], [sp + 3.2, sp + 3.8, zs - .5, zs + 7.6], [sp - 3.8, sp + 3.8, zs + 7.1, zs + 7.7]]) caj(M.alum, H, a, b, -.7, 0, c, d, 3.6); pon('ppb', H, sp, zs + 5.1, 4, -.1); caj(M.met, H, sp - 3.2, sp + 3.2, -2.4, 0, zs + 3.5, zs + 3.58); B(M.cris).quad(p3(H.pt(sp - 3.2, -2.5), zs + 3.62), p3(H.pt(sp + 3.2, -2.5), zs + 3.62), p3(H.pt(sp + 3.2, 0), zs + 3.62), p3(H.pt(sp - 3.2, 0), zs + 3.62));
      pon('esca', H, H.L - 8.2, Z + 11.2, .9, -.12); pon('afis', F, 24, Z + 12.2, 1.8); pon('afis', F, 21.5, Z + 12.2, 1.8); }
    { const p = [3250.6, 2895], z = suelo(p[0], p[1]); cyl(O.parts, p, z, .04, .04, 2.5, M.met, 6, false); K.rotulo(D, A, 'nopa', [p[0], p[1] - .06], [.2, -1], .6, .6, z + 1.9); } for (let k = 0; k < 4; k++) { const p = [3246.5 + k * .7, 2888.4 + k * 1.75], z = suelo(p[0], p[1]); for (const d of [-.3, .3]) cyl(O.parts, [p[0] + d, p[1]], z, .03, .03, .8, M.acero, 6, false); beam(O.parts, p3([p[0] - .3, p[1]], z + .8), p3([p[0] + .3, p[1]], z + .8), .06, .06, M.acero, false); } }

  /* setos de duranta: en la plazoleta, al pie de la plataforma y hacia la Circunvalar */
  { const seto = (a, b, an, h) => { const T = tramo(a, b), n = Math.max(1, Math.round(T.L / 3)); for (let k = 0; k < n; k++) { const s0 = T.L * k / n, s1 = T.L * (k + 1) / n, z = k => { const p = T.pt(k, 0); return suelo(p[0], p[1]); }, z0 = z(s0), z1 = z(s1), q = [T.pt(s0, -an / 2), T.pt(s1, -an / 2), T.pt(s1, an / 2), T.pt(s0, an / 2)], zz = [z0, z1, z1, z0]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, l = i & 1 ? an : s1 - s0; B(M.verde).quad(p3(q[i], zz[i]), p3(q[j], zz[j]), p3(q[j], zz[j] + h), p3(q[i], zz[i] + h), [0, 0, l, 0, l, h, 0, h]); } B(M.verde).quad(...q.map((v, i) => p3(v, zz[i] + h)), [0, 0, s1 - s0, 0, s1 - s0, an, 0, an]); } };
    for (const s of [2.4, 15, 26, 37.5]) seto(S(s + 1.4, -1.2), S(s + 6.2, -1.2), .8, .85); seto([3220.3, 2779.5], [3221.9, 2785.5], .9, .8); seto([3221.4, 2788.5], [3222.7, 2797.5], .9, .9); seto([lin(2827) + .45, 2827], [lin(2845) + .45, 2845], .7, .9); seto([lin(2857) + .5, 2857], [lin(2862.5) + .5, 2862.5], .7, .8);
    seto([3244.8, 2887.4], [3252.6, 2907.6], 1, .9); seto([3246.6, 2917.6], [3227.5, 2920.6], 1.1, .8); seto([3131.6, 2796], [3134.2, 2817], .9, .8); }

  /* 10. alumbrado */
  { const L = []; for (const [x, y, dx, dy] of [[...S(3, -1.2), .12, -.99], [...S(20.8, -1), .12, -.99], [...S(39.6, -1), .12, -.99], [3199.5, 2771.6, 0, -1], [3221.2, 2785.6, .96, -.27], [3226.7, 2809.4, .95, -.3], [3234.4, 2839, .95, -.3], [3251.2, 2893, .95, -.3], [3129, 2806, -1, .1]]) { const z = suelo(x, y); K.luminaria([x, y], z, [dx, dy], 6.5, 1.2, M.met); L.push([x + dx * 1.2, y + dy * 1.2, z, 7]); } for (const s of [8, 22, 36, 50]) { const p = S(s, 2.6); L.push([p[0], p[1], suelo(p[0], p[1]), 5]); } K.charcos(L); }

  const g = O.fin(); G.scene.add(g); PPLA.group = g; PPLA.tri = O.tri;
}
