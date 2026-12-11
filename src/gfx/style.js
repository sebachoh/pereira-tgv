/* Colores y materiales de las casas de Pereira y Dosquebradas: pañete pintado, ladrillo a la vista, obra gris;
   teja de barro, lámina ondulada, plancha de concreto. Lo comparten la ciudad lejana y la detallada, para que no cambien al acercarse. */
import { hash2, clamp, lerp } from '../util.js';
import { W } from '../world.js';

export const lin = v => Math.pow(clamp(v, 0, 1), 2.2);
/* pañetes pintados (los más frecuentes primero) */
/* entre los cremas van los colores vivos de las casas de barrio (verde menta, turquesa, amarillo, coral, azul cielo, rosa), como se ven en Street View */
const PAINT = [[236, 230, 214], [244, 240, 230], [226, 214, 186], [150, 205, 172], [238, 222, 170], [232, 196, 160], [40, 150, 140], [222, 170, 140], [198, 216, 196], [186, 208, 224], [246, 206, 84], [214, 190, 150], [240, 226, 200], [236, 126, 96], [206, 222, 206], [96, 168, 214], [228, 150, 110], [170, 196, 214], [234, 152, 172], [246, 214, 120], [150, 190, 170], [176, 204, 96], [226, 206, 214], [196, 120, 96], [240, 152, 66], [120, 160, 196], [232, 232, 232], [210, 204, 190]];
const BRICK = [[176, 98, 66], [186, 108, 72], [164, 90, 62], [194, 118, 80]], GREY = [[168, 164, 156], [150, 148, 142], [182, 178, 168]];
const TILE = [[168, 92, 62], [154, 84, 58], [182, 104, 70], [140, 80, 60]], ZINC = [[156, 160, 162], [136, 140, 142], [150, 128, 110], [172, 174, 172], [128, 108, 96]], SLAB = [[158, 156, 150], [140, 138, 132], [172, 168, 160], [126, 124, 120]];
const SHED = [[92, 124, 150], [150, 154, 156], [116, 140, 120], [170, 150, 126], [176, 180, 184]], TOWER = [[226, 222, 212], [208, 198, 182], [186, 110, 78], [200, 204, 208], [238, 234, 226]];
const pick = (L, r) => L[Math.min(L.length - 1, (r * L.length) | 0)];
/* muro: 0 pañete · 1 ladrillo · 2 obra gris. Devuelve el material y deja el color en out (0-255) */
export function wallStyle(b, out) {
  const k = W.bKind[b], sd = W.bSeed[b], r1 = hash2(b * .317 + 1.3, sd + .7), r2 = hash2(b * .771 + 5.1, sd * 1.3 + 2.9); let c, mat = 0;
  if (W.bAttr[b] & 16) { out[0] = W.bRGB[b * 3]; out[1] = W.bRGB[b * 3 + 1]; out[2] = W.bRGB[b * 3 + 2]; return 0; }
  if (k === 4) c = pick(TOWER, r1), mat = c[0] === 186 ? 1 : 0;
  else if (k === 1) { if (r1 < .55) { c = pick(BRICK, r2); mat = 1; } else c = pick(TOWER, r2); }
  else if (k === 2) c = pick(SHED, r1), mat = 3;
  else if (k === 3) c = r1 < .5 ? [238, 232, 216] : [226, 214, 190];
  else if (r1 < .2) { c = pick(BRICK, r2); mat = 1; } else if (r1 < .29) { c = pick(GREY, r2); mat = 2; } else c = pick(PAINT, r2 * r2);
  const j = (hash2(b * 1.37, 9.1) - .5) * 14; out[0] = clamp(c[0] + j, 0, 255); out[1] = clamp(c[1] + j, 0, 255); out[2] = clamp(c[2] + j, 0, 255); return mat;
}
/* Cubiertas. En el satélite, alrededor de la estación de salida, casi todo es lámina ondulada de fibrocemento gris, de varias
   edades, a dos aguas y con el caballete a lo largo del lote; hay láminas oxidadas, metal blanco en los locales nuevos y, salpicados,
   rojos y azules de pintura; teja de barro en las casas viejas de uno o dos pisos y plancha de concreto en lo que pasa de tres. */
const LAMINA = [[132, 134, 132], [112, 114, 112], [150, 150, 146], [98, 100, 100], [124, 120, 112], [140, 142, 144], [106, 104, 98]], OXIDO = [[128, 96, 76], [112, 84, 68], [142, 108, 84]],
  BLANCA = [[214, 216, 214], [198, 202, 204], [226, 226, 220]], PINTADA = [[176, 58, 44], [190, 70, 50], [58, 92, 150], [70, 110, 168], [64, 120, 96]];
/* forma y material de la cubierta de un edificio: forma (0 plana · 1 a un agua · 2 a dos aguas · 3 a cuatro aguas) + 4 × material
   (0 teja de barro · 1 lámina ondulada · 2 plancha · 3 lámina de junta alzada). Vale para la ciudad lejana y para la detallada */
export function techo(b) {
  const k = W.bKind[b], st = storeys(b), rs = W.bAttr[b] & 7, r = hash2(b * .731, W.bSeed[b] + 2.2), r2 = hash2(b * .419 + 2.7, W.bSeed[b] * .7 + 5.3); let f = 0, m = 2;
  if (k === 2) { f = 2; m = 3; } else if (k === 3) { f = 2; m = 0; }
  else if (k === 0) {
    f = rs === 1 ? 0 : rs === 2 ? 2 : rs === 3 ? 3 : rs === 4 ? 1 : st >= 4 ? 0 : st === 3 ? (r < .55 ? 0 : r < .85 ? 2 : 1) : st === 2 ? (r < .3 ? 0 : r < .75 ? 2 : 1) : (r < .14 ? 0 : r < .66 ? 2 : 1);
    if (f === 3 && !W.bRect[b]) f = 2; if (W.bN[b] > 24) f = 0;
    m = f === 0 ? 2 : W.bR[b] > 17 ? (r2 < .6 ? 3 : 1) : (st <= 2 && r2 < .15) || f === 3 ? 0 : 1;
  }
  return f + 4 * m;
}
export function roofStyle(b, out) {
  const m = techo(b) >> 2, k = W.bKind[b], r = hash2(b * .533 + 7.7, W.bSeed[b] + 3.1), q = hash2(b * .877 + 1.9, W.bSeed[b] + 8.3); let c;
  if (k === 2) c = pick(SHED, r); else if (m === 0) c = pick(TILE, r); else if (m === 2) c = pick(SLAB, r); else if (m === 3) c = q < .62 ? pick(BLANCA, r) : pick(LAMINA, r);
  else c = q < .76 ? pick(LAMINA, r) : q < .88 ? pick(OXIDO, r) : q < .95 ? pick(PINTADA, r) : pick(BLANCA, r);
  const j = (hash2(b * 2.11, 4.4) - .5) * 16; out[0] = clamp(c[0] + j, 0, 255); out[1] = clamp(c[1] + j, 0, 255); out[2] = clamp(c[2] + j, 0, 255);
}
export const storeys = b => Math.max(1, Math.round((W.bH[b] - (W.bKind[b] === 0 ? .6 : 0)) / 2.9));
