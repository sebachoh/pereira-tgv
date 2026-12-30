/* Los dibujos grandes (fachadas, avisos, murales) solo están a tamaño completo cerca de la cámara.
   Un lienzo de 4096 × 4096 son 64 MB en la pestaña y 85 en la tarjeta, y la ciudad tiene centenares. Aquí, según se van construyendo las zonas,
   cada lienzo se guarda como PNG en tiras (sin pérdida: ocupa unas veinte veces menos), se vacía, y en la tarjeta queda solo una
   copia de 1/8. Al acercarse la cámara se abre en segundo plano, se sube por tiras (unas pocas por cuadro) y se cambia de golpe; al alejarse se suelta.
   No se nota el cambio porque la copia pequeña SON los niveles 3 en adelante de los mipmaps del dibujo grande, y el radio de cada dibujo sale
   de sus píxeles por metro: a esa distancia la tarjeta ya no leería ningún nivel más fino.

   Las zonas nuevas no tienen que hacer nada: arranque (main.js) llama a recogeLienzos() tras cada tanda y todo CanvasTexture de la escena
   de más de MIN píxeles entra solo. Condiciones: el lienzo queda terminado al construirse; si se vuelve a pintar durante el juego, hay que marcar
   la textura con  t.userData.vivo = true. Lo que se mueve (GRUPOS_VIVOS, mallas repetidas) se queda siempre a tamaño completo. */
import * as THREE from 'three';
import { G } from './scene.js';

export const LIEN = { on: false, E: [], cerca: 0, mb: 0, png: 0, pend: 0, saltos: 0, ms: 0 };
const MIN = 30000, K = 3, F = 1 << K, TIRA = 256, CEL = 32, MAXR = 900;
const CAMPOS = ['map', 'emissiveMap', 'alphaMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'bumpMap', 'aoMap'];
const GRUPOS_VIVOS = new Set(['tren', 'megabuses', 'megacable', 'carros', 'cerca', 'vegetacion', 'arboles-3d']);

/* ───────── los obreros: comprimen y abren tiras fuera del hilo del juego ───────── */
const OBRERO = `onmessage = async e => { const { id, bm, blob } = e.data; try {
  if (bm) { const o = new OffscreenCanvas(bm.width, bm.height), c = o.getContext('2d', { willReadFrequently: true }); c.globalCompositeOperation = 'copy'; c.drawImage(bm, 0, 0); bm.close(); postMessage({ id, r: await o.convertToBlob({ type: 'image/png' }) }); }
  else { const r = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); postMessage({ id, r }, [r]); }
} catch (x) { postMessage({ id, err: String(x) }); } };`;
let obreros = [], sig = 0, nid = 0; const espera = new Map();
function manda(d, tr) { return new Promise((ok, mal) => { const id = ++nid; espera.set(id, [ok, mal]); obreros[sig = (sig + 1) % obreros.length].postMessage({ id, ...d }, tr || []); }); }

/* enciende el sistema solo si el navegador guarda y devuelve los píxeles tal cual; si no, todo queda como antes */
export async function initLienzos() {
  if (!G.renderer.capabilities.isWebGL2 || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined' || /[?&]sinlienzos/.test(location.search)) return;
  try {
    const url = URL.createObjectURL(new Blob([OBRERO], { type: 'text/javascript' })), n = Math.max(2, Math.min(6, (navigator.hardwareConcurrency || 4) - 1));
    for (let i = 0; i < n; i++) { const w = new Worker(url); w.onmessage = e => { const p = espera.get(e.data.id); espera.delete(e.data.id); if (p) e.data.err ? p[1](new Error(e.data.err)) : p[0](e.data.r); }; w.onerror = () => { for (const p of espera.values()) p[1](new Error('obrero')); espera.clear(); }; obreros.push(w); }
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 4; const c = cv.getContext('2d'); c.fillStyle = '#c81e5a'; c.fillRect(0, 0, 4, 2); c.fillStyle = '#143c78'; c.fillRect(0, 2, 2, 2);
    const plazo = new Promise((_, no) => setTimeout(() => no(new Error('plazo')), 8000)), bm = await createImageBitmap(cv), r = await Promise.race([manda({ blob: await manda({ bm }, [bm]) }), plazo]);
    const gl = G.renderer.getContext(), t = gl.createTexture(), f = gl.createFramebuffer(), px = new Uint8Array(64); G.renderer.state.bindTexture(gl.TEXTURE_2D, t); desempaca(gl);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 4, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, r); r.close(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.readPixels(0, 0, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, px);
    G.renderer.state.unbindTexture(); gl.deleteFramebuffer(f); gl.deleteTexture(t); G.renderer.resetState();
    const son = (i, ...v) => v.every((x, k) => Math.abs(px[i * 4 + k] - x) <= 1); LIEN.on = son(0, 20, 60, 120, 255) && px[3 * 4 + 3] === 0 && son(12, 200, 30, 90, 255) && son(15, 200, 30, 90, 255);
  } catch (e) { console.warn('Lienzos: el navegador no puede guardarlos comprimidos; quedan enteros en memoria.', e.message); }
  if (!LIEN.on) { for (const w of obreros) w.terminate(); obreros = []; return; }
  G.renderer.domElement.addEventListener('webglcontextrestored', recupera);
}
/* las texturas de lienzo suben volteadas y sin premultiplicar; las tiras ya vienen así del obrero */
function desempaca(gl) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); }

/* ───────── a qué distancia hace falta el dibujo entero ───────── */
const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
function vivo(o) { for (let p = o; p; p = p.parent) if (GRUPOS_VIVOS.has(p.name) || p.isInstancedMesh || p.isSkinnedMesh) return true; return false; }
/* celdas de 32 m que toca la malla y muestras de su densidad, en píxeles por metro */
function mide(e, o, t) {
  const g = o.geometry, P = g.attributes.position, U = g.attributes.uv; if (vivo(o) || !P || !U || !P.array || !U.array || (g.index && !g.index.array)) { e.siempre = true; return; }
  o.updateWorldMatrix(true, false); const M = o.matrixWorld, I = g.index, n = I ? I.count : P.count, sx = t.repeat.x * e.w, sy = t.repeat.y * e.h, k0 = Math.max(0, g.drawRange.start), k1 = Math.min(n, k0 + g.drawRange.count), cada = 3 * Math.ceil((k1 - k0) / 60000);
  for (let k = k0; k + 2 < k1; k += 3) { const i = I ? I.getX(k) : k, j = I ? I.getX(k + 1) : k + 1, l = I ? I.getX(k + 2) : k + 2;
    a.fromBufferAttribute(P, i).applyMatrix4(M); b.fromBufferAttribute(P, j).applyMatrix4(M); c.fromBufferAttribute(P, l).applyMatrix4(M);
    const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), y0 = Math.min(a.y, b.y, c.y), y1 = Math.max(a.y, b.y, c.y), z0 = Math.min(a.z, b.z, c.z), z1 = Math.max(a.z, b.z, c.z); if (!(x1 - x0 < 3000 && z1 - z0 < 3000)) { e.siempre = true; return; }
    for (let X = Math.floor(x0 / CEL); X <= Math.floor(x1 / CEL); X++) for (let Z = Math.floor(z0 / CEL); Z <= Math.floor(z1 / CEL); Z++) { const q = X * 65536 + Z, h = e.cel.get(q); if (h) { if (y0 < h[2]) h[2] = y0; if (y1 > h[3]) h[3] = y1; } else e.cel.set(q, [X * CEL, Z * CEL, y0, y1]); }
    if ((k - k0) % cada) continue; const ux = U.getX(j) - U.getX(i), uy = U.getY(j) - U.getY(i), wx = U.getX(l) - U.getX(i), wy = U.getY(l) - U.getY(i), au = Math.abs(ux * wy - uy * wx) * sx * sy; b.sub(a); c.sub(a); const am = v.crossVectors(b, c).length(); if (am > 1e-4 && au > 1e-3) e.den.push([Math.sqrt(au / am), am]); }
}
/* la densidad con la que cumple el 99 % de la superficie: lo más estirado es lo que antes necesita el dibujo entero */
function cierra(e) { if (e.siempre) return; if (e.cel.size > 3000 || !(e.den.length || e.ppm)) { e.siempre = true; e.den = []; return; } e.den.sort((p, q) => p[0] - q[0]); let s = 0; for (const d of e.den) s += d[1]; let m = 0; for (const d of e.den) { m += d[1]; if (m >= s * .01) { e.ppm = e.ppm ? Math.min(e.ppm, d[0]) : d[0]; break; } } e.den = []; e.C = [...e.cel.values()]; }

/* ───────── recoger lo construido ───────── */
const visto = new WeakMap(), hechas = new WeakSet();   /* visto: lienzo → entrada; hechas: mallas ya miradas */
export async function recogeLienzos() {
  if (!LIEN.on) return; const nuevos = [];
  G.scene.traverse(o => { if (!o.material || !o.geometry || hechas.has(o)) return; hechas.add(o);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) for (const k of CAMPOS) { const t = m[k]; if (!t || !t.isTexture) continue; const cv = t.image; let e = visto.get(t.source);
      if (!e) { if (!(cv instanceof HTMLCanvasElement) || cv.width * cv.height < MIN) continue; e = { cv, w: cv.width, h: cv.height, T: [], usos: [], cel: new Map(), den: [], siempre: false, noche: true, est: 'nueva', C: null, ppm: 0, d: 1e9 }; visto.set(t.source, e); nuevos.push(e); }
      if (t.userData.vivo || t.isVideoTexture || !t.generateMipmaps || t.minFilter !== THREE.LinearMipmapLinearFilter || t.flipY !== true || t.premultiplyAlpha) e.nunca = true;
      if (!e.T.includes(t)) { e.T.push(t); if (e.est !== 'nueva') { console.warn('Lienzos: textura nueva sobre un lienzo ya guardado', o.name); } }
      if (k !== 'emissiveMap') e.noche = false; mide(e, o, t); if (e.est !== 'nueva') cierra(e); } });
  for (const e of nuevos) { if (e.nunca) { e.est = 'nunca'; continue; } cierra(e); LIEN.E.push(e); while (LIEN.pend > 3e8) await new Promise(r => setTimeout(r, 15)); await guarda(e); }
}
/* una por textura, aunque compartan lienzo: cada una con su propia forma de repetirse */
const mipN = (w, h) => Math.floor(Math.log2(Math.max(w, h))) + 1;
function nueva(t, w, h, niveles) { const gl = G.renderer.getContext(), x = gl.createTexture(); G.renderer.state.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, niveles, t.colorSpace === THREE.SRGBColorSpace ? gl.SRGB8_ALPHA8 : gl.RGBA8, w, h); parametros(gl, t); return x; }
function parametros(gl, t) { const W = { [THREE.RepeatWrapping]: gl.REPEAT, [THREE.ClampToEdgeWrapping]: gl.CLAMP_TO_EDGE, [THREE.MirroredRepeatWrapping]: gl.MIRRORED_REPEAT }, p = (k, x) => gl.texParameteri(gl.TEXTURE_2D, k, x);
  p(gl.TEXTURE_WRAP_S, W[t.wrapS]); p(gl.TEXTURE_WRAP_T, W[t.wrapT]); p(gl.TEXTURE_MAG_FILTER, t.magFilter === THREE.NearestFilter ? gl.NEAREST : gl.LINEAR); p(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const x = G.renderer.extensions.get('EXT_texture_filter_anisotropic'); if (x && t.anisotropy > 1) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, G.renderer.capabilities.getMaxAnisotropy())); }
const prop = t => G.renderer.properties.get(t);
/* three reparte una misma textura de la tarjeta entre las que comparten lienzo y ajustes: se agrupan igual */
const llave = t => [t.wrapS, t.wrapT, t.magFilter, t.anisotropy, t.colorSpace].join();
function caras(e) { const M = new Map(); for (const t of e.T) { const k = llave(t); if (!M.has(k)) M.set(k, []); M.get(k).push(t); } return [...M.values()]; }
function pon(L, x) { for (const t of L) prop(t).__webglTexture = x; }

async function guarda(e) {
  const r = G.renderer, mb = e.w * e.h * 4; LIEN.pend += mb; e.est = 'guardando';
  const S = []; for (let y = 0; y < e.h; y += TIRA) S.push(createImageBitmap(e.cv, 0, y, e.w, Math.min(TIRA, e.h - y)));
  for (const t of e.T) r.initTexture(t);
  if (!e.siempre) for (const L of caras(e)) { const g = prop(L[0]).__webglTexture; pon(L, copia(L[0], g, e, 0, K)); r.getContext().deleteTexture(g); }
  const B = await Promise.all(S); e.cv.width = e.cv.height = 1;   /* las tiras ya son copia: el lienzo sobra */
  e.png = null; e.niv = e.siempre ? 0 : K;
  Promise.all(B.map(bm => manda({ bm }, [bm]))).then(P => { e.png = P; for (const p of P) LIEN.png += p.size; e.est = 'quieta'; LIEN.pend -= mb; }, x => { console.error('Lienzos: no se pudo guardar un dibujo', x); LIEN.pend -= mb; e.est = 'rota'; });
}
/* los niveles de k0 en adelante de una textura que empieza en el nivel de0, tal cual, en otra más pequeña */
function copia(t, grande, e, de0, k0) {
  const gl = G.renderer.getContext(), n = mipN(e.w, e.h), x = nueva(t, Math.max(1, e.w >> k0), Math.max(1, e.h >> k0), n - k0), A = gl.createFramebuffer(), D = gl.createFramebuffer(); G.renderer.state.unbindTexture();
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, A); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, D); gl.disable(gl.SCISSOR_TEST);
  for (let k = k0; k < n; k++) { const w = Math.max(1, e.w >> k), h = Math.max(1, e.h >> k); gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, grande, k - de0); gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, k - k0); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
  gl.deleteFramebuffer(A); gl.deleteFramebuffer(D); G.renderer.resetState(); G.renderer.setRenderTarget(null); return x;
}

/* ───────── durante el juego ───────── */
const ult = new THREE.Vector3(1e9, 0, 0), p0 = new THREE.Vector3(); let turno = 0, vel = 0, obra = null, tPar = 0; const cola = [];
function distancia(e, p) { let m = 1e18; for (const q of e.C) { const dx = Math.max(q[0] - p.x, 0, p.x - q[0] - CEL), dz = Math.max(q[1] - p.z, 0, p.z - q[1] - CEL), dy = Math.max(q[2] - p.y, 0, p.y - q[3]), d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } return Math.sqrt(m); }
/* A la distancia d un píxel de pantalla abarca d · ppm / px píxeles del dibujo: con 2 o más basta la mitad de tamaño (la cuarta parte de memoria) y con F
   o más, la copia pequeña. Los tamaños son tres: entero (0), mitad (1) y copia pequeña (K). «mas» son los metros de adelanto para tenerlo abierto antes. */
let px = 1000; const radio = (e, n) => Math.min(MAXR, (n ? F : 2) * px / e.ppm);
function toca(e, d, mas) { if (e.siempre) return 0; if (LIEN.todo) return d < 1000 ? 0 : K;   /* TGV.LIEN.todo = true: todo entero, para comparar */
  if (e.noche && G.el > (e.niv < K ? 20 : 14)) return K;   /* lo que solo alumbra de noche no se abre de día */
  const h = e.niv === 0 ? 1.25 : 1, i = e.niv < K ? 1.25 : 1, w = e.niv < K ? 60 : 0; return d < radio(e, 0) * h + mas * .5 + w * .5 ? 0 : d < radio(e, 1) * i + mas + w * 2 ? 1 : K; }
const pesa = (e, n) => n < K ? e.w * e.h * 16 / 3e6 / (1 << 2 * n) : 0;
function abre(e) { e.est = 'abriendo'; e.tiras = new Array(e.png.length);
  e.png.forEach((blob, i) => manda({ blob }).then(bm => { if (e.est !== 'abriendo') { bm.close(); return; } e.tiras[i] = bm; }, x => { console.error('Lienzos: no se pudo abrir un dibujo', x); e.est = 'rota'; })); }
/* deja cada cara con la textura x del nivel n y borra la que tenía */
function cambia(e, n, hace) { const gl = G.renderer.getContext(); for (const L of e.caras) { const viejo = L.gl; L.gl = hace(L); pon(L, L.gl || L.baja); if (viejo && viejo !== L.gl) gl.deleteTexture(viejo); } LIEN.mb += pesa(e, n) - pesa(e, e.niv); if (n < K !== e.niv < K) LIEN.cerca += n < K ? 1 : -1; e.niv = n; }
/* un paso de la obra: reservar, una tira, los mipmaps o el cambio. true: terminado; null: su tira aún no está abierta */
function sube(e) { const r = G.renderer, gl = r.getContext();
  if (!e.caras) e.caras = caras(e).map(L => { L.baja = prop(L[0]).__webglTexture; L.gl = null; return L; });
  if (e.fila === undefined) { for (const L of e.caras) L.nuevo = nueva(L[0], e.w, e.h, mipN(e.w, e.h)); e.fila = 0; r.state.unbindTexture(); return false; }
  if (e.fila < e.tiras.length) { const bm = e.tiras[e.fila]; if (!bm) return null; const y = e.h - e.fila * TIRA - bm.height; desempaca(gl); for (const L of e.caras) { r.state.bindTexture(gl.TEXTURE_2D, L.nuevo); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, bm); } bm.close(); e.tiras[e.fila++] = null; r.state.unbindTexture(); return false; }
  if (e.tiras.length) { for (const L of e.caras) { r.state.bindTexture(gl.TEXTURE_2D, L.nuevo); gl.generateMipmap(gl.TEXTURE_2D); } r.state.unbindTexture(); e.tiras = []; e.fila = 0; return false; }
  const n = e.pide === 1 ? 1 : 0; cambia(e, n, L => { if (!n) return L.nuevo; const x = copia(L[0], L.nuevo, e, 0, 1); gl.deleteTexture(L.nuevo); return x; }); for (const L of e.caras) L.nuevo = null;
  e.fila = undefined; e.tiras = null; e.est = 'quieta'; return true; }

/* Se llama en cada cuadro, con la cámara ya puesta. Devuelve true si conviene no dibujar este cuadro: la cámara acaba de saltar lejos
   («Ver», bajar del tren…) y los dibujos de al lado aún se están abriendo; queda el cuadro anterior en pantalla, nunca más de un segundo. */
export function pasoLienzos(dt, congela = true) {
  if (!LIEN.on) return false; const cam = G.camera, p = p0.copy(cam.position), t0 = performance.now(), mov = p.distanceTo(ult), salto = mov > 80; ult.copy(p);
  px = G.renderer.domElement.height / 2 / Math.tan(cam.fov * Math.PI / 360) * 1.1;
  if (salto) { vel = 0; tPar = t0; LIEN.saltos++; } else if (dt > 0) vel += (Math.min(mov / dt, 400) - vel) * Math.min(1, dt * 4);
  const mas = Math.min(600, 60 + vel * 5), E = LIEN.E, n = salto ? E.length : Math.ceil(E.length / 12);
  for (let k = 0; k < n; k++) { const e = E[turno = (turno + 1) % E.length]; if (!e || (e.siempre ? !e.niv : !e.C)) continue; e.d = e.siempre ? 0 : distancia(e, p);
    const q = toca(e, e.d, mas); if (e.est === 'quieta') { if (q < e.niv) { e.pide = q; e.est = 'cola'; cola.push(e); } else if (q > e.niv) cambia(e, q, L => q === K ? null : copia(L[0], L.gl, e, e.niv, q)); }
    else if (e.est === 'cola') { if (q >= e.niv) { e.est = 'quieta'; cola.splice(cola.indexOf(e), 1); } else e.pide = q; } else if (e.est === 'abriendo' && q < e.pide) e.pide = q; }
  const enSalto = t0 - tPar < 1000; let abiertas = 0; for (const e of enObra) abiertas += e.w * e.h; if (cola.length) { cola.sort((x, y) => x.d - radio(x, 1) - y.d + radio(y, 1)); while (cola.length && (abiertas < 3.4e7 || (enSalto && abiertas < 7e7))) { const e = cola.shift(); abre(e); enObra.push(e); abiertas += e.w * e.h; } }
  /* unos 8 MB por cuadro, o 2 ms; si se acaba de saltar, todo lo que esté listo */
  if (enObra.length) { const tope = enSalto ? 60 : 2; let i = 0, mb = 0; while (i < enObra.length && performance.now() - t0 < tope && (enSalto || mb < 8)) { const e = enObra[i]; if (e.est === 'rota') { enObra.splice(i, 1); continue; } const tira = e.fila < (e.tiras ? e.tiras.length : 0), s = sube(e); if (s === null) { i++; continue; } mb += tira ? e.w * TIRA * 4e-6 : e.w * e.h * 1e-6;   /* reservar, hacer los mipmaps y cambiar también pesan */ if (s) enObra.splice(i, 1); } }
  LIEN.ms = performance.now() - t0; if (!enSalto || !congela) return false; const urge = e => e.d < radio(e, 1); return enObra.some(urge) || cola.some(urge);
}
const enObra = [];
/* antes de saltar a un lugar ya se van abriendo sus dibujos (al pasar el puntero por su botón) */
export function preveLienzos(x, y, z) { if (!LIEN.on) return; p0.set(x, z, -y); for (const e of LIEN.E) if (e.est === 'quieta' && e.C) { const d = distancia(e, p0), q = toca(e, d, 40); if (q < e.niv) { e.d = d; e.pide = q; e.est = 'cola'; cola.push(e); } } }
/* la tarjeta perdió todo (portátil que vuelve de dormir, pestaña de un celular): three vuelve a subir lo suyo y aquí se rehace lo guardado */
async function recupera() { cola.length = enObra.length = 0; for (const e of LIEN.E) { e.caras = null; e.fila = undefined; if (!e.png) continue;
  const cv = document.createElement('canvas'); cv.width = e.w; cv.height = e.h; const x = cv.getContext('2d'); let y = 0; for (const b of e.png) { const bm = await createImageBitmap(b); x.drawImage(bm, 0, y); y += bm.height; bm.close(); }
  for (const t of e.T) { t.source.data = cv; t.needsUpdate = true; G.renderer.initTexture(t); } if (!e.siempre) for (const L of caras(e)) { const g = prop(L[0]).__webglTexture; pon(L, copia(L[0], g, e, 0, K)); G.renderer.getContext().deleteTexture(g); } cv.width = cv.height = 1; e.niv = e.siempre ? 0 : K; e.est = 'quieta'; } LIEN.cerca = 0; LIEN.mb = 0; }
