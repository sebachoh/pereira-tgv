/* A qué ritmo se dibuja y con cuántos píxeles: lo que decide cuánto se calienta el equipo. Se elige en Configuraciones (libre/ropa.js) y se guarda.
   Además, en «Normal» y «Fresco» el juego baja solo el ritmo cuando no hace falta: 30 cuadros si en 40 segundos nadie toca nada y la vista está quieta, y 20 si la
   ventana no es la activa. Al primer toque vuelve al ritmo entero en ese mismo cuadro. */
export const MODOS = [
  { id: 'fresco', n: 'Fresco', d: '30 cuadros por segundo. El que menos calienta', fps: 30, dpr: 1.25 },
  { id: 'normal', n: 'Normal', d: 'Hasta 60 cuadros. Fluido y nítido', fps: 60, dpr: 1.5 },
  { id: 'maximo', n: 'Máximo', d: 'Sin límites. El que más calienta', fps: 0, dpr: 2 }];
const LSK = 'pereira-ritmo';
export const RIT = { modo: MODOS[1], ms: 1000 / 60, pleno: true, fps: 60, tope: 0, pantalla: 1000 / 60, pon };
let toque = 0, quieta = 0, antes = 0, ultimo = 0, avisos = 0, nd = 0, pantalla = 1000 / 60, avisa = () => {}, foco = true; const cam = new Float64Array(7), D = new Float64Array(40).fill(1000 / 60);
const lee = c => [c.position.x, c.position.y, c.position.z, c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w];

try { const m = MODOS.find(q => q.id === localStorage.getItem(LSK)); if (m) RIT.modo = m; } catch (_) { /* sin almacenamiento */ }
RIT.ms = 1000 / (RIT.modo.fps || 60);

/* píxeles por punto de pantalla. Una pantalla Retina a tamaño entero son cuatro veces más píxeles que calcular, y con el suavizado de bordes apenas se nota */
export const dpr = () => Math.min(window.devicePixelRatio || 1, RIT.modo.dpr);
export function pon(id) { const m = MODOS.find(q => q.id === id); if (!m) return; RIT.modo = m; RIT.ms = 1000 / (m.fps || 60); try { localStorage.setItem(LSK, id); } catch (_) { /* sin almacenamiento */ } avisa(); }
export function prepRitmo(alCambiar) {
  avisa = alCambiar; const t = () => { toque = performance.now(); };
  for (const e of ['keydown', 'keyup', 'pointerdown', 'pointermove', 'wheel', 'touchstart', 'touchmove']) addEventListener(e, t, { capture: true, passive: true });
  addEventListener('focus', () => { foco = true; t(); }); addEventListener('blur', () => { foco = false; }); foco = document.hasFocus();
}
/* ¿toca dibujar en este aviso de la pantalla? */
export function toca(now, c) {
  const m = RIT.modo; let fps = m.fps;
  if (fps) { const q = lee(c); let mueve = false; for (let i = 0; i < 7; i++) if (Math.abs(q[i] - cam[i]) > 1e-5) mueve = true; if (mueve) { cam.set(q); quieta = now; }
    if (!foco && now - toque > 2000) fps = 20; else if (now - toque > 40000 && now - quieta > 40000) fps = Math.min(fps, 30); }
  RIT.pleno = fps === m.fps; if (RIT.tope && (!fps || RIT.tope < fps)) fps = RIT.tope;   /* ritmo parejo cuando el equipo no llega (fluidez.js) */
  RIT.fps = fps; const d = now - antes; antes = now;
  if (d > 3 && d < 60) { D[nd++ % 40] = d; if (nd % 40 === 0) RIT.pantalla = pantalla = Float64Array.from(D).sort()[8]; }
  if (!fps) return true;
  /* se dibuja uno de cada tantos avisos de la pantalla, siempre los mismos: a 120 Hz, uno sí y otro no. A 60 Hz, el tope de 60 no se salta ninguno */
  const p = 1000 / fps; if (++avisos < Math.max(1, Math.floor(p / pantalla + .3)) && now - ultimo < p - 2) return false;
  avisos = 0; ultimo = now; return true;
}
