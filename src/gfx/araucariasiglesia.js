/* Basílica menor de Nuestra Señora de las Victorias (Santa Rosa de Cabal), en el costado sur del Parque de las Araucarias.
   Lo que se sabe: la parroquia es de 1844; el templo actual, neorrománico, se levantó entre 1875 y 1908; el reloj llegó de
   Múnich en 1911 y el altar mayor de París en 1926; tiene 24 vitrales y mucha madera dentro; es basílica menor desde 2004.
   Lo que se ve en la foto aérea de Esri (zoom 19): frente de unos 28 m con dos torres cuadradas de aguja apuntada, de
   color teja, y un hastial entre ellas; muros blancos; una sola cubierta gris, de unos 27 × 50 m, con quiebres a lo largo
   (nave central y dos laterales); y una tercera torre, más baja, con su aguja, hacia el fondo. Las sombras de las torres
   del frente (unos 13 m con el sol a ~70°) dan del orden de 38 m de alto.
   Estimado: todo el alzado —alturas de aleros, cumbrera, cuerpos de las torres y agujas (±3 m), número y forma de vanos,
   portadas, rosetón, arquillos lombardos, lugar del reloj (aquí, en el hastial)— y la posición de la torre del fondo, que
   va sobre el presbiterio. La planta se toma de la foto con ±2 m. Las fachadas son dibujos sencillos, no copias. */
import * as THREE from 'three';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';

/* en el marco del parque: u0-u1 el frente, uc el eje, vf el plano de la fachada, v1 el fondo */
export const IGLESIA = { u0: 23.5, u1: 51.5, uc: 37.5, vf: -6.6, v1: -62 };
const TW = 7.6, NC = 6.4, AL = 13.2, VB = -57, HPOD = 1.05, HA = 9.5, HL = 12.1, HN = 14.5, HR = 19, HE = 15.5, HG = 20.5, HT = 23, HB = 29, HS = 39.5;
const MURO = '#f2ede1', MOLD = '#d3ccbc', PIEDRA = '#b5afa1', MADERA = '#5b3b24', TEJA = '#a8563c';
const rnd = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const hexa = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

/* lámina con los paños pintados (en metros, y hacia arriba) y su mapa de luz: vitrales encendidos y el reloj */
function lamina() {
  const N = 2048, H = 1024, K = 40, cd = document.createElement('canvas'), ce = document.createElement('canvas'); cd.width = N; cd.height = H; ce.width = N / 2; ce.height = H / 2;
  const xd = cd.getContext('2d'), xe = ce.getContext('2d'), reg = {}; xe.fillStyle = '#000'; xe.fillRect(0, 0, N / 2, H / 2); xd.fillStyle = MURO; xd.fillRect(0, 0, N, H); let x = 0;
  const pon = (nombre, wm, hm, pinta) => { const w = Math.round(wm * K), h = Math.round(hm * K);
    for (const [c, s, emi] of [[xd, 1, false], [xe, .5, true]]) { const R = rnd(nombre.length * 131 + 7), t = { emi, R, p: col => (emi ? hexa(parseInt(col.slice(1, 3), 16) * .1, parseInt(col.slice(3, 5), 16) * .09, parseInt(col.slice(5, 7), 16) * .07) : col), v: (dia, noche) => (emi ? noche : dia) };
      c.save(); c.setTransform(s, 0, 0, s, 0, 0); c.beginPath(); c.rect(x, 0, w, h); c.clip(); c.setTransform(s * K, 0, 0, -s * K, s * x, s * h); pinta(c, t, wm, hm); c.restore(); }
    reg[nombre] = [(x + .6) / N, 1 - (h - .6) / H, (x + w - .6) / N, 1 - .6 / H, wm, hm]; x += w + 4; };
  const F = (c, x0, y0, w, h, col) => { c.fillStyle = col; c.fillRect(x0, y0, w, h); };
  const muro = (c, t, w, h) => { F(c, 0, 0, w, h, t.p(MURO)); if (!t.emi) { for (let k = 0; k < w * h * 5; k++) { c.fillStyle = t.R() < .5 ? 'rgba(120,112,92,.05)' : 'rgba(255,255,255,.07)'; c.fillRect(t.R() * w, t.R() * h, .1 + t.R() * .4, .2 + t.R() * .9); } c.fillStyle = 'rgba(90,84,70,.1)'; c.fillRect(0, .9, w, .5); } F(c, 0, 0, w, .9, t.p(PIEDRA)); if (!t.emi) F(c, 0, .86, w, .05, 'rgba(0,0,0,.2)'); };
  /* vano de medio punto de ancho w, con el arranque del arco en y1 */
  const arco = (c, cx, y0, w, y1) => { c.beginPath(); c.moveTo(cx - w / 2, y0); c.lineTo(cx - w / 2, y1); c.arc(cx, y1, w / 2, Math.PI, 0, true); c.lineTo(cx + w / 2, y0); c.closePath(); };
  const vitral = (c, t, traza, bb) => { c.save(); traza(); c.clip(); F(c, bb[0], bb[1], bb[2], bb[3], t.v('#27303a', '#ffc875')); const D = ['#36527e', '#6c303b', '#35604a', '#7b6b31', '#2c3440'], Nn = ['#4a8cff', '#ff5546', '#3acd78', '#ffd940', '#fff3d6'], q = Math.max(.14, Math.sqrt(bb[2] * bb[3]) / 8);
    for (let k = 0; k < Math.max(8, bb[2] * bb[3] * 5); k++) { const i = (t.R() * 5) | 0; c.globalAlpha = .75; c.fillStyle = t.emi ? Nn[i] : D[i]; c.fillRect(bb[0] + t.R() * bb[2], bb[1] + t.R() * bb[3], q * (.6 + t.R()), q * (.6 + t.R())); } c.globalAlpha = 1; c.restore(); };
  const ventana = (c, t, cx, y0, w, y1, m) => { arco(c, cx, y0 - m * .6, w + 2 * m, y1); c.fillStyle = t.p(MOLD); c.fill(); if (!t.emi) { c.strokeStyle = 'rgba(70,64,50,.35)'; c.lineWidth = .04; c.stroke(); } vitral(c, t, () => arco(c, cx, y0, w, y1), [cx - w / 2, y0, w, y1 - y0 + w / 2]); if (!t.emi) { F(c, cx - .03, y0, .06, y1 - y0 + w / 2, MOLD); F(c, cx - w / 2, y1 - .03, w, .06, MOLD); } };
  const cornisa = (c, t, w, y, paso) => { F(c, 0, y, w, .42, t.p(MOLD)); if (t.emi) return; F(c, 0, y - .04, w, .05, 'rgba(0,0,0,.28)'); F(c, 0, y + .3, w, .04, 'rgba(255,255,255,.35)');
    /* arquillos lombardos colgados de la cornisa */
    const n = Math.max(2, Math.round(w / (paso || .62))), a = w / n; c.fillStyle = MOLD; c.fillRect(0, y - .62, w, .62); c.fillStyle = MURO; for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(i * a + a * .14, y - .62); c.lineTo(i * a + a * .14, y - .3); c.arc(i * a + a / 2, y - .3, a * .36, Math.PI, 0, true); c.lineTo(i * a + a * .86, y - .62); c.closePath(); c.fill(); } F(c, 0, y - .66, w, .04, 'rgba(0,0,0,.14)'); };
  const pilastra = (c, t, x0, w, h) => { F(c, x0, 0, w, h, t.p(MOLD)); if (!t.emi) { F(c, x0, 0, .04, h, 'rgba(0,0,0,.16)'); F(c, x0 + w - .04, 0, .04, h, 'rgba(0,0,0,.16)'); F(c, x0, 0, w, .9, PIEDRA); } };
  const porton = (c, t, cx, w, y1, m) => { arco(c, cx, 0, w + 2 * m, y1); c.fillStyle = t.p(MOLD); c.fill(); arco(c, cx, 0, w + m, y1); c.fillStyle = t.p('#e6dfcf'); c.fill(); arco(c, cx, 0, w, y1); c.fillStyle = t.p(MADERA); c.fill();
    if (t.emi) return; c.save(); arco(c, cx, 0, w, y1); c.clip(); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(cx - .03, 0, .06, y1); c.fillRect(cx - w / 2, y1 - .05, w, .1); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { c.strokeStyle = 'rgba(25,14,6,.55)'; c.lineWidth = .05; c.strokeRect(cx + (s < 0 ? -w / 2 + .15 : .15), .3 + j * (y1 - .4) / 3, w / 2 - .3, (y1 - .4) / 3 - .2); }
    c.strokeStyle = 'rgba(240,220,170,.5)'; c.lineWidth = .05; for (let k = 1; k < 6; k++) { const a = k / 6 * Math.PI; c.beginPath(); c.moveTo(cx, y1); c.lineTo(cx + Math.cos(a) * w / 2, y1 + Math.sin(a) * w / 2); c.stroke(); } c.restore(); };
  const disco = (c, cx, cy, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); };

  /* el frente entre las torres: portada, rosetón y, en el hastial, el reloj */
  pon('frente', 2 * NC, 21, (c, t, w, h) => { muro(c, t, w, h); pilastra(c, t, 0, .5, HE); pilastra(c, t, w - .5, .5, HE); porton(c, t, w / 2, 3.5, 4.3, .5);
    for (const cx of [1.9, w - 1.9]) ventana(c, t, cx, 2.3, 1.05, 4.6, .18);
    cornisa(c, t, w, 7.7); disco(c, w / 2, 11.5, 2.3, t.p(MOLD)); vitral(c, t, () => { c.beginPath(); c.arc(w / 2, 11.5, 1.95, 0, 7); }, [w / 2 - 1.95, 9.55, 3.9, 3.9]);
    if (!t.emi) { c.strokeStyle = MOLD; c.lineWidth = .1; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * .45, 11.5 + Math.sin(a) * .45); c.lineTo(w / 2 + Math.cos(a) * 1.95, 11.5 + Math.sin(a) * 1.95); c.stroke(); } c.beginPath(); c.arc(w / 2, 11.5, .45, 0, 7); c.stroke(); c.beginPath(); c.arc(w / 2, 11.5, 1.25, 0, 7); c.stroke(); }
    for (const cx of [2.2, w - 2.2]) ventana(c, t, cx, 9.6, .9, 11.6, .16);
    cornisa(c, t, w, HE - .42);
    /* el reloj: esfera blanca de 1,9 m, aro oscuro y las agujas a las diez y diez */
    disco(c, w / 2, 17.35, 1.15, t.p(MOLD)); disco(c, w / 2, 17.35, .95, t.v('#f6f3e8', '#fff0c8')); c.strokeStyle = t.v('#2a2824', '#3a3020'); c.lineWidth = .07; c.beginPath(); c.arc(w / 2, 17.35, .95, 0, 7); c.stroke();
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; c.lineWidth = k % 3 ? .04 : .08; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * .74, 17.35 + Math.sin(a) * .74); c.lineTo(w / 2 + Math.cos(a) * .88, 17.35 + Math.sin(a) * .88); c.stroke(); }
    c.lineWidth = .08; c.beginPath(); c.moveTo(w / 2, 17.35); c.lineTo(w / 2 - .42, 17.6); c.stroke(); c.lineWidth = .05; c.beginPath(); c.moveTo(w / 2, 17.35); c.lineTo(w / 2 + .62, 17.72); c.stroke(); });
  /* la cara de frente de cada torre (con su puerta) y las otras tres */
  const torre = puerta => (c, t, w, h) => { muro(c, t, w, h); pilastra(c, t, 0, .6, h); pilastra(c, t, w - .6, .6, h);
    if (puerta) { porton(c, t, w / 2, 2.2, 3.1, .35); disco(c, w / 2, 6.15, .62, t.p(MOLD)); vitral(c, t, () => { c.beginPath(); c.arc(w / 2, 6.15, .45, 0, 7); }, [w / 2 - .45, 5.7, .9, .9]); } else ventana(c, t, w / 2, 2.6, 1.1, 5.2, .2);
    cornisa(c, t, w, 7.7); for (const cx of [w / 2 - .95, w / 2 + .95]) ventana(c, t, cx, 9.9, .95, 12.4, .17); cornisa(c, t, w, HE - .42); for (const cx of [w / 2 - .95, w / 2 + .95]) ventana(c, t, cx, 17, .95, 19.8, .17); cornisa(c, t, w, h - .42); };
  pon('torre', TW, HT, torre(true)); pon('torreL', TW, HT, torre(false));
  /* la cara del campanario: vano de medio punto con persianas de madera */
  pon('camp', 3.15, HB - HT, (c, t, w, h) => { F(c, 0, 0, w, h, t.p(MURO)); F(c, 0, 0, .22, h, t.p(MOLD)); F(c, w - .22, 0, .22, h, t.p(MOLD)); arco(c, w / 2, .75, 1.75, 3.5); c.fillStyle = t.p(MOLD); c.fill(); c.save(); arco(c, w / 2, .9, 1.45, 3.5); c.clip(); F(c, 0, 0, w, h, t.v('#33291f', '#6a4a22')); if (!t.emi) { c.fillStyle = '#6b5236'; for (let y = 1; y < 4.4; y += .26) c.fillRect(0, y, w, .13); } c.restore(); F(c, 0, 0, w, .3, t.p(MOLD)); cornisa(c, t, w, h - .42, .52); });
  /* un tramo del muro de las naves laterales y otro del claristorio */
  pon('nave', 5.35, HA, (c, t, w, h) => { muro(c, t, w, h); pilastra(c, t, 0, .5, h); ventana(c, t, w / 2 + .25, 3.1, 1.9, 6.1, .22); cornisa(c, t, w, h - .42); });
  pon('clar', 5.35, HN - HL, (c, t, w, h) => { F(c, 0, 0, w, h, t.p(MURO)); F(c, 0, 0, .5, h, t.p(MOLD)); disco(c, w / 2 + .25, .95, .72, t.p(MOLD)); vitral(c, t, () => { c.beginPath(); c.arc(w / 2 + .25, .95, .55, 0, 7); }, [w / 2 - .3, .4, 1.1, 1.1]); F(c, 0, h - .3, w, .3, t.p(MOLD)); });
  pon('liso', 3, 3, (c, t, w, h) => { F(c, 0, 0, w, h, t.p(MURO)); if (!t.emi) for (let k = 0; k < 50; k++) { c.fillStyle = t.R() < .5 ? 'rgba(120,112,92,.05)' : 'rgba(255,255,255,.07)'; c.fillRect(t.R() * w, t.R() * h, .1 + t.R() * .4, .2 + t.R() * .9); } });
  const map = new THREE.CanvasTexture(cd), emi = new THREE.CanvasTexture(ce); map.colorSpace = emi.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return { map, emi, reg };
}

export function basilica(O, Om, E) {
  const { Q, P3, zq, DA, std, LUCES } = E, I = IGLESIA, uc = I.uc, L = lamina(), R = L.reg;
  const mI = new THREE.MeshStandardMaterial({ map: L.map, emissive: 0xffffff, emissiveMap: L.emi, emissiveIntensity: 0, roughness: .9, metalness: 0, side: THREE.DoubleSide }); mI.userData.night = .95; TRK.nightMats = (TRK.nightMats || []).concat([mI]);
  const mMold = std(0xd3ccbc, { roughness: .9 }), mPie = std(0xb5afa1, { roughness: .95 }), mHierro = std(0x24272a, { roughness: .5, metalness: .5 }), mTecho = O.T.gris;
  const mAguja = new THREE.MeshStandardMaterial({ map: (() => { const t = tex(128, 128, (c, w, h) => { const Rr = rnd(60); c.fillStyle = TEJA; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { c.fillStyle = ['#b05c40', '#9c4e36', '#b8654a', '#a2553c'][(Rr() * 4) | 0]; c.beginPath(); c.arc((i + (j & 1) * .5) * 16 + 8, j * 16, 8.4, 0, Math.PI); c.fill(); } c.fillStyle = 'rgba(50,20,12,.25)'; for (let j = 0; j < 8; j++) c.fillRect(0, j * 16, w, 1.5); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })(), roughness: .8, metalness: .1, side: THREE.DoubleSide });
  const B = O.buf(mI), BT = O.buf(mTecho), BA = O.buf(mAguja), BM = O.buf(mMold), BP = O.buf(mPie), g = O.parts;
  const zs = zq(uc, I.vf), ZF = zs + DA + HPOD, p3 = (u, v, h) => P3(u, v, ZF + h), dU = [E.Q(1, 0)[0] - E.Q(0, 0)[0], E.Q(1, 0)[1] - E.Q(0, 0)[1]];
  IGLESIA.zf = ZF;
  /* paño a → b (lo de fuera, a la derecha de la marcha) entre las alturas h0 y h1, con la parte f = [u0, v0, u1, v1] de su calca */
  const pano = (k, a, b, h0, h1, f) => { const r = R[k], F = f || [0, 0, 1, 1], u0 = r[0] + (r[2] - r[0]) * F[0], u1 = r[0] + (r[2] - r[0]) * F[2], v0 = r[1] + (r[3] - r[1]) * F[1], v1 = r[1] + (r[3] - r[1]) * F[3]; B.quad(p3(a[0], a[1], h0), p3(b[0], b[1], h0), p3(b[0], b[1], h1), p3(a[0], a[1], h1), [u0, v0, u1, v0, u1, v1, u0, v1]); };
  const liso = (a, b, h0, h1) => pano('liso', a, b, h0, h1);
  const zocalo = (a, b) => { const pa = Q(a[0], a[1]), pb = Q(b[0], b[1]); BP.quad([pa[0], pa[1], zq(a[0], a[1]) - .6], [pb[0], pb[1], zq(b[0], b[1]) - .6], [pb[0], pb[1], ZF], [pa[0], pa[1], ZF]); };
  const anillo = (P, f) => { for (let k = 0; k < P.length; k++) f(P[k], P[(k + 1) % P.length], k); };
  const caja4 = (ua, va, ub, vb) => [[ua, va], [ub, va], [ub, vb], [ua, vb]];

  /* 1. el atrio: podio y seis gradas a todo lo ancho del frente */
  { const w = I.u1 - I.u0 + 1.2, c = (v0, v1) => Q(uc, (v0 + v1) / 2); for (let k = 0; k < 6; k++) { const v1 = I.vf + .2 + .4 * (k + 1), top = ZF - HPOD / 6 * k, bot = k === 5 ? zq(uc, v1) - .5 : top - HPOD / 6 - .02; box(g, c(I.vf - 1.2, v1), bot, w, v1 - I.vf + 1.2, top - bot, dU, mPie); }
    /* pasamanos de hierro en el eje y dos faroles en el atrio */
    for (const u of [uc - 3.2, uc + 3.2]) { const a = Q(u, I.vf + .5), b = Q(u, I.vf + 2.55); beam(g, [a[0], a[1], ZF + .85], [b[0], b[1], ZF - HPOD + 1.05], .05, .05, mHierro, false); cyl(g, a, ZF, .03, .03, .85, mHierro, 5, false); cyl(g, b, ZF - HPOD + .15, .03, .03, .9, mHierro, 5, false); } }

  /* 2. las dos torres: fuste cuadrado en tres cuerpos, campanario ochavado y aguja de escamas */
  const R8 = 3.55 / Math.cos(Math.PI / 8), oct = (cu, cv, r, h) => { const P = []; for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; P.push([cu + Math.cos(a) * r, cv + Math.sin(a) * r]); } return P; };
  const aguja = (cu, cv, r, h0, h1) => { const P = oct(cu, cv, r); anillo(P, (a, b) => BA.tri(p3(a[0], a[1], h0), p3(b[0], b[1], h0), p3(cu, cv, h1), [0, 0, 1.6, 0, .8, (h1 - h0) / 1.6]));
    /* aristas de la aguja, la bola y la cruz */
    for (const a of P) { const p = p3(a[0], a[1], h0), q = p3(cu, cv, h1); beam(g, p, q, .12, .12, mMold, false); }
    const c = Q(cu, cv); cyl(g, c, ZF + h1 - .5, .16, .05, .9, mMold, 8); const s = new THREE.Mesh(new THREE.SphereGeometry(.3, 10, 8), mMold); s.position.set(c[0], ZF + h1 + .5, -c[1]); s.updateMatrix(); s.matrixAutoUpdate = false; g.add(s);
    cyl(g, c, ZF + h1 + .7, .04, .04, 1.9, mHierro, 6); box(g, c, ZF + h1 + 1.9, 1.05, .07, .07, dU, mHierro); };
  for (const s of [-1, 1]) { const ua = s < 0 ? I.u0 : I.u1 - TW, ub = ua + TW, va = I.vf - TW, vb = I.vf, cu = (ua + ub) / 2, cv = (va + vb) / 2, P = caja4(ua, va, ub, vb);
    anillo(P, (a, b, k) => { pano(k === 2 ? 'torre' : 'torreL', a, b, 0, HT); zocalo(a, b); });
    box(g, Q(cu, cv), ZF + HT, TW + .5, TW + .5, .32, dU, mMold);
    for (const [du, dv] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const q = Q(cu + du * (TW / 2 - .45), cv + dv * (TW / 2 - .45)); cyl(g, q, ZF + HT + .32, .42, .42, 1.2, mMold, 8); cyl(g, q, ZF + HT + 1.52, .5, .04, 1.7, mMold, 8); }
    const P8 = oct(cu, cv, R8); anillo(P8, (a, b) => pano('camp', a, b, HT + .32, HB));
    { const m = new THREE.Mesh(new THREE.CylinderGeometry(R8 + .32, R8 + .32, .3, 8), mMold); const c = Q(cu, cv); m.position.set(c[0], ZF + HB + .15, -c[1]); m.rotation.y = Math.PI / 8 + Math.atan2(dU[1], dU[0]); m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; g.add(m); }
    aguja(cu, cv, R8 + .25, HB + .3, HS); }

  /* 3. el frente entre las torres: paño hasta la cornisa y hastial con el reloj; detrás, su espalda lisa */
  { const a = [uc + NC, I.vf - .5], b = [uc - NC, I.vf - .5]; pano('frente', a, b, 0, HE, [0, 0, 1, HE / 21]); zocalo(a, b);
    const r = R.frente, uv = (fx, fy) => [r[0] + (r[2] - r[0]) * fx, r[1] + (r[3] - r[1]) * fy / 21]; B.tri(p3(a[0], a[1], HE), p3(b[0], b[1], HE), p3(uc, a[1], HG), [...uv(0, HE), ...uv(1, HE), ...uv(.5, HG)]);
    const rl = R.liso, ul = [rl[0], rl[1], rl[2], rl[1], (rl[0] + rl[2]) / 2, rl[3]]; B.tri(p3(b[0], a[1] - .45, HN), p3(a[0], a[1] - .45, HN), p3(uc, a[1] - .45, HG), ul);
    /* albardilla del hastial y su cruz */
    for (const s of [-1, 1]) beam(g, p3(uc + s * (NC + .1), a[1] - .22, HE - .05), p3(uc, a[1] - .22, HG + .12), .55, .28, mMold);
    const c = Q(uc, a[1] - .22); cyl(g, c, ZF + HG + .1, .22, .16, .6, mMold, 8); cyl(g, c, ZF + HG + .7, .05, .05, 1.7, mHierro, 6); box(g, c, ZF + HG + 1.75, 1.0, .08, .08, dU, mHierro); }

  /* 4. las naves: muros laterales por tramos, claristorio, cubiertas y fondo */
  { const VT = I.vf - TW, VP = VB - 5, n = 8, dv = (VT - VB) / n;
    for (const s of [-1, 1]) { const u = uc + s * AL, un = uc + s * NC;
      for (let i = 0; i < n; i++) { const v0 = VT - i * dv, v1 = v0 - dv, a = s > 0 ? [u, v1] : [u, v0], b = s > 0 ? [u, v0] : [u, v1]; pano('nave', a, b, 0, HA); zocalo(a, b); pano('clar', [un, a[1]], [un, b[1]], HL, HN); }
      /* la cubierta de la nave lateral, tendida contra el claristorio, y su hastialillo del fondo */
      const e = uc + s * (AL + .55), q = [p3(e, VT, HA - .22), p3(e, VB - .3, HA - .22), p3(un, VB - .3, HL), p3(un, VT, HL)], U = [0, 0, (VT - VB) / 3, 0, (VT - VB) / 3, 2.6, 0, 2.6]; if (s > 0) BT.quad(q[1], q[0], q[3], q[2], U); else BT.quad(q[0], q[1], q[2], q[3], U);
      const a = s > 0 ? [un, VB] : [u, VB], b = s > 0 ? [u, VB] : [un, VB]; liso(a, b, 0, HA); zocalo(a, b); const rl = R.liso; B.tri(p3(u, VB, HA), p3(un, VB, HA), p3(un, VB, HL), [rl[0], rl[1], rl[2], rl[1], rl[2], rl[3]]);
      /* el presbiterio: costados lisos con un óculo */
      const c0 = s > 0 ? [un, VP] : [un, VB], c1 = s > 0 ? [un, VB] : [un, VP]; liso(c0, c1, 0, HL); pano('clar', c0, c1, HL, HN); zocalo(c0, c1);
      /* la cubierta de la nave central, a dos aguas, del hastial al fondo */
      const en = uc + s * (NC + .5), qa = [p3(en, I.vf - .9, HN - .18), p3(en, VP - .4, HN - .18), p3(uc, VP - .4, HR), p3(uc, I.vf - .9, HR)], Un = [0, 0, 17, 0, 17, 2.7, 0, 2.7]; if (s > 0) BT.quad(qa[1], qa[0], qa[3], qa[2], Un); else BT.quad(qa[0], qa[1], qa[2], qa[3], Un); }
    /* el fondo del presbiterio y su hastial; la cumbrera */
    { const a = [uc - NC, VP], b = [uc + NC, VP]; liso(a, b, 0, HN); zocalo(a, b); const rl = R.liso; B.tri(p3(a[0], VP, HN), p3(b[0], VP, HN), p3(uc, VP, HR), [rl[0], rl[1], rl[2], rl[1], (rl[0] + rl[2]) / 2, rl[3]]); beam(g, p3(uc, I.vf - .9, HR + .05), p3(uc, VP - .4, HR + .05), .3, .14, mMold, false); }
    /* 5. la torre del fondo, sobre el presbiterio: tambor ochavado y aguja */
    { const cv = VB - 1.5, r = 3.1 / Math.cos(Math.PI / 8), P8 = oct(uc, cv, r), h0 = HN - .5, h1 = HN + 7.2; anillo(P8, (a, b) => pano('camp', a, b, h1 - 5.7, h1)); anillo(P8, (a, b) => liso(a, b, h0, h1 - 5.7));
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r + .3, r + .3, .28, 8), mMold), c = Q(uc, cv); m.position.set(c[0], ZF + h1 + .14, -c[1]); m.rotation.y = Math.PI / 8 + Math.atan2(dU[1], dU[0]); m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; g.add(m);
      aguja(uc, cv, r + .22, h1 + .28, h1 + 8.6); } }
  /* luz cálida al pie del frente, de noche */
  for (const u of [I.u0 + 3.8, uc, I.u1 - 3.8]) { const p = Q(u, I.vf + 2.2); LUCES.push([p[0], p[1], zq(u, I.vf + 2.2) + DA, 6]); }
}
