/* Basílica menor de Nuestra Señora de las Victorias (Santa Rosa de Cabal), en el costado sur del Parque de las Araucarias.
   Lo que se sabe: la parroquia es de 1844; el reloj llegó de Múnich en 1911 y el altar mayor de París en 1926; tiene 24
   vitrales; es basílica menor desde 2004.
   Visto en Street View (no hay recorrido del coche de Google en Santa Rosa: son fotoesferas de visitantes tomadas en la
   plaza y en el atrio —sep. y nov. 2021, ene. 2025— y dos de dron —oct. 2022, ene. 2024—):
   · el frente es neogótico, blanco, con las molduras en crema y las cenefas en rojo oscuro. Entre las torres, un hastial
     empinado con albardilla roja y la imagen de la Virgen en la cumbre; en él, un gran arco ojival crema que sube desde el
     suelo hasta dos tercios del alto y cobija la portada adintelada (con su montante de celosía), una cenefa roja de
     arquillos blancos, paneles crema acanalados y un ventanal ojival de vidrio en cuadrícula; arriba, tres lancetas;
   · cada torre: cuerpo bajo con portada ojival y contrafuertes de esquina rematados en punta; cenefa crema calada; cuerpo
     de dos lancetas pareadas; antepecho rojo calado; fuste más estrecho, de pilastras crema, con dos lancetas largas de
     persiana por cara; el reloj en las cuatro caras de cada torre, sobre una faja roja; cuatro gabletes con su lanceta,
     pináculos en las esquinas y aguja ochavada rojo oscuro de aristas crema, con cruz;
   · una tercera torre, más baja, al fondo y del lado oriental, blanca, con cúpula apuntada roja de gajos;
   · cubiertas de lámina gris parda envejecida; claristorio blanco de ventanas ojivales pequeñas;
   · el atrio: un podio de casi 3 m sobre la calle 12 y una escalinata en abanico de unas diecisiete gradas de piedra gris,
     más ancha que el templo, con faroles de columna sobre pedestal.
   Medido en la foto aérea de Esri (zoom 19, ±2 m; la toma es oblicua y las torres salen tumbadas unos 20°, de modo que
   el plano del frente tiene esa incertidumbre): frente de unos 28 m, cubierta de 27 × 40 m, torres a 20 m entre ejes. Las
   sombras de las torres dan del orden de 38 m de alto.
   Estimado: las cotas del alzado (se reparten los 38 m según las proporciones de las fotos, ±2 m), el fondo del templo,
   los muros laterales y el fondo (no se ven desde la plaza: llevan lancetas como las del frente) y el lugar exacto de la
   torre trasera. Las fachadas son dibujos hechos mirando las fotos, no copias: no hay fotografías en el repositorio. */
import * as THREE from 'three';
import { TRK } from './trackgfx.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';

/* en el marco del parque: u0-u1 el frente, uc el eje, vf el plano de la fachada, vl el borde del rellano del atrio, v1 el
   fondo; hp: alto del podio sobre la calle; vw, ve: hasta dónde llegan las gradas delante de las casas vecinas */
export const IGLESIA = { u0: 23.5, u1: 51.5, uc: 37.5, vf: -13.8, vl: -10.1, v1: -62, hp: 2.89, vw: -11.4, ve: -6.4 };
const TW = 7.4, NC = 6.6, TS = 5.4, AL = 13.2, VB = -57, HA = 9, HL = 11.5, HN = 13.6, HR = 19.3, HE = 13.9, HG = 20, HB1 = 15.6, HCL = 28.6, HS = 38.5, HF = HCL - HB1;
const MURO = '#f3f1ea', CREMA = '#e3c777', CREMA2 = '#eedba0', ROJO = '#7b2b29', PIEDRA = '#8f8c85', MADERA = '#5a3520', VID = '#2b343c';
const rnd = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const hexa = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const corta = (P, nx, ny, c) => { const out = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c; if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; };

/* lámina con los paños pintados (en metros, y hacia arriba) y su mapa de luz: vidrieras encendidas y relojes */
function lamina() {
  const N = 2048, H = 1024, K = 34, cd = document.createElement('canvas'), ce = document.createElement('canvas'); cd.width = N; cd.height = H; ce.width = N / 2; ce.height = H / 2;
  const xd = cd.getContext('2d'), xe = ce.getContext('2d'), reg = {}; xe.fillStyle = '#000'; xe.fillRect(0, 0, N / 2, H / 2); xd.fillStyle = MURO; xd.fillRect(0, 0, N, H); let x = 0;
  const pon = (nombre, wm, hm, pinta) => { const w = Math.round(wm * K), h = Math.round(hm * K);
    for (const [c, s, emi] of [[xd, 1, false], [xe, .5, true]]) { const R = rnd(nombre.length * 131 + 7), t = { emi, R, p: col => (emi ? hexa(parseInt(col.slice(1, 3), 16) * .09, parseInt(col.slice(3, 5), 16) * .08, parseInt(col.slice(5, 7), 16) * .06) : col), v: (dia, noche) => (emi ? noche : dia) };
      c.save(); c.setTransform(s, 0, 0, s, 0, 0); c.beginPath(); c.rect(x, 0, w, h); c.clip(); c.setTransform(s * K, 0, 0, -s * K, s * x, s * h); pinta(c, t, wm, hm); c.restore(); }
    reg[nombre] = [(x + .6) / N, 1 - (h - .6) / H, (x + w - .6) / N, 1 - .6 / H, wm, hm]; x += w + 4; };
  const F = (c, x0, y0, w, h, col) => { c.fillStyle = col; c.fillRect(x0, y0, w, h); };
  const muro = (c, t, w, h, zoc) => { F(c, 0, 0, w, h, t.p(MURO)); if (!t.emi) { for (let k = 0; k < w * h * 4; k++) { c.fillStyle = t.R() < .55 ? 'rgba(110,108,96,.05)' : 'rgba(255,255,255,.07)'; c.fillRect(t.R() * w, t.R() * h, .1 + t.R() * .4, .25 + t.R() * 1.1); } }
    if (zoc !== false) { F(c, 0, 0, w, .35, t.p('#a9a59a')); if (!t.emi) F(c, 0, .33, w, .04, 'rgba(0,0,0,.18)'); } };
  /* vano ojival de ancho w: jambas de y0 a ys y arco apuntado de alto hp */
  const ojiva = (c, cx, y0, w, ys, hp) => { c.beginPath(); c.moveTo(cx - w / 2, y0); c.lineTo(cx - w / 2, ys); c.quadraticCurveTo(cx - w / 2, ys + hp * .62, cx, ys + hp); c.quadraticCurveTo(cx + w / 2, ys + hp * .62, cx + w / 2, ys); c.lineTo(cx + w / 2, y0); c.closePath(); };
  const sombra = (c, t) => { if (!t.emi) { c.strokeStyle = 'rgba(70,60,40,.4)'; c.lineWidth = .05; c.stroke(); } };
  /* vidriera: fondo oscuro de día y encendido de noche, con la retícula de plomo o de madera blanca */
  const vidrio = (c, t, traza, bb, paso, blanca) => { c.save(); traza(); c.clip(); F(c, bb[0], bb[1], bb[2], bb[3], t.v(VID, '#ffcf82'));
    if (!t.emi) { const D = ['#3a5a80', '#6a3440', '#3a6450', '#7a6c38', '#34404c']; for (let k = 0; k < Math.max(6, bb[2] * bb[3] * 3); k++) { c.globalAlpha = .5; c.fillStyle = D[(t.R() * 5) | 0]; c.fillRect(bb[0] + t.R() * bb[2], bb[1] + t.R() * bb[3], paso * .9, paso * .9); } c.globalAlpha = 1; }
    c.fillStyle = t.v(blanca ? '#e9e6dc' : '#11161a', '#40280e'); for (let xx = bb[0] + paso; xx < bb[0] + bb[2] - .02; xx += paso) c.fillRect(xx - .025, bb[1], .05, bb[3]); for (let yy = bb[1] + paso; yy < bb[1] + bb[3]; yy += paso) c.fillRect(bb[0], yy - .025, bb[2], .05); c.restore(); };
  const lanceta = (c, t, cx, y0, w, ys, hp, m, paso, blanca) => { ojiva(c, cx, y0 - m * .5, w + 2 * m, ys, hp + m * 1.3); c.fillStyle = t.p(CREMA); c.fill(); sombra(c, t); vidrio(c, t, () => ojiva(c, cx, y0, w, ys, hp), [cx - w / 2, y0, w, ys - y0 + hp], paso || .3, blanca); };
  /* cenefa calada: aspas blancas sobre fondo de color, entre dos filetes */
  const cenefa = (c, t, x0, w, y, h, fondo) => { F(c, x0, y, w, h, t.p(fondo)); if (t.emi) return; const n = Math.max(2, Math.round(w / (h * .95))), a = w / n; c.strokeStyle = fondo === ROJO ? 'rgba(244,238,226,.85)' : 'rgba(255,255,255,.9)'; c.lineWidth = .07;
    for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(x0 + i * a + .06, y + .12); c.lineTo(x0 + (i + 1) * a - .06, y + h - .12); c.moveTo(x0 + (i + 1) * a - .06, y + .12); c.lineTo(x0 + i * a + .06, y + h - .12); c.stroke(); }
    F(c, x0, y + h - .09, w, .09, fondo === ROJO ? '#5e1f1e' : ROJO); F(c, x0, y, w, .07, fondo === ROJO ? '#5e1f1e' : '#cdb061'); F(c, x0, y - .05, w, .05, 'rgba(0,0,0,.2)'); };
  /* panel crema acanalado */
  const acanalado = (c, t, x0, y0, w, h) => { F(c, x0, y0, w, h, t.p(CREMA)); if (t.emi) return; const n = Math.max(2, Math.round(w / .42)), a = w / n; for (let i = 0; i < n; i++) { F(c, x0 + i * a + a * .3, y0 + .08, a * .4, h - .16, CREMA2); F(c, x0 + i * a, y0, .03, h, 'rgba(110,84,30,.35)'); } F(c, x0 + w - .03, y0, .03, h, 'rgba(110,84,30,.35)'); };
  const puerta = (c, t, traza, bb) => { c.save(); traza(); c.clip(); F(c, bb[0], bb[1], bb[2], bb[3], t.p(MADERA)); if (!t.emi) { c.fillStyle = 'rgba(20,10,4,.5)'; c.fillRect(bb[0] + bb[2] / 2 - .03, bb[1], .06, bb[3]); c.strokeStyle = 'rgba(25,12,5,.55)'; c.lineWidth = .05; for (const s of [0, 1]) for (let j = 0; j < 3; j++) c.strokeRect(bb[0] + .14 + s * bb[2] / 2, bb[1] + .25 + j * bb[3] * .29, bb[2] / 2 - .28, bb[3] * .29 - .2); } c.restore(); };
  const disco = (c, cx, cy, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); };

  /* el frente entre las torres, hasta la cumbre del hastial */
  pon('frente', 2 * NC, HG, (c, t, w, h) => { const cx = w / 2; muro(c, t, w, h);
    /* el gran arco ojival crema y su fondo rehundido */
    ojiva(c, cx, 0, 9.4, 7, 6.4); c.fillStyle = t.p(CREMA); c.fill(); sombra(c, t); ojiva(c, cx, 0, 8.6, 7, 5.9); c.fillStyle = t.p(CREMA2); c.fill(); ojiva(c, cx, 0, 7.8, 7, 5.35); c.fillStyle = t.p('#f6f4ee'); c.fill(); sombra(c, t);
    /* la portada: paneles acanalados, jambas rojas, puerta de madera y montante de celosía */
    for (const s of [-1, 1]) { acanalado(c, t, s < 0 ? cx - 3.5 : cx + 2.1, 0, 1.4, 5); F(c, s < 0 ? cx - 2.1 : cx + 1.85, 0, .25, 5, t.p(ROJO)); }
    puerta(c, t, () => { c.beginPath(); c.rect(cx - 1.85, 0, 3.7, 3.9); }, [cx - 1.85, 0, 3.7, 3.9]); vidrio(c, t, () => { c.beginPath(); c.rect(cx - 1.85, 3.9, 3.7, 1.1); }, [cx - 1.85, 3.9, 3.7, 1.1], .22);
    /* la cenefa roja de arquillos blancos */
    F(c, cx - 3.6, 5, 7.2, 1.15, t.p(ROJO)); if (!t.emi) { const n = 13, a = 7 / n; c.fillStyle = '#f1ece0'; for (let i = 0; i < n; i++) { ojiva(c, cx - 3.5 + (i + .5) * a, 5.14, a * .62, 5.5, .42); c.fill(); } F(c, cx - 3.6, 6.03, 7.2, .12, '#f1ece0'); F(c, cx - 3.6, 4.94, 7.2, .07, 'rgba(0,0,0,.3)'); }
    /* sobre la cenefa: paneles acanalados cortos y el ventanal ojival de cuadrícula */
    for (const s of [-1, 1]) acanalado(c, t, s < 0 ? cx - 3.5 : cx + 1.95, 6.15, 1.55, 1.75);
    lanceta(c, t, cx, 6.25, 3.3, 8.2, 2.5, .28, .55, true);
    /* una placa a la derecha de la puerta y las tres lancetas del hastial */
    if (!t.emi) { F(c, cx + 4.9, 1.5, .7, .9, '#7d7a72'); F(c, cx + 4.96, 1.56, .58, .78, '#5f5d57'); }
    for (const [dx, y0, ys] of [[-1.15, 15.1, 16.2], [0, 15.1, 16.9], [1.15, 15.1, 16.2]]) lanceta(c, t, cx + dx, y0, .46, ys, .5, .12, .23); });
  /* el cuerpo bajo de cada torre: la cara del frente (con su portada) y las otras tres */
  const torre = conPuerta => (c, t, w, h) => { const cx = w / 2; muro(c, t, w, h);
    if (conPuerta) { ojiva(c, cx, 0, 3.4, 3.3, 2.5); c.fillStyle = t.p(CREMA); c.fill(); sombra(c, t); ojiva(c, cx, 0, 2.9, 3.3, 2.15); c.fillStyle = t.p(CREMA2); c.fill(); puerta(c, t, () => ojiva(c, cx, 0, 2.4, 3.3, 1.8), [cx - 1.2, 0, 2.4, 3.3]); vidrio(c, t, () => { ojiva(c, cx, 3.3, 2.4, 3.3, 1.8); }, [cx - 1.2, 3.3, 2.4, 1.8], .2); }
    else lanceta(c, t, cx, 2.4, .8, 4.2, .9, .14);
    cenefa(c, t, .5, w - 1, 6.1, .95, CREMA);
    for (const s of [-1, 1]) lanceta(c, t, cx + s * .78, 7.9, .86, 10.9, 1.25, .15, .22, true);
    F(c, .3, 13.95, w - .6, .2, t.p(CREMA)); cenefa(c, t, .3, w - .6, 14.25, 1.3, ROJO); };
  pon('torre', TW, HB1, torre(true)); pon('torreL', TW, HB1, torre(false));
  /* el fuste: pilastras crema en las esquinas, dos lancetas largas de persiana y, arriba, el reloj sobre su faja roja */
  pon('fuste', TS, HF, (c, t, w, h) => { const cx = w / 2; F(c, 0, 0, w, h, t.p(MURO)); F(c, 0, 0, .55, h, t.p(CREMA)); F(c, w - .55, 0, .55, h, t.p(CREMA)); F(c, cx - .14, .6, .28, 8.9, t.p(CREMA2)); if (!t.emi) { F(c, .55, 0, .04, h, 'rgba(100,80,30,.3)'); F(c, w - .59, 0, .04, h, 'rgba(100,80,30,.3)'); }
    for (const s of [-1, 1]) { const lx = cx + s * .85; F(c, lx - .36, .7, .72, 1.9, t.p(CREMA)); F(c, lx - .26, .8, .52, 1.7, t.v('#2a2622', '#4a3416')); ojiva(c, lx, 3.1, .72, 8.6, .75); c.fillStyle = t.p(CREMA); c.fill(); c.save(); ojiva(c, lx, 3.2, .52, 8.6, .6); c.clip(); F(c, lx - .3, 3, .6, 7, t.v('#2a2622', '#4a3416')); if (!t.emi) { c.fillStyle = '#4d463c'; for (let y = 3.25; y < 9.3; y += .22) c.fillRect(lx - .3, y, .6, .08); } c.restore(); }
    F(c, 0, 9.75, w, .25, t.p(CREMA)); F(c, .55, 10, w - 1.1, 2.75, t.p('#6d3a30')); F(c, 0, h - .25, w, .25, t.p(CREMA));
    disco(c, cx, 11.38, 1.12, t.p(CREMA)); disco(c, cx, 11.38, .95, t.v('#f6f3e8', '#fff0c8')); c.strokeStyle = t.v('#2a2824', '#3a3020'); c.lineWidth = .06; c.beginPath(); c.arc(cx, 11.38, .95, 0, 7); c.stroke();
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; c.lineWidth = k % 3 ? .04 : .08; c.beginPath(); c.moveTo(cx + Math.cos(a) * .72, 11.38 + Math.sin(a) * .72); c.lineTo(cx + Math.cos(a) * .87, 11.38 + Math.sin(a) * .87); c.stroke(); }
    c.lineWidth = .08; c.beginPath(); c.moveTo(cx, 11.38); c.lineTo(cx - .42, 11.63); c.stroke(); c.lineWidth = .05; c.beginPath(); c.moveTo(cx, 11.38); c.lineTo(cx + .62, 11.75); c.stroke(); });
  /* gablete: triángulo blanco de filo crema con su lanceta */
  pon('gablete', TS, 3, (c, t, w, h) => { F(c, 0, 0, w, h, t.p(CREMA)); c.beginPath(); c.moveTo(.5, .14); c.lineTo(w - .5, .14); c.lineTo(w / 2, h - .42); c.closePath(); c.fillStyle = t.p(MURO); c.fill(); lanceta(c, t, w / 2, .5, .5, 1.15, .5, .1, .25); });
  /* un tramo del muro de las naves laterales, otro del claristorio y la cara de la torre del fondo */
  pon('nave', 5.35, HA, (c, t, w, h) => { muro(c, t, w, h); F(c, 0, 0, .5, h, t.p(CREMA2)); lanceta(c, t, w / 2 + .25, 3, 1.3, 5.6, 1.4, .18, .32); F(c, 0, h - .3, w, .3, t.p(CREMA)); });
  pon('clar', 5.35, HN - HL, (c, t, w, h) => { F(c, 0, 0, w, h, t.p(MURO)); lanceta(c, t, w / 2 + .25, .45, .8, 1.05, .6, .1, .26); F(c, 0, h - .16, w, .16, t.p(CREMA)); });
  pon('fondo', 5.2, 10, (c, t, w, h) => { F(c, 0, 0, w, h, t.p(MURO)); F(c, 0, 0, .5, h, t.p(CREMA)); F(c, w - .5, 0, .5, h, t.p(CREMA)); lanceta(c, t, w / 2, 4.6, .9, 7, 1.1, .14, .28); F(c, 0, 2.2, w, .22, t.p(CREMA)); cenefa(c, t, 0, w, h - .9, .9, ROJO); });
  pon('liso', 3, 3, (c, t, w, h) => { F(c, 0, 0, w, h, t.p(MURO)); if (!t.emi) for (let k = 0; k < 50; k++) { c.fillStyle = t.R() < .5 ? 'rgba(120,112,92,.05)' : 'rgba(255,255,255,.07)'; c.fillRect(t.R() * w, t.R() * h, .1 + t.R() * .4, .2 + t.R() * .9); } });
  const map = new THREE.CanvasTexture(cd), emi = new THREE.CanvasTexture(ce); map.colorSpace = emi.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return { map, emi, reg };
}

export function basilica(O, Om, E) {
  const { Q, P3, zq, DA, std, LUCES, farol } = E, I = IGLESIA, uc = I.uc, L = lamina(), R = L.reg, DS = THREE.DoubleSide;
  const mI = new THREE.MeshStandardMaterial({ map: L.map, emissive: 0xffffff, emissiveMap: L.emi, emissiveIntensity: 0, roughness: .9, metalness: 0, side: DS }); mI.userData.night = .95; TRK.nightMats = (TRK.nightMats || []).concat([mI]);
  const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const mBl = std(0xf1efe8, { roughness: .9, side: DS }), mCr = std(0xe0c474, { roughness: .9, side: DS }), mRo = std(0x7b2b29, { roughness: .85, side: DS }), mHierro = std(0x24272a, { roughness: .5, metalness: .5 }), mImg = std(0xdcd8cc, { roughness: .8 });
  /* gradas y podio de piedra gris; lámina gris parda de las cubiertas; escamas rojo oscuro de las agujas */
  const mPie = new THREE.MeshStandardMaterial({ map: rep(tex(128, 128, (c, w, h) => { const Rr = rnd(17); c.fillStyle = PIEDRA; c.fillRect(0, 0, w, h); for (let k = 0; k < 1800; k++) { c.fillStyle = Rr() < .5 ? 'rgba(50,48,44,.12)' : 'rgba(225,222,212,.1)'; c.fillRect(Rr() * w, Rr() * h, 1 + Rr() * 3, 1 + Rr() * 2); } c.fillStyle = 'rgba(40,38,34,.35)'; c.fillRect(0, 0, 1.5, h); })), roughness: .95, metalness: 0, side: DS });
  const mTecho = new THREE.MeshStandardMaterial({ map: rep(tex(128, 128, (c, w, h) => { const Rr = rnd(29); c.fillStyle = '#7b756b'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 8) { c.fillStyle = 'rgba(40,36,30,.28)'; c.fillRect(i, 0, 2, h); c.fillStyle = 'rgba(210,204,190,.14)'; c.fillRect(i + 4, 0, 2, h); } for (let k = 0; k < 40; k++) { c.fillStyle = Rr() < .6 ? 'rgba(60,48,36,.14)' : 'rgba(190,186,170,.1)'; c.fillRect(Rr() * w, Rr() * h, 8 + Rr() * 30, 6 + Rr() * 40); } c.fillStyle = 'rgba(30,28,24,.4)'; c.fillRect(0, 0, w, 1.5); })), roughness: .9, metalness: 0, side: DS });
  const mAguja = new THREE.MeshStandardMaterial({ map: rep(tex(128, 128, (c, w, h) => { const Rr = rnd(60); c.fillStyle = '#74302a'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { c.fillStyle = ['#7d362e', '#6c2b27', '#843c33', '#712f29'][(Rr() * 4) | 0]; c.beginPath(); c.arc((i + (j & 1) * .5) * 16 + 8, j * 16, 8.4, 0, Math.PI); c.fill(); } c.fillStyle = 'rgba(40,14,10,.3)'; for (let j = 0; j < 8; j++) c.fillRect(0, j * 16, w, 1.5); })), roughness: .8, metalness: .05, side: DS });
  const B = O.buf(mI), BT = O.buf(mTecho), BA = O.buf(mAguja), BW = O.buf(mBl), BC = O.buf(mCr), BR = O.buf(mRo), BP = O.buf(mPie), g = O.parts;
  const dU = [Q(1, 0)[0] - Q(0, 0)[0], Q(1, 0)[1] - Q(0, 0)[1]], zcalle = zq(uc, -3.8) + DA, ZF = zcalle + I.hp, p3 = (u, v, h) => P3(u, v, ZF + h);
  IGLESIA.zf = ZF;
  /* paño a → b (lo de fuera, a la derecha de la marcha) entre las alturas h0 y h1, con la parte f = [u0, v0, u1, v1] de su calca */
  const pano = (k, a, b, h0, h1, f) => { const r = R[k], F = f || [0, 0, 1, 1], u0 = r[0] + (r[2] - r[0]) * F[0], u1 = r[0] + (r[2] - r[0]) * F[2], v0 = r[1] + (r[3] - r[1]) * F[1], v1 = r[1] + (r[3] - r[1]) * F[3]; B.quad(p3(a[0], a[1], h0), p3(b[0], b[1], h0), p3(b[0], b[1], h1), p3(a[0], a[1], h1), [u0, v0, u1, v0, u1, v1, u0, v1]); };
  const liso = (a, b, h0, h1) => pano('liso', a, b, h0, h1);
  const zocalo = (a, b) => { const pa = Q(a[0], a[1]), pb = Q(b[0], b[1]); BP.quad([pa[0], pa[1], Math.min(zq(a[0], a[1]), zcalle) - .6], [pb[0], pb[1], Math.min(zq(b[0], b[1]), zcalle) - .6], [pb[0], pb[1], ZF], [pa[0], pa[1], ZF]); };
  const anillo = (P, f) => { for (let k = 0; k < P.length; k++) f(P[k], P[(k + 1) % P.length], k); };
  const caja4 = (ua, va, ub, vb) => [[ua, va], [ub, va], [ub, vb], [ua, vb]];
  const oct = (cu, cv, r) => { const P = []; for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; P.push([cu + Math.cos(a) * r, cv + Math.sin(a) * r]); } return P; };
  /* prisma y pirámide de base rectangular, de un color */
  const prisma = (Bf, ua, va, ub, vb, h0, h1) => { anillo(caja4(ua, va, ub, vb), (a, b) => Bf.quad(p3(a[0], a[1], h0), p3(b[0], b[1], h0), p3(b[0], b[1], h1), p3(a[0], a[1], h1))); Bf.quad(p3(ua, va, h1), p3(ub, va, h1), p3(ub, vb, h1), p3(ua, vb, h1)); };
  const piramide = (Bf, ua, va, ub, vb, h0, h1) => anillo(caja4(ua, va, ub, vb), (a, b) => Bf.tri(p3(a[0], a[1], h0), p3(b[0], b[1], h0), p3((ua + ub) / 2, (va + vb) / 2, h1)));
  const cruz = (c, z, h) => { cyl(g, c, z, .045, .045, h, mHierro, 6); box(g, c, z + h * .62, h * .5, .07, .07, dU, mHierro); };

  /* 1. el atrio: el rellano ante el frente y la escalinata en abanico hasta la calle 12, recortada contra las casas vecinas */
  { const NG = 16, RI = I.hp / (NG + 1), TR = .38, uA = I.u0 + 1.2, uB = I.u1 - 1.2, vc = I.vl, e = 1e-4;
    const borde = (p, q) => (Math.abs(p[1] - I.vf) < e && Math.abs(q[1] - I.vf) < e) || (Math.abs(p[0] - I.u0) < e && Math.abs(q[0] - I.u0) < e) || (Math.abs(p[0] - I.u1) < e && Math.abs(q[0] - I.u1) < e) || (Math.abs(p[1] - I.vw) < e && Math.abs(q[1] - I.vw) < e) || (Math.abs(p[1] - I.ve) < e && Math.abs(q[1] - I.ve) < e);
    for (let k = 0; k <= NG; k++) { const r = k * TR, top = ZF - k * RI, baja = k === 0 ? I.hp + .8 : k === NG ? RI + .8 : RI * 3, S = [[uB + r, I.vf], [uB + r, vc]];
      for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; S.push([uB + Math.cos(a) * r, vc + Math.sin(a) * r]); } for (let i = 0; i < 8; i++) { const a = Math.PI / 2 + i / 8 * Math.PI / 2; S.push([uA + Math.cos(a) * r, vc + Math.sin(a) * r]); } S.push([uA - r, vc], [uA - r, I.vf]);
      const piezas = k === 0 ? [caja4(I.u0, I.vf, I.u1, vc)] : [corta(corta(S, 1, 0, I.u0), -1, 0, -I.u1), corta(corta(S, -1, 0, -I.u0), 0, 1, I.vw), corta(corta(S, 1, 0, I.u1), 0, 1, I.ve)];
      for (const P of piezas) { if (P.length < 3) continue; const T = P.map(p => { const q = Q(p[0], p[1]); return [q[0], q[1], top]; });
        for (let i = 1; i < T.length - 1; i++) BP.tri(T[0], T[i], T[i + 1], [P[0][0] / 2, P[0][1] / 2, P[i][0] / 2, P[i][1] / 2, P[i + 1][0] / 2, P[i + 1][1] / 2]);
        anillo(P, (a, b, i) => { if (borde(a, b)) return; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, ta = T[i], tb = T[(i + 1) % T.length]; BP.quad([ta[0], ta[1], top - baja], [tb[0], tb[1], top - baja], tb, ta, [0, 0, l, 0, l, baja / 2, 0, baja / 2]); }); } }
    /* cuatro faroles de columna en el borde del rellano y dos pasamanos de hierro en el eje */
    for (const u of [I.u0 + 2.2, uc - 5.4, uc + 5.4, I.u1 - 2.2]) farol(u, vc - .55, 3.9, ZF, true);
    for (const u of [uc - 2.6, uc + 2.6]) { const a = Q(u, vc + .2), b = Q(u, vc + NG * TR); beam(g, [a[0], a[1], ZF + .9], [b[0], b[1], zcalle + RI + .9], .05, .05, mHierro, false); for (let i = 0; i <= 3; i++) { const q = Q(u, vc + .2 + i / 3 * (NG * TR - .2)); cyl(g, q, ZF - i / 3 * (I.hp - RI), .03, .03, .9, mHierro, 5, false); } } }

  /* 2. las dos torres */
  const aguja = (cu, cv, r, h0, h1, Bf) => { const P = oct(cu, cv, r); anillo(P, (a, b) => (Bf || BA).tri(p3(a[0], a[1], h0), p3(b[0], b[1], h0), p3(cu, cv, h1), [0, 0, 1.6, 0, .8, (h1 - h0) / 1.6])); for (const a of P) beam(g, p3(a[0], a[1], h0), p3(cu, cv, h1), .16, .16, mCr, false); const c = Q(cu, cv); cyl(g, c, ZF + h1 - .5, .16, .06, .8, mCr, 8); cruz(c, ZF + h1 + .2, 1.9); };
  for (const s of [-1, 1]) { const ua = s < 0 ? I.u0 : I.u1 - TW, ub = ua + TW, va = I.vf - TW, vb = I.vf, cu = (ua + ub) / 2, cv = (va + vb) / 2, h2 = TS / 2;
    /* el cuerpo bajo y sus contrafuertes de esquina, con el remate en punta */
    anillo(caja4(ua, va, ub, vb), (a, b, k) => { pano(k === 2 ? 'torre' : 'torreL', a, b, 0, HB1); zocalo(a, b); });
    for (const [eu, ev] of [[ua, vb], [ub, vb], [ua, va], [ub, va]]) { const w = .62, o = .28, x = eu + (eu === ua ? -o : o), y = ev + (ev === va ? -o : o); prisma(BW, x - w, y - w, x + w, y + w, -.05, 12.6); prisma(BC, x - w - .06, y - w - .06, x + w + .06, y + w + .06, 12.6, 12.85); piramide(BW, x - w, y - w, x + w, y + w, 12.85, 15.1); }
    BW.quad(p3(ua, va, HB1), p3(ub, va, HB1), p3(ub, vb, HB1), p3(ua, vb, HB1));
    /* el fuste con los relojes, los cuatro gabletes, los pináculos y la aguja */
    anillo(caja4(cu - h2, cv - h2, cu + h2, cv + h2), (a, b) => { pano('fuste', a, b, HB1, HCL); const r = R.gablete, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [(b[1] - a[1]) / TS * .04, -(b[0] - a[0]) / TS * .04]; B.tri(p3(a[0] + n[0], a[1] + n[1], HCL), p3(b[0] + n[0], b[1] + n[1], HCL), p3(m[0] + n[0], m[1] + n[1], HCL + 3), [r[0], r[1], r[2], r[1], (r[0] + r[2]) / 2, r[3]]); });
    for (const [du, dv] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = cu + du * (h2 - .2), y = cv + dv * (h2 - .2); prisma(BC, x - .3, y - .3, x + .3, y + .3, HCL, HCL + .9); piramide(BC, x - .34, y - .34, x + .34, y + .34, HCL + .9, HCL + 2.5); }
    aguja(cu, cv, h2 / Math.cos(Math.PI / 8) * .98, HCL + .25, HS); }

  /* 3. el frente entre las torres: paño y hastial de una pieza, con la albardilla roja y la Virgen en la cumbre */
  { const vv = I.vf - .55, a = [uc + NC, vv], b = [uc - NC, vv], r = R.frente, uv = (fx, hh) => [r[0] + (r[2] - r[0]) * fx, r[1] + (r[3] - r[1]) * hh / HG];
    pano('frente', a, b, 0, HE, [0, 0, 1, HE / HG]); zocalo(a, b); B.tri(p3(a[0], vv, HE), p3(b[0], vv, HE), p3(uc, vv, HG), [...uv(0, HE), ...uv(1, HE), ...uv(.5, HG)]);
    const rl = R.liso; B.tri(p3(b[0], vv - .5, HN), p3(a[0], vv - .5, HN), p3(uc, vv - .5, HG), [rl[0], rl[1], rl[2], rl[1], (rl[0] + rl[2]) / 2, rl[3]]);
    for (const s of [-1, 1]) beam(g, p3(uc + s * (NC + .15), vv - .2, HE - .1), p3(uc, vv - .2, HG + .1), .7, .34, mRo);
    const c = Q(uc, vv - .2); box(g, c, ZF + HG - .1, .9, .9, 1, dU, mCr); cyl(g, c, ZF + HG + .9, .36, .2, 1.5, mImg, 8); cyl(g, c, ZF + HG + 2.4, .15, .13, .3, mImg, 8); cyl(g, c, ZF + HG + 1.2, .5, .32, .5, mImg, 8, false); }

  /* 4. las naves: muros laterales por tramos, claristorio, cubiertas y fondo */
  { const VT = I.vf - TW, VP = VB - 5, n = 7, dv = (VT - VB) / n;
    for (const s of [-1, 1]) { const u = uc + s * AL, un = uc + s * NC;
      for (let i = 0; i < n; i++) { const v0 = VT - i * dv, v1 = v0 - dv, a = s > 0 ? [u, v1] : [u, v0], b = s > 0 ? [u, v0] : [u, v1]; pano('nave', a, b, 0, HA); zocalo(a, b); pano('clar', [un, a[1]], [un, b[1]], HL, HN); }
      /* la cubierta de la nave lateral, tendida contra el claristorio, y su cierre del fondo */
      const e = uc + s * (AL + .5), q = [p3(e, VT, HA - .2), p3(e, VB - .3, HA - .2), p3(un, VB - .3, HL), p3(un, VT, HL)], U = [0, 0, (VT - VB) / 3, 0, (VT - VB) / 3, 2.6, 0, 2.6]; if (s > 0) BT.quad(q[1], q[0], q[3], q[2], U); else BT.quad(q[0], q[1], q[2], q[3], U);
      const a = s > 0 ? [un, VB] : [u, VB], b = s > 0 ? [u, VB] : [un, VB]; liso(a, b, 0, HA); zocalo(a, b); const rl = R.liso; B.tri(p3(u, VB, HA), p3(un, VB, HA), p3(un, VB, HL), [rl[0], rl[1], rl[2], rl[1], rl[2], rl[3]]);
      /* el presbiterio: costados lisos con una ventana alta */
      const c0 = s > 0 ? [un, VP] : [un, VB], c1 = s > 0 ? [un, VB] : [un, VP]; liso(c0, c1, 0, HL); pano('clar', c0, c1, HL, HN); zocalo(c0, c1);
      /* la cubierta de la nave central, a dos aguas, del hastial al fondo */
      const en = uc + s * (NC + .5), qa = [p3(en, I.vf - 1.1, HN - .18), p3(en, VP - .4, HN - .18), p3(uc, VP - .4, HR), p3(uc, I.vf - 1.1, HR)], Un = [0, 0, 15, 0, 15, 2.9, 0, 2.9]; if (s > 0) BT.quad(qa[1], qa[0], qa[3], qa[2], Un); else BT.quad(qa[0], qa[1], qa[2], qa[3], Un); }
    /* el fondo del presbiterio y su hastial; el caballete rojo */
    { const a = [uc - NC, VP], b = [uc + NC, VP]; liso(a, b, 0, HN); zocalo(a, b); const rl = R.liso; B.tri(p3(a[0], VP, HN), p3(b[0], VP, HN), p3(uc, VP, HR), [rl[0], rl[1], rl[2], rl[1], (rl[0] + rl[2]) / 2, rl[3]]); beam(g, p3(uc, I.vf - 1, HR + .05), p3(uc, VP - .4, HR + .05), .34, .16, mRo, false); }
    /* 5. la torre del fondo, al costado oriental del presbiterio: fuste blanco, gabletes y cúpula apuntada roja de gajos */
    { const cu = uc + NC + 2.7, cv = VB - 2.6, h2 = 2.6, hT = 20; anillo(caja4(cu - h2, cv - h2, cu + h2, cv + h2), (a, b) => { liso(a, b, 0, hT - 10); pano('fondo', a, b, hT - 10, hT); zocalo(a, b); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; BR.tri(p3(a[0], a[1], hT), p3(b[0], b[1], hT), p3(m[0], m[1], hT + 1.7)); });
      const A = [[2.75, 0], [2.85, 1], [2.45, 2.3], [1.6, 3.5], [.7, 4.5], [.14, 5.5]], c = Q(cu, cv);
      for (let k = 0; k < A.length - 1; k++) { const P0 = oct(cu, cv, A[k][0]), P1 = oct(cu, cv, A[k + 1][0]); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; BA.quad(p3(P0[i][0], P0[i][1], hT + .3 + A[k][1]), p3(P0[j][0], P0[j][1], hT + .3 + A[k][1]), p3(P1[j][0], P1[j][1], hT + .3 + A[k + 1][1]), p3(P1[i][0], P1[i][1], hT + .3 + A[k + 1][1]), [0, A[k][1] / 1.6, 1.3, A[k][1] / 1.6, 1.3, A[k + 1][1] / 1.6, 0, A[k + 1][1] / 1.6]); } }
      BW.quad(p3(cu - h2, cv - h2, hT + .3), p3(cu + h2, cv - h2, hT + .3), p3(cu + h2, cv + h2, hT + .3), p3(cu - h2, cv + h2, hT + .3)); cyl(g, c, ZF + hT + 5.6, .14, .08, .7, mCr, 8); cruz(c, ZF + hT + 6.3, 1.5); } }
  /* luz cálida al pie del frente, de noche */
  for (const u of [I.u0 + 3.7, uc, I.u1 - 3.7]) { const p = Q(u, I.vl - 1); LUCES.push([p[0], p[1], ZF - .25, 6]); }
}
