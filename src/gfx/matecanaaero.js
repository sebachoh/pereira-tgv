/* Aeropuerto Internacional Matecaña: el campo de vuelo (pista 08/26, calles de rodaje, plataforma, marcas, luces, cerca).
   La terminal, la torre y los hangares van en matecanaedif.js; los aviones y los vehículos, en matecanaavion.js; el suelo
   y el entorno, en matecana.js.

   Comprobado con la foto aérea de Esri, OpenStreetMap y las cotas del IGAC:
   · la pista: 2 028 m de pavimento entre cabeceras y 45 m de ancho, rumbo 072° (08/26), de 1 324 m en el umbral 08 a
     1 347 m en el extremo oriental; el pavimento (pista, rodajes A, B y C, calle paralela, plataformas y las dos raquetas
     de giro) es la «zona dura» del IGAC, con sus isletas de pasto;
   · las marcas, tal como se ven desde el aire: barra y doce fajas de umbral en cada cabecera, los números 08 y 26, eje a
     trazos de 30 m, bloques de zona de contacto a 150 m, y el umbral 26 desplazado unos 115 m, con sus tres flechas (dos
     en el lado del 08, donde lo que hay antes del umbral es la raqueta de giro);
   · los seis puestos de la plataforma frente a la terminal (8 a 13), las cuatro puertas con pasarela (8 a 11), las
     posiciones de espera, las tres mangas de viento y los dos PAPI, en el sitio que les da OpenStreetMap;
   · el muro de contención del costado sur, sobre la avenida 30 de Agosto (se ve en Street View, con la cerca encima).
   Aproximado: las luces (de borde cada 60 m, de umbral y de extremo, azules de rodaje, aproximación del 26), el trazado
   de la cerca del lado aire (por el borde de la explanada y entre los edificios), las marcas de plataforma más allá de
   las líneas de guía y los números de puesto, el desgaste del pavimento y la altura del muro sur. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';
import { Buf } from './victoria.js';
import { tex } from './landmarks.js';
import { MAT_DATA as D } from './matecanadata.js';
import { so, aSO, LP, TX, TY, U26, C, pares, rnd, Luces, tiende, enPlataforma, dentro } from './matecanaeje.js';
import { nivelaEdif, siembraEdif, buildEdif, VIAS_EDIF } from './matecanaedif.js';
import { buildAviones } from './matecanaavion.js';

/* calles del mapa que no se dibujan como calle: el viaducto de salidas y la calle baja de la terminal (matecanaedif.js) */
export const VIAS_AERO = new Set(VIAS_EDIF);
/* dentro del aeropuerto (el recinto del mapa más el frente de la terminal y sus parqueaderos) no se siembra bosque suelto */
const PERI = pares(D.aero.perimetro);
export const enAeropuerto = (x, y) => { const q = aSO(x, y); return (q[0] > 1040 && q[0] < 1470 && q[1] > 236 && q[1] < 352) || dentro(PERI, x, y); };
/* las calles de servicio que van sobre la losa de la plataforma tampoco: allí son dos rayas blancas pintadas */
export const sobreLosa = P => { const m = P[P.length >> 1]; return enPlataforma(m[0], m[1]) && enPlataforma(P[0][0], P[0][1]) && enPlataforma(P[P.length - 1][0], P[P.length - 1][1]); };
const BLANCO = C(0xe9e9e4), AMARILLO = C(0xe2b91c);

export function nivelaAero(aplana, suelo) { nivelaEdif(aplana, suelo); }
export function siembraAero(suelo) { siembraEdif(suelo); }

export function buildAero(root, ctx) {
  const suelo = ctx.suelo, muestreo = ctx.muestreo, AE = D.aero, R = rnd(2031), g = new THREE.Group(); g.name = 'aeropuerto'; let tri = 0;
  const add = (m, nombre, lejos) => { if (!m) return; m.name = nombre; m.userData.lejos = lejos === undefined ? 6000 : lejos; tri += m.geometry.index ? m.geometry.index.count / 3 : 0; g.add(m); };
  const z3 = (p, dz) => [p[0], p[1], suelo(p[0], p[1]) + (dz || 0)];

  /* ── pavimentos: el asfalto de pista y rodajes y las losas de las plataformas, tendidos sobre el suelo ── */
  const tAsf = tex(512, 512, (c, w, h) => { c.fillStyle = '#3b3c3f'; c.fillRect(0, 0, w, h); for (let k = 0; k < 9000; k++) { c.fillStyle = R() < .5 ? 'rgba(12,12,14,.22)' : 'rgba(150,150,148,.08)'; c.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
    for (let k = 0; k < 60; k++) { c.fillStyle = 'rgba(20,20,22,.10)'; c.fillRect(0, R() * h, w, 2 + R() * 10); } for (let k = 0; k < 26; k++) { c.fillStyle = 'rgba(120,120,118,.10)'; c.fillRect(R() * w, R() * h, 40 + R() * 160, 1.5); } });
  const tLosa = tex(512, 512, (c, w, h) => { c.fillStyle = '#8b8b86'; c.fillRect(0, 0, w, h); for (let k = 0; k < 7000; k++) { c.fillStyle = R() < .5 ? 'rgba(40,40,40,.10)' : 'rgba(230,230,225,.08)'; c.fillRect(R() * w, R() * h, 1 + R() * 5, 1 + R() * 5); }
    for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(30,30,32,.10)'; c.beginPath(); c.ellipse(R() * w, R() * h, 10 + R() * 40, 6 + R() * 20, R() * 3, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(30,30,30,.45)'; for (const q of [0, w / 2]) { c.fillRect(q, 0, 3, h); c.fillRect(0, q, w, 3); } });
  for (const t of [tAsf, tLosa]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  const mAsf = new THREE.MeshStandardMaterial({ map: tAsf, roughness: .93, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -9 });
  const mLosa = new THREE.MeshStandardMaterial({ map: tLosa, roughness: .9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  const uvP = k => (x, y) => { const q = aSO(x, y); return [q[0] / k, q[1] / k]; };
  { const BA = new Buf(), BL = new Buf(), pav = AE.pavimento.map(p => ({ t: p[0], c: p[1], h: p[2], P: pares(p.slice(3)) })), huecos = pav.filter(p => p.h).map(p => p.P);
    for (const p of pav) { if (!p.c || p.h) continue; if (p.t === 2) tiende(BA, p.P, huecos, .1, uvP(36), suelo); else tiende(BL, p.P, [], .07, uvP(15), suelo); }
    for (const P of AE.plataforma) tiende(BL, pares(P), [], .05, uvP(15), suelo);   /* la plataforma de hoy, hasta el solar de la terminal vieja */
    add(BA.mesh(mAsf, false, 1), 'asfalto', 0); add(BL.mesh(mLosa, false, 1), 'plataforma', 0); }

  /* ── marcas ── */
  const BM = new Buf(), mMarca = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -18 }), DZ = .16;
  /* faja en ejes de pista, partida cada 12 m para que siga el perfil */
  const faja = (s0, s1, o0, o1, col) => { const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 12)); for (let k = 0; k < n; k++) { const a = lerp(s0, s1, k / n), b = lerp(s0, s1, (k + 1) / n); BM.quad(z3(so(a, o0), DZ), z3(so(b, o0), DZ), z3(so(b, o1), DZ), z3(so(a, o1), DZ), null, col || BLANCO); } };
  /* línea a lo largo de una polilínea del mapa */
  const linea = (P, w, col, dz, paso) => { const S = muestreo(P, paso || 4); for (let k = 1; k < S.length; k++) { const a = S[k - 1], b = S[k], h = w / 2; BM.quad(z3([a[0] + a[4] * h, a[1] - a[3] * h], dz || DZ), z3([b[0] + b[4] * h, b[1] - b[3] * h], dz || DZ), z3([b[0] - b[4] * h, b[1] + b[3] * h], dz || DZ), z3([a[0] - a[4] * h, a[1] + a[3] * h], dz || DZ), null, col); } };
  /* flecha de umbral desplazado: asta y punta, apuntando hacia sg */
  const flecha = (s, sg, L) => { faja(s, s + sg * (L - 9), -.45, .45); const a = s + sg * (L - 9), b = s + sg * L; BM.tri(z3(so(a, -4.2 * sg), DZ), z3(so(b, 0), DZ), z3(so(a, 4.2 * sg), DZ), null, BLANCO); faja(a - sg * 1.2, a, -4.2, -2.6); faja(a - sg * 1.2, a, 2.6, 4.2); };
  for (const [s0, sg] of [[4, 1], [U26, -1]]) {
    faja(s0 - sg * 1.8, s0 + sg * 1.8, -22, 22);                                                        /* barra de umbral */
    for (let k = 0; k < 6; k++) for (const lado of [-1, 1]) { const oc = lado * (2.7 + k * 3.6); faja(s0 + sg * 6, s0 + sg * 36, oc - .9, oc + .9); }   /* doce fajas */
    for (const lado of [-1, 1]) for (let k = 0; k < 4; k++) faja(s0 + sg * 150, s0 + sg * 172.5, lado * (9 + k * 2.4), lado * (10.5 + k * 2.4));   /* zona de contacto a 150 m */
    for (const lado of [-1, 1]) { faja(s0 + sg * 300, s0 + sg * 345, lado * 9, lado * 16.5); for (let k = 0; k < 2; k++) faja(s0 + sg * 450, s0 + sg * 472.5, lado * (9 + k * 3), lado * (10.8 + k * 3)); faja(s0 + sg * 600, s0 + sg * 622.5, lado * 9, lado * 10.8); }
  }
  for (let s = 78; s + 30 < U26 - 60; s += 50) faja(s, s + 30, -.45, .45);                               /* eje */
  flecha(-88, 1, 26); flecha(-40, 1, 27); flecha(U26 + 78, -1, 52); flecha(U26 + 28, -1, 18 + 9); flecha(LP + 34, -1, 30);
  /* raqueta del 08: la línea amarilla de giro */
  { const P = []; for (let k = 0; k <= 22; k++) { const a = Math.PI * (.5 + k / 22 * 1.02); P.push(so(-96 + Math.cos(a) * 16, -20 + Math.sin(a) * 19)); } P.push(so(-70, -33), so(-48, -20), so(-28, -4), so(-12, 0)); linea(P, .35, AMARILLO); }
  /* números de cabecera, cada uno en su lienzo (se leen llegando) */
  const tNum = tex(512, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ecece6'; c.font = 'bold 250px Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('08', w / 4, h / 2 + 14); c.fillText('26', w * 3 / 4, h / 2 + 14); });
  const BN = new Buf();
  { /* el pie de las cifras hacia quien aterriza: el 08 se lee yendo al oriente, el 26 yendo al occidente */
    const cifra = (sc, sg, u0) => { const a = z3(so(sc - sg * 5.5, sg * 8.5), DZ), b = z3(so(sc - sg * 5.5, -sg * 8.5), DZ), c = z3(so(sc + sg * 5.5, -sg * 8.5), DZ), d = z3(so(sc + sg * 5.5, sg * 8.5), DZ); BN.quad(a, b, c, d, [u0, 0, u0 + .5, 0, u0 + .5, 1, u0, 1]); };
    cifra(56, 1, 0); cifra(U26 - 52, -1, .5);
    add(BN.mesh(new THREE.MeshStandardMaterial({ map: tNum, transparent: true, alphaTest: .4, roughness: .8, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -18 }), false, 2), 'numeros', 6000); }
  /* rodajes: eje amarillo; puestos: línea de guía, barra de parada y número */
  for (const r of AE.rodajes) linea(pares(r.slice(3)), .32, AMARILLO, DZ, 5);
  const puestos = AE.puestos.filter(p => p.length === 3), guias = AE.puestos.filter(p => p.length > 3);
  for (const q of guias) linea(pares(q.slice(1)), .3, AMARILLO, DZ, 4);
  /* posiciones de espera: dos líneas llenas y dos a trazos, a través del rodaje más cercano */
  for (const e of AE.esperas) { let best = null; for (const r of AE.rodajes) { const P = pares(r.slice(3)); for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((e[0] - a[0]) * dx + (e[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), dd = Math.hypot(e[0] - a[0] - dx * t, e[1] - a[1] - dy * t); if (!best || dd < best.d) best = { d: dd, tx: dx / Math.hypot(dx, dy), ty: dy / Math.hypot(dx, dy), w: r[1] || 15 }; } }
    if (!best) continue; const hw = Math.min(best.w, 20) / 2 - 1, px = -best.ty, py = best.tx; let sg = aSO(e[0] + best.tx, e[1] + best.ty)[1] < aSO(e[0], e[1])[1] ? 1 : -1;   /* las llenas, del lado contrario a la pista */
    if (Math.abs(aSO(e[0], e[1])[1]) < 1) sg = 1;
    for (let k = 0; k < 4; k++) { const c = [e[0] - best.tx * sg * (k * .45 - .7), e[1] - best.ty * sg * (k * .45 - .7)]; if (k < 2) linea([[c[0] - px * hw, c[1] - py * hw], [c[0] + px * hw, c[1] + py * hw]], .16, AMARILLO, DZ + .01, 6); else for (let q = -hw; q < hw - .5; q += 1.8) linea([[c[0] + px * q, c[1] + py * q], [c[0] + px * (q + .9), c[1] + py * (q + .9)]], .16, AMARILLO, DZ + .01, 6); } }
  /* calles de servicio de la plataforma: dos rayas blancas sobre la losa */
  for (const v of D.vias) { if (v[0] !== 5) continue; const P = ctx.dmP(v, 5); if (P.length < 2 || !sobreLosa(P)) continue; const S = muestreo(P, 5); for (const lado of [-3.2, 3.2]) linea(S.map(p => [p[0] - p[4] * lado, p[1] + p[3] * lado]), .15, BLANCO, DZ - .02, 6); }
  add(BM.mesh(mMarca, false, 2), 'marcas', 7000);

  /* ── luces ── */
  const LZ = new Luces(3, 4.5), L2 = new Luces(1.7, 2.6), VERDE = [.1, 1, .25], RUBI = [1, .08, .05], AZUL = [.15, .3, 1], BL = [1, .95, .8];
  for (let s = 0; s <= LP; s += 60) for (const lado of [-1, 1]) { const p = so(s, lado * 24); LZ.pon(p[0], p[1], suelo(p[0], p[1]) + .5, s > LP - 600 || s < 600 ? [1, .9, .55] : BL); }
  for (let k = -5; k <= 5; k++) { if (!k) continue; for (const [s, col] of [[4, VERDE], [U26, VERDE], [-116, RUBI], [LP + 46, RUBI]]) { const p = so(s, k * 4.2); LZ.pon(p[0], p[1], suelo(p[0], p[1]) + .45, col); } }
  for (const r of AE.rodajes) { const w = (r[1] || 12) / 2 + 1.2, S = muestreo(pares(r.slice(3)), 24); for (const p of S) for (const lado of [-1, 1]) { const x = p[0] - p[4] * w * lado, y = p[1] + p[3] * w * lado, q = aSO(x, y); if (Math.abs(q[1]) < 26 && q[0] > -130 && q[0] < LP + 60) continue; L2.pon(x, y, suelo(x, y) + .4, AZUL); } }
  /* aproximación del 26: una barra sobre postes en el talud del extremo oriental; la celosía de más allá, sobre la vía de entrada, va en entradaaero.js */
  const BS = new Buf(), GRIS = C(0x8a8d90), zFin = suelo(...so(LP + 40, 0));
  for (let d = 30; d <= 30; d += 30) { const c = so(LP + 60 + d, 0), zt = Math.max(zFin + .6, suelo(c[0], c[1]) + 1.2); for (let k = -2; k <= 2; k++) { const p = so(LP + 60 + d, k * 1.5); LZ.pon(p[0], p[1], zt + .2, BL); }
    const a = so(LP + 60 + d, -3.6), b = so(LP + 60 + d, 3.6); BS.wall(a, b, zt, zt, zt - .15, zt - .15, .15, 2, GRIS); for (const q of [so(LP + 60 + d, -2.6), so(LP + 60 + d, 2.6)]) { const zg = suelo(q[0], q[1]); BS.wall([q[0] - .08, q[1]], [q[0] + .08, q[1]], zt, zt, zg - .3, zg - .3, .16, 2, GRIS); } }
  /* PAPI: cuatro cajas a la izquierda de quien aterriza (dos blancas y dos rojas: en senda) */
  const mEnc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0, emissive: 0xffffff, emissiveIntensity: .9, side: THREE.DoubleSide }), BE = new Buf();
  for (const [s, lado, sg] of [[309, 1, -1], [U26 - 272, -1, 1]]) for (let k = 0; k < 4; k++) { const c = so(s, lado * (37.5 + k * 9)), z = suelo(c[0], c[1]), a = so(s - .5, lado * (37.5 + k * 9)), b = so(s + .5, lado * (37.5 + k * 9));
    BS.wall(a, b, z + .95, z + .95, z + .45, z + .45, 1.1, 2, C(0xd9a520)); for (const o of [-.4, .4]) { const q = so(s, lado * (37.5 + k * 9) + o); BS.wall([q[0] - .04, q[1]], [q[0] + .04, q[1]], z + .45, z + .45, z - .1, z - .1, .08, 2, GRIS); }
    const f = so(s + sg * .56, lado * (37.5 + k * 9) - .4), h = so(s + sg * .56, lado * (37.5 + k * 9) + .4), col = k < 2 ? [1, .12, .08] : [1, 1, .95]; BE.quad([f[0], f[1], z + .55], [h[0], h[1], z + .55], [h[0], h[1], z + .88], [f[0], f[1], z + .88], null, col); LZ.pon(f[0], f[1], z + .7, col); }
  add(BE.mesh(mEnc, false, 0), 'papi', 3000);

  /* ── mangas de viento ── */
  const NARANJA = C(0xe8641c);
  for (const m of AE.mangas) { const z = suelo(m[0], m[1]); BS.wall([m[0] - .06, m[1]], [m[0] + .06, m[1]], z + 6.2, z + 6.2, z - .2, z - .2, .12, 2, C(0xd8d8d4));
    const d = [TX * .95 + TY * .3, TY * .95 - TX * .3], n = 5; for (let k = 0; k < n; k++) { const a0 = .2 + k * .55, a1 = a0 + .55, r0 = .42 - k * .055, r1 = r0 - .055, zc0 = z + 5.9 - k * .1, zc1 = zc0 - .1, col = k % 2 ? BLANCO : NARANJA;
      for (let q = 0; q < 6; q++) { const t0 = q / 6 * 6.283, t1 = (q + 1) / 6 * 6.283, pt = (a, r, t, zc) => [m[0] + d[0] * a - d[1] * Math.cos(t) * r, m[1] + d[1] * a + d[0] * Math.cos(t) * r, zc + Math.sin(t) * r]; BS.quad(pt(a0, r0, t0, zc0), pt(a0, r0, t1, zc0), pt(a1, r1, t1, zc1), pt(a1, r1, t0, zc1), null, col); } } }

  /* ── cerca del lado aire: malla con tres hilos de púas, por el borde de la explanada y entre los edificios ── */
  const tMalla = tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(150,156,160,.95)'; c.lineWidth = 1.4; for (let k = -h; k < w + h; k += 9) { c.beginPath(); c.moveTo(k, h); c.lineTo(k + h * .86, 16); c.stroke(); c.beginPath(); c.moveTo(k, 16); c.lineTo(k + h * .86, h); c.stroke(); }
    c.fillStyle = '#8d9296'; c.fillRect(0, 14, w, 3); c.fillRect(0, h - 3, w, 3); c.fillRect(0, 0, 5, h); c.strokeStyle = 'rgba(120,124,128,.95)'; for (const y of [3, 7, 11]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } });
  tMalla.wrapS = THREE.RepeatWrapping;
  const BC = new Buf(), cerca = (P, alto) => { const S = muestreo(P, 3); for (let k = 1; k < S.length; k++) { const a = S[k - 1], b = S[k], za = suelo(a[0], a[1]), zb = suelo(b[0], b[1]), u0 = a[2] / 3, u1 = b[2] / 3; BC.quad([a[0], a[1], za - .1], [b[0], b[1], zb - .1], [b[0], b[1], zb + alto], [a[0], a[1], za + alto], [u0, 0, u1, 0, u1, 1, u0, 1]); } };
  const lin = L => L.map(q => so(q[0], q[1])), CERCA_S = [[-1063, 3637.5]].concat(lin([[2058, -36], [2048, -52], [2000, -62], [-178, -62], [-178, 62], [560, 62]]));
  const CERCA_N = [so(560, 62), [-2560, 3300], [-2530, 3362], [-2420, 3388], [-2360, 3418], [-2300, 3448], [-2232, 3470], [-2168, 3500], [-2140, 3562], [-2108, 3598], [-2052, 3612], [-2026, 3631]];
  const CERCA_E = [[-1848, 3687], [-1616, 3685], [-1560, 3677], [-1500, 3671], [-1398, 3659]];   /* de ahí al retorno la pone entradaaero.js, junto al andén */
  cerca(CERCA_S, 2.7); cerca(CERCA_N, 2.7); cerca(CERCA_E, 2.7);
  add(BC.mesh(new THREE.MeshStandardMaterial({ map: tMalla, alphaTest: .35, transparent: false, roughness: .7, metalness: .3, side: THREE.DoubleSide }), false, 0), 'cerca', 2600);

  /* ── muro de contención del costado sur (avenida 30 de Agosto), con la berma que lo une al talud ── */
  const BW = new Buf(), HORM = C(0x8f8d86), PASTO = C(0x5d8a3c);
  for (const c of D.cercas) { if (c[0] !== 2) continue; const P = ctx.dmP(c, 1), q0 = aSO(P[0][0], P[0][1]); if (!(q0[1] < -40 && q0[0] > 900)) continue; const S = muestreo(P, 6); let pa = null;
    for (const p of S) { const q = aSO(p[0], p[1]), up = so(q[0], q[1] + 13), dn = so(q[0], q[1] - 5), zt = Math.min(suelo(up[0], up[1]), suelo(dn[0], dn[1]) + 9.5), zb = suelo(dn[0], dn[1]) - .6, e = { p, up, zt, zb, zu: suelo(up[0], up[1]) };
      if (pa) { BW.quad([pa.p[0], pa.p[1], pa.zb], [p[0], p[1], zb], [p[0], p[1], zt], [pa.p[0], pa.p[1], pa.zt], [pa.p[2] / 4, pa.zb / 4, p[2] / 4, zb / 4, p[2] / 4, zt / 4, pa.p[2] / 4, pa.zt / 4], HORM);
        BW.quad([pa.p[0], pa.p[1], pa.zt], [p[0], p[1], zt], [up[0], up[1], e.zu + .05], [pa.up[0], pa.up[1], pa.zu + .05], null, PASTO); }
      pa = e; } }
  add(BW.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, side: THREE.DoubleSide }), true, 0), 'muro-sur', 6000);
  add(BS.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .1, side: THREE.DoubleSide }), true, 0), 'balizas', 3500);

  /* ── lo edificado y lo que rueda ── */
  const cx = Object.assign({ LZ, L2, puestos, add, R }, ctx), ed = buildEdif(g, cx), av = buildAviones(g, Object.assign(cx, { ed }));
  add(LZ.mesh('luces-pista'), 'luces-pista', 9000); add(L2.mesh('luces-rodaje'), 'luces-rodaje', 5000);
  root.add(g);
  return { tri: Math.round(tri) + (ed.tri || 0) + (av.tri || 0), group: g, edif: ed, aviones: av };
}
