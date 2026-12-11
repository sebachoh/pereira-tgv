/* Texturas de fachadas y cubiertas, pintadas a mano en un lienzo.
   Fachadas: 8 filas de 8 paños (cada paño, 3 m de ancho por un piso de alto); se repiten a lo ancho.
     0 casa, planta baja · 1 casa, piso alto · 2 local comercial · 3 bloque de apartamentos u oficinas
     4 muro de pañete sin vanos · 5 ladrillo, planta baja · 6 ladrillo, piso alto · 7 culata de ladrillo y obra gris
   El canal alfa dice cuánto se tiñe cada píxel con el color de la casa (1 en el pañete, 0 en puertas y vidrios).
   Cubiertas: 4 filas — teja de barro, zinc ondulado, plancha de concreto, lámina industrial. */
import * as THREE from 'three';

export const TW = 256, TH = 256, ROWS = 8;
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function facadeAtlas() {
  const S = 2048, mk = s => { const cv = document.createElement('canvas'); cv.width = cv.height = s; return cv; }, cc = mk(S), mc = mk(S), ec = mk(S / 2);
  const c = cc.getContext('2d', { willReadFrequently: true }), m = mc.getContext('2d', { willReadFrequently: true }), e = ec.getContext('2d'); e.scale(.5, .5); e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
  const R = rng(20261127); let ox = 0, oy = 0;
  const F = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(ox + x, oy + y, w, h); }, hole = (x, y, w, h) => { m.fillStyle = '#000'; m.fillRect(ox + x, oy + y, w, h); }, glow = (x, y, w, h, col) => { e.fillStyle = col; e.fillRect(ox + x, oy + y, w, h); };
  const grad = (x, y, w, h, a, b, horiz) => { const g = horiz ? c.createLinearGradient(ox + x, 0, ox + x + w, 0) : c.createLinearGradient(0, oy + y, 0, oy + y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(ox + x, oy + y, w, h); };
  const specks = (n, cols, s0, s1) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; const s = s0 + R() * (s1 - s0); c.fillRect(ox + R() * TW, oy + R() * TH, s, s * (.5 + R())); } };
  const tile = (col, row) => { ox = col * TW; oy = row * TH; };
  /* fondos */
  const plaster = (zoc, slab) => { F(0, 0, TW, TH, '#f3f1eb'); m.fillStyle = '#fff'; m.fillRect(ox, oy, TW, TH); specks(260, ['rgba(120,112,100,.07)', 'rgba(255,255,255,.25)', 'rgba(90,84,76,.05)'], 2, 9);
    grad(0, 0, TW, 26, 'rgba(0,0,0,.16)', 'rgba(0,0,0,0)'); if (zoc) { F(0, TH - 58, TW, 58, 'rgba(0,0,0,.2)'); F(0, TH - 60, TW, 2, 'rgba(0,0,0,.22)'); grad(0, TH - 26, TW, 26, 'rgba(70,56,40,0)', 'rgba(70,56,40,.28)'); }
    if (slab) { F(0, TH - 9, TW, 9, 'rgba(0,0,0,.13)'); F(0, TH - 11, TW, 2, 'rgba(255,255,255,.3)'); }
    for (let k = 0; k < 2; k++) if (R() < .5) { const x = R() * TW; grad(x, 0, 3 + R() * 6, 60 + R() * 150, 'rgba(60,54,46,.16)', 'rgba(60,54,46,0)'); } };
  const brick = (frame) => { F(0, 0, TW, TH, '#b9b0a0'); m.fillStyle = '#383838'; m.fillRect(ox, oy, TW, TH);
    for (let y = 0, row = 0; y < TH; y += 9, row++) for (let x = -(row % 2) * 14; x < TW; x += 28) { const j = (R() - .5) * 30, dk = R() < .08 ? -34 : 0; c.fillStyle = `rgb(${178 + j + dk},${100 + j * .6 + dk},${66 + j * .4 + dk})`; c.fillRect(ox + Math.max(0, x + 1), oy + y + 1, Math.min(26, TW - x - 1, x + 27), 7); }
    grad(0, 0, TW, 22, 'rgba(0,0,0,.14)', 'rgba(0,0,0,0)');
    if (frame) { F(0, 0, 13, TH, '#aaa69b'); F(0, TH - 17, TW, 17, '#a39f94'); m.fillStyle = '#000'; m.fillRect(ox, oy, 13, TH); m.fillRect(ox, oy + TH - 17, TW, 17); F(13, 0, 2, TH, 'rgba(0,0,0,.18)'); F(0, TH - 19, TW, 2, 'rgba(0,0,0,.2)'); specks(60, ['rgba(60,56,50,.12)'], 2, 7); } };
  /* vanos */
  const win = (x, y, w, h, o) => { o = o || {}; const fr = o.frame || '#ebe9e2'; hole(x - 5, y - 5, w + 10, h + 15); F(x - 5, y - 5, w + 10, h + 10, fr); F(x - 8, y + h + 5, w + 16, 6, '#c9c6bc'); F(x - 8, y + h + 11, w + 16, 3, 'rgba(0,0,0,.25)');
    grad(x, y, w, h, o.g0 || '#5a7286', o.g1 || '#1c2732'); if (o.curtain) { c.globalAlpha = .8; F(x, y, w * (o.cw || .46), h, o.curtain); F(x + w * .7, y, w * .3, h, o.curtain); c.globalAlpha = 1; for (let k = 4; k < w * (o.cw || .46); k += 7) F(x + k, y, 1.5, h, 'rgba(0,0,0,.1)'); }
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(ox + x + w * .55, oy + y); c.lineTo(ox + x + w * .8, oy + y); c.lineTo(ox + x + w * .45, oy + y + h); c.lineTo(ox + x + w * .2, oy + y + h); c.fill();
    F(x + w / 2 - 2, y, 4, h, fr); if (o.cross) F(x, y + h * .34, w, 3.5, fr); F(x, y, w, 3, 'rgba(0,0,0,.35)');
    if (o.reja) { for (let k = 6; k < w; k += 10) F(x + k, y - 3, 1.8, h + 6, 'rgba(22,22,26,.9)'); F(x - 2, y + h * .22, w + 4, 2.2, 'rgba(22,22,26,.9)'); F(x - 2, y + h * .78, w + 4, 2.2, 'rgba(22,22,26,.9)'); }
    if (o.lit) { const g = e.createLinearGradient(0, oy + y, 0, oy + y + h); g.addColorStop(0, o.lit); g.addColorStop(1, 'rgba(0,0,0,.55)'); e.fillStyle = o.lit; e.fillRect(ox + x, oy + y, w, h); e.fillStyle = 'rgba(0,0,0,.25)'; e.fillRect(ox + x + w / 2 - 2, oy + y, 4, h); if (o.curtain) { e.fillStyle = 'rgba(0,0,0,.3)'; e.fillRect(ox + x, oy + y, w * .46, h); } } };
  const door = (x, w, h, col, o) => { o = o || {}; const y = TH - h; hole(x - 6, y - 6, w + 12, h + 6); F(x - 6, y - 6, w + 12, h + 6, '#dad7ce'); F(x, y, w, h, col); grad(x, y, w, h, 'rgba(255,255,255,.08)', 'rgba(0,0,0,.2)');
    if (o.glass) { grad(x + 9, y + 12, w - 18, h * .36, '#4f6678', '#1f2a34'); for (let k = 9; k < w - 12; k += 10) F(x + k, y + 12, 1.6, h * .36, 'rgba(20,20,24,.85)'); if (o.lit) glow(x + 9, y + 12, w - 18, h * .36, o.lit); }
    else { F(x + 9, y + 12, w - 18, h * .38, 'rgba(0,0,0,.16)'); F(x + 11, y + 14, w - 22, h * .38 - 4, 'rgba(255,255,255,.06)'); }
    F(x + 9, y + h * .52, w - 18, h * .4, 'rgba(0,0,0,.16)'); F(x + w - 15, y + h * .5, 5, 13, '#cdb568'); F(x - 9, TH - 6, w + 18, 6, '#9a968c'); F(x, y, w, 4, 'rgba(0,0,0,.4)'); };
  const garage = (x, w, h, col) => { const y = TH - h; hole(x - 6, y - 6, w + 12, h + 6); F(x - 6, y - 6, w + 12, h + 6, '#d6d3ca'); F(x, y, w, h, col); for (let k = 0; k < h; k += 13) { F(x, y + k, w, 2, 'rgba(0,0,0,.25)'); F(x, y + k + 2, w, 2, 'rgba(255,255,255,.1)'); } for (const q of [.33, .66]) F(x + w * q, y, 2, h, 'rgba(0,0,0,.22)'); F(x, y, w, 5, 'rgba(0,0,0,.4)'); grad(x, TH - 30, w, 30, 'rgba(60,40,20,0)', 'rgba(60,40,20,.3)'); };
  const shutter = (x, w, h, col) => { const y = TH - h; hole(x - 5, y - 20, w + 10, h + 20); F(x - 5, y - 20, w + 10, 20, '#8b8c8e'); F(x, y, w, h, col); for (let k = 0; k < h; k += 7) { F(x, y + k, w, 2, 'rgba(0,0,0,.28)'); F(x, y + k + 2, w, 1.5, 'rgba(255,255,255,.14)'); } F(x + w / 2 - 9, TH - 16, 18, 7, '#3c3c3e'); F(x - 5, y - 2, w + 10, 3, 'rgba(0,0,0,.35)'); };
  const balcony = (x, w, o) => { o = o || {}; const y = 46, h = TH - 46 - 12; hole(x - 5, y - 5, w + 10, h + 5); F(x - 5, y - 5, w + 10, h + 5, '#e8e6df'); grad(x, y, w, h, '#5a7286', '#1c2732'); if (o.curtain) { c.globalAlpha = .8; F(x, y, w * .5, h, o.curtain); c.globalAlpha = 1; } F(x + w / 2 - 2, y, 4, h, '#e8e6df'); F(x, y, w, 3, 'rgba(0,0,0,.35)'); if (o.lit) { glow(x, y, w, h, o.lit); e.fillStyle = 'rgba(0,0,0,.3)'; e.fillRect(ox + x, oy + y, w * .5, h); }
    const bx = x - 34, bw = w + 68; hole(bx, TH - 104, bw, 104); F(bx, TH - 13, bw, 13, '#bcb8ae'); F(bx, TH - 15, bw, 2, 'rgba(255,255,255,.4)'); F(bx, TH - 3, bw, 3, 'rgba(0,0,0,.4)');
    for (let k = 0; k <= bw; k += 9) F(bx + k, TH - 100, 2.2, 88, 'rgba(24,24,28,.92)'); F(bx, TH - 102, bw, 4, 'rgba(24,24,28,.95)'); F(bx, TH - 58, bw, 2.2, 'rgba(24,24,28,.9)'); };
  const sign = (x, w, col) => { hole(x, 22, w, 44); F(x, 22, w, 44, col); F(x, 22, w, 3, 'rgba(255,255,255,.25)'); F(x, 63, w, 3, 'rgba(0,0,0,.3)'); let px = x + 12; while (px < x + w - 26) { const lw = 8 + R() * 16; F(px, 36, lw, 16, 'rgba(255,255,255,.88)'); px += lw + 5; } glow(x, 22, w, 44, 'rgba(255,240,220,.5)'); };
  const shop = (o) => { o = o || {}; hole(14, 70, TW - 28, TH - 70); F(14, 70, TW - 28, TH - 70, '#2e3338'); grad(20, 76, TW - 40, TH - 92, '#627b8c', '#243039'); c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(ox + 120, oy + 76); c.lineTo(ox + 170, oy + 76); c.lineTo(ox + 110, oy + TH - 16); c.lineTo(ox + 60, oy + TH - 16); c.fill();
    for (const q of [.36, .68]) F(14 + (TW - 28) * q, 76, 4, TH - 92, '#2e3338'); F(14, TH - 16, TW - 28, 16, '#55585c'); for (let k = 0; k < 5; k++) F(30 + R() * 170, TH - 60 - R() * 70, 16 + R() * 20, 28 + R() * 30, `hsla(${R() * 360},45%,${40 + R() * 30}%,.55)`);
    if (o.lit) glow(20, 76, TW - 40, TH - 92, o.lit); sign(14, TW - 28, o.sign || '#b3262e'); };
  const CUR = ['#e8e2d2', '#d9cfc0', '#cfd8dc', '#e6d6c8', '#c8d2c0', '#efe9dc'], LIT = ['#ffd596', '#ffe2b0', '#ffc878', '#d6e6ff', '#fff0d0'], lit = p => (R() < p ? LIT[(R() * LIT.length) | 0] : null), cur = () => CUR[(R() * CUR.length) | 0];
  const DOOR = ['#6b4a32', '#3f5a49', '#7c3b2e', '#e6e2d8', '#4a5560', '#8a6a44', '#2f3b52', '#5a2f2a'];
  /* fila 0: casa, planta baja */
  const ground = (row, bg) => {
    tile(0, row); bg(); door(88, 82, 186, DOOR[0]); win(190, 96, 44, 70, { reja: 1, lit: lit(.5) });
    tile(1, row); bg(); win(52, 84, 152, 100, { reja: 1, curtain: cur(), lit: lit(.6) });
    tile(2, row); bg(); garage(22, 212, 196, '#8c8f92');
    tile(3, row); bg(); win(60, 88, 136, 96, { reja: 1, cross: 1, curtain: cur(), lit: lit(.6) });
    tile(4, row); bg(); door(30, 78, 184, DOOR[1], { glass: 1, lit: lit(.4) }); win(136, 90, 92, 92, { reja: 1, curtain: cur(), lit: lit(.5) });
    tile(5, row); bg(); shutter(26, 204, 178, R() < .5 ? '#9a9c9e' : '#6d7f8c');
    tile(6, row); bg(); win(40, 82, 176, 104, { reja: 1, curtain: cur(), cw: .3, lit: lit(.6) });
    tile(7, row); bg(); door(110, 84, 188, DOOR[2 + ((R() * 6) | 0)]); win(26, 98, 56, 76, { reja: 1, lit: lit(.5) });
  };
  ground(0, () => plaster(true));
  const upper = (row, bg) => {
    tile(0, row); bg(); win(56, 70, 144, 112, { curtain: cur(), lit: lit(.55) });
    tile(1, row); bg(); balcony(76, 104, { curtain: cur(), lit: lit(.55) });
    tile(2, row); bg(); win(36, 74, 184, 104, { cross: 1, curtain: cur(), cw: .32, lit: lit(.55) });
    tile(3, row); bg(); win(70, 72, 116, 110, { curtain: cur(), lit: lit(.55) });
    tile(4, row); bg(); balcony(64, 128, { lit: lit(.5) });
    tile(5, row); bg(); win(48, 76, 160, 104, { curtain: cur(), lit: lit(.55), frame: '#5d5f63' });
    tile(6, row); bg(); win(150, 60, 56, 52, { lit: lit(.4), frame: '#d9d7d0' });
    tile(7, row); bg(); win(60, 72, 136, 108, { cross: 1, curtain: cur(), lit: lit(.55) });
  };
  upper(1, () => plaster(false, true));
  /* fila 2: locales */
  const SG = ['#b3262e', '#1f5fa8', '#e0a21c', '#2f7d4f', '#6a3fa0', '#d4581f', '#1d1d1f', '#0f8a8a'];
  for (let k = 0; k < 8; k++) { tile(k, 2); plaster(false); if (k === 1 || k === 4) { shutter(22, 212, 170, k === 1 ? '#8f9193' : '#4f6d8c'); sign(14, TW - 28, SG[k]); } else if (k === 6) { hole(24, 60, TW - 48, TH - 60); F(24, 60, TW - 48, TH - 60, '#15171a'); grad(24, 60, TW - 48, 60, 'rgba(0,0,0,.6)', 'rgba(0,0,0,0)'); F(24, 56, TW - 48, 6, '#77797c'); } else shop({ sign: SG[k], lit: lit(.75) }); }
  /* fila 3: bloque */
  for (let k = 0; k < 8; k++) { tile(k, 3); plaster(false, true); F(0, 0, TW, 30, 'rgba(0,0,0,.06)'); const fr = k % 4 === 2 ? '#4d5054' : '#d5d7da';
    if (k === 3 || k === 7) { balcony(34, 188, { curtain: cur(), lit: lit(.5) }); } else { win(22, 64, 96, 124, { frame: fr, curtain: R() < .6 ? cur() : null, lit: lit(.45), g0: '#6a8598', g1: '#22303c' }); win(140, 64, 96, 124, { frame: fr, curtain: R() < .6 ? cur() : null, lit: lit(.45), g0: '#6a8598', g1: '#22303c' }); if (k === 5) { hole(104, 200, 44, 30); F(104, 200, 44, 30, '#d0d2d4'); for (let q = 0; q < 28; q += 5) F(108, 204 + q, 36, 2, 'rgba(0,0,0,.3)'); } } }
  /* fila 4: muro de pañete */
  for (let k = 0; k < 8; k++) { tile(k, 4); plaster(k % 3 === 0, false); if (k === 2 || k === 5) win(150, 70, 60, 56, { reja: 1, lit: lit(.4) }); if (k === 4) { hole(196, 0, 8, TH); F(196, 0, 8, TH, '#8d8f91'); F(204, 0, 2, TH, 'rgba(0,0,0,.2)'); }
    for (let q = 0; q < 3; q++) { const x = R() * TW; grad(x, 0, 4 + R() * 10, 80 + R() * 170, 'rgba(50,46,40,.2)', 'rgba(50,46,40,0)'); } if (k === 6) { F(0, 120, TW, 3, 'rgba(0,0,0,.12)'); } }
  /* filas 5 y 6: ladrillo a la vista con estructura de concreto */
  ground(5, () => brick(true)); upper(6, () => brick(true));
  /* fila 7: culatas — ladrillo, bloque de cemento, pañete viejo */
  for (let k = 0; k < 8; k++) { tile(k, 7);
    if (k === 3 || k === 6) { F(0, 0, TW, TH, '#9c9a94'); m.fillStyle = '#202020'; m.fillRect(ox, oy, TW, TH); for (let y = 0, row = 0; y < TH; y += 18, row++) for (let x = -(row % 2) * 18; x < TW; x += 36) { const j = (R() - .5) * 18; c.fillStyle = `rgb(${150 + j},${148 + j},${142 + j})`; c.fillRect(ox + Math.max(0, x + 1), oy + y + 1, 34, 16); } F(0, 0, 13, TH, '#a8a59c'); F(0, TH - 17, TW, 17, '#a29f96'); }
    else if (k === 5) { F(0, 0, TW, TH, '#b5b1a6'); m.fillStyle = '#202020'; m.fillRect(ox, oy, TW, TH); specks(500, ['rgba(70,64,56,.14)', 'rgba(230,226,216,.16)', 'rgba(100,90,70,.1)'], 3, 14); for (let q = 0; q < 5; q++) { const x = R() * TW; grad(x, 0, 6 + R() * 14, TH, 'rgba(40,38,34,.25)', 'rgba(40,38,34,0)'); } }
    else brick(true);
    if (k === 1) win(160, 80, 54, 50, { reja: 1, lit: lit(.4) }); }
  /* empaqueta color + máscara de tinte en una sola textura (de abajo arriba, como la lee WebGL) */
  const cd = c.getImageData(0, 0, S, S).data, md = m.getImageData(0, 0, S, S).data, out = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) { const so = (S - 1 - y) * S * 4, d = y * S * 4; for (let x = 0; x < S * 4; x += 4) { out[d + x] = cd[so + x]; out[d + x + 1] = cd[so + x + 1]; out[d + x + 2] = cd[so + x + 2]; out[d + x + 3] = md[so + x]; } }
  const map = new THREE.DataTexture(out, S, S, THREE.RGBAFormat); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true;
  const em = new THREE.CanvasTexture(ec); em.colorSpace = THREE.SRGBColorSpace; em.wrapS = THREE.RepeatWrapping; em.anisotropy = 4;
  return { map, em };
}

export function roofAtlas() {
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), R = rng(77), B = 256;
  /* Las filas 0, 1 y 3 se repiten a lo alto (el material de las cubiertas las despliega), así que todo lo que se pinta en ellas
     da la vuelta por arriba y por abajo. Abajo en el lienzo es faldón abajo. */
  const vuelta = (f, y0, sem) => { for (const dy of [-B, 0, B]) { c.save(); c.beginPath(); c.rect(0, y0, S, B); c.clip(); c.translate(0, dy); f(rng(sem)); c.restore(); } };   /* las tres pasadas, con la misma semilla */
  /* 0 teja de barro (el atlas cubre 12 m: canal de 19 cm; la fila, 3,2 m: hiladas de 40 cm): canales que bajan por el faldón,
     cada teja con su tono, la sombra del solape, líquenes y alguna teja repuesta */
  for (let x = 0; x < S; x += 16) { const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, '#6e6a66'); g.addColorStop(.22, '#d8d4ce'); g.addColorStop(.55, '#ffffff'); g.addColorStop(.85, '#b4b0aa'); g.addColorStop(1, '#6a6662'); c.fillStyle = g; c.fillRect(x, 0, 16, B); }
  for (let y = 0; y < B; y += 32) for (let x = 0; x < S; x += 16) { const j = R(); c.fillStyle = `rgba(${j < .16 ? '50,62,40' : j < .55 ? '0,0,0' : '255,236,214'},${.05 + R() * .2})`; c.fillRect(x, y, 16, 32); c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(x, y + 28, 16, 4); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x + 4, y, 8, 3); }
  vuelta(R => { for (let k = 0; k < 34; k++) { const x = R() * S, y = R() * B, r = 14 + R() * 44, g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, `rgba(${R() < .6 ? '34,40,30' : '60,44,36'},${.16 + R() * .22})`); g.addColorStop(1, 'rgba(40,40,30,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } }, 0, 311);
  /* 1 lámina ondulada de fibrocemento o zinc (el atlas cubre 11 m: onda de 17 cm; la fila, 3,66 m: dos láminas de 1,83): cada
     lámina con su edad —más clara, más oscura, oxidada o translúcida—, solapes, chorreras de mugre por los valles y musgo */
  for (let x = 0; x < S; x += 16) { const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, '#8e8e8e'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, '#8a8a8a'); c.fillStyle = g; c.fillRect(x, B, 16, B); }
  for (let y = B; y < 2 * B; y += 128) for (let x = 0; x < S; x += 96) { const j = R(), w = Math.min(96, S - x);
    c.fillStyle = j < .07 ? `rgba(150,84,44,${.3 + R() * .3})` : j < .11 ? 'rgba(226,240,226,.55)' : j < .2 ? `rgba(255,255,255,${.1 + R() * .14})` : `rgba(0,0,0,${R() * .16})`; c.fillRect(x, y, w, 128);
    c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x, y + 124, w, 4); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x, y, w, 2); c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(x, y, 2, 128); }
  vuelta(R => { for (let k = 0; k < 70; k++) { const x = ((R() * 64) | 0) * 16 + 6, y = B + R() * B, l = 30 + R() * 110, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(40,36,30,0)'); g.addColorStop(.3, `rgba(40,36,30,${.07 + R() * .13})`); g.addColorStop(1, 'rgba(40,36,30,0)'); c.fillStyle = g; c.fillRect(x, y, 5, l); }
    for (let k = 0; k < 26; k++) { const x = R() * S, y = B + R() * B, r = 16 + R() * 40, g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, `rgba(${R() < .5 ? '46,56,40' : '120,76,44'},${.14 + R() * .2})`); g.addColorStop(1, 'rgba(46,56,40,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } }, B, 523);
  /* 2 plancha de concreto: manchas de humedad, juntas, parches de impermeabilizante */
  c.fillStyle = '#e9e7e2'; c.fillRect(0, 2 * B, S, B);
  for (let k = 0; k < 2600; k++) { c.fillStyle = R() < .5 ? 'rgba(80,76,70,.1)' : 'rgba(255,255,255,.2)'; const s = 2 + R() * 7; c.fillRect(R() * S, 2 * B + R() * B, s, s); }
  for (let k = 0; k < 30; k++) { const x = R() * S, y = 2 * B + R() * B, r = 16 + R() * 50, g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, `rgba(${R() < .3 ? '40,60,40' : '50,48,44'},${.12 + R() * .2})`); g.addColorStop(1, 'rgba(50,48,44,0)'); c.fillStyle = g; c.fillRect(x - r, Math.max(2 * B, y - r), 2 * r, Math.min(2 * r, 3 * B - Math.max(2 * B, y - r))); }
  c.fillStyle = 'rgba(0,0,0,.14)'; for (let x = 0; x < S; x += 128) c.fillRect(x, 2 * B, 2, B); for (let k = 0; k < 6; k++) { c.fillStyle = `rgba(${R() < .5 ? '120,40,36' : '40,44,50'},.3)`; c.fillRect(R() * S, 2 * B + 20 + R() * (B - 90), 50 + R() * 90, 30 + R() * 40); }
  /* 3 lámina industrial de junta alzada (el atlas cubre 14 m: una junta cada 44 cm; la fila, 4 m), con chorreras y alguna claraboya */
  c.fillStyle = '#f0f0f0'; c.fillRect(0, 3 * B, S, B); for (let x = 0; x < S; x += 32) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, 3 * B, 3, B); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 3, 3 * B, 3, B); if (R() < .3) { c.fillStyle = `rgba(0,0,0,${.04 + R() * .08})`; c.fillRect(x, 3 * B, 32, B); } }
  vuelta(R => { for (let k = 0; k < 30; k++) { const x = R() * S, y = 3 * B + R() * B, l = 40 + R() * 120, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(60,50,40,0)'); g.addColorStop(.4, `rgba(60,50,40,${.08 + R() * .12})`); g.addColorStop(1, 'rgba(60,50,40,0)'); c.fillStyle = g; c.fillRect(x, y, 8 + R() * 22, l); } }, 3 * B, 787);
  for (let x = 224; x < S; x += 352) { c.fillStyle = 'rgba(210,235,245,.75)'; c.fillRect(x + 6, 3 * B + 48, 52, B - 96); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
