/* Los semáforos de todo el mapa. Un solo reloj cambia las luces de los que pone este módulo y de los que ponen las zonas hechas a mano.

   · Un cruce sale de tres sitios: los puntos del mapa (OpenStreetMap), las caras que registran las zonas (caraSem) y la lista de semaforosdata.js.
   · Los accesos se leen de W.ways: quién entra, con qué rumbo y si la vía es de sentido único. Los que van por el mismo eje comparten fase;
     los que se cruzan nunca tienen verde ni ámbar a la vez, y entre fases hay dos segundos con todo en rojo.
   · Cada acceso sin semáforo propio recibe un poste antes de la esquina, a su derecha, con una cara sobre el carril y otra en el poste.
   · Postes, brazos, cajas y luces son mallas instanciadas por sectores de 500 m. Al cambiar una fase solo se escribe el color de sus luces.

   W.semaforos = [{ x, y, r, accesos: [{ h, estado }] }]. h es el rumbo de quien entra (0 norte, π/2 oriente); estado, 'verde', 'ambar' o 'rojo'.
   Una zona nueva solo tiene que llamar a caraSem al construirse. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { W, M, CELL, inPoly, enTrinchera } from '../world.js';
import { nearest } from '../track.js';
import { hash2, angDiff, clamp } from '../util.js';
import { G } from './scene.js';
import { gt } from './calle.js';
import { CRUCES_SEM } from './semaforosdata.js';

export const SEM = { group: null, cruces: [], caras: [], postes: 0, sinSitio: 0, contra: [] };
const AMBAR = 3, TODO = 2, SECTOR = 500, LEJOS = 750;
const ON = { rojo: [2.1, .10, .05], ambar: [2, .86, .06], verde: [.08, 1.7, .62] }, OFF = { rojo: [.075, .012, .01], ambar: [.075, .042, .008], verde: [.008, .05, .026] }, TRES = ['rojo', 'ambar', 'verde'];

/* una cara ya dibujada por su zona: (x, y) en el plano de las luces, zs las cotas de roja, ámbar y verde, (fx, fy) hacia dónde mira, r el radio de la luz */
export function caraSem(x, y, zs, fx, fy, r = .1) { const l = Math.hypot(fx, fy) || 1; SEM.caras.push({ x, y, zs, fx: fx / l, fy: fy / l, r, mano: true }); }

/* ───────── los accesos de un cruce ───────── */
/* solo en los cruces confirmados cuenta también el carril exclusivo del Megabús (la calle 24), que el mapa trae como vía de servicio */
const delBus = P => P.cls === 6 && (P.fl & 17) === 17 && P.hw < 2.1;
const sirve = P => (P.cls <= 2 || delBus(P)) && !P.rio && !(P.fl & (2 | 128)) && (P.hw >= 2 || P.cls === 6) && P.length >= 4;
const ancho = P => Math.max(P.hw, P.hwFarola || 0);
/* las vías que pasan cerca de cada punto, buscadas una sola vez para todos */
function viasDe(L, R) {
  const T = new Map(), k = (i, j) => i * 8192 + j; for (const c of L) { c.vias = new Set(); const i = c.x >> 6, j = c.y >> 6; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = k(i + a, j + b); (T.get(q) || T.set(q, []).get(q)).push(c); } }
  for (const P of W.ways) { if (!sirve(P)) continue; for (let i = 2; i < P.length; i += 2) { const x0 = P[i - 2], y0 = P[i - 1], dx = P[i] - x0, dy = P[i + 1] - y0, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 40)); for (let q = 0; q <= n; q++) { const C = T.get(k((x0 + dx * q / n) >> 6, (y0 + dy * q / n) >> 6)); if (C) for (const c of C) if (!c.vias.has(P) && (P.cls <= 2 || c.de === 'confirmado' || c.procedencia === 'confirmado') && cerca(P, c.x, c.y).d < R) c.vias.add(P); } } }
}
/* el punto de la vía más cercano: distancia, abscisa y largo */
function cerca(P, x, y) {
  let d = 1e9, s = 0, S = 0, px = 0, py = 0; for (let i = 2; i < P.length; i += 2) { const x0 = P[i - 2], y0 = P[i - 1], dx = P[i] - x0, dy = P[i + 1] - y0, l = Math.hypot(dx, dy); if (l < .01) continue; const t = clamp(((x - x0) * dx + (y - y0) * dy) / (l * l), 0, 1), e = Math.hypot(x0 + dx * t - x, y0 + dy * t - y); if (e < d) { d = e; s = S + l * t; px = x0 + dx * t; py = y0 + dy * t; } S += l; }
  return { d, s, L: S, x: px, y: py };
}
const enVia = (P, s) => { for (let i = 2; i < P.length; i += 2) { const dx = P[i] - P[i - 2], dy = P[i + 1] - P[i - 1], l = Math.hypot(dx, dy); if (l < .01) continue; if (s <= l || i === P.length - 2) { const t = clamp(s / l, 0, 1); return [P[i - 2] + dx * t, P[i - 1] + dy * t, dx / l, dy / l]; } s -= l; } };
/* lleva el punto al cruce de dos vías que esté más cerca; null si no hay ninguno a menos de lim */
function centra(c, lim) {
  const V = [...c.vias]; let b = null, bd = lim;
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) { const P = V[i], Q = V[j];
    for (let a = 2; a < P.length; a += 2) { const ax = P[a - 2], ay = P[a - 1], ux = P[a] - ax, uy = P[a + 1] - ay, ul = Math.hypot(ux, uy); if (ul < .01 || Math.hypot(ax - c.x, ay - c.y) > ul + lim) continue;
      for (let e = 2; e < Q.length; e += 2) { const bx = Q[e - 2], by = Q[e - 1], vx = Q[e] - bx, vy = Q[e + 1] - by, vl = Math.hypot(vx, vy); if (vl < .01) continue; const D = ux * vy - uy * vx; if (Math.abs(D) < ul * vl * .6) continue;
        const t = ((bx - ax) * vy - (by - ay) * vx) / D, u = ((bx - ax) * uy - (by - ay) * ux) / D; if (t < -3 / ul || t > 1 + 3 / ul || u < -3 / vl || u > 1 + 3 / vl) continue; const x = ax + ux * t, y = ay + uy * t, d = Math.hypot(x - c.x, y - c.y); if (d < bd) { bd = d; b = [x, y]; } } } }
  return b;
}
function accesosDe(c) {
  const A = []; let cruz = 0;
  for (const P of c.vias) { const q = cerca(P, c.x, c.y); if (q.d > c.r) continue; const uno = !!(P.fl & 1);
    for (const lado of [1, -1]) { if (lado < 0 && uno) continue; const largo = lado > 0 ? q.s : q.L - q.s; if (largo < 14) continue; const p = enVia(P, lado > 0 ? q.s - 11 : q.s + 11), h = Math.atan2(p[2] * lado, p[3] * lado);
      const rep = A.find(a => Math.abs(angDiff(a.h, h)) < .45 && Math.hypot(a.px - p[0], a.py - p[1]) < 3.2); if (rep) continue; A.push({ h, estado: 'rojo', P, lado, s: q.s, uno, hw: ancho(P), px: p[0], py: p[1], caras: [] }); }
  }
  /* medio ancho de lo que cada uno cruza */
  for (const a of A) { cruz = 0; for (const P of c.vias) { const q = cerca(P, c.x, c.y); if (q.d > c.r) continue; const t = enVia(P, q.s); if (Math.abs(t[2] * Math.cos(a.h) - t[3] * Math.sin(a.h)) > .6) cruz = Math.max(cruz, ancho(P) + Math.abs((q.x - c.x) * Math.sin(a.h) + (q.y - c.y) * Math.cos(a.h))); } a.cruz = cruz || 2; }
  return A;
}

/* ───────── fases ───────── */
const enEje = (a, b) => Math.abs(Math.sin(a - b)) < .64;   /* menos de 40°: van por el mismo eje */
function fases(c) {
  const F = []; for (const a of c.accesos) { let g = F.findIndex(q => q.every(h => enEje(h, a.h))); if (g < 0) { g = F.length; F.push([]); } F[g].push(a.h); a.grupo = g; }
  c.n = Math.max(1, F.length); c.ciclo = c.ciclo || 58 + Math.floor(hash2(c.x, c.y) * 5) * 3; c.verde = c.n === 1 ? c.ciclo - 22 : c.ciclo / c.n - AMBAR - TODO; c.desfase = hash2(c.y, c.x) * c.ciclo; c.prox = -1;
}
/* estado de un grupo en el instante t, y cuánto falta para que cambie algo en el cruce */
export function faseSem(c, grupo, t) {
  const u = (((t + c.desfase) % c.ciclo) + c.ciclo) % c.ciclo, T = c.n === 1 ? c.ciclo : c.ciclo / c.n, k = Math.min(c.n - 1, Math.floor(u / T)), w = u - k * T; const e = w < c.verde ? 'verde' : w < c.verde + AMBAR ? 'ambar' : 'rojo';
  return [k === grupo ? e : 'rojo', (w < c.verde ? c.verde : w < c.verde + AMBAR ? c.verde + AMBAR : T) - w];
}

/* ───────── dónde cabe el poste ───────── */
const dentroEdif = (x, y) => { const ci = clamp((y / CELL) | 0, 0, W.ly - 1), cj = clamp((x / CELL) | 0, 0, W.lx - 1); for (let j = Math.max(0, ci - 1); j <= Math.min(W.ly - 1, ci + 1); j++) for (let i = Math.max(0, cj - 1); i <= Math.min(W.lx - 1, cj + 1); i++) { const q = j * W.lx + i; for (let k = W.bStart[q]; k < W.bStart[q + 1]; k++) { const b = W.bIdx[k]; if (Math.abs(W.bCx[b] - x) < W.bR[b] && Math.abs(W.bCy[b] - y) < W.bR[b] && inPoly(b, x, y)) return true; } } return false; };
function sitio(c, a) {
  for (const lat of a.uno ? [1, -1] : [1]) for (const mas of [0, 1.5, 3, 5, 7.5]) for (const o of [.8, .5]) {
    const d = a.cruz + 2.6 + mas, s = a.lado > 0 ? a.s - d : a.s + d; if (s < 0 || s > cerca(a.P, c.x, c.y).L) continue; const q = enVia(a.P, s), tx = q[2] * a.lado, ty = q[3] * a.lado, of = (a.hw + o) * lat, x = q[0] + ty * of, y = q[1] - tx * of;
    if (nearest(x, y, 5) || enTrinchera(x, y) || dentroEdif(x, y)) continue; let libre = true; for (const P of c.vias) if (P !== a.P && cerca(P, x, y).d < ancho(P) + .35) { libre = false; break; } if (!libre) continue;
    return { x, y, z: gt(x, y) + .22, tx, ty, bx: -ty * lat, by: tx * lat, L: clamp(a.uno ? a.hw + o : a.hw / 2 + o, 2, 5) }; }
  return null;
}

/* ───────── las piezas ───────── */
const pinta = (g, r, v, b) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let k = 0; k < n; k++) { c[k * 3] = r; c[k * 3 + 1] = v; c[k * 3 + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const tubo = (r1, r0, y0, y1, c, n = 8) => pinta(new THREE.CylinderGeometry(r1, r0, y1 - y0, n).translate(0, (y0 + y1) / 2, 0), ...c);
function geos() {
  const gris = [.42, .44, .45], ne = [.018, .018, .02], bl = [.72, .72, .69], caja = [.02, .021, .023], P = [tubo(.065, .1, -.5, 5.75, gris), tubo(.15, .17, -.5, .12, [.36, .35, .33])];
  for (let k = 0; k < 6; k++) P.push(tubo(.108, .11, .15 + k * .33, .15 + (k + 1) * .33, k % 2 ? bl : ne)); P.push(pinta(new THREE.SphereGeometry(.075, 8, 4).translate(0, 5.75, 0), ...gris));
  /* la caja mira hacia +z; el origen es el centro de la luz ámbar. Las viseras son medios tubos abiertos por debajo */
  const Q = [pinta(new THREE.BoxGeometry(.34, 1.02, .2).translate(0, 0, -.11), ...caja), pinta(new THREE.BoxGeometry(.4, 1.08, .015).translate(0, 0, -.03), ...caja), pinta(new THREE.BoxGeometry(.05, .26, .05).translate(0, .6, -.11), ...gris)];
  for (const y of [.31, 0, -.31]) Q.push(pinta(new THREE.CylinderGeometry(.125, .13, .2, 10, 1, true, -1.95, 3.9).rotateX(-Math.PI / 2).translate(0, y, .09), ...caja));
  return { poste: mergeGeometries(P), brazo: pinta(new THREE.CylinderGeometry(.04, .055, 1, 7).rotateZ(-Math.PI / 2).translate(.5, 0, 0), ...gris), caja: mergeGeometries(Q), peaton: mergeGeometries([pinta(new THREE.BoxGeometry(.3, .62, .18).translate(0, 0, -.1), ...caja), pinta(new THREE.BoxGeometry(.34, .03, .16).translate(0, .32, .06), ...caja)]), luz: new THREE.CircleGeometry(1, 14) };
}

export function buildSemaforos() {
  const mano = SEM.caras, L = [];
  /* 1. los cruces: primero los de las zonas a mano, luego los del mapa y al final la lista */
  const junto = (x, y, d) => { let b = null; for (const c of L) { const e = Math.hypot(c.x - x, c.y - y); if (e < d) { d = e; b = c; } } return b; };
  for (const f of mano) L.push({ x: f.x - f.fx * 6, y: f.y - f.fy * 6, de: 'mano', cara: f }); for (const p of M.pts || []) if (p[0] === 0) L.push({ x: p[1], y: p[2], de: 'mapa' }); for (const p of CRUCES_SEM) L.push({ x: p[0], y: p[1], de: p[2], nombre: p[3], ciclo: p[4], pea: p[5] });
  const S0 = L.splice(0); viasDe(S0, 30);
  for (const s of S0) { let q = centra(s, s.de === 'mano' ? 22 : 26); const paso = !q; if (!q) { let bd = 25; for (const P of s.vias) { const e = cerca(P, s.x, s.y); if (e.d < bd) { bd = e.d; q = [e.x, e.y]; } } } if (!q) { if (!s.cara) continue; q = [s.x, s.y]; }
    let c = junto(q[0], q[1], 24); if (!c) { c = { x: q[0], y: q[1], r: paso ? 5 : 8, procedencia: s.de, nombre: s.nombre, ciclo: s.ciclo, pea: s.pea, paso, mano: [], pts: [] }; L.push(c); } else { c.nombre = c.nombre || s.nombre; c.ciclo = c.ciclo || s.ciclo; c.pea = c.pea || s.pea; if (c.procedencia === 'estimado' || s.de === 'confirmado') c.procedencia = s.de; if (!paso) { c.paso = false; c.r = Math.max(c.r, Math.min(20, Math.hypot(q[0] - c.x, q[1] - c.y) + 9)); } } if (s.cara) c.mano.push(s.cara); }
  /* un paso a media cuadra abarca las dos calzadas que tienen semáforo */
  for (const c of L) if (c.paso) for (const f of c.mano) c.r = Math.max(c.r, Math.min(20, Math.hypot(f.x - c.x, f.y - c.y) + 3));
  viasDe(L, 24);
  /* 2. accesos, caras de las zonas y postes nuevos */
  const sect = new Map(), en = (x, y) => { const k = Math.floor(x / SECTOR) * 4096 + Math.floor(y / SECTOR); return sect.get(k) || sect.set(k, { postes: [], brazos: [], cajas: [], pea: [], luces: [] }).get(k); };
  const luz = (Z, x, y, z, fx, fy, r, color, a, pea) => { const l = { Z, i: Z.luces.length, x, y, z, fx, fy, r, color, pea }; Z.luces.push(l); a.caras.push(l); };
  for (const c of L) {
    c.accesos = accesosDe(c);
    for (const f of c.mano) { const h = Math.atan2(-f.fx, -f.fy); let a = null, b = .9; for (const q of c.accesos) { const d = Math.abs(angDiff(q.h, h)); if (d < b) { b = d; a = q; } } if (!a) { a = { h, estado: 'rojo', caras: [], suelto: true }; c.accesos.push(a); SEM.contra.push([Math.round(f.x), Math.round(f.y), +h.toFixed(2)]); } a.mano = true; const Z = en(f.x, f.y); TRES.forEach((t, k) => luz(Z, f.x + f.fx * .012, f.y + f.fy * .012, f.zs[k], f.fx, f.fy, f.r, t, a)); }
    if (!c.accesos.length) continue; fases(c);
    if (c.procedencia === 'estimado' && c.n < 2) { c.accesos = []; continue; }   /* la otra calle es peatonal o no está: no se inventa un semáforo */
    /* en un cruce hecho a mano solo se completan los accesos de otro eje: los del mismo ya se ven venir con lo que puso la zona */
    const ejes = c.accesos.filter(a => a.mano).map(a => a.h);
    for (const a of c.accesos) { if (a.mano || a.suelto || ejes.some(h => Math.abs(angDiff(h, a.h)) < .64)) continue; const p = sitio(c, a); if (!p) { SEM.sinSitio++; continue; } SEM.postes++; const Z = en(p.x, p.y), fx = -p.tx, fy = -p.ty; a.poste = [p.x, p.y]; Z.postes.push(p); Z.brazos.push(p);
      for (const [o, h] of [[p.L, 4.95], [.3, 2.95]]) { const x = p.x + p.bx * o, y = p.y + p.by * o, z = p.z + h; Z.cajas.push({ x, y, z, fx, fy }); [.31, 0, -.31].forEach((dz, k) => luz(Z, x + fx * .004, y + fy * .004, z + dz, fx, fy, .105, TRES[k], a)); }
      if (c.pea) { const x = p.x + p.tx * .2, y = p.y + p.ty * .2, z = p.z + 2.2; Z.pea.push({ x, y, z, fx: p.bx, fy: p.by }); [['rojo', .14], ['verde', -.14]].forEach(([t, dz]) => luz(Z, x + p.bx * .002, y + p.by * .002, z + dz, p.bx, p.by, .1, t, a, true)); } }
  }
  SEM.cruces = L.filter(c => c.accesos.length);
  /* 3. las mallas */
  const g = SEM.group = new THREE.Group(); g.name = 'semaforos'; const K = geos(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25, side: THREE.DoubleSide }), mLuz = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), ps = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  const malla = (geo, mt, A, pon, lejos, choca) => { if (!A.length) return null; const o = new THREE.InstancedMesh(geo, mt, A.length); A.forEach((a, i) => { pon(a); m4.compose(ps, q, sc); o.setMatrixAt(i, m4); }); o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); o.matrixAutoUpdate = false; o.userData.lejos = lejos; if (!choca) o.userData.sinChoque = true; g.add(o); return o; };
  const mira = a => { q.setFromAxisAngle(Y, Math.atan2(a.fx, -a.fy)); ps.set(a.x, a.z, -a.y); sc.set(1, 1, 1); };
  for (const Z of sect.values()) {
    const p = malla(K.poste, mat, Z.postes, a => { q.identity(); ps.set(a.x, a.z, -a.y); sc.set(1, 1, 1); }, LEJOS, true); if (p) p.castShadow = true;
    malla(K.brazo, mat, Z.brazos, a => { q.setFromAxisAngle(Y, Math.atan2(a.by, a.bx)); ps.set(a.x, a.z + 5.55, -a.y); sc.set(a.L + .1, 1, 1); }, LEJOS);
    malla(K.caja, mat, Z.cajas, mira, LEJOS); malla(K.peaton, mat, Z.pea, mira, 300);
    Z.malla = malla(K.luz, mLuz, Z.luces, a => { mira(a); sc.set(a.r, a.r, 1); }, LEJOS); for (const l of Z.luces) Z.malla.setColorAt(l.i, col.setRGB(...OFF[l.color]));
  }
  G.scene.add(g);
  W.semaforos = SEM.cruces; updateSemaforos(true);
}

/* el rojo del peatón es el verde de los carros: cruza la calle del acceso mientras ese acceso está en rojo, y deja de hacerlo unos segundos antes */
const cc = new THREE.Color();
export function updateSemaforos(todo) {
  const t = G.time; for (const c of SEM.cruces) { if (!todo && t < c.prox && t >= c.ini) continue; c.ini = t; let falta = 1e9;
    for (const a of c.accesos) { const [e, f] = faseSem(c, a.grupo, t); falta = Math.min(falta, f); const pasa = e === 'rojo' && faseSem(c, a.grupo, t + 5)[0] === 'rojo'; if (a.caras.some(l => l.pea)) falta = Math.min(falta, 1); if (!todo && e === a.estado && pasa === a.pasa) continue; a.estado = e; a.pasa = pasa;
      for (const l of a.caras) { const si = l.pea ? (l.color === 'verde') === pasa : l.color === e; l.Z.malla.setColorAt(l.i, cc.setRGB(...(si ? ON : OFF)[l.color])); l.Z.malla.instanceColor.needsUpdate = true; } }
    c.prox = t + Math.max(.02, falta); }
}
