/* Los frentes de la avenida Transversal 21: color, material, cubierta, vanos y locales de cada casa.
   La planta y los pisos son del mapa (transversal21data.js); lo de aquí es estimado, con el repertorio de las casas vecinas de
   La Pradera, salvo lo que se marca en FIJAS. */
const COL = ['#efe9da', '#e6d3a8', '#d9c7b0', '#c9d6c0', '#e8dcc8', '#b9cbd6', '#e2b48a', '#d9d6cf', '#c98f6a', '#efe3b0', '#a9c4b4', '#dcbcae'], ZOC = ['#7a3b2e', '#4a5a66', '#8a8478', '#2f5a4a', null, null, null];
export const LOCALES = [
  ['abcom', ['RESTAURANTE', '#8a1f1c', '#f6e6c0'], '#8a2f26'], ['viaba', ['MINIMERCADO', '#1f6a3a', '#ffffff'], null], ['vifar', ['DROGUERÍA', '#1d4f9a', '#ffffff'], null], ['pe', null, null], ['virop', ['VARIEDADES', '#c23a6a', '#ffffff'], null], ['ga', null, null],
  ['abfru', ['FRUTAS Y VERDURAS', '#2f7a34', '#ffe27a'], '#2f7a4a'], ['vipel', ['PELUQUERÍA', '#1a1a1e', '#f0c8d8'], null], ['abcom', ['PANADERÍA', '#d99a1c', '#4a1f10'], '#b8472a'], ['pe', ['FERRETERÍA', '#e0a81c', '#1a1a1a'], null], ['abcom', ['COMIDAS RÁPIDAS', '#c8301f', '#ffe27a'], '#c8a02a'], ['vitec', ['CELULARES', '#23407a', '#ffffff'], null], ['pe', ['TALLER', '#e8e6de', '#a3261f'], null], ['ga', null, null], ['viaba', ['PAPELERÍA', '#e8e6de', '#1d4f9a'], null], ['pe', null, null]];
/* por orden de la lista de frentes: lo que sí se sabe de una casa concreta */
const FIJAS = { };
export function CASA(i, f, hash) {
  const [g, a, b, , n] = f, L = b - a, r = k => hash(i * 7.3 + k * 1.9 + .37), F = FIJAS[g + '_' + a] || {};
  const m = Math.max(1, Math.round(L / 3.7)), Q = []; let ant = -1; for (let k = 0; k < m; k++) { const t = r(20 + k); if (n > 1 && k === ((r(5) * m) | 0) && m > 1) { Q.push({ w: .45, t: 'pu', c: ['#5a3a28', '#e6e4de', '#7a7e82'][(r(6) * 3) | 0] }); continue; } if (n === 1 && t < .3) { Q.push({ w: .5, t: 've' }, { w: .5, t: 'pu', c: '#6a4a34' }); continue; } let j = (r(40 + k) * LOCALES.length) | 0; if (j === ant) j = (j + 5) % LOCALES.length; ant = j; const l = LOCALES[j]; Q.push({ w: 1, t: l[0], r: l[1], to: r(60 + k) < .6 ? l[2] : null, c: l[0] === 'pe' || l[0] === 'ga' ? ['#b9bcbe', '#8a9aa4', '#c9c2b0', '#7a4a3a'][(r(50 + k) * 4) | 0] : null }); }
  return Object.assign({ c: COL[(r(1) * COL.length) | 0], m: r(2) < .28 ? 'lad' : 'mur', z: r(3) < .3 ? COL[(r(4) * COL.length) | 0] : null, zoc: ZOC[(r(7) * ZOC.length) | 0], a_: n > 2 ? 'p' : r(8) < .4 ? 'p' : r(8) < .7 ? 't' : 'f', v: (r(9) * 5) | 0, bal: n > 1 && r(10) < .45 ? 1 + ((r(11) * 2) | 0) : 0, fr: r(12) < .25 ? '#e8e4da' : null, L: Q }, F);
}
