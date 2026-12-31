/* Estaciones de Megabús de Pereira, donde las sitúa OpenStreetMap, modeladas sobre fotos de calle (Av. del Ferrocarril, Av. 30 de Agosto):
   plataforma elevada sobre un zócalo de piedra, estructura y cubierta de acero gris, cerramiento de lamas, banda verde con el nombre,
   rampa con barandas en cada extremo y, en la calzada de al lado, el carril «SOLO BUS» con su línea amarilla. */
import * as THREE from 'three';
import { clamp } from '../util.js';
import { W, gz, nearRoad } from '../world.js';
import { nearest } from '../track.js';
import { G } from './scene.js';
import { mergeStatic } from './merge.js';
import { tex } from './landmarks.js';
import { MEGABUS } from './megabusdata.js';

export const BUS = { list: [], group: null };
/* Estaciones que el tren desplaza del separador y cuya plazoleta vecina queda más lejos de lo que busca la regla general: su sitio a mano.
   · Villavicencio (avenida del Ferrocarril, al norte de la carrera 9): a la plazoleta arbolada del costado occidental, al pie de la pasarela.
   · Victoria (carrera 10 con calle 16): pegada a la acera del norte, delante del Centro Cultural Lucy Tejada, como en la calle; la regla
     general la pasaba al lado sur del carril, sobre la calzada, y dejaba en pie la casa genérica que el mapa pone en su andén.
   · Otún (carrera 10 con calle 20): en el andén del norte, sobre su propio volumen del IGAC, junto al carril exclusivo; la regla general la
     dejaba en medio de la calzada.
   · Libertad (calle 13 con carrera 8.ª): del lado del Parque La Libertad, donde está; la regla general la pasaba al otro lado del carril
     y dejaba en pie el bloque genérico que el mapa pone en su sitio (libertad.js le deja el entrante en el borde del parque).
   · El Lago (carrera 8.ª) y Claret (carrera 7.ª): en el borde del Parque El Lago Uribe Uribe, donde las pone la cartografía 1:1.000 del
     IGAC; a El Lago la regla general la pasaba al medio de la calzada de la carrera 8.ª y dejaba en pie su bloque genérico (lago.js les
     deja el sitio entre el andén y los prados).
   · Condina (avenida 30 de Agosto, calzada sur): del lado del Parque Olaya, al norte del carril del bus, sobre su propio volumen del IGAC;
     la regla general la pasaba a los carriles de los carros y dejaba en pie la casa genérica.
   · Central (carrera 6 con calle 20): al sur del carril, pegada al pasaje del centro comercial Estación Central. La levanta estacioncentral.js. */
const SITIO = { Villavicencio: [3635, 3352], Victoria: [3139.3, 3258.1], 'Otún': [2773, 3302.5], 'Libertad CL 13-K8': [3470.6, 3444.1], 'El Lago': [2406.8, 3532], Claret: [2410.9, 3612.9], 'Cañarte K7-CL 28': [2027.7, 3658.2], Mercados: [2012, 3575.6], Condina: [2750.4, 2897.8], Central: [2873.1, 3657.7] };

/* antes de levantar la ciudad: qué estaciones caben (las que caen sobre la vía del tren, no) y fuera su volumen genérico */
/* ¿un carro centrado en (x, y) quedaría montado en una estación? */
export const enEstacion = (x, y) => BUS.list.some(s => { const dx = x - s.cx, dy = y - s.cy; return Math.abs(dx * s.ux + dy * s.uy) < s.L / 2 + 2.6 && Math.abs(dy * s.ux - dx * s.uy) < s.Wd / 2 + 1.1; });
export function prepMegabus() {
  BUS.list = [];
  const inRect = (s, x, y, mg) => { const dx = x - s.cx, dy = y - s.cy; return Math.abs(dx * s.ux + dy * s.uy) < s.L / 2 + mg && Math.abs(dy * s.ux - dx * s.uy) < s.Wd / 2 + mg; };
  const tapa = s => { let n = 0; for (let b = 0; b < W.nb; b++) if (!W.bHide[b] && Math.abs(W.bCx[b] - s.cx) < 50 && Math.abs(W.bCy[b] - s.cy) < 50 && inRect(s, W.bCx[b], W.bCy[b], Math.min(4, W.bR[b] * .5))) n++; return n; };
  for (const [name, cx, cy, ux, uy, L0, W0] of MEGABUS) {
    const L = clamp(L0, 18, 60), Wd = clamp(W0, 3.8, 6.2), s = { name, cx, cy, ux, uy, L, Wd, L0, W0, movida: false }, nr = nearest(cx, cy, 16), sitio = SITIO[name];
    if (sitio) Object.assign(s, { cx: sitio[0], cy: sitio[1], movida: true });
    else if (nr && nr.d < 14) {
      /* el tren ocupa el separador donde está la estación: se pasa a la acera del lado con menos construcciones, al otro lado de la calzada */
      let best = null;
      for (const sd of [1, -1]) { let hit = false;
        for (let D = 8; D <= 24; D += .5) { const x = cx - uy * sd * D, y = cy + ux * sd * D, rd = nearRoad(x, y, 6, 14), libre = !rd || rd.d > rd.hw + Wd / 2 + .5;
          if (!libre) { hit = true; continue; } if (!hit) continue;
          const c = Object.assign({}, s, { cx: x, cy: y, movida: true }), n = tapa(c); if (!best || n < best.n) best = { c, n }; break; } }
      if (!best || best.n > 4) continue; Object.assign(s, best.c);
    } else { const rd = nearRoad(cx, cy, 6, 6);
      /* el mapa dibuja el andén encima de su propio carril (Central, en la Carrera 6): la estación va al borde de la calzada, del lado con menos construcciones */
      if (rd && rd.d < Wd / 2 + .4) { let best = null; const D = rd.hw + Wd / 2 + .35; for (const sd of [1, -1]) { const c = Object.assign({}, s, { cx: rd.px - uy * sd * D, cy: rd.py + ux * sd * D, movida: true }), n = tapa(c); if (!best || n < best.n) best = { c, n }; } Object.assign(s, best.c); } }
    BUS.list.push(s);
  }
  for (let b = 0; b < W.nb; b++) for (const s of BUS.list) { if (Math.abs(W.bCx[b] - s.cx) > 50 || Math.abs(W.bCy[b] - s.cy) > 50) continue; if (inRect(s, W.bCx[b], W.bCy[b], s.movida ? Math.min(4, W.bR[b] * .5) : 2)) W.bHide[b] = 1; }
}

export function buildMegabus() {
  const root = new THREE.Group(), out = new THREE.Group(); out.name = 'megabus'; BUS.group = out;
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .8, metalness: 0, envMapIntensity: .5 }, o));
  const stone = tex(256, 128, (c, w, h) => { c.fillStyle = '#5b5852'; c.fillRect(0, 0, w, h); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < h; y += 16) for (let x = -20; x < w;) { const bw = 22 + r() * 30, g = 96 + r() * 44; c.fillStyle = `rgb(${g | 0},${(g * .97) | 0},${(g * .9) | 0})`; c.fillRect(x + 1.5, y + 1.5, bw - 3, 13); x += bw; } });
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping; stone.repeat.set(7, 1);
  /* lamas: franjas claras sobre fondo oscuro, opacas, para que de lejos se lean como celosía y no como un paño liso */
  const slat = tex(8, 64, (c, w, h) => { c.fillStyle = '#3a4046'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { c.fillStyle = '#b9bdc0'; c.fillRect(0, y, w, 5); } });
  const word = tex(256, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ecebe2'; c.textAlign = 'center'; c.font = '900 92px "Barlow Condensed", "Arial Narrow", sans-serif'; c.save(); c.translate(w / 2, 0); c.scale(1, 2.3); c.fillText('BUS', 0, 92); c.fillText('SOLO', 0, 206); c.restore(); });
  const mStone = std({ map: stone, roughness: .95 }), mFloor = std({ color: 0x9d9c97, roughness: .9 }), mSteel = std({ color: 0xaeb2b5, metalness: .55, roughness: .45 }), mRoof = std({ color: 0x7c8185, metalness: .4, roughness: .55 }), mGreen = std({ color: 0x2f8f58, roughness: .6 }),
    mSlat = std({ map: slat, side: THREE.DoubleSide, metalness: .4, roughness: .5 });
  const dec = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -18 }, o)), mLine = dec({ color: 0xd9b422 }), mWord = dec({ map: word, alphaTest: .45 });
  const unit = new THREE.BoxGeometry(1, 1, 1), PH = .95, RL = 8.5, DL = { pos: [], idx: [] }, DW = { pos: [], uv: [], idx: [] };
  for (const s of BUS.list) {
    if ((W.estacionPropia || []).includes(s.name)) continue;
    const { L, Wd } = s, hw = Wd / 2, th = Math.atan2(s.uy, s.ux), zA = gz(s.cx - s.ux * L / 2, s.cy - s.uy * L / 2), zB = gz(s.cx + s.ux * L / 2, s.cy + s.uy * L / 2), g = new THREE.Group();
    g.position.set(s.cx, (zA + zB) / 2, -s.cy); g.quaternion.setFromEuler(new THREE.Euler(0, th, Math.atan2(zB - zA, L), 'YZX'));
    /* caja en el sistema de la estación: x a lo largo, y hacia arriba, z a lo ancho */
    const box = (x, y, z, sx, sy, sz, mat, cast, rz) => { const m = new THREE.Mesh(unit, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); if (rz) m.rotation.z = rz; m.castShadow = !!cast; m.receiveShadow = true; g.add(m); };
    box(0, (PH - 1.6) / 2, 0, L, PH + 1.6, Wd, mStone, true); box(0, PH + .04, 0, L, .08, Wd, mFloor);
    const n = Math.max(4, Math.round(L / 4.4)), bay = (L - .6) / n;
    for (let i = 0; i <= n; i++) for (const sd of [-1, 1]) box(-L / 2 + .3 + i * bay, PH + 1.5, sd * (hw - .12), .14, 3, .14, mSteel, true);
    for (let i = 0; i < n; i++) { if (i % 3 === 1) continue; const xm = -L / 2 + .3 + (i + .5) * bay;   /* uno de cada tres vanos queda abierto: las puertas */
      for (const sd of [-1, 1]) { box(xm, PH + .55, sd * (hw - .12), bay - .14, 1, .05, mSteel); box(xm, PH + 1.85, sd * (hw - .12), bay - .14, 1.5, .04, mSlat); } }
    box(0, PH + 3.08, 0, L + 1, .16, Wd + 1.4, mRoof, true); for (const sd of [-1, 1]) box(0, PH + 2.88, sd * (hw + .7), L + 1, .3, .06, mGreen);
    const sign = std({ map: tex(512, 64, (c, w, h) => { c.fillStyle = '#2f8f58'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f6f1'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 34px "Barlow Condensed", "Arial Narrow", sans-serif'; c.fillText(('MEGABÚS · ' + s.name).toUpperCase().slice(0, 34), w / 2, h / 2 + 2, w - 24); }), roughness: .6 });
    for (const e of [-1, 1]) {
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(Wd + 1.4, .42), sign); sp.position.set(e * (L / 2 + .52), PH + 2.9, 0); sp.rotation.y = e * Math.PI / 2; g.add(sp);
      /* rampa de acceso: losa inclinada sobre escalones de piedra, con baranda a cada lado */
      const hyp = Math.hypot(RL, PH), rz = -e * Math.atan2(PH, RL), rw = Wd - 1.2;
      box(e * (L / 2 + RL / 2), PH / 2 - .02, 0, hyp, .12, rw, mFloor, false, rz);
      for (let k = 0; k < 3; k++) { const hk = PH * (1 - (k + 1) / 3); box(e * (L / 2 + (k + .5) * RL / 3), (hk - 1.6) / 2, 0, RL / 3, hk + 1.6, rw, mStone, true); }
      for (const sd of [-1, 1]) { const z = sd * (rw / 2 - .04); box(e * (L / 2 + RL / 2), PH / 2 + 1, z, hyp, .05, .05, mSteel, false, rz); box(e * (L / 2 + RL / 2), PH / 2 + .55, z, hyp, .04, .04, mSteel, false, rz);
        for (let q = 0; q <= 4; q++) box(e * (L / 2 + q * RL / 4), PH * (1 - q / 4) + .5, z, .05, 1, .05, mSteel); }
    }
    root.add(g);
    /* en la calzada de cada lado, si la hay: línea amarilla del carril y «SOLO BUS» antes y después de la estación */
    const rx = s.uy, ry = -s.ux, P = (x, z) => [s.cx + s.ux * x + rx * z, s.cy + s.uy * x + ry * z];
    for (const sd of (W.carrilPropio || []).includes(s.name) ? [] : [-1, 1]) {
      const pc = P(0, sd * (hw + 2)), rd = nearRoad(pc[0], pc[1], 2, 4); if (!rd || Math.abs(rd.ex * s.ux + rd.ey * s.uy) < .8) continue;
      const v3 = (x, z, t) => { const p = P(x, z); t.pos.push(p[0], gz(p[0], p[1]) + .15, -p[1]); }, zl = sd * (hw + 3.9), NS = Math.ceil((L + 36) / 6);
      for (let k = 0; k < NS; k++) { const x0 = -L / 2 - 18 + k * (L + 36) / NS, x1 = x0 + (L + 36) / NS, o = DL.pos.length / 3; v3(x0, zl - .09, DL); v3(x1, zl - .09, DL); v3(x1, zl + .09, DL); v3(x0, zl + .09, DL); DL.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
      for (const e of [-1, 1]) { const xa = e * (L / 2 + 10) - sd * 3.3, xb = xa + sd * 6.6, za = sd * (hw + 2) - sd * 1.15, zb = za + sd * 2.3, o = DW.pos.length / 3;   /* el que circula por este lado avanza hacia sd·x: lee de abajo arriba */
        v3(xa, za, DW); v3(xa, zb, DW); v3(xb, zb, DW); v3(xb, za, DW); DW.uv.push(0, 0, 1, 0, 1, 1, 0, 1); DW.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    }
  }
  const merged = mergeStatic(root); while (merged.children.length) out.add(merged.children[0]);
  for (const [D, mat] of [[DL, mLine], [DW, mWord]]) { if (!D.idx.length) continue; const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(D.pos, 3)); if (D.uv) ge.setAttribute('uv', new THREE.Float32BufferAttribute(D.uv, 2)); ge.setIndex(D.idx); ge.computeVertexNormals();
    const m = new THREE.Mesh(ge, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = 9; mat.side = THREE.DoubleSide; out.add(m); }
  G.scene.add(out);
}
