/* Universidad Tecnológica de Pereira: el campus entero, en La Julita, al suroriente del centro.

   De dónde sale cada cosa:
   · plantas de los edificios, senderos, calles de servicio, canchas, parqueaderos, piscinas, lago, cercas y puntos con nombre: OpenStreetMap
     (utpdata.js, que escribe tools/utp.py);
   · qué edificio es cuál: la nomenclatura oficial de la universidad (Edificios 1 a 18 y entradas A a G) cruzada con los rótulos de Google
     Maps; donde ninguno de los dos lo dice, la numeración es una deducción (Edificios 3, 6, 7, 8 y 15) y así queda dicho en el README;
   · alturas, materiales y cubiertas: foto aérea (Esri World Imagery) y las vistas de calle que hay (entrada principal y carrera 30):
     los bloques viejos son de pañete crema con antepechos de ladrillo y ventana corrida; los nuevos, de ladrillo a la vista o blancos;
     el Bloque 1B lleva cubierta roja en diente de sierra; el Galpón y los deportes son naves; el Jardín Botánico, guadua y teja de barro.
   El mapa traía el campus como cajas grises dentro del monte. Aquí se ocultan y cada edificio se levanta sobre su planta con su estilo
   (bloques.js); las canchas y parqueaderos se asientan en terrazas a nivel; el monte se queda fuera de lo construido.
   Aproximado: el número de pisos donde OSM no lo trae, las fachadas (por estilo, no una a una), las esculturas (siluetas) y el aviso de
   la entrada. Tres bloques blancos del suroriente y el edificio junto al Bloque 1B no están en OSM: van calcados de la foto aérea. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W, M as META, nearRoad } from '../world.js';
import { G } from './scene.js';
import { tex, ring } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { UTP as D } from './utpdata.js';
import { SH, Obra, Mascara, explanadas, cancha, caja, corrido, centro, areaP, bbox, dentro, dlinea, largo, hash, suelo, siembra, arbolCerca } from './bloques.js';

export const CAMPUS = { ready: false, n: 0, tri: 0 };

/* ───────── los edificios: número de OSM → ficha ─────────
   t: número del tótem · nom: nombre · n: pisos · e: estilo · r: cubierta · m: material de la cubierta inclinada · c: pieza especial
   (cub cobertizo, kio quiosco, inv invernadero, pat cancha entre muros, cup cúpula, no: no se levanta) */
const ED = {
  161733482: { t: '1A', nom: 'Edificio 1 · Bloque A · Administrativo', n: 3, e: 'cre', r: 'losa' },
  159259119: { t: '1B', nom: 'Edificio 1 · Bloque B · Ciencias Básicas · Ing. Eléctrica', n: 2, e: 'cre', r: 'sie' },
  631998741: { t: '1C', nom: 'Edificio 1 · Bloque C', n: 3, e: 'cre', r: 'losa' }, 161939553: { n: 3, e: 'cre', r: 'losa' },
  161938044: { t: '1D', nom: 'Edificio 1 · Bloque D · Ingenierías', n: 3, e: 'bla', r: 'losa' },
  161812991: { t: '2', nom: 'Edificio 2 · Bienestar Universitario · Gimnasio', n: 3, e: 'bla', r: 'sol' },
  159258534: { t: '3', nom: 'Edificio 3 · Facultad de Ingenierías', n: 4, e: 'cre', r: 'gris' },
  150917953: { t: '4', nom: 'Edificio 4 · Ingeniería Mecánica', n: 2, e: 'cre', r: 'dos', m: 'gris', naves: 3 },
  150917950: { t: '5', nom: 'Edificio 5 · Ciencias Empresariales', n: 3, e: 'cre', r: 'met' },
  150920613: { t: '6', nom: 'Edificio 6 · Escuela de Química', n: 3, e: 'cre', r: 'gris' }, 161812981: { n: 3, e: 'cre', r: 'gris' },
  150920618: { t: '7A', nom: 'Edificio 7 · Bloque A · Ciencias de la Educación', n: 3, e: 'cre', r: 'met' },
  150920623: { t: '7B', nom: 'Edificio 7 · Bloque B · Televisión y Comunicaciones', n: 3, e: 'cre', r: 'met' },
  159259122: { t: '8', nom: 'Edificio 8 · Laboratorio de Aguas y Alimentos', n: 2, e: 'cre', r: 'gris' },
  150920629: { t: '9', nom: 'Edificio 9 · Biblioteca y Auditorio Jorge Roa Martínez', n: 3, e: 'lad', r: 'gris' },
  159258533: { t: '10', nom: 'Edificio 10 · Ciencias Ambientales', n: 3, e: 'lad', r: 'gris' }, 161939558: { n: 3, e: 'lad', r: 'gris' }, 161939559: { n: 3, e: 'lad', r: 'gris' },
  159259120: { t: '11', nom: 'Edificio 11 · Centro de Visitantes · Jardín Botánico', n: 1, e: 'gua', r: 'cua', m: 'teja' },
  159259118: { t: '12', nom: 'Edificio 12 · Bellas Artes y Humanidades', n: 5, e: 'bla', r: 'met' },
  631998470: { t: '13', nom: 'Edificio 13 · Centro Multidisciplinario', n: 6, e: 'lad', r: 'sol' }, 318465342: { n: 6, e: 'lad', r: 'sol' }, 318465344: { n: 3, e: 'lad', r: 'sol' },
  150913637: { t: '14', nom: 'Edificio 14 · Ciencias de la Salud', n: 3, e: 'bla', r: 'losa', pan: [.5, 1, 0, -1] },
  161809533: { n: 2, e: 'bla', r: 'met' },
  159259121: { t: '15', nom: 'Edificio 15 · Innovación y Desarrollo Tecnológico', n: 6, e: 'con', r: 'gris' }, 510823834: { n: 5, e: 'con', r: 'met' },
  494730079: { t: '16A', nom: 'Edificio 16 · Bloque A · Aulas de guadua', n: 2, e: 'gua', r: 'dos', m: 'met' },
  494730080: { t: '16B', nom: 'Edificio 16 · Bloque B · Aulas de guadua', n: 2, e: 'gua', r: 'dos', m: 'met' },
  459677328: { t: '17', nom: 'Edificio 17 · Medicina Veterinaria y Zootecnia', n: 2, e: 'cre', r: 'cua' },
  459677326: { n: 1, e: 'cre', r: 'cua' },                                                    /* jardín infantil */
  459677327: { c: 'cub', h: 8, r: 'dos', m: 'fib', paso: 7, grueso: .16, piso: 'multi' },   /* canchas múltiples cubiertas */
  809236849: { t: '18', nom: 'Edificio 18 · Granja de Formación Hortícola', c: 'inv' }, 159259113: { c: 'inv' },
  150920615: { t: 'G', nom: 'El Galpón · Cafetería central', n: 2, e: 'nav', r: 'dos', m: 'gris' },
  161809526: { n: 1, e: 'blq', r: 'met' }, 1071777530: { n: 1, e: 'blq', r: 'losa' }, 809236848: { n: 1, e: 'blq', r: 'sol' }, 809236847: { n: 1, e: 'blq', r: 'losa' },
  161812979: { n: 2, e: 'bla', r: 'met' }, 1476219401: { n: 1, e: 'bla', r: 'met' }, 159259109: { n: 1, e: 'bla', r: 'met' }, 159259111: { n: 2, e: 'bla', r: 'met' }, 161939581: { n: 2, e: 'bla', r: 'met' }, 159259114: { n: 2, e: 'cre', r: 'met' },
  159259116: { c: 'pat' },                                                                    /* canchas de racquetball */
  159259110: { c: 'cub', h: 4.5 }, 161833929: { c: 'cub', h: 2.8 }, 161940016: { c: 'cub', h: 2.8 }, 528558091: { c: 'cub', h: 4 }, 528558096: { c: 'cub', h: 3 },
  161815132: { c: 'cub', h: 4.6, m: 'teja', r: 'dos', grueso: .2 }, 318465340: { c: 'cub', h: 4, m: 'teja', r: 'dos', madera: 1 }, 631998906: { c: 'cub', h: 4.2, m: 'teja', r: 'dos' }, 1071777529: { c: 'cub', h: 4 }, 1071777521: { c: 'cub', h: 3.6 },
  159258538: { c: 'cup', nom: 'Planetario', alto: .85, tambor: 1, col: 0xeef0ee },
  318465343: { c: 'cup', nom: 'Observatorio Astronómico', alto: 1, tambor: 1, col: 0xc9ced2, metal: .5 },
  159259112: { c: 'cup', nom: 'Coliseo', alto: .34, tambor: 2, col: 0xb6bcc0, metal: .5, e: 'blq' },
  555835286: { c: 'cub', h: 3.2 }
};
/* lo que OSM no trae, calcado de la foto aérea (antihorario) */
const rect = (cx, cy, w, h, a) => { const c = Math.cos(a || 0), s = Math.sin(a || 0); return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(p => [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]); };
const MANO = [
  { id: -1, P: [[3595.5, 1480.3], [3600.9, 1464.7], [3624.7, 1465.5], [3624.7, 1492.1], [3609.8, 1493]], sp: { n: 2, e: 'bla', r: 'met' } },
  { id: -2, P: rect(3442, 749, 26, 28, -.14), sp: { n: 3, e: 'bla', r: 'met' } }, { id: -3, P: rect(3479, 753, 21, 17, -.14), sp: { n: 3, e: 'bla', r: 'met' } }, { id: -4, P: rect(3458, 706.5, 27, 26.5, -.14), sp: { n: 3, e: 'bla', r: 'met' } }
];
const enJardin = c => c[0] > 3430 && c[0] < 3550 && c[1] > 800 && c[1] < 965;      /* Jardín Botánico: guadua y teja */
function ficha(o) {
  if (o.sp) return o.sp; if (ED[o.id]) return ED[o.id];
  const A = Math.abs(areaP(o.P)), c = centro(o.P);
  if (o.k === 'motorcycle_parking' || o.k === 'roof') return { c: 'cub', h: 2.8 };
  if (A < 26) return { n: 1, e: 'blq', r: 'losa', pp: .3 };
  if (A < 170) return { c: 'kio', m: enJardin(c) || hash(o.id) < .35 ? 'teja' : hash(o.id) < .7 ? 'gris' : 'met', barra: o.k === 'fast_food' };
  return { n: o.n || 2, e: enJardin(c) ? 'gua' : 'cre', r: enJardin(c) ? 'cua' : 'gris', m: enJardin(c) ? 'teja' : undefined };
}
const EDIF = D.edif.concat(MANO);
const BB = EDIF.map(o => bbox(o.P, 0));
const enEdificio = (x, y, m) => { for (let k = 0; k < EDIF.length; k++) { const b = BB[k]; if (x < b[0] - m || x > b[2] + m || y < b[1] - m || y > b[3] + m) continue; if (dentro(x, y, EDIF[k].P) || (m > 0 && dlinea(x, y, EDIF[k].P, true) < m)) return true; } return false; };

/* ───────── canchas, pista y terrazas ───────── */
const TIPO = { 459679172: 'sint', 161935899: 'pasto', 555835291: 'tenis', 555835292: 'tenis', 1071726831: 'arena', 1071726832: 'azul' };
const porId = (L, id) => L.find(o => o.id === id);
/* óvalo de atletismo alrededor del rectángulo de una cancha: rectas a d metros de las bandas y dos medias lunas */
function ovalo(cj, d) { const r = cj.W / 2 + d, s = cj.L / 2 - cj.W * .25, out = []; for (let k = 0; k <= 14; k++) { const a = -Math.PI / 2 + Math.PI * k / 14; out.push(cj.pt(s + r * Math.cos(a), r * Math.sin(a))); } for (let k = 0; k <= 14; k++) { const a = Math.PI / 2 + Math.PI * k / 14; out.push(cj.pt(-s + r * Math.cos(a), r * Math.sin(a))); } return out; }
const FUT = porId(D.canchas, 161935899), CJF = FUT ? caja(FUT.P) : null, PISTA = CJF ? [ovalo(CJF, 9.5), ovalo(CJF, 2.5)] : null;
const PLAZA = { c: [3613, 1432], r: 11 }, circulo = (c, r, n) => { const out = []; for (let k = 0; k < n; k++) out.push([c[0] + Math.cos(k / n * Math.PI * 2) * r, c[1] + Math.sin(k / n * Math.PI * 2) * r]); return out; };
const PISC = D.pisc.map(p => p.P), ANDEN = PISC.map(P => corrido(P, 3.5));
export function padUTP() {
  if (!D.canchas.length) return;
  const g = ids => ids.map(id => porId(D.canchas, id)).filter(Boolean).map(o => o.P), L = [];
  L.push({ Q: g([459679172, 161809536, 1071726831, 1071726832]) }, { Q: g([161809532]) }, { Q: g([161939583]) }, { Q: g([555835291, 555835292]) });
  if (PISTA) L.push({ Q: [PISTA[0]], b: 9 });
  if (ANDEN.length) L.push({ Q: ANDEN });
  for (const p of D.parq) L.push({ Q: [p.P], b: 6 });
  for (const p of D.teatro) L.push({ Q: [p.P], b: 5 });
  for (const p of D.agua) L.push({ Q: [p.P], b: 6, dh: -.5 });
  L.push({ Q: [circulo(PLAZA.c, PLAZA.r, 20)], b: 6 });
  const pad = explanadas(L.filter(e => e.Q.length), 7); (W.pads = W.pads || []).push(pad); CAMPUS.pad = pad;
}

/* ───────── antes de levantar la ciudad ───────── */
const VIAS = D.vias.filter(v => !v.P.every(p => p[1] > 1935));   /* los puentes de la avenida, al norte, no son del campus */
const sinCierre = P => (P.length > 3 && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < .1 ? P.slice(0, -1) : P);
export function prepUTP() {
  if (!W.cellPT || !W.bHide) return;
  /* las cajas del mapa que caen en una planta de las de aquí */
  let nh = 0; for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x < 3030 || x > 3950 || y < 570 || y > 2030 || W.bHide[b]) continue; let dn = enEdificio(x, y, 0); if (!dn) { const R = ring(b); let k = 0; for (const p of R) if (enEdificio(p[0], p[1], 2)) k++; dn = k > R.length * .6; }   /* plantas en L o con patio: el centro cae fuera */
    if (dn) { W.bHide[b] = 1; nh++; } }
  /* dónde no crece el monte: edificios, canchas, parqueaderos, piscinas, plaza, senderos y calles de servicio */
  const bb = bbox(D.borde, 30), m = new Mascara(bb[0], bb[1], bb[2], bb[3], 2);
  for (const o of EDIF) m.poli(o.P, 1.6);
  for (const o of D.canchas) m.poli(o.P, 2); if (PISTA) m.poli(PISTA[0], 1.5);
  for (const o of D.parq) m.poli(o.P, .5); for (const P of ANDEN) m.poli(P, 1); for (const o of D.teatro) m.poli(o.P, 1); for (const o of D.agua) m.poli(o.P, 1); m.poli(circulo(PLAZA.c, PLAZA.r + 1, 20), 0);
  for (const v of VIAS) { if (v.pub) continue; if (v.area) m.poli(sinCierre(v.P), 1); else m.linea(v.P, (v.k === 'v' ? 2.7 : (v.w || 2.2) / 2) + 1.4); }
  m.poli([[3508, 1418], [3519, 1418], [3519, 1433], [3508, 1433]], 0);   /* el aviso de la entrada, despejado */
  m.aplica(); CAMPUS.mask = m;
  /* lo sembrado: palmas en la plaza de Jorge Roa y guadua a los dos lados del Guaducto */
  for (let k = 0; k < 6; k++) { const a = .5 + k * 1.05, x = PLAZA.c[0] + Math.cos(a) * (PLAZA.r + 3.5), y = PLAZA.c[1] + Math.sin(a) * (PLAZA.r + 3.5); if (!enEdificio(x, y, 2) && !arbolCerca(x, y, 3)) siembra(x, y, 13 + (k % 3) * 1.5, 2); }
  const gd = VIAS.find(v => v.nom === 'El Guaducto'); if (gd) { const a = gd.P[0], b = gd.P[gd.P.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; for (const t of [.25, .5, .75]) for (const s of [-1, 1]) { const x = a[0] + dx * t - dy / l * 7 * s, y = a[1] + dy * t + dx / l * 7 * s; if (!m.en(x, y)) siembra(x, y, 15 + hash(x) * 4, 3); } }
  if (META.labels && !META.labels.some(l => /Tecnol/i.test(l[0]))) META.labels.push(['Universidad Tecnológica de Pereira', 3520, 1300, 2], ['Jardín Botánico UTP', 3490, 880, 2]);
  CAMPUS.ocultos = nh; CAMPUS.ready = true;
}

/* ───────── piezas sueltas ───────── */
/* cota a lo largo de un puente: recta entre el suelo de sus dos extremos */
function rasante(P) { const L = largo(P), z0 = suelo(P[0][0], P[0][1]), z1 = suelo(P[P.length - 1][0], P[P.length - 1][1]); return (x, y) => { let bd = 1e9, bs = 0, acc = 0; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1), d = Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y), l = Math.sqrt(l2); if (d < bd) { bd = d; bs = acc + l * t; } acc += l; } return lerp(z0, z1, L ? bs / L : 0); }; }
const estaciones = (P, paso) => { const out = []; let acc = 0; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / paso)); for (let q = k === 1 ? 0 : 1; q <= m; q++) out.push({ p: [lerp(a[0], b[0], q / m), lerp(a[1], b[1], q / m)], d: [(b[0] - a[0]) / (l || 1), (b[1] - a[1]) / (l || 1)], s: acc + l * q / m }); acc += l; } return out; };
/* pasarela: tablero con su viga, barandas y pilas donde el suelo queda lejos */
function pasarela(O, P, hw, matPiso) {
  const zf = rasante(P), E = estaciones(P, 2.6), M = O.M; O.cinta(P, hw, .02, matPiso, 2, zf);
  for (let k = 1; k < E.length; k++) { const a = E[k - 1], b = E[k], za = zf(a.p[0], a.p[1]), zb = zf(b.p[0], b.p[1]); beam(O.parts, [a.p[0], a.p[1], za - .28], [b.p[0], b.p[1], zb - .28], hw * 2, .5, M.poste);
    for (const s of [-1, 1]) { const o = [-a.d[1] * hw * s, a.d[0] * hw * s], o2 = [-b.d[1] * hw * s, b.d[0] * hw * s]; beam(O.parts, [a.p[0] + o[0], a.p[1] + o[1], za + 1.05], [b.p[0] + o2[0], b.p[1] + o2[1], zb + 1.05], .06, .06, M.poste, false); beam(O.parts, [a.p[0] + o[0], a.p[1] + o[1], za + .55], [b.p[0] + o2[0], b.p[1] + o2[1], zb + .55], .04, .04, M.poste, false); cyl(O.parts, [a.p[0] + o[0], a.p[1] + o[1]], za, .03, .03, 1.05, M.poste, 5, false); } }
  for (let k = 3; k < E.length - 2; k += 6) { const e = E[k], z = zf(e.p[0], e.p[1]), g = suelo(e.p[0], e.p[1]); if (z - g > 2.5) cyl(O.parts, e.p, g - .5, .3, .3, z - g + .2, M.hormigon, 10); }
}
/* El Guaducto: puente cubierto de guadua con teja de barro */
function guaducto(O, P) {
  const zf = rasante(P), E = estaciones(P, 2.9), M = O.M, hw = 1.6, Bt = O.buf(O.T.teja), at = (e, o, dz) => [e.p[0] - e.d[1] * o, e.p[1] + e.d[0] * o, zf(e.p[0], e.p[1]) + dz];
  O.cinta(P, hw, .03, O.S.mad, 1.2, zf);
  for (let k = 0; k < E.length; k++) { const e = E[k];
    for (const s of [-1, 1]) { const b = at(e, hw * s, 0); cyl(O.parts, [b[0], b[1]], b[2] - .5, .075, .065, 3.1, M.madera, 6); if (k % 2 === 0) { const t = at(e, hw * s * .25, 3.25), f = at(e, hw * s, 1.5); beam(O.parts, f, t, .08, .08, M.madera, false); } }
    beam(O.parts, at(e, -hw, 2.55), at(e, hw, 2.55), .1, .1, M.madera, false);
    if (!k) continue; const a = E[k - 1];
    for (const s of [-1, 1]) { beam(O.parts, at(a, hw * s, -.3), at(e, hw * s, -.3), .22, .5, M.madera); beam(O.parts, at(a, hw * s, 1), at(e, hw * s, 1), .08, .08, M.madera, false); beam(O.parts, at(a, hw * s, 2.6), at(e, hw * s, 2.6), .11, .11, M.madera, false); }
    const v = a.s / 2.4, v1 = e.s / 2.4; Bt.quad(at(a, 0, 3.55), at(e, 0, 3.55), at(e, 2.35, 2.5), at(a, 2.35, 2.5), [v, 0, v1, 0, v1, 1.05, v, 1.05]); Bt.quad(at(e, 0, 3.55), at(a, 0, 3.55), at(a, -2.35, 2.5), at(e, -2.35, 2.5), [v1, 0, v, 0, v, 1.05, v1, 1.05]); }
  /* dos caballetes de guadua bajan a la cañada */
  for (const k of [Math.round(E.length / 3), Math.round(E.length * 2 / 3)]) { const e = E[k]; if (!e) continue; for (const s of [-1, 1]) { const top = at(e, hw * s * .8, -.4), x = e.p[0] - e.d[1] * hw * s * 2.2, y = e.p[1] + e.d[0] * hw * s * 2.2, g = suelo(x, y); if (top[2] - g > 1.5) for (const q of [-.25, 0, .25]) beam(O.parts, [x + e.d[0] * q * 3, y + e.d[1] * q * 3, g - .4], top, .13, .13, M.madera); } }
}
/* tótem de señalización con el número y el nombre del edificio */
function totems(O, L) {
  if (!L.length) return; const cols = 8, rows = Math.ceil(L.length / cols), cw = 128, ch = 256;
  const t = tex(cols * cw, rows * ch, c => { L.forEach((o, k) => { const x = (k % cols) * cw, y = ((k / cols) | 0) * ch; c.fillStyle = '#143f7c'; c.fillRect(x, y, cw, ch); c.fillStyle = '#c4122f'; c.fillRect(x, y, cw, 30); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 17px Arial, sans-serif'; c.fillText('UTP', x + cw / 2, y + 16);
    c.font = '800 ' + (o.t.length > 2 ? 50 : 66) + 'px Arial, sans-serif'; c.fillText(o.t, x + cw / 2, y + 86); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 14, y + 128, cw - 28, 2); c.fillStyle = '#fff'; c.font = '600 12.5px Arial, sans-serif';
    const lines = []; for (const part of o.nom.split(' · ')) { let cur = ''; for (const wd of part.split(' ')) { if ((cur + ' ' + wd).trim().length > 17) { lines.push(cur); cur = wd; } else cur = (cur + ' ' + wd).trim(); } if (cur) lines.push(cur); } lines.slice(0, 7).forEach((s, i) => c.fillText(s, x + cw / 2, y + 146 + i * 15)); }); });
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: .6, side: THREE.DoubleSide }), B = O.buf(mat), nodos = []; for (const v of VIAS) for (const p of v.P) nodos.push(p);
  L.forEach((o, k) => { const P = o.P, n = P.length; let best = null;
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 5) continue; const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, x = (a[0] + b[0]) / 2 + nx * 3.2, y = (a[1] + b[1]) / 2 + ny * 3.2; if (enEdificio(x, y, 1.2)) continue; let d = 1e9; for (const q of nodos) d = Math.min(d, Math.hypot(q[0] - x, q[1] - y)); if (!best || d < best.d) best = { d, x, y, tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l }; }
    if (!best) return; const z = suelo(best.x, best.y), hw = .5, u0 = (k % cols) / cols, u1 = u0 + 1 / cols, v1 = 1 - ((k / cols) | 0) / rows, v0 = v1 - 1 / rows, a = [best.x - best.tx * hw, best.y - best.ty * hw], b = [best.x + best.tx * hw, best.y + best.ty * hw], nx = best.ty * .09, ny = -best.tx * .09;
    box(O.parts, [best.x, best.y], z - .2, 1, .14, 2.45, [best.tx, best.ty], O.M.oscuro);
    B.quad([a[0] + nx, a[1] + ny, z + .25], [b[0] + nx, b[1] + ny, z + .25], [b[0] + nx, b[1] + ny, z + 2.25], [a[0] + nx, a[1] + ny, z + 2.25], [u0, v0, u1, v0, u1, v1, u0, v1]);
    B.quad([b[0] - nx, b[1] - ny, z + .25], [a[0] - nx, a[1] - ny, z + .25], [a[0] - nx, a[1] - ny, z + 2.25], [b[0] - nx, b[1] - ny, z + 2.25], [u0, v0, u1, v0, u1, v1, u0, v1]); });
}

/* ───────── construcción ───────── */
export function buildUTP() {
  if (!CAMPUS.ready) return;
  const O = new Obra('utp'), S = O.S, T = O.T, M = O.M, tot = [];
  /* 1. edificios */
  for (const o of EDIF) { const sp = ficha(o), c = centro(o.P);
    if (sp.c === 'no') continue;
    if (sp.c === 'cub') { const r = O.cobertizo(o.P, sp); if (sp.piso) O.losa(o.P, null, .1, cancha(sp.piso), 0, r.cj, 6); continue; }
    if (sp.c === 'kio') { O.kiosco(o.P, sp); continue; }
    if (sp.c === 'inv') { const cj = caja(o.P), B = O.buf(T.plast), n = o.P.length; let zm = -1e9; for (const p of o.P) zm = Math.max(zm, suelo(p[0], p[1])); for (let k = 0; k < n; k++) { const a = o.P[k], b = o.P[(k + 1) % n]; B.quad([a[0], a[1], suelo(a[0], a[1]) - .3], [b[0], b[1], suelo(b[0], b[1]) - .3], [b[0], b[1], zm + 2.3], [a[0], a[1], zm + 2.3]); } O.dosAguas(cj, zm + 2.3, T.plast, 3, Math.max(1, Math.round(cj.W / 8)), null, { vuelo: 0, pend: .4 }); if (sp.t) tot.push({ t: sp.t, nom: sp.nom, P: o.P }); continue; }
    if (sp.c === 'pat') { const cj = caja(o.P); let zs = 0; for (const p of o.P) zs += suelo(p[0], p[1]); zs /= o.P.length; O.muros(o.P, 'blq', zs + 2 * SH, 2, zs, { pp: 0, sem: 3 }); O.losa(o.P, null, .1, cancha('multi'), 0, cj, 6); continue; }
    if (sp.c === 'cup') { const r = Math.sqrt(Math.abs(areaP(o.P)) / Math.PI); let zs = 0; for (const p of o.P) zs += suelo(p[0], p[1]); zs /= o.P.length; const zT = zs + sp.tambor * SH; O.muros(o.P, sp.e || 'bla', zT, sp.tambor, zs, { pp: .15, sem: 5 });
      const md = new THREE.MeshStandardMaterial({ color: sp.col, roughness: sp.metal ? .42 : .7, metalness: sp.metal || 0 }); O.cupula(c, r * .97, zT + .1, r * .97 * sp.alto, md); if (r > 15) { for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; beam(O.parts, [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, zT + .2], [c[0] + Math.cos(a) * r * .45, c[1] + Math.sin(a) * r * .45, zT + r * sp.alto * .93], .18, .14, M.poste, false); } cyl(O.parts, c, zT + r * sp.alto * .96, 2.2, 1.6, 1.2, M.poste, 14); } continue; }
    O.edificio(o.P, o.H, sp, Math.abs(o.id) % 97); CAMPUS.n++;
    if (sp.t) tot.push({ t: sp.t, nom: sp.nom, P: o.P }); }
  totems(O, tot);

  /* 2. calles de servicio que el mapa no trae, senderos y pasarelas */
  const faros = [];
  for (const v of VIAS) {
    if (v.pte) { if (v.pub) continue; if (v.nom === 'El Guaducto') guaducto(O, v.P); else pasarela(O, v.P, 1.15, S.con); continue; }
    if (v.k === 'v') { if (v.pub) continue; let near = 0; for (const p of v.P) { const r = nearRoad(p[0], p[1], 2, 7); if (r && r.d < r.hw + 1.5) near++; } if (near > v.P.length * .6) continue; O.cinta(v.P, 2.7, .07, S.asf, 4); continue; }
    if (v.area) { const Q = sinCierre(v.P); if (Q.length > 2) O.losa(areaP(Q) > 0 ? Q : Q.slice().reverse(), null, .09, S.ado, 2.4); continue; }
    O.cinta(v.P, (v.w || 2.2) / 2, .09, S.con, 2);
    /* farolas a un lado de los senderos largos */
    if (largo(v.P) > 34 && faros.length < 170) for (const e of estaciones(v.P, 27)) { const x = e.p[0] + e.d[1] * 1.7, y = e.p[1] - e.d[0] * 1.7; if (enEdificio(x, y, 1) || faros.some(f => Math.hypot(f[0] - x, f[1] - y) < 19)) continue; const rd = nearRoad(x, y, 2, 6); if (rd && rd.d < rd.hw + .6) continue; faros.push([x, y]); }
  }
  for (const f of faros) O.farola(f, 4.4);

  /* 3. canchas, pista y lo que las acompaña */
  const mc = {}, mcan = t => mc[t] || (mc[t] = cancha(t));
  if (PISTA) { O.losa(PISTA[0], [PISTA[1].slice().reverse()], .07, S.pista, 5, null, 7); O.losa(PISTA[1], null, .06, S.pas, 6, null, 8); }
  for (const o of D.canchas) { const tipo = TIPO[o.id] || 'multi', cj = caja(o.P); O.losa(o.P, null, .11, mcan(tipo), 0, cj, 6); const z = suelo(cj.cx, cj.cy), ex = [cj.ux, cj.uy];
    if (tipo === 'sint' || tipo === 'pasto') for (const s of [-1, 1]) { const g = cj.pt(s * cj.L / 2 * .945, 0), w = tipo === 'pasto' ? 3.66 : 2.5; for (const q of [-1, 1]) cyl(O.parts, [g[0] - ex[1] * w * q, g[1] + ex[0] * w * q], z, .06, .06, 2.44, M.blanco, 6, false); beam(O.parts, [g[0] - ex[1] * w, g[1] + ex[0] * w, z + 2.44], [g[0] + ex[1] * w, g[1] - ex[0] * w, z + 2.44], .1, .1, M.blanco, false); }
    else if (tipo === 'multi' || tipo === 'azul') for (const s of [-1, 1]) { const g = cj.pt(s * (cj.L / 2 - .6), 0); cyl(O.parts, g, z, .08, .08, 3.1, M.poste, 6, false); box(O.parts, [g[0] - ex[0] * s * .7, g[1] - ex[1] * s * .7], z + 2.75, .06, 1.7, 1.05, ex, M.blanco, false); }
    else if (tipo === 'tenis') box(O.parts, [cj.cx, cj.cy], z, .04, Math.min(11, cj.W - 3), .95, ex, M.oscuro, false); }

  /* 4. parqueaderos con sus carros */
  let nc = 0;
  for (const o of D.parq) { const cj = caja(o.P), grava = o.id === 318465345; if (grava) O.losa(o.P, null, .06, S.tie, 4, null, 6); else O.losa(o.P, null, .06, S.par, [5, 16], null, 6, cj);
    const dv = [-cj.uy, cj.ux];
    for (let j = Math.floor(-cj.W / 2 / 16) - 1; j <= Math.ceil(cj.W / 2 / 16); j++) for (const [off, sg] of [[2.5, 1], [13.5, -1]]) for (let i = Math.floor(-cj.L / 2 / 2.5) - 1; i <= Math.ceil(cj.L / 2 / 2.5); i++) { const u = i * 2.5 + 1.25, v = j * 16 + off, p = cj.pt(u, v), h = hash(o.id * .01 + i * 7.3 + j * 3.1 + off); if (h > (grava ? .4 : .62) || !dentro(p[0], p[1], o.P) || dlinea(p[0], p[1], o.P, true) < 2.4 || enEdificio(p[0], p[1], 2.5)) continue; O.carro(p, [dv[0] * sg, dv[1] * sg], Math.floor(h * 97)); nc++; } }

  /* 5. piscinas, lago, teatrino, tanques y plaza */
  PISC.forEach((P, k) => { O.losa(ANDEN[k], [P.slice().reverse()], .07, S.con, 2.5, null, 4); O.losa(P, null, .03, S.agua, 4, null, 6); if (Math.abs(areaP(P)) > 400) O.cobertizo(corrido(P, 2.2), { h: 6.5, r: 'dos', m: 'met', paso: 6.5, grueso: .14 }); });
  for (const o of D.agua) { O.losa(o.P, null, .14, S.lago, 6, null, 6); const c = centro(o.P), cj = caja(o.P), a = cj.pt(cj.L / 2 + 1, 0), b = cj.pt(cj.L / 2 - 6, 0), z = suelo(c[0], c[1]) + .5; beam(O.parts, [a[0], a[1], z], [b[0], b[1], z], 1.6, .14, M.madera); }
  for (const o of D.teatro) { const cj = caja(o.P); O.losa(o.P, null, .08, S.ado, 2.4, null, 5); const z = suelo(cj.cx, cj.cy); for (let k = 0; k < 4; k++) { const p = cj.pt(0, -cj.W / 2 + 1 + k * .9); box(O.parts, p, z + k * .38, Math.max(4, cj.L - 3), .9, .4, [cj.ux, cj.uy], M.hormigon); } }
  for (const o of D.tanq) { const c = centro(o.P), r = Math.sqrt(Math.abs(areaP(o.P)) / Math.PI); cyl(O.parts, c, suelo(c[0], c[1]) - .3, r, r, 4.8, M.blanco, 18); }
  { const Q = circulo(PLAZA.c, PLAZA.r, 28), cj = { L: PLAZA.r * 2, W: PLAZA.r * 2, uv: (x, y) => [x - PLAZA.c[0], y - PLAZA.c[1]] };
    const rosa = new THREE.MeshStandardMaterial({ map: tex(512, 512, (c, w) => { c.fillStyle = '#c9b48c'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); for (let r = 250; r > 20; r -= 46) { c.strokeStyle = 'rgba(120,95,60,.5)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.stroke(); } for (let k = 0; k < 16; k++) { c.rotate(Math.PI / 8); c.fillStyle = k & 1 ? '#a8845a' : '#e2d2ae'; c.beginPath(); c.moveTo(0, 0); c.lineTo(k & 1 ? 26 : 40, 0); c.lineTo(0, k & 1 ? -130 : -225); c.closePath(); c.fill(); } c.fillStyle = '#8f6f4a'; c.beginPath(); c.arc(0, 0, 22, 0, 6.2832); c.fill(); }), roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    O.losa(Q, null, .1, rosa, 0, cj, 5);
    /* astas del parque de banderas: Colombia, Risaralda, Pereira y la universidad */
    const mf = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 }), Bf = O.buf(mf), FL = [[[.98, .82, .1], [.98, .82, .1], [.05, .22, .58], [.75, .08, .12]], [[.1, .5, .22], [.1, .5, .22], [.1, .5, .22], [.1, .5, .22]], [[.85, .1, .12], [.85, .1, .12], [.98, .82, .1], [.98, .82, .1]], [[.95, .95, .95], [.08, .25, .5], [.08, .25, .5], [.95, .95, .95]]];
    FL.forEach((F, k) => { const x = PLAZA.c[0] - 9 + k * 6, y = PLAZA.c[1] - PLAZA.r - 4, z = suelo(x, y); cyl(O.parts, [x, y], z, .07, .045, 9.5, M.blanco, 8, false); for (let q = 0; q < 4; q++) { const z1 = z + 9.3 - q * .32, z0 = z1 - .32; Bf.quad([x, y, z0], [x + 1.9, y + .12, z0], [x + 1.9, y + .12, z1], [x, y, z1], null, F[q]); } }); }

  /* 6. esculturas: el busto de Jorge Roa, Prometeo encadenado y Palíndromo (siluetas) */
  const pt = n => D.pts.find(p => p[0].indexOf(n) >= 0);
  { const p = pt('Busto'); if (p) { const q = [PLAZA.c[0], PLAZA.c[1]], z = suelo(q[0], q[1]); box(O.parts, q, z, .75, .75, 1.6, [1, 0], M.piedra); box(O.parts, q, z + 1.6, .62, .3, .34, [1, 0], M.bronce); const h = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), M.bronce); h.position.set(q[0], z + 2.12, -q[1]); h.castShadow = true; h.updateMatrix(); h.matrixAutoUpdate = false; O.parts.add(h); } }
  { const p = pt('Prometeo'); if (p) { const q = [p[1], p[2]], z = suelo(q[0], q[1]); box(O.parts, q, z - .2, 2.6, 1.9, 1.5, [.9, .44], M.piedra); box(O.parts, [q[0] + .2, q[1]], z + 1.3, 1.3, 1.1, .9, [.6, .8], M.piedra);
      beam(O.parts, [q[0], q[1], z + 2.1], [q[0] + .25, q[1], z + 3.25], .55, .34, M.bronce); for (const s of [-1, 1]) { beam(O.parts, [q[0] + .2, q[1] + s * .22, z + 3.1], [q[0] + .1, q[1] + s * 1.05, z + 3.75], .15, .15, M.bronce); beam(O.parts, [q[0] - .05, q[1] + s * .16, z + 2.2], [q[0] - .5, q[1] + s * .3, z + 1.45], .2, .2, M.bronce); }
      const h = new THREE.Mesh(new THREE.SphereGeometry(.21, 10, 8), M.bronce); h.position.set(q[0] + .38, z + 3.5, -q[1]); h.castShadow = true; h.updateMatrix(); h.matrixAutoUpdate = false; O.parts.add(h); } }
  { const p = pt('Palindrome'); if (p && !enEdificio(p[1], p[2], 1)) { const z = suelo(p[1], p[2]); box(O.parts, [p[1], p[2]], z, 2.4, 2.4, .3, [1, 0], M.hormigon); for (const a of [0, 1.57]) { const m = new THREE.Mesh(new THREE.TorusGeometry(1.5, .13, 8, 28, Math.PI), M.rojo); m.position.set(p[1], z + .3, -p[2]); m.rotation.y = a; m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; O.parts.add(m); } } }

  /* 7. el aviso de la entrada principal, frente a la calle 10 */
  { const c = [3513.5, 1425.5], z = suelo(c[0], c[1]), L = 9.4, mt = new THREE.MeshStandardMaterial({ map: tex(1024, 192, (g, w, h) => { g.fillStyle = '#143f7c'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4122f'; g.fillRect(0, h - 18, w, 18); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 62px Arial, sans-serif'; g.fillText('UNIVERSIDAD TECNOLÓGICA', w / 2, 58); g.font = '800 56px Arial, sans-serif'; g.fillText('DE PEREIRA', w / 2, 126); }), roughness: .7, side: THREE.DoubleSide }), B = O.buf(mt);
    box(O.parts, c, z - .3, L, .4, 2.1, [0, 1], M.hormigon); B.quad([c[0] - .22, c[1] + L / 2 - .2, z + .2], [c[0] - .22, c[1] - L / 2 + .2, z + .2], [c[0] - .22, c[1] - L / 2 + .2, z + 1.7], [c[0] - .22, c[1] + L / 2 - .2, z + 1.7]); }

  /* 8. cercas de malla */
  { const mc2 = new THREE.MeshStandardMaterial({ map: (() => { const t = tex(64, 64, (c, w) => { c.strokeStyle = 'rgba(150,156,158,.95)'; c.lineWidth = 2.2; for (let k = -64; k < 128; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 64, 64); c.moveTo(k + 64, 0); c.lineTo(k, 64); c.stroke(); } c.fillStyle = 'rgba(150,156,158,1)'; c.fillRect(0, 0, w, 3); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })(), transparent: true, alphaTest: .2, side: THREE.DoubleSide, roughness: .7 }), B = O.buf(mc2, false);
    for (const f of D.cercas) { const E = estaciones(f.P, 3); for (let k = 0; k < E.length; k++) { const e = E[k], z = suelo(e.p[0], e.p[1]); if (enEdificio(e.p[0], e.p[1], .3)) continue; cyl(O.parts, e.p, z - .2, .035, .035, 2.4, M.poste, 5, false); if (!k) continue; const a = E[k - 1], za = suelo(a.p[0], a.p[1]), l = Math.hypot(e.p[0] - a.p[0], e.p[1] - a.p[1]); if (l > 4.5) continue; B.quad([a.p[0], a.p[1], za], [e.p[0], e.p[1], z], [e.p[0], e.p[1], z + 2.1], [a.p[0], a.p[1], za + 2.1], [0, 0, l / 1.2, 0, l / 1.2, 1.75, 0, 1.75]); } } }

  const g = O.fin(); G.scene.add(g); CAMPUS.group = g; CAMPUS.tri = O.tri; CAMPUS.carros = nc; CAMPUS.faros = faros.length; CAMPUS.totems = tot.length;
}
