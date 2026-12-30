/* ───────── Bolívar Desnudo (Rodrigo Arenas Betancourt, 1963), Plaza de Bolívar de Pereira ─────────
   Bronce de unos diez metros con su pedestal: el jinete desnudo, tendido sobre el cuello de un caballo sin arreos, lleva el fuego en la mano derecha y
   con la izquierda se agarra de la crin; el caballo vuela sobre unos pliegues enormes que nacen de una proa inclinada y se enroscan atrás.
   La figura está esculpida por programa (tools/bolivar/, que escribe assets/bolivar*.bin) mirando fotos de Wikimedia Commons y de Street View; no es un escaneo
   ni copia ninguna foto. El costado derecho y la espalda casi no salen en ellas: ahí los pliegues son una suposición. El sitio y el rumbo los da plazaescaleras.js. */
import * as THREE from 'three';
import { W } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';

export const BDES = { listo: false, tri: 0, group: null };
const AL = 1.1;   /* alto del pedestal */
let cerca = null, lejos = null;
const trae = n => fetch(new URL('../../assets/' + n, import.meta.url)).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); });
export function pideBolivar() { cerca = trae('bolivar.bin'); lejos = trae('bolivar-lejos.bin'); cerca.catch(() => 0); lejos.catch(() => 0); }

/* cada bloque: posición (1/3000 m), normal, y dos datos horneados: cuánto cielo ve el punto y si es arista o hendidura */
function mallas(buf, mat) {
  const d = new DataView(buf), nb = d.getUint32(4, true), out = []; let o = 8; const al = n => (n + 3) & ~3;
  for (let b = 0; b < nb; b++) { const nv = d.getUint32(o, true), ni = d.getUint32(o + 4, true); o += 8; const q = new Int16Array(buf, o, nv * 3); o += al(nv * 6); const n = new Int8Array(buf, o, nv * 3); o += al(nv * 3); const a = new Uint8Array(buf, o, nv * 2); o += al(nv * 2); const ix = new Uint16Array(buf, o, ni); o += al(ni * 2);
    const p = new Float32Array(nv * 3), nn = new Float32Array(nv * 3); for (let k = 0; k < nv; k++) { p[k * 3] = q[k * 3] / 3000; p[k * 3 + 1] = q[k * 3 + 2] / 3000; p[k * 3 + 2] = -q[k * 3 + 1] / 3000; nn[k * 3] = n[k * 3] / 127; nn[k * 3 + 1] = n[k * 3 + 2] / 127; nn[k * 3 + 2] = -n[k * 3 + 1] / 127; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('aBr', new THREE.BufferAttribute(new Uint8Array(a), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(ix), 1));
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.name = 'bolivar-desnudo'; out.push(m); BDES.tri += ni / 3; }
  return out;
}
/* bronce viejo: pardo casi negro en las hendiduras, gastado y claro en las aristas, con velos verdosos donde escurre el agua y polvo gris en lo que mira al cielo */
function bronce() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5, metalness: .5, envMapIntensity: 1.6, emissive: 0xffe2c4, emissiveIntensity: 0, side: THREE.DoubleSide }); m.userData.night = .55; TRK.nightMats = (TRK.nightMats || []).concat([m]);
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aBr; varying vec2 vBr; varying vec3 vPo; varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBr = aBr; vPo = position; vNo = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vBr; varying vec3 vPo; varying vec3 vNo; float bRu; float bPi;
      float bh(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float bn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(bh(i), bh(i + vec3(1,0,0)), f.x), mix(bh(i + vec3(0,1,0)), bh(i + vec3(1,1,0)), f.x), f.y), mix(mix(bh(i + vec3(0,0,1)), bh(i + vec3(1,0,1)), f.x), mix(bh(i + vec3(0,1,1)), bh(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float brel(vec3 p) { return bn(p * 9.) * .6 + bn(p * 27.) * .3 + bn(p * 70.) * .14; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float ao = vBr.x, cu = (vBr.y - .5) * 2.; float n1 = bn(vPo * 2.3), n2 = bn(vec3(vPo.x * 4.3, vPo.y * .8, vPo.z * 4.3)), n3 = bn(vPo * 34.); float ar = vNo.y;
        vec3 c = mix(vec3(.082, .069, .055), vec3(.134, .114, .090), n1);
        c = mix(c, vec3(.33, .30, .255), clamp(cu * 1.5, 0., 1.) * .75);
        c = mix(c, vec3(.030, .026, .022), clamp(-cu * 1.7, 0., 1.) * .7);
        bPi = smoothstep(.5, .85, n2 * .72 + n1 * .4) * (.35 + .65 * ao);
        c = mix(c, vec3(.128, .168, .140), bPi * .42);
        c = mix(c, vec3(.262, .248, .220), smoothstep(.25, .95, ar) * (.25 + .4 * n1) * ao);
        c *= (.80 + .34 * n3) * (.42 + .58 * ao); diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(.40 + bPi * .24 + (1. - vBr.x) * .22 + smoothstep(.2, 1., vNo.y) * .12 + (bn(vPo * 13.) - .5) * .22, .36, .95);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - bPi * .45;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float fd = 1. - smoothstep(14., 40., length(vViewPosition)); if (fd > 0.) { vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); float h = brel(vPo), hx = dFdx(h), hy = dFdy(h); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); if (abs(dt) > 1e-10) normal = normalize(abs(dt) * normal - sign(dt) * .010 * fd * (hx * r1 + hy * r2)); } }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vBr.x; reflectedLight.indirectSpecular *= vBr.x * vBr.x;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = clamp(gl_FragColor.rgb, vec3(0.), vec3(2.2));')
      /* de noche, los focos del pedestal lo alumbran desde abajo */
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= (diffuseColor.rgb + .02) * vBr.x * (.25 + .75 * clamp(.45 - vNo.y * .75, 0., 1.)) * mix(1.5, .5, clamp(vPo.y / 9., 0., 1.));');
  };
  return m;
}
export function buildBolivar() {
  const B = W.bolivar; if (!B || !cerca) return; const mat = bronce(), l = new THREE.LOD(); l.name = 'bolivar-desnudo'; l.position.set(B.x, B.z + AL, -B.y); l.rotation.y = B.giro; l.userData.cull = { x: B.x, y: B.z + 5, z: -B.y, max: 3000 }; G.scene.add(l); BDES.group = l;
  const nivel = (buf, d, choca) => { const g = new THREE.Group(); for (const m of mallas(buf, mat)) { m.userData.sinChoque = !choca; g.add(m); } l.addLevel(g, d); l.updateMatrixWorld(true); };
  lejos.then(b => nivel(b, 95, true)).catch(e => console.error('Bolívar Desnudo', e));
  cerca.then(b => { nivel(b, 0, false); BDES.listo = true; }).catch(e => console.error('Bolívar Desnudo', e));
}
