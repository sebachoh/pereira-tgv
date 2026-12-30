/* ───────── Universidad Católica de Pereira: los bloques ─────────
   Plantas y cotas de cubierta, del IGAC 1:1.000 (ucpdata.js); fachadas, de las fotos de cada bloque y las de dron que publica la
   universidad. Las fachadas son de bulto: antepecho, dintel y machones por delante y el vidrio metido 20 cm. Lo llama ucp.js. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { tex } from './landmarks.js';
import { box, cyl, beam, drape } from './victoria.js';
import { dentro, corrido as corr0, areaP, rnd } from './bloques.js';
import { UCP_DATA as D } from './ucpdata.js';

export const Z0 = 1281.25;   /* piso de la planta baja */
/* contorno corrido d metros hacia fuera, venga en el sentido que venga */
export const corrido = (P, d) => corr0(areaP(P) > 0 ? P : P.slice().reverse(), d);
const col = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
export const K = { bla: col('#f3f2ec'), hue: col('#e4e0d4'), ama: col('#f0bf2e'), vino: col('#5e1f22'), con: col('#aaa69b'), osc: col('#33363a'), azul: col('#86c1ea'), azu2: col('#6fb0de'), verd: col('#1f6b46'), rojo: col('#b3281f'), mag: col('#84385f'), lima: col('#9ccb4c'), pal: col('#dcbf98'), lad: col('#ffffff'), gris: col('#8b8d8c'), neg: col('#1c1e20') };
const ANT = D.bloq['31454'].map(p => [p[0], p[1]]), vs = (a, b) => { const o = []; for (let k = a; k <= b; k++) o.push(ANT[k]); return o; };

/* ───────── materiales ───────── */
export function materiales(O) {
  const DS = THREE.DoubleSide, R = rnd(5117), M = {}, std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .88, metalness: 0, side: DS, vertexColors: true }, o));
  M.liso = std({ map: rep(tex(128, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { c.fillStyle = k & 1 ? 'rgba(0,0,0,.035)' : 'rgba(120,110,90,.03)'; c.fillRect(R() * w, R() * h, 1 + R() * 5, 1 + R() * 9); } })) });
  /* ladrillo a la vista, naranja: una vuelta son 1,92 m × 1,6 m (8 ladrillos por 20 hiladas) */
  const ladr = (base, cols, junta) => rep(tex(512, 512, (c, w, h) => { c.fillStyle = junta; c.fillRect(0, 0, w, h); const bw = w / 8, bh = h / 20; for (let j = 0; j < 20; j++) for (let i = -1; i < 8; i++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect((i + (j & 1) * .5) * bw + 1.5, j * bh + 1.5, bw - 3, bh - 3.4); } for (let k = 0; k < 1500; k++) { c.fillStyle = k & 1 ? 'rgba(60,20,8,.08)' : 'rgba(255,220,190,.06)'; c.fillRect(R() * w, R() * h, 3 + R() * 12, 2); } }));
  M.lad = std({ map: ladr(0, ['#b9603a', '#c26a41', '#ad5633', '#c97348', '#b55c39', '#a34f30'], '#8d5a42') });
  M.pal = std({ map: ladr(0, ['#dfc39c', '#d8ba90', '#e6cca8', '#d3b388'], '#c2a57e') });
  /* piso de tableta y adoquín de arcilla de la plazoleta, a soga corrida */
  const pisoT = (cols, junta, n, m) => rep(tex(512, 512, (c, w, h) => { c.fillStyle = junta; c.fillRect(0, 0, w, h); const bw = w / n, bh = h / m; for (let j = 0; j < m; j++) for (let i = -1; i < n; i++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect((i + (j & 1) * .5) * bw + 1, j * bh + 1, bw - 2, bh - 2); } }));
  const suelo = (map, o) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: .92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3 }, o || {}));
  M.arci = suelo(pisoT(['#a9563a', '#b45f42', '#9d4f36', '#b8684b', '#a65a40'], '#7c4634', 10, 24));
  M.laja = suelo(pisoT(['#8f908b', '#9b9b95', '#84857f', '#a3a29a'], '#6d6e69', 5, 10));
  M.oct = suelo(rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#8f3a2c'; c.fillRect(0, 0, w, h); for (let k = 0; k < 700; k++) { c.fillStyle = 'rgba(40,10,5,.08)'; c.fillRect(R() * w, R() * h, 14, 6); } const oct = (r, s) => { c.fillStyle = s; c.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; c.lineTo(w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)); } c.fill(); }; oct(w * .46, '#ead9b4'); oct(w * .26, '#a5503a'); })));
  /* ventanas: ocho hojas por vuelta en u, una altura en v; de noche se encienden unas cuantas */
  const vent = (marco, a, b, n, cruz) => { const f = (c, w, h, noche) => { c.fillStyle = noche ? '#000' : marco; c.fillRect(0, 0, w, h); const RR = rnd(91), pw = w / n; for (let k = 0; k < n; k++) { const on = RR() < .42; if (noche) { if (!on) { c.fillStyle = '#17150f'; c.fillRect(k * pw + 4, 5, pw - 8, h - 10); continue; } c.fillStyle = RR() < .7 ? '#ffe3ae' : '#e8f0ff'; } else { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; } c.fillRect(k * pw + 4, 5, pw - 8, h - 10); if (!noche) { c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.moveTo(k * pw + 8, h * .6); c.lineTo(k * pw + pw * .6, 6); c.lineTo(k * pw + pw * .85, 6); c.lineTo(k * pw + 8, h * .9); c.fill(); if (RR() < .3) { c.fillStyle = 'rgba(225,220,205,.35)'; c.fillRect(k * pw + 5, 6, pw - 10, h * (.2 + RR() * .5)); } } if (cruz) { c.fillStyle = noche ? '#000' : marco; c.fillRect(k * pw, h * .28, pw, 5); } } };
    const m = new THREE.MeshStandardMaterial({ map: rep(tex(1024, 192, (c, w, h) => f(c, w, h, false))), emissiveMap: rep(tex(1024, 192, (c, w, h) => f(c, w, h, true))), emissive: 0xffffff, emissiveIntensity: 0, roughness: .22, metalness: .25, side: DS }); m.userData.night = .95; return m; };
  M.ven = vent('#17191b', '#7d929c', '#2b363d', 8, true); M.vit = vent('#1d2022', '#5f747e', '#222c32', 8, false); M.vbl = vent('#eceae2', '#5b6b73', '#2c373e', 8, true);
  M.blv = std({ map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#eef0ee'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(120,130,130,.55)'; for (let k = 0; k <= 4; k++) { c.fillRect(k * w / 4 - 1, 0, 3, h); c.fillRect(0, k * h / 4 - 1, w, 3); } })), roughness: .35 });
  M.baran = new THREE.MeshStandardMaterial({ map: rep(tex(128, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#1b1d1f'; c.fillRect(0, 0, w, 6); c.fillRect(0, h - 5, w, 4); for (let k = 0; k < 8; k++) c.fillRect(k * 16 + 6, 0, 3, h); })), alphaTest: .4, side: DS, roughness: .6 });
  /* cubiertas: teja ondulada de fibrocemento, lámina clara y paneles */
  const onda = (base, s1, s2, paso, suc) => rep(tex(512, 512, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += paso) { c.fillStyle = s1; c.fillRect(x, 0, paso * .35, h); c.fillStyle = s2; c.fillRect(x + paso * .5, 0, paso * .3, h); } for (let k = 0; k < suc; k++) { c.fillStyle = k & 1 ? 'rgba(30,34,28,.10)' : 'rgba(190,186,170,.08)'; c.fillRect(R() * w, R() * h, 5 + R() * 30, 20 + R() * 120); } c.fillStyle = 'rgba(0,0,0,.25)'; for (const y of [0, h / 2]) c.fillRect(0, y, w, 4); }));
  M.tfib = std({ map: onda('#76756d', 'rgba(0,0,0,.15)', 'rgba(255,255,255,.09)', 16, 420), roughness: .95 }); M.tlam = std({ map: onda('#dfe3e4', 'rgba(0,0,0,.10)', 'rgba(255,255,255,.2)', 32, 60), roughness: .5, metalness: .2 });
  M.tcafe = std({ map: onda('#5d3a2e', 'rgba(0,0,0,.18)', 'rgba(255,220,190,.07)', 24, 160) });
  M.cris = new THREE.MeshStandardMaterial({ color: 0xc9d6d4, roughness: .25, metalness: .1, emissive: 0xffe9bd, emissiveIntensity: 0, side: DS }); M.cris.userData.night = .35;
  M.guad = std({ map: rep(tex(128, 256, (c, w, h) => { c.fillStyle = '#c4a45a'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(60,40,10,.45)'); g.addColorStop(.5, 'rgba(255,245,200,.25)'); g.addColorStop(1, 'rgba(60,40,10,.45)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(70,45,15,.6)'; for (const y of [30, 118, 205]) c.fillRect(0, y, w, 5); })) });
  M.sGuad = new THREE.MeshStandardMaterial({ color: 0xc2a058, roughness: .7 }); M.sBla = new THREE.MeshStandardMaterial({ color: 0xf3f2ec, roughness: .65 }); M.sNeg = new THREE.MeshStandardMaterial({ color: 0x202326, roughness: .55, metalness: .3 }); M.sRojo = new THREE.MeshStandardMaterial({ color: 0xa32920, roughness: .7 }); M.sVer = new THREE.MeshStandardMaterial({ color: 0x1f6b46, roughness: .7 }); M.sCon = new THREE.MeshStandardMaterial({ color: 0xaaa69b, roughness: .9 }); M.sLad = new THREE.MeshStandardMaterial({ color: 0xb4603c, roughness: .9 }); M.sGris = new THREE.MeshStandardMaterial({ color: 0x9da1a3, roughness: .5, metalness: .4 });
  O.M2 = M; return M;
}

/* ───────── obra de bulto ───────── */
/* un paño de a hacia b, con la cara a la derecha del avance (recorriendo la planta en sentido antihorario, hacia fuera) */
export function pano(a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [d[1], -d[0]]; return { a, b, L, d, n, p: (s, e, z) => [a[0] + d[0] * s + n[0] * e, a[1] + d[1] * s + n[1] * e, z], q: (s, e) => [a[0] + d[0] * s + n[0] * e, a[1] + d[1] * s + n[1] * e] }; }
export const caras = P => (areaP(P) > 0 ? P : P.slice().reverse()).map((a, k, Q) => pano(a, Q[(k + 1) % Q.length])).filter(F => F.L > .05);
const TX = 1.92, TY = 1.6;
export function obra(O, M) {
  const B = k => O.buf(M[k]), U = {
    /* rectángulo de la cara F, a e metros por fuera */
    rec(k, F, s0, s1, z0, z1, e, c, z2) { if (s1 - s0 < .01) return; const zb = z2 === undefined ? z1 : z2; B(k).quad(F.p(s0, e, z0), F.p(s1, e, z0), F.p(s1, e, zb), F.p(s0, e, z1), [s0 / TX, z0 / TY, s1 / TX, z0 / TY, s1 / TX, zb / TY, s0 / TX, z1 / TY], c); },
    /* prisma pegado a la cara: de e0 a e1, con sus cantos */
    cajon(k, F, s0, s1, z0, z1, e0, e1, c) { U.rec(k, F, s0, s1, z0, z1, e1, c); const b = B(k), t = Math.abs(e1 - e0) / TX, h0 = z0 / TY, h1 = z1 / TY; b.quad(F.p(s0, e0, z0), F.p(s0, e1, z0), F.p(s0, e1, z1), F.p(s0, e0, z1), [0, h0, t, h0, t, h1, 0, h1], c); b.quad(F.p(s1, e1, z0), F.p(s1, e0, z0), F.p(s1, e0, z1), F.p(s1, e1, z1), [0, h0, t, h0, t, h1, 0, h1], c);
      b.quad(F.p(s0, e1, z1), F.p(s1, e1, z1), F.p(s1, e0, z1), F.p(s0, e0, z1), [s0 / TX, 0, s1 / TX, 0, s1 / TX, t, s0 / TX, t], c); b.quad(F.p(s0, e0, z0), F.p(s1, e0, z0), F.p(s1, e1, z0), F.p(s0, e1, z0), [s0 / TX, 0, s1 / TX, 0, s1 / TX, t, s0 / TX, t], c); },
    /* vidrio a −r del paramento; hoja: ancho de cada hoja */
    vid(k, F, s0, s1, z0, z1, e, hoja) { if (s1 - s0 < .05) return; const n = Math.max(1, Math.round((s1 - s0) / (hoja || 1.1))) / 8, u = ((s0 * 7.3 + z0 * 3.1) | 0) / 8; B(k).quad(F.p(s0, e, z0), F.p(s1, e, z0), F.p(s1, e, z1), F.p(s0, e, z1), [u, 0, u + n, 0, u + n, 1, u, 1]); },
    /* un piso entre s0 y s1: antepecho hasta si, vidrio hasta di, dintel hasta h, y machones cada `paso` de ancho `mac` */
    piso(F, s0, s1, z, h, o) { const r = o.r === undefined ? .2 : o.r, si = o.si, di = o.di, k = o.k || 'liso', c = o.c || K.bla; if (si > 0) { U.rec(o.ka || k, F, s0, s1, z, z + si, 0, o.ca || c); B(k).quad(F.p(s0, 0, z + si), F.p(s1, 0, z + si), F.p(s1, -r, z + si), F.p(s0, -r, z + si), null, c); }
      if (di < h) { U.rec(o.kd || k, F, s0, s1, z + di, z + h, 0, o.cd || c); B(k).quad(F.p(s0, -r, z + di), F.p(s1, -r, z + di), F.p(s1, 0, z + di), F.p(s0, 0, z + di), null, c); }
      U.vid(o.v || 'ven', F, s0, s1, z + si, z + di, -r, o.hoja); const n = Math.max(1, Math.round((s1 - s0) / (o.paso || 5))), w = (o.mac === undefined ? .35 : o.mac) / 2; if (w > 0) for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n), a = Math.max(s0, s - w), b = Math.min(s1, s + w); U.cajon(o.km || k, F, a, b, z + si, z + di, -r, 0, o.cm || c); } },
    /* tapa horizontal de un contorno */
    tapa(k, P, H, z, c, tile) { const t = tile || 3, b = B(k), n0 = b.c.length; drape(b, P, H || [], 0, (x, y) => [x / t, y / t], 60, () => z); if (c) for (let i = n0; i < b.c.length; i += 3) { b.c[i] = c[0]; b.c[i + 1] = c[1]; b.c[i + 2] = c[2]; } },
    /* muro que rodea un contorno */
    cerco(k, P, z0, z1, c, e) { for (const F of caras(P)) U.rec(k, F, 0, F.L, z0, z1, e || 0, c); },
    faldon(k, p, t, c) { const b = B(k), L = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), S = Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]); b.quad(p[0], p[1], p[2], p[3], [0, 0, L / t, 0, L / t, S / t, 0, S / t], c); },
    barra(a, b, w, h, m) { return beam(O.parts, a, b, w, h, M[m]); }, poste(p, z, r, h, m, seg) { return cyl(O.parts, p, z, r, r, h, M[m], seg || 8); }, caja(p, z, w, dp, h, dir, m) { return box(O.parts, p, z, w, dp, h, dir, M[m]); },
    baranda(F, s0, s1, z, e) { O.buf(M.baran, false).quad(F.p(s0, e, z), F.p(s1, e, z), F.p(s1, e, z + 1), F.p(s0, e, z + 1), [0, 0, (s1 - s0) / 1.3, 0, (s1 - s0) / 1.3, 1, 0, 1]); }
  };
  return U;
}
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const arco = (cx, cy, r, a0, a1, n) => { const o = []; for (let k = 0; k <= n; k++) { const a = lerp(a0, a1, k / n) * Math.PI / 180; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };

/* ───────── Aletheia: tres pisos, blanco con franjas amarillas, planta baja abierta y dos torres de escalera en medio cilindro ───────── */
export function aletheia(U, M, O) {
  const x0 = -593.4, x1 = -553.4, y0 = 2502, y1 = 2522.4, h = 3.25, zE = Z0 + 3 * h, S = pano([x0, y0], [x1, y0]), E = pano([x1, y0], [x1, y1]), N = pano([x1, y1], [x0, y1]), Wt = pano([x0, y1], [x0, y0]), xt = -573.7, CIN = .55;
  /* zócalo de tableta con dos gradas hacia la plazoleta */
  U.tapa('arci', rect(x0 - 1.5, y0 - 1.2, x1 + 1.5, y1 + 3.4), null, Z0 + .02, null, 2.4); for (const F of caras(rect(x0 - 1.5, y0 - 1.2, x1 + 1.5, y1 + 3.4))) U.rec('lad', F, 0, F.L, Z0 - .9, Z0 + .02, 0);
  for (let k = 0; k < 2; k++) U.caja([(x0 + x1) / 2, y1 + 3.6 + k * .32], Z0 - .5, x1 - x0 + 3, .34, .5 - .14 * (k + 1) + .02, [1, 0], 'sLad');
  for (const F of [S, N]) for (let f = 1; f < 3; f++) { const z = Z0 + f * h, st = F === N ? x1 - xt : xt - x0, tr = [];
    U.cajon('liso', F, 0, F.L, z - .1, z - .1 + CIN, 0, .14, K.ama);
    /* cada lado de la torre: tres vanos de ventana, dos de balcón hundido, junto a la torre */
    for (const [a, b, dir] of [[0, st - 2.3, 1], [st + 2.3, F.L, -1]]) { const w = (b - a) / 7, sb = dir > 0 ? [b - 3 * w, b] : [a, a + 3 * w], sv = dir > 0 ? [a, b - 3 * w] : [a + 3 * w, b]; tr.push(sb);
      U.piso(F, sv[0], sv[1], z, h, { si: 1.15, di: 2.65, paso: (sv[1] - sv[0]) / 4, mac: .28, hoja: 1.1 });
      /* balcón: fondo de vidriera a 1,6 m, laterales, piso, cielo y baranda */
      const [s0, s1] = sb, e = -1.6; U.vid('vit', F, s0, s1, z + .1, z + 2.7, e, 1.3); U.rec('liso', F, s0, s1, z + 2.7, z + h, e, K.bla); for (const s of [s0, s1, (s0 + s1) / 2]) U.cajon('liso', F, s - .14, s + .14, z, z + h, -1.6, 0, K.bla);
      const b1 = O.buf(M.liso); b1.quad(F.p(s0, 0, z + .1), F.p(s1, 0, z + .1), F.p(s1, e, z + .1), F.p(s0, e, z + .1), null, K.con); b1.quad(F.p(s0, e, z + h - .35), F.p(s1, e, z + h - .35), F.p(s1, 0, z + h - .35), F.p(s0, 0, z + h - .35), null, K.bla); U.rec('liso', F, s0, s1, z + h - .35, z + h, 0, K.bla); U.baranda(F, s0, s1, z + .42, -.05); } }
  for (const F of [E, Wt]) for (let f = 1; f < 3; f++) { const z = Z0 + f * h; U.cajon('liso', F, 0, F.L, z - .1, z - .1 + CIN, 0, .14, K.ama); U.rec('liso', F, 0, 7, z, z + h, 0, K.bla); U.piso(F, 7, 13.4, z, h, { si: 1.15, di: 2.65, paso: 3.2, mac: .28 }); U.rec('liso', F, 13.4, F.L, z, z + h, 0, K.bla); }
  U.tapa('liso', rect(x0, y0, x1, y1), null, Z0 + h - .1, K.bla);
  /* planta baja: columnas rojas de base verde y, detrás, cuerpos de ladrillo y vidriera */
  for (let i = 0; i <= 8; i++) for (const y of [y0 + .5, y1 - .5]) { const x = lerp(x0 + .5, x1 - .5, i / 8); if (Math.abs(x - xt) < 2) continue; const izq = x > xt; U.poste([x, y], Z0, .27, 1, izq ? 'sVer' : 'sBla', 12); U.poste([x, y], Z0 + 1, .27, h - 1.1, izq ? 'sRojo' : 'sBla', 12); }
  for (const P of [rect(x0 + 1.4, y0 + 3.2, xt - 3, y1 - 3.4), rect(xt + 7, y0 + 4, x1 - 6, y1 - 6)]) for (const F of caras(P)) U.piso(F, 0, F.L, Z0, h - .1, { si: .9, di: 2.6, k: 'lad', c: K.lad, paso: 4.2, mac: 1.1, v: 'vit' });
  /* torres de escalera */
  for (const [yy, sg] of [[y1, 1], [y0, -1]]) { const r = 2.35, cy = yy + sg * 3.4, P = sg > 0 ? [[xt + r, yy], ...arco(xt, cy, r, 0, 180, 14), [xt - r, yy]] : [[xt - r, yy], ...arco(xt, cy, r, 180, 360, 14), [xt + r, yy]], zt = zE + 1.15, zb = Z0 + 2.05;
    for (let k = 0; k < P.length - 1; k++) { const F = pano(P[k], P[k + 1]); if (F.L < .02) continue; for (let f = 0; f < 3; f++) { const z = f ? Z0 + (f + 1) * h - 1.15 + (f === 2 ? .35 : 0) : zb; U.cajon('liso', F, 0, F.L, z, z + .95, -.1, .1, K.ama); if (f < 2) U.vid('vit', F, 0, F.L, z + .95, Z0 + (f + 2) * h - 1.15 + (f === 1 ? .35 : 0), 0, .55); } }
    U.tapa('liso', P, null, zt - .35, K.con); U.tapa('liso', P, null, zb, K.neg); U.caja([xt, yy + sg * 2.2], Z0 - .3, 3.2, 3.6, 2.4, [1, 0], 'sNeg'); U.caja([xt, yy + sg * 4], Z0 - .5, 5, 4.6, .8, [1, 0], 'sLad'); }
  /* cubierta a dos aguas de fibrocemento con dos filas de tejas traslúcidas y alero vinotinto */
  const v = 1.25, yr = (y0 + y1) / 2, zr = zE + 2.6, za = zE + .12; for (const [ya, sg] of [[y0 - v, 1], [y1 + v, -1]]) { const p = sg > 0 ? [[x0 - v, ya, za], [x1 + v, ya, za], [x1 + v, yr, zr], [x0 - v, yr, zr]] : [[x1 + v, ya, za], [x0 - v, ya, za], [x0 - v, yr, zr], [x1 + v, yr, zr]]; U.faldon('tfib', p, 3.2);
    const F = pano(p[0], p[1]); U.cajon('liso', F, 0, F.L, za - .32, za + .02, -.25, .04, K.vino);
    for (const t of [.42, .72]) for (let i = 0; i < 17; i++) { const x = lerp(x0 + 1.5, x1 - 1.5, i / 16), y = lerp(ya, yr, t), y2 = lerp(ya, yr, t + .1), z = lerp(za, zr, t) + .05, z2 = lerp(za, zr, t + .1) + .05; O.buf(M.cris, false).quad([x - .45 * sg, y, z], [x + .45 * sg, y, z], [x + .45 * sg, y2, z2], [x - .45 * sg, y2, z2]); } }
  for (const [F, sg] of [[E, 1], [Wt, -1]]) { O.buf(M.liso).tri(F.p(0, 0, zE), F.p(F.L, 0, zE), F.p(F.L / 2, 0, zr - .15), [0, 0, 6, 0, 3, 1], K.bla); void sg; }
  U.tapa('liso', rect(x0 - v, y0 - v, x1 + v, y1 + v), null, zE + .02, K.hue);
}

/* ───────── Kabai y Dabar: ladrillo, tres pisos, cubierta partida y la vela azul que baja hasta la terraza curva del oriente ───────── */
export function velero(U, M, O, o) {
  const { x0, x1, y0, y1, yr, terr, tx } = o, h = 3.55, zE = Z0 + 3 * h + .55, S = pano([x0, y0], [x1, y0]), E = pano([x1, y0], [x1, y1]), N = pano([x1, y1], [x0, y1]), Wt = pano([x0, y1], [x0, y0]), zs = zE + 1.35, zn = zE + 2.9, za = zE + 3.15;
  const cota = y => (y < yr ? lerp(zE, zs, (y - y0) / (yr - y0)) : lerp(zn, zE, (y - yr) / (y1 - yr)));
  for (const F of [S, N]) { const n = Math.round(F.L / 5.4), w = F.L / n;
    for (let f = 0; f < 2; f++) { const z = Z0 + f * h; U.piso(F, 0, F.L, z, h, { si: f ? 1.05 : .55, di: 2.95, ka: 'lad', kd: 'liso', ca: K.lad, k: 'liso', c: K.con, cd: K.hue, paso: w, mac: .5, r: .35, v: 'vit', hoja: 1.35 }); U.cajon('liso', F, 0, F.L, z + h - .32, z + h, 0, .35, K.hue); }
    /* tercer piso: un módulo de ladrillo volado por vano, con su ventana blanca, entre columnas de concreto */
    const z = Z0 + 2 * h; for (let i = 0; i < n; i++) { const s = i * w; U.vid('vit', F, s, s + w, z, z + h, -.3, 1.4); U.cajon('liso', F, s - .25 + (i ? 0 : .25), s + .25, z, z + h, -.3, .05, K.con); const a = s + .55, b = s + w - .55, m = (a + b) / 2; U.cajon('lad', F, a, b, z, z + 1.05, -.3, .62, K.lad); U.cajon('lad', F, a, b, z + 2.6, z + h - .15, -.3, .62, K.lad); U.cajon('lad', F, a, m - .85, z + 1.05, z + 2.6, -.3, .62, K.lad); U.cajon('lad', F, m + .85, b, z + 1.05, z + 2.6, -.3, .62, K.lad); U.vid('vbl', F, m - .85, m + .85, z + 1.05, z + 2.6, .5, .85); }
    U.cajon('liso', F, -.3, F.L + .3, zE - .75, zE + .12, -.3, .95, K.bla); }
  /* testeros de ladrillo pálido, con el perfil de la cubierta */
  for (const F of [E, Wt]) { const q = 10, w = F.L / q; for (let i = 0; i < q; i++) { const y = s => (F === E ? y0 + s : y1 - s); U.rec('pal', F, i * w, (i + 1) * w, Z0 - .6, cota(clamp(y(i * w + .001), y0, y1)), 0, K.lad, cota(clamp(y((i + 1) * w - .001), y0, y1))); }
    for (let f = 1; f < 3; f++) U.cajon('liso', F, 0, F.L, Z0 + f * h - .3, Z0 + f * h, 0, .08, K.hue); if (F === Wt) for (let f = 0; f < 3; f++) { U.vid('ven', F, F.L * .42, F.L * .58, Z0 + f * h + .5, Z0 + f * h + 2.9, .03, .8); } else U.vid('vit', F, F.L * .35, F.L * .75, Z0 + h + .1, Z0 + h + 2.5, .03, 1.2); }
  U.cerco('lad', rect(x0, y0, x1, y1), Z0 - 1, Z0 + .02, K.lad, .03);
  /* faldones */
  U.faldon('tfib', [[x0 - .5, y0 - .9, zE - .02], [x1 + .5, y0 - .9, zE - .02], [x1 + .5, yr, zs], [x0 - .5, yr, zs]], 3.2); U.faldon('tfib', [[x1 + .5, y1 + .9, zE - .02], [x0 - .5, y1 + .9, zE - .02], [x0 - .5, yr, zn], [x1 + .5, yr, zn]], 3.2);
  /* la vela: muro azul claro sobre la cumbrera, con los lucernarios abajo, y su cola */
  const V = pano([x0 - .8, yr - .02], [x1 + .5, yr - .02]), Vn = pano([x1 + .5, yr + .3], [x0 - .8, yr + .3]); U.rec('liso', V, 0, V.L, zs - .3, za, 0, K.azul); U.rec('liso', Vn, 0, Vn.L, zn - .4, za, 0, K.azu2); O.buf(M.liso).quad(V.p(0, 0, za), V.p(V.L, 0, za), Vn.p(0, 0, za), Vn.p(Vn.L, 0, za), null, K.azul); { const F = pano([x0 - .8, yr + .3], [x0 - .8, yr - .02]); U.rec('liso', F, 0, F.L, zE + 1, za, 0, K.azul); }
  for (let s = 2; s < V.L - 2; s += 3) U.vid('vit', V, s, s + 1.7, zs + .02, zs + .72, .03, .85);
  { const n = 16, Lc = terr[0] - x1 - .5, zb = Z0 + h + 1.05, arr = t => zb + (za - zb) * Math.pow(1 - t, 1.45), aba = t => arr(t) - lerp(3.5, .35, Math.pow(t, .8)), b = O.buf(M.liso); for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, xa = x1 + .5 + Lc * t0, xb = x1 + .5 + Lc * t1, u0 = arr(t0), u1 = arr(t1), l0 = Math.min(aba(t0), u0 - .5), l1 = Math.min(aba(t1), u1 - .4); b.quad([xa, yr - .02, l0], [xb, yr - .02, l1], [xb, yr - .02, u1], [xa, yr - .02, u0], null, K.azul); b.quad([xb, yr + .3, l1], [xa, yr + .3, l0], [xa, yr + .3, u0], [xb, yr + .3, u1], null, K.azu2); b.quad([xa, yr - .02, u0], [xb, yr - .02, u1], [xb, yr + .3, u1], [xa, yr + .3, u0], null, K.azul); b.quad([xa, yr + .3, l0], [xb, yr + .3, l1], [xb, yr - .02, l1], [xa, yr - .02, l0], null, K.azu2); } }
  /* terraza curva: cuerpo de ladrillo de un piso, con antepecho */
  { const zt = Z0 + h, P = tx; for (const F of caras(P)) { if (dentro((F.a[0] + F.b[0]) / 2, (F.a[1] + F.b[1]) / 2, rect(x0, y0 - .3, x1 + .2, y1 + .3))) continue; if (F.L > 2.4) for (const e of [0, F.L - .2]) U.rec('lad', F, e, e + .2, Z0, zt - .3, 0, K.lad);
      if (F.L > 2.4) U.piso(F, .2, F.L - .2, Z0, h - .3, { si: .9, di: 2.6, k: 'lad', c: K.lad, paso: 2.6, mac: .7, v: 'vit' }); else U.rec('lad', F, 0, F.L, Z0 - .8, zt - .3, 0, K.lad); U.cajon('liso', F, 0, F.L, zt - .3, zt, -.1, .12, K.hue); U.cajon('lad', F, 0, F.L, zt, zt + 1.05, -.22, 0, K.lad); if (F.L > 2.4) U.rec('lad', F, 0, F.L, Z0 - .8, Z0, 0, K.lad); }
    U.tapa('arci', P, null, zt + .02, null, 2.4); }
  return { zE, za };
}

/* el salón oval, entre Kabai y Dabar: tambor de ladrillo; media cubierta es losa y la otra media, pérgola */
export function salonOval(U, M, O) {
  const c = [-556.2, 2442.2], r = 9.3, zt = 1293.2, P = arco(c[0], c[1], r, 0, 360, 40).slice(0, -1), CS = caras(P); for (const F of CS) { const oc = F.n[0] < -.05; if (!oc) { U.rec('lad', F, 0, F.L, Z0 - .6, zt, 0, K.lad); if (F.n[0] > -.05 && Math.abs(F.n[1]) < .9) for (const z of [Z0 + 1, Z0 + 4.6, Z0 + 8.2]) U.vid('ven', F, .35, F.L - .35, z, z + 1.5, .03, .7); } else { U.rec('lad', F, 0, F.L, Z0 - .6, Z0 + 3.4, 0, K.lad); for (const z of [Z0 + 3.4, Z0 + 7]) { U.cajon('liso', F, 0, F.L, z - .3, z, -.3, .1, K.hue); U.rec('lad', F, 0, F.L, z, z + 1, 0, K.lad); } } U.cajon('liso', F, 0, F.L, zt - .5, zt + .15, -.3, .1, K.con); }
  for (const z of [Z0 + 3.4, Z0 + 7]) U.tapa('liso', P, null, z - .02, K.con); U.tapa('tfib', P.filter(p => p[0] >= c[0] - .1), null, zt - .2);
  { const F = pano([c[0], c[1] + r], [c[0], c[1] - r]); U.rec('lad', F, 0, F.L, Z0, zt - .2, 0, K.lad); }
  for (let y = -r + .8; y < r - .4; y += 1.15) { const w = Math.sqrt(r * r - y * y); U.barra([c[0], c[1] + y, zt - .15], [c[0] - w, c[1] + y, zt - .15], .16, .4, 'sCon'); } for (let k = 0; k < 7; k++) { const a = (100 + k * 26.7) * Math.PI / 180; U.poste([c[0] + (r - .5) * Math.cos(a), c[1] + (r - .5) * Math.sin(a)], Z0, .22, zt - Z0 - .4, 'sCon', 10); }
  /* escalera cubierta que baja de Kabai */
  U.tapa('arci', rect(-562, 2450.6, -556, 2456.6), null, Z0 + 3.5, null, 2.4); for (let y = 2451.2; y < 2456; y += .95) U.barra([-562.2, y, zt - .8], [-555.8, y, zt - .8], .14, .3, 'sCon'); for (const x of [-561.8, -556.2]) { U.barra([x, 2450.8, zt - 1.1], [x, 2456.4, zt - 1.1], .2, .3, 'sCon'); U.poste([x, 2451.4], Z0, .16, zt - Z0 - 1.2, 'sCon', 8); }
}
/* centro de medios: el cuerpo en trapecio que une Dabar con la sala redonda de Buena Nueva */
export function medios(U, M, O) {
  const P = [[-556.3, 2420.4], [-541.1, 2406.2], [-529.1, 2406.1], [-526.8, 2412.7], [-534.8, 2420.6]], zt = 1287.3; for (const F of caras(P)) { if (F.L > 9) { U.piso(F, 0, F.L, Z0, 3, { si: .9, di: 2.5, k: 'lad', c: K.lad, paso: 3.4, mac: 1, v: 'ven' }); U.piso(F, 0, F.L, Z0 + 3, zt - Z0 - 3, { si: .95, di: 2.3, k: 'lad', c: K.lad, paso: 3.4, mac: 1, v: 'ven' }); } else U.rec('lad', F, 0, F.L, Z0 - .5, zt, 0, K.lad); U.cajon('liso', F, 0, F.L, zt, zt + .3, -.3, .12, K.con); U.rec('lad', F, 0, F.L, Z0 - .8, Z0, 0, K.lad); }
  U.tapa('tfib', P, null, zt + .1); const d = [.735, -.678], n = [.678, .735]; for (const [a, l] of [[2.6, 13], [5.2, 15], [9.6, 11]]) { const p = [-554.5 + n[0] * a + d[0] * 1.5, 2419 + n[1] * a * .2 + d[1] * 1.5]; const q = [p[0] + d[0] * l, p[1] + d[1] * l], w = .45; O.buf(M.cris, false).quad([p[0], p[1], zt + .2], [q[0], q[1], zt + .2], [q[0] + n[0] * w, q[1] + n[1] * w, zt + .2], [p[0] + n[0] * w, p[1] + n[1] * w, zt + .2]); }
}

/* ───────── Buena Nueva: la sala redonda, el cuerpo blanco, la vela que mira a la cancha y la terraza de octágonos ───────── */
export function buenaNueva(U, M, O, zc) {
  /* sala redonda */
  { const c = [-520.4, 2406.4], r = 8.8, zt = 1288.4, P = arco(c[0], c[1], r, 0, 360, 36).slice(0, -1); for (const F of caras(P)) { U.rec('lad', F, 0, F.L, Z0 - .8, zt, 0, K.lad); const a = Math.atan2(F.n[1], F.n[0]); if (Math.round((a + 7) / .3491) % 2 === 0) { U.vid('ven', F, .25, F.L - .25, Z0 + 1.6, Z0 + 3.1, .03, .7); U.vid('ven', F, .25, F.L - .25, Z0 + 4.4, Z0 + 5.6, .03, .7); } U.cajon('lad', F, 0, F.L, zt - .1, zt + .45, -.25, .1, K.lad); } U.tapa('tfib', P, null, zt + .1, col('#7d7b76')); }
  /* cuña del occidente, de lámina oscura */
  { const P = [[-530.3, 2390.4], [-520.8, 2387.2], [-520.8, 2399], [-524.8, 2398.2]]; for (const F of caras(P)) U.rec('lad', F, 0, F.L, Z0 - 1, 1289.6, 0, K.lad); U.tapa('tfib', P, null, 1289.6); }
  /* cuerpo blanco (la membrana clara) y clarestorio vinotinto */
  { const P = rect(-520.8, 2385.4, -508.8, 2402.6), zt = 1290.6; for (const F of caras(P)) { U.rec('liso', F, 0, F.L, Z0 - .8, zt - 2.4, 0, K.bla); U.piso(F, 0, F.L, zt - 2.4, 2.4, { si: .7, di: 1.8, c: K.vino, paso: 3, mac: .5, v: 'ven' }); } U.tapa('liso', corrido(P, .5), null, zt + .05, K.bla); }
  /* cuerpo del oriente: dos naves con la vela en medio */
  const x0 = -509, x1 = -488.9, yA = 2385.5, yB = 2406.6, ym = 2396, za = 1288.6; { const S = pano([x0, yA], [x1, yA]), N = pano([x1, yB], [x0, yB]), E1 = pano([x1, yA], [x1, ym]), E2 = pano([x1, ym], [x1, yB]);
    U.piso(N, 0, N.L, Z0, za - Z0, { si: 1.1, di: 2.8, k: 'lad', c: K.lad, paso: 4, mac: 1, v: 'ven' }); U.cajon('lad', N, 0, N.L, za - 1.1, za + .1, 0, .7, K.lad); U.rec('lad', S, 0, S.L, Z0 - .5, za, 0, K.lad); for (const F of [E1, E2]) { U.vid('vit', F, .3, F.L - .3, Z0 + .05, Z0 + 3, -.3, 1.2); U.rec('lad', F, 0, F.L, Z0 + 3, za + .1, .02, K.lad); U.cajon('liso', F, 0, .3, Z0 - .3, Z0 + 3, -.3, 0, K.con); U.cajon('liso', F, F.L - .3, F.L, Z0 - .3, Z0 + 3, -.3, 0, K.con); }
    U.faldon('tfib', [[x0, yA, za], [x1 + .4, yA, za], [x1 + .4, ym, za + 1.1], [x0, ym, za + 1.1]], 3.2); U.faldon('tfib', [[x1 + .4, yB + .7, za], [x0, yB + .7, za], [x0, ym, za + 2.2], [x1 + .4, ym, za + 2.2]], 3.2);
    { const V = pano([x0, ym - .02], [x1 + .4, ym - .02]), W2 = pano([x1 + .4, ym + .3], [x0, ym + .3]); U.rec('liso', V, 0, V.L, za + .9, za + 2.7, 0, K.vino); U.rec('liso', W2, 0, W2.L, za + 1.9, za + 2.7, 0, K.azu2); for (let s = 1; s < V.L - 1; s += 2.6) U.vid('ven', V, s, s + 1.6, za + 1.3, za + 2.3, .03, .8); for (let i = 0; i < 5; i++) { const x = x0 + 2.4 + i * 1.6; O.buf(M.cris, false).quad([x, 2399, za + 1.72], [x + .9, 2399, za + 1.72], [x + .9, 2401.4, za + 1.24], [x, 2401.4, za + 1.24]); }
      O.buf(M.lad).tri([x1, yA, za], [x1, ym, za], [x1, ym, za + 1.1], [0, 0, 4, 0, 4, 1], K.lad); O.buf(M.lad).tri([x1, ym, za], [x1, yB, za], [x1, ym, za + 2.2], [0, 0, 4, 0, 0, 1], K.lad); }
    /* cola de la vela sobre la terraza */
    const n = 14, Lc = 9.6, zt = za + 2.8, zb = zc + .3, b = O.buf(M.liso), arr = t => zb + (zt - zb) * Math.pow(1 - t, 1.4), aba = t => arr(t) - lerp(3.2, .4, Math.pow(t, .8)); for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, xa = x1 + .4 + Lc * t0, xb = x1 + .4 + Lc * t1, u0 = arr(t0), u1 = arr(t1), l0 = Math.min(aba(t0), u0 - .5), l1 = Math.min(aba(t1), u1 - .35); b.quad([xa, ym - .02, l0], [xb, ym - .02, l1], [xb, ym - .02, u1], [xa, ym - .02, u0], null, K.azul); b.quad([xb, ym + .3, l1], [xa, ym + .3, l0], [xa, ym + .3, u0], [xb, ym + .3, u1], null, K.azu2); b.quad([xa, ym - .02, u0], [xb, ym - .02, u1], [xb, ym + .3, u1], [xa, ym + .3, u0], null, K.azul); } }
  /* franja del sur: ladrillo bajo y, al oriente, el volumen blanco con la ventana cuadrada */
  { const P = [[-521, 2383], [-492.2, 2377.5], [-492, 2385.4], [-520.8, 2385.4]]; for (const F of caras(P)) U.piso(F, 0, F.L, Z0, 3.4, { si: 1, di: 2.5, k: 'lad', c: K.lad, paso: 4.6, mac: 2.2, v: 'ven' }); U.tapa('tfib', P, null, Z0 + 3.5); U.cerco('liso', P, Z0 + 3.35, Z0 + 3.65, K.con, .15); }
  { const P = rect(-492, 2378.8, -483, 2385.5), zt = 1290.2; for (const F of caras(P)) { U.rec('liso', F, 0, F.L, Z0 - .8, zt, 0, K.bla); if (F.n[0] > .9) { U.vid('vbl', F, F.L / 2 - 1, F.L / 2 + 1, Z0 + 4.6, Z0 + 6.6, .04, 1); U.vid('vit', F, 1, 3, Z0, Z0 + 2.4, .04, 1); } } U.tapa('liso', P, null, zt - .4, K.con); }
  /* terraza y toldo */
  U.tapa('oct', rect(-488.9, 2386, -480.9, 2401), null, zc + .09, null, 2); { const P = rect(-488.8, 2401.2, -482, 2407.6), z = zc + 3.2; const b = O.buf(M.liso), c = [(-488.8 - 482) / 2, 2404.4, z + 1.5]; for (let k = 0; k < 4; k++) { const p = P[k], q = P[(k + 1) % 4]; b.tri([p[0], p[1], z], [q[0], q[1], z], c, null, K.bla); U.poste(p, zc - .3, .06, 3.5, 'sBla', 6); } }
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) mesa(U, [-486.6 + i * 3.6, 2388 + j * 3.4], zc + .1, 'sBla');
}
export function mesa(U, p, z, m) { U.poste(p, z, .05, .72, 'sGris', 6); U.poste(p, z + .72, .5, .05, m, 12); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .6, q = [p[0] + Math.cos(a) * .85, p[1] + Math.sin(a) * .85]; U.poste(q, z, .2, .44, m, 8); } }

/* ───────── Humanitas: dos pisos blancos de ventana corrida, alero delgado, vano verde y ala magenta, alrededor del patio ───────── */
export function humanitas(U, M, O) {
  const P = vs(94, 103).slice(1).concat(vs(130, 153)).concat([[-545.4, 2525.4]]).filter((p, k, Q) => !k || Math.hypot(p[0] - Q[k - 1][0], p[1] - Q[k - 1][1]) > .3), hp = D.bloq['31453'].map(p => [p[0], p[1]]), h = 3.35, zt = Z0 + 2 * h; const VB = [-526.4, -519.4];
  for (const F of caras(P)) { const sur = F.n[1] < -.9 && F.L > 2, mag = sur && F.a[0] < -532, vano = sur && F.a[0] < VB[1] && F.b[0] > VB[0], c = mag ? K.mag : K.bla; U.rec('liso', F, 0, F.L, Z0 - .7, Z0, 0, K.con);
    if (F.L < 1.6) { U.rec('liso', F, 0, F.L, Z0, zt, 0, c); continue; }
    const pis = (s0, s1) => { if (s1 - s0 < .3) return; for (let f = 0; f < 2; f++) U.piso(F, s0, s1, Z0 + f * h, h, { si: 1.05, di: 2.45, c, paso: 6, mac: .16, cm: K.neg, hoja: 1.2 }); };
    if (vano) { const a = clamp(VB[0] - F.a[0], 0, F.L), b = clamp(VB[1] - F.a[0], 0, F.L); pis(0, a); pis(b, F.L); /* el vano de doble altura: costados verde manzana, paso arriba y el patio al fondo */
      const e = -2.8, B = O.buf(M.liso); if (a > 0) B.quad(F.p(a, 0, Z0), F.p(a, e, Z0), F.p(a, e, zt - .4), F.p(a, 0, zt - .4), null, K.lima); if (b < F.L) B.quad(F.p(b, e, Z0), F.p(b, 0, Z0), F.p(b, 0, zt - .4), F.p(b, e, zt - .4), null, K.lima); U.vid('vit', F, a, b, Z0, Z0 + 2.7, e, 1.2); U.rec('liso', F, a, b, Z0 + 2.7, zt, e, K.lima); U.cajon('liso', F, a, b, Z0 + h - .25, Z0 + h, e, -1, K.bla); U.baranda(F, a, b, Z0 + h, -1); U.rec('liso', F, a, b, zt - .4, zt, 0, K.bla); }
    else if (F.n[0] < -.9 && F.L > 12) { /* al occidente, el acceso bajo la marquesina, con la cruz */ U.piso(F, 0, F.L, Z0 + h, h, { si: 1.05, di: 2.45, c, paso: 6, mac: .16, cm: K.neg }); U.rec('liso', F, 0, 6, Z0, Z0 + h, 0, K.hue); U.vid('vit', F, 6, 12.5, Z0, Z0 + 2.8, -.3, 1.3); U.rec('liso', F, 6, 12.5, Z0 + 2.8, Z0 + h, 0, K.bla); U.rec('liso', F, 12.5, F.L, Z0, Z0 + h, 0, K.hue); U.cajon('liso', F, 14.6, 14.85, Z0 + .7, Z0 + 2.5, 0, .08, K.neg); U.cajon('liso', F, 14.1, 15.35, Z0 + 1.7, Z0 + 1.95, 0, .08, K.neg); }
    else pis(0, F.L); }
  /* patio: columnas, corredores de vidrio y el testero verde */
  const Hp = areaP(hp) > 0 ? hp : hp.slice().reverse(); for (const G of caras(Hp)) { const F = pano(G.b, G.a), e = -3; const v = F.L < 4; U.cajon('liso', F, 0, F.L, Z0 + h - .3, Z0 + h + 1, -.15, .05, K.bla); U.rec('liso', F, 0, F.L, zt - .5, zt + .1, 0, K.bla); U.rec('liso', F, 0, F.L, Z0, zt - .5, e, v ? K.lima : K.hue); if (!v) for (let f = 0; f < 2; f++) U.vid('vit', F, .4, F.L - .4, Z0 + f * h + (f ? 1 : .1), Z0 + f * h + 2.6, e + .04, 1.2); }
  for (const p of corrido(Hp, .6)) U.poste(p, Z0, .2, 2 * h, 'sCon', 10); U.tapa('arci', corrido(Hp, 0), null, Z0 + .04, null, 2.4); U.tapa('laja', corrido(Hp, 3.2), [Hp.slice().reverse()], Z0 + .03, null, 3); U.tapa('liso', corrido(Hp, 3.2), [Hp.slice().reverse()], Z0 + h - .3, K.bla);
  { const F = pano([-528, 2537], [-522, 2537]); for (const s of [0, 2.4, 4.8]) { const p = F.q(s, 0); U.poste(p, Z0, .55, .5, 'sBla', 12); } U.poste([-516.5, 2536.6], Z0, .06, 3.4, 'sNeg', 6); }
  /* cubierta: lámina clara de muy poca pendiente, con alero delgado gris oscuro */
  { const Q = corrido(P, .9), b = O.buf(M.tlam), dz = (x, y) => zt + .16 + Math.min(1, Math.min(...[0]) + .0) * 0 + Math.max(0, 1 - Math.abs(y - 2536.8) / 13) * .55; drape(b, Q, [Hp.slice().reverse()], 0, (x, y) => [x / 4, y / 4], 6, dz); for (const F of caras(Q)) U.cajon('liso', F, 0, F.L, zt - .06, zt + .2, -.3, 0, K.osc); U.tapa('liso', Q, [Hp.slice().reverse()], zt - .02, K.hue); }
  /* marquesina blanca que cierra la plazoleta por el oriente y sigue hasta Aletheia */
  { const Q = [[-554.4, 2545.2], [-554.2, 2517.2], [-544.9, 2517.4], [-545.3, 2545.4]], z = 1285.2; U.tapa('liso', Q, null, z - .35, K.bla); U.tapa('tlam', Q, null, z + .06, K.hue); for (const F of caras(Q)) U.cajon('liso', F, 0, F.L, z - .42, z + .12, -.1, 0, K.bla); for (const y of [2519, 2526, 2533, 2540, 2544.4]) for (const x of [-553.4, -546]) U.poste([x, y], Z0 - .3, .16, z - Z0, 'sBla', 10); U.tapa('arci', Q, null, Z0 + .02, null, 2.4); }
}
/* corredor de guadua y bloque de posgrados, con sus dos alas de cubierta en caída */
export function posgrado(U, M, O) {
  { const x0 = -525.2, x1 = -520.4, y0 = 2549.4, y1 = 2560, z = 1284.7; U.tapa('laja', rect(x0, y0, x1, y1), null, Z0 + .02, null, 3); const b = O.buf(M.tcafe); b.quad([x0 - .7, y0, z], [x0 - .7, y1, z], [(x0 + x1) / 2, y1, z + .9], [(x0 + x1) / 2, y0, z + .9], [0, 0, 3, 0, 3, 1, 0, 1]); b.quad([x1 + .7, y1, z], [x1 + .7, y0, z], [(x0 + x1) / 2, y0, z + .9], [(x0 + x1) / 2, y1, z + .9], [0, 0, 3, 0, 3, 1, 0, 1]); for (const x of [x0 + .2, x1 - .2]) { for (let y = y0 + 1; y < y1; y += 2.9) { for (const [dx, dy] of [[0, 0], [.13, .08], [0, .16]]) U.poste([x + dx, y + dy], Z0, .055, z - Z0 + .1, 'sGuad', 7); U.barra([x, y, z - .7], [x, y + .7, z], .09, .09, 'sGuad'); } U.barra([x, y0, z + .05], [x, y1, z + .05], .12, .12, 'sGuad'); U.caja([x, (y0 + y1) / 2], Z0, .45, y1 - y0 - 2.4, .45, [1, 0], 'sLad'); } for (let y = y0 + .6; y < y1; y += 1.4) U.barra([x0 - .3, y, z + .1], [x1 + .3, y, z + .1], .09, .09, 'sGuad'); }
  const P = vs(105, 128), xm = -523, zc = 1291.6, cota = x => (Math.abs(x - xm) < 3.4 ? zc : lerp(zc, 1287, clamp((Math.abs(x - xm) - 3.4) / 11.2, 0, 1)));
  for (const F of caras(P)) { const za = cota(F.a[0]), zb = cota(F.b[0]); if (F.L < 2.8) { U.rec('liso', F, 0, F.L, Z0 - .7, za, 0, K.bla, zb); continue; } U.rec('liso', F, 0, F.L, Z0 - .7, Z0, 0, K.con); const n = Math.max(1, Math.round(F.L / 2.2)); for (let i = 0; i < n; i++) { const s0 = F.L * i / n, s1 = F.L * (i + 1) / n, t0 = lerp(za, zb, i / n), t1 = lerp(za, zb, (i + 1) / n), m = Math.min(t0, t1); let z = Z0; while (z + 3.1 < m + .2) { U.piso(F, s0, s1, z, 3, { si: 1, di: 2.4, paso: s1 - s0, mac: .14, cm: K.neg, hoja: 1.1 }); z += 3; } U.rec('liso', F, s0, s1, z, t0, 0, K.bla, t1); } }
  const b = O.buf(M.tlam), Q = corrido(P, .8), corta = (Q, s, sg) => { const out = []; for (let k = 0; k < Q.length; k++) { const a = Q[k], c = Q[(k + 1) % Q.length], da = (a[0] - s) * sg, dc = (c[0] - s) * sg; if (da >= 0) out.push(a); if (da * dc < 0) { const t = da / (da - dc); out.push([lerp(a[0], c[0], t), lerp(a[1], c[1], t)]); } } return out; };
  const alas = [corta(Q, xm - 3.4, -1), corta(Q, xm + 3.4, 1)]; for (const A of alas) { drape(b, A, [], .15, (x, y) => [x / 4, y / 4], 5, x => cota(x)); drape(O.buf(M.liso), A, [], -.05, (x, y) => [x / 4, y / 4], 8, x => cota(x)); } U.tapa('tfib', corta(corta(Q, xm - 3.4, 1), xm + 3.4, -1), null, zc - .3, K.gris); for (const F of caras(Q)) { const za = cota(F.a[0]), zb = cota(F.b[0]); O.buf(M.liso).quad(F.p(0, .02, za - .2), F.p(F.L, .02, zb - .2), F.p(F.L, .02, zb + .2), F.p(0, .02, za + .2), null, K.osc); }
}

/* ───────── Biblioteca: ladrillo, el muro curvo de bloque de vidrio, la losa ciega con la cruz y el pórtico en cuña ───────── */
export function biblioteca(U, M, O) {
  const L = D.bloq['30082'].map(p => [p[0], p[1]]), P = [[-591.6, 2527], [-591.6, 2549.5], [-618.3, 2549.5], [-619, 2546.8], [-618, 2543.9]].concat(L.slice(8, 16).reverse(), [[-639.6, 2518.9], [-606.7, 2519.3], [-606.8, 2526.8]]), zt = 1292.3, h = 3.6, curva = F => F.a[0] < -619.5 && F.a[1] > 2528 && F.b[1] > 2528;
  for (const F of caras(P)) { U.rec('lad', F, 0, F.L, Z0 - .8, Z0, 0, K.lad);
    if (curva(F)) { /* muro curvo de bloques blancos con ventanas entre franjas */ U.rec('lad', F, 0, F.L, Z0, Z0 + 1.1, 0, K.lad); U.rec('blv', F, 0, F.L, Z0 + 1.1, Z0 + 3.2, 0, K.bla); U.vid('vbl', F, 0, F.L, Z0 + 3.2, Z0 + 4.9, .02, 1.2); U.rec('blv', F, 0, F.L, Z0 + 4.9, Z0 + 7.4, 0, K.bla); U.vid('vbl', F, 0, F.L, Z0 + 7.4, Z0 + 9, .02, 1.2); U.rec('blv', F, 0, F.L, Z0 + 9, 1293.8, 0, K.bla); for (const z of [Z0 + 1.1, Z0 + 5, Z0 + 9]) U.cajon('liso', F, 0, F.L, z - .12, z + .12, 0, .16, K.bla); U.cajon('lad', F, 0, F.L, 1293, 1294, -.3, .12, K.lad); continue; }
    if (F.n[0] > .9 && F.L > 15) { /* frente a la plazoleta: vidriera abajo y la gran losa blanca con la cruz, volada */ U.rec('lad', F, 0, 5.5, Z0, zt + .8, 0, K.lad); U.rec('lad', F, 16.5, F.L, Z0, zt + .8, 0, K.lad); U.vid('vit', F, 5.5, 16.5, Z0, Z0 + 3.1, -.5, 1.4); U.rec('lad', F, 5.5, 16.5, Z0 + 3.1, zt + .8, 0, K.lad); U.cajon('liso', F, 3.4, 18.6, Z0 + 3.4, Z0 + 8.6, 0, 1.7, K.bla); U.cajon('liso', F, 13.3, 13.75, Z0 + 4.3, Z0 + 7.7, 1.7, 1.86, K.neg); U.cajon('liso', F, 12.2, 14.85, Z0 + 6.2, Z0 + 6.65, 1.7, 1.86, K.neg); continue; }
    if (F.L < 7) { U.rec('lad', F, 0, F.L, Z0, zt + .8, 0, K.lad); continue; }
    const top = F.n[1] < -.9 || F.n[0] < 0 ? zt + 1.2 : zt + .8; for (let f = 0; f < 2; f++) U.piso(F, 0, F.L, Z0 + f * (h + .9), h + .9, { si: 1.3, di: 3.4, k: 'lad', c: K.lad, paso: 5.2, mac: 1.3, v: 'ven' }); U.rec('lad', F, 0, F.L, Z0 + 2 * (h + .9), top, 0, K.lad); }
  U.tapa('liso', P, null, zt, K.bla); for (const F of caras(P)) U.cajon('liso', F, 0, F.L, (curva(F) ? 1294 : zt + .8), (curva(F) ? 1294 : zt + .8) + .18, -.35, .08, K.bla);
  /* tambor de la cubierta: anillo gris y linterna de vidrio */
  { const c = [-617.8, 2531.8]; const m = (r0, r1, z, hh, mt) => cyl(O.parts, c, z, r0, r1, hh, M[mt], 36); m(6.7, 6.5, zt, .9, 'sGris'); m(6.2, 3.4, zt + .9, .55, 'sBla'); m(3.1, 3.1, zt + 1.4, 1.5, 'cris'); for (let k = 0; k < 14; k++) { const a = k * Math.PI / 7; U.poste([c[0] + 3.13 * Math.cos(a), c[1] + 3.13 * Math.sin(a)], zt + 1.4, .07, 1.5, 'sBla', 5); } m(3.5, 3.4, zt + 2.9, .3, 'sBla'); m(3.3, .4, zt + 3.2, .7, 'sGris'); }
  /* pórtico del noroccidente: el brazo de ladrillo y blanco, hueco, y la cubierta triangular sobre la vidriera inclinada */
  { const a = [-618.4, 2549.6], b = [-618.4, 2571.5], z1 = 1293.6, z0 = 1289.6, W1 = pano(b, a), W2 = pano([a[0] + 2.6, a[1]], [b[0] + 2.6, b[1]]); for (const F of [W1, W2]) { U.rec('lad', F, 0, F.L, z0 + 2.7, z1, 0, K.lad); U.rec('liso', F, 0, F.L, z0, z0 + 1.1, 0, K.bla); for (let i = 0; i <= 5; i++) { const s = F.L * i / 5; U.cajon('liso', F, clamp(s - .3, 0, F.L), clamp(s + .3, 0, F.L), z0 + 1.1, z0 + 2.7, -.3, 0, K.bla); } }
    const T = rect(a[0], a[1], a[0] + 2.6, b[1]); U.tapa('liso', T, null, z1, K.bla); U.tapa('liso', T, null, z0, K.bla); { const F = pano([b[0] + 2.6, b[1]], b); U.rec('lad', F, 0, F.L, Z0 - .8, z1, 0, K.lad); const G = pano([b[0], b[1] - 1.6], [b[0] + 2.6, b[1] - 1.6]); U.rec('lad', G, 0, G.L, Z0 - .8, z0, 0, K.lad); for (const sx of [0, 2.6]) { const H2 = sx ? pano([b[0] + 2.6, b[1] - 1.6], [b[0] + 2.6, b[1]]) : pano(b, [b[0], b[1] - 1.6]); U.rec('lad', H2, 0, H2.L, Z0 - .8, z0, 0, K.lad); } }
    const p = [-615.8, 2566.5], q = [-598.5, 2549.6], F = pano(q, p), zc = 1293; U.tapa('liso', [[-615.8, 2549.6], q, p], null, zc, K.bla); U.tapa('liso', [[-615.8, 2549.6], q, p], null, zc - .4, K.hue); U.cajon('lad', F, 0, F.L, zc - 1.5, zc + .1, -.2, .1, K.lad); U.cajon('liso', F, 0, F.L, Z0 + 3.6, Z0 + 4.2, -.2, .1, K.bla); U.vid('vit', F, 0, F.L, Z0 + 4.2, zc - 1.5, -.05, 1.5); U.vid('vit', F, F.L * .1, F.L * .5, Z0, Z0 + 3.6, -.05, 1.3); for (const t of [.02, .3, .55, .78, .98]) U.poste(F.q(F.L * t, -.1), Z0 - .4, .24, zc - Z0, 'sCon', 10);
    U.tapa('arci', [[-618.4, 2549.6], q, p, [-615.8, 2571.5], [-618.4, 2571.5]], null, Z0 + .02, null, 2.4); }
}
