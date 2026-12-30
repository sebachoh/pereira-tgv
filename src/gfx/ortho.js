/* Foto aérea real sobre el terreno, los parques y las cubiertas de Pereira (Esri World Imagery).
   Las teselas se piden en vivo alrededor del tren, con la clave que el usuario pega en la página, y se copian en dos mosaicos:
   uno fino (zoom 19, 30 cm por píxel, ~1,2 km de lado) y otro amplio (zoom 17, 1,2 m por píxel, ~4,9 km). Cada mosaico es toroidal:
   la tesela (x, y) vive siempre en la casilla (x mod n, y mod n), de modo que al avanzar solo se cargan las que entran.
   Hoy está apagada y sin botón (ACTIVA): los materiales se quedan como estaban y no se reserva memoria para los mosaicos. Para volver a
   usarla, ACTIVA = true y llamar desde main.js a initOrtho(), setOrtho() y, en cada cuadro, updateOrtho().
   Los materiales la muestrean por posición en el mundo; nada se guarda en disco. */
import * as THREE from 'three';
import { M } from '../world.js';
import { G } from './scene.js';

const ACTIVA = false;
const TS = 256, CFG = [{ z: 19, n: 16 }, { z: 17, n: 16 }];
const BOX = [-300, -300, 7300, 4400];   /* solo Pereira (metros del mapa) */
const Y0 = 2800, TOPE = 15000, mod = (a, n) => ((a % n) + n) % n;
const URL_ESRI = (z, y, x, k) => `https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}?token=${encodeURIComponent(k)}`;
export const ORTHO_CREDIT = 'Foto aérea: Powered by Esri · Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community';

export const ORTHO = { on: false, test: false, key: '', blocked: false, focus: null, L: [], stat: { asked: 0, done: 0, fail: 0, msg: '' },
  uni: { uOrOn: { value: 0 }, uOrA0: { value: null }, uOrA1: { value: null }, uOrV0: { value: null }, uOrV1: { value: null },
    uOrT0: { value: new THREE.Vector4() }, uOrT1: { value: new THREE.Vector4() }, uOrM: { value: new THREE.Vector4() }, uOrF: { value: new THREE.Vector4(0, 0, 1, 1) } } };

const GLSL = `
uniform float uOrOn; uniform sampler2D uOrA0, uOrA1, uOrV0, uOrV1; uniform vec4 uOrT0, uOrT1, uOrM, uOrF; varying vec3 vOrW;
vec4 orthoAt(vec2 w) {
  if (uOrOn < 0.5) return vec4(0.0);
  float d = distance(w, uOrF.xy);
  vec2 t0 = w * uOrT0.xy + uOrT0.zw, t1 = w * uOrT1.xy + uOrT1.zw, u0 = (t0 + uOrM.xy) / ${CFG[0].n.toFixed(1)}, u1 = (t1 + uOrM.zw) / ${CFG[1].n.toFixed(1)};
  vec3 c0 = texture2D(uOrA0, u0).rgb, c1 = texture2D(uOrA1, u1).rgb;
  float a0 = texture2D(uOrV0, u0).r * (1.0 - smoothstep(uOrF.z * 0.78, uOrF.z * 0.97, d)) * step(0.0, min(t0.x, t0.y)) * step(max(t0.x, t0.y), ${CFG[0].n.toFixed(1)});
  float a1 = texture2D(uOrV1, u1).r * (1.0 - smoothstep(uOrF.w * 0.80, uOrF.w * 0.98, d)) * step(0.0, min(t1.x, t1.y)) * step(max(t1.x, t1.y), ${CFG[1].n.toFixed(1)}) * (1.0 - a0);
  float a = a0 + a1; return vec4((c0 * a0 + c1 * a1) / max(a, 0.0001), a);
}`;

/* Hace que un material tome la foto donde la haya. modo 0: en toda su superficie · 1: solo en las caras horizontales (cubiertas).
   det: de cerca, la textura propia del material (tejas, láminas) modula la foto para que no se vea borrosa.
   cerca: [r0, r1] en metros desde el punto de interés: dentro de r0 la foto no se pone y entra poco a poco hasta r1 (así las
   cubiertas de alrededor del tren son tejados modelados y la foto queda para lo lejano). */
export function orthoPatch(mat, modo, k, det, cerca) {
  if (!ACTIVA) return;
  const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r); Object.assign(sh.uniforms, ORTHO.uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrW;').replace('#include <project_vertex>', '#include <project_vertex>\nvOrW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>\n  { vec4 oc = orthoAt(vOrW.xz);${modo ? ' vec3 on = normalize(cross(dFdx(vOrW), dFdy(vOrW))); oc.a *= step(0.7, abs(on.y));' : ''} ${cerca ? ` oc.a *= smoothstep(${cerca[0].toFixed(1)}, ${cerca[1].toFixed(1)}, distance(vOrW.xz, uOrF.xy));` : ''} ${det ? ' float od = clamp(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) / 0.30, 0.72, 1.3); oc.rgb *= mix(od, 1.0, smoothstep(30.0, 150.0, length(vViewPosition)));' : ''} diffuseColor.rgb = mix(diffuseColor.rgb, oc.rgb, oc.a * ${k.toFixed(2)}); }`);
  };
  mat.customProgramCacheKey = () => pk + '|foto' + modo + k + (det ? 'd' : '') + (cerca ? 'c' + cerca.join('-') : ''); mat.needsUpdate = true;
}

export function initOrtho() {
  ORTHO.L = CFG.map(c => {
    const n2 = 2 ** c.z, ax = n2 / (360 * M.kx), bx = (M.lon0 + M.x0 / M.kx + 180) / 360 * n2;
    const ty = Y => { const lat = (M.lat0 + (Y + M.y0) / M.ky) * Math.PI / 180; return (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * n2; };
    const ay = (ty(Y0 + 500) - ty(Y0 - 500)) / 1000, by = ty(Y0) - ay * Y0;   /* fila ≈ ay·Y + by: en 5 km el error no llega a 20 cm */
    const tex = new THREE.FramebufferTexture(c.n * TS, c.n * TS); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.flipY = false; tex.anisotropy = 4;
    const val = new Uint8Array(c.n * c.n), vt = new THREE.DataTexture(val, c.n, c.n, THREE.RedFormat, THREE.UnsignedByteType); vt.wrapS = vt.wrapT = THREE.RepeatWrapping; vt.magFilter = vt.minFilter = THREE.NearestFilter; vt.needsUpdate = true;
    return { z: c.z, n: c.n, ax, bx, ay, by, tex, val, vt, ox: NaN, oy: NaN, tile: new Array(c.n * c.n).fill(''), load: new Uint8Array(c.n * c.n), pend: [], R: (c.n / 2 - 1) / ax };
  });
  const U = ORTHO.uni; U.uOrA0.value = ORTHO.L[0].tex; U.uOrA1.value = ORTHO.L[1].tex; U.uOrV0.value = ORTHO.L[0].vt; U.uOrV1.value = ORTHO.L[1].vt;
}

/* Enciende o apaga la foto. Con otra clave u otro origen se vacían los mosaicos. */
export function setOrtho(on, key, test) {
  const src = (test ? 'prueba' : 'esri') + '|' + (key || '');
  if (src !== ORTHO.src) { ORTHO.src = src; ORTHO.blocked = false; ORTHO.stat.msg = ''; ready.length = 0;
    for (const L of ORTHO.L) { L.val.fill(0); L.vt.needsUpdate = true; L.tile.fill(''); L.load.fill(0); L.pend.length = 0; L.ox = NaN; } }
  ORTHO.key = key || ''; ORTHO.test = !!test; ORTHO.on = !!on && (ORTHO.test || !!ORTHO.key);
  if (!ORTHO.on) ORTHO.uni.uOrOn.value = 0;
}

let active = 0, frame = 0; const ready = [], SRC = new THREE.Texture(), POS = new THREE.Vector2();

function testTile(z, tx, ty) {   /* tesela de prueba: damero con su número, para comprobar el encaje sin gastar cuota */
  const c = new OffscreenCanvas(TS, TS), g = c.getContext('2d'); g.fillStyle = (tx + ty) & 1 ? '#7f9361' : '#a59a80'; g.fillRect(0, 0, TS, TS);
  g.strokeStyle = z > 18 ? '#c8102e' : '#1438a8'; g.lineWidth = 6; g.strokeRect(0, 0, TS, TS); g.fillStyle = '#15171a'; g.font = 'bold 28px sans-serif'; g.fillText(z + ' / ' + tx, 14, 44); g.fillText('' + ty, 14, 78); g.fillText('N ↑', 14, 240);
  g.beginPath(); g.arc(TS / 2, TS / 2, 9, 0, 7); g.fill(); return createImageBitmap(c);
}
async function realTile(z, tx, ty) {
  const r = await fetch(URL_ESRI(z, ty, tx, ORTHO.key), { mode: 'cors', credentials: 'omit' }), ct = r.headers.get('content-type') || '';
  if (!r.ok || !ct.startsWith('image/')) { if (r.status !== 404) { ORTHO.blocked = true; ORTHO.stat.msg = 'Esri rechazó la petición (código ' + r.status + '). Revisa que la clave esté bien copiada y tenga permiso de mapas base.'; } throw new Error('tesela'); }
  return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
function ask(L, s, tx, ty) {
  const id = tx + '/' + ty; L.load[s] = 1; active++; ORTHO.stat.asked++;
  const done = bmp => { active--; if (L.tile[s] !== id) { if (bmp) bmp.close(); return; } if (!bmp) { L.load[s] = 2; ORTHO.stat.fail++; return; } ready.push({ L, s, id, bmp }); };
  (ORTHO.test ? testTile(L.z, tx, ty) : realTile(L.z, tx, ty)).then(done, () => done(null));
}

export function updateOrtho(fx, fy) {
  const U = ORTHO.uni; if (!ORTHO.on || !ORTHO.L.length) { U.uOrOn.value = 0; return; }
  if (ORTHO.focus) { fx = ORTHO.focus[0]; fy = ORTHO.focus[1]; }
  ORTHO.L.forEach((L, i) => {
    const ftx = L.ax * fx + L.bx, fty = L.ay * fy + L.by, ox = Math.round(ftx - L.n / 2), oy = Math.round(fty - L.n / 2);
    if (ox !== L.ox || oy !== L.oy) {
      L.ox = ox; L.oy = oy; L.pend.length = 0; let ch = false;
      for (let j = 0; j < L.n; j++) for (let k = 0; k < L.n; k++) {
        const tx = ox + k, ty = oy + j, s = mod(ty, L.n) * L.n + mod(tx, L.n), id = tx + '/' + ty;
        if (L.tile[s] !== id) { L.tile[s] = id; L.load[s] = 0; if (L.val[s]) { L.val[s] = 0; ch = true; } }
        if (L.load[s]) continue;
        const X = (tx + .5 - L.bx) / L.ax, Y = (ty + .5 - L.by) / L.ay; if (X < BOX[0] || X > BOX[2] || Y < BOX[1] || Y > BOX[3]) continue;
        L.pend.push([Math.hypot(tx + .5 - ftx, ty + .5 - fty), s, tx, ty]);
      }
      L.pend.sort((a, b) => b[0] - a[0]); if (ch) L.vt.needsUpdate = true;
    }
    (i ? U.uOrT1 : U.uOrT0).value.set(L.ax, -L.ay, L.bx - ox, L.by - oy);
  });
  const A = ORTHO.L[0], B = ORTHO.L[1];
  U.uOrM.value.set(mod(A.ox, A.n), mod(A.oy, A.n), mod(B.ox, B.n), mod(B.oy, B.n)); U.uOrF.value.set(fx, -fy, A.R, B.R); U.uOrOn.value = 1;
  /* pedir: hasta seis a la vez, primero lo más cercano al tren (a igualdad, el mosaico amplio) */
  while (active < 6 && !ORTHO.blocked) {
    if (ORTHO.stat.asked >= TOPE) { ORTHO.blocked = true; ORTHO.stat.msg = 'Se alcanzó el tope de ' + TOPE + ' teselas de esta sesión; recarga la página para seguir.'; break; }
    const a = A.pend[A.pend.length - 1], b = B.pend[B.pend.length - 1]; if (!a && !b) break;
    const L = !a || (b && b[0] <= a[0]) ? B : A, p = L.pend.pop(); if (L.load[p[1]] || L.tile[p[1]] !== p[2] + '/' + p[3]) continue; ask(L, p[1], p[2], p[3]);
  }
  /* subir a la tarjeta gráfica: pocas por fotograma; los niveles de detalle del mosaico se rehacen de vez en cuando, no con cada tesela */
  frame++; let up = 0;
  while (ready.length && up < 3) { const t = ready.shift(), L = t.L; if (L.tile[t.s] !== t.id) { t.bmp.close(); continue; }
    L.tex.generateMipmaps = false; SRC.image = t.bmp; G.renderer.copyTextureToTexture(POS.set((t.s % L.n) * TS, ((t.s / L.n) | 0) * TS), SRC, L.tex); L.tex.generateMipmaps = true; t.bmp.close();
    L.val[t.s] = 255; L.load[t.s] = 3; L.vt.needsUpdate = true; L.dirty = true; ORTHO.stat.done++; up++; }
  for (const L of ORTHO.L) if (L.dirty && (frame - (L.mipAt || 0) >= 12 || (!ready.length && !active))) {
    const gl = G.renderer.getContext(), pr = G.renderer.properties.get(L.tex); if (!pr.__webglTexture) continue;
    G.renderer.state.bindTexture(gl.TEXTURE_2D, pr.__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); G.renderer.state.unbindTexture(); L.dirty = false; L.mipAt = frame; }
}
