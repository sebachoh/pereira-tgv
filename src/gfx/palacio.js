/* ───────── Palacio de Justicia de Pereira (calle 41 entre carreras 7.ª y 8.ª) ─────────
   Dos cuerpos de ladrillo y concreto separados por un patio cubierto con pérgola de tubos, y un tercero, bajo, en la esquina de la calle 42.

   · Oriental, girado 6,5° respecto al otro: da a la plazoleta escalonada de la calle 41. Machón del letrero, vacío de la entrada con techo de
     casetones, columna de listones, franjas de ventanas, y hacia la carrera 7.ª las torres de ladrillo con el paño de vidrio.
   · Occidental: seis pisos de antepechos corridos de concreto bajo una cornisa inclinada; en la esquina de la carrera 8.ª con calle 42, la torre de
     vidrio facetada, la escalera de paneles claros y los balcones de concreto.
   · Anexo de la calle 42 con carrera 7.ª: ladrillo con cornisa ancha de concreto, pórtico, rampa y torre de antenas.

   Medido: posición, giro, planta y cotas de cubierta (1 400,5 m el occidental, 1 403,4 m el oriental, 1 410,1 m la torre del norte, 1 388 m el anexo),
   de la cartografía 1:1.000 del IGAC. La hoja del IGAC termina a media planta: de ahí a la carrera 8.ª, el contorno sale de OpenStreetMap y de la foto aérea.
   Fachadas: Street View de abril a junio de 2024; así era antes del terremoto del 10 de agosto de 2026, que lo dejó fuera de servicio.
   Estimado: alturas de piso, profundidad del vacío y de las franjas, número de gradas, el patio y lo que tapan los árboles y la estación.
   El escudo es un dibujo genérico. Por dentro no se recorre. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { W } from '../world.js';
import { TRK } from './trackgfx.js';
import { G } from './scene.js';
import { tex } from './landmarks.js';
import { beam, box, cyl } from './victoria.js';
import { Obra, Mascara, dentro, areaP, rnd, suelo } from './bloques.js';
import { Lienzo, CURSIVA } from './coomnes.js';
import { arbol } from './arboles.js';

export const PALJ = { ready: false, group: null, tri: 0, ocultos: 0 };

/* ───────── ejes ─────────
   E(s, e): cuerpo oriental; s por la fachada de la calle 41, de la carrera 8.ª a la 7.ª, y e hacia la calle. O(u, v): cuerpo occidental; u por la
   carrera 8.ª, de la calle 42 hacia la 41, y v hacia la carrera 7.ª */
const E0 = [860.6, 3734], FS = [.2439, .9698], FE = [.9698, -.2439], O0 = [795, 3746.1], OU = [.9914, -.1305], OV = [.1305, .9914];
const E = (s, e) => [E0[0] + FS[0] * s + FE[0] * e, E0[1] + FS[1] * s + FE[1] * e], O = (u, v) => [O0[0] + OU[0] * u + OV[0] * v, O0[1] + OU[1] * u + OV[1] * v];
const deE = (x, y) => { const a = x - E0[0], b = y - E0[1]; return [a * FS[0] + b * FS[1], a * FE[0] + b * FE[1]]; };
const PE = Q => Q.map(q => E(q[0], q[1])), PO = Q => Q.map(q => O(q[0], q[1])), rE = (s0, s1, e0, e1) => PE([[s0, e0], [s1, e0], [s1, e1], [s0, e1]]), rO = (u0, u1, v0, v1) => PO([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
/* cotas: terraza de la plazoleta, vestíbulo; oriental: piso (HE), franja del quinto (Z5), alero y coronación; occidental: arranque y piso (HO) */
const ZT = 1382.3, ZL = 1383.4, HE = 3.5, Z5 = ZL + 4 * HE, ZA = 1400.9, ZC = 1403.4, ZB = 1376, ZO = 1380.7, HO = 3.3, ZQ = ZO + 6 * HO, ZW = 1402.2, ZX = 1387.6;

/* ───────── la plazoleta: cuatro terrazas separadas por tramos de cuatro gradas ───────── */
const GR = .15, HU = .36, orilla = s => 12.9 - .133 * (s - 8), SF = -7, SN = 33;
const LIN = [[[-1, -4], [-1, 3], [4, 6], [26, 6.2], [32, 14]], [[-4.5, -4], [-4.5, 4.5], [1, 8.5], [14, 8.8], [21, 16]], [[-9, 1.5], [-5.5, 6.5], [0, 10.6], [6, 11], [10, 17]], [[-9, 7.5], [-5, 11.5], [-1, 14], [1, 18]]];
const corta = (Q, f) => { const R = []; for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length], da = f(a), db = f(b); if (da >= 0) R.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); R.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } } return R; };
const corre = (L, d) => L.map((p, k) => { const a = L[Math.max(0, k - 1)], b = L[Math.min(L.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; });
const NIV = [];   /* [contorno (s, e), cota], de arriba abajo */
{ const cierra = L => corta(corta(corta([...L, [SN, 14], [SN, -4]], p => orilla(p[0]) - p[1]), p => p[0] - SF), p => SN - p[0]);
  LIN.forEach((L, g) => { for (let k = 0; k < 4; k++) NIV.push([cierra(corre(L, k * HU)), ZT - GR * (g * 4 + k)]); });
  NIV.push([corta(corta([[SF, -4], [SF, 18], [SN, 18], [SN, -4]], p => orilla(p[0]) - p[1]), p => p[1] + 4 - Math.max(0, -5.5 - p[0]) * 4), ZT - GR * 16]); }
const SMO = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const cotaPlaza = (s, e) => { for (const [Q, z] of NIV) if (dentro(s, e, Q)) return z; return null; };
const LOTE = PE([[-8, -73], [-8, 16], [52, 8], [58, -8], [66, -45], [58, -74]]);
const EDIF = [rE(-.5, 51, -17.5, .5), rO(0, 46, -1, 25.5), [[800, 3775.3], [825.9, 3772.3], [828, 3790.8], [802.2, 3793.7]]];
const VED = [[[-9, -74], [-9, 14], [52, 8], [52, -74]]].map(PE);

export function padPalacio() {
  const X = LOTE.map(p => p[0]), Y = LOTE.map(p => p[1]);
  const niv = (x, y, z, corte) => { const [s, e] = deE(x, y);
    if (e > -4 && s > SF - .5 && s < 44) { const c = s < SN ? cotaPlaza(s, e) : e < orilla(s) ? ZT : null; if (c !== null) { if (s >= SN) return lerp(c, z, SMO((s - SN) / 10)) - (corte ? .04 : 0); return corte ? Math.min(z, c - 1.3) : c; } }   /* la malla del relieve es de 6 m: el corte va hondo para que el prado no asome */
    /* el corte sigue bajo el bordillo de la calle 41: si no, el prado asoma sobre las gradas */
    if (corte && s > SF - 1 && s < SN && e >= orilla(s) - .01 && e < orilla(s) + 5.2) return Math.min(z - .3, (cotaPlaza(Math.max(s, SF + .1), orilla(s) - .1) ?? z) - 1.3);
    /* bajo el vestíbulo y el patio cubierto el relieve no debe asomar */
    if (corte && s > 0 && s < 50 && e > -28 && e <= 0) return Math.min(z, ZL - .5);
    return z; };
  const pad = { x0: Math.min(...X), y0: Math.min(...Y), x1: Math.max(...X), y1: Math.max(...Y), calles: false, top: (x, y, z) => niv(x, y, z, false), cut: (x, y, z) => niv(x, y, z, true) };
  (W.pads = W.pads || []).push(pad); PALJ.pad = pad;
}

const MATAS = [], C41 = [[876, 3717.5], [878, 3738], [884, 3786], [884, 3789.5]];
export function prepPalacio() {
  if (!PALJ.pad || !W.cellPT || !W.bHide) return; const p = PALJ.pad; let n = 0;
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (!W.bHide[b] && x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1 && (dentro(x, y, PE([[-3, -72], [-3, 3], [53, 3], [53, -20], [62, -45], [54, -72]])))) { W.bHide[b] = 1; n++; } }
  /* la calzada de la calle 41 la pone este módulo, de asfalto */
  for (const Q of W.ways) { let t = 0; for (let k = 0; k < Q.length; k += 2) if (Math.hypot(Q[k] - 878, Q[k + 1] - 3738) < 1.5) t = 1; if (!t || Q.rio) continue; const pv = Q.sinCalzada; Q.sinCalzada = (x, y) => (pv && pv(x, y)) || (x > 872 && x < 890 && y > 3718.6 && y < 3788.4); }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || (x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1 && EDIF.some(Q => dentro(x, y, Q))); }
  const m = new Mascara(p.x0, p.y0, p.x1, p.y1, 2); m.poli(VED[0], 0); for (const Q of EDIF) m.poli(Q, 2); m.aplica();
  const pon = (q, h, e) => { arbol(q[0], q[1], h, e); MATAS.push(q); };
  for (const [s, e, h] of [[-3.6, 9.2, 7.5], [-.4, 12.1, 6.6], [-5.6, 6, 6.8]]) pon(E(s, e), h, 'almendro');
  pon(E(47, 5.6), 8.6, 'ficus'); pon(E(39, 6.4), 6.4, 'almendro');
  pon([838, 3777], 9.5, 'real'); pon([832.5, 3782.5], 5.2, 'plumosa'); pon([845.5, 3775.5], 4.6, 'plumosa');
  pon(O(15, -5.4), 4.2, 'plumosa'); pon(O(31, -5.6), 8.2, 'almendro'); pon(O(-2.6, 3), 3.6, 'plumosa'); pon(O(-3.4, 14), 7.4, 'ficus'); pon(O(-3.2, 23), 7, 'almendro');
  PALJ.ocultos = n; PALJ.listo = true;
}

/* ───────── materiales ───────── */
function materiales() {
  const R = rnd(4107), DS = THREE.DoubleSide, M = {}, rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0, side: DS }, o));
  const mota = (c, w, h, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = R() < .55 ? `rgba(30,26,20,${a * R()})` : `rgba(255,250,240,${a * R()})`; c.fillRect(R() * w, R() * h, 1 + R() * 4, 1 + R() * 4); } };
  /* ladrillo prensado de 24 × 7,5 cm con pega gris (una vuelta, 2,4 m) */
  const ladr = (cols, pega) => rep(tex(1024, 1024, (c, w, h) => { c.fillStyle = pega; c.fillRect(0, 0, w, h); const bw = w / 10, bh = h / 32; for (let j = 0; j < 32; j++) for (let i = -1; i < 10; i++) { c.fillStyle = cols[(R() * cols.length) | 0]; const x = (i + (j & 1) * .5) * bw; c.fillRect(x + 2, j * bh + 2, bw - 4, bh - 5); if (R() < .16) { c.fillStyle = `rgba(60,25,18,${.1 + R() * .2})`; c.fillRect(x + 2, j * bh + 2, bw - 4, bh - 5); } if (x < 0) continue; } for (let j = 1; j < 32; j += 2) { c.fillStyle = cols[j % cols.length]; c.fillRect(w - bw / 2 + 2, j * bh + 2, bw, bh - 5); c.fillRect(-2, j * bh + 2, bw / 2 - 0, bh - 5); } mota(c, w, h, 5000, .1); }));
  M.lad = std({ map: ladr(['#b46b46', '#ad6442', '#bb734d', '#a75d3d', '#b76e49', '#c07b55'], '#a39280') });
  /* concreto a la vista: tabla vertical, chorreado oscuro desde arriba (una vuelta, 3 m) */
  const conc = (base, suc) => rep(tex(512, 512, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = `rgba(${R() < .5 ? '40,38,32' : '255,252,240'},${R() * .05})`; c.fillRect(x, 0, 16, h); c.fillStyle = 'rgba(40,38,32,.08)'; c.fillRect(x, 0, 1.5, h); } for (let k = 0; k < 46; k++) { const x = R() * w, l = h * (.25 + R() * .75), g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, `rgba(42,40,34,${suc * R()})`); g.addColorStop(1, 'rgba(42,40,34,0)'); c.fillStyle = g; c.fillRect(x, 0, 3 + R() * 22, l); } mota(c, w, h, 5000, .1); }));
  M.con = std({ map: conc('#a59c87', .15) }); M.conO = std({ map: conc('#8b8370', .42) }); M.conC = std({ color: 0x77746b });
  /* gradas y pisos: tableta de barro, más roja y mojada en las juntas */
  M.pis = std({ roughness: .78, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#7d5140'; c.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { c.fillStyle = ['#9c6248', '#a56a4e', '#946048', '#a9705a', '#8e5a44'][(R() * 5) | 0]; c.fillRect((i + (j & 1) * .5) * 64 + 1, j * 32 + 1, 62, 30); } mota(c, w, h, 5000, .13); for (let k = 0; k < 10; k++) { c.fillStyle = `rgba(50,40,34,${R() * .1})`; c.beginPath(); c.arc(R() * w, R() * h, 20 + R() * 70, 0, 7); c.fill(); } })) });
  /* andenes de adoquín gris pardo, y la calle 41, de asfalto gastado */
  M.ado = std({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#5f574d'; c.fillRect(0, 0, w, h); for (let j = 0; j < 20; j++) for (let i = -1; i < 10; i++) { c.fillStyle = ['#857a6c', '#8c8072', '#7d7266', '#94867a', '#87705f'][(R() * 5) | 0]; c.fillRect((i + (j & 1) * .5) * 51.2 + 1, j * 25.6 + 1, 49, 23.4); } mota(c, w, h, 5000, .12); })) });
  M.asf = std({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#6d6c68'; c.fillRect(0, 0, w, h); mota(c, w, h, 14000, .16); c.strokeStyle = 'rgba(35,34,32,.45)'; for (let k = 0; k < 9; k++) { c.lineWidth = 1 + R() * 1.5; let x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 9; q++) { x += (R() - .5) * 90; y += (R() - .5) * 90; c.lineTo(x, y); } c.stroke(); } })) });
  M.pisS = M.pis.clone(); Object.assign(M.pisS, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  /* franjas de ventanas corredizas: 8 vanos de 1,5 m con cortinas y persianas (una vuelta, 12 m × el alto); la noche va aparte */
  const lz = []; for (let i = 0; i < 16; i++) lz.push(R());
  const cinta = (n, vanos) => rep(tex(2048, 256, (c, w, h) => { const b = w / vanos; for (let i = 0; i < vanos; i++) { const x = i * b, q = lz[i];
    if (n) { c.fillStyle = q < .42 ? ['#ffe9bd', '#f3f4e6', '#ffdca0'][i % 3] : '#080a0c'; c.fillRect(x + 6, 6, b - 12, h - 12); continue; }
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5d7079'); g.addColorStop(.55, '#35434b'); g.addColorStop(1, '#232c31'); c.fillStyle = g; c.fillRect(x, 0, b, h);
    if (q > .3) { c.fillStyle = ['#d9d6c9', '#c9cbc6', '#b8a98e', '#dfe2e0'][i % 4]; const a = h * (.25 + q * .65); c.fillRect(x + (i % 2 ? b * .5 : 0), 0, b * (q > .7 ? 1 : .5), a); c.fillStyle = 'rgba(60,60,55,.18)'; for (let y = 0; y < a; y += 9) c.fillRect(x + (i % 2 ? b * .5 : 0), y, b * (q > .7 ? 1 : .5), 2); }
    c.fillStyle = 'rgba(215,230,238,.14)'; c.beginPath(); c.moveTo(x + b * .1, 0); c.lineTo(x + b * .4, 0); c.lineTo(x + b * .2, h); c.lineTo(x - b * .05, h); c.fill(); }
    c.fillStyle = n ? '#000' : '#30302e'; for (let i = 0; i <= vanos * 2; i++) c.fillRect(i * b / 2 - (i & 1 ? 3 : 5), 0, i & 1 ? 6 : 10, h); c.fillRect(0, 0, w, 9); c.fillRect(0, h - 10, w, 10); }));
  const vid = (n, r) => { const m = std({ map: cinta(false, n), emissiveMap: cinta(true, n), emissive: 0xffffff, emissiveIntensity: 0, roughness: r, metalness: .3 }); m.userData.night = .85; return m; };
  M.vid = vid(8, .22); M.vidG = vid(6, .15);
  /* vidrio oscuro de las torres facetadas: retícula de 1,2 × 1,75 m */
  M.tor = std({ roughness: .12, metalness: .55, map: rep(tex(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#4b5a62'); g.addColorStop(.5, '#2a353c'); g.addColorStop(1, '#3b4a52'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#17191a'; c.fillRect(0, 0, 7, h); c.fillRect(w - 5, 0, 5, h); c.fillRect(0, 0, w, 9); c.fillRect(0, h * .5 - 3, w, 6); })) });
  /* paneles gris claro de la escalera, con juntas amarillas (una vuelta, 4 × 4 m) */
  M.pan = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#bdbbac'; c.fillRect(0, 0, w, h); mota(c, w, h, 1500, .08); c.fillStyle = '#c9b765'; for (const y of [0, 128]) c.fillRect(0, y, w, 5); c.fillRect(0, 0, 4, h); c.fillRect(150, 0, 4, h); c.fillStyle = 'rgba(60,60,55,.3)'; for (const y of [5, 133]) c.fillRect(0, y, w, 2); })) });
  M.lis = std({ color: 0x6f6a61, roughness: .85 }); M.lis2 = std({ color: 0x3e3b36, roughness: .9 });
  M.ace = std({ color: 0x8c9194, roughness: .4, metalness: .55 }); M.neg = std({ color: 0x1e2022, roughness: .6, metalness: .2 }); M.osc = std({ color: 0x25231f }); M.bla = std({ color: 0xdedfda, roughness: .6 }); M.gri = std({ color: 0x9da09c }); M.barro = std({ color: 0xbd6038, roughness: .8 }); M.hoja = std({ color: 0x3f7a35, roughness: .9 }); M.tie = std({ color: 0x4a3a2a });
  M.rej = std({ alphaTest: .4, map: rep(tex(128, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#1d1f21'; for (let x = 6; x < w; x += 16) c.fillRect(x, 6, 6, h); c.fillRect(0, 22, w, 9); c.fillRect(0, h - 26, w, 9); })) });
  M.mem = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#6c7a70'; c.fillRect(0, 0, w, h); mota(c, w, h, 3000, .09); c.fillStyle = 'rgba(40,46,42,.3)'; for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 2, h); })) });
  M.bal = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#b9775a'; c.fillRect(0, 0, w, h); mota(c, w, h, 3000, .1); c.fillStyle = 'rgba(80,45,32,.3)'; for (let k = 0; k < 256; k += 32) { c.fillRect(k, 0, 1.5, h); c.fillRect(0, k, w, 1.5); } c.fillStyle = '#d8c4b0'; c.fillRect(0, 0, 9, h); c.fillRect(0, 0, w, 9); })) });
  M.lam = std({ roughness: .55, metalness: .2, map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#e4e6e2'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(70,75,75,.3)'; for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 4, h); mota(c, w, h, 500, .06); })) });
  M.cri = std({ color: 0x9db4b8, transparent: true, opacity: .32, roughness: .08, metalness: .3, depthWrite: false });
  M.luz = std({ color: 0xf6f1e2, emissive: 0xffeccb, emissiveIntensity: .2 }); M.luz.userData.night = 2.4;
  M.pat = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#4f7f3a'; c.fillRect(0, 0, w, h); for (let k = 0; k < 6000; k++) { c.fillStyle = ['rgba(30,70,25,.25)', 'rgba(150,185,90,.18)', 'rgba(100,85,50,.1)'][k % 3]; c.fillRect(R() * w, R() * h, 2, 4); } })) });
  /* matas que cuelgan de la terraza del quinto piso */
  M.col = std({ alphaTest: .45, map: rep(tex(512, 256, (c, w, h) => { c.clearRect(0, 0, w, h); for (let k = 0; k < 1100; k++) { const x = R() * w, l = h * (.25 + R() * R() * .75); c.strokeStyle = ['#3f5f2b', '#5a7a35', '#6b5a35', '#2f4a22'][(R() * 4) | 0]; c.lineWidth = 2 + R() * 4; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + (R() - .5) * 30, l * .6, x + (R() - .5) * 20, l); c.stroke(); } })) });
  return M;
}

function calcas() {
  const A = new Lienzo(1024, 1024), R = rnd(41);
  /* «Palacio de Justicia de Pereira» en letra suelta, con el escudo encima */
  A.add('letrero', 5.4, 2.9, 180, d => { const c = d.c, t = '#2c2926'; for (const [o, k] of [[.03, 'rgba(60,28,18,1)'], [0, t]]) { d.texto('Palacio de Justicia', 2.7 + o, 1.05 - o, .72, k, 'italic 700', CURSIVA); d.texto('de Pereira', 2.9 + o, .22 - o, .72, k, 'italic 700', CURSIVA); }
    const X = 2.5, Y = 2.3; c.strokeStyle = '#3a3a2c'; c.lineWidth = 6; for (const s of [-1, 1]) { c.beginPath(); c.arc(d.X(X), d.Y(Y), .5 * d.sx, s > 0 ? -.9 : Math.PI + .9, s > 0 ? 1.1 : Math.PI - 1.1, s < 0); c.stroke(); for (let k = 0; k < 6; k++) { const a = -.8 + k * .33; c.fillStyle = '#4c4f34'; c.beginPath(); c.ellipse(d.X(X + s * Math.cos(a) * .52), d.Y(Y - Math.sin(a) * .52), .1 * d.sx, .045 * d.sx, -s * a, 0, 7); c.fill(); } }
    c.fillStyle = '#d3c79a'; c.beginPath(); c.moveTo(d.X(X - .24), d.Y(Y + .28)); c.lineTo(d.X(X + .24), d.Y(Y + .28)); c.lineTo(d.X(X + .24), d.Y(Y - .05)); c.quadraticCurveTo(d.X(X + .2), d.Y(Y - .28), d.X(X), d.Y(Y - .36)); c.quadraticCurveTo(d.X(X - .2), d.Y(Y - .28), d.X(X - .24), d.Y(Y - .05)); c.fill(); d.r(X - .2, Y + .1, .4, .13, '#38569a'); d.r(X - .2, Y - .06, .4, .1, '#a63a30'); d.r(X - .12, Y - .24, .24, .12, '#4d7a3d'); });
  /* ventana cuadrada de las torres, con y sin luz */
  for (const n of [0, 1]) A.add('v' + n, 1.15, 1.25, 100, d => { d.rr(0, 0, 1.15, 1.25, '#1f1c1a'); d.grad(.07, .07, 1.01, 1.11, '#6f8791', '#2c383f'); d.r(.07, .07, .46, .6, 'rgba(225,220,200,.35)'); d.r(.55, .07, .05, 1.11, '#1f1c1a'); if (n) d.luz(.07, .07, 1.01, 1.11, '#ffdfa6'); });
  /* la rendija del machón: ventana y paño de concreto */
  A.add('ren', .8, 3.5, 90, d => { d.rr(0, 0, .8, 3.5, '#9a968a'); for (let k = 0; k < 20; k++) d.r(R() * .8, 0, .03, 3.5, 'rgba(40,38,30,.08)'); d.r(0, 1.2, .8, 1.5, '#1f1c1a'); d.grad(.07, 1.27, .66, 1.36, '#5f747d', '#263137'); });
  /* puertas del vestíbulo (dos hojas de vidrio con detector) y paño de atención */
  A.add('pue', 2.4, 2.9, 90, d => { d.rr(0, 0, 2.4, 2.9, '#9b9fa0'); for (let k = 0; k < 2; k++) { d.grad(.08 + k * 1.15, .06, 1.08, 2.2, '#53646b', '#2a3337'); d.luz(.08 + k * 1.15, .06, 1.08, 2.2, '#ffe7ba'); d.r(1.02 + k * .26, .9, .05, .6, '#d7dadb'); } d.grad(.08, 2.33, 2.24, .5, '#6b7f87', '#4a5a60'); d.luz(.08, 2.33, 2.24, .5, '#ffe7ba'); d.r(.3, 1.5, .4, .28, '#eef0ec'); });
  A.add('col', 1.8, 1.2, 60, d => { d.rr(0, .6, 1.8, .6, '#f4cf1d'); d.rr(0, .3, 1.8, .3, '#1f3f93'); d.rr(0, 0, 1.8, .3, '#c3262d'); });
  A.add('ris', 1.8, 1.2, 60, d => { d.rr(0, 0, 1.8, 1.2, '#1f7a44'); for (let k = 0; k < 14; k++) d.r(.22 + (k % 5) * .33, .25 + ((k / 5) | 0) * .3, .09, .09, '#f3f3ea'); });
  /* lo pintado en la calle 41 */
  A.add('cl41', 3, 2.2, 60, d => { d.texto('Cl. 41', 1.5, .6, .98, '#d9d8cf', '700', 'Arial, Helvetica, sans-serif'); });
  /* cajero de la esquina */
  A.add('caj', 1.5, 2.4, 90, d => { d.rr(0, 0, 1.5, 2.4, '#d8dad6'); d.r(.08, 1.95, 1.34, .36, '#c2262c'); d.grad(.1, .08, .6, 1.75, '#7b8b90', '#39464b'); d.luz(.1, .08, .6, 1.75, '#fff0d0'); d.r(.8, .08, .6, 1.75, '#b8332f'); d.r(.88, .95, .44, .4, '#223a55'); d.luz(.88, .95, .44, .4, '#5b89b8'); d.luz(.08, 1.95, 1.34, .36, '#e0565a'); });
  return A;
}

/* ───────── la obra ───────── */
export function buildPalacio() {
  if (!PALJ.listo) return;
  const Ob = new Obra('palacio-justicia'), M = materiales(), A = calcas(), mC = A.mat(1), g = Ob.parts, R = rnd(8041), p3 = (p, z) => [p[0], p[1], z], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const T = { lad: 2.4, con: 3, conO: 3, pis: 2, pisS: 2, tor: 2.4, pan: 4, vid: 12, vidG: 12, mem: 4, bal: 4.8, lam: 2, pat: 4, rej: 1.4, col: 4 }, buf = m => Ob.buf(M[m]);
  const giro = P => (areaP(P) < 0 ? P.slice().reverse() : P);
  /* prisma de planta P entre z0 y z1 (número o función del vértice): costados y tapas; mt: material de la tapa */
  const prisma = (m, P, z0, z1, mt) => { P = giro(P); const B = buf(m), t = T[m] || 3, f = typeof z1 === 'function' ? z1 : () => z1; let l = 0; const n = P.length;
    for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), za = f(a), zb = f(b); B.quad(p3(a, z0), p3(b, z0), p3(b, zb), p3(a, za), [l / t, z0 / t, (l + L) / t, z0 / t, (l + L) / t, zb / t, l / t, za / t]); l += L; }
    const tr = THREE.ShapeUtils.triangulateShape(P.map(q => new THREE.Vector2(q[0], q[1])), []), Bt = buf(mt || m), tt = T[mt || m] || 3, uv = q => { const [s, e] = deE(q[0], q[1]); return [e / tt, s / tt]; };
    for (const q of tr) { let [a, b, c] = q.map(i => P[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b]; const U = [...uv(a), ...uv(b), ...uv(c)]; Bt.tri(p3(a, f(a)), p3(b, f(b)), p3(c, f(c)), U); B.tri(p3(a, z0), p3(c, z0), p3(b, z0), [U[0], U[1], U[4], U[5], U[2], U[3]]); } };
  /* un paño de a a b con lo de fuera a la derecha: d, su rumbo; n, hacia fuera */
  const lado = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [d[1], -d[0]]; return { a, b, L, d, n, pt: (s, w) => [a[0] + d[0] * s + n[0] * w, a[1] + d[1] * s + n[1] * w] }; };
  const barra = (m, F, s0, s1, w0, w1, z0, z1, mt) => prisma(m, [F.pt(s0, w0), F.pt(s1, w0), F.pt(s1, w1), F.pt(s0, w1)], z0, z1, mt);
  const pano = (m, F, s0, s1, w, z0, z1, alto) => { const t = T[m] || 3, a = F.pt(s0, w), b = F.pt(s1, w), v0 = alto ? 0 : z0 / t, v1 = alto ? 1 : z1 / t; buf(m).quad(p3(a, z0), p3(b, z0), p3(b, z1), p3(a, z1), [s0 / t, v0, s1 / t, v0, s1 / t, v1, s0 / t, v1]); };
  /* perfil [[w, z]…] corrido de s0 a s1: cornisas inclinadas */
  const perfil = (m, F, s0, s1, Q) => { const B = buf(m), t = T[m] || 3; let l = 0; for (let k = 0; k < Q.length; k++) { const p = Q[k], q = Q[(k + 1) % Q.length], h = Math.hypot(p[0] - q[0], p[1] - q[1]); B.quad(p3(F.pt(s0, p[0]), p[1]), p3(F.pt(s1, p[0]), p[1]), p3(F.pt(s1, q[0]), q[1]), p3(F.pt(s0, q[0]), q[1]), [s0 / t, l / t, s1 / t, l / t, s1 / t, (l + h) / t, s0 / t, (l + h) / t]); l += h; }
    for (const s of [s0, s1]) for (let k = 1; k < Q.length - 1; k++) B.tri(...[Q[0], Q[k], Q[k + 1]].map(q => p3(F.pt(s, q[0]), q[1])), [Q[0], Q[k], Q[k + 1]].flatMap(q => [q[0] / t, q[1] / t])); };
  const calca = (k, F, s, w, z) => { const [a, h] = A.m[k], p = F.pt(s - a / 2, w), q = F.pt(s + a / 2, w); Ob.buf(mC, false).quad(p3(p, z), p3(q, z), p3(q, z + h), p3(p, z + h), A.uv(k)); };
  const ventana = (F, s, w, z) => { calca('v' + (R() < .45 ? 1 : 0), F, s, w + .03, z); barra('con', F, s - .7, s + .7, w, w + .14, z - .12, z - .02); };
  const aire = (F, s, w, z) => box(g, F.pt(s, w), z, .85, .34, .6, F.d, M.bla);
  /* pisos de antepecho corrido de concreto y franja de vidrio detrás. n pisos de alto h desde z; an, antepecho; vu, vuelo */
  const cintas = (F, s0, s1, z, n, h, o) => { const an = o.an || 1.3, vu = o.vu === undefined ? .7 : o.vu, w = o.w || 0;
    for (let k = o.k0 || 0; k < n; k++) { const zp = z + k * h; barra(o.m || 'con', F, s0 - (o.sal || 0), s1 + (o.sal || 0), w - .45, w + vu, zp - .4, zp + an); pano(o.vid || 'vid', F, s0, s1, w - .12, zp + an - .02, zp + h - .38, true); if (o.ac) for (let s = s0 + 1.5 + R() * 5; s < s1 - 1; s += 4 + R() * 7) aire(F, s, w + .12, zp + an); } };
  const tubo = (a, b, r) => beam(g, a, b, r || .1, r || .1, M.ace);

  /* ── 1. plazoleta de la calle 41 ── */
  for (const [Q, z] of NIV) if (Q.length > 2) prisma('pis', PE(Q), z - GR, z);
  Ob.losa(PE([[SN, 0], [SN, orilla(SN)], [40, orilla(40)], [51.5, orilla(51.5)], [53, 4], [52.6, -4], [51, -4], [51, .3]]), null, .06, M.pis, 2, null, 3);
  /* murete de ladrillo que remata las gradas hacia la carrera 8.ª */
  for (let e = -3.6; e < 14.4; e += .75) { const c = cotaPlaza(SF + .06, e + .37), q = E(SF - .5, e + .37), z = suelo(q[0], q[1]); if (c !== null && c > z - .1) prisma('pis', rE(SF - .32, SF + .02, e, e + .76), z - .8, c + .12); }
  /* bordillo hacia la calle */
  { const Bz = (s) => { const q = E(s, orilla(s) + .12); return suelo(q[0], q[1]); }; for (let s = SF; s < 51; s += 3) { const F = lado(E(s, orilla(s)), E(s + 3, orilla(s + 3))), z = Math.min(Bz(s), Bz(s + 3)); barra('pis', F, 0, F.L, -.14, .22, z - .6, Math.max(Bz(s), Bz(s + 3)) + .16); } }
  /* tramo que sube al vestíbulo, con su descanso, rampa y barandas */
  const NG = 7, hg = (ZL - ZT) / NG; for (let k = 0; k < NG; k++) prisma('pis', rE(9.6 - (NG - 1 - k) * .3, 24.4, -9, 1 + (NG - 1 - k) * .34), ZT + k * hg - .02, ZT + (k + 1) * hg);
  for (const s of [12.4, 17.4, 22.6]) { const a = E(s, .7), b = E(s, 3.3); for (const h of [.55, .95]) tubo(p3(a, ZL + h), p3(b, ZT + h), .06); cyl(g, a, ZL, .035, .035, .95, M.ace, 6); cyl(g, b, ZT, .035, .035, .95, M.ace, 6); }
  { const F = lado(E(25, 3.4), E(40, 3.4)), zr = q => { const s = deE(q[0], q[1])[0]; return lerp(ZL, ZT + .05, clamp((s - 26) / 13, 0, 1)); }; prisma('con', rE(24.6, 39, 2, 3.5), ZT - .6, zr); const fila = [25, 28, 31, 34, 37]; for (const s of fila) { const q = E(s, 3.4), z = zr(q); cyl(g, q, z, .05, .05, 1.7, M.neg, 6); } for (let k = 0; k < fila.length - 1; k++) for (const h of [.9, 1.7]) beam(g, p3(E(fila[k], 3.4), zr(E(fila[k], 3.4)) + h), p3(E(fila[k + 1], 3.4), zr(E(fila[k + 1], 3.4)) + h), .06, .06, M.neg); void F; }
  prisma('con', rE(31.6, 46, .6, 2), ZT - .6, ZL + .2);
  /* pasamanos de los tramos bajos y materas de barro con su pino */
  for (const [s, e, ds, de, z] of [[-1.6, 1.5, -1.5, .5, ZT], [8, 6.2, 0, 1.6, ZT], [18, 6.3, 0, 1.6, ZT], [4, 8.8, -.3, 1.6, ZT - .6]]) { const a = E(s, e), b = E(s + ds, e + de); for (const h of [.5, .9]) tubo(p3(a, z + h), p3(b, z - .6 + h), .06); cyl(g, a, z, .035, .035, .9, M.ace, 6); cyl(g, b, z - .6, .035, .035, .9, M.ace, 6); }
  const mateta = (s, e) => { const q = E(s, e), z = suelo(q[0], q[1]); const m = new THREE.Mesh(new THREE.CylinderGeometry(.56, .4, .95, 4), M.barro); m.position.set(q[0], z + .47, -q[1]); m.rotation.y = .8; m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; g.add(m); cyl(g, q, z + .85, .34, .34, .12, M.tie, 8, false); cyl(g, q, z + .95, .3, .02, 1.05, M.hoja, 8); };
  for (const [s, e] of [[1.5, 2.2], [5, 3], [8.2, 4.4], [11, 5], [20.5, 5], [23.6, 5], [3, 7.6], [13, 7.9], [27, 5.2], [31, 6], [35, 6.4], [39, 5.4]]) mateta(s, e);
  /* alcorques de los tres árboles */
  for (const [s, e] of [[-3.6, 9.2], [-.4, 12.1], [-5.6, 6]]) { const c = cotaPlaza(s, e); if (c !== null) prisma('tie', rE(s - .8, s + .8, e - .8, e + .8), c - .1, c + .03); }
  /* astas: Colombia y Risaralda */
  [['col', 4.3, 1.9], ['ris', 5.4, 2.1]].forEach(([k, s, e], i) => { const q = E(s, e); box(g, q, ZT, .5, .5, .5, FS, M.lad); cyl(g, q, ZT, .06, .045, 8.4, M.neg, 8); const B = Ob.buf(mC, false), U = A.uv(k), n = 6; for (let j = 0; j < n; j++) { const f = t => { const w = t * 1.05, y = Math.sin(t * 5 + i) * .16 * t; return [q[0] + FE[0] * w * .8 + FS[0] * (y - w * .3), q[1] + FE[1] * w * .8 + FS[1] * (y - w * .3)]; }, t0 = j / n, t1 = (j + 1) / n, u = t => lerp(U[0], U[2], t), zt = ZT + 8.2, ca = t => t * .9; B.quad(p3(f(t0), zt - 1.9 - ca(t0)), p3(f(t1), zt - 1.9 - ca(t1)), p3(f(t1), zt - ca(t1)), p3(f(t0), zt - ca(t0)), [u(t0), U[1], u(t1), U[1], u(t1), U[5], u(t0), U[5]]); } });

  /* ── 2. cuerpo oriental ── */
  const FC = lado(E(0, 0), E(51, 0)), WS = -13.4, WN = -17.5;   /* la fachada de la calle 41: s corre igual que en E y w es e */
  prisma('lad', PE([[0, 0], [9.2, 0], [9.2, -.9], [9.2, WS], [0, WS]]), ZB, Z5 + .2); prisma('lad', rE(9.2, 10, WS, -.8), ZB, Z5);
  for (let k = 0; k < 4; k++) calca('ren', FC, 9.6, -.76, ZL - 1 + k * HE);
  prisma('lad', rE(10, 12, WS, .5), ZB, ZA);
  calca('letrero', FC, 3.1, .04, ZT + 2.3); for (const k of [0, 2, 3]) ventana(FC, 6.7, 0, ZL + .6 + k * HE);
  /* balcón de concreto que dobla la esquina y último piso abierto entre machones */
  prisma('con', PE([[4.6, .02], [4.6, 1.5], [9.8, 1.5], [9.8, .02]]), Z5 - 1.9, Z5 + .5); prisma('osc', rE(4.8, 9.6, .02, 1.3), Z5 + .5, Z5 + .52);
  prisma('lad', rE(0, 1.6, WS, 0), Z5, ZA); prisma('lad', rE(5.2, 6.4, -.9, 0), Z5, ZA); prisma('con', rE(1.6, 10, -.5, -.1), Z5, Z5 + 1); pano('vidG', FC, 1.6, 10, -3, Z5 + .9, ZA, true); prisma('con', rE(1.6, 10, WS, -3.05), Z5, Z5 + .95); prisma('osc', rE(1.6, 10, WS, -3.2), Z5 + .9, ZA);
  /* el vacío de la entrada */
  const FV = -9; prisma('lad', rE(12, 25, WS, FV), ZB, Z5); prisma('con', rE(12, 25, FV, FV + 1.5), ZL + 3.1, ZL + 4.2); prisma('con', rE(12, 25, FV, FV + 2.4), ZL + 7.6, ZL + 9.2); pano('vidG', FC, 12, 25, FV + .05, ZL + 4.2, ZL + 7.6, true); pano('vidG', FC, 12, 25, FV + .05, ZL + 9.2, Z5 - .9, true);
  for (let k = 0; k < 5; k++) calca('pue', FC, 13.6 + k * 2.44, FV + .06, ZL); box(g, E(18.5, FV + .8), ZL + 3.02, 1, 10, .08, FE, M.luz, false);
  for (let s = 12; s <= 25.01; s += 1.3) prisma('con', rE(s - .09, s + .09, FV, .2), Z5 - .95, Z5 - .25); for (let e = FV + .6; e < .2; e += 1.35) prisma('con', rE(12, 25, e - .09, e + .09), Z5 - .95, Z5 - .25);
  prisma('con', rE(12, 25, FV, .3), Z5 - .27, Z5); 
  /* marquesina curva de vidrio sobre la llegada de la rampa */
  { const B = buf('cri'), n = 8, r = 2.6; for (let k = 0; k < n; k++) { const a0 = .35 + k / n * 2.44, a1 = .35 + (k + 1) / n * 2.44, q = a => [23.4 + Math.cos(a) * r, ZL + 1.7 + Math.sin(a) * 1.5]; const [s0, z0] = q(a0), [s1, z1] = q(a1); B.quad(p3(E(s0, -5), z0), p3(E(s1, -5), z1), p3(E(s1, 3), z1), p3(E(s0, 3), z0)); for (const e of [-5, -1, 3]) beam(g, p3(E(s0, e), z0), p3(E(s1, e), z1), .08, .08, M.neg); } }
  /* columna de listones */
  for (let z = ZL - .4, k = 0; z < Z5 - .3; z += .2, k++) box(g, E(24.2, .1), z, k & 1 ? 1.35 : 1.6 + (k % 3) * .06, k & 1 ? 1.35 : 1.6 + ((k + 1) % 3) * .06, .2, FS, k & 1 ? M.lis2 : M.lis);
  /* del vacío a las franjas */
  prisma('lad', rE(25, 30, WS, -1.4), ZB, Z5); prisma('lad', rE(30, 32.4, WS, .5), ZB, Z5); for (let k = 0; k < 4; k++) calca('ren', FC, 26.1, -1.36, ZL - .4 + k * HE);
  prisma('lad', rE(32.4, 46, WN, -.5), ZB, ZA - .2); cintas(FC, 32.4, 46, ZL, 4, HE, { an: 1.65, vu: 1.15, k0: 1, ac: 0 }); pano('vid', FC, 32.4, 46, -.12, ZL + .5, ZL + HE - .38, true); barra('con', FC, 32.4, 46, -.4, .5, ZL - 1.5, ZL + .5); pano('rej', FC, 32.6, 45.8, .55, ZL + .2, ZL + 2.1, true);
  /* franja corrida del quinto piso y sus ventanales */
  barra('con', FC, 9.9, 46.3, -.5, 1.3, Z5 - .35, Z5 + 1.35); prisma('mem', rE(10, 46, WS, -.4), Z5 - .1, Z5 + .05);
  for (const [a, b] of [[12, 13.2], [15.4, 16], [24.4, 26], [29.8, 32.2]]) prisma('lad', rE(a, b, -1.4, .3), Z5 + 1.3, ZA); prisma('osc', rE(12, 24.4, WS, -4.2), Z5, ZA); pano('vidG', FC, 12, 24.4, -4.1, Z5 + .4, ZA, true);
  pano('vidG', FC, 26, 29.8, .05, Z5 + 1.35, ZA, true); pano('vidG', FC, 32.2, 46, .1, Z5 + 1.35, ZA, true); prisma('osc', rE(24.4, 32.4, WS, -.2), Z5, ZA);
  /* cornisa inclinada de la calle 41 y de la carrera 8.ª, y cubiertas */
  const CORN = [[-.6, ZA - .1], [1.9, ZA], [2.1, ZA + .5], [1.2, ZC], [.7, ZC], [-.6, ZA + .7]]; perfil('conO', FC, -1.2, 47, CORN);
  for (let s = 12.6; s < 24.4; s += 1.3) prisma('con', rE(s - .08, s + .08, -4.2, 0), ZA - .6, ZA); 
  prisma('mem', rE(0, 27, WS, -.3), ZA - .1, ZA + .9); prisma('bal', rE(27, 46, -8.6, -.3), ZA - .3, ZA + .9); prisma('con', rE(27, 46, WN, -8.6), ZA - HE - .3, ZA - HE);
  prisma('lad', rE(27, 46, -9, -8.6), ZA - HE, ZA + 1.5);
  /* costado de la carrera 8.ª: ladrillo con cajas de concreto y rendijas */
  const F8 = lado(E(0, WS), E(0, 0)); perfil('conO', F8, -.6, 14.2, [[-.6, ZA - .1], [1.1, ZA], [1.2, ZA + .5], [.6, ZC], [.1, ZC], [-.6, ZA + .7]]);
  prisma('lad', rE(-1.6, 0, WS + 1, WS + 4.6), ZB, Z5 - 1); prisma('lad', rE(-1, 0, -5.4, -1.8), ZB, Z5 + 1.6); for (let k = 0; k < 4; k++) { calca('ren', F8, 5.6, .04, ZL + k * HE - .6); const z = ZL + 1 + k * HE; if (k > 0) { prisma('con', rE(-2.4, -1, -4.9, -2.3), z - 1.2, z + .1); pano('vid', lado(E(-2.2, -4.8), E(-2.2, -2.4)), 0, 2.4, 0, z + .1, z + 1.5, true); prisma('con', rE(-2.4, -1, -4.9, -2.3), z + 1.5, z + 1.7); } }
  for (const k of [1, 2, 3]) ventana(F8, 12.6, 0, ZL + .6 + k * HE);
  /* costado del patio (occidente): franjas, terraza del quinto con matas y aleta de ladrillo */
  const FP = lado(E(51.2, WN), E(0, WN)), sp = s => 51.2 - s; cintas(FP, sp(43), sp(27), ZL, 4, HE, { an: 1.5, vu: .6, ac: 1 }); barra('con', FP, sp(43), sp(27), -.4, .7, Z5 - .4, Z5 + 1.2);
  { const B = Ob.buf(M.col, false), a = FP.pt(sp(43), -4), b = FP.pt(sp(27), -4); B.quad(p3(a, Z5 + .3), p3(b, Z5 + .3), p3(b, ZA), p3(a, ZA), [0, 0, 4, 0, 4, 1, 0, 1]); const c = FP.pt(sp(43), .72), d = FP.pt(sp(27), .72); B.quad(p3(c, Z5 - .6), p3(d, Z5 - .6), p3(d, Z5 + 1.2), p3(c, Z5 + 1.2), [0, .25, 4, .25, 4, 1, 0, 1]); }
  for (let s = 27.6; s < 43; s += 1.1) tubo(p3(E(s, WN - .6), ZA - .5), p3(E(s, -8.6), ZA + .9), .09); for (const e of [WN - .4, -13, -9.4]) tubo(p3(E(27, e), lerp(ZA - .5, ZA + .9, (e - WN + .6) / 9.5)), p3(E(43, e), lerp(ZA - .5, ZA + .9, (e - WN + .6) / 9.5)), .14);
  prisma('lad', rE(25.4, 27, WN, -11.6), ZB, q => lerp(1406.6, 1403.2, clamp((deE(q[0], q[1])[1] - WN) / 5.9, 0, 1))); prisma('lad', rE(25, 27, -11.6, WS + 4), ZB, ZA);

  /* ── 3. las torres de la carrera 7.ª ── */
  const FN = lado(E(51.2, -.2), E(51.2, WN));   /* s de FN: de la calle 41 hacia el patio */
  prisma('lad', PE([[43, WN], [51.2, WN], [51.2, -10.6], [43, -10.6]]), ZB, q => { const [s, e] = deE(q[0], q[1]); return 1405.4 + (e > -14 ? 1.4 : 0) + (s < 47 ? 0 : .3); });
  prisma('lad', PE([[45, -8.2], [52.4, -8.2], [52.4, -3.8], [45, -3.8]]), ZB, 1410.1, 'con'); prisma('lad', rE(46, 51, -3.8, .3), ZB, ZC - .4, 'mem'); prisma('lad', rE(43, 50.2, -10.6, -8.2), ZB, ZC - .2, 'mem');
  /* paño de vidrio en chaflán, con su remate de concreto */
  { const F = lado(E(50.9, -8.2), E(50.2, -10.6)); prisma('tor', PE([[50, -8.2], [51.9, -8.2], [51.2, -10.6], [50, -10.6]]), ZT, 1401.6); prisma('conO', PE([[49.6, -8.2], [52.9, -8.2], [52, -10.9], [49.6, -10.9]]), 1401.6, q => (deE(q[0], q[1])[0] > 51 ? 1403.8 : 1404.6)); void F; }
  for (const [s, z] of [[45, 1402.6], [46.6, 1399.4], [47, 1396.6]]) ventana(FP, sp(s), 0, z); for (const [s, z] of [[13.6, 1402], [13.6, 1395]]) ventana(FN, s, 0, z); ventana(lado(E(52.4, -3.8), E(52.4, -8.2)), 2.2, 0, 1407.4); ventana(lado(E(45, -3.8), E(52.4, -3.8)), 5.8, 0, 1407.6);
  /* hacia la calle 41: machón del norte, sus ventanas y las dos cajas voladas */
  const FM = lado(E(46, .3), E(51, .3)); for (const k of [1, 2, 3]) ventana(FM, 2.6, 0, ZL + .6 + k * HE); perfil('conO', FM, .8, 5.6, [[-.6, ZA - .1], [1.3, ZA], [1.5, ZA + .5], [.8, ZC], [-.6, ZC]]); prisma('con', rE(47.2, 51.6, .3, 1.5), Z5 - .3, Z5 + 1.3); prisma('con', rE(48.4, 51.8, .3, 1.7), Z5 - HE - .1, Z5 - HE + 1.3);
  /* cajero de la esquina */
  { const F = lado(E(51, .2), E(51, -3.4)); prisma('con', rE(51, 53, -3.4, .2), suelo(...E(52, -1.6)) - .5, suelo(...E(52, -1.6)) + 3.1); const Fc = lado(E(53, .2), E(53, -3.4)); calca('caj', Fc, 1.1, .03, suelo(...E(53, -1)) + .05); calca('caj', Fc, 2.7, .03, suelo(...E(53, -1)) + .05); void F; }

  /* ── 4. patio cubierto entre los dos cuerpos ── */
  const PAT = [O(43, 1.5), E(4, WS), E(25.4, WS), E(27, WN), O(43, 25)]; prisma('pis', PAT, ZB, ZL); { const F = lado(O(43, 3), E(5.5, WS)); prisma('con', [O(43, 2.4), E(4.8, WS), E(5.6, WS), O(43, 3.2)], ZL + 3, ZL + 4.4); pano('vidG', F, 0, F.L, 0, ZL, ZL + 3, true); pano('tor', F, 0, F.L, 0, ZL + 4.4, Z5); const Fn = lado(E(27, WN), O(43, 24.4)); pano('vidG', Fn, 0, Fn.L, 0, ZL, ZL + 3.2, true); barra('con', Fn, 0, Fn.L, -.3, .3, ZL + 3.2, ZL + 4.4); pano('tor', Fn, 0, Fn.L, 0, ZL + 4.4, Z5); }
  for (let k = 0; k <= 22; k++) { const t = k / 22, a = O(42.6, lerp(0, 26.5, t)), b = E(lerp(1.6, 27.5, t), WS + .2); tubo(p3(a, ZQ + 1), p3(b, ZA + .6), .09); } for (const t of [.12, .5, .88]) tubo(p3(mix(O(42.6, 0), E(1.6, WS + .2), t), lerp(ZQ + 1, ZA + .6, t)), p3(mix(O(42.6, 26.5), E(27.5, WS + .2), t), lerp(ZQ + 1, ZA + .6, t)), .16);
  { const q = O(45.4, 27.5); cyl(g, q, 1376, 1.15, 1.15, ZQ - 1376 - .4, M.con, 18); }   /* el tambor de concreto junto a la palma */
  /* reja del patio sobre su murete, hacia la carrera 8.ª */
  { const F = lado(O(41.6, -1.6), E(-1, WS + 1)); barra('con', F, 0, F.L, -.3, .3, ZB + 3, ZT + 1); pano('rej', F, 0, F.L, 0, ZT + 1, ZT + 3.1, true); }

  /* ── 5. cuerpo occidental ── */
  const FA = lado(O(0, 0), O(43, 0)), FT = lado(O(43, 25.5), O(0, 25.5)), FL = lado(O(0, 25.5), O(0, 0)), FR = lado(O(43, 0), O(43, 25.5));
  prisma('lad', PO([[5.4, .6], [43, .6], [43, 24.9], [.5, 24.9], [.5, 7.6], [5.4, 4.4]]), ZB - 2, ZQ - .1, 'con');
  cintas(FA, 8.6, 31.4, ZO, 6, HO, { an: 1.35, vu: .25, ac: 1 }); cintas(FT, 0, 43, ZO, 6, HO, { an: 1.35, vu: .55, ac: 1, k0: 1 }); prisma('con', rO(0, 43, 24.9, 26), ZB - 2, ZO); pano('vid', FT, 0, 43, -.1, ZO, ZO + HO - .4, true);
  /* carrera 8.ª: machones de ladrillo a los lados */
  prisma('lad', PO([[5.4, -2.1], [8.6, -2.1], [8.6, .7], [5.4, .7]]), ZB, ZQ - HO - .8); prisma('lad', rO(31.4, 35.6, -1.9, .7), ZB, ZQ - .2); prisma('lad', rO(36.5, 43, -1.1, .7), ZB, ZQ - .2); for (let k = 0; k < 6; k++) { barra('con', FA, 35.6, 36.5, -.6, -.3, ZO + k * HO - .4, ZO + k * HO + 1.3); pano('vid', FA, 35.6, 36.5, -.35, ZO + k * HO + 1.3, ZO + (k + 1) * HO - .4, true); }
  for (const k of [2, 4]) ventana(FA, 39.6, 1.1, ZO + 1.2 + k * HO);
  /* balcón grande y cajas voladas de la esquina */
  prisma('con', PO([[2.6, .7], [2.6, -3.2], [12.4, -3.2], [12.4, .7]]), ZQ - HO - 1.4, ZQ - HO + .9); prisma('lad', rO(6.6, 8, -1.4, .7), ZQ - HO + .9, ZQ);
  for (const [u, v, k] of [[7.6, -2.1, 4], [4.6, -.6, 3], [4.6, -.6, 1]]) { const z = ZO + k * HO - .5; if (u > 7) { prisma('con', rO(6.6, 9.6, -3.4, -2), z - .9, z + .6); } else { prisma('con', rO(3.2, 5.6, -1.6, .8), z - .5, z + 1.1); pano('vid', lado(O(3.4, -1.4), O(5.5, -1.4)), 0, 2.1, 0, z + 1.1, z + 2.4, true); prisma('con', rO(3.2, 5.6, -1.6, .8), z + 2.4, z + 2.7); aire(FA, 4.6, 1.75, z + 1.1); } }
  prisma('con', PO([[3, -2.4], [6, -2.8], [6, .4], [3, .4]]), ZB, ZO + 2.6);
  /* torre de vidrio facetada, escalera de paneles y ladrillo entre ellas */
  { const C = [2.6, 2.6], P = []; for (let k = 0; k < 8; k++) { const a = (k + .5) * Math.PI / 4; P.push([C[0] + Math.cos(a) * 2.1, C[1] + Math.sin(a) * 2.1]); } const c = O(C[0], C[1]), gr = f => PO(P.map(p => [C[0] + (p[0] - C[0]) * f, C[1] + (p[1] - C[1]) * f])); void c;
    prisma('conO', gr(1.02), ZB, ZO + .2); prisma('tor', gr(1), ZO + .2, ZQ - .4); for (const z of [ZO + HO * 1.05, ZO + HO * 3.05, ZO + HO * 5]) prisma('lad', gr(1.03), z - .3, z + .3); prisma('con', gr(1.05), ZQ - .4, ZQ + 1.4); prisma('lad', gr(.98), ZQ + 1.4, ZQ + 3); prisma('conO', gr(1.03), ZQ + 3, ZQ + 3.3); }
  prisma('lad', rO(3.4, 5.6, .4, 6), ZB, ZQ); prisma('pan', PO([[-1.3, 4.4], [.7, 4], [1.2, 8.4], [-.9, 8.8]]), ZB, ZQ + 1.2); for (let k = 0; k < 6; k++) { const q = O(-1.16, 5.4); box(g, q, ZO + 1.4 + k * HO, .3, .3, .22, OU, M.neg); }
  /* calle 42: ladrillo abajo y las franjas de los dos últimos pisos doblando la esquina del norte */
  prisma('lad', rO(-.1, .6, 8.4, 25.2), ZB - 2, ZO + 4 * HO); cintas(FL, 0, 16.8, ZO, 6, HO, { k0: 4, an: 1.35, vu: .55, sal: 0 }); for (const s of [5, 9.5, 14]) for (const k of [1, 3]) ventana(FL, s, .1, ZO + .9 + k * HO); prisma('lad', rO(-.35, .4, 13, 15.6), ZO + 4 * HO, ZQ);
  /* cornisa inclinada en los cuatro costados */
  const cor = (F, a, b, v) => perfil('conO', F, a, b, [[-.7, ZQ - .5], [v, ZQ - .4], [v + .1, ZQ + .1], [v - .7, ZW], [v - 1.1, ZW], [-.7, ZQ + .1]]); cor(FA, 2.4, 43.4, 2.9); cor(FT, -.2, 43.2, 1); cor(FL, -.8, 16.8, 1); cor(FR, -.4, 25.8, .3);
  for (let u = 9.4; u < 43; u += 1.5) prisma('con', rO(u - .08, u + .08, -2.4, .2), ZQ - .95, ZQ - .4);   /* costillas bajo el alero */
  /* azotea: cuarto de máquinas blanco con franja de vidrio */
  prisma('gri', rO(4.5, 22, 12.6, 23.6), ZQ - .1, ZQ + 1.1); prisma('vid', rO(4.6, 21.9, 12.7, 23.5), ZQ + 1.1, ZQ + 2.1); prisma('bla', rO(4, 22.5, 12.1, 24.1), ZQ + 2.1, ZQ + 2.8, 'lam'); prisma('lad', rO(37.5, 42, 16, 21), ZQ - .1, ZQ + 2.6, 'con');
  /* murete y reja negra de la carrera 8.ª */
  barra('con', FA, 8.6, 31.4, 2.3, 2.7, ZB, ZO + 2.2); pano('rej', FA, 8.6, 31.4, 2.5, ZO + 2.2, ZO + 4.2, true);

  /* ── 6. anexo de la calle 42 ── */
  const X4 = EDIF[2], FX = lado(X4[2], X4[3]), FY = lado(X4[3], X4[0]), FZ = lado(X4[1], X4[2]); prisma('lad', X4, ZB - 4, ZX - 2.2);
  for (const F of [FX, FY, FZ, lado(X4[0], X4[1])]) perfil('conO', F, -.9, F.L + .9, [[-1, ZX - 2.5], [.9, ZX - 2.4], [1.1, ZX], [-1, ZX]]); prisma('con', X4, ZX - 2.2, ZX - .4, 'mem');
  { const zv = ZX - 4; for (const [a, b] of [[1, 6.6], [7.6, 13.2], [14.2, 18.4]]) { barra('osc', FX, a, b, .01, .05, zv, zv + 1.35); pano('rej', FX, a, b, .1, zv - .05, zv + 1.4, true); } pano('vidG', FX, 19.4, 21.2, .05, ZX - 7.4, ZX - 2.6, true); ventana(FY, 1.6, 0, ZX - 4.2); }
  /* pórtico y rampa de la entrada de la calle 42 */
  { const zg = suelo(...FY.pt(9, 2)); for (const s of [6.2, 11.4]) barra('con', FY, s, s + .6, 1.8, 2.5, zg - 1, zg + 3.4); barra('conO', FY, 5.4, 12.6, -.1, 3, zg + 3.4, zg + 4.3); barra('osc', FY, 7.4, 10.4, .01, .05, zg + .9, zg + 3.3); barra('con', FY, 5.4, 17.5, .1, 1.7, zg - 1.2, zg + .9); barra('con', FY, 5.4, 17.5, 1.7, 1.95, zg - 1.2, zg + 1.8); }
  /* torre de antenas, en celosía */
  { const c = [818, 3786.4], n = 9, h = 1.55, r = z => lerp(.62, .3, z / (n * h)), z0 = ZX - .5, v = (k, j) => { const a = j * 2.0944, q = r(k * h); return [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q, z0 + k * h]; }; for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) { beam(g, v(k, j), v(k + 1, j), .07, .07, M.gri); beam(g, v(k, j), v(k + 1, (j + 1) % 3), .035, .035, M.gri); beam(g, v(k + 1, j), v(k + 1, (j + 1) % 3), .035, .035, M.gri); }
    const top = z0 + n * h; cyl(g, c, top, .03, .015, 4.5, M.gri, 5); for (const [dx, z, rr] of [[.7, top - 1.6, .62], [-.75, top - 3.4, .5]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(rr, 14, 6, 0, 6.2832, 0, 1.05), M.bla); d.position.set(c[0] + dx, z, -c[1]); d.rotation.z = dx > 0 ? 1.45 : -1.45; d.updateMatrix(); d.matrixAutoUpdate = false; g.add(d); } }

  /* ── 7. jardín del costado de la estación y andenes ── */
  Ob.losa([[829.6, 3789], [828, 3773.6], [841, 3772], [849.5, 3770.6], [853.4, 3786]], null, .05, M.pat, 4, null, 3);
  { const F = lado([853.6, 3787.2], [829, 3790]), n = 8; for (let k = 0; k < n; k++) { const a = F.pt(F.L * k / n, 0), b = F.pt(F.L * (k + 1) / n, 0), z = Math.min(suelo(...a), suelo(...b)); Ob.buf(M.rej).quad(p3(a, z), p3(b, z), p3(b, z + 2.1), p3(a, z + 2.1), [k * 2, 0, k * 2 + 2, 0, k * 2 + 2, 1, k * 2, 1]); } }
  Ob.losa(PO([[-3.6, -3.6], [43, -5.4], [47, -3], [43, -1], [31, -1.8], [8.6, -2.6], [3, -2.8], [.3, .6], [-1.4, 4], [-1, 8.6], [0, 8.6], [0, 26], [-3.6, 26]]), null, .07, M.pisS, 2, null, 3);
  Ob.losa([[796.8, 3772.6], [800, 3775.2], [802.2, 3793.7], [828, 3790.8], [828.6, 3796.2], [800, 3800], [796.2, 3797]], null, .07, M.pisS, 2, null, 3);

  /* andenes hasta la carrera 8.ª, la calle 42 y la carrera 7.ª, y la calle 41 */
  Ob.losa([[787.8, 3741.6], [819, 3734.4], [871, 3719.6], [875.2, 3718.6], E(SF, 16.6), E(SF, 1.5), E(-5.5, -4), E(0, -4), E(1, WS), O(43, 1), O(0, 1), O(0, 26), [800.4, 3775.2], [802.6, 3793.6], [828, 3790.6], [829, 3803], [797.6, 3807.2], [795.6, 3796], [792.4, 3769]], null, .05, M.ado, 2.4, null, 3);
  Ob.losa([[862.5, 3789], [862.5, 3786.6], E(51, -5), E(51, 0), E(52.6, 5.6), [881.6, 3790], [880.6, 3796.4], [863.5, 3798.6]], null, .05, M.ado, 2.4, null, 3);
  { const L = C41; Ob.cinta(L, 2.9, .07, M.asf, 5); Ob.cinta(L.map(q => [q[0] + 3.5, q[1] - .3]), 1, .2, M.con, 3);
    const t = [.9924, -.1235], n = [.1235, .9924], U = A.uv('cl41'), B = Ob.buf(mC, false), N = 6, q = (a, b) => { const x = 878.4 + t[0] * (a - .5) * 3.6 + n[0] * b * 3.4, y = 3741 + t[1] * (a - .5) * 3.6 + n[1] * b * 3.4; return [x, y, suelo(x, y) + .17]; }, uv = (a, b) => [lerp(U[0], U[2], a), lerp(U[1], U[5], b)];
    for (let k = 0; k < N; k++) for (let m = 0; m < N; m++) { const a = k / N, b = m / N, c = (k + 1) / N, d = (m + 1) / N; B.quad(q(a, b), q(c, b), q(c, d), q(a, d), [...uv(a, b), ...uv(c, b), ...uv(c, d), ...uv(a, d)]); } }

  /* ── 8. luz de noche ── */
  { const tP = tex(128, 128, (c, w, h) => { const q = c.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.4, '#777'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, w, h); }), m = new THREE.MeshLambertMaterial({ color: 0, emissive: 0xffe3b8, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); m.userData.night = .42; M.halo = m;
    const B = Ob.buf(m, false, 9), suel = (s, e, r) => { const c = cotaPlaza(s, e) || ZT; B.quad(p3(E(s - r, e - r), c + .06), p3(E(s - r, e + r), c + .06), p3(E(s + r, e + r), c + .06), p3(E(s + r, e - r), c + .06)); }; suel(16, 3.2, 2.8); B.quad(p3(E(12, -8.8), ZL + .04), p3(E(12, .9), ZL + .04), p3(E(24, .9), ZL + .04), p3(E(24, -8.8), ZL + .04)); B.quad(p3(FC.pt(-.2, .06), ZT), p3(FC.pt(9, .06), ZT), p3(FC.pt(9, .06), ZT + 8), p3(FC.pt(-.2, .06), ZT + 8)); }
  TRK.nightMats = (TRK.nightMats || []).concat([mC, M.vid, M.vidG, M.luz, M.halo]);
  const gr = Ob.fin(); gr.traverse(o => { if (o.isMesh) o.userData.lejos = o.geometry.boundingSphere && o.geometry.boundingSphere.radius > 12 ? 5000 : 1500; }); G.scene.add(gr); PALJ.group = gr; PALJ.tri = Ob.tri; PALJ.ready = true;
}
