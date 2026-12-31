/* Los efectos (programas de la tarjeta) se preparan durante la carga. Uno solo sin preparar congela el cuadro en que aparece por primera vez.
   La escena se pinta en el lienzo de gfx/post.js, que pide otra variante que la pantalla (sin tono ni color de salida): hay que compilar con ese lienzo
   puesto. Después se dibuja una vez, fuera de la vista, una malla menuda por cada programa: muchas tarjetas no terminan de prepararlo hasta que se usa. */
import { G } from './scene.js';
import { POST } from './post.js';
import { INT } from './interior.js';
import { CAB } from './cabina.js';

export const CAL = { n: 0, ms: 0, usados: 0 };
export async function calienta() {
  const R = G.renderer, S = G.scene, cam = G.camera, t0 = performance.now(), gl = R.getContext(), auto = R.shadowMap.autoUpdate;
  try {
    R.setRenderTarget(POST.on ? POST.rt : null); R.compile(S, cam);
    for (const [e, c] of [[INT.scene, INT.cam], [INT.mask, INT.cam], [CAB.scene, CAB.cam], [CAB.mask, CAB.cam]]) if (e && c) R.compile(e, c);   /* la sala del tren y la cabina, para cuando se suba */
    R.setRenderTarget(null);
    const ext = R.extensions.has('KHR_parallel_shader_compile') && R.extensions.get('KHR_parallel_shader_compile'); if (ext) while (performance.now() - t0 < 20000 && R.info.programs.some(p => !gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 30));
    /* una malla por programa, la de menos vértices; las luces tienen que estar todas o three pediría otras variantes */
    const M = new Map(), luces = []; const ve = o => { if (!o.visible) return; if (o.isLight) luces.push(o);
      else if ((o.isMesh || o.isLine || o.isPoints) && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.array && o.layers.mask) for (const m of Array.isArray(o.material) ? o.material : [o.material]) { const p = m && m.visible && R.properties.get(m).currentProgram; if (!p) continue;
        const k = p.id + (o.isInstancedMesh ? 'i' : '') + m.side, n = o.geometry.attributes.position.count * (o.isInstancedMesh ? Math.max(1, o.count) : 1), a = M.get(k); if (!a || n < a.n) M.set(k, { o, n });
        /* y una por cada variante del mapa de sombras */
        if (o.castShadow) { const d = o.customDepthMaterial, s = 's' + (d ? d.uuid : '') + (o.isInstancedMesh ? 'i' : '') + (o.isSkinnedMesh ? 'h' : '') + m.side + (m.alphaTest > 0) + !!m.map + !!m.alphaMap + (m.shadowSide || '') + !!o.geometry.morphAttributes.position, b = M.get(s); if (!b || n < b.n) M.set(s, { o, n }); } }
      for (const h of o.children) ve(h); };
    ve(S); const L = [...new Set([...M.values()].filter(a => a.n < 60000).map(a => a.o))], cl = cam.layers.mask, B = 30;
    R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; for (const l of luces) l.layers.enable(B); cam.layers.set(B);
    for (const o of L) { o.layers.enable(B); o._fc = o.frustumCulled; o.frustumCulled = false; }
    R.setRenderTarget(POST.on ? POST.rt : null); try { R.render(S, cam); } finally { R.setRenderTarget(null); cam.layers.mask = cl; for (const l of luces) l.layers.disable(B); for (const o of L) { o.layers.disable(B); o.frustumCulled = o._fc; delete o._fc; } R.shadowMap.autoUpdate = auto; }
    CAL.usados = L.length;
  } catch (e) { R.setRenderTarget(null); console.warn('Calienta: los materiales se prepararán al vuelo.', e.message); }
  CAL.n = R.info.programs.length; CAL.ms = performance.now() - t0;
}
