/* ───────── Cerritos Mall y los demás edificios con forma propia de la avenida ─────────
   Cerritos Mall: las plantas de las torres y del zócalo se tomaron de la foto aérea de Esri (0,3 m por píxel); la fachada, de las
   fotos de febrero de 2026: zócalo comercial de dos pisos con dos bandas curvas grises, terraza con baranda de vidrio, dos torres
   blancas de vivienda con balcones y paños de madera, bloque oriental de vidrio oscuro, aviso vertical «cerritos mall», y delante
   jardineras, calle de servicio con carros y bolardos amarillos. Solo llevan nombre los locales que se leen en las fotos.
   Aproximado: las alturas (zócalo 10 m, torres 40 y 42 m, bloque oriental 19 m, ala occidental 16 m), deducidas de las sombras y de
   las fotos; el reparto de los locales, el despiece de las fachadas y todo lo que queda por detrás.
   Los otros (clínica del intercambiador, estación Primax, Ara, vitrinas de carros, Carulla) usan la planta de OpenStreetMap y los
   colores de las fotos; llevan aviso solo donde la foto lo deja leer. */
import * as THREE from 'three';
import { clamp, lerp, hash2 } from '../util.js';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl } from './victoria.js';
import { PROPS } from './props.js';
import { poner } from './carros.js';
import { Obra, dentro, areaP, caja, rnd } from './bloques.js';
import { AVN, geoMoto } from './cerritosav.js';
import { CERR as D } from './cerritosdata.js';

const Z = 1208.95, PI = Math.PI;
/* frente del zócalo, de occidente a oriente, suavizado */
const F0 = [[-9028, 3430.4], [-9010.4, 3427.2], [-8997.6, 3424], [-8988, 3425.6], [-8972, 3428], [-8956, 3425.6], [-8940, 3422.4], [-8924, 3422.4], [-8900, 3416], [-8876, 3408], [-8868, 3405.6]];
const FR = (() => { const c = new THREE.CatmullRomCurve3(F0.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal'), n = 84, P = c.getSpacedPoints(n).map(p => [p.x, p.y]); return P.map((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(n, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { p, t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; }); })();
const f = (k, d) => { const q = FR[k]; return [q.p[0] - q.t[1] * d, q.p[1] + q.t[0] * d]; };      /* d > 0: hacia la avenida */
const N = FR.length - 1, FONDO = [[-8869.6, 3378.4], [-8880.8, 3376.8], [-8932, 3384], [-8936.8, 3384], [-8973.6, 3375.2], [-8999, 3367], [-9026.4, 3370.4]];
const zocalo = d => { const P = []; for (let k = N; k >= 0; k--) P.push(f(k, d)); return P.concat([...FONDO].reverse()); };      /* antihorario */
const TW = [[-9020, 3392.8], [-9026.4, 3381.6], [-9026.4, 3370.4], [-8999.2, 3367.2], [-8974.4, 3373.6], [-8986.4, 3382.4], [-8988, 3392.8]], TM = [[-8979.2, 3395.2], [-8973.6, 3375.2], [-8936.8, 3384.8], [-8939.2, 3404]], TE = [[-8932, 3409.6], [-8932, 3384], [-8880.8, 3376.8], [-8871.2, 3378.4], [-8868.8, 3400.8]], TO = [[-9024.8, 3419.2], [-9026.4, 3408], [-8999.2, 3407.2], [-9002.4, 3409.6], [-8989.6, 3415.2], [-8997.6, 3420], [-9016.8, 3420.8]];
const LOTE = zocalo(16), pt = e => { const P = []; for (let k = 0; k < e.P.length; k += 2) P.push([e.P[k], e.P[k + 1]]); return areaP(P) < 0 ? P.reverse() : P; }, ES = new Map(D.espe.map(e => [e.id, { h: e.h, n: e.n, P: pt(e) }]));
export const MALL = { explanadas: [{ P: LOTE, z: Z, b: 14 }], arboles: [], tri: 0, ocupado: (x, y) => x > -9060 && x < -8840 && (y > 3362 && y < 3442) || [...ES.values()].some(e => Math.abs(e.P[0][0] - x) < 90 && dentro(x, y, e.P)), sinVia: (x, y) => x > -9060 && x < -8840 && dentro(x, y, LOTE) };
for (const id of [1373456585]) MALL.explanadas.push({ P: ES.get(id).P, z: 1261.5, b: 9 });
{ const R = rnd(4177); for (let k = 3; k < N - 1; k += 4) { if (k > 38 && k < 46) continue; const p = f(k, 5.6); MALL.arboles.push([p[0], p[1], 1.1 + R() * .7, R() < .5 ? 'mata' : 'arbusto']); if (k % 8 === 3) { const q = f(k + 2, 5.8); MALL.arboles.push([q[0], q[1], 3 + R() * 1.2, 'platano']); } }
  for (const [x, y, h] of [[-9040, 3441, 15], [-9033, 3380, 14], [-8860, 3392, 11]]) MALL.arboles.push([x, y, h, 'real']); for (let k = 0; k < 22; k++) MALL.arboles.push([-9020 + k * 7 + R() * 4, 3352 + R() * 10, 11 + R() * 5, R() < .6 ? 'guadua' : 'mango']); }

const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }, FT = '"Barlow Condensed", "Arial Narrow", sans-serif';
const noche = (m, v) => { m.userData.night = v; TRK.nightMats = (TRK.nightMats || []).concat([m]); return m; };
/* locales del zócalo: celda de 512 × 256 para 8 × 4,5 m. [fondo, texto, color del texto, tipo] */
const LOC = [['#1c2a4a', 'PANISSE', '#f1efe8', 'tol'], ['#17181a', 'Ce', '#f4f4f0', 'cur'], ['#f3f1ec', '', '#d8322a', 'pun'], ['#2f9a3a', '+Farmadona', '#ffffff', ''], ['#d9d3c6', '', '#333', ''], ['#c9b89a', '', '#333', ''], ['#121315', 'GARMIN', '#f4f4f0', ''], ['#e9ddcf', '', '#8a5a44', ''], ['#24262a', '', '#eee7d8', ''], ['#e8e8e6', 'LINK BROKER', '#23324a', ''], ['#4a4d52', '', '#ddd', ''], ['#1a1a1c', 'SBD', '#ffffff', ''], ['#b9bcbf', '', '#333', 'esc'], ['#8f9396', '', '#333', 'car'], ['#e4e0d6', '', '#444', ''], ['#6d5a4a', '', '#eee', '']];
/* de oriente a occidente, tal como se suceden en las fotos; lo que no se lee va sin nombre */
const ORDEN = [0, 1, 2, 3, 5, 12, 14, 4, 15, 10, 5, 6, 7, 8, 14, 9, 4, 11, 13, 13, 13];

function materiales() {
  const R = rnd(8201), M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0, side: THREE.DoubleSide }, o || {}));
  const locales = luz => tex(2048, 1024, (c, W, H) => { c.fillStyle = luz ? '#000' : '#888'; c.fillRect(0, 0, W, H); LOC.forEach((L, k) => { const x = (k % 4) * 512, y = (k >> 2) * 256, r = rnd(k * 77 + 5); c.save(); c.beginPath(); c.rect(x, y, 512, 256); c.clip(); c.translate(x, y); c.fillStyle = luz ? '#000' : L[0]; c.fillRect(0, 0, 512, 256);
    if (L[3] === 'car') { if (!luz) { c.fillStyle = 'rgba(0,0,0,.12)'; for (let q = 0; q < 512; q += 64) c.fillRect(q, 0, 2, 256); c.fillStyle = '#5b5f62'; c.fillRect(300, 70, 150, 186); c.fillStyle = 'rgba(255,255,255,.18)'; for (let q = 70; q < 256; q += 10) c.fillRect(300, q, 150, 2); } }
    else if (L[3] === 'esc') { /* entrada: vano hondo con luz de fondo */ c.fillStyle = luz ? '#d8c39a' : '#4b4c4d'; c.fillRect(30, 40, 452, 216); if (!luz) { c.fillStyle = '#c8b48c'; c.fillRect(60, 60, 392, 26); c.fillStyle = '#23262a'; c.fillRect(150, 100, 210, 156); } }
    else { /* vitrina: vidrio, perfiles y mercancía borrosa */ c.fillStyle = luz ? '#e8d3a4' : '#27323a'; c.fillRect(22, 84, 468, 172); for (let q = 0; q < 46; q++) { c.fillStyle = luz ? 'rgba(60,40,20,.35)' : ['rgba(230,220,200,.22)', 'rgba(150,90,60,.3)', 'rgba(90,120,140,.3)', 'rgba(20,20,24,.4)'][(r() * 4) | 0]; c.fillRect(26 + r() * 440, 120 + r() * 100, 8 + r() * 36, 14 + r() * 60); } if (!luz) { c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(60, 84); c.lineTo(150, 84); c.lineTo(70, 256); c.lineTo(-20, 256); c.fill(); } c.fillStyle = luz ? '#000' : '#15171a'; for (const q of [22, 138, 256, 372, 486]) c.fillRect(q, 84, 5, 172); c.fillRect(22, 84, 468, 5);
      if (L[3] === 'tol' && !luz) { c.fillStyle = '#22355f'; c.fillRect(0, 84, 512, 30); }
      if (L[3] === 'pun' && !luz) { c.fillStyle = '#f3f1ec'; c.fillRect(0, 60, 250, 196); c.fillStyle = L[2]; for (let q = 0; q < 26; q++) { c.beginPath(); c.arc(r() * 512, r() * 250, 9 + r() * 20, 0, 7); c.fill(); } }
      if (L[1]) { c.fillStyle = luz && L[2] !== '#23324a' && L[2] !== '#8a5a44' ? '#fff' : L[2]; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = L[3] === 'cur' ? 'italic 700 92px Georgia, serif' : '700 56px ' + FT; c.fillText(L[1], 256, 46); } }
    if (!luz) { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, 0, 3, 256); c.fillRect(509, 0, 3, 256); } c.restore(); }); });
  M.loc = noche(new THREE.MeshStandardMaterial({ map: locales(false), emissiveMap: locales(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .55, side: THREE.DoubleSide }), 1.1);
  /* torres: cuatro vanos distintos (ventana, balcón, madera, muro) por cuatro pisos con distintas luces */
  const torre = luz => rep(tex(1024, 1024, (c, W) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 256, y = j * 256, on = hash2(i * 3.7 + 1, j * 5.3) < .55; if (luz) { c.fillStyle = '#000'; c.fillRect(x, y, 256, 256); if (!on || i === 3) continue; c.fillStyle = '#ffd99a'; i === 1 ? c.fillRect(x + 20, y + 50, 216, 170) : c.fillRect(x + 60, y + 70, 136, 110); continue; }
    c.fillStyle = i === 2 ? '#a5714a' : '#ecebe6'; c.fillRect(x, y, 256, 256); if (i === 2) for (let q = 0; q < 256; q += 16) { c.fillStyle = q % 32 ? 'rgba(60,30,10,.22)' : 'rgba(255,220,170,.1)'; c.fillRect(x + q, y, 5, 256); }
    if (i === 1) { c.fillStyle = '#33393d'; c.fillRect(x + 14, y + 40, 228, 190); c.fillStyle = '#4e6470'; for (const q of [20, 96, 172]) c.fillRect(x + q, y + 52, 66, 172); c.fillStyle = '#e6e5e0'; c.fillRect(x, y + 232, 256, 24); } else if (i !== 3) { c.fillStyle = '#d6d5cf'; c.fillRect(x + 52, y + 62, 152, 126); c.fillStyle = '#3b4850'; c.fillRect(x + 60, y + 70, 64, 110); c.fillRect(x + 132, y + 70, 64, 110); }
    c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(x, y + 250, 256, 6); if (i === 3) { c.fillStyle = 'rgba(0,0,0,.05)'; c.fillRect(x, y, 3, 256); } } }));
  M.tor = noche(new THREE.MeshStandardMaterial({ map: torre(false), emissiveMap: torre(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .85, side: THREE.DoubleSide }), .8);
  const vid = luz => rep(tex(512, 512, (c, W) => { c.fillStyle = luz ? '#000' : '#2b353c'; c.fillRect(0, 0, W, W); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const h = hash2(i * 1.9 + 3, j * 2.7); c.fillStyle = luz ? (h < .4 ? '#c9b385' : '#000') : ['#33424c', '#2c3a44', '#3b4d58'][(h * 3) | 0]; c.fillRect(i * 128 + 5, j * 128 + 12, 118, 104); } if (!luz) { c.fillStyle = '#90959a'; for (let j = 0; j < 4; j++) c.fillRect(0, j * 128, W, 10); } }));
  M.vid = noche(new THREE.MeshStandardMaterial({ map: vid(false), emissiveMap: vid(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .25, metalness: .35, side: THREE.DoubleSide }), .7);
  M.gris = liso(0xa9adb0); M.blanco = liso(0xecebe6); M.osc = liso(0x25292d, { roughness: .5 }); M.terr = liso(0xa65a3a); M.mad = liso(0x9c6b45); M.nar = liso(0xe8741e, { roughness: .6 }); M.ama = liso(0xe5b41a, { roughness: .6 }); M.techo = liso(0xf2f2ef); M.jard = liso(0x8f8d86); M.verde = liso(0x3f7a3a); M.rosa = liso(0xc79a90); M.crema = liso(0xe6dcc6); M.rojo = liso(0xb8322a);
  M.cris = new THREE.MeshStandardMaterial({ color: 0xa9cdd6, roughness: .1, metalness: .2, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false });
  M.piso = new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide, map: rep(tex(256, 256, (c, w) => { c.fillStyle = '#bdb9af'; c.fillRect(0, 0, w, w); for (let k = 0; k < 4000; k++) { c.fillStyle = k & 1 ? 'rgba(70,65,60,.1)' : 'rgba(240,238,230,.12)'; c.fillRect(R() * w, R() * w, 3, 3); } c.fillStyle = 'rgba(0,0,0,.2)'; for (const q of [0, 128]) { c.fillRect(q, 0, 2, w); c.fillRect(0, q, w, 2); } })) });
  M.asf = new THREE.MeshStandardMaterial({ roughness: .93, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, map: rep(tex(256, 256, (c, w) => { c.fillStyle = '#4c4c4e'; c.fillRect(0, 0, w, w); for (let k = 0; k < 5000; k++) { c.fillStyle = k & 1 ? 'rgba(20,20,22,.2)' : 'rgba(150,150,150,.1)'; c.fillRect(R() * w, R() * w, 3, 3); } })) });
  M.aviso = noche(new THREE.MeshStandardMaterial({ roughness: .6, emissive: 0xffffff, emissiveIntensity: 0, side: THREE.DoubleSide }), .9); M.aviso.map = M.aviso.emissiveMap = tex(128, 1024, (c, w, h) => { c.fillStyle = '#1d2024'; c.fillRect(0, 0, w, h); const C = ['#e8741e', '#3fae52', '#2f8fd0', '#e5b41a']; C.forEach((q, k) => { c.fillStyle = q; c.beginPath(); c.arc(64 + Math.cos(k * PI / 2 + .8) * 17, 84 + Math.sin(k * PI / 2 + .8) * 17, 15, 0, 7); c.fill(); }); c.save(); c.translate(64, 560); c.rotate(-PI / 2); c.fillStyle = '#f4f3ee'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 104px ' + FT; c.fillText('cerritos mall', 0, 6, 800); c.restore(); });
  /* clínica: blanco con franjas de ventana y paños de vidrio verde azulado */
  M.cli = noche(new THREE.MeshStandardMaterial({ roughness: .7, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0, map: rep(tex(512, 256, (c, w, h) => { c.fillStyle = '#eceeee'; c.fillRect(0, 0, w, h); c.fillStyle = '#4b7486'; c.fillRect(0, 78, w, 104); for (let x = 0; x < w; x += 64) { c.fillStyle = (x / 64) % 3 ? '#3d7f8a' : '#5b7f8c'; c.fillRect(x + 3, 82, 58, 96); } c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(0, 0, w, 3); })), emissiveMap: rep(tex(512, 256, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) if (hash2(x, 3) < .6) { c.fillStyle = '#d9e6e2'; c.fillRect(x + 3, 82, 58, 96); } })) }), .7);
  return M;
}

export function buildCerritosMall(root, suelo) {
  const M = materiales(), O = new Obra('cerritos-mall'), p3 = (p, z) => [p[0], p[1], z];
  const pano = (B, a, b, z0, z1, tx, ty) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); B.quad(p3(a, z0), p3(b, z0), p3(b, z1), p3(a, z1), [0, 0, L / (tx || 4), 0, L / (tx || 4), (z1 - z0) / (ty || tx || 4), 0, (z1 - z0) / (ty || tx || 4)]); };
  /* faja curva: cara de fuera, cara de abajo y tapa, entre dos distancias al frente */
  const faja = (mat, d0, d1, z0, z1) => { const B = O.buf(mat); for (let k = 0; k < N; k++) { const a = f(k, d1), b = f(k + 1, d1), a0 = f(k, d0), b0 = f(k + 1, d0); B.quad(p3(b, z0), p3(a, z0), p3(a, z1), p3(b, z1)); B.quad(p3(a, z0), p3(b, z0), p3(b0, z0), p3(a0, z0)); B.quad(p3(b, z1), p3(a, z1), p3(a0, z1), p3(b0, z1)); } for (const k of [0, N]) B.quad(p3(f(k, d0), z0), p3(f(k, d1), z0), p3(f(k, d1), z1), p3(f(k, d0), z1)); };
  /* 1. zócalo */
  faja(M.piso, -3, 4.4, Z - .5, Z + .32);
  { const BL = O.buf(M.loc), n = ORDEN.length; let s = 0; const S = [0]; for (let k = 1; k <= N; k++) S.push(s += Math.hypot(FR[k].p[0] - FR[k - 1].p[0], FR[k].p[1] - FR[k - 1].p[1]));
    for (let k = 0; k < N; k++) { const u0 = n - S[k] / s * n, u1 = n - S[k + 1] / s * n, cortes = [u0]; if (Math.floor(u0 - 1e-6) !== Math.floor(u1 + 1e-6)) cortes.push(Math.floor(u0 - 1e-6)); cortes.push(u1);
      for (let q = 0; q < cortes.length - 1; q++) { const a = cortes[q], b = cortes[q + 1]; if (a - b < 1e-4) continue; const j = Math.min(n - 1, Math.floor((a + b) / 2)), id = ORDEN[j], fa = (u0 - a) / (u0 - u1), fb = (u0 - b) / (u0 - u1), P = f(k, -2.6), Q = f(k + 1, -2.6), pa = [lerp(P[0], Q[0], fa), lerp(P[1], Q[1], fa)], pb = [lerp(P[0], Q[0], fb), lerp(P[1], Q[1], fb)], cx = (id % 4) / 4, cy = 1 - ((id >> 2) + 1) / 4, V = v => cx + (.004 + clamp(v - j, 0, 1) * .992) / 4;
        /* visto desde la avenida, el oriente queda a la izquierda */ BL.quad(p3(pb, Z + .3), p3(pa, Z + .3), p3(pa, Z + 4.6), p3(pb, Z + 4.6), [V(b), cy, V(a), cy, V(a), cy + .25, V(b), cy + .25]); } } }
  /* columnas en las juntas entre locales, para no tapar los rótulos */
  for (let j = 0; j <= ORDEN.length; j++) cyl(O.parts, f(clamp(Math.round(j / ORDEN.length * N), 1, N - 1), -.2), Z, .24, .24, 4.6, M.blanco, 10);
  faja(M.gris, -6, 1.6, Z + 4.5, Z + 5.75);
  { const B = O.buf(M.cris, false), V = O.buf(M.vid), T = O.buf(M.osc); for (let k = 0; k < N; k++) { pano(B, f(k + 1, 1.2), f(k, 1.2), Z + 5.75, Z + 6.8); T.wall(f(k, 1.2), f(k + 1, 1.2), Z + 6.86, Z + 6.86, Z + 6.8, Z + 6.8, .07, 1); pano(V, f(k + 1, -5), f(k, -5), Z + 5.7, Z + 9.1, 8, 14); } }
  faja(M.gris, -6, -1.6, Z + 9, Z + 10.1);
  { const P = zocalo(-5.8), W = O.buf(M.blanco), T = O.buf(M.jard), n = N + 1; O.tapa(P, null, Z + 10.05, M.techo, 6, caja(P)); for (let k = n - 1; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; pano(W, a, b, Z - 1, Z + 10.8); if (k >= n) for (const h of [3.4, 6.9]) pano(T, a.map((v, i) => v + (i ? -.03 : 0)), b.map((v, i) => v + (i ? -.03 : 0)), Z + h, Z + h + .35); }
    for (const k of [0, N]) pano(W, f(k, -2.6), f(k, -6), Z - .5, Z + 10); }
  /* 2. torres */
  const torre = (P, z0, z1, mat, bay, piso, patron, balc) => { const B = O.buf(mat), n = P.length, G = O.buf(M.blanco), C = O.buf(M.cris, false); for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nv = Math.max(1, Math.round(L / bay)), np = Math.round((z1 - z0) / piso), dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
      for (let i = 0; i < nv; i++) { const v = patron(k, i, nv), p = [a[0] + dx * L * i / nv, a[1] + dy * L * i / nv], q = [a[0] + dx * L * (i + 1) / nv, a[1] + dy * L * (i + 1) / nv];
        for (let j = 0; j < np; j++) { const za = lerp(z0, z1, j / np), zb = lerp(z0, z1, (j + 1) / np), w = ((j * 7 + i * 3 + k) % 4) / 4; B.quad(p3(p, za), p3(q, za), p3(q, zb), p3(p, zb), [v / 4, w, (v + 1) / 4, w, (v + 1) / 4, w + .25, v / 4, w + .25]);
          if (balc && v === 1) { const e = 1.25, p1 = [p[0] + dy * e, p[1] - dx * e], q1 = [q[0] + dy * e, q[1] - dx * e]; G.quad(p3(p1, za - .1), p3(q1, za - .1), p3(q1, za + .16), p3(p1, za + .16)); G.quad(p3(p1, za + .16), p3(q1, za + .16), p3(q, za + .16), p3(p, za + .16)); G.quad(p3(p, za - .1), p3(q, za - .1), p3(q1, za - .1), p3(p1, za - .1)); C.quad(p3(p1, za + .16), p3(q1, za + .16), p3(q1, za + 1.15), p3(p1, za + 1.15)); C.quad(p3(p, za + .16), p3(p1, za + .16), p3(p1, za + 1.15), p3(p, za + 1.15)); C.quad(p3(q1, za + .16), p3(q, za + .16), p3(q, za + 1.15), p3(q1, za + 1.15)); } } }
      pano(G, a, b, z1, z1 + 1.1); } O.tapa(P, null, z1 + .4, M.techo, 6, caja(P)); };
  const pv = (k, i, n) => (i === 0 || i === n - 1) && n > 3 ? 2 : i % 3 === 1 || n < 4 && i === 1 ? 1 : i % 3 === 2 ? 1 : 0;
  torre(TW, Z + 10, Z + 42, M.tor, 4.2, 3.2, pv, true); torre(TM, Z + 10, Z + 40.4, M.tor, 4.2, 3.2, pv, true);
  torre(TE, Z + 10, Z + 19, M.vid, 4.5, 3, () => 1, false); torre(TO, Z + 10, Z + 16.4, M.tor, 4.2, 3.2, (k, i) => i % 2 ? 1 : 0, false);
  for (const [P, z] of [[TW, 42], [TM, 40.4]]) { const c = caja(P); box(O.parts, [c.cx === undefined ? (P[0][0] + P[3][0]) / 2 : c.cx, c.cy === undefined ? (P[0][1] + P[3][1]) / 2 : c.cy], Z + z + .4, 9, 6, 3.4, [1, .1], M.blanco); }
  /* paños publicitarios azules del bloque oriental (sin texto) */
  { const a = TE[4], b = TE[0], az = [new THREE.MeshStandardMaterial({ color: 0x2f6fc8, roughness: .5 }), new THREE.MeshStandardMaterial({ color: 0x3f8fd8, roughness: .5 }), new THREE.MeshStandardMaterial({ color: 0xe9edf0, roughness: .5 })]; [.06, .14, .22, .3, .38].forEach((t, k) => { const c = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; box(O.parts, [c[0] + .02, c[1] + .22], Z + 11, 4.2, .12, 2.6, [b[0] - a[0], b[1] - a[1]], az[k % 3], false); }); }
  /* aviso vertical de la esquina de la torre del medio */
  { const a = TM[3], b = TM[0], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [t[1], -t[0]], q = d => [a[0] + t[0] * d + n[0] * 1.7, a[1] + t[1] * d + n[1] * 1.7], q0 = d => [a[0] + t[0] * d, a[1] + t[1] * d], B = O.buf(M.aviso), K = O.buf(M.osc); B.quad(p3(q(.2), Z + 13), p3(q(3.6), Z + 13), p3(q(3.6), Z + 38), p3(q(.2), Z + 38)); for (const d of [.2, 3.6]) K.quad(p3(q0(d), Z + 13), p3(q(d), Z + 13), p3(q(d), Z + 38), p3(q0(d), Z + 38)); K.quad(p3(q(.2), Z + 38), p3(q(3.6), Z + 38), p3(q0(3.6), Z + 38), p3(q0(.2), Z + 38)); }
  /* 3. remate occidental: torre de color teja con valla naranja y muro gris de descargue */
  box(O.parts, [-9025, 3423.6], Z, 6.4, 7.4, 17.5, [1, -.18], M.terr); box(O.parts, [-9024.4, 3427.6], Z + 9.5, 5.4, .3, 6.6, [1, -.18], M.nar, false);
  /* 4. delante: jardineras, gradas, parasoles, calle de servicio, bolardos, carros y motos */
  { const J = O.buf(M.jard), V = O.buf(M.verde), A = O.bs(M.asf), n = N; for (let k = 0; k < n; k++) { const paso = k > 38 && k < 45 || k % 14 === 0; if (!paso) { J.wall(f(k, 4.6), f(k + 1, 4.6), Z + .75, Z + .75, Z - .3, Z - .3, .2, 2); J.wall(f(k, 6.8), f(k + 1, 6.8), Z + .5, Z + .5, Z - .3, Z - .3, .2, 2); V.quad(p3(f(k, 4.6), Z + .8), p3(f(k + 1, 4.6), Z + .8), p3(f(k + 1, 6.8), Z + .45), p3(f(k, 6.8), Z + .45)); }
      const a = f(k, 7.2), b = f(k + 1, 7.2), c = f(k + 1, 14.6), d = f(k, 14.6), z = q => Math.max(suelo(q[0], q[1]), Z) + .06, me = f(k, 10.9), mf = f(k + 1, 10.9), u = [0, k / 2, 0, (k + 1) / 2, 1, (k + 1) / 2, 1, k / 2]; A.quad(p3(a, z(a)), p3(b, z(b)), p3(mf, z(mf)), p3(me, z(me)), u); A.quad(p3(me, z(me)), p3(mf, z(mf)), p3(c, z(c)), p3(d, z(d)), u); }
    for (let k = 39; k < 45; k++) for (let g = 0; g < 2; g++) J.wall(f(k, 4.8 + g * .45), f(k + 1, 4.8 + g * .45), Z + .2 - g * .12, Z + .2 - g * .12, Z - .3, Z - .3, .45, 2);
    for (let k = 2; k < n; k += 1) if (k < 36 || k > 48) cyl(O.parts, f(k, 15), Z - .2, .07, .06, 1, M.ama, 6, false);
    for (const k of [79, 81, 83]) { const p = f(k, 2.6); cyl(O.parts, p, Z + .3, .04, .04, 2.5, M.blanco, 6, false); const c = new THREE.Mesh(new THREE.ConeGeometry(1.7, .6, 8), M.blanco); c.position.set(p[0], Z + 2.95, -p[1]); c.updateMatrix(); c.matrixAutoUpdate = false; c.castShadow = true; O.parts.add(c); } }
  const R = rnd(1207), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), un = new THREE.Vector3(1, 1, 1), cc = new THREE.Color(), COL = [0xf2f2f2, 0xd9d9dc, 0x1c1c1e, 0x8a8d92, 0xb0191e, 0x3a3d42, 0xe8e4d8, 0x1f3f7a];
  const inst = (geo, L, lejos) => { if (!L.length) return; const im = new THREE.InstancedMesh(geo, PROPS.mCar, L.length); L.forEach((p, k) => { q4.setFromAxisAngle(up, p[3]); m4.compose(v3.set(p[0], p[2], -p[1]), q4, un); im.setMatrixAt(k, m4); im.setColorAt(k, cc.setHex(COL[(R() * COL.length) | 0])); }); im.computeBoundingSphere(); im.matrixAutoUpdate = false; im.castShadow = true; im.userData.lejos = lejos; O.extra.push(im); };
  { const C = [], T = []; for (let k = 16; k < N - 2; k += 3) { if (k > 38 && k < 46 || R() < .2) continue; const p = f(k, 8.6), t = FR[k].t; C.push([p[0], p[1], Math.max(suelo(p[0], p[1]), Z) + .07, Math.atan2(t[1], t[0]) + (R() < .1 ? PI : 0)]); } for (let k = 2; k < 14; k += .32) { const i = Math.floor(k), p = f(i, 8.4), p1 = f(i + 1, 8.4), w = k - i, t = FR[i].t; if (R() < .15) continue; T.push([lerp(p[0], p1[0], w), lerp(p[1], p1[1], w), Z + .07, Math.atan2(t[1], t[0]) + PI / 2 + .25]); } C.forEach((p, k) => poner(p, [Math.cos(p[3]), Math.sin(p[3])], p[2], { taxi: k % 9 === 4 })); inst(geoMoto(true), T, 700); }
  const listo = (o, lej) => { const g = o.fin(); g.traverse(m => { if (m.isMesh && m.userData.lejos === undefined) m.userData.lejos = lej; }); MALL.tri += o.tri; root.add(g); return g; };
  listo(O, 7000);
  otros(M, listo, suelo, inst, p3, pano);
}

/* ───────── los otros edificios con planta propia ───────── */
function otros(M, listo, suelo, inst, p3, pano) {
  const letrero = (O, txt, fondo, col, c, n, w, h, z) => { const m = noche(new THREE.MeshStandardMaterial({ roughness: .6, emissive: 0xffffff, emissiveIntensity: 0 }), .8), k = 256; m.map = m.emissiveMap = tex(k * 2, Math.max(32, Math.round(k * 2 * h / w)), (g, W, H) => { g.fillStyle = fondo; g.fillRect(0, 0, W, H); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 ' + Math.round(H * .74) + 'px ' + FT; g.fillText(txt, W / 2, H * .54, W * .92); }); const d = [-n[1], n[0]], a = [c[0] - d[0] * w / 2, c[1] - d[1] * w / 2], b = [c[0] + d[0] * w / 2, c[1] + d[1] * w / 2]; O.buf(m, false).quad(p3(a, z), p3(b, z), p3(b, z + h), p3(a, z + h)); };
  /* el lado de una planta que mira a la avenida */
  const frente = P => { let best = null; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let d = 1e9, v = null; for (const p of AVN.pistas.slice(0, 2)) for (let q = 0; q < p.P.length; q += 2) { const e = Math.hypot(p.P[q][0] - c[0], p.P[q][1] - c[1]); if (e < d) { d = e; v = p.P[q]; } } const s = ((v[0] - c[0]) * n[0] + (v[1] - c[1]) * n[1]) / (d || 1) * Math.min(L, 30); if (!best || s > best.s) best = { s, a, b, c, n, L }; } return best; };
  const base = P => { let z = 0; for (const p of P) z += suelo(p[0], p[1]); return z / P.length; };
  const prisma = (O, P, z0, z1, mat, tx, ty, rf) => { const B = O.buf(mat); P.forEach((a, k) => pano(B, a, P[(k + 1) % P.length], z0, z1, tx, ty)); O.tapa(P, null, z1 - (rf || 0), M.techo, 6, caja(P)); };
  /* clínica del intercambiador: cuerpo de cinco pisos y un remate más alto, blanco con franjas de vidrio (la altura es estimada) */
  { const O = new Obra('clinica-cerritos'), P = ES.get(1373456585).P, z = 1261.5, c = caja(P), m = P.map(p => { const q = c.uv(p[0], p[1]); return q; }), cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length; prisma(O, P, z - 2, z + 19.8, M.cli, 12, 3.6, .8); const Q = P.map(p => [cx + (p[0] - cx) * .52, cy + (p[1] - cy) * .62]); prisma(O, Q, z + 19, z + 30, M.cli, 12, 3.6, .8);
    const P2 = ES.get(1432635194).P; prisma(O, P2, base(P2) - 2, base(P2) + 8, M.cli, 12, 3.6, .5); listo(O, 6000); }
  /* Primax: marquesina naranja y blanca sobre columnas amarillas, surtidores y piso de concreto */
  { const O = new Obra('primax'), P = ES.get(1082340451).P, c = caja(P), z = base(P), F = frente(P), L = Math.min(c.L, 26), W = Math.min(c.W, 14), cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length, u = [c.ux, c.uy], v = [-u[1], u[0]], q = (a, b) => [cx + u[0] * a + v[0] * b, cy + u[1] * a + v[1] * b];
    box(O.parts, [cx, cy], z + 5, L, W, .35, u, M.blanco); box(O.parts, [cx, cy], z + 5.3, L + .3, W + .3, .95, u, M.nar); O.losa([q(-L / 2 - 4, -W / 2 - 4), q(L / 2 + 4, -W / 2 - 4), q(L / 2 + 4, W / 2 + 4), q(-L / 2 - 4, W / 2 + 4)], null, .08, O.S.con, 4);
    for (const a of [-L * .3, L * .3]) for (const b of [-W * .22, W * .22]) { cyl(O.parts, q(a, b), z - .3, .22, .22, 5.4, M.ama, 10); box(O.parts, q(a + 1.2, b), z + .1, .9, .55, 1.75, u, M.blanco); box(O.parts, q(a + 1.2, b), z + .9, .94, .6, .55, u, M.osc, false); box(O.parts, q(a + .5, b), z, 3.4, 1.2, .18, u, M.ama, false); }
    let s = 1, w = v; const d = (F.c[0] - cx) * v[0] + (F.c[1] - cy) * v[1]; if (F.n[0] * v[0] + F.n[1] * v[1] < 0) s = -1; for (const g of [s, -s]) letrero(O, 'PRIMAX', '#e8741e', '#ffffff', q(0, g * (W / 2 + .2)), [v[0] * g, v[1] * g], 6, .85, z + 5.35); listo(O, 2500); }
  /* Ara: bodega naranja a dos aguas con tótem blanco */
  { const O = new Obra('ara'), P = ES.get(1080401058).P, F = frente(P), z = base(P); prisma(O, P, z - 1, z + 5.2, M.nar, 4, 4, .2); const r = O.dosAguas(caja(P), z + 5.2, O.T.gris, 3, 1, 'nav', {}); box(O.parts, [F.c[0] + F.n[0] * .1, F.c[1] + F.n[1] * .1], z, F.L * .7, .2, 2.7, [-F.n[1], F.n[0]], M.osc, false); letrero(O, 'ara', '#e8741e', '#ffffff', [F.c[0] + F.n[0] * .3, F.c[1] + F.n[1] * .3], F.n, 3.4, 1.5, z + 3.2);
    const t = [F.c[0] + F.n[0] * 13, F.c[1] + F.n[1] * 13]; if (!AVN.calzada(t[0], t[1], 1)) { const zt = suelo(t[0], t[1]); cyl(O.parts, t, zt - .2, .1, .1, 5.6, M.blanco, 8); const n = [-F.n[1], F.n[0]]; box(O.parts, t, zt + 5.2, 2.4, .3, 2.2, F.n, M.blanco); for (const s of [1, -1]) letrero(O, 'ara', '#f4f3ee', '#d8482a', [t[0] + n[0] * .17 * s, t[1] + n[1] * .17 * s], [n[0] * s, n[1] * s], 2.2, 1.3, zt + 5.6); } listo(O, 2500); }
  /* vitrinas: un piso de vidrio oscuro con faja negra, como en las fotos del tramo de Galicia; sin nombre donde no se lee */
  const O = new Obra('comercios-cerritos'), C = []; for (const id of [1503509659, 1333335672, 1333335673, 1333335674, 1333335675, 1333335678]) { const e = ES.get(id), z = base(e.P), h = clamp(e.h, 5.5, 9), F = frente(e.P); prisma(O, e.P, z - 1, z + h - 1.5, M.vid, 18, 14, 0); prisma(O, e.P.map(p => p), z + h - 1.5, z + h, id === 1333335672 ? M.blanco : M.osc, 6, 6, .3);
    const t = [-F.n[1], F.n[0]]; for (let s = -F.L / 2 + 3; s < F.L / 2 - 2; s += 3.1) { const p = [F.c[0] + t[0] * s + F.n[0] * 5.4, F.c[1] + t[1] * s + F.n[1] * 5.4]; if (!AVN.calzada(p[0], p[1], 2) && hash2(s, id % 97) < .7) C.push([p[0], p[1], suelo(p[0], p[1]) + .05, Math.atan2(F.n[1], F.n[0])]); } }
  /* Carulla de Belmonte: bloque rosado y crema; Galicia Mall Plaza, blanco y vidrio; iglesia y CAI, sencillos */
  { const e = ES.get(885614412), z = base(e.P); prisma(O, e.P, z - 1, z + 7.6, M.rosa, 4, 4, 0); prisma(O, e.P, z + 7.6, z + clamp(e.h, 8.6, 11), M.crema, 4, 4, .4); }
  { const e = ES.get(1432126010), z = base(e.P); prisma(O, e.P, z - 1, z + 4, M.vid, 18, 14, 0); prisma(O, e.P, z + 4, z + 8, M.blanco, 4, 4, .5); }
  { const e = ES.get(346596493), z = base(e.P); O.edificio(e.P, null, { n: 2, e: 'cas', r: 'cua', m: 'teja' }, 5); } { const e = ES.get(698692603), z = base(e.P); prisma(O, e.P, z - 1, z + 4.4, M.blanco, 4, 4, .3); prisma(O, e.P, z + 2.9, z + 3.5, M.verde, 4, 4, .1); }
  C.forEach((p, k) => poner(p, [Math.cos(p[3]), Math.sin(p[3])], p[2], { taxi: k % 9 === 4 })); listo(O, 3000);
}
