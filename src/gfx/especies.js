/* Qué árbol va en cada sitio. Los que el mapa trae con especie (arbolesdata.js) la conservan; aquí se decide la de los demás.
   Las proporciones de la calle son las del inventario del espacio público de Pereira (Manual de Silvicultura Urbana, Alcaldía de Pereira:
   10 291 árboles; casco de vaca 13,4 %, acacia amarilla 11,3 %, palma zancona 8,2 %, urapán 7,3 %, palma cubana 5,9 %, benjamín 5,4 %,
   areca 5,1 %, tulipán africano 3,5 %, guayacán rosado 3,3 %, pino libro 2,9 %…). En cada cuadra manda una especie, como se siembra de verdad.
   Por encima de 1 700 m (Santa Rosa arriba, Villamaría, Manizales) los de tierra templada ceden a los de clima frío. */
import { hash2 } from '../util.js';

/* peso, y talla de siembra (m): mínima y máxima */
const CALLE = [['casco', 17, 5.5, 9], ['acacia', 16, 7, 11.5], ['urapan', 9, 8, 14], ['ficus', 9, 4.5, 7.5], ['plumosa', 8, 9, 16], ['real', 7, 8, 14], ['tulipan', 6, 7, 11], ['rosado', 7, 7, 11], ['guayacan', 6, 5, 8], ['mango', 5, 6, 8.5], ['almendro', 5, 5, 8], ['reina', 4, 4, 6], ['manila', 3, 3, 4.6], ['gualanday', 2, 6, 9]];
const PARQUE = [['acacia', 14, 8, 13], ['urapan', 11, 11, 18], ['mango', 10, 7, 11], ['saman', 9, 10, 15], ['rosado', 9, 9, 14], ['casco', 9, 6, 10], ['tulipan', 8, 9, 14], ['guayacan', 7, 6, 10], ['plumosa', 7, 12, 18], ['ficus', 5, 6, 10], ['real', 4, 10, 16], ['tambor', 3, 17, 25], ['araucaria', 2, 9, 16], ['gualanday', 2, 7, 11]];
const PATIO = [['mango', 24, 5.5, 9.5], ['platano', 18, 3.2, 4.8], ['almendro', 12, 3.6, 6], ['ficus', 10, 3.5, 6], ['areca', 9, 3.2, 6], ['matorral', 9, 1.8, 3], ['casco', 5, 5, 8], ['plumosa', 5, 8, 14], ['rosado', 4, 7, 11], ['yarumo', 4, 7, 12]];
const FRIO = [['urapan', 26, 8, 16], ['arrayan', 20, 4.5, 8], ['pino', 13, 6, 12], ['nogal', 10, 9, 14], ['reina', 9, 4, 6.5], ['araucaria', 6, 9, 17], ['ficus', 6, 4, 7], ['gualanday', 5, 6, 9], ['cera', 5, 12, 22]];
const total = L => L.reduce((a, e) => a + e[1], 0), T = new Map([CALLE, PARQUE, PATIO, FRIO].map(L => [L, total(L)]));
const saca = (L, r) => { let q = r * T.get(L); for (const e of L) if ((q -= e[1]) < 0) return e; return L[0]; };
export const FRIA = 1700;
/* los de tierra templada, en clima frío */
const CAMBIO = { mango: 'urapan', ficus: 'arrayan', almendro: 'arrayan', saman: 'urapan', ceiba: 'nogal', acacia: 'gualanday', casco: 'arrayan', tulipan: 'urapan', rosado: 'reina', guayacan: 'arrayan', real: 'cera', plumosa: 'cera', manila: 'yuca', areca: 'yuca', quency: 'cera', robelini: 'yuca', platano: 'matorral', tambor: 'nogal', abanico: 'cera' };
export const porClima = (esp, z) => (z > FRIA && CAMBIO[esp]) || esp;
/* sitio: 'calle' (grupo: la cuadra), 'parque', 'patio'. Devuelve [especie, talla] */
export function elige(sitio, x, y, z, grupo) {
  const r = hash2(x * .231 + 3.3, y * .417 + 8.1), u = hash2(x * .77 + 1.1, y * .39 + 6.7), L = z > FRIA ? FRIO : sitio === 'parque' ? PARQUE : sitio === 'patio' ? PATIO : CALLE;
  const e = saca(L, sitio === 'calle' && u < .86 ? hash2(grupo * .137 + 2.9, 5.3) : r), t = sitio === 'calle' ? .5 + (hash2(grupo * .71, 1.9) - .5) * .7 + (r - .5) * .3 : r * .6 + u * .4; return [e[0], e[2] + (e[3] - e[2]) * t];
}
/* un árbol frondoso del que solo se sabe la talla: los vecinos (celdas de 45 m) tiran a la misma especie */
export function frondoso(x, y, h, ancho, z) {
  const u = hash2(x * .61 + 4.4, y * .33 + 2.2), r = u < .55 ? hash2(Math.floor(x / 45) * 1.7 + .3, Math.floor(y / 45) * 2.3 + .9) : hash2(x * .231 + 3.3, y * .417 + 8.1);
  if (z > FRIA) return r < .45 ? 'urapan' : r < .75 ? 'arrayan' : r < .88 ? 'nogal' : 'gualanday';
  if (h < 5.2) return r < .34 ? 'ficus' : r < .6 ? 'casco' : r < .8 ? 'almendro' : 'reina';
  if (h < 8.5) return r < .24 ? 'casco' : r < .46 ? 'acacia' : r < .66 ? 'mango' : r < .8 ? 'ficus' : r < .92 ? 'almendro' : 'tulipan';
  if (h < 13) return r < .26 ? 'acacia' : r < .46 ? 'mango' : r < .64 ? 'urapan' : r < .76 ? 'casco' : r < .88 ? 'tulipan' : ancho ? 'saman' : 'acacia';
  return r < .34 ? 'urapan' : r < .58 ? (ancho ? 'saman' : 'urapan') : r < .74 ? 'acacia' : r < .88 ? 'ceiba' : 'tambor';
}
