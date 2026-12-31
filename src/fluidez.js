/* Que el ritmo sea parejo. Dos cosas:
   1. El regulador. Si el equipo no llega al ritmo pedido, baja la nitidez; si eso no ayuda y va muy corto, fija un ritmo menor pero constante (30 en una pantalla
      de 60, 40 en una de 120): siempre el mismo intervalo se ve más suave que uno que salta entre 16 y 33 ms. Lo que baja no vuelve a subir enseguida, y si al
      subir se queda corto otra vez, espera el doble: cambiar de tamaño el lienzo a cada rato era en sí mismo un tirón.
   2. El medidor (Configuraciones, «Medir la fluidez»): veinte segundos de juego y un resumen corto que se puede copiar. No sale nada del equipo. */
import { G } from './gfx/scene.js';
import { RIT } from './ritmo.js';

const N = 48, V = new Float32Array(N); let nv = 0, salta = 0, lentas = 0, prueba = null, hasta = 0, sube = 0, subio = -1e9, espera = 25000, techo = 2, hastaT = 0, suelta = 0, esperaR = 60000, cambia = () => {};
export const FLU = { escala: 1, tope: 0, cambios: 0, on: false };
export function prepFluidez(alCambiar) { cambia = alCambiar; }
export function reinicia() { nv = lentas = 0; prueba = null; hasta = sube = 0; subio = -1e9; espera = 25000; esperaR = 60000; techo = 2; hastaT = 0; FLU.escala = 1; FLU.tope = RIT.tope = 0; }
function escala(e) { FLU.escala = Math.round(e * 100) / 100; FLU.cambios++; nv = 0; salta = 6; cambia(); }
/* la media sin los cuadros más largos: un tropiezo suelto (algo que carga) no cuenta como ir lento */
const media = () => { const L = Float32Array.from(V).sort(); let s = 0; for (let i = 0; i < N - 5; i++) s += L[i]; return s / (N - 5); };
/* cada cuadro dibujado, con lo que tardó desde el anterior. Devuelve true si toca bajar las sombras a la mitad */
export function regula(now, raw) {
  mide(now, raw); if (!RIT.pleno || raw > 250) { nv = 0; return false; } if (salta > 0) { salta--; return false; }
  V[nv++] = raw; if (nv < N) return false; nv = 0; const iv = media(), obj = RIT.tope ? 1000 / RIT.tope : RIT.ms;
  if (prueba) { const p = prueba; prueba = null; if (iv > p.iv * .92) { /* con sincronía vertical un paso corto puede no notarse: antes de rendirse prueba con el mínimo */
      if (FLU.escala > .61) { prueba = p; escala(.6); } else { hasta = now + 180000; escala(p.antes); } return false; } sube = now + espera; }
  if (RIT.tope) { if (now > suelta) FLU.tope = RIT.tope = 0; return false; }
  if (iv > Math.max(19, obj * 1.18)) { if (++lentas < 2) return false; lentas = 0;
    if (FLU.escala > .61 && now > hasta) { if (now - subio < 15000) { espera = Math.min(espera * 2, 600000); subio = -1e9; techo = FLU.escala; hastaT = now + 300000; } prueba = { iv, antes: FLU.escala }; escala(Math.max(.6, FLU.escala - .15)); return false; }
    /* la nitidez ya no ayuda */
    if (iv > obj * 1.45) { const p = RIT.pantalla, k = Math.ceil(Math.min(iv, 32) / p - .15); if (iv < 45) { FLU.tope = RIT.tope = 1000 / (Math.max(2, k) * p); suelta = now + esperaR; esperaR = Math.min(esperaR * 2, 600000); } return iv > 34; }
  } else { lentas = 0; if (iv < obj * 1.06 && FLU.escala < 1 && now > sube && (now > hastaT || FLU.escala + .1 < techo - .01)) { subio = now; sube = now + espera; escala(Math.min(1, FLU.escala + .1)); } }
  return false;
}

/* ───────── el medidor ───────── */
const PARTES = ['mundo', 'carga', 'dibujo', 'letreros']; let T = null, t0 = 0, previo = [0, 0, 0, 0], gl = null, te = null, qs = [], libre = [], activa = null;
export const marcaI = () => { if (FLU.on) t0 = performance.now(); };
export const marca = k => { if (!FLU.on) return; const t = performance.now(); T.p[k] += t - t0; t0 = t; };
/* tiempo de la tarjeta, donde el navegador lo deja medir */
export function tarjetaI() { if (!FLU.on || !te || activa) return; activa = libre.pop() || gl.createQuery(); gl.beginQuery(te.TIME_ELAPSED_EXT, activa); }
export function tarjetaF() { if (!activa) return; gl.endQuery(te.TIME_ELAPSED_EXT); qs.push(activa); activa = null; }
function recogeT() { while (qs.length && gl.getQueryParameter(qs[0], gl.QUERY_RESULT_AVAILABLE)) { const q = qs.shift(); if (!gl.getParameter(te.GPU_DISJOINT_EXT)) T.gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); libre.push(q); } }
function mide(now, raw) {
  if (!FLU.on) return; if (te) recogeT(); const p = previo; previo = T.p; T.p = p;   /* el intervalo que se mide ahora es el trabajo del cuadro anterior */
  if (T.n++) { T.L.push(raw); if (raw > RIT.pantalla * 1.6 + Math.max(0, 1000 / (RIT.fps || 1000) - RIT.pantalla)) T.largos.push([raw, ...p]); for (let i = 0; i < 4; i++) T.s[i] += p[i]; } T.p.fill(0);
  if (T.fin && now > T.fin) { FLU.on = false; const f = T.listo; f(resumen()); }
}
export function mideFluidez(seg, donde) { return new Promise(ok => { gl = G.renderer.getContext(); te = gl.getExtension('EXT_disjoint_timer_query_webgl2'); T = { n: 0, L: [], s: [0, 0, 0, 0], p: [0, 0, 0, 0], largos: [], gpu: [], fin: performance.now() + seg * 1000, listo: ok, donde, c0: FLU.cambios }; FLU.on = true; }); }
function resumen() {
  const L = Float32Array.from(T.L).sort(), n = L.length || 1, q = (A, f) => A.length ? A[Math.min(A.length - 1, Math.floor(A.length * f))] : 0, r = x => Math.round(x * 10) / 10, sum = L.reduce((a, b) => a + b, 0) || 1, g = Float32Array.from(T.gpu).sort(), e = gl.getExtension('WEBGL_debug_renderer_info');
  const cs = PARTES.map((k, i) => [k, T.largos.reduce((a, x) => a + x[i + 1], 0) / (T.largos.length || 1)]).sort((a, b) => b[1] - a[1]);
  const R = { fps: Math.round(1000 * n / sum), largos: T.largos.length, peor: Math.round(L[n - 1] || 0) };
  R.texto = [`Pereira en TGV · fluidez en ${Math.round(sum / 1000)} s · ${T.donde()}`,
    `Cuadros por segundo: ${R.fps} · pantalla de ${Math.round(1000 / RIT.pantalla)} Hz · modo ${RIT.modo.n}${RIT.tope ? ' · ritmo fijado en ' + Math.round(RIT.tope) : ''}`,
    `Intervalo: medio ${r(sum / n)} · el 95 % por debajo de ${r(q(L, .95))} · el 99 %, de ${r(q(L, .99))} · peor ${r(L[n - 1] || 0)} ms`,
    `Saltos: ${R.largos}${R.largos ? ' (en ellos: ' + cs.map(c => c[0] + ' ' + r(c[1])).join(', ') + ' ms)' : ''}`,
    `Procesador por cuadro: ${PARTES.map((k, i) => k + ' ' + r(T.s[i] / n)).join(', ')} ms`,
    g.length ? `Tarjeta por cuadro: medio ${r(q(g, .5))} · 95 % ${r(q(g, .95))} ms` : 'Tarjeta: este navegador no deja medirla',
    `Dibujo: ${G.renderer.domElement.width} × ${G.renderer.domElement.height} · nitidez ${Math.round(FLU.escala * 100)} % · cambios ${FLU.cambios - T.c0} · sombras ${G.sombraPx}`,
    `Equipo: ${e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'sin dato'} · ${navigator.hardwareConcurrency || '?'} núcleos`].join('\n');
  return R;
}
