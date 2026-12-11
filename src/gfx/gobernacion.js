/* Gobernación de Risaralda (Laureano Forero), modelada sobre Street View (avenida 30 de Agosto, marzo de 2024; calle 18, abril
   de 2024; carrera 14, febrero de 2026) y la foto de satélite. Son tres cuerpos de concreto a la vista:
   · la torre: tres pisos de vidrio bronce que se van retranqueando hacia abajo y, encima, una corona de dos pisos que vuela por
     los cuatro costados, con aletas verticales de concreto; la cargan machones enormes, inclinados en los testeros; al pie,
     zócalo con gradas hacia la calle 19, la calle 18 y la explanada;
   · el ala oriental, baja: planta de vidrio, banda de aletas en el segundo piso y remate en talud; sobre la calle 18, el portal
     del parqueadero con el letrero «GOBERNACIÓN DE RISARALDA» y sus jardineras;
   · la Asamblea, al norte: caja ciega de muros en talud con el encofrado a la vista, franja de vidrio abajo hacia la avenida,
     torre de escalera en la esquina y jardineras escalonadas hacia la explanada.
   Las plantas salen del mapa y la altura, de la cartografía (20,5, 10,5 y 12,5 m). Son estimados a ojo sobre las fotos el reparto
   de pisos, el vuelo de la corona, el paso de las aletas, el número de machones y el arranque de las gradas (el relieve del juego
   deja la avenida más alta que en la realidad). */
import * as THREE from 'three';
import { W, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { HERO, Geo, offset, tex } from './landmarks.js';
import { viga } from './estacion.js';
import { arbol } from './arboles.js';

const lado = (P, k) => { const a = P[k], b = P[(k + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l; return { a, l, tx, ty, nx: ty, ny: -tx, yaw: Math.atan2(ty, tx), at: (s, d) => [a[0] + tx * s + ty * d, a[1] + ty * s - tx * d], c: Math.abs(tx) > Math.abs(ty) ? (tx > 0 ? 'S' : 'N') : (ty > 0 ? 'E' : 'O') }; };   /* c: hacia dónde mira el lado (contorno antihorario) */
/* banda entre el contorno desplazado d0 (a la altura h0) y d1 (a h1); ks: solo esos lados */
const anillo = (g, P, z0, d0, d1, h0, h1, ks) => { const A = offset(P, d0), B = offset(P, d1), n = P.length; let u = 0; for (let k = 0; k < n; k++) { const j = (k + 1) % n, l = Math.hypot(P[j][0] - P[k][0], P[j][1] - P[k][1]); if (!ks || ks.includes(k)) g.quad([A[k][0], A[k][1], z0 + h0], [A[j][0], A[j][1], z0 + h0], [B[j][0], B[j][1], z0 + h1], [B[k][0], B[k][1], z0 + h1], u / 4, h0 / 4, (u + l) / 4, h1 / 4); u += l; } };
const losa = (g, P, z, d0, d1, ks) => { const A = offset(P, d0), B = offset(P, d1), n = P.length; for (let k = 0; k < n; k++) { const j = (k + 1) % n; if (!ks || ks.includes(k)) g.quad([A[k][0], A[k][1], z], [A[j][0], A[j][1], z], [B[j][0], B[j][1], z], [B[k][0], B[k][1], z], A[k][0] / 4, A[k][1] / 4, A[j][0] / 4, B[j][1] / 4); } };
/* aletas verticales a lo largo de un lado: del plano d0 salen hasta db abajo y dt arriba */
const aletas = (g, P, k, z0, paso, d0, db, dt, h0, h1, m) => { const e = lado(P, k), L = e.l - 2 * m, n = Math.max(1, Math.round(L / paso)), q = (s, d, h) => { const p = e.at(s, d); return [p[0], p[1], z0 + h]; };
  for (let i = 0; i <= n; i++) { const s = m + L * i / n; for (const w of [-.11, .11]) g.quad(q(s + w, d0, h0), q(s + w, db, h0), q(s + w, dt, h1), q(s + w, d0, h1), 0, h0 / 4, .35, h1 / 4); g.quad(q(s - .11, db, h0), q(s + .11, db, h0), q(s + .11, dt, h1), q(s - .11, dt, h1), 0, h0 / 4, .06, h1 / 4); } };

export function buildGobernacion() {
  if (!HERO.gob || !HERO.gob.length) return;
  const ccw = P => { let a = 0; for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a > 0 ? P : P.slice().reverse(); };
  const B = HERO.gob.map(h => ({ P: ccw(h.P), b: h.b })), por = (x, y) => B.find(h => Math.hypot(W.bCx[h.b] - x, W.bCy[h.b] - y) < 16), torre = por(2902, 2916), ala = por(2924, 2955), asam = por(2897, 2967);
  const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, DS = THREE.DoubleSide;
  /* concreto de tabla: vetas verticales del encofrado, juntas de vaciado cada metro y chorreones bajo los cantos */
  const tC = rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#b3aea2'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { const j = Math.random(); c.fillStyle = `rgba(${j < .5 ? '64,60,52' : '236,232,222'},${.02 + Math.random() * .06})`; c.fillRect(x, 0, 16, h); c.fillStyle = 'rgba(40,36,30,.12)'; c.fillRect(x, 0, 1, h); }
    for (let y = 0; y < h; y += 128) { c.fillStyle = 'rgba(40,36,30,.22)'; c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(245,242,232,.14)'; c.fillRect(0, y + 2, w, 2); }
    for (let k = 0; k < 22; k++) { const x = Math.random() * w, y0 = (Math.random() * 4 | 0) * 128, gr = c.createLinearGradient(0, y0, 0, y0 + 60 + Math.random() * 150); gr.addColorStop(0, 'rgba(38,34,28,.17)'); gr.addColorStop(1, 'rgba(38,34,28,0)'); c.fillStyle = gr; c.fillRect(x, y0, 5 + Math.random() * 16, 220); }
    for (let k = 0; k < 2600; k++) { c.fillStyle = Math.random() < .5 ? 'rgba(60,56,50,.10)' : 'rgba(240,236,226,.10)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }));
  /* concreto de tablero: paños de 2 × 1 m con sus juntas y los huecos de los pasadores */
  const tP = rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#b8b3a7'; c.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const q = (Math.random() - .5) * 16; c.fillStyle = `rgb(${182 + q},${177 + q},${166 + q})`; c.fillRect(i * 256 + 2, j * 128 + 2, 252, 124); c.fillStyle = 'rgba(40,36,30,.5)'; for (const [dx, dy] of [[40, 30], [216, 30], [40, 98], [216, 98]]) { c.beginPath(); c.arc(i * 256 + dx, j * 128 + dy, 3.2, 0, 7); c.fill(); } }
    for (let k = 0; k < 16; k++) { const x = Math.random() * w, gr = c.createLinearGradient(0, 0, 0, 200 + Math.random() * 300); gr.addColorStop(0, 'rgba(38,34,28,.22)'); gr.addColorStop(1, 'rgba(38,34,28,0)'); c.fillStyle = gr; c.fillRect(x, 0, 6 + Math.random() * 20, h); } for (let k = 0; k < 2600; k++) { c.fillStyle = Math.random() < .5 ? 'rgba(60,56,50,.10)' : 'rgba(240,236,226,.10)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }));
  /* vidrio bronce ahumado entre montantes, con el canto de la losa; de noche, alguna oficina encendida */
  const vid = luz => rep(tex(256, 256, (c, w, h) => { if (luz) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffcf8a'; for (const [i, j] of [[1, 0], [2, 0], [5, 0], [0, 1], [6, 1]]) c.fillRect(i * 32 + 4, j * 128 + 30, 26, 82); return; }
    for (let j = 0; j < 2; j++) { const gr = c.createLinearGradient(0, j * 128, 0, j * 128 + 128); gr.addColorStop(0, '#5a4a39'); gr.addColorStop(.45, '#33291f'); gr.addColorStop(1, '#17120d'); c.fillStyle = gr; c.fillRect(0, j * 128, w, 128); c.fillStyle = '#6a5f50'; c.fillRect(0, j * 128, w, 7); c.fillStyle = '#3d362c'; c.fillRect(0, j * 128 + 22, w, 3); }
    for (let x = 0; x < w; x += 32) { c.fillStyle = '#62584a'; c.fillRect(x, 0, 4, h); c.fillStyle = `rgba(190,170,140,${.03 + Math.random() * .07})`; c.fillRect(x + 4, 0, 28, h); } }));
  const tL = tex(1024, 128, (c, w, h) => { c.fillStyle = '#b3aea2'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 20) { c.fillStyle = `rgba(60,56,50,${Math.random() * .08})`; c.fillRect(x, 0, 20, h); } c.fillStyle = 'rgba(30,24,16,.35)'; c.font = '700 74px "Barlow Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GOBERNACIÓN DE RISARALDA', w / 2 + 3, h / 2 + 7, w - 60); c.fillStyle = '#8a6a2c'; c.fillText('GOBERNACIÓN DE RISARALDA', w / 2, h / 2 + 4, w - 60); });
  const mC = new THREE.MeshStandardMaterial({ map: tC, color: 0xb9b1a3, roughness: .93, side: DS }), mP = new THREE.MeshStandardMaterial({ map: tP, color: 0xbdb5a7, roughness: .93, side: DS }), mR = new THREE.MeshStandardMaterial({ color: 0x8e8f8b, roughness: .8, metalness: .2, side: DS }),
    mG = new THREE.MeshStandardMaterial({ map: vid(false), roughness: .16, metalness: .55, envMapIntensity: 1.1, side: DS, emissive: 0xffffff, emissiveMap: vid(true), emissiveIntensity: 0 }), mL = new THREE.MeshStandardMaterial({ map: tL, roughness: .9 }), mN = new THREE.MeshStandardMaterial({ color: 0x121314, roughness: .9, side: DS });
  mG.userData.night = .7; TRK.nightMats = (TRK.nightMats || []).concat(mG);
  const C = new Geo(), Cp = new Geo(), Gl = new Geo(), Cr = new Geo(), Sg = new Geo(), Nk = new Geo(), suelo = P => { let a = -1e9, b = 1e9; for (const p of P) { const z = gz(p[0], p[1]); a = Math.max(a, z); b = Math.min(b, z); } return [a, b]; };
  const K = (P, cs) => P.map((p, k) => k).filter(k => cs.includes(lado(P, k).c));

  /* ── la torre ── */
  if (torre) { const P = torre.P, n = P.length, cx = P.reduce((a, p) => a + p[0], 0) / n, cy = P.reduce((a, p) => a + p[1], 0) / n, [za, zb] = suelo(offset(P, 3).concat([[cx, cy]], P)), z0 = za + .15;
    const R = (g, d0, d1, h0, h1, ks) => anillo(g, P, z0, d0, d1, h0, h1, ks), L = (d0, d1, h, ks) => losa(C, P, z0 + h, d0, d1, ks), gr = K(P, 'NEO');
    C.poly(offset(P, 3.5), z0, true); R(C, 3.5, 3.5, zb - z0 - 1.5, 0, K(P, 'S')); for (let q = 0; q < 15; q++) { const d = 3.5 + q * .34, h = -q * .16; R(C, d, d, h - .16, h, gr); L(d, d + .34, h - .16, gr); }
    /* tres pisos de vidrio que se retranquean hacia abajo, entre antepechos */
    R(Gl, -3, -3, 0, 3.4); L(-3, -1.6, 3.4); R(C, -1.6, -1.6, 3.4, 4.3); L(-1.9, -1.6, 4.3); R(Gl, -1.9, -1.9, 4.3, 7.3); L(-1.9, -.4, 7.3); R(C, -.4, -.4, 7.3, 8.2); L(-.7, -.4, 8.2); R(Gl, -.7, -.7, 8.2, 11.2);
    /* la corona: dos pisos en voladizo con aletas */
    L(-.7, 1.5, 11.2); R(C, 1.5, 1.5, 11.2, 11.8); L(.6, 1.5, 11.8); R(Gl, .6, .6, 11.8, 15.5); L(.6, 2.2, 15.5); R(C, 2.2, 2.2, 15.5, 16); L(1, 2.2, 16); R(Gl, 1, 1, 16, 19.6); L(1, 3, 19.6); R(C, 3, 3, 19.6, 20.5); R(C, 2.6, 2.6, 20.1, 20.5); Cr.poly(offset(P, 2.6), z0 + 20.1, true); L(2.6, 3, 20.5);
    for (let k = 0; k < n; k++) { aletas(C, P, k, z0, 1.45, .6, 1.5, 2.2, 11.8, 15.5, -1.2); aletas(C, P, k, z0, 1.45, 1, 2.2, 3, 16, 19.6, -1.6); }
    /* machones: rectos en los costados largos, inclinados en los testeros */
    for (const k of K(P, 'SN')) { const e = lado(P, k), m = Math.max(2, Math.round(e.l / 14.5)); for (let q = 0; q < m; q++) { const p = e.at((q + .5) * e.l / m, -.6); C.box(p[0], p[1], z0 + 4.6, 1.3, 2.4, 13.2, e.yaw); } }
    for (const k of K(P, 'EO')) { const e = lado(P, k); for (const s of [5.4, e.l - 5.4]) { const a = e.at(s, -1.7), b = e.at(s, 1.0); viga(C, [a[0], a[1], z0 - 2], [b[0], b[1], z0 + 11.3], 1.5, 2.3); } }
    /* casetones de la cubierta */
    for (const f of [.2, .5, .8]) { const e = lado(P, K(P, 'S')[0] || 0), p = e.at(e.l * f, -12); Cr.box(p[0], p[1], z0 + 21, 6, 4, 1.8, e.yaw); } }

  /* ── el ala oriental ── */
  if (ala) { const P = ala.P, n = P.length, [za] = suelo(P), z0 = za + .1, R = (g, d0, d1, h0, h1, ks) => anillo(g, P, z0, d0, d1, h0, h1, ks), L = (d0, d1, h) => losa(C, P, z0 + h, d0, d1);
    R(C, -.2, -.2, -3, .6); R(Gl, -.5, -.5, .6, 3.2); L(-.5, .3, 3.2); R(C, .3, .3, 3.2, 4.6); L(-.4, .3, 4.6); R(Gl, -.4, -.4, 4.6, 8.6); L(-.4, 1.4, 8.6); R(C, 1.4, .8, 8.6, 10.5); Cr.poly(offset(P, .8), z0 + 10.5, true);
    for (let k = 0; k < n; k++) if (lado(P, k).l > 6) aletas(C, P, k, z0, 1.3, -.4, .9, 1.3, 4.6, 8.6, .5);
    /* portal del parqueadero, hacia la calle 18, con el letrero y las jardineras */
    let e = null; for (const k of K(P, 'E')) { const q = lado(P, k), x = q.at(q.l / 2, 0)[0]; if (!e || x > e.x) e = Object.assign(q, { x }); }
    if (e) { const len = Math.max(9.6, e.l + 4.4), c = e.at(e.l / 2, 1.0), zc = gz(c[0], c[1]); C.box(c[0], c[1], z0 + 3.45, len, 1.2, 1.3, e.yaw); Nk.box(...e.at(e.l / 2, .55), zc + 1.5, len - 1.6, .5, 3.0, e.yaw); for (const s of [-1, 1]) { const p = e.at(e.l / 2 + s * (len / 2 - .4), 1.0); C.box(p[0], p[1], zc + 1.3, .8, 1.2, 3.4, e.yaw); }
      const a = e.at(e.l / 2 - 4.5, 1.62), b = e.at(e.l / 2 + 4.5, 1.62); Sg.quad([a[0], a[1], z0 + 2.98], [b[0], b[1], z0 + 2.98], [b[0], b[1], z0 + 3.92], [a[0], a[1], z0 + 3.92], 0, 0, 1, 1);
      const j = e.at(e.l / 2, 1.0); C.box(j[0], j[1], z0 + 4.35, len, 1.2, .5, e.yaw); Nk.box(j[0], j[1], z0 + 4.56, len - .3, .9, .1, e.yaw); for (let q = 0; q < 5; q++) { const p = e.at(e.l / 2 + (q - 2) * len / 5.4, 1.0); arbol(p[0], p[1], 1 + (q % 2) * .35, q % 2 ? 'arbusto' : 'duranta', { z: z0 + 4.6, ancho: 1.7 }); } } }

  /* ── la Asamblea ── */
  if (asam) { const P = asam.P, n = P.length, [za] = suelo(P), z0 = za + .1, R = (g, d0, d1, h0, h1, ks) => anillo(g, P, z0, d0, d1, h0, h1, ks), no = K(P, 'NO'), se = K(P, 'SE');
    R(Cp, .6, .6, -3, .5); R(Cp, .6, .5, .5, 3.4, se); R(Gl, .2, .2, .5, 3.4, no); losa(Cp, P, z0 + 3.4, .2, .5, no); losa(Cp, P, z0 + .5, .2, .6, no); R(Cp, .5, -.5, 3.4, 12.5); Cr.poly(offset(P, -.5), z0 + 12.5, true); R(Cp, -.5, -.5, 12.5, 12.9); R(Cp, -.8, -.8, 12.5, 12.9); losa(Cp, P, z0 + 12.9, -.8, -.5);
    for (const k of no) { const e = lado(P, k), m = Math.max(2, Math.round(e.l / 3.6)); for (let q = 0; q <= m; q++) { const p = e.at(e.l * q / m, .32); Cp.box(p[0], p[1], z0 + 1.95, .5, .6, 2.9, e.yaw); } }
    /* torre de escalera, con los aires acondicionados colgados */
    { let v = 0; P.forEach((p, k) => { if (p[0] + p[1] > P[v][0] + P[v][1]) v = k; }); const e = lado(P, K(P, 'N')[0] || 0), c = [P[v][0] - e.nx * 2.6 + e.tx * 2.0, P[v][1] - e.ny * 2.6 + e.ty * 2.0]; Cp.box(c[0], c[1], z0 + 7.5, 3.4, 4.4, 15, e.yaw); for (const h of [5.2, 7.4]) Cr.box(c[0] - e.tx * 1.95, c[1] - e.ty * 1.95, z0 + h, .5, .9, .7, e.yaw); }
    /* jardineras escalonadas hacia la explanada */
    for (const k of K(P, 'O')) { const e = lado(P, k); [[1.7, .72, 1.5], [3.7, .5, .8]].forEach(([d, f, hh], q) => { const c = e.at(e.l * (.5 - q * .08), d), zc = gz(c[0], c[1]); Cp.box(c[0], c[1], zc + hh / 2 - .3, e.l * f, 2.1, hh + .6, e.yaw); Nk.box(c[0], c[1], zc + hh + .02, e.l * f - .4, 1.7, .06, e.yaw);
        for (let i = 0; i < 5; i++) { const p = e.at(e.l * (.5 - q * .08) + (i - 2) * e.l * f / 5.6, d); arbol(p[0], p[1], .9 + ((i + q) % 3) * .35, (i + q) % 3 === 1 ? 'arbusto' : 'duranta', { z: zc + hh + .05, ancho: 1.8 }); } }); } }

  const g = new THREE.Group(); g.name = 'gobernacion';
  for (const [geo, m, cast] of [[C, mC], [Cp, mP], [Gl, mG, false], [Cr, mR], [Sg, mL, false], [Nk, mN, false]]) if (geo.pos.length) g.add(geo.mesh(m, cast));
  G.scene.add(g);
}
