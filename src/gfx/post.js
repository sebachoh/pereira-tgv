/* Posproceso: la escena se dibuja en un lienzo de alto rango (medios flotantes, con suavizado de bordes) y de ahí sale a pantalla
   con resplandor («bloom») de lo que brilla más que el blanco —el disco del Sol, sus destellos en el agua, el vidrio y la lámina,
   y de noche faroles, ventanas y reflectores—, un punto más de saturación, viñeta suave y tramado para que el cielo no haga bandas.
   El resplandor es de filtro doble (Kawase): se reduce cuatro veces a la mitad y se vuelve a ampliar sumando, 9 pasadas baratas.
   Si el equipo no da medios flotantes, o el regulador de main.js ve que va justo, se apaga y se dibuja directo a pantalla como antes. */
import * as THREE from 'three';
import { lerp } from '../util.js';

export const POST = { on: false, ok: false, forzado: false, rt: null, D: [], U: [], w: 0, h: 0, N: 4 };
const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
/* lo que pasa del umbral, con rodilla suave; se acota para que un píxel suelto muy brillante no parpadee */
const FS_BRILLO = `uniform sampler2D tA; uniform vec2 uPx; uniform float uThr; varying vec2 vUv;
void main(){ vec3 c = (texture2D(tA, vUv + uPx * vec2(-.5, -.5)).rgb + texture2D(tA, vUv + uPx * vec2(.5, -.5)).rgb + texture2D(tA, vUv + uPx * vec2(-.5, .5)).rgb + texture2D(tA, vUv + uPx * vec2(.5, .5)).rgb) * .25;
  c = min(c, vec3(14.0)); float l = max(c.r, max(c.g, c.b)), k = uThr * .5, s = clamp(l - uThr + k, 0.0, 2.0 * k); s = s * s / (4.0 * k + 1e-4);
  gl_FragColor = vec4(c * max(s, l - uThr) / max(l, 1e-4), 1.0); }`;
const FS_BAJA = `uniform sampler2D tA; uniform vec2 uPx; varying vec2 vUv;
void main(){ vec3 c = texture2D(tA, vUv).rgb * 4.0 + texture2D(tA, vUv + uPx * vec2(-1., -1.)).rgb + texture2D(tA, vUv + uPx * vec2(1., -1.)).rgb + texture2D(tA, vUv + uPx * vec2(-1., 1.)).rgb + texture2D(tA, vUv + uPx * vec2(1., 1.)).rgb;
  gl_FragColor = vec4(c * .125, 1.0); }`;
const FS_SUBE = `uniform sampler2D tA, tB; uniform vec2 uPx; varying vec2 vUv;
void main(){ vec3 c = texture2D(tA, vUv + uPx * vec2(-2., 0.)).rgb + texture2D(tA, vUv + uPx * vec2(2., 0.)).rgb + texture2D(tA, vUv + uPx * vec2(0., -2.)).rgb + texture2D(tA, vUv + uPx * vec2(0., 2.)).rgb
    + (texture2D(tA, vUv + uPx * vec2(-1., 1.)).rgb + texture2D(tA, vUv + uPx * vec2(1., 1.)).rgb + texture2D(tA, vUv + uPx * vec2(-1., -1.)).rgb + texture2D(tA, vUv + uPx * vec2(1., -1.)).rgb) * 2.0;
  gl_FragColor = vec4(c / 12.0 + texture2D(tB, vUv).rgb, 1.0); }`;
const FS_FIN = `uniform sampler2D tA, tB; uniform float uBloom, uSat, uVig, uTime; varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec3 c = texture2D(tA, vUv).rgb + texture2D(tB, vUv).rgb * uBloom;
  float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, uSat), 0.0);
  vec2 q = vUv - .5; c *= 1.0 - uVig * smoothstep(.18, .75, dot(q, q) * 2.0);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - .5) / 255.0;
}`;
let R, cam, quad, mBrillo, mBaja, mSube, mFin; const v2 = new THREE.Vector2();
const sm = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, fog: false });
const blanco = o => new THREE.WebGLRenderTarget(4, 4, Object.assign({ type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }, o || {}));

export function initPost(renderer) {
  R = renderer; const gl = R.getContext();
  POST.ok = !!(R.capabilities.isWebGL2 && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))); if (!POST.ok) return POST;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new THREE.Mesh(g, null); quad.frustumCulled = false;
  POST.rt = blanco({ depthBuffer: true, samples: 4 }); for (let i = 0; i < POST.N; i++) { POST.D.push(blanco()); if (i < POST.N - 1) POST.U.push(blanco()); }
  mBrillo = sm(FS_BRILLO, { tA: { value: null }, uPx: { value: new THREE.Vector2() }, uThr: { value: 1 } }); mBrillo.toneMapped = false;
  mBaja = sm(FS_BAJA, { tA: { value: null }, uPx: { value: new THREE.Vector2() } }); mBaja.toneMapped = false;
  mSube = sm(FS_SUBE, { tA: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() } }); mSube.toneMapped = false;
  mFin = sm(FS_FIN, { tA: { value: null }, tB: { value: null }, uBloom: { value: .3 }, uSat: { value: 1.08 }, uVig: { value: .22 }, uTime: { value: 0 } });
  POST.on = true; return POST;
}
/* el lienzo sigue al tamaño real de dibujo (que el regulador cambia); el resplandor trabaja desde la mitad */
function medidas() {
  R.getDrawingBufferSize(v2); const w = Math.max(8, v2.x | 0), h = Math.max(8, v2.y | 0); if (w === POST.w && h === POST.h) return; POST.w = w; POST.h = h; POST.rt.setSize(w, h);
  for (let i = 0; i < POST.N; i++) { const a = Math.max(2, w >> (i + 1)), b = Math.max(2, h >> (i + 1)); POST.D[i].setSize(a, b); if (POST.U[i]) POST.U[i].setSize(a, b); }
}
const pasa = (m, rt) => { quad.material = m; R.setRenderTarget(rt); R.render(quad, cam); };
/* antes de dibujar la escena: todo lo que se pinte hasta postEnd va al lienzo */
export function postBegin() { if (!POST.on) return false; medidas(); R.setRenderTarget(POST.rt); return true; }
/* después: resplandor y salida a pantalla. noche 0-1 (de noche el umbral baja: las luces son tenues frente al Sol) */
export function postEnd(noche, t) {
  const ac = R.autoClear, sa = R.shadowMap.needsUpdate; R.autoClear = false; R.shadowMap.needsUpdate = false; const D = POST.D, U = POST.U, n = POST.N;
  mBrillo.uniforms.tA.value = POST.rt.texture; mBrillo.uniforms.uPx.value.set(1 / POST.w, 1 / POST.h); mBrillo.uniforms.uThr.value = lerp(1.7, .5, noche); pasa(mBrillo, D[0]);
  for (let i = 1; i < n; i++) { mBaja.uniforms.tA.value = D[i - 1].texture; mBaja.uniforms.uPx.value.set(1 / D[i - 1].width, 1 / D[i - 1].height); pasa(mBaja, D[i]); }
  for (let i = n - 2; i >= 0; i--) { const a = i === n - 2 ? D[n - 1] : U[i + 1]; mSube.uniforms.tA.value = a.texture; mSube.uniforms.tB.value = D[i].texture; mSube.uniforms.uPx.value.set(.5 / a.width, .5 / a.height); pasa(mSube, U[i]); }
  mFin.uniforms.tA.value = POST.rt.texture; mFin.uniforms.tB.value = U[0].texture; mFin.uniforms.uBloom.value = lerp(.22, .5, noche); mFin.uniforms.uTime.value = t; pasa(mFin, null);
  R.autoClear = ac; R.shadowMap.needsUpdate = sa;
}
export function setPost(on, forzado) { POST.on = !!on && POST.ok; if (forzado !== undefined) POST.forzado = forzado; if (!POST.on && R) R.setRenderTarget(null); }

/* Agua viva: a un material estándar de agua en calma (lagos, estanques, piscinas) le riza la normal con ondas que corren en coordenadas
   del mundo —tres trenes de onda cruzados y un rizo fino—, de modo que el reflejo del cielo tiembla y el Sol deja un reguero de destellos
   que el resplandor recoge. escala: tamaño de la onda (1 = lago; menos para una piscina); fuerza: cuánto se inclina la normal. */
export const AGUA = { uT: { value: 0 } };
export function aguaViva(mat, escala, fuerza) {
  const e = (1 / (escala || 1)).toFixed(3), f = (fuerza === undefined ? .04 : fuerza).toFixed(3);
  mat.onBeforeCompile = sh => {
    sh.uniforms.uAguaT = AGUA.uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAguaP;').replace('#include <project_vertex>', '#include <project_vertex>\n  vAguaP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAguaP; uniform float uAguaT;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec2 q = vAguaP.xz * ${e}; float t = uAguaT; q += vec2(sin(q.y * .37 + t * .31), cos(q.x * .29 - t * .23)) * 1.4;   /* deriva lenta: rompe la cuadrícula de las ondas */
    float a = cos(q.x * .71 + q.y * .43 + t * 1.1), b = cos(q.x * 1.37 - q.y * 1.93 - t * 1.6), c = cos(-q.x * 2.9 - q.y * 1.1 + t * 2.3), d = cos(q.x * 2.3 + q.y * 5.3 - t * 2.9);
    vec2 g = (vec2(.71, .43) * a + vec2(1.37, -1.93) * b * .55 + vec2(-2.9, -1.1) * c * .3 + vec2(2.3, 5.3) * d * .16) * ${f};
    float lejos = 1.0 / (1.0 + dot(vViewPosition, vViewPosition) * .00004);   /* de lejos las ondas no se resuelven: se alisan para que no hiervan */
    normal = normalize(normal + (viewMatrix * vec4(-g.x, 0.0, -g.y, 0.0)).xyz * lejos); }`);
  };
  mat.customProgramCacheKey = () => 'agua' + e + f; return mat;
}

/* Vidrio vivo: en un material de fachada con atlas, lo que en la textura es vidrio (azulado y oscuro, o marcado en el mapa de luces de la
   noche) se vuelve liso y algo metálico, de modo que refleja el cielo y devuelve el Sol en un destello que el resplandor recoge; el muro
   sigue mate. No añade texturas ni pasadas: son tres líneas en el sombreador del material. */
export function vidrioVivo(mat) {
  mat.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  float fVidrio = 0.0;
  #ifdef USE_MAP
    fVidrio = smoothstep(.03, .14, sampledDiffuseColor.b - sampledDiffuseColor.r) * smoothstep(.8, .45, dot(sampledDiffuseColor.rgb, vec3(.3333)));
  #endif
  #ifdef USE_EMISSIVEMAP
    fVidrio = max(fVidrio, smoothstep(.2, .6, dot(texture2D(emissiveMap, vEmissiveMapUv).rgb, vec3(.3333))));
  #endif
  roughnessFactor = mix(roughnessFactor, .1, fVidrio);`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = mix(metalnessFactor, .55, fVidrio);');
  };
  mat.customProgramCacheKey = () => 'vidrio'; return mat;
}
