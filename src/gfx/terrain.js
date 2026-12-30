/* Terreno: malla continua con normales suaves a partir del relieve de 30 m; junto a la vía, una malla fina de 6 m
   que recoge terraplenes y trincheras; a lo lejos, la cordillera a partir del relieve de 300 m.
   El color sale del uso del suelo y el grano, de un sombreador con ruido a tres escalas. */
import * as THREE from 'three';
import { orthoPatch } from './ortho.js';
import { clamp, lerp, smooth, vnoise, hash2 } from '../util.js';
import { W, gz, gzRaw, gzBare, gzDraw, groundColor, CHUNK } from '../world.js';
import { T } from '../track.js';
import { G } from './scene.js';
import { prepCombia, satPatch, sueloCombia, hueco } from './combia.js';

const NQ = 32, FN = 40, FS = CHUNK / FN;   /* cuadros de 30 m por pieza · cuadros de 6 m por celda fina */
export const TERR = { mat: null, far: null, nfine: 0, fine: [], hide: null, hideTex: null, bocas: null, uni: { uTH: { value: null }, uTG: { value: new THREE.Vector2(1, 1) } } };
const lin = v => Math.pow(clamp(v, 0, 1), 2.2);

/* ruido que se repite sin costuras: rojo, manchas grandes; verde, medianas; azul, grano fino */
function pn(x, y, p, s) { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, f = t => t * t * (3 - 2 * t), h = (a, b) => hash2(((a % p) + p) % p + s, ((b % p) + p) % p + s * 1.7), a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1), fu = f(u), fv = f(v); return lerp(lerp(a, b, fu), lerp(c, d, fu), fv); }
function detailTexture() {
  const s = 256, d = new Uint8Array(s * s * 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const o = (y * s + x) * 4, u = x / s, v = y / s;
    d[o] = 255 * clamp(.5 + (pn(u * 4, v * 4, 4, 1) - .5) * .9 + (pn(u * 9, v * 9, 9, 2) - .5) * .5 + (pn(u * 20, v * 20, 20, 3) - .5) * .25, 0, 1);
    d[o + 1] = 255 * clamp(.5 + (pn(u * 7, v * 7, 7, 4) - .5) * .8 + (pn(u * 17, v * 17, 17, 5) - .5) * .5 + (pn(u * 40, v * 40, 40, 6) - .5) * .3, 0, 1);
    d[o + 2] = 255 * clamp(.5 + (pn(u * 32, v * 32, 32, 7) - .5) * .7 + (pn(u * 80, v * 80, 80, 8) - .5) * .5 + (hash2(x + .5, y + 9.5) - .5) * .35, 0, 1); d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, s, s, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/* Bocas de túnel: el terreno no se dibuja dentro de un cilindro alrededor del eje, para que el hueco quede abierto. El recorte va desde
   cada boca hasta donde la tierra ya tapa la bóveda, y también por dentro allí donde el terreno que se dibuja (la malla de 6 m, que
   redondea las laderas, o la que una explanada rebaja bajo su suelo fino) se mete en el hueco. Sigue el eje por cuerdas de menos de
   medio metro de flecha (una sola cuerda larga, en curva, dejaba pasar el terreno por un costado), sin tope de número: con seis
   ranuras fijas, el cajón del foso dejó sin recorte las dos bocas de La Popa. Los tramos van agrupados por túnel, y lejos de todos
   cada píxel solo paga una distancia por túnel. */
function portals() {
  const A = [], B = [], GR = [], cover = i => gzRaw(T.X[i], T.Y[i]) - T.Z[i], n = T.n;
  const P = (i, f) => { const j = Math.min(n - 1, i + 1); return [lerp(T.X[i], T.X[j], f), lerp(T.Y[i], T.Y[j], f), lerp(T.Z[i], T.Z[j], f)]; };
  /* ¿se mete el terreno dibujado en la sección de la bóveda (6,5 m en clave, 4,25 m de medio ancho) entre i e i + 1? */
  const dentro = i => { for (const f of [0, .5]) { const q = P(i, f), a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), tx = T.X[b] - T.X[a], ty = T.Y[b] - T.Y[a], l = Math.hypot(tx, ty) || 1;
    for (let o = -4; o <= 4; o += 2) if (gzDraw(q[0] - ty / l * o, q[1] + tx / l * o) - q[2] < 7.4 - .17 * o * o) return true; } return false; };
  const cuerda = (p, q) => { A.push(new THREE.Vector3(p[0], p[2] + 2.4, -p[1])); B.push(new THREE.Vector3(q[0], q[2] + 2.4, -q[1])); };
  for (const r of T.TUNS) {
    const g0 = A.length, m = new Uint8Array(r[1] - r[0] + 1), lim = [];
    for (const [i0, dir] of [[r[0], 1], [r[1], -1]]) { let k = 1; while (k < 12 && i0 + dir * k > r[0] && i0 + dir * k < r[1] && cover(i0 + dir * k) < 8.8) k++;   /* hasta donde la tierra ya tapa la bóveda */
      lim.push(i0 + dir * k); for (let q = 0; q <= k; q++) m[i0 + dir * q - r[0]] = 1; }
    if (r.foso) {   /* el cajón va bajo la calle, entre muros: solo sus dos bocas, como siempre */
      for (const [i0, dir, b] of [[r[0], 1, lim[0]], [r[1], -1, lim[1]]]) cuerda(P(dir > 0 ? i0 : i0 - 1, dir > 0 ? .05 : .95), P(b, 0));
    } else {
      for (let i = r[0]; i < r[1]; i++) if (dentro(i)) { m[i - r[0]] = m[i + 1 - r[0]] = 1; if (i > r[0]) m[i - 1 - r[0]] = 1; if (i + 2 <= r[1]) m[i + 2 - r[0]] = 1; }
      for (let a = r[0]; a <= r[1]; a++) { if (!m[a - r[0]]) continue; let b = a; while (b < r[1] && m[b + 1 - r[0]]) b++;
        if (b > a) { /* un tramo seguido, de a a b: empieza medio metro dentro de la boca, si la toca */
          const pt = i => i === r[0] ? P(i, .05) : i === r[1] ? P(i - 1, .95) : P(i, 0); let s = a;
          while (s < b) { let e = s + 1; const p0 = pt(s);
            for (;;) { if (e >= b) break; const p1 = pt(e + 1), L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1; let dev = 0; for (let i = s + 1; i <= e; i++) dev = Math.max(dev, Math.abs((T.X[i] - p0[0]) * (p1[1] - p0[1]) - (T.Y[i] - p0[1]) * (p1[0] - p0[0])) / L); if (dev > .5) break; e++; }
            const p1 = pt(e), L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]) || 1, k = s > a ? 1.5 / L : 0;   /* las cuerdas siguientes se solapan metro y medio: sin cuña entre dos */
            cuerda([p0[0] - (p1[0] - p0[0]) * k, p0[1] - (p1[1] - p0[1]) * k, p0[2] - (p1[2] - p0[2]) * k], p1); s = e; } }
        a = b; } }
    if (A.length > g0) { const c = new THREE.Vector3(); let R = 0; for (let k = g0; k < A.length; k++) c.add(A[k]).add(B[k]); c.multiplyScalar(.5 / (A.length - g0)); for (let k = g0; k < A.length; k++) R = Math.max(R, c.distanceTo(A[k]), c.distanceTo(B[k])); GR.push({ a: g0, b: A.length, s: new THREE.Vector4(c.x, c.y, c.z, R + 7) }); }
  }
  TERR.bocas = { A, B, GR };
  return { A, B, GR };
}
function material() {
  const det = detailTexture(), pt = portals(), NB = pt.A.length, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, envMapIntensity: .3 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uDet = { value: det }; if (NB) { sh.uniforms.uPA = { value: pt.A }; sh.uniforms.uPB = { value: pt.B }; sh.uniforms.uPG = { value: pt.GR.map(g => g.s) }; } sh.uniforms.uTH = TERR.uni.uTH; sh.uniforms.uTG = TERR.uni.uTG;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; attribute vec2 aCell; uniform sampler2D uTH; uniform vec2 uTG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nif (aCell.x + aCell.y > 0.5 && texture2D(uTH, (aCell + .5) / uTG).r > .5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform sampler2D uDet;' + (NB ? ` uniform vec3 uPA[${NB}]; uniform vec3 uPB[${NB}]; uniform vec4 uPG[${pt.GR.length}];` : ''))
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
` + pt.GR.map((g, q) => `  if (distance(vWp, uPG[${q}].xyz) < uPG[${q}].w) for (int k = ${g.a}; k < ${g.b}; k++) { vec3 ab = uPB[k] - uPA[k], ap = vWp - uPA[k]; float tt = dot(ap, ab) / dot(ab, ab); if (tt > 0.0 && tt < 1.0 && length(ap - ab * tt) < 5.9) discard; }`).join('\n'))
      .replace('#include <map_fragment>', `
  { vec2 q = vWp.xz; float dist = length(vViewPosition);
    vec3 t1 = texture2D(uDet, q / 310.0).rgb, t2 = texture2D(uDet, q / 43.0).rgb, t3 = texture2D(uDet, q / 6.1).rgb;
    float f3 = 1.0 - smoothstep(25.0, 150.0, dist), f2 = 1.0 - smoothstep(250.0, 1500.0, dist);
    float v = 1.0 + (t1.r - .5) * .36 + (t2.g - .5) * .40 * f2 + (t3.b - .5) * .55 * f3 + (t2.b - .5) * .25 * f3;
    diffuseColor.rgb *= v * mix(vec3(1.08, 1.0, .84), vec3(.92, 1.0, 1.05), t1.g); }`);
  };
  satPatch(m);   /* y la de satélite, en la montaña de Combia y el Alto del Nudo */
  orthoPatch(m, 0, 1);   /* la foto aérea, donde la haya, manda sobre el color del relieve */
  return m;
}

export async function buildTerrain(say) {
  const nx = W.nx, ny = W.ny, H = W.H, group = new THREE.Group(); group.name = 'terreno';
  { const hd = TERR.hide = new Uint8Array(W.gx * W.gy), ht = TERR.hideTex = new THREE.DataTexture(hd, W.gx, W.gy, THREE.RedFormat, THREE.UnsignedByteType); ht.magFilter = ht.minFilter = THREE.NearestFilter; ht.needsUpdate = true; TERR.uni.uTH.value = ht; TERR.uni.uTG.value.set(W.gx, W.gy); }
  const LO = { pos: [], nor: [], col: [], cell: [], idx: [] };
  /* celdas de 240 m por las que pasa la vía: ahí va la malla fina */
  const gx = W.gx, gy = W.gy, cor = W.cor = new Uint8Array(gx * gy);
  for (let i = 0; i < T.n; i++) { const a0 = clamp(Math.floor((T.X[i] - 52) / CHUNK), 0, gx - 1), a1 = clamp(Math.floor((T.X[i] + 52) / CHUNK), 0, gx - 1), b0 = clamp(Math.floor((T.Y[i] - 52) / CHUNK), 0, gy - 1), b1 = clamp(Math.floor((T.Y[i] + 52) / CHUNK), 0, gy - 1); for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) cor[b * gx + a] = 1; }
  /* y las de las explanadas hechas a mano: su desmonte necesita la malla fina */
  if (W.pads) for (const p of W.pads) for (let b = clamp(Math.floor(p.y0 / CHUNK), 0, gy - 1); b <= clamp(Math.floor(p.y1 / CHUNK), 0, gy - 1); b++) for (let a = clamp(Math.floor(p.x0 / CHUNK), 0, gx - 1); a <= clamp(Math.floor(p.x1 / CHUNK), 0, gx - 1); a++) cor[b * gx + a] = 1;
  /* y las de los ríos que se ven desde el tren: el cauce excavado tampoco cabe en la malla de 30 m */
  if (W.rioCor) for (const k of W.rioCor) cor[k] = 1;
  prepCombia();
  const mat = TERR.mat = material();   /* ya con W.cor: el recorte de los túneles pregunta por el terreno tal como se dibuja */
  /* distancia de cada pieza a la vía, en piezas; y qué piezas tienen ciudad */
  const cx = Math.ceil((nx - 1) / NQ), cy = Math.ceil((ny - 1) / NQ), dist = new Int16Array(cx * cy).fill(999), q = [], city = new Uint8Array(cx * cy), CS = NQ * 30;
  for (let i = 0; i < T.n; i += 3) { const a = clamp((T.X[i] / CS) | 0, 0, cx - 1), b = clamp((T.Y[i] / CS) | 0, 0, cy - 1), k = b * cx + a; if (dist[k]) { dist[k] = 0; q.push(k); } }
  for (let h = 0; h < q.length; h++) { const k = q[h], a = k % cx, b = (k / cx) | 0; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a2 = a + da, b2 = b + db; if (a2 < 0 || b2 < 0 || a2 >= cx || b2 >= cy) continue; const k2 = b2 * cx + a2; if (dist[k2] > dist[k] + 1) { dist[k2] = dist[k] + 1; q.push(k2); } } }
  for (let b = 0; b < W.nb; b++) city[clamp((W.bCy[b] / CS) | 0, 0, cy - 1) * cx + clamp((W.bCx[b] / CS) | 0, 0, cx - 1)] = 1;
  for (const r of W.roads) { const m = (r.a + r.b) >> 1; city[clamp((r.P[m * 2 + 1] / CS) | 0, 0, cy - 1) * cx + clamp((r.P[m * 2] / CS) | 0, 0, cx - 1)] = 1; }
  const col = [0, 0, 0], hAt = (i, j) => H[clamp(j, 0, ny - 1) * nx + clamp(i, 0, nx - 1)], packs = new Map();
  for (let b = 0; b < cy; b++) {
    for (let a = 0; a < cx; a++) {
      const dch = dist[b * cx + a], st = dch <= 2 || city[b * cx + a] ? 1 : dch <= 5 ? 2 : 4, i0 = a * NQ, j0 = b * NQ, i1 = Math.min(nx - 1, i0 + NQ), j1 = Math.min(ny - 1, j0 + NQ);
      const mi = Math.ceil((i1 - i0) / st) + 1, mj = Math.ceil((j1 - j0) / st) + 1, nv = mi * mj, ring = 4 * (mi + mj), pos = new Float32Array((nv + ring) * 3), nor = new Float32Array((nv + ring) * 3), co = new Float32Array((nv + ring) * 3), idx = [];
      let zmin = 1e9, zmax = -1e9;
      for (let v = 0; v < mj; v++) for (let u = 0; u < mi; u++) {
        const i = Math.min(i1, i0 + u * st), j = Math.min(j1, j0 + v * st), z = H[j * nx + i], k = v * mi + u, x = i * 30, y = j * 30, dzx = (hAt(i + 1, j) - hAt(i - 1, j)) / 60, dzy = (hAt(i, j + 1) - hAt(i, j - 1)) / 60, l = Math.hypot(dzx, dzy, 1);
        pos[k * 3] = x; pos[k * 3 + 1] = z; pos[k * 3 + 2] = -y; nor[k * 3] = -dzx / l; nor[k * 3 + 1] = 1 / l; nor[k * 3 + 2] = dzy / l;
        groundColor(x, y, z, Math.hypot(dzx, dzy), col); co[k * 3] = lin(col[0]); co[k * 3 + 1] = lin(col[1]); co[k * 3 + 2] = lin(col[2]); if (z < zmin) zmin = z; if (z > zmax) zmax = z;
      }
      for (let v = 0; v < mj - 1; v++) for (let u = 0; u < mi - 1; u++) {
        if (st === 1 && cor[clamp(((j0 + v) / 8) | 0, 0, gy - 1) * gx + clamp(((i0 + u) / 8) | 0, 0, gx - 1)]) continue;   /* aquí va la malla fina */
        const k = v * mi + u; idx.push(k, k + 1, k + mi + 1, k, k + mi + 1, k + mi);
      }
      /* faldón: tapa las rendijas entre piezas de distinto detalle */
      let r = nv; const fina = (x, y) => cor[clamp(Math.floor(y / CHUNK), 0, gy - 1) * gx + clamp(Math.floor(x / CHUNK), 0, gx - 1)];
      const skirt = (k1, k2) => { const xm = (pos[k1 * 3] + pos[k2 * 3]) / 2, ym = -(pos[k1 * 3 + 2] + pos[k2 * 3 + 2]) / 2; if (fina(xm - 1, ym - 1) && fina(xm + 1, ym - 1) && fina(xm - 1, ym + 1) && fina(xm + 1, ym + 1)) return;   /* entre dos celdas finas no hay rendija, y el faldón asomaría sobre un suelo rebajado */
        for (const k of [k1, k2]) { pos[r * 3] = pos[k * 3]; pos[r * 3 + 1] = pos[k * 3 + 1] - 60; pos[r * 3 + 2] = pos[k * 3 + 2]; nor[r * 3] = nor[k * 3]; nor[r * 3 + 1] = nor[k * 3 + 1]; nor[r * 3 + 2] = nor[k * 3 + 2]; co[r * 3] = co[k * 3]; co[r * 3 + 1] = co[k * 3 + 1]; co[r * 3 + 2] = co[k * 3 + 2]; r++; } idx.push(k1, r - 2, r - 1, k1, r - 1, k2, k1, r - 1, r - 2, k1, k2, r - 1); };
      if (st > 1 || dch > 1) { for (let u = 0; u < mi - 1; u++) { skirt(u, u + 1); skirt((mj - 1) * mi + u, (mj - 1) * mi + u + 1); } for (let v = 0; v < mj - 1; v++) { skirt(v * mi, (v + 1) * mi); skirt(v * mi + mi - 1, (v + 1) * mi + mi - 1); } }
      if (!idx.length) continue;
      if (st > 1) {   /* las piezas lejanas se funden de 16 en 16 (o de 4 en 4): muchas menos órdenes de dibujo */
        const sh = st === 4 ? 2 : 1, key = st * 100000 + (b >> sh) * 300 + (a >> sh); let pk = packs.get(key); if (!pk) { pk = { parts: [], nv: 0, ni: 0 }; packs.set(key, pk); }
        pk.parts.push({ pos: pos.subarray(0, r * 3), nor: nor.subarray(0, r * 3), co: co.subarray(0, r * 3), idx }); pk.nv += r; pk.ni += idx.length; continue;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, r * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor.subarray(0, r * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(co.subarray(0, r * 3), 3));
      g.setIndex(r > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3((i0 + i1) * 15, (zmin + zmax) / 2, -(j0 + j1) * 15), Math.hypot((i1 - i0) * 15, (j1 - j0) * 15, (zmax - zmin) / 2) + 2);
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m);
    }
    if (say && b % 6 === 5) await say('Modelando el relieve', .3 + .12 * b / cy);
  }
  for (const pk of packs.values()) { const pos = new Float32Array(pk.nv * 3), nor = new Float32Array(pk.nv * 3), co = new Float32Array(pk.nv * 3), idx = new Uint32Array(pk.ni); let vo = 0, io = 0;
    for (const q of pk.parts) { pos.set(q.pos, vo * 3); nor.set(q.nor, vo * 3); co.set(q.co, vo * 3); for (let k = 0; k < q.idx.length; k++) idx[io++] = q.idx[k] + vo; vo += q.pos.length / 3; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); }
  /* malla fina del corredor de la vía */
  const N1 = FN + 1, N3 = FN + 3, hh = new Float32Array(N3 * N3), fidx = new Uint16Array(FN * FN * 6); let done = 0;
  for (let v = 0, o = 0; v < FN; v++) for (let u = 0; u < FN; u++) { const k = v * N1 + u; fidx[o++] = k; fidx[o++] = k + 1; fidx[o++] = k + N1 + 1; fidx[o++] = k; fidx[o++] = k + N1 + 1; fidx[o++] = k + N1; }
  const fIndex = new THREE.BufferAttribute(fidx, 1), lidx = new Uint16Array(8 * 8 * 6); for (let v = 0, o = 0; v < 8; v++) for (let u = 0; u < 8; u++) { const k = v * 5 * N1 + u * 5, r5 = 5 * N1; lidx[o++] = k; lidx[o++] = k + 5; lidx[o++] = k + r5 + 5; lidx[o++] = k; lidx[o++] = k + r5 + 5; lidx[o++] = k + r5; }
  const lIndex = new THREE.BufferAttribute(lidx, 1); TERR.fine = [];
  for (let b = 0; b < gy; b++) for (let a = 0; a < gx; a++) {
    if (!cor[b * gx + a]) continue; const x0 = a * CHUNK, y0 = b * CHUNK; if (x0 + CHUNK > W.XM || y0 + CHUNK > W.YM) continue;
    for (let v = 0; v < N3; v++) for (let u = 0; u < N3; u++) hh[v * N3 + u] = gzBare(x0 + (u - 1) * FS, y0 + (v - 1) * FS);
    const pos = new Float32Array(N1 * N1 * 3), nor = new Float32Array(N1 * N1 * 3), co = new Float32Array(N1 * N1 * 3); let zmin = 1e9, zmax = -1e9;
    for (let v = 0; v < N1; v++) for (let u = 0; u < N1; u++) {
      const k = v * N1 + u, hk = (v + 1) * N3 + u + 1, z = hh[hk], x = x0 + u * FS, y = y0 + v * FS, dzx = (hh[hk + 1] - hh[hk - 1]) / (2 * FS), dzy = (hh[hk + N3] - hh[hk - N3]) / (2 * FS), l = Math.hypot(dzx, dzy, 1);
      pos[k * 3] = x; pos[k * 3 + 1] = z; pos[k * 3 + 2] = -y; nor[k * 3] = -dzx / l; nor[k * 3 + 1] = 1 / l; nor[k * 3 + 2] = dzy / l;
      groundColor(x, y, z, Math.min(Math.hypot(dzx, dzy), .8), col); co[k * 3] = lin(col[0]); co[k * 3 + 1] = lin(col[1]); co[k * 3 + 2] = lin(col[2]); if (z < zmin) zmin = z; if (z > zmax) zmax = z;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); g.setIndex(fIndex);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x0 + CHUNK / 2, (zmin + zmax) / 2, -(y0 + CHUNK / 2)), Math.hypot(CHUNK * .71, (zmax - zmin) / 2) + 2);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); TERR.nfine++;
    /* versión gruesa de la celda (9 × 9 puntos), para la malla única de lejos */
    { const o = LO.pos.length / 3; for (let v = 0; v <= 8; v++) for (let u = 0; u <= 8; u++) { const k = v * 5 * N1 + u * 5; LO.pos.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); LO.nor.push(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]); LO.col.push(co[k * 3], co[k * 3 + 1], co[k * 3 + 2]); LO.cell.push(a, b); }
      for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { const k = o + v * 9 + u; LO.idx.push(k, k + 1, k + 10, k, k + 10, k + 9); } }
    m.visible = false; TERR.fine.push({ x: x0 + CHUNK / 2, y: y0 + CHUNK / 2, hi: m, ci: b * gx + a });
    if (say && ++done % 60 === 0) await say('Explanando la vía', .42 + .1 * Math.min(1, done / 450));
  }
  if (LO.idx.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(LO.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(LO.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(LO.col, 3)); g.setAttribute('aCell', new THREE.Float32BufferAttribute(LO.cell, 2)); g.setIndex(LO.idx); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false; group.add(m); }
  sueloCombia(group, mat); G.scene.add(group);
  /* la cordillera: del verde de las laderas al páramo, la roca y la nieve */
  const cnx = W.cnx, cny = W.cny, HF = W.HF, n = cnx * cny, pos = new Float32Array(n * 3), co = new Float32Array(n * 3), idx = [], inFine = new Uint8Array(n);
  for (let j = 0; j < cny; j++) for (let i = 0; i < cnx; i++) {
    const k = j * cnx + i, x = W.cx0 + i * W.cs, y = W.cy0 + j * W.cs, z = HF[k], ins = x > 350 && y > 350 && x < W.XM - 350 && y < W.YM - 350; inFine[k] = ins ? 1 : 0;
    pos[k * 3] = x; pos[k * 3 + 1] = z - (x > -200 && y > -200 && x < W.XM + 200 && y < W.YM + 200 ? 12 : 0); pos[k * 3 + 2] = -y;
    const nz = vnoise(x / 900, y / 900) * .08 + vnoise(x / 2600 + 3, y / 2600) * .08, hi = smooth(2500, 3500, z), rock = smooth(4000, 4500, z), snow = smooth(4650, 4950, z + nz * 900);
    let r = lerp(.27 + nz, .44, hi), g = lerp(.40 + nz, .43, hi), b = lerp(.20 + nz * .6, .27, hi); r = lerp(r, .42, rock); g = lerp(g, .39, rock); b = lerp(b, .36, rock); r = lerp(r, .95, snow); g = lerp(g, .96, snow); b = lerp(b, .98, snow);
    co[k * 3] = lin(r); co[k * 3 + 1] = lin(g); co[k * 3 + 2] = lin(b);
  }
  for (let j = 0; j < cny - 1; j++) for (let i = 0; i < cnx - 1; i++) { const k = j * cnx + i; if (inFine[k] && inFine[k + 1] && inFine[k + cnx] && inFine[k + cnx + 1]) continue; idx.push(k, k + 1, k + cnx + 1, k, k + cnx + 1, k + cnx); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.computeVertexNormals();
  const far = TERR.far = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: .3 })); far.name = 'cordillera'; satPatch(far.material, true); hueco(far); far.matrixAutoUpdate = false; G.scene.add(far);
  return group;
}

/* la malla fina solo hace falta cerca; más allá de kilómetro y medio basta su versión gruesa */
export function updateTerrain(x, y) { let ch = false; for (const f of TERR.fine) { const near = Math.abs(f.x - x) < 1500 && Math.abs(f.y - y) < 1500; if (f.hi.visible !== near) { f.hi.visible = near; TERR.hide[f.ci] = near ? 255 : 0; ch = true; } } if (ch) TERR.hideTex.needsUpdate = true; }
