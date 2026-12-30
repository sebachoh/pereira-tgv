/* reloj a mano: una vez cargado el juego, cada cuadro avanza 1/24 s exactos */
(() => { const now0 = performance.now.bind(performance), raf0 = requestAnimationFrame.bind(window); let fijo = null, off = 0; const cola = [];
  performance.now = () => fijo === null ? now0() : fijo + (now0() - off);
  window.requestAnimationFrame = f => { if (fijo === null) return raf0(t => f(performance.now())); cola.push(f); return 1; };
  window.CINE = { para() { fijo = now0(); off = now0(); }, paso(ms) { fijo += ms; off = now0(); const c = cola.splice(0); for (const f of c) f(fijo); } }; })();
