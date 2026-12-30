/* La persona del modo Mundo Libre: modelo con esqueleto, texturas de piel y tela, y sus movimientos (assets/yo.glb, hecho con tools/persona/).
   Andar, trotar y correr se mezclan según la velocidad y van al compás de los pies, para que no patinen; saltar, caer, aterrizar y sentarse entran encima. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp } from '../util.js';
import { G } from '../gfx/scene.js';

const MARCHA = [['quieto', 0], ['camina', 1.402], ['trota', 3.075], ['corre', 5.839]];
export const PER = { ready: false, group: null, mix: null, A: {}, w: {}, fase: 0, desf: {}, cabeza: null, alto: 1.82, pisada: null, luz: { value: 0 } };

/* un filo de luz del cielo en el contorno, como el vello de la piel y la tela: despega la figura del fondo. uLuz: de noche, la de las farolas o la de las lámparas de una estación, que caen desde arriba */
export const filo = t => { t.onBeforeCompile = sh => { sh.uniforms.uLuz = PER.luz; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLuz;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.2); reflectedLight.indirectDiffuse += diffuseColor.rgb * rim * ambientLightColor * .35; float cae = .5 + .5 * dot(normal, normalize((viewMatrix * vec4(.35, 1.0, .25, 0.0)).xyz)); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, .84, .62) * uLuz * cae * cae; }'); }; };

export async function cargaPersona(url) {
  if (PER.ready) return; const gl = await new GLTFLoader().loadAsync(url), o = gl.scene, g = PER.group = new THREE.Group(); g.name = 'persona'; g.add(o); PER.modelo = o;
  o.traverse(m => { if (m.isBone && /Head$/.test(m.name)) PER.cabeza = m; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; const t = m.material; t.envMapIntensity = .75; for (const k of ['map', 'normalMap', 'roughnessMap']) if (t[k]) t[k].anisotropy = 8;
    if (t.name === 'pelo') { t.transparent = false; t.alphaTest = .38; t.alphaToCoverage = true; t.side = THREE.DoubleSide; t.depthWrite = true; t.roughness = .85; m.receiveShadow = true; }
    if (t.name === 'cara') { t.roughness = Math.min(1, t.roughness); t.envMapIntensity = .55; }
    filo(t); if (t.name === 'ropa') PER.ropa = m; });   /* PER.ropa: la chaqueta y el pantalón de siempre; ropa.js la cambia por otras prendas */
  /* sombra de contacto: una mancha suave bajo los pies */
  { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.5, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    const m = PER.mancha = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.position.y = .025; m.renderOrder = 6; g.add(m); }
  const mix = PER.mix = new THREE.AnimationMixer(o); for (const c of gl.animations) { const a = mix.clipAction(c); a.play(); a.setEffectiveWeight(0); a.timeScale = 0; PER.A[c.name] = a; PER.w[c.name] = 0; if (c.name === 'salta' || c.name === 'aterriza') { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } }
  /* cada ciclo se grabó empezando por donde quiso: se busca en cada uno el instante en que el pie izquierdo va más adelantado y se ponen de acuerdo */
  const hu = n => { let r = null; o.traverse(b => { if (b.isBone && b.name.replace(/[^A-Za-z0-9]/g, '').endsWith(n)) r = b; }); return r; }, iz = hu('LFoot'), de = hu('RFoot'), a = new THREE.Vector3(), b = new THREE.Vector3(); PER.pies = [iz, de];
  if (iz && de) for (const [n, v] of MARCHA) if (v) { const A = PER.A[n], D = A.getClip().duration; A.setEffectiveWeight(1); let mejor = -9, f = 0; for (let k = 0; k < 40; k++) { A.time = k / 40 * D; mix.update(0); o.updateMatrixWorld(true); const d = iz.getWorldPosition(a).z - de.getWorldPosition(b).z; if (d > mejor) { mejor = d; f = k / 40; } } PER.desf[n] = f; A.setEffectiveWeight(0); }
  PER.A.quieto.setEffectiveWeight(1); PER.w.quieto = 1; mix.update(0); g.visible = false; G.scene.add(g); PER.ready = true;
}
/* est: { v velocidad en planta, aire, salto (s desde que saltó, o −1), caida, tierra (s desde que aterrizó con golpe, o 9), sentado, ocio (s quieto) } */
export function animaPersona(dt, est) {
  if (!PER.ready) return; const { A, w } = PER, M = {}; for (const n in A) M[n] = 0; let rap = 11;
  if (est.mezcla) { M.quieto = est.mezcla.quieto; M.aterriza = est.mezcla.aterriza; A.aterriza.time = est.mezcla.t; rap = 14; }   /* escalando: la postura se remata en escalar.js */
  else if (est.sentado) { M.sentado = 1; rap = 9; }
  else if (est.aire) { M.salta = 1; A.salta.time = est.salto >= 0 ? Math.min(A.salta.getClip().duration, est.salto) : Math.max(.55, Math.min(A.salta.getClip().duration, .55 + est.caida)); rap = est.salto >= 0 ? 24 : 9; }
  else {
    const v = est.v; let k = 0; while (k < MARCHA.length - 2 && v > MARCHA[k + 1][1]) k++; const f = clamp((v - MARCHA[k][1]) / (MARCHA[k + 1][1] - MARCHA[k][1]), 0, 1), p = k === 0 ? Math.min(1, f * 1.6) : f; M[MARCHA[k][0]] = 1 - p; M[MARCHA[k + 1][0]] = p;
    if (est.tierra < .5) { const q = (1 - est.tierra / .5) * (v > 1 ? .45 : 1) * est.golpe; for (const n in M) M[n] *= 1 - q; M.aterriza = q; A.aterriza.time = est.tierra; rap = 22; }
    else if (v < .05 && est.ocio > 7) { const t = (est.ocio - 7) % 14; if (t < A.mira.getClip().duration) { M.mira = 1; M.quieto = 0; A.mira.time = t; rap = 5; } }
  }
  let s = 0; for (const n in A) { w[n] += (M[n] - w[n]) * (1 - Math.exp(-dt * rap)); if (w[n] < .002) w[n] = 0; s += w[n]; } for (const n in A) A[n].setEffectiveWeight(w[n] / (s || 1));
  /* el compás: zancadas por segundo según la velocidad y lo larga que es la zancada de la mezcla */
  let z = 0, q = 0; for (const [n, v] of MARCHA) if (v) { z += w[n] * v * A[n].getClip().duration; q += w[n]; }
  if (q > .01) { const antes = PER.fase; PER.fase = (PER.fase + dt * Math.max(est.v, .4) / (z / q)) % 1; if (PER.pisada && !est.aire && est.v > .5) for (const t of [.02, .52]) if ((antes < t && PER.fase >= t) || (antes > PER.fase && (antes < t || PER.fase >= t))) PER.pisada(est.v); }
  for (const [n, v] of MARCHA) if (v) A[n].time = ((PER.fase + PER.desf[n]) % 1) * A[n].getClip().duration;
  for (const n of ['quieto', 'sentado']) A[n].time = (A[n].time + dt) % A[n].getClip().duration;
  PER.mix.update(0);
}
/* pone a la persona en (x, y, z) mirando al rumbo h (0 norte, π/2 este), inclinada `lado` hacia dentro de la curva */
export function ponPersona(x, y, z, h, lado) { const g = PER.group; g.position.set(x, z, -y); g.rotation.set(0, Math.PI - h, 0); PER.modelo.rotation.z = lado || 0; }
