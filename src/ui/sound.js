/* Sonido: zumbido de tracción, viento y bocina. Solo arranca cuando el usuario lo pide. */
let ac = null, on = false, master, hum, humG, windG;
function init() {
  ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
  hum = ac.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 60; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; humG = ac.createGain(); humG.gain.value = 0; hum.connect(lp); lp.connect(humG); humG.connect(master); hum.start();
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const wind = ac.createBufferSource(); wind.buffer = buf; wind.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = .5; windG = ac.createGain(); windG.gain.value = 0; wind.connect(bp); bp.connect(windG); windG.connect(master); wind.start();
}
let mot = null;
/* un golpe de ruido que se apaga: s segundos, filtrado por debajo de f hercios */
function ruido(s, f, v) { if (!on || !ac) return; const t = ac.currentTime, n = ac.sampleRate * s | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 5); const q = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); q.buffer = b; l.type = 'lowpass'; l.frequency.value = f; g.gain.value = v; q.connect(l); l.connect(g); g.connect(master); q.start(t); }
export const Snd = {
  get on() { return on; },
  toggle() { if (!ac) { try { init(); } catch (e) { return false; } } on = !on; if (on && ac.state === 'suspended') ac.resume(); master.gain.linearRampToValueAtTime(on ? .5 : 0, ac.currentTime + .2); return on; },
  tick(v, thr, vol = 1) { if (!on || !ac) return; const t = ac.currentTime, k = Math.abs(v); hum.frequency.setTargetAtTime(48 + k * 7.5, t, .15); humG.gain.setTargetAtTime(k > .2 ? (.05 + .09 * thr) * vol : 0, t, .2); windG.gain.setTargetAtTime(Math.min(.5, k * k / 2600) * vol, t, .3); },   /* vol: cuánto se oye el tren desde la cámara (modo libre) */
  /* una pisada: un golpe corto de ruido grave, más fuerte cuanto más deprisa se va */
  paso(v) { if (!on || !ac) return; const t = ac.currentTime, n = ac.sampleRate * .07 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 6); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 700 + Math.random() * 500; g.gain.value = Math.min(.5, .12 + v * .05); s.connect(f); f.connect(g); g.connect(master); s.start(t); },
  /* carros: el motor del que se maneja (v en m/s, gas 0–1), el pito, la puerta y los golpes */
  motor(v, gas, en, f = 1) {
    if (!ac || (!mot && (!on || !en))) return; const t = ac.currentTime;
    if (!mot) { const f = ac.createBiquadFilter(), g = ac.createGain(), a = ac.createOscillator(), b = ac.createOscillator(); a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g); g.connect(master); a.start(); b.start(); mot = { a, b, f, g }; }
    const c = v < 4 ? 0 : v < 9 ? 1 : v < 16 ? 2 : v < 24 ? 3 : 4, r = en ? f * 26 + f * (v - [0, 2.4, 6, 11, 17][c]) * [15, 9, 6.4, 5, 4.2][c] + gas * 9 : 24; mot.a.frequency.setTargetAtTime(r * 2, t, .07); mot.b.frequency.setTargetAtTime(r, t, .07); mot.f.frequency.setTargetAtTime(260 + r * 5 + gas * 700, t, .08); mot.g.gain.setTargetAtTime(en ? (.05 + gas * .08) / Math.sqrt(f) : 0, t, .1);
  },
  pito(vol, k = 0) { if (!on || !ac || vol < .03) return; const t = ac.currentTime, g = ac.createGain(), f0 = 380 + (k * 37 % 5) * 28; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.16 * vol, t + .02); g.gain.setValueAtTime(.16 * vol, t + .3); g.gain.linearRampToValueAtTime(.0001, t + .36); g.connect(master); for (const f of [f0, f0 * 1.26]) { const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + .4); } },
  /* un puño o algo que cae (k: fuerza), y el helado que se estrella */
  golpe(k) { ruido(.05 + k * .08, 320 + k * 500, .1 + k * .5); },
  chaf(v) { ruido(.16, 1700, .45 * v); ruido(.09, 420, .6 * v); },
  puerta() { ruido(.12, 420, .5); },
  choque(k) { ruido(.18 + k * .35, 900 + k * 900, .25 + k * .75); },
  horn() {
    if (!ac) { try { init(); } catch (e) { return; } } if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime, g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .05); g.gain.setValueAtTime(.2, t + .7); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1);
    [370, 466].forEach((f, i) => { const o = ac.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(f, t); o.connect(lp); o.start(t + i * .02); o.stop(t + 1.2); }); lp.connect(g); g.connect(ac.destination);
  },
};
