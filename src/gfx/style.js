/* Colores y materiales de las casas de Pereira y Dosquebradas: pañete pintado, ladrillo a la vista, obra gris;
   teja de barro, zinc, plancha de concreto. Lo comparten la ciudad lejana y la detallada, para que no cambien al acercarse. */
import { hash2, clamp, lerp } from '../util.js';
import { W } from '../world.js';

export const lin = v => Math.pow(clamp(v, 0, 1), 2.2);
/* pañetes pintados (los más frecuentes primero) */
const PAINT = [[236, 230, 214], [244, 240, 230], [226, 214, 186], [238, 222, 170], [232, 196, 160], [222, 170, 140], [198, 216, 196], [186, 208, 224], [214, 190, 150], [240, 226, 200], [206, 222, 206], [228, 150, 110], [170, 196, 214], [246, 214, 120], [150, 190, 170], [226, 206, 214], [196, 120, 96], [120, 160, 196], [232, 232, 232], [210, 204, 190]];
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
/* cubierta: 0 plancha · 1 zinc · 2 teja de barro a dos aguas · 3 a cuatro aguas (para las casas rectangulares, W.bRoofT) */
export function roofStyle(b, out) {
  const k = W.bKind[b], r = hash2(b * .533 + 7.7, W.bSeed[b] + 3.1); let c;
  if (k === 2) c = pick(SHED, r); else if (k === 4 || k === 1) c = pick(SLAB, r); else if (k === 3) c = pick(TILE, r);
  else { const t = W.bRect[b] ? W.bRoofT[b] : (r < .5 ? 0 : 1); c = t >= 2 ? pick(TILE, r) : t === 1 ? pick(ZINC, r) : pick(SLAB, r); }
  const j = (hash2(b * 2.11, 4.4) - .5) * 16; out[0] = clamp(c[0] + j, 0, 255); out[1] = clamp(c[1] + j, 0, 255); out[2] = clamp(c[2] + j, 0, 255);
}
export const storeys = b => Math.max(1, Math.round((W.bH[b] - (W.bKind[b] === 0 ? .6 : 0)) / 2.9));
