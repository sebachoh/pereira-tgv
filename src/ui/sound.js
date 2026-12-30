/* Sonido: zumbido de tracción, viento y bocina. Solo arranca cuando el usuario lo pide. */
let ac = null, on = false, master, hum, humG, windG;
function init() {
  ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
  hum = ac.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 60; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; humG = ac.createGain(); humG.gain.value = 0; hum.connect(lp); lp.connect(humG); humG.connect(master); hum.start();
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const wind = ac.createBufferSource(); wind.buffer = buf; wind.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = .5; windG = ac.createGain(); windG.gain.value = 0; wind.connect(bp); bp.connect(windG); windG.connect(master); wind.start();
}
export const Snd = {
  get on() { return on; },
  toggle() { if (!ac) { try { init(); } catch (e) { return false; } } on = !on; if (on && ac.state === 'suspended') ac.resume(); master.gain.linearRampToValueAtTime(on ? .5 : 0, ac.currentTime + .2); return on; },
  tick(v, thr, vol = 1) { if (!on || !ac) return; const t = ac.currentTime, k = Math.abs(v); hum.frequency.setTargetAtTime(48 + k * 7.5, t, .15); humG.gain.setTargetAtTime(k > .2 ? (.05 + .09 * thr) * vol : 0, t, .2); windG.gain.setTargetAtTime(Math.min(.5, k * k / 2600) * vol, t, .3); },   /* vol: cuánto se oye el tren desde la cámara (modo libre) */
  /* una pisada: un golpe corto de ruido grave, más fuerte cuanto más deprisa se va */
  paso(v) { if (!on || !ac) return; const t = ac.currentTime, n = ac.sampleRate * .07 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 6); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 700 + Math.random() * 500; g.gain.value = Math.min(.5, .12 + v * .05); s.connect(f); f.connect(g); g.connect(master); s.start(t); },
  horn() {
    if (!ac) { try { init(); } catch (e) { return; } } if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime, g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .05); g.gain.setValueAtTime(.2, t + .7); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1);
    [370, 466].forEach((f, i) => { const o = ac.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(f, t); o.connect(lp); o.start(t + i * .02); o.stop(t + 1.2); }); lp.connect(g); g.connect(ac.destination);
  },
};
