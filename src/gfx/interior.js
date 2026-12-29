/* Interior de un coche: sala alta de segunda clase de un TGV M, vista desde un asiento de ventanilla.
   Copiada de las fotos de la presentación del tren (SNCF Voyageurs, Alstom, AREP y Nendo, marzo de 2025):
   · asientos 2+2 «en levitación» sobre un solo pie: banqueta y riñonera azules, respaldo alto y cabecero grandes y
     redondeados de lana gris clara, reposabrazos finos y oscuros; por detrás, carcasa crema con la mesita plegada,
     la redecilla, el asa de la esquina y la chapa roja con el número;
   · un «carré» (cuatro asientos enfrentados) con su mesa de madera clara de hojas plegables, los posavasos y la
     lámpara amarilla de pantalla redondeada, que es la seña del tren: el pasajero va sentado en uno de ellos;
   · techo blanco en bóveda con dos líneas de luz corridas sobre los portaequipajes, que son de vidrio oscuro con el
     canto cobrizo y un panel luminoso por debajo; ventanas de esquinas redondas con su junta negra y el estor a medio bajar;
   · moqueta azul jaspeada, estante de maletas al fondo, tabiques con puerta de vidrio y la pantalla de información.

   Se dibuja en una segunda pasada, con su propia cámara de plano cercano muy corto, encima del paisaje ya pintado:
   así el mundo conserva toda su precisión de profundidad y las ventanas son huecos de verdad. La sala tiene sus
   propias luces: el Sol (o la Luna) del momento, con sombras —entra por las ventanas y dibuja sus manchas sobre los
   asientos, que giran con las curvas—, un ambiente que pasa de la claridad del día al blanco cálido de las lámparas
   de noche y en los túneles, y el resplandor de la lámpara de la mesa. */
import * as THREE from 'three';
import { clamp, lerp, smooth, TAU } from '../util.js';
import { G } from './scene.js';

export const INT = { scene: null, group: null, cam: null, glass: null, screen: null, sctx: null, stex: null, car: 3, eye: [1.16, .985, 3.56], floor: 2.36, last: '', mask: null, mgroup: null, sol: null, amb: null, halo: null, mLuz: null, mDif: null, refl: null, tri: 0, rt: null, espejo: null, vidrios: [], mVid: null, mTinte: null, nOut: null, reflejo: true,
  /* ajustes de la luz de la sala: ambiente de día y de noche, rebote del suelo y Sol */
  luz: { amb: 1.5, ambN: 1.2, suelo: .72, sol: 1.25 } };
/* ventanas del piso alto: las mismas que por fuera */
export const WIN = { x0: -6.5, pitch: 1.86, w: 1.5, n: 7, z0: 2.95, z1: 3.62 };
/* semiancho exterior de la caja a cada altura (el mismo perfil que la carrocería) */
const PROF = [[1.6, 1.455], [2.5, 1.455], [3.08, 1.45], [3.56, 1.38], [4.02, 1.16], [4.25, .72], [4.32, 0]];
export function halfW(z) { for (let k = 0; k < PROF.length - 1; k++) if (z <= PROF[k + 1][0]) { const a = PROF[k], b = PROF[k + 1]; return a[1] + (b[1] - a[1]) * clamp((z - a[0]) / (b[0] - a[0]), 0, 1); } return 0; }
const inW = z => halfW(z) - .07;
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

/* ───────── piezas ───────── */
/* lote de geometría de un mismo material: todo se funde en una sola malla */
class Lote {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  add(g, col, m4) { if (m4) g.applyMatrix4(m4); const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K = g.attributes.color, b = this.p.length / 3;
    for (let k = 0; k < P.count; k++) { this.p.push(P.getX(k), P.getY(k), P.getZ(k)); this.n.push(N.getX(k), N.getY(k), N.getZ(k)); this.u.push(U ? U.getX(k) : 0, U ? U.getY(k) : 0); if (K) this.c.push(K.getX(k), K.getY(k), K.getZ(k)); else this.c.push(col[0], col[1], col[2]); }
    if (g.index) { const I = g.index.array; for (let k = 0; k < I.length; k++) this.i.push(b + I[k]); } else for (let k = 0; k < P.count; k++) this.i.push(b + k); return this; }
  /* otro lote, trasladado y —si mira hacia atrás— girado media vuelta */
  une(o, x, y, z, atras) { const b = this.p.length / 3, s = atras ? -1 : 1; for (let k = 0; k < o.p.length; k += 3) { this.p.push(o.p[k] * s + x, o.p[k + 1] * s + y, o.p[k + 2] + z); this.n.push(o.n[k] * s, o.n[k + 1] * s, o.n[k + 2]); } for (const v of o.u) this.u.push(v); for (const v of o.c) this.c.push(v); for (const v of o.i) this.i.push(b + v); return this; }
  /* las piezas que reciben luz llevan horneadas en el color la claridad que entra de lado por las ventanas (según a dónde mira cada
     cara) y la penumbra de lo que queda cerca del suelo: son cosas que viajan con el coche y así no cuestan una luz más */
  malla(mat, luz, z0) { if (!luz) for (let k = 0; k < this.p.length; k += 3) { const f = (1 + .36 * Math.max(0, Math.abs(this.n[k + 1]) * .944 + this.n[k + 2] * .33)) * (z0 === undefined ? 1 : .7 + .3 * smooth(z0 + .02, z0 + .5, this.p[k + 2])); this.c[k] *= f; this.c[k + 1] *= f; this.c[k + 2] *= f; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.castShadow = !luz; m.receiveShadow = !luz; m.frustumCulled = false; INT.tri += this.i.length / 3; return m; }
}
const caja = (w, d, h, x, y, z) => new THREE.BoxGeometry(w, d, h).translate(x, y, z);
/* esquina redonda de radio r: cuánto se mete el borde a una distancia d del extremo */
const esq = (d, r) => (d < r ? r - Math.sqrt(Math.max(0, r * r - (r - d) * (r - d))) : 0);
const romo = (d, r) => (d < r ? .12 + .88 * Math.sqrt(Math.max(0, 1 - ((r - d) / r) ** 2)) : 1);
/* estaciones a lo largo de un lomo [x, z], apretadas en los extremos (donde se redondea) y con una pareja en cada corte de color */
function estaciones0(pts, paso, cortes, basto) {
  const S = [0]; for (let k = 1; k < pts.length; k++) S.push(S[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); const L = S[S.length - 1], out = [];
  const en = s => { let k = 1; while (k < S.length - 1 && S[k] < s) k++; const f = clamp((s - S[k - 1]) / (S[k] - S[k - 1] || 1), 0, 1); return { x: lerp(pts[k - 1][0], pts[k][0], f), z: lerp(pts[k - 1][1], pts[k][1], f), s, L }; };
  const T = basto ? [0, .015, .05, .085] : [0, .008, .02, .038, .06, .085]; for (const t of T) out.push(t); for (let s = .085 + paso; s < L - .085 - paso * .4; s += paso) out.push(s); for (const t of T.slice().reverse()) out.push(L - t);
  for (const c of cortes || []) out.push(c - .0015, c + .0015); out.sort((a, b) => a - b); return out.filter((s, k) => !k || s - out[k - 1] > 1e-4).map(en);
}
/* a qué distancia del arranque pasa el lomo por la cota z */
const sDeZ = (pts, z) => { let s = 0; for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if ((a[1] - z) * (b[1] - z) <= 0 && a[1] !== b[1]) return s + l * (z - a[1]) / (b[1] - a[1]); s += l; } return s; };
/* cojín: sección de rectángulo redondeado (superelipse) que recorre un lomo en el plano x–z. E: [x, z, ancho, grueso, color] por estación */
function cojin(E, exp, ns) {
  const NS = ns || 14, e = 2 / (exp || 4), pos = [], uv = [], col = [], idx = [], n = E.length; let len = 0;
  for (let k = 0; k < n; k++) { const a = E[Math.max(0, k - 1)], b = E[Math.min(n - 1, k + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl; if (k) len += Math.hypot(E[k][0] - E[k - 1][0], E[k][1] - E[k - 1][1]);
    for (let s = 0; s <= NS; s++) { const th = s / NS * TAU, cs = Math.cos(th), sn = Math.sin(th), cy = Math.sign(cs) * Math.pow(Math.abs(cs), e) * E[k][2] / 2, cn = Math.sign(sn) * Math.pow(Math.abs(sn), e) * E[k][3] / 2; pos.push(E[k][0] - tz * cn, cy, E[k][1] + tx * cn); uv.push(s / NS * (E[k][2] + E[k][3]) * 2, len); col.push(E[k][4][0], E[k][4][1], E[k][4][2]); } }
  for (let k = 0; k < n - 1; k++) for (let s = 0; s < NS; s++) { const a = k * (NS + 1) + s, b = a + NS + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  for (const [k, sg] of [[0, -1], [n - 1, 1]]) { const c = pos.length / 3; pos.push(E[k][0], 0, E[k][1]); uv.push(0, k ? len : 0); col.push(E[k][4][0], E[k][4][1], E[k][4][2]); for (let s = 0; s < NS; s++) { const a = k * (NS + 1) + s; if (sg > 0) idx.push(c, a, a + 1); else idx.push(c, a + 1, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  /* la costura (primer y último punto de cada anillo) comparte normal */
  const N = g.attributes.normal; for (let k = 0; k < n; k++) { const a = k * (NS + 1), b = a + NS, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
const plano = g => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
const giraY = (g, a, x, y, z) => g.applyMatrix4(new THREE.Matrix4().makeRotationY(a)).translate(x, y, z);

/* ───────── el asiento ─────────
   En su propio sistema: x hacia delante, z desde el suelo, y a lo ancho. lado: hacia dónde cae el pasillo (los detalles de la esquina) */
const AZUL = C('#22446c'), GRIS = C('#b6b4ad'), GRIS2 = C('#c6c4bd'), CREMA = C('#ddd6c3'), CREMA2 = C('#ebe5d5'), MARINO = C('#15253b'), BRAZO = C('#1a2638'), NEGRO = C('#0f1319'), PIE = C('#807e79'), ROJO = C('#c3202d');
const RESP = [[.012, .44], [-.004, .54], [-.022, .64], [-.046, .76], [-.07, .87], [-.093, .97], [-.116, 1.07], [-.136, 1.15], [-.15, 1.205], [-.157, 1.235]];
const CARC = [[.41, .347], [.2, .342], [.03, .34], [-.02, .352], [-.038, .39], [-.043, .45], [-.061, .54], [-.083, .64], [-.1, .76], [-.121, .87], [-.144, .97], [-.167, 1.07], [-.187, 1.15], [-.198, 1.21], [-.203, 1.262]];
const carcX = z => { for (let k = 5; k < CARC.length; k++) if (z <= CARC[k][1]) { const a = CARC[k - 1], b = CARC[k]; return lerp(a[0], b[0], (z - a[1]) / (b[1] - a[1])); } return -.2; };
/* fino: los asientos cercanos al pasajero llevan más gajos; los del fondo, la mitad de triángulos */
function asiento(lado, fino) {
  const T = new Lote(), P = new Lote(), n1 = fino ? 14 : 8, n2 = fino ? 12 : 6, estaciones = (pts, paso, cortes) => estaciones0(pts, fino ? paso : paso * 1.8, cortes, !fino);
  /* banqueta, con el canto de delante en cascada */
  T.add(cojin(estaciones([[-.04, .405], [.1, .398], [.3, .402], [.47, .41]], .08).map(e => { const d = e.L - e.s; return [e.x, e.z, .43 - 2 * esq(d, .06), .09 * romo(d, .05), AZUL]; }), 4, n1));
  /* respaldo: riñonera azul y, de media espalda arriba, lana gris; las esquinas de arriba, redondas */
  { const sc = sDeZ(RESP, .835); T.add(cojin(estaciones(RESP, .07, [sc]).map(e => { const d = e.L - e.s; return [e.x, e.z, .43 - 2 * esq(d, .1) - .025 * (1 - smooth(0, .16, e.s)), (.08 + .02 * Math.exp(-(((e.z - .63) / .11) ** 2))) * romo(d, .045), e.s < sc ? AZUL : GRIS]; }), 4, n1)); }
  /* cabecero: una almohada ancha delante del respaldo */
  T.add(cojin(estaciones([[-.046, .985], [-.064, 1.1], [-.083, 1.218]], .05).map(e => { const d = Math.min(e.s, e.L - e.s); return [e.x, e.z, .39 - 2 * esq(d, .08), .064 * romo(d, .034), GRIS2]; }), 3.2, n1));
  /* carcasa: por debajo de la banqueta y por detrás del respaldo, algo más ancha que los cojines; marino abajo, crema en medio y gris arriba */
  { const s1 = sDeZ(CARC.slice(4), .52) + sDeZ(CARC, .39), s2 = sDeZ(CARC.slice(4), .93) + sDeZ(CARC, .39);
    P.add(cojin(estaciones(CARC, .09, [s1, s2]).map(e => { const d = e.L - e.s; return [e.x, e.z, .47 - 2 * esq(d, .11) - .05 * (1 - smooth(0, .2, e.s)), .024, e.s < s1 ? MARINO : e.s < s2 ? CREMA : GRIS]; }), 7, n2)); }
  /* reposabrazos y su apoyo */
  for (const sy of [-1, 1]) { P.add(cojin(estaciones([[-.09, .652], [.1, .662], [.31, .655]], .1).map(e => { const d = Math.min(e.s, e.L - e.s); return [e.x, e.z, .05 - 2 * esq(d, .022), .034 * romo(d, .02), BRAZO]; }), 3, fino ? 10 : 6).translate(0, sy * .238, 0)); P.add(caja(.035, .03, .22, -.06, sy * .238, .545), MARINO); }
  /* pie único, en tronco de pirámide, y su placa */
  P.add(plano(new THREE.CylinderGeometry(.075, .115, .32, 4, 1).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(.95, 1.5, 1).translate(.2, 0, .18)), PIE); P.add(caja(.36, .3, .02, .2, 0, .01), PIE);
  /* por detrás: mesita plegada con su marco, pestillo, redecilla, percha, chapa del número y asa de la esquina */
  const inc = -.185, xr = z => carcX(z) - .012;
  P.add(giraY(caja(.006, .326, .2, 0, 0, 0), inc, xr(.79) - .004, 0, .79), NEGRO); P.add(giraY(caja(.012, .31, .186, 0, 0, 0), inc, xr(.79) - .011, 0, .79), CREMA2); P.add(giraY(caja(.014, .04, .012, 0, 0, 0), inc, xr(.895) - .012, 0, .893), NEGRO);
  P.add(giraY(caja(.01, .3, .09, 0, 0, 0), inc, xr(.59) - .006, 0, .59), NEGRO); P.add(caja(.016, .02, .026, xr(1.04) - .008, 0, 1.04), NEGRO); P.add(caja(.006, .05, .018, xr(.662) - .004, lado * .1, .662), NEGRO);
  P.add(caja(.006, .05, .03, xr(1.14) - .004, lado * .185, 1.14), ROJO); P.add(caja(.03, .03, .085, xr(1.17) + .012, lado * .243, 1.17), CREMA2);
  return { T, P };
}

/* ───────── texturas ───────── */
const lienzo = (w, h, f, rx, ry) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rx) t.repeat.set(rx, ry || rx); t.anisotropy = 8; return t; };
/* lana tejida: casi blanca (el color lo pone el vértice), jaspeada y con el ligamento apenas insinuado */
const texTela = () => lienzo(128, 128, (c, w, h) => { c.fillStyle = '#e4e4e4'; c.fillRect(0, 0, w, h); for (let k = 0; k < 5200; k++) { const j = Math.random(); c.fillStyle = j < .5 ? `rgba(0,0,0,${.05 + Math.random() * .14})` : `rgba(255,255,255,${.2 + Math.random() * .4})`; c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1 + ((Math.random() * 2) | 0), 1); }
  c.strokeStyle = 'rgba(0,0,0,.05)'; c.lineWidth = 1; for (let k = -h; k < w; k += 4) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + h, h); c.stroke(); } }, 34);
const texMoqueta = () => lienzo(256, 256, (c, w, h) => { c.fillStyle = '#45586f'; c.fillRect(0, 0, w, h); for (let k = 0; k < 16000; k++) { const j = Math.random(); c.fillStyle = j < .4 ? 'rgba(30,42,60,.5)' : j < .8 ? 'rgba(104,124,148,.45)' : 'rgba(150,164,180,.35)'; c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
  c.strokeStyle = 'rgba(24,36,54,.22)'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(0, 32 + k * 64); c.lineTo(w, 32 + k * 64); c.stroke(); } }, 17.5 * 2.2, 2.9 * 2.2);
/* tablero de la mesa: dos hojas de roble claro a los lados del lomo fijo, con sus posavasos */
const texMesa = () => lienzo(256, 416, (c, w, h) => { c.fillStyle = '#1c2732'; c.fillRect(0, 0, w, h); const rr = (x, y, a, b, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + a, y, x + a, y + b, r); c.arcTo(x + a, y + b, x, y + b, r); c.arcTo(x, y + b, x, y, r); c.arcTo(x, y, x + a, y, r); c.closePath(); };
  for (const x0 of [7, 137]) { rr(x0, 8, 112, h - 16, 20); c.fillStyle = '#c6a57a'; c.fill(); c.save(); c.clip(); for (let k = 0; k < 150; k++) { c.strokeStyle = Math.random() < .5 ? `rgba(120,88,52,${.06 + Math.random() * .12})` : `rgba(232,206,160,${.08 + Math.random() * .14})`; c.lineWidth = .6 + Math.random() * 1.6; const x = x0 + Math.random() * 112; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 3, h * .3, x - 3, h * .7, x + (Math.random() - .5) * 5, h); c.stroke(); }
      c.strokeStyle = 'rgba(70,50,30,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0, h / 2); c.lineTo(x0 + 112, h / 2); c.stroke(); c.restore();
      for (const y of [h * .2, h * .8]) { c.fillStyle = '#a98a62'; c.beginPath(); c.arc(x0 + 56, y, 17, 0, 7); c.fill(); c.strokeStyle = 'rgba(60,44,28,.55)'; c.lineWidth = 2; c.stroke(); c.strokeStyle = 'rgba(240,220,180,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(x0 + 56, y + 1, 15, .3, 2.8); c.stroke(); } } });
/* lo que devuelve el vidrio de noche: las dos líneas de luz del techo, el panel del portaequipajes y la lámpara, desenfocados */
const texReflejo = () => { const t = lienzo(256, 128, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const g1 = c.createLinearGradient(0, 0, 0, h); g1.addColorStop(0, 'rgba(255,238,206,.0)'); g1.addColorStop(.1, 'rgba(255,238,206,.85)'); g1.addColorStop(.2, 'rgba(255,238,206,.12)'); g1.addColorStop(.34, 'rgba(255,232,196,.4)'); g1.addColorStop(.46, 'rgba(120,130,150,.08)'); g1.addColorStop(1, 'rgba(60,70,90,.05)'); c.fillStyle = g1; c.fillRect(0, 0, w, h);
    const g2 = c.createRadialGradient(w * .62, h * .78, 2, w * .62, h * .78, 34); g2.addColorStop(0, 'rgba(255,214,96,.9)'); g2.addColorStop(.4, 'rgba(255,196,70,.3)'); g2.addColorStop(1, 'rgba(255,190,60,0)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };

export function buildInterior() {
  const F = INT.floor, X0 = -7.25, X1 = 7.25, V = 1.6, XA = X0 - V, XB = X1 + V;   /* V: lo que se ve de cada vestíbulo tras la puerta */
  const TELA = new Lote(), PLAS = new Lote(), SALA = new Lote(), CASCO = new Lote(), BRI = new Lote(), SUELO = new Lote(), MESA = new Lote(), LUZ = new Lote(), DIF = new Lote();
  const PARED = C('#d9d8d2'), ZOCALO = C('#3b4350'), TECHO = C('#ecebe6'), MONT = C('#e2e1db'), GOMA = C('#1b1e23'), COBRE = C('#6a2f26'), METAL = C('#9a9da0'), BLANCO = C('#f3f1ea'), CALIDA = [1, .94, .8];
  /* forro a lo largo del coche con un perfil (y, z): normales hacia dentro, suaves si la pieza es curva */
  const forro = (B, prof, xa, xb, sg, col, liso) => { if (B === SALA) forro(CASCO, prof, xa, xb, sg, [0, 0, 0]); const n = prof.length, Ns = []; let len = 0;
    for (let k = 0; k < n - 1; k++) { const a = prof[k], b = prof[k + 1], dy = (b[0] - a[0]) * sg, dz = b[1] - a[1], l = Math.hypot(dy, dz) || 1; let ny = -dz / l, nz = dy / l; if (ny * (-(a[0] + b[0]) / 2 * sg) + nz * (F + .95 - (a[1] + b[1]) / 2) < 0) { ny = -ny; nz = -nz; } Ns.push([ny, nz]); }
    const vn = (k, seg) => { if (!liso) return Ns[seg]; const a = Ns[Math.max(0, k - 1)], b = Ns[Math.min(n - 2, k)], y = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(y, z) || 1; return [y / l, z / l]; };
    for (let k = 0; k < n - 1; k++) { const a = prof[k], b = prof[k + 1], base = B.p.length / 3, l = Math.hypot(b[0] - a[0], b[1] - a[1]), dy = (b[0] - a[0]) * sg, dz = b[1] - a[1], gira = (-dz * Ns[k][0] + dy * Ns[k][1]) < 0;
      for (const [q, s, kk] of [[a, len, k], [b, len + l, k + 1]]) { const nn = vn(kk, k), cc = typeof col === 'function' ? col(q[1], q[0]) : col; for (const x of [xa, xb]) { B.p.push(x, q[0] * sg, q[1]); B.n.push(0, nn[0], nn[1]); B.u.push(x, s); B.c.push(cc[0], cc[1], cc[2]); } }
      if (gira) B.i.push(base, base + 3, base + 1, base, base + 2, base + 3); else B.i.push(base, base + 1, base + 3, base, base + 3, base + 2); len += l; } };
  /* suelo: moqueta azul jaspeada, también en los vestíbulos */
  SUELO.add(caja(XB - XA, 2.9, .04, (XA + XB) / 2, 0, F - .02), [1, 1, 1]); CASCO.add(caja(XB - XA, 2.9, .04, (XA + XB) / 2, 0, F - .02), [0, 0, 0]);
  const VENT = []; for (let k = 0; k < WIN.n; k++) VENT.push([WIN.x0 + k * WIN.pitch, WIN.x0 + k * WIN.pitch + WIN.w]);
  for (const sg of [1, -1]) {
    /* pared baja: rodapié oscuro, panel claro y la repisa al pie de la ventana */
    forro(SALA, [[inW(F) - .03, F], [inW(F) - .03, F + .1]], XA, XB, sg, ZOCALO);
    forro(SALA, [[inW(F) - .028, F + .1], [inW(2.7) - .028, 2.7], [inW(2.9) - .028, 2.905], [inW(2.93) + .015, 2.932], [inW(WIN.z0) + .045, WIN.z0]], XA, XB, sg, z => (z > 2.9 ? MONT : PARED), true);
    SALA.add(caja(XB - XA, .01, .012, (XA + XB) / 2, (inW(2.9) - .031) * sg, 2.898), ZOCALO);
    /* dintel y bóveda */
    forro(SALA, [[inW(WIN.z1) + .045, WIN.z1], [inW(WIN.z1), WIN.z1 + .012], [inW(3.72), 3.72], [inW(3.86), 3.86], [inW(4), 4], [.98, 4.1], [.8, 4.155], [.55, 4.195], [.28, 4.215], [0, 4.222]], XA, XB, sg, TECHO, true);
    /* montantes entre ventanas (y la pared ciega de los vestíbulos) */
    const mont = (a, b) => forro(SALA, [[inW(WIN.z0), WIN.z0], [inW(3.08), 3.08], [inW(3.3), 3.3], [inW(3.56), 3.56], [inW(WIN.z1), WIN.z1]], a, b, sg, MONT, true);
    mont(XA, VENT[0][0]); for (let k = 0; k < WIN.n - 1; k++) mont(VENT[k][1], VENT[k + 1][0]); mont(VENT[WIN.n - 1][1], XB);
    /* ventanas: junta negra de esquinas redondas, del forro al vidrio; estor a medio bajar; percha en el montante */
    const y0 = halfW(WIN.z0) - .018, y1 = halfW(WIN.z1) - .018, hc = Math.hypot(y1 - y0, WIN.z1 - WIN.z0), ey = new THREE.Vector3(0, (y1 - y0) * sg / hc, (WIN.z1 - WIN.z0) / hc), ex = new THREE.Vector3(sg, 0, 0), ez = new THREE.Vector3().crossVectors(ex, ey);
    const rr = (s, w, h, r) => { s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); };
    VENT.forEach(([a, b], k) => { const marco = (w0, r0, w1, r1, d) => { const sh = new THREE.Shape(); rr(sh, WIN.w + w0, hc + w0, r0); const ho = new THREE.Path(); rr(ho, WIN.w + w1, hc + w1, r1); sh.holes.push(ho); return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 6 }); };
      const m4 = new THREE.Matrix4().makeBasis(ex, ey, ez).setPosition((a + b) / 2, (y0 + y1) / 2 * sg, (WIN.z0 + WIN.z1) / 2);
      /* el derrame de la ventana es del color del forro; pegada al vidrio, la junta negra */
      SALA.add(marco(.06, .04, -.03, .085, .056).translate(0, 0, .003), MONT, m4); SALA.add(marco(.0, .1, -.062, .075, .007), GOMA, m4); SALA.add(new THREE.BoxGeometry(WIN.w + .02, .028, .03).translate(0, hc / 2 + .034, .045), C('#cfcec8'), m4);
      const baja = sg > 0 && k === 4 ? 0 : [.16, .05, .22, .09, .0, .13, .07][(k * 3 + (sg > 0 ? 0 : 2)) % 7] * hc;   /* la ventana del pasajero, despejada */
      if (baja > .01) { const g = new THREE.PlaneGeometry(WIN.w - .02, baja).translate(0, hc / 2 - baja / 2, .03); SALA.add(g, BLANCO, m4); SALA.add(new THREE.BoxGeometry(WIN.w - .02, .014, .014).translate(0, hc / 2 - baja, .034), METAL, m4); }
      SALA.add(caja(.02, .024, .03, a - .18, (inW(3.42) - .012) * sg, 3.42), METAL); });
    /* portaequipajes (en el piso alto solo caben abrigos y bolsos): balda clara con el canto cobrizo, un soporte en cada
       montante y un panel de luz por debajo, sobre cada ventana; y la línea de luz corrida donde la balda se encuentra con el techo */
    const zr = 3.93, yr = inW(zr), ancho = .3, La = X1 - X0 - .06;
    SALA.add(caja(La, ancho, .016, 0, (yr - ancho / 2) * sg, zr), C('#d6d5cf')); BRI.add(caja(La, .024, .042, 0, (yr - ancho) * sg, zr + .009), COBRE);
    for (let k = 0; k <= WIN.n; k++) { const x = WIN.x0 - (WIN.pitch - WIN.w) / 2 + k * WIN.pitch; SALA.add(caja(.024, ancho - .02, .02, x, (yr - ancho / 2) * sg, zr - .018), METAL); if (k < WIN.n) LUZ.add(caja(WIN.w - .22, .14, .006, x + WIN.pitch / 2, (yr - ancho / 2 + .015) * sg, zr - .011), CALIDA); }
    LUZ.add(caja(X1 - X0 - .3, .05, .006, 0, .76 * sg, 4.152), CALIDA);
    /* rejilla de aire a lo largo del techo */
    SALA.add(caja(X1 - X0 - 1.2, .05, .004, 0, .5 * sg, 4.198), C('#b9b8b2'));
  }
  /* luz de emergencia y altavoces, en el eje del techo */
  for (let x = X0 + 1.6; x < X1 - 1; x += 3.72) { SALA.add(new THREE.CylinderGeometry(.045, .045, .006, 14).rotateX(Math.PI / 2).translate(x, 0, 4.217), C('#a9a8a2')); LUZ.add(caja(.22, .05, .006, x + 1.86, 0, 4.217), CALIDA); }
  /* tabiques: paños claros a los lados de la puerta de vidrio, marco oscuro, dintel, la señal verde de salida y el fondo del vestíbulo */
  for (const x of [X0, X1]) { const d = x < 0 ? 1 : -1;
    for (const sg of [1, -1]) { SALA.add(caja(.05, 1.0, 1.9, x, sg * .93, F + .95), C('#dcdad2')); SALA.add(caja(.07, .05, 1.74, x + d * .005, sg * .425, F + .87), GOMA); BRI.add(caja(.02, .03, .9, x + d * .045, sg * .34, F + 1.05), METAL); }
    SALA.add(caja(.07, .9, .05, x + d * .005, 0, F + 1.765), GOMA); SALA.add(caja(.05, 2.9, .5, x, 0, 4.03), C('#dcdad2')); LUZ.add(caja(.012, .2, .07, x + d * .03, .0, F + 1.83), [.2, 1.1, .45]);
    SALA.add(caja(.05, 2.9, 1.95, x - d * V, 0, F + .97), C('#8d9198')); CASCO.add(caja(.05, 2.9, 1.95, x - d * V, 0, F + .97), [0, 0, 0]); SALA.add(caja(.02, .78, 1.8, x - d * (V - .04), 0, F + .9), C('#565c66')); }
  /* asientos: filas hacia delante a 93 cm y dos «carrés» con mesa; el pasajero va en el de la izquierda, junto a la ventana */
  const A = { 1: asiento(1, true), '-1': asiento(-1, true), 2: asiento(1, false), '-2': asiento(-1, false) }, pon = (x, y, atras) => { const lado = (y > 0 ? -1 : 1) * (atras ? -1 : 1), s = A[lado * (Math.abs(x - INT.eye[0]) < 3.3 ? 1 : 2)]; TELA.une(s.T, x, y, F, atras); PLAS.une(s.P, x, y, F, atras); };
  const fila = r => -6.35 + r * .93, MESAS = [], HALO = [];
  /* chapas con los números de los asientos, en el dintel sobre cada pareja */
  const NUM = new Lote(), chapas = [], chapa = (x, sg, a) => { const k = chapas.length, z = 3.685, dy = inW(3.72) - inW(3.65), l = Math.hypot(dy, .07), g = new THREE.PlaneGeometry(.12, .03), U = g.attributes.uv; chapas.push(a + '  ·  ' + (a + 1));
    for (let i = 0; i < 4; i++) U.setXY(i, ((k & 3) + U.getX(i)) / 4, 1 - ((k >> 2) + 1 - U.getY(i)) / 8);
    const ex = new THREE.Vector3(sg, 0, 0), ey = new THREE.Vector3(0, dy * sg / l, .07 / l); NUM.add(g, [1, 1, 1], new THREE.Matrix4().makeBasis(ex, ey, new THREE.Vector3().crossVectors(ex, ey)).setPosition(x, (inW(z) - .004) * sg, z)); };
  for (let r = 0; r < 14; r++) for (const y of [-.985, -.505, .505, .985]) { const izq = y > 0; if (izq ? (r === 9 || r === 10 || r === 13) : (r === 11 || r === 12)) continue; pon(fila(r), y, false); if (Math.abs(y) > .9) chapa(fila(r) + .1, izq ? 1 : -1, 61 + 4 * r + (izq ? 0 : 2)); }
  for (const [x, sg] of [[fila(8) + 1.95, 1], [fila(10) + 1.95, -1]]) { pon(x, sg * .505, true); pon(x, sg * .985, true); MESAS.push([x - .975, sg]); chapa(x - .1, sg, sg > 0 ? 97 : 107); }
  /* mesa del carré: canto oscuro redondeado, tablero de roble, pie con las tomas y la lámpara junto a la ventana */
  const AMA = C('#f0b414'), torno = pts => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), 28).rotateX(Math.PI / 2);
  MESAS.forEach(([x, sg], k) => { const zt = F + .72, yc = sg * .83, sh = new THREE.Shape(), w = .64, l = 1.06, r = .07; sh.moveTo(-w / 2 + r, -l / 2); sh.lineTo(w / 2 - r, -l / 2); sh.quadraticCurveTo(w / 2, -l / 2, w / 2, -l / 2 + r); sh.lineTo(w / 2, l / 2 - r); sh.quadraticCurveTo(w / 2, l / 2, w / 2 - r, l / 2); sh.lineTo(-w / 2 + r, l / 2); sh.quadraticCurveTo(-w / 2, l / 2, -w / 2, l / 2 - r); sh.lineTo(-w / 2, -l / 2 + r); sh.quadraticCurveTo(-w / 2, -l / 2, -w / 2 + r, -l / 2);
    BRI.add(new THREE.ExtrudeGeometry(sh, { depth: .024, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 6 }).translate(x, yc, zt - .03), C('#1c2732'));
    MESA.add(new THREE.PlaneGeometry(w - .03, l - .03).translate(x, yc, zt + .0012), [1, 1, 1]);
    PLAS.add(caja(.09, .34, .69, x, sg * .93, F + .345), C('#232d3a')); PLAS.add(caja(.2, .5, .02, x, sg * .93, F + .01), C('#232d3a')); for (const dz of [.0, .07]) PLAS.add(caja(.006, .05, .04, x - .047, sg * .93, F + .5 + dz), C('#c9c7c0'));
    const ly = sg * 1.2, z0 = zt + .0012; BRI.add(caja(.1, .1, .012, x, ly, z0 + .006), NEGRO); BRI.add(torno([[.03, .012], [.026, .03], [.019, .1], [.017, .178]]).translate(x, ly, z0), AMA);
    BRI.add(torno([[.062, .176], [.073, .18], [.078, .196], [.076, .214], [.066, .23], [.046, .24], [.02, .245], [0, .246]]).translate(x, ly, z0), AMA); DIF.add(torno([[0, .166], [.035, .168], [.056, .173], [.064, .179]]).translate(x, ly, z0), [1, 1, 1]);
    HALO.push([x, ly - sg * .14, z0 + .003]);
    /* sobre la mesa: un vaso de café con su tapa y su faja de cartón y, en la del pasajero, el teléfono y una libreta */
    const vx = x + (k ? .155 : -.155), vy = sg * 1.139, eje = (a, b, h, ab) => new THREE.CylinderGeometry(a, b, h, 20, 1, !!ab).rotateX(Math.PI / 2);
    PLAS.add(eje(.04, .03, .1).translate(vx, vy, z0 + .05), C('#f2f0ea')); PLAS.add(eje(.0382, .0342, .04, 1).translate(vx, vy, z0 + .05), C('#b48d5e')); PLAS.add(eje(.042, .042, .01).translate(vx, vy, z0 + .105), C('#2a2522')); PLAS.add(eje(.033, .036, .01).translate(vx, vy, z0 + .114), C('#2a2522'));
    if (!k) { BRI.add(new THREE.BoxGeometry(.075, .155, .008).rotateZ(.35).translate(x - .17, sg * .7, z0 + .004), C('#0b0d11'));
      const lib = (w, d, h, dz, col, dx) => PLAS.add(new THREE.BoxGeometry(w, d, h).translate(dx || 0, 0, 0).rotateZ(-.2).translate(x + .16, sg * .74, z0 + dz), C(col));
      lib(.15, .21, .003, .0015, '#b5472f'); lib(.144, .204, .012, .009, '#efeadb'); lib(.15, .21, .004, .017, '#b5472f'); lib(.007, .212, .0045, .0172, '#1a1a1c', .05); } });
  /* estante de maletas al fondo, a la izquierda: dos baldas de chapa perforada, aros negros y tres bultos */
  { const x = 6.62, y = .95; for (const z of [F + .38, F + .98]) { PLAS.add(caja(1.02, .78, .022, x, y, z), METAL); PLAS.add(caja(1.02, .03, .05, x, y - .39, z + .012), C('#c7c9cb')); }
    for (const dx of [-.5, .5]) { PLAS.add(caja(.03, .03, 1.5, x + dx, y - .38, F + .75), GOMA); PLAS.add(caja(.03, .03, 1.5, x + dx, y + .36, F + .75), GOMA); } for (const z of [F + .38, F + .98]) BRI.add(new THREE.TorusGeometry(.17, .012, 6, 14, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(x, y - .37, z + .012), GOMA);
    const maleta = (w, d, h, dx, dy, z, col) => { const s = new THREE.Shape(), r = .04; s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
      BRI.add(new THREE.ExtrudeGeometry(s, { depth: d - .03, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2, curveSegments: 4 }).rotateX(Math.PI / 2).translate(x + dx, y + dy + d / 2 - .015, z + h / 2), col); };
    maleta(.62, .26, .4, -.12, -.2, F + .992, C('#e9b21c')); maleta(.5, .24, .34, .1, .14, F + .392, C('#24508c')); maleta(.36, .2, .3, -.28, .16, F + .392, C('#7a1f2a')); }

  /* ── materiales y mallas ── */
  /* casi toda la sala es mate (lana, plástico granulado, moqueta): un material sencillo, de una sola cara, que cuesta poco aunque
     llene la pantalla; el brillo queda para lo que de verdad brilla: la mesa, la lámpara, los cantos y las maletas */
  const mate = o => new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true, fog: false }, o)), std = o => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide, fog: false }, o));
  const mTela = mate({ map: texTela() }), mPlas = mate({}), mSuelo = mate({ map: texMoqueta() }), mBri = std({ roughness: .24, metalness: .05, envMapIntensity: .5 }), mMesa = std({ map: texMesa(), roughness: .42, envMapIntensity: .18, side: THREE.FrontSide });
  mMesa.map.wrapS = mMesa.map.wrapT = THREE.ClampToEdgeWrapping;
  const mLuz = INT.mLuz = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), mDif = INT.mDif = new THREE.MeshStandardMaterial({ color: 0xfff6e2, emissive: 0xffdf9a, emissiveIntensity: 1.2, roughness: .7, side: THREE.DoubleSide, fog: false });
  const group = INT.group = new THREE.Group(); group.matrixAutoUpdate = false; INT.tri = 0;
  /* primero lo cercano (asientos y mesas) y al final el fondo (paredes, techo y suelo): así casi nada se pinta dos veces */
  { const tablero = MESA.malla(mMesa), sala = SALA.malla(mPlas, false, F), suelo = SUELO.malla(mSuelo); tablero.castShadow = false; sala.renderOrder = suelo.renderOrder = 1;
    const tn = lienzo(512, 256, c => { c.fillStyle = '#222932'; c.fillRect(0, 0, 512, 256); c.font = '600 21px "Barlow Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f1eee6'; chapas.forEach((t, k) => c.fillText(t, (k & 3) * 128 + 64, (k >> 2) * 32 + 17)); }), num = NUM.malla(mate({ map: tn })); num.castShadow = false; num.renderOrder = 1;
    group.add(TELA.malla(mTela, false, F), PLAS.malla(mPlas, false, F), BRI.malla(mBri, false, F), tablero, sala, suelo, num, LUZ.malla(mLuz, true), DIF.malla(mDif, true)); }
  /* máscara: la cáscara de la sala (suelo, paredes, bóveda y fondos) se dibuja antes que el paisaje, sin color y con la profundidad
     pegada al plano cercano; así el paisaje solo se pinta donde de verdad se ve, por las ventanas, y la sala casi no cuesta cuadros */
  INT.mask = new THREE.Scene(); INT.mgroup = new THREE.Group(); INT.mgroup.matrixAutoUpdate = false; INT.mask.add(INT.mgroup);
  INT.mgroup.add(CASCO.malla(new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: 'void main() { gl_FragDepth = 0.0; gl_FragColor = vec4( 0.0 ); }', colorWrite: false, side: THREE.DoubleSide }), true));
  /* vidrios. Los del lado del pasajero son cristal de verdad: se ve a través, con un tinte leve, y devuelven la sala reflejada
     (la misma sala, dibujada en espejo respecto al plano del vidrio en una textura, que el cristal suma según el ángulo con que se
     mira: casi nada de frente, mucho en rasante; de día es un fantasma sobre el paisaje y de noche, un espejo) y el polvo y los
     regueros del lavado, que se encienden cuando les da el Sol. Los del otro lado y las puertas de los tabiques, un velo y un reflejo pintado */
  { const pos = [], uv = [], paño = (sg, P, U) => { for (const [a, b] of VENT) { const y0 = (halfW(WIN.z0) - .012) * sg, y1 = (halfW(WIN.z1) - .012) * sg; P.push(a, y0, WIN.z0, b, y0, WIN.z0, b, y1, WIN.z1, a, y0, WIN.z0, b, y1, WIN.z1, a, y1, WIN.z1); U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); } }; paño(-1, pos, uv);
    const gv = new THREE.BufferGeometry(); gv.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gv.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const pp = pos.slice(); for (const x of [X0, X1]) pp.push(x, -.4, F, x, .4, F, x, .4, F + 1.74, x, -.4, F, x, .4, F + 1.74, x, -.4, F + 1.74);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); INT.glass = new THREE.MeshBasicMaterial({ color: 0xa8cfe0, transparent: true, opacity: .07, side: THREE.DoubleSide, depthWrite: false, fog: false }); const mg = new THREE.Mesh(g, INT.glass); mg.renderOrder = 2; mg.frustumCulled = false; group.add(mg);
    INT.refl = new THREE.MeshBasicMaterial({ map: texReflejo(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false }); const mr = new THREE.Mesh(gv, INT.refl); mr.renderOrder = 3; mr.frustumCulled = false; group.add(mr);
    /* lado del pasajero: plano del vidrio (punto y normal hacia fuera), su matriz de reflexión y los dos paños (tinte y reflejo) */
    const pl = [], ul = []; paño(1, pl, ul); const ya = halfW(WIN.z0) - .012, yb = halfW(WIN.z1) - .012, dl = Math.hypot(yb - ya, WIN.z1 - WIN.z0), ny = (WIN.z1 - WIN.z0) / dl, nz = (ya - yb) / dl, d = ya * ny + WIN.z0 * nz;
    INT.nOut = new THREE.Vector3(0, ny, nz); INT.espejo = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1 - 2 * ny * ny, -2 * ny * nz, 2 * d * ny, 0, -2 * ny * nz, 1 - 2 * nz * nz, 2 * d * nz, 0, 0, 0, 1);
    const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(pl, 3)); gl.setAttribute('uv', new THREE.Float32BufferAttribute(ul, 2)); const nn = []; for (let k = 0; k < pl.length / 3; k++) nn.push(0, ny, nz); gl.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
    INT.mTinte = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(.87, .925, .9, THREE.SRGBColorSpace), blending: THREE.MultiplyBlending, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false }); const mt = new THREE.Mesh(gl, INT.mTinte); mt.renderOrder = 2; mt.frustumCulled = false; group.add(mt);
    const medio = G.renderer.capabilities.isWebGL2 && (G.renderer.extensions.has('EXT_color_buffer_float') || G.renderer.extensions.has('EXT_color_buffer_half_float'));
    INT.rt = new THREE.WebGLRenderTarget(640, 320, { type: medio ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    /* polvo y regueros: velo más denso abajo y en las esquinas, manchas blandas y los chorretones verticales del túnel de lavado */
    const tp = lienzo(256, 128, (c, w, h) => { const R = (n => () => { n = (n * 16807) % 2147483647; return n / 2147483647; })(9173); c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
      const g1 = c.createLinearGradient(0, 0, 0, h); g1.addColorStop(0, 'rgba(255,255,255,.10)'); g1.addColorStop(.3, 'rgba(255,255,255,.03)'); g1.addColorStop(.75, 'rgba(255,255,255,.07)'); g1.addColorStop(1, 'rgba(255,255,255,.3)'); c.fillStyle = g1; c.fillRect(0, 0, w, h);
      for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) { const g2 = c.createRadialGradient(x, y, 2, x, y, 70); g2.addColorStop(0, 'rgba(255,255,255,.3)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); }
      for (let k = 0; k < 26; k++) { const x = R() * w, y = R() * h, r = 8 + R() * 30, g2 = c.createRadialGradient(x, y, 1, x, y, r); g2.addColorStop(0, `rgba(255,255,255,${.03 + R() * .07})`); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g2; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
      for (let k = 0; k < 60; k++) { const x = R() * w, y0 = R() * h * .5, l = 16 + R() * 70; c.fillStyle = `rgba(255,255,255,${.02 + R() * .06})`; c.fillRect(x, y0, 1 + R() * 1.4, l); } });
    tp.wrapS = tp.wrapT = THREE.ClampToEdgeWrapping;
    INT.mVid = new THREE.ShaderMaterial({ uniforms: { tRef: { value: INT.rt.texture }, tPol: { value: tp }, uRes: { value: new THREE.Vector2(1, 1) }, uK: { value: 1.8 }, uLuz: { value: new THREE.Color(0, 0, 0) } },
      vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform sampler2D tRef; uniform sampler2D tPol; uniform vec2 uRes; uniform float uK; uniform vec3 uLuz; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main() { vec2 s = gl_FragCoord.xy / uRes, e = 1.5 / uRes;
          vec3 r = ( texture2D( tRef, s ).rgb * 2.0 + texture2D( tRef, s + vec2( e.x, 0.0 ) ).rgb + texture2D( tRef, s - vec2( e.x, 0.0 ) ).rgb + texture2D( tRef, s + vec2( 0.0, e.y ) ).rgb + texture2D( tRef, s - vec2( 0.0, e.y ) ).rgb ) / 6.0;
          float c = abs( dot( normalize( vN ), normalize( vV ) ) ), f = 0.05 + 0.95 * pow( 1.0 - c, 5.0 );
          gl_FragColor = vec4( min( r, vec3( 4.0 ) ) * ( uK * f ) + uLuz * texture2D( tPol, vUv ).r, 1.0 );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`, blending: THREE.AdditiveBlending, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false });
    const mv = new THREE.Mesh(gl, INT.mVid); mv.renderOrder = 3; mv.frustumCulled = false; group.add(mv); INT.vidrios = [mg, mr, mt, mv]; }
  /* la lámpara de la mesa no es una luz de verdad: su resplandor es una mancha cálida pintada sobre el tablero, que se aviva de noche */
  { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, 'rgba(255,214,140,1)'); gr.addColorStop(.25, 'rgba(255,200,120,.55)'); gr.addColorStop(.6, 'rgba(255,190,110,.15)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; INT.halo = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (const [x, y, z] of HALO) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62), INT.halo); m.position.set(x, y, z); m.renderOrder = 1; m.frustumCulled = false; group.add(m); } }
  /* pantallas de información, colgadas del techo ante cada tabique */
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; INT.sctx = cv.getContext('2d'); INT.stex = new THREE.CanvasTexture(cv); INT.stex.colorSpace = THREE.SRGBColorSpace; INT.stex.anisotropy = 8;
    const mp = new THREE.MeshBasicMaterial({ map: INT.stex, fog: false, toneMapped: false }), caj = new Lote();
    for (const [x, d] of [[X1 - .5, -1], [X0 + .5, 1]]) { caj.add(caja(.05, .52, .22, x, 0, 4.075), NEGRO); caj.add(caja(.04, .1, .04, x, 0, 4.2), NEGRO); const m = new THREE.Mesh(new THREE.PlaneGeometry(.47, .176), mp); m.position.set(x + d * .027, 0, 4.075); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, d, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(d, 0, 0))); m.frustumCulled = false; group.add(m); if (d < 0) INT.screen = m; }
    group.add(caj.malla(mBri)); }
  /* ── luces ── */
  INT.scene = new THREE.Scene(); INT.scene.add(group);
  INT.amb = new THREE.HemisphereLight(0xffffff, 0x8a8f98, 1); INT.scene.add(INT.amb);
  const s = INT.sol = new THREE.DirectionalLight(0xffffff, 3); /* el mapa de sombras es una tira: largo como el coche y estrecho como su sección (la cámara de sombras se orienta con el eje del coche) */
  s.castShadow = true; s.shadow.mapSize.set(512, 2048); s.shadow.bias = -.0016; s.shadow.normalBias = .012; const c = s.shadow.camera; c.left = -2; c.right = 2; c.bottom = -9.4; c.top = 9.4; c.near = 22; c.far = 42; c.updateProjectionMatrix(); INT.scene.add(s, s.target);
  INT.cam = new THREE.PerspectiveCamera(62, 16 / 9, .04, 80);
  return group;
}
/* texto de la pantalla: solo se repinta cuando cambia */
export function screenText(a, b) {
  const key = a + '|' + b; if (key === INT.last) return; INT.last = key; const c = INT.sctx; c.fillStyle = '#0b0f17'; c.fillRect(0, 0, 512, 192); c.fillStyle = '#b8173f'; c.fillRect(0, 0, 512, 34); c.fillStyle = '#f6f2ea'; c.textBaseline = 'middle'; c.font = '600 22px "Barlow Condensed","Arial Narrow",sans-serif'; c.fillText('PEREIRA  ›  MANIZALES', 18, 18); c.textAlign = 'right'; c.fillText('COCHE 4 · SALA ALTA', 494, 18); c.textAlign = 'left';
  c.fillStyle = '#f2efe6'; c.font = '700 56px "Barlow Condensed","Arial Narrow",sans-serif'; c.fillText(a, 18, 86); c.fillStyle = '#ffd24a'; c.font = '600 38px "Barlow Condensed","Arial Narrow",sans-serif'; c.fillText(b, 18, 150); INT.stex.needsUpdate = true;
}
/* luz de la sala: de día manda la claridad de las ventanas y el Sol, que entra con sus sombras; de noche y en túnel, las lámparas */
const centro = new THREE.Vector3(), tinte = new THREE.Color();
export function interiorLight(night, tunnel) {
  const k = Math.max(night, tunnel), e = INT.group.matrix.elements; centro.set(e[12] + e[8] * 3.3, e[13] + e[9] * 3.3, e[14] + e[10] * 3.3);
  const L = INT.luz;
  INT.sol.shadow.camera.up.set(e[0], e[1], e[2]); INT.sol.target.position.copy(centro); INT.sol.position.copy(centro).addScaledVector(G.sunDir, 32); INT.sol.target.updateMatrixWorld(); INT.sol.color.copy(G.sun.color); INT.sol.intensity = G.sun.intensity * (1 - tunnel) * (1 - .8 * night) * L.sol;
  INT.amb.color.setRGB(lerp(1, 1, k), lerp(1, .9, k), lerp(1.03, .76, k)); INT.amb.groundColor.setRGB(lerp(1, .9, k) * L.suelo, lerp(1, .8, k) * L.suelo, lerp(1.05, .68, k) * L.suelo); INT.amb.intensity = lerp(L.amb, L.ambN, k);
  INT.mLuz.color.setRGB(lerp(1, 1.5, k), lerp(1, 1.45, k), lerp(1, 1.35, k)); INT.mDif.emissiveIntensity = lerp(1.1, 2.6, k); INT.halo.opacity = .1 + .8 * k;
  INT.glass.opacity = .07 + .1 * k; INT.refl.opacity = .04 + .46 * k * k; INT.scene.environment = G.scene.environment;
  /* el cristal del pasajero: cuánto devuelve (de día poco, de noche es un espejo) y cuánta luz recibe el polvo (el Sol, si da en ese costado, y algo del cielo) */
  nrm.copy(INT.nOut).transformDirection(INT.group.matrix); const da = Math.max(0, nrm.dot(G.sunDir)) * (1 - tunnel) * (1 - night), u = INT.mVid.uniforms;
  u.uK.value = lerp(.75, 6, k);   /* de día la sala es mucho más oscura que la calle: su reflejo pesa poco */ u.uLuz.value.copy(G.sun.color).multiplyScalar(G.sun.intensity * da * .022 + .012 * (1 - k)); INT.mTinte.color.setRGB(lerp(.87, .8, k), lerp(.925, .86, k), lerp(.9, .84, k), THREE.SRGBColorSpace);
}
/* la sala en espejo, para el cristal del pasajero: se dibuja en su textura con la misma cámara y el grupo reflejado respecto al
   plano del vidrio; por los huecos de las ventanas de enfrente asoma la claridad de fuera */
const mGuarda = new THREE.Matrix4(), cGuarda = new THREE.Color(), v2 = new THREE.Vector2(), nrm = new THREE.Vector3(), cFuera = new THREE.Color();
export function reflejoSala(r, night, tunnel) {
  if (!INT.reflejo) { INT.mVid.uniforms.uK.value = 0; return; }   /* TGV.INT.reflejo = false lo apaga (para medir lo que cuesta) */
  const rt = INT.rt, db = r.getDrawingBufferSize(v2), w = Math.max(64, Math.round(db.x * .5)), h = Math.max(64, Math.round(db.y * .5)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h); INT.mVid.uniforms.uRes.value.set(db.x, db.y);
  const k = Math.max(night, tunnel), a = r.getClearAlpha(); r.getClearColor(cGuarda); cFuera.setRGB(lerp(.62, .004, k), lerp(.74, .005, k), lerp(.9, .009, k));
  mGuarda.copy(INT.group.matrix); INT.group.matrix.multiply(INT.espejo); INT.group.matrixWorldNeedsUpdate = true; for (const m of INT.vidrios) m.visible = false;
  const rtAntes = r.getRenderTarget(); r.setRenderTarget(rt); r.setClearColor(cFuera, 1); r.clear(); r.render(INT.scene, INT.cam); r.setRenderTarget(rtAntes);   /* vuelve al lienzo en curso (el del posproceso, gfx/post.js, o la pantalla) */ r.setClearColor(cGuarda, a);
  INT.group.matrix.copy(mGuarda); INT.group.matrixWorldNeedsUpdate = true; for (const m of INT.vidrios) m.visible = true;
}
