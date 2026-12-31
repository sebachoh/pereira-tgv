/* Configuraciones: la tuerca de arriba abre el panel donde se cambia la ropa del personaje de Mundo Libre. La prenda elegida se guarda en el navegador.
   La camiseta (assets/camiseta-pereira.glb, hecha con tools/persona/camiseta.py) comparte esqueleto con assets/yo.glb: se cuelga al lado de la ropa de siempre y solo se ve una de las dos.
   Con el panel abierto, body lleva la clase «ropa»: el clic en la ciudad lo cierra y no hace nada más. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { $ } from '../util.js';
import { PER, filo } from './persona.js';
import { MODOS, RIT } from '../ritmo.js';
import { mideFluidez } from '../fluidez.js';
import { G } from '../gfx/scene.js';

const LSK = 'tgv-ropa', url = f => new URL('../../assets/' + f, import.meta.url).href;
const PRENDAS = [{ id: 'chaqueta', n: 'Chaqueta', d: 'Paño gris con camisa', img: 'ropa-chaqueta.webp' }, { id: 'pereira', n: 'Deportivo Pereira', d: 'Camiseta de local 2026', img: 'ropa-pereira.webp', glb: 'camiseta-pereira.glb' }];
export const ROPA = { puesta: 'chaqueta', elegida: 'chaqueta', abierto: false, mallas: {} };
try { const g = localStorage.getItem(LSK); if (PRENDAS.some(p => p.id === g)) ROPA.elegida = g; } catch (_) { /* sin almacenamiento */ }
let D = null, YO = null, panel = null, tuerca = null, antes = null;

/* cuelga una prenda del esqueleto; la primera vez la descarga */
function trae(p) {
  return ROPA.mallas[p.id] ??= new GLTFLoader().loadAsync(url(p.glb)).then(gl => {
    const base = PER.ropa, L = []; gl.scene.traverse(o => { if (o.isMesh) L.push(o); });
    return L.map(o => { let t = base.material; if (o.material.name !== 'pantalon') { t = o.material; t.envMapIntensity = .75; for (const k of ['map', 'normalMap', 'roughnessMap']) if (t[k]) t[k].anisotropy = 8; filo(t); }
      const m = new THREE.SkinnedMesh(o.geometry, t); m.name = 'ropa-' + o.name; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; base.parent.add(m); m.bind(base.skeleton, base.bindMatrix); return m; });
  }).catch(e => { delete ROPA.mallas[p.id]; throw e; });
}
/* le pone al personaje la prenda elegida. Si no se puede descargar, se queda con la que tenía */
export async function viste() {
  if (!PER.ready) return; const p = PRENDAS.find(q => q.id === ROPA.elegida);
  try { const L = p.glb ? await trae(p) : []; if (ROPA.elegida !== p.id) return; for (const k in ROPA.mallas) for (const m of await ROPA.mallas[k]) m.visible = L.includes(m); PER.ropa.visible = !p.glb; ROPA.puesta = p.id; }
  catch (e) { console.error(e); if (ROPA.elegida === p.id) ROPA.elegida = ROPA.puesta; D.flash('No se pudo cargar la camiseta; revisa la conexión y vuelve a intentarlo'); }
  marca();
}
function marca() { for (const b of panel.querySelectorAll('[data-ropa]')) b.setAttribute('aria-checked', b.dataset.ropa === ROPA.elegida); }
function elige(id) { ROPA.elegida = id; marca(); viste().then(() => { try { localStorage.setItem(LSK, ROPA.elegida); } catch (_) { /* sin almacenamiento */ } }); }

/* al abrir, la cámara se pone delante del personaje para verle la ropa; al cerrar vuelve a la espalda */
export function abreRopa(si) {
  if (si === ROPA.abierto) return; ROPA.abierto = si; panel.hidden = !si; document.body.classList.toggle('ropa', si); tuerca.setAttribute('aria-expanded', si);
  if (si) { if (document.pointerLockElement) document.exitPointerLock(); D.keys.clear(); antes = null; if (YO.on && YO.modo === 'pie') { const C = YO.cam; antes = { yaw: C.yaw, pitch: C.pitch, n: C.n }; C.n = 0; C.yaw = YO.h + Math.PI; C.pitch = -.06; } panel.querySelector('[aria-checked=true]').focus({ preventScroll: true }); }
  else { if (antes && YO.on && YO.modo === 'pie') { const C = YO.cam; C.n = antes.n; if (YO.v < .05) { C.yaw = antes.yaw; C.pitch = antes.pitch; } } D.foco(); }
}
/* el medidor (fluidez.js): un letrero mientras mide y luego el resumen, con su botón de copiar */
let cuadro = null;
async function midela() {
  if (cuadro) cuadro.remove(); const c = cuadro = document.createElement('section'); c.id = 'mide'; c.className = 'glass'; c.setAttribute('role', 'status'); c.innerHTML = '<b>Midiendo la fluidez</b><p>Sigue jugando 20 segundos: camina o maneja por donde notas los saltos.</p>'; $('#stage').appendChild(c);
  const r = await mideFluidez(20, () => `${YO.on ? YO.modo : 'paseo'} · x ${Math.round(YO.x)}, y ${Math.round(YO.y)} · ${Math.floor(G.tod)} h`); if (cuadro !== c) return;
  c.innerHTML = '<b></b><pre></pre><div><button type="button" class="btn">Copiar</button><button type="button" class="btn">Cerrar</button></div>'; c.querySelector('b').textContent = `${r.fps} cuadros por segundo · ${r.largos} saltos`; const p = c.querySelector('pre'); p.textContent = r.texto; if (document.pointerLockElement) document.exitPointerLock();
  const [a, b] = c.querySelectorAll('button'); b.onclick = () => { c.remove(); cuadro = null; D.foco(); };
  a.onclick = async () => { try { await navigator.clipboard.writeText(r.texto); a.textContent = 'Copiado'; } catch (_) { const s = getSelection(); s.selectAllChildren(p); a.textContent = 'Selecciónalo y copia'; } };
}
export function preparaRopa(deps, yo) {
  D = deps; YO = yo; tuerca = document.createElement('button'); tuerca.type = 'button'; tuerca.id = 'btnConf'; tuerca.className = 'hchip'; tuerca.title = 'Configuraciones (O)'; tuerca.setAttribute('aria-label', 'Configuraciones'); tuerca.setAttribute('aria-expanded', 'false'); tuerca.setAttribute('aria-controls', 'conf');
  const n = 8, L = []; for (let k = 0; k < n; k++) for (const [a, r] of [[-.29, 7.4], [-.19, 10.4], [.19, 10.4], [.29, 7.4]]) { const g = (k + a) * 2 * Math.PI / n; L.push((12 + Math.sin(g) * r).toFixed(2) + ' ' + (12 - Math.cos(g) * r).toFixed(2)); }
  tuerca.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" d="M' + L.join('L') + 'ZM12 8.4a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 1 0 0-7.2Z"/></svg>';
  $('.tl').appendChild(tuerca);
  panel = document.createElement('section'); panel.id = 'conf'; panel.className = 'glass'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Configuraciones');
  panel.innerHTML = '<header><h2>Configuraciones</h2><button type="button" class="cierra" aria-label="Cerrar">×</button></header><h3 id="confRopa">Ropa</h3><div class="prendas" role="radiogroup" aria-labelledby="confRopa">' + PRENDAS.map(p => `<button type="button" role="radio" data-ropa="${p.id}"><img src="${url(p.img)}" alt="" width="132" height="150" loading="lazy"><b>${p.n}</b><small>${p.d}</small></button>`).join('') + '</div><h3 id="confRitmo">Rendimiento</h3><div class="ritmos" role="group" aria-labelledby="confRitmo">' + MODOS.map(m => `<button type="button" data-ritmo="${m.id}"><b>${m.n}</b><small>${m.d}</small></button>`).join('') + '</div><button type="button" id="btnMide">Medir la fluidez<small>Juega 20 segundos donde notes los saltos y te da un resumen para copiar</small></button>';
  panel.querySelector('#btnMide').onclick = () => { abreRopa(false); midela(); };
  const ritmo = () => { for (const b of panel.querySelectorAll('[data-ritmo]')) b.setAttribute('aria-pressed', b.dataset.ritmo === RIT.modo.id); }; ritmo(); for (const b of panel.querySelectorAll('[data-ritmo]')) b.onclick = () => { RIT.pon(b.dataset.ritmo); ritmo(); };
  $('#stage').appendChild(panel); marca();
  tuerca.onclick = () => abreRopa(!ROPA.abierto); panel.querySelector('.cierra').onclick = () => abreRopa(false); for (const b of panel.querySelectorAll('[data-ropa]')) b.onclick = () => elige(b.dataset.ropa);
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || document.body.classList.contains('entrada')) return; if (e.code === 'KeyO') { e.preventDefault(); abreRopa(!ROPA.abierto); } else if (e.code === 'Escape' && ROPA.abierto) { e.preventDefault(); e.stopPropagation(); abreRopa(false); }
    else if (ROPA.abierto && /^Arrow/.test(e.code) && e.target.dataset && e.target.dataset.ropa) { e.preventDefault(); const T = [...panel.querySelectorAll('[data-ropa]')], q = T[(T.indexOf(e.target) + (/Right|Down/.test(e.code) ? 1 : T.length - 1)) % T.length]; q.focus(); q.click(); } }, true);
  /* con el ratón, un clic en la ciudad solo cierra el panel; con el dedo se puede girar la vista sin cerrarlo */
  addEventListener('pointerdown', e => { if (ROPA.abierto && e.pointerType === 'mouse' && e.target.id === 'view') { e.preventDefault(); e.stopPropagation(); abreRopa(false); } }, true);
}
