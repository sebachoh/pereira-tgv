/* Escena: renderizador, cámara, Sol, luz ambiente, niebla, cielo y hora del día. */
import * as THREE from 'three';
import { clamp, lerp, smooth, RAD, DEG } from '../util.js';

/* un día entero (24 h del juego) dura ocho minutos de verdad; se empieza siempre a las 6 de la mañana, con el Sol saliendo */
const DIA_S = 480;
export const G = { renderer: null, scene: null, camera: null, sun: null, hemi: null, sky: null, tod: 6, reloj: true, night: 0, day: 1, warm: 0, sunDir: new THREE.Vector3(0, 1, 0), env: null, envAt: 6, time: 0, shadowR: 260, sombraPx: 2048 };
/* de coordenadas del mapa (este, norte, altura) a las de la escena (x, y arriba, z hacia el sur) */
export const P3 = (x, y, z, out) => (out || new THREE.Vector3()).set(x, z, -y);

const KEY = [[-18, [6, 10, 30], [18, 28, 66]], [-9, [12, 20, 54], [40, 50, 100]], [-4, [24, 38, 92], [214, 112, 92]], [1, [58, 100, 170], [250, 186, 120]], [8, [64, 124, 204], [198, 216, 230]], [30, [44, 108, 204], [176, 208, 236]]];
const luna = new THREE.Vector3(), solV = new THREE.Vector3();
const cTop = new THREE.Color(), cHor = new THREE.Color(), cSun = new THREE.Color(), cFog = new THREE.Color(), tmp = new THREE.Color();

const SKY_VS = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position, 0.0); gl_Position = projectionMatrix * vec4(p.xyz, 1.0); gl_Position.z = gl_Position.w; }`;
const SKY_FS = `
uniform vec3 uTop, uHor, uSunDir, uSunCol; uniform float uNight, uTime, uDisco; varying vec3 vDir;
float hash(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); float a = hash(vec3(i,1.0)), b = hash(vec3(i+vec2(1,0),1.0)), c = hash(vec3(i+vec2(0,1),1.0)), d = hash(vec3(i+vec2(1,1),1.0)); return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = .5; for(int i=0;i<5;i++){ s += a*noise(p); p = p*2.03 + 7.1; a *= .5; } return s; }
void main(){
  vec3 d = normalize(vDir); float h = max(d.y, 0.0);
  vec3 col = mix(uHor, uTop, pow(h, .42));
  col = mix(col, uHor * .82, smoothstep(0.0, -.25, d.y));
  float sd = max(dot(d, uSunDir), 0.0);
  col += uSunCol * (pow(sd, 8.0) * .16 + pow(sd, 64.0) * .35) * (1.0 - uNight);
  col += uSunCol * smoothstep(.99965, .9999, sd) * 6.0 * uDisco;
  /* nubes: una capa plana alta, con sus bases en sombra */
  if (d.y > .015) { vec2 uv = d.xz / (d.y + .12) * 1.6 + vec2(uTime * .004, uTime * .0015); float c = fbm(uv), c2 = fbm(uv * 2.6 + 3.0);
    float cov = smoothstep(.5, .78, c + c2 * .22), fade = smoothstep(.015, .22, d.y);
    vec3 lit = mix(vec3(1.0), uSunCol, .35) * (1.0 - uNight * .86), shade = mix(uHor, uTop, .5) * .82; float body = smoothstep(.55, .95, c + c2 * .3);
    col = mix(col, mix(lit, shade, body * .6), cov * fade * .92); }
  /* estrellas */
  if (uNight > .2 && d.y > 0.0) { vec3 q = floor(d * 520.0); float s = hash(q); col += vec3(1.0, .96, .9) * step(.99925, s) * uNight * (0.5 + .5 * sin(uTime * 2.0 + s * 90.0)) * smoothstep(0.0, .2, d.y); }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function initScene(canvas) {
  /* el suavizado de bordes lo lleva el lienzo de gfx/post.js; pedirlo también aquí era hacerlo dos veces */
  const r = G.renderer = new THREE.WebGLRenderer({ canvas, antialias: /[?&]brillo=0\b/.test(location.search), powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = true;
  G.scene = new THREE.Scene(); G.scene.fog = new THREE.Fog(0xbcd0e0, 400, 30000);
  G.camera = new THREE.PerspectiveCamera(60, 16 / 9, .7, 140000);
  G.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x6a7058, 1.2); G.scene.add(G.hemi);
  const s = G.sun = new THREE.DirectionalLight(0xffffff, 3); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.00025; s.shadow.normalBias = .35;
  const c = s.shadow.camera; c.left = c.bottom = -G.shadowR; c.right = c.top = G.shadowR; c.near = 10; c.far = 2400; c.updateProjectionMatrix();
  G.scene.add(s, s.target);
  G.skyMat = new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    uniforms: { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uNight: { value: 0 }, uDisco: { value: 1 }, uTime: { value: 0 } } });
  G.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), G.skyMat); G.sky.frustumCulled = false; G.sky.renderOrder = -10; G.scene.add(G.sky);
  G.pmrem = new THREE.PMREMGenerator(r); G.envScene = new THREE.Scene(); G.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), G.skyMat));
  applyTime(0); G.envR = reflejo(G.envScene, .1, 10); G.env = G.envR.rt; G.scene.environment = G.env.texture;
  return G;
}
export function resize(w, h, scale, dpr = Math.min(window.devicePixelRatio || 1, 2)) {
  G.renderer.setPixelRatio(dpr * (scale || 1)); G.renderer.setSize(w, h, false); G.camera.aspect = w / h; G.camera.updateProjectionMatrix();
}
/* Entorno para los reflejos que se rehace sin tirones mientras corre el día. La textura es siempre la misma: si se cambiara por otra, three tendría
   que revisar el programa de todos los materiales de la ciudad en ese cuadro. Se pinta una cara del cubo por cuadro y al séptimo se filtra. */
export function reflejo(escena, cerca, lejos) {
  const r = G.renderer, cubo = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: false }), cc = new THREE.CubeCamera(cerca, lejos, cubo); cc.update(r, escena);
  const R = { rt: G.pmrem.fromCubemap(cubo.texture), k: -1,
    pide() { if (R.k < 0) R.k = 0; },
    paso() { if (R.k < 0) return; const antes = r.getRenderTarget(); if (R.k < 6) { r.setRenderTarget(cubo, R.k); r.render(escena, cc.children[R.k]); R.k++; } else { G.pmrem.fromCubemap(cubo.texture, R.rt); R.k = -1; } r.setRenderTarget(antes); } };
  return R;
}
/* cerca del ecuador el Sol sube casi vertical: 12 horas de día todo el año */
export function applyTime(dt, real = dt) {
  if (G.reloj) G.tod = (G.tod + real * 24 / DIA_S) % 24; G.time += dt;
  const a = (G.tod - 6) / 12 * Math.PI, el = Math.asin(clamp(Math.sin(a) * .97, -1, 1)) * DEG;
  /* el Sol cruza de oriente a occidente en un arco seguido, algo echado al sur. De noche alumbra la Luna, que hace el suyo por el norte. El relevo es
     con el Sol a 6° bajo el horizonte, cuando ninguno de los dos da luz: así las sombras no saltan */
  const moon = smooth(-3, -9, el), sa = Math.sin(a), ca = Math.cos(a), deLuna = moon > .5, moonL = smooth(.5, 1, moon);
  solV.set(ca, sa * .97, Math.abs(sa) * .243).normalize(); luna.set(-ca, .45 - sa * .8, -.5).normalize();
  /* la luz del Sol no baja de 4° para que las sombras no se hagan infinitas; el disco del cielo sí se pone */
  if (deLuna) G.sunDir.copy(luna); else { const y = Math.sin(Math.max(el, 4) * RAD), h = Math.sqrt(1 - y * y) / Math.hypot(solV.x, solV.z); G.sunDir.set(solV.x * h, y, solV.z * h); }
  G.el = el; G.moon = moon;
  let i = 0; while (i < KEY.length - 2 && el > KEY[i + 1][0]) i++;
  const t = clamp((el - KEY[i][0]) / (KEY[i + 1][0] - KEY[i][0]), 0, 1), mix = (k, c) => c.setRGB(lerp(KEY[i][k][0], KEY[i + 1][k][0], t) / 255, lerp(KEY[i][k][1], KEY[i + 1][k][1], t) / 255, lerp(KEY[i][k][2], KEY[i + 1][k][2], t) / 255, THREE.SRGBColorSpace);
  mix(1, cTop); mix(2, cHor);
  const day = G.day = smooth(-7, 9, el), warm = G.warm = Math.exp(-(((el - 4) / 10) ** 2)); G.night = 1 - day;
  cSun.setRGB(1, lerp(.96, .62, warm), lerp(.9, .36, warm));
  const u = G.skyMat.uniforms; u.uTop.value.copy(cTop); u.uHor.value.copy(cHor); u.uSunDir.value.copy(deLuna ? luna : solV); u.uDisco.value = deLuna ? moonL : smooth(-6, -3, el); u.uSunCol.value.copy(cSun); u.uNight.value = G.night; u.uTime.value = G.time;
  cFog.copy(cHor).lerp(tmp.setRGB(.62, .72, .82), day * .35); G.scene.fog.color.copy(cFog); G.scene.fog.near = lerp(150, 500, day); G.scene.fog.far = lerp(14000, 34000, day);
  const sunI = 4.0 * smooth(-2, 13, el) * (1 + .3 * warm), moonI = .55 * moonL;
  if (deLuna) G.sun.color.setRGB(.62, .74, 1); else G.sun.color.copy(cSun); G.sun.intensity = Math.max(sunI, moonI) + .02; G.sun.castShadow = true;
  G.hemi.color.copy(cTop).lerp(cHor, .45).lerp(tmp.setRGB(1, .72, .5), warm * .35 * day).lerp(tmp.setRGB(.42, .52, .9), G.night * .7); G.hemi.groundColor.setRGB(.30, .30, .24).multiplyScalar(lerp(.45, 1, day));
  G.hemi.intensity = lerp(.62, 1.02, day) * (1 - .3 * warm * day);
  G.renderer.toneMappingExposure = lerp(.86, .92, day);
  /* los reflejos siguen a la hora: cada pocos cuadros al amanecer y al atardecer, cuando el cielo cambia deprisa, y con más calma el resto */
  if (G.envR) { const d = Math.abs(G.tod - G.envAt); if (G.envR.k < 0 && (G.envAt < 0 ? 24 : Math.min(d, 24 - d)) > (Math.abs(el) < 14 ? .012 : .06)) { G.envAt = G.tod; G.envR.pide(); } G.envR.paso(); }
}
/* el Sol y su mapa de sombras siguen al punto de interés; el cielo, a la cámara */
const tv = new THREE.Vector3(), SOMBRA_R = [90, 130, 180, 260];
/* el tamaño del mapa de sombras (2048 o 1024): el regulador de main.js lo baja si el equipo va justo */
export function setSombraPx(n) { const s = G.sun; if (!s || s.shadow.mapSize.x === n) return; G.sombraPx = n; s.shadow.mapSize.set(n, n); if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; } G.renderer.shadowMap.needsUpdate = true; }
export function follow(focus) {
  const s = G.sun;
  /* la caja de sombras se ciñe a lo que se mira: de cerca abarca 90 m a cada lado (9 cm por texel con el mapa de 2048, frente a los 25 de antes) y la sombra sale nítida;
     al alejarse la cámara se abre hasta los 260 m de siempre. Va por escalones, con holgura para no saltar de uno a otro en el límite. */
  { const d = G.camera.position.distanceTo(focus), E = SOMBRA_R; let k = E.indexOf(G.shadowR); if (k < 0) k = E.length - 1;
    while (k < E.length - 1 && d * 2.2 > E[k] * 1.1) k++; while (k > 0 && d * 2.2 < E[k - 1] * .9) k--;
    if (E[k] !== G.shadowR) { G.shadowR = E[k]; const c = s.shadow.camera; c.left = c.bottom = -G.shadowR; c.right = c.top = G.shadowR; c.updateProjectionMatrix(); s.shadow.normalBias = Math.max(.1, .35 * G.shadowR / 260); G.renderer.shadowMap.needsUpdate = true; } }
  const texel = G.shadowR * 2 / s.shadow.mapSize.x; tv.copy(focus); tv.x = Math.round(tv.x / texel) * texel; tv.y = Math.round(tv.y / texel) * texel; tv.z = Math.round(tv.z / texel) * texel;
  s.target.position.copy(tv); s.position.copy(tv).addScaledVector(G.sunDir, 1200); s.target.updateMatrixWorld();
  G.sky.position.copy(G.camera.position); G.sky.scale.setScalar(100000);
}
