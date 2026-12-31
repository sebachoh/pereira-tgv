/* Lo que no se ve no se dibuja. A pie, detrás de la primera fila de casas hay media ciudad que se mandaba a la tarjeta en cada cuadro para quedar
   tapada: miles de órdenes de dibujo y millones de triángulos que solo daban calor. Aquí las mallas quietas se agrupan por cercanía y, con el
   paisaje fijo ya pintado, se le pregunta a la tarjeta si la caja de cada grupo asoma por algún lado (consultas de oclusión de WebGL 2). El que no asoma dos
   veces seguidas deja de dibujarse y se le sigue preguntando; en cuanto asoma, vuelve. La caja va holgada y lo que se mueve (carros, tren, gente)
   se pinta después de preguntar, para que nadie aparezca tarde al pasar un bus por delante.

   Nada de esto toca «visible»: se usan las capas de three y una marca que mira renderBufferDirect. Lo tapado que aún da sombra a la vista se sigue
   dibujando en el mapa de sombras. Las zonas nuevas no tienen que hacer nada: preparaOculta() recoge al terminar la carga cuanto haya en la escena.
   Si una malla resulta moverse, sale sola del reparto. Con ?sinoculta en la dirección, o TGV.OCU.pon(false), se dibuja todo, para comparar.

   También lleva las matrices: three rehacía en cada cuadro las de los 12 000 objetos, quietos incluidos; ahora los grupos quietos se repasan por turnos. */
import * as THREE from 'three';
import { G } from './scene.js';
import { NEAR } from './near.js';
import { VEG } from './veg.js';

export const OCU = { on: false, C: [], vistos: 0, tapados: 0, fuera: 0, preguntas: 0, pon };
const VIVOS = new Set(['tren', 'megabuses', 'carros', 'motos', 'persona', 'marcas-libre', 'partido', 'arboles-3d', 'cerca', 'vegetacion']);
const ORDEN_PREGUNTA = 4e5, ORDEN_VIVO = 5e5, ORDEN_CIELO = 1e6, MAXQ = 220, HOLGURA = 1.2;
const hecha = new WeakSet(), b3 = new THREE.Box3(), pv = new THREE.Matrix4(), PL = new Float64Array(24), quieta = new THREE.Vector3(1e9, 0, 0), ult = new THREE.Vector3(1e9, 0, 0);
const cubos = new Map(), grupos = [], pend = [], lista = []; let gl = null, st = null, prog = null, vao = null, uVP = null, uMin = null, uMax = null, n = 0, listo = false, vistaAnt = '';

/* ───────── el reparto en grupos ───────── */
function caja(o) {
  const g = o.geometry; if (o.isInstancedMesh) { if (!o.instanceMatrix.array || !g.attributes.position.array) return null; if (!o.boundingBox) o.computeBoundingBox(); b3.copy(o.boundingBox); }
  else if (g.boundingBox || g.attributes.position.array) { if (!g.boundingBox) g.computeBoundingBox(); b3.copy(g.boundingBox);
    /* si la zona le puso una esfera mucho mayor que sus vértices es que el sombreador los reparte o los levanta (el monte lejano de combia.js): manda la esfera */
    const S = g.boundingSphere; if (S && (g.isInstancedBufferGeometry || S.radius > b3.min.distanceTo(b3.max) * .65 + 3)) S.getBoundingBox(b3); }
  else if (g.boundingSphere) g.boundingSphere.getBoundingBox(b3); else return null;
  b3.applyMatrix4(o.matrixWorld); return Number.isFinite(b3.min.x + b3.max.x + b3.min.y + b3.max.y + b3.min.z + b3.max.z) && !b3.isEmpty() ? b3 : null;
}
const nuevo = () => ({ M: [], a: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], sombra: false, modo: 1, occ: false, falla: 0, q: null, pend: false, prox: 0, veces: 0, entera: false, viva: true });
function crece(e, b) { const a = e.a; a[0] = Math.min(a[0], b.min.x); a[1] = Math.min(a[1], b.min.y); a[2] = Math.min(a[2], b.min.z); a[3] = Math.max(a[3], b.max.x); a[4] = Math.max(a[4], b.max.y); a[5] = Math.max(a[5], b.max.z); }
const dibuja = o => o.isMesh || o.isLine || o.isPoints || o.isSprite;
const apta = o => (o.isMesh || o.isLine || o.isPoints) && o.frustumCulled && !o.isSkinnedMesh && o.geometry && o.geometry.attributes.position && !hecha.has(o) && o.layers.mask === 1
  && !(o.isInstancedMesh && o.instanceMatrix.usage === THREE.DynamicDrawUsage) && o.geometry.attributes.position.usage !== THREE.DynamicDrawUsage && !(o.material && o.material.colorWrite === false);
function mete(e, o, b, gr) { hecha.add(o); const m = o.matrixWorld.elements; e.M.push({ o, gr, x: m[12], y: m[13], z: m[14], r: m[0] + m[5] * 3 + m[2] * 7 }); crece(e, b); if (o.castShadow) e.sombra = true; if (gr) gr.act++; }
export function preparaOculta() {
  const R = G.renderer; matricesIni();
  /* el cielo, al final: se calcula solo donde de verdad se ve, no debajo de toda la ciudad */
  G.sky.renderOrder = ORDEN_CIELO;
  if (!R.capabilities.isWebGL2 || /[?&]sinoculta/.test(location.search)) return;
  G.scene.updateMatrixWorld(true);
  for (const h of G.scene.children) {
    if (VIVOS.has(h.name)) { if (h.name !== 'cerca' && h.name !== 'vegetacion') h.traverse(o => { if (dibuja(o) && o.renderOrder === 0 && !(Array.isArray(o.material) ? o.material : [o.material]).some(m => !m || m.transparent)) o.renderOrder = ORDEN_VIVO; }); continue; }
    if (h === G.sky || h.isLight) continue; const gr = { g: h, act: 0, todo: false, ve: h.visible }; grupos.push(gr); let faltan = 0;
    h.traverse(o => { if (!dibuja(o)) return; const b = apta(o) ? caja(o) : null; if (!b) { faltan++; return; }
      /* lo menudo, con sus vecinos en cuadros de 64 m (128 o 256 lo mayor); lo grande, solo. Lo que va a ras de suelo aparte de lo alto, que asoma más */
      const s = Math.max(b.max.x - b.min.x, b.max.z - b.min.z), L = s < 64 ? 64 : s < 128 ? 128 : s < 256 ? 256 : 0; let e;
      if (L) { const k = L + '|' + Math.floor((b.min.x + b.max.x) / 2 / L) + '|' + Math.floor((b.min.z + b.max.z) / 2 / L) + '|' + (b.max.y - b.min.y < 4 ? 0 : 1); e = cubos.get(k); if (!e) { cubos.set(k, e = nuevo()); OCU.C.push(e); } } else OCU.C.push(e = nuevo());
      mete(e, o, b, gr); });
    gr.todo = !faltan && !h.isMesh && !h.userData.cull; }
  cubos.clear();
  try { arma(R); } catch (x) { console.warn('Oculta: sin consultas de oclusión; se dibuja todo.', x.message); return; }
  const orig = R.renderBufferDirect; R.renderBufferDirect = function (cam, esc, g, m, o, gp) { if (o.tapada === true && esc !== null) return; return orig.call(this, cam, esc, g, m, o, gp); };
  listo = OCU.on = true;
}
/* las casas y la vegetación de alrededor se hacen y se deshacen al andar: cada celda terminada es un grupo */
function celdas() {
  for (const c of NEAR.cells.values()) if (c.stage === 3 && !c.ocu) { const e = c.ocu = nuevo(); e.de = () => NEAR.cells.get(c.ci) === c; c.group.updateMatrixWorld(true); c.group.traverse(o => { const b = apta(o) ? caja(o) : null; if (b) mete(e, o, b, null); }); if (e.M.length) OCU.C.push(e); }
  for (const [ci, m] of VEG.cells) if (m && !m.ocu && apta(m)) { m.updateMatrixWorld(true); const b = caja(m); if (!b) continue; const e = m.ocu = nuevo(); e.de = () => VEG.cells.get(ci) === m; mete(e, m, b, null); OCU.C.push(e); }
  for (let k = OCU.C.length - 1; k >= 0; k--) { const e = OCU.C[k]; if (e.de && !e.de()) quita(e, k); }
}
function quita(e, k) { e.viva = false; pone(e, 1); if (e.q && !e.pend) { gl.deleteQuery(e.q); e.q = null; } OCU.C[k] = OCU.C[OCU.C.length - 1]; OCU.C.pop(); }

/* ───────── las preguntas a la tarjeta ───────── */
function arma(R) {
  gl = R.getContext(); st = R.state;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\nlayout(location = 0) in vec3 p; uniform mat4 uVP; uniform vec3 uMin, uMax; void main(){ gl_Position = uVP * vec4(mix(uMin, uMax, p), 1.0); }'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision lowp float; out vec4 c; void main(){ c = vec4(1.0); }')); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  uVP = gl.getUniformLocation(prog, 'uVP'); uMin = gl.getUniformLocation(prog, 'uMin'); uMax = gl.getUniformLocation(prog, 'uMax');
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); const vb = gl.createBuffer(), ib = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5]), gl.STATIC_DRAW);
  R.resetState();
  /* un triángulo vacío cuyo turno llega cuando lo fijo ya está pintado y lo que se mueve todavía no */
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, fog: false })); m.name = 'pregunta'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = ORDEN_PREGUNTA; m.onBeforeRender = pregunta; G.scene.add(m);
}
function pregunta() {
  if (!OCU.on || !lista.length) return; const B = st.buffers, p = G.camera.position;
  st.useProgram(prog); B.color.setMask(false); B.depth.setMask(false); B.depth.setTest(true); B.depth.setFunc(THREE.LessEqualDepth); B.stencil.setTest(false); st.setPolygonOffset(false); st.disable(gl.BLEND); st.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); st.setFlipSided(false); st.setCullFace(THREE.CullFaceBack);
  gl.bindVertexArray(vao); gl.uniformMatrix4fv(uVP, false, pv.elements);
  for (const e of lista) { const a = e.a; if (!e.q) e.q = gl.createQuery();
    /* la holgura crece con la distancia: de lejos las calles se pintan con un adelanto de profundidad (polygonOffset) y asoman sobre el terreno que las cruza */
    const h = HOLGURA + .005 * Math.hypot(Math.max(a[0] - p.x, 0, p.x - a[3]), Math.max(a[1] - p.y, 0, p.y - a[4]), Math.max(a[2] - p.z, 0, p.z - a[5]));
    gl.uniform3f(uMin, a[0] - h, a[1] - h, a[2] - h); gl.uniform3f(uMax, a[3] + h, a[4] + h, a[5] + h);
    gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, e.q); gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_BYTE, 0); gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); e.pend = true; e.nq = n; pend.push(e); }
  OCU.preguntas = lista.length; lista.length = 0;   /* el triángulo de esta malla, que se dibuja a continuación, devuelve a three su programa y su geometría */
}
function respuestas() {
  let k = 0; for (const e of pend) { if (!gl.getQueryParameter(e.q, gl.QUERY_RESULT_AVAILABLE)) { pend[k++] = e; continue; }
    e.pend = false; const ve = gl.getQueryParameter(e.q, gl.QUERY_RESULT); if (!e.viva) { gl.deleteQuery(e.q); e.q = null; continue; } if (e.nq < e.desde) continue;   /* pregunta de antes de un salto: no vale */
    if (ve) { e.occ = false; e.falla = 0; e.veces = Math.min(e.veces + 1, 5); e.prox = n + 3 + e.veces * 4; } else { e.veces = 0; e.prox = n + (e.falla ? 2 : 1); if (++e.falla >= 2) e.occ = true; } }
  pend.length = k;
}

/* ───────── cada cuadro, con la cámara ya puesta ───────── */
function pone(e, modo) { if (e.modo === modo) return; const antes = e.modo > 0, hay = modo > 0; e.modo = modo;
  for (const m of e.M) { m.o.layers.mask = hay ? 1 : 0; m.o.tapada = modo === 2; if (m.gr && antes !== hay) { m.gr.act += hay ? 1 : -1; m.gr.sucio = true; } } }
let rev = 0, revG = 0;
export function pasoOculta(foco, vista) {
  matrices(); if (!listo || !OCU.on) return; n++; const c = G.camera, p = c.position; c.updateMatrixWorld(); pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse.copy(c.matrixWorld).invert());
  if ((n & 15) === 1) celdas(); respuestas();
  const C = OCU.C, E = pv.elements, salto = p.distanceTo(ult) > 25 || vista !== vistaAnt, anda = p.distanceTo(quieta) > 3; ult.copy(p); vistaAnt = vista; if (anda || salto) quieta.copy(p);
  for (let k = 0; k < 6; k++) { const f = k >> 1, s = k & 1 ? -1 : 1, o = k * 4; let x = E[3] + s * E[f], y = E[7] + s * E[4 + f], z = E[11] + s * E[8 + f], w = E[15] + s * E[12 + f]; const l = Math.hypot(x, y, z); PL[o] = x / l; PL[o + 1] = y / l; PL[o + 2] = z / l; PL[o + 3] = w / l; }
  const s = G.sunDir, fx = foco.x, fy = foco.y, fz = foco.z, SR = G.shadowR * 1.4143 + 2; let vis = 0, tap = 0, fue = 0; lista.length = 0;
  for (let i = 0; i < C.length; i++) { const e = C[i], a = e.a; if (salto) { e.occ = false; e.falla = 0; e.veces = 0; e.prox = 0; e.desde = n; }
    let den = true, toda = true; for (let o = 0; o < 24; o += 4) { const X = PL[o], Y = PL[o + 1], Z = PL[o + 2], W = PL[o + 3]; if (X * (X > 0 ? a[3] : a[0]) + Y * (Y > 0 ? a[4] : a[1]) + Z * (Z > 0 ? a[5] : a[2]) + W < 0) { den = false; break; } if (toda && X * (X > 0 ? a[0] : a[3]) + Y * (Y > 0 ? a[1] : a[4]) + Z * (Z > 0 ? a[2] : a[5]) + W < 0) toda = false; }
    if (den) {
      if (p.x > a[0] - 4 && p.x < a[3] + 4 && p.y > a[1] - 4 && p.y < a[4] + 4 && p.z > a[2] - 4 && p.z < a[5] + 4) { e.occ = false; e.falla = 0; }   /* uno está dentro de la caja: no hay nada que preguntar */
      else if (!e.pend && n >= e.prox) { if (!e.M.some(m => m.o.visible)) { e.occ = false; e.prox = n + 8; pone(e, 1); continue; }   /* ya apagado por lejano: no cuesta nada */
        e.entera = toda; if (lista.length < MAXQ) lista.push(e); else { const j = (Math.random() * lista.length) | 0; if (!e.occ || lista[j].occ) lista[j] = e; } }
      if (!e.occ) { pone(e, 1); vis++; continue; } tap++;
    } else { fue++; if (e.occ && (anda || !e.entera)) { e.occ = false; e.falla = 0; e.prox = 0; } }   /* al salir de cuadro se olvida que estaba tapado, salvo que solo se esté girando la vista */
    /* no se ve, pero ¿su sombra cae a la vista? Lo que quede en la columna de luz del mapa de sombras se sigue dibujando en él */
    let col = false; if (e.sombra) { const dx = (a[0] + a[3]) / 2 - fx, dy = (a[1] + a[4]) / 2 - fy, dz = (a[2] + a[5]) / 2 - fz, d = dx * s.x + dy * s.y + dz * s.z, r = SR + Math.hypot(a[3] - a[0], a[4] - a[1], a[5] - a[2]) / 2; col = dx * dx + dy * dy + dz * dz - d * d < r * r; }
    pone(e, col ? 2 : 0); }
  OCU.vistos = vis; OCU.tapados = tap; OCU.fuera = fue;
  /* si algo de un grupo se ha movido, no era un decorado: sale del reparto y se dibuja siempre */
  for (let k = Math.ceil(C.length / 40); k > 0 && C.length; k--) { const e = C[rev = (rev + 1) % C.length]; for (let i = e.M.length - 1; i >= 0; i--) { const q = e.M[i], m = q.o.matrixWorld.elements; if (m[12] === q.x && m[13] === q.y && m[14] === q.z && m[0] + m[5] * 3 + m[2] * 7 === q.r) continue;
    q.o.layers.mask = 1; q.o.tapada = false; e.M.splice(i, 1); if (q.gr) { if (e.modo === 0) q.gr.act++; q.gr.todo = false; q.gr.sucio = true; } } }
  /* y si a un grupo le han añadido piezas después de cargar, no se puede apagar entero */
  if (grupos.length && (n & 3) === 0) { const gr = grupos[revG = (revG + 1) % grupos.length]; if (gr.todo) { let t = true; gr.g.traverse(o => { if (dibuja(o) && !hecha.has(o)) t = false; }); if (!t) { gr.todo = false; gr.sucio = true; } } }
  for (const gr of grupos) if (gr.sucio) { gr.sucio = false; if (gr.ve) gr.g.visible = !gr.todo || gr.act > 0; }
}
export function pon(si) { if (!listo || si === OCU.on) return; OCU.on = si; if (!si) { for (const e of OCU.C) { pone(e, 1); e.occ = false; e.falla = 0; } for (const gr of grupos) if (gr.ve) gr.g.visible = true; } }

/* ───────── las matrices de lo quieto ───────── */
const MG = new Map(); let turno = 0, nm = 0;
const suma = o => { const m = o.matrixWorld.elements; return m[0] + m[1] * 1.7 + m[2] * 2.3 + m[5] * 3.1 + m[6] * 3.7 + m[8] * 4.3 + m[10] * 5.3 + m[12] * 7.1 + m[13] * 11.3 + m[14] * 13.7; };
function matricesIni() { G.scene.matrixWorldAutoUpdate = false; for (const h of G.scene.children) if (!VIVOS.has(h.name) && !h.isLight && h !== G.sky && h.children.length) MG.set(h, { L: null, S: null, k: 0, prox: 0 }); }
function matrices() {
  nm++; let k = 0; for (const h of G.scene.children) { const q = MG.get(h); if (h.name === 'megabuses') { for (const b of h.children) if (b.visible) b.updateMatrixWorld(true); continue; } if (!q) { h.updateMatrixWorld(true); continue; }
    if (nm < q.prox) continue; h.updateMatrixWorld(true); const L = []; h.traverse(o => L.push(suma(o)));
    if (q.S) { if (q.S.length === L.length && L.some((x, i) => x !== q.S[i])) { MG.delete(h); continue; } q.k++; } q.S = L; q.prox = nm + (q.k < 30 ? 6 : 12) + (k++ & 7); }
}
