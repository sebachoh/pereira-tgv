/* Las pilonas del Megacable, como se ven en Street View en el Parque Olaya (carrera 14, febrero de 2026) y en la avenida Belalcázar (abril de 2024):
   dado de concreto, fuste redondo de tramos embridados que se adelgaza hacia arriba (gris el de abajo, casi blanco el de arriba en las más altas),
   plataforma con baranda a media altura, escalera de gato, cruceta oscura con su mástil y, a cada lado, el tren de poleas con la pasarela de reja debajo. */
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';

let M = null;
function mats() {
  const s = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const reja = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.clearRect(0, 0, 64, 64); x.fillStyle = '#5b6166'; for (let k = 0; k < 64; k += 8) { x.fillRect(k, 0, 2.4, 64); x.fillRect(0, k, 64, 1.6); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
  return M = { claro: s(0xd3d6d6, .5, .25), medio: s(0x8d9293, .6, .25), beige: s(0xb3ad99, .85, 0), dado: s(0xaaa595, .92, 0), ocre: s(0x9d9280, .92, 0), oscuro: s(0x3a3f44, .5, .6), galva: s(0x70787d, .5, .6), goma: s(0x1c1e20, .9, 0), polea: s(0xc6cbcc, .4, .5), reja: new THREE.MeshStandardMaterial({ map: reja, alphaTest: .35, side: THREE.DoubleSide, roughness: .6, metalness: .5 }) };
}
const cilindros = new Map(), cil = (a, b, h, n) => { const k = [a, b, h, n].map(v => v.toFixed(3)).join(); let g = cilindros.get(k); if (!g) cilindros.set(k, g = new THREE.CylinderGeometry(a, b, h, n)); return g; };
const pon = (P, g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; P.add(o); return o; };
const caja = (P, m, x, y, z, sx, sy, sz, rz = 0) => pon(P, new THREE.BoxGeometry(sx, sy, sz), m, x, y, z, 0, 0, rz);
/* barra entre dos puntos locales */
const tira = (P, m, a, b, w) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), o = new THREE.Mesh(new THREE.BoxGeometry(w, D.length(), w), m); o.position.copy(A).addScaledVector(D, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()); o.castShadow = true; P.add(o); };

/* x, y: planta · z0: suelo · zc: altura del cable · yaw: rumbo de la línea · p0, p1: pendientes del cable antes y después · gauge: del eje al cable */
export function pilona(x, y, z0, zc, yaw, p0, p1, gauge, o = {}) {
  const m = M || mats(), G = new THREE.Group(), h = zc - z0, alta = h > 24, comp = p1 > p0 + .004;   /* si el cable sube al pasar, las poleas lo pisan por encima */
  G.position.set(x, z0, -y); G.rotation.y = yaw;
  const rT = .5, rB = clamp(.52 + (h - 12) * .021, .56, 1.45), hd = o.dado || (alta ? .9 : 1.9), cab = h - (comp ? .1 : .95), nt = Math.max(2, Math.round((cab - hd) / 6.2));
  /* dado: cuadrado con las esquinas matadas en las bajas; en las altas, un tramo redondo de concreto */
  pon(G, cil(alta ? rB + .2 : 1.12, alta ? rB + .32 : 1.16, hd + 1.6, alta ? 28 : 8), m.dado, 0, (hd - 1.6) / 2, 0, 0, Math.PI / 8); if (!alta) pon(G, cil(1.135, 1.175, 1, 8), m.ocre, 0, .3, 0, 0, Math.PI / 8);
  const r = f => lerp(rB, rT, f);
  for (let k = 0; k < nt; k++) { const a = hd + (cab - hd) * k / nt, b = hd + (cab - hd) * (k + 1) / nt, l = b - a, mt = !alta ? m.claro : k === 0 ? m.beige : k < nt * .55 ? m.medio : m.claro, esc = alta && k >= nt * .55 ? .94 : 1;
    pon(G, cil(r((k + 1) / nt) * esc, r(k / nt) * esc, l, 28), mt, 0, (a + b) / 2, 0); pon(G, cil(r(k / nt) + .085, r(k / nt) + .085, .13, 28), mt, 0, a + .065, 0); if (k) pon(G, cil(r(k / nt) + .085, r(k / nt) + .085, .05, 28), m.oscuro, 0, a - .03, 0); }
  /* escalera de gato y plataforma a media altura */
  { const X = -1, rr = f => r(f) + .24, ya = hd + 2.4, yb = cab + .3, F = q => clamp((q - hd) / (cab - hd), 0, 1); for (const s of [-.2, .2]) tira(G, m.galva, [X * rr(F(ya)), ya, s], [X * rr(F(yb)), yb, s], .045); for (let q = ya + .2; q < yb; q += .42) caja(G, m.galva, X * rr(F(q)), q, 0, .03, .03, .4);
    for (const f of alta ? [.36, .7] : [.45]) { const q = hd + (cab - hd) * f, R = rr(f) + .18, w = 1.15; const re = pon(G, new THREE.PlaneGeometry(w, 1.5), m.reja, X * (R + w / 2), q, 0, -Math.PI / 2); re.castShadow = false; for (const s of [-.75, .75]) { caja(G, m.galva, X * (R + w / 2 - .3), q - .05, s, w + .6, .1, .07); for (const e of [.05, w]) caja(G, m.galva, X * (R + e), q + .55, s, .045, 1.1, .045); for (const t of [.58, 1.08]) caja(G, m.galva, X * (R + w / 2), q + t, s, w, .04, .04); } for (const t of [.58, 1.08]) caja(G, m.galva, X * (R + w), q + t, 0, .04, .04, 1.5); caja(G, m.galva, X * (R + w), q, 0, .07, .1, 1.5); } }
  /* cruceta: viga cajón, mástil en alto para el mantenimiento, y tirantes hacia los dos lados */
  const yc = comp ? h + 1.05 : h - .72, W = comp ? gauge * 2 + 1.1 : gauge * 2 - .24;   /* bajo el cable no puede pasar de las poleas: por fuera va el brazo de las cabinas */
  caja(G, m.oscuro, 0, yc, 0, .62, .52, W); caja(G, m.oscuro, 0, yc, 0, .95, .8, 1.15); if (comp) pon(G, cil(rT * .92, rT, 1.3, 24), m.claro, 0, h + .45, 0);
  caja(G, m.oscuro, .12, yc + 1.25, 0, .4, 2, .42); caja(G, m.oscuro, .12, yc + 2.35, 0, .3, .3, 1.9); for (const s of [-1, 1]) { caja(G, m.oscuro, .12, yc + 2.12, s * .9, .16, .34, .16); tira(G, m.oscuro, [.12, yc + 1.95, s * .15], [0, yc + .25, s * (gauge - .2)], .08); }
  /* trenes de poleas: más poleas cuanto más quiebra el cable */
  const giro = Math.abs(p1 - p0), n = o.n || clamp(Math.round((6 + giro * 26) / 2) * 2, 6, 12), pas = .56, L = n * pas, up = comp ? 1 : -1, RP = .225;
  for (const s of [-1, 1]) { const z = s * gauge, H = new THREE.Group(), pm = (p0 + p1) / 2; H.position.set(0, h, z); H.rotation.z = Math.atan(pm); G.add(H);
    for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * pas, d = (u < 0 ? p0 - pm : p1 - pm) * u, yy = d + up * (RP + .03); pon(H, cil(RP, RP, .1, 18), m.polea, u, yy, 0, Math.PI / 2); pon(H, cil(RP * .74, RP * .74, .115, 14), m.goma, u, yy, 0, Math.PI / 2); pon(H, cil(.085, .085, .2, 10), m.polea, u, yy, 0, Math.PI / 2); }
    /* balancines: de dos en dos, de cuatro en cuatro y el principal, por el lado de adentro */
    const zi = -s * .13; for (let k = 0; k < n; k += 2) { const u = (k + .5 - (n - 1) / 2) * pas, d = (u < 0 ? p0 - pm : p1 - pm) * u; caja(H, m.galva, u, d + up * (RP + .06), zi, pas + .2, .12, .05); caja(H, m.oscuro, u, d + up * (RP + .2), zi - s * .02, .11, .3, .1); }
    for (const q of [-1, 1]) caja(H, m.galva, q * L / 4, up * (RP + .37) + (q < 0 ? p0 - pm : p1 - pm) * q * L / 4, zi - s * .04, L / 2 - .3, .15, .08); caja(H, m.oscuro, 0, up * (RP + .55), zi - s * .05, L * .62, .2, .12);
    /* pasarela de reja por el lado de adentro, con baranda; la de la primera pilona llega hasta la estación (`atras`) */
    const zp = -s * .72, yp = comp ? .55 : -1.02, wp = .62, x1 = L / 2 + .5, x0 = o.atras ? -o.atras : -x1, LL = x1 - x0, xm = (x0 + x1) / 2; const re = pon(H, new THREE.PlaneGeometry(LL, wp), m.reja, xm, yp, zp, -Math.PI / 2); re.castShadow = false; re.geometry.attributes.uv.array.forEach((v, i, A) => { A[i] = v * (i % 2 ? wp : LL) * 1.6; });
    for (const e of [-1, 1]) caja(H, m.galva, xm, yp - .05, zp + e * wp / 2, LL, .1, .06); for (let q = 0, c = Math.round(LL / .55); q <= c; q++) { const u = x0 + LL * q / c; caja(H, m.galva, u, yp - .06, zp, .05, .07, wp); if (q % 2 === 0) caja(H, m.galva, u, yp + .52, zp - s * wp / 2, .04, 1.05, .04); } for (const t of [.55, 1.05]) caja(H, m.galva, xm, yp + t, zp - s * wp / 2, LL, .04, .04);
    /* codales desde el fuste y desde la cruceta */
    for (const e of [-1, 1]) { const X = e * L * .46, Y = h + yp - .1, N = [X * .98, Y + pm * X, 0]; tira(G, m.oscuro, [X, Y + pm * X, z + zp], N, .075); if (s > 0) tira(G, m.oscuro, N, [e * rT * .8, Y - .5, 0], .075);
      tira(G, m.oscuro, [0, yc - (comp ? -.1 : .1), s * .5], [e * L * .36, h + yp - .1 + pm * e * L * .36, z + zp], .075); } }
  return G;
}
