/* Barrio Milán, en Dosquebradas: la Torre Santa María de Milán, los conjuntos de la diagonal 25F (Reservas de Milán, Terrazas de
   Milán) y las manzanas de casas. El centro comercial Único y el conjunto Coomnes, que caen dentro del barrio, van aparte y en detalle
   (comercios.js y coomnes.js), y lo mismo el centro comercial Plaza del Sol, en la esquina de la avenida Simón Bolívar (plazasol.js).

   De dónde sale cada cosa:
   · lindero del barrio, plantas, calles de servicio, canchas, piscinas y parqueaderos: OpenStreetMap (milandata.js, de tools/milan.py);
   · qué es cada conjunto: los rótulos de Google Maps (CR Coomnes, Reservas de Milán PH, Terrazas de Milán, Proyecto Santa María de Milán);
   · alturas y colores: la vista de calle de la diagonal 25F y la foto aérea (Esri World Imagery). La torre es blanca con franjas beis,
     balcones de vidrio azul y un zócalo comercial color ladrillo (unos 24 pisos contados en la foto); Reservas de Milán son bloques
     blancos de 5 pisos con franjas verde azuladas; las casas son de dos y tres pisos, de colores, con cubierta de fibrocemento.
     Terrazas de Milán son hileras de casas color crema de tres pisos con balcones de balaustres, y Guaduales de Milán, bloques
     blancos con cuerpos azul oscuro y locales abajo (vista de calle de la avenida de Milán; la avenida misma va en avmilan.js).
   Aproximado: los pisos de los bloques de Guaduales (4, y 5 los dos del oriente, que el IGAC da un metro más altos), el color de
   cada casa (sale de una paleta) y las fachadas, que van por estilo (bloques.js) y no una a una.
   El mapa traía todo esto como cajas genéricas; aquí se ocultan y cada edificio se levanta sobre su planta. Lo que pisaría la vía del
   tren (que es ficticia) no se levanta, igual que hace city.js con las cajas del mapa. */
import * as THREE from 'three';
import { W, M as META, nearRoad } from '../world.js';
import { nearest } from '../track.js';
import { G } from './scene.js';
import { ring } from './landmarks.js';
import { box, cyl } from './victoria.js';
import { MILAN as D } from './milandata.js';
import { COO_IDS, COO_PARQ, enCoomnes } from './coomnes.js';
import { COLM_IDS, enColmenares } from './colmenares.js';
import { enSantaBarbara } from './santabarbara.js';
import { enPlazaSol } from './plazasol.js';
import { RESM_IDS, enReservas } from './reservasmilan.js';
import { Obra, Mascara, cancha, caja, corrido, centro, areaP, bbox, dentro, dlinea, hash, suelo } from './bloques.js';

export const MIL = { ready: false, n: 0, tri: 0 };

/* número de OSM → ficha (n pisos, e estilo, r cubierta, col tinte, c pieza especial) */
const RES = { n: 5, e: 'res', r: 'fib', pp: .5 }, TER = { n: 3, e: 'ter', r: 'losa' }, GU4 = { n: 4, e: 'gdm', r: 'losa' }, GU5 = { n: 5, e: 'gdm', r: 'losa' }, PORT = { n: 1, e: 'cas', r: 'cua', m: 'teja', col: [1, 1, 1] };
const ED = {
  1552131730: { n: 24, e: 'tor', r: 'losa', torre: 1, nom: 'Torre Santa María de Milán' },
  1552131728: { n: 3, e: 'con', r: 'losa' }, 1552131727: { n: 2, e: 'bla', r: 'met' },
  1550519862: RES, 1550518314: RES, 1550518315: RES, 1550518316: RES, 1550518317: RES, 1552124015: RES, 1552124016: RES, 1552124017: RES, 1552124018: RES,
  1550519858: TER, 1550519860: TER, 1552131725: TER,
  566453672: GU4, 566453659: GU4, 566453566: GU4, 566453556: GU4, 566453678: GU5, 566453679: GU5,   /* Guaduales de Milán, sobre la avenida */
  1550519861: PORT, 1550519859: PORT, 1552136127: PORT,   /* porterías de Terrazas y de Reservas */
  185336437: { n: 2, e: 'nav', r: 'gris' }, 1551717229: { n: 2, e: 'nav', r: 'met' }
};
/* la paleta de las casas */
const COL = [[1, 1, 1], [.97, .93, .8], [.98, .85, .45], [.96, .7, .52], [.62, .85, .68], [.58, .78, .93], [.95, .62, .66], [.86, .5, .36], [.85, .68, .3], [.8, .8, .78], [1, 1, 1], [.95, .9, .75], [.45, .7, .75], [.97, .93, .8]];
function ficha(o) {
  if (ED[o.id]) return ED[o.id];
  const A = Math.abs(areaP(o.P)), h = hash(o.id * .0137), h2 = hash(o.id * .0291 + 3);
  if (o.k === 'roof') return { c: 'cub', h: 5.2, m: 'met', paso: 8, grueso: .16 };
  if (o.k === 'apartments') return { n: o.n || 5, e: 'apt', r: 'losa' };
  if (o.k === 'university' || o.k === 'school') return { n: o.n || 2, e: 'cre', r: 'gris' };
  if (o.k === 'mall' || o.k === 'supermarket' || o.k === 'retail' || o.k === 'hangar' || o.k === 'garages') return { n: 2, e: 'nav', r: 'met' };
  if (A < 14) return { n: 1, e: 'cas', r: 'fib', pp: .2, col: COL[(h * COL.length) | 0] };
  /* manzanas enteras dibujadas como una sola planta: hileras de casas de dos pisos */
  return { n: o.n || (A > 600 ? 2 : h2 < .22 ? 3 : h2 < .3 ? 1 : 2), e: 'cas', r: h < .62 ? 'fib' : h < .9 ? 'losa' : 'teja', pp: h < .62 ? .35 : .9, col: COL[(h2 * 7.3 * COL.length | 0) % COL.length] };
}
const BB = D.edif.map(o => bbox(o.P, 0));
const enEdificio = (x, y, m) => { for (let k = 0; k < BB.length; k++) { const b = BB[k]; if (x < b[0] - m || x > b[2] + m || y < b[1] - m || y > b[3] + m) continue; if (dentro(x, y, D.edif[k].P) || (m > 0 && dlinea(x, y, D.edif[k].P, true) < m)) return true; } return false; };
/* ¿pisaría la vía? (fuera de túnel) */
function enVia(P) { const n = P.length; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let q = 0; q < m; q++) { const r = nearest(a[0] + (b[0] - a[0]) * q / m, a[1] + (b[1] - a[1]) * q / m, 7.5); if (r && !r.tun) return true; } } const c = centro(P), r = nearest(c[0], c[1], 7.5); return !!(r && !r.tun); }
const ANDEN = D.pisc.map(p => corrido(p.P, 2.6));
const UNICO = new Set([318161613, 1551741191, 1551741192, 1551741193, 1551743831]);   /* el centro comercial Único, sus dos parqueaderos, sus carpas y su caseta los hace comercios.js */
const enSol = P => { const c = centro(P); return enPlazaSol(c[0], c[1]); }, casiEnSol = P => { let k = 0; for (const p of P) if (enPlazaSol(p[0], p[1])) k++; return k > P.length * .5; };   /* lo del lote de Plaza del Sol lo hace plazasol.js */

export function prepMilan() {
  if (!W.cellPT || !W.bHide || !D.edif.length) return;
  const bb = bbox(D.borde.concat([[4930, 4955], [5135, 5260]]), 30);
  let nh = 0; for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x < bb[0] || x > bb[2] || y < bb[1] || y > bb[3] || W.bHide[b]) continue;
    let dn = enEdificio(x, y, 0); if (!dn) { const R = ring(b); let k = 0; for (const p of R) if (enEdificio(p[0], p[1], 1.5)) k++; dn = k > R.length * .7; }
    if (dn) { W.bHide[b] = 1; nh++; } }
  const m = new Mascara(bb[0], bb[1], bb[2], bb[3], 2);
  for (const o of D.canchas) m.poli(o.P, 1.5); for (const P of ANDEN) m.poli(P, 1); for (const o of D.parq) m.poli(o.P, .5);
  for (const v of D.vias) m.linea(v.P, v.k === 'v' ? 3.6 : 1.8);
  m.aplica();
  if (META.labels) { const L = META.labels, pon = (n, x, y) => { if (!L.some(l => l[0] === n)) L.push([n, x, y, 2]); }; if (!L.some(l => /^(Barrio )?Mil[aá]n$/i.test(l[0]))) pon('Milán', 5230, 5230); pon('Torre Santa María de Milán', 5116, 5150); pon('Coomnes', 5098, 5020); pon('Reservas de Milán', 5008, 5040); }
  MIL.ocultos = nh; MIL.ready = true;
}

export function buildMilan() {
  if (!MIL.ready) return;
  const O = new Obra('milan'), S = O.S, M = O.M; let fuera = 0;
  /* 1. edificios */
  for (const o of D.edif) { if (UNICO.has(o.id) || COO_IDS.has(o.id) || COLM_IDS.has(o.id) || enSol(o.P) || enSantaBarbara(...centro(o.P)) || RESM_IDS.has(o.id)) continue; if (enVia(o.P)) { fuera++; continue; } const sp = ficha(o);
    if (sp.c === 'cub') { O.cobertizo(o.P, sp); continue; }
    const r = O.edificio(o.P, o.H, sp, Math.abs(o.id) % 97); MIL.n++;
    if (sp.torre) {   /* remate de la torre: cuarto de ascensores, tanque y pararrayos */
      const cj = r.cj, z = r.zT + .3; box(O.parts, [cj.cx, cj.cy], z, Math.min(9, cj.L * .3), Math.min(7, cj.W * .45), 4.2, [cj.ux, cj.uy], M.blanco);
      const t = cj.pt(cj.L * .22, 0); cyl(O.parts, t, z, 1.6, 1.6, 2.6, M.hormigon, 14); cyl(O.parts, [cj.cx, cj.cy], z + 4.2, .05, .03, 5, M.poste, 5, false);
      const lz = new THREE.Mesh(new THREE.SphereGeometry(.3, 8, 6), new THREE.MeshStandardMaterial({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 1.6 })); lz.position.set(cj.cx, z + 9.3, -cj.cy); lz.updateMatrix(); lz.matrixAutoUpdate = false; lz.userData.keep = 1; O.parts.add(lz); MIL.torre = { x: cj.cx, y: cj.cy, z0: r.zG, z1: r.zT }; } }

  /* 2. calles de servicio de los conjuntos (las que el mapa no trae) y senderos */
  for (const v of D.vias) {
    if (v.P.some(p => enCoomnes(p[0], p[1]) || enColmenares(p[0], p[1]) || enSantaBarbara(p[0], p[1])) || casiEnSol(v.P) || v.P.filter(p => enReservas(p[0], p[1])).length > v.P.length / 2) continue;   /* las de Coomnes las hace coomnes.js */
    if (v.k === 'v') { let near = 0; for (const p of v.P) { const r = nearRoad(p[0], p[1], 2, 7); if (r && r.d < r.hw + 1.5) near++; } if (near > v.P.length * .6) continue; O.cinta(v.P, 2.6, .07, S.asf, 4); }
    else O.cinta(v.P, 1, .09, S.con, 2);
  }

  /* 3. canchas, piscinas, parques y parqueaderos con sus carros */
  const mc = cancha('multi');
  for (const o of D.canchas) { const cj = caja(o.P); O.losa(o.P, null, .11, mc, 0, cj, 6); const z = suelo(cj.cx, cj.cy), ex = [cj.ux, cj.uy]; for (const s of [-1, 1]) { const g = cj.pt(s * (cj.L / 2 - .6), 0); cyl(O.parts, g, z, .08, .08, 3.1, M.poste, 6, false); box(O.parts, [g[0] - ex[0] * s * .7, g[1] - ex[1] * s * .7], z + 2.75, .06, 1.7, 1.05, ex, M.blanco, false); } }
  D.pisc.forEach((p, k) => { O.losa(ANDEN[k], [p.P.slice().reverse()], .07, S.con, 2.5, null, 4); O.losa(p.P, null, .03, S.agua, 4, null, 6); });
  for (const o of D.parques) if (!enSol(o.P)) O.losa(o.P, null, .05, S.pas, 6, null, 7);
  let nc = 0;
  for (const o of D.parq) { if (o.id === 540511623 || o.id === 540511625 || o.id === COO_PARQ || o.id === 1552118934 || enSol(o.P)) continue; const cj = caja(o.P), dv = [-cj.uy, cj.ux]; O.losa(o.P, null, .06, S.par, [5, 16], null, 6, cj);
    for (let j = Math.floor(-cj.W / 2 / 16) - 1; j <= Math.ceil(cj.W / 2 / 16); j++) for (const [off, sg] of [[2.5, 1], [13.5, -1]]) for (let i = Math.floor(-cj.L / 2 / 2.5) - 1; i <= Math.ceil(cj.L / 2 / 2.5); i++) { const p = cj.pt(i * 2.5 + 1.25, j * 16 + off), h = hash(o.id * .01 + i * 7.3 + j * 3.1 + off); if (h > .6 || !dentro(p[0], p[1], o.P) || dlinea(p[0], p[1], o.P, true) < 2.4 || enEdificio(p[0], p[1], 2.5)) continue; O.carro(p, [dv[0] * sg, dv[1] * sg], Math.floor(h * 97)); nc++; } }

  const g = O.fin(); G.scene.add(g); MIL.group = g; MIL.tri = O.tri; MIL.carros = nc; MIL.fuera = fuera;
}
