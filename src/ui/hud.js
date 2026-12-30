/* Tablero del maquinista: velocidad, pendiente, próxima estación, lugar, minimapa, perfil de la línea y nombres sobre el paisaje. */
import * as THREE from 'three';
import { $, clamp, fmt, TAU } from '../util.js';
import { W, M, RSZ, gz } from '../world.js';
import { T, at, tunAt, gap } from '../track.js';
import { S, LEN } from '../sim.js';

export const short = n => n.replace(' de Cabal', '');
const P = {}, Pt = {};
let mini, mctx, mbg, mk = 1, mox = 0, moy = 0, prof, pctx, pbg;
const MS = 176, MX = x => (x - mox) * mk, MY = y => MS - (y - moy) * mk;

/* por dónde va el tren: un túnel, un cruce con nombre, o el barrio o pueblo más cercano */
function whereNow() {
  const i = S.s / 10;
  if (tunAt(S.s)) return ['Túnel', ''];
  for (const c of M.cross || []) { const di = (i - c[0]) * S.dir; if (di > -9 && di < 24) return [c[1], c[2] === 2 ? 'cruzando' : c[2] === 1 ? 'junto a la vía' : 'cruce']; }
  at(S.s, P); let bn = null, bd = 1400, cn = null, cd = 1e9;
  for (const l of M.labels) { if (l[3] > 1) continue; const d = Math.hypot(l[1] - P.x, l[2] - P.y); if (l[3] === 0) { if (d < cd) { cd = d; cn = l; } } else if (d < bd) { bd = d; bn = l; } }
  return bn ? [bn[0], cn && cd < 9000 ? short(cn[0]) : ''] : cn ? [short(cn[0]), cd > 2500 ? 'a ' + (cd / 1000).toFixed(1).replace('.', ',') + ' km' : ''] : ['', ''];
}
/* lo mismo para la cámara suelta del modo libre: la calle con nombre más cercana, o el barrio, o la ciudad */
export function whereAt(x, y) {
  let bn = null, bd = 1400, cn = null, cd = 1e9, sn = null, sd = 70;
  for (const l of M.labels) { const d = Math.hypot(l[1] - x, l[2] - y); if (l[3] === 0) { if (d < cd) { cd = d; cn = l; } } else if (l[3] === 1) { if (d < bd) { bd = d; bn = l; } } else if (l[3] === 4 && d < sd) { sd = d; sn = l; } }
  return sn ? [sn[0], bn ? bn[0] : cn && cd < 9000 ? short(cn[0]) : ''] : bn ? [bn[0], cn && cd < 9000 ? short(cn[0]) : ''] : cn ? [short(cn[0]), cd > 2500 ? 'a ' + (cd / 1000).toFixed(1).replace('.', ',') + ' km' : ''] : ['', ''];
}
/* libre: la cámara del modo libre ({ x, y, z, v, pie }) o nada; con ella el velocímetro, la altitud y el lugar son los suyos, no los del tren */
export function updateHud(warp, libre) {
  const V = Math.abs(libre ? libre.v : S.v) * 3.6;
  $('#spd').textContent = Math.round(V); $('#lim').textContent = libre ? '–' : Math.round(S.lim || 0); $('#lim').classList.toggle('over', !libre && !!S.over);
  const g = (S.grade || 0) * 1000, up = g > 1.5, dn = g < -1.5;
  $('#grade').innerHTML = (up ? '↗ ' : dn ? '↘ ' : '→ ') + Math.abs(g).toFixed(0) + '<small> ‰ ' + (up ? 'subiendo' : dn ? 'bajando' : 'a nivel') + '</small>';
  $('#incl').style.transform = 'rotate(' + clamp(-g * .5, -30, 30) + 'deg)';
  $('#alt').innerHTML = fmt(libre ? libre.z : S.z) + '<small> m s. n. m.</small>';
  const nx = S.next; $('#next').innerHTML = S.atStation ? short(S.atStation.n) + '<small> en el andén</small>' : nx ? short(nx.st.n) + '<small> a ' + (nx.d > 950 ? (nx.d / 1000).toFixed(1).replace('.', ',') + ' km' : fmt(Math.max(0, nx.d)) + ' m') + '</small>' : 'Fin de la línea';
  $('#km').innerHTML = (S.s / 1000).toFixed(2).replace('.', ',') + '<small> de ' + (T.len / 1000).toFixed(1).replace('.', ',') + ' km</small>';
  $('#pwr').style.height = Math.round((S.thr || 0) * 100) + '%'; $('#brk').style.height = Math.round((S.emer ? 1 : S.brk || 0) * 100) + '%';
  $('#mode').textContent = libre ? (libre.pie ? 'Modo libre · a pie' : 'Modo libre · volando') : (S.auto ? 'Piloto automático' : S.over ? 'Exceso de velocidad: frenando' : 'Conduces tú') + (warp > 1 ? ' · ×' + warp : '');
  $('#mode').classList.toggle('warn', !libre && !S.auto && !!S.over); $('#btnAuto').setAttribute('aria-pressed', S.auto);
  const wn = libre ? whereAt(libre.x, libre.y) : whereNow(); $('#place').innerHTML = (wn[0] || '—') + (wn[1] ? '<small> ' + wn[1] + '</small>' : '');
  const st = S.atStation; $('#banner').hidden = !st; if (st) { $('#bnName').textContent = st.n; $('#bnSub').textContent = st.sub + ' · ' + fmt(st.z) + ' m'; }
  $('#dirTxt').textContent = 'hacia ' + short(T.ST[S.dir > 0 ? T.ST.length - 1 : 0].n);
}
export function initMaps() {
  mini = $('#mini'); mctx = mini.getContext('2d'); prof = $('#prof'); pctx = prof.getContext('2d'); mini.width = mini.height = MS * 2;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < T.n; i += 4) { x0 = Math.min(x0, T.X[i]); x1 = Math.max(x1, T.X[i]); y0 = Math.min(y0, T.Y[i]); y1 = Math.max(y1, T.Y[i]); }
  const sp = Math.max(x1 - x0, y1 - y0) + 1400; mk = MS / sp; mox = (x0 + x1) / 2 - sp / 2; moy = (y0 + y1) / 2 - sp / 2;
  mbg = document.createElement('canvas'); mbg.width = mbg.height = MS * 2; const c = mbg.getContext('2d'); c.scale(2, 2);
  c.fillStyle = 'rgba(10,18,16,.84)'; c.fillRect(0, 0, MS, MS);
  const pass = (cls, style, w) => { c.beginPath(); for (const R of W.cellR) { if (!R) continue; for (let o = 0; o < R.length; o += RSZ) if (R[o + 6] === cls) { c.moveTo(MX(R[o]), MY(R[o + 1])); c.lineTo(MX(R[o + 3]), MY(R[o + 4])); } } c.strokeStyle = style; c.lineWidth = w; c.stroke(); };
  pass(1, 'rgba(255,255,255,.10)', .5); pass(0, 'rgba(255,255,255,.26)', .8); pass(3, 'rgba(96,160,220,.9)', 1.3);
  c.beginPath(); for (let i = 0; i < T.n; i += 2) { if (i) c.lineTo(MX(T.X[i]), MY(T.Y[i])); else c.moveTo(MX(T.X[i]), MY(T.Y[i])); } c.strokeStyle = '#0a1210'; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#ff4d6d'; c.lineWidth = 2; c.stroke();
  c.font = '700 9px "Barlow Condensed","Arial Narrow",sans-serif'; c.textBaseline = 'middle';
  T.ST.forEach((s, q) => { const x = MX(T.X[s.i]), y = MY(T.Y[s.i]), right = x > MS * .6; c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fillStyle = '#fbf7ea'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = '#0a1210'; c.stroke(); c.textAlign = right ? 'right' : 'left'; c.lineWidth = 2.4; c.strokeStyle = 'rgba(10,18,16,.9)'; const t = short(s.n).toUpperCase(), tx = x + (right ? -6 : 6), ty = y + (q === 0 ? 8 : 0); c.strokeText(t, tx, ty); c.fillStyle = '#fbf7ea'; c.fillText(t, tx, ty); });
  buildProf(); new ResizeObserver(buildProf).observe(prof);
  prof.setAttribute('aria-label', 'Perfil de altitud de la línea: ' + T.ST.map(s => short(s.n) + ' a ' + fmt(s.z) + ' metros').join(', '));
}
function buildProf() {
  const r = prof.getBoundingClientRect(); if (r.width < 10) return; const w = Math.round(r.width), h = Math.round(r.height), d = Math.min(window.devicePixelRatio || 1, 2); prof.width = w * d; prof.height = h * d; prof._w = w; prof._h = h; prof._d = d;
  pbg = document.createElement('canvas'); pbg.width = w * d; pbg.height = h * d; const c = pbg.getContext('2d'); c.scale(d, d);
  let lo = 1e9, hi = -1e9; for (let i = 0; i < T.n; i++) { lo = Math.min(lo, T.Z[i]); hi = Math.max(hi, T.Z[i]); }
  const pz0 = lo - 60, pz1 = hi + 90, X = i => 6 + (w - 12) * i / (T.n - 1), Y = z => h - 4 - (h - 20) * (z - pz0) / (pz1 - pz0);
  c.beginPath(); c.moveTo(X(0), h); for (let i = 0; i < T.n; i += 2) c.lineTo(X(i), Y(T.Z[i] - Math.max(0, gap(i)))); c.lineTo(X(T.n - 1), h); c.fillStyle = 'rgba(226,178,60,.2)'; c.fill();
  c.beginPath(); for (let i = 0; i < T.n; i += 2) { const y = Y(T.Z[i]); if (i) c.lineTo(X(i), y); else c.moveTo(X(i), y); } c.strokeStyle = '#f6f1e2'; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke();
  for (const t of T.TUNS) { c.strokeStyle = '#e2b23c'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(X(t[0]), Y(T.Z[t[0]])); c.lineTo(X(t[1]), Y(T.Z[t[1]])); c.stroke(); }
  c.font = '700 10.5px "Barlow Condensed","Arial Narrow",sans-serif'; c.textBaseline = 'alphabetic'; const nS = T.ST.length; let lastR = -1e9;
  T.ST.forEach((s, q) => { const x = X(s.i), y = Y(s.z); c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fillStyle = '#14221d'; c.fill(); c.strokeStyle = '#ff5574'; c.lineWidth = 1.6; c.stroke(); const t = short(s.n), tw = c.measureText(t).width, x0 = clamp(x - tw / 2, 2, w - tw - 2); if (x0 < lastR + 5) return; c.fillStyle = '#b8c2b8'; c.fillText(t, x0, Math.max(10, y - 7)); lastR = x0 + tw; });
  prof._X = X; prof._Y = Y; drawProf();
}
function drawProf() {
  if (!pbg || !prof._w) return; const c = pctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, prof.width, prof.height); c.drawImage(pbg, 0, 0); c.setTransform(prof._d, 0, 0, prof._d, 0, 0);
  const a = prof._X((S.s - S.dir * LEN) / 10), b = prof._X(S.s / 10), y = prof._Y(S.z);
  c.strokeStyle = '#e8334a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(a, prof._Y(at(S.s - S.dir * LEN, Pt).z)); c.lineTo(b, y); c.stroke(); c.fillStyle = '#e8334a'; c.beginPath(); c.arc(b, y, 3.6, 0, TAU); c.fill();
}
export function drawMaps(cam, libre) {
  const c = mctx; c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, MS, MS); c.drawImage(mbg, 0, 0, MS, MS);
  at(S.s - S.dir * LEN, Pt); at(S.s, P);
  c.strokeStyle = '#fff'; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(MX(Pt.x), MY(Pt.y)); c.lineTo(MX(P.x), MY(P.y)); c.stroke();
  const x = MX(cam.x), y = MY(cam.y), a = cam.yaw; c.fillStyle = 'rgba(255,217,138,.3)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 26, a - Math.PI / 2 - .5, a - Math.PI / 2 + .5); c.fill();
  c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(MX(P.x), MY(P.y), 2.6, 0, TAU); c.fill();
  if (libre) { c.fillStyle = '#7fd4ff'; c.strokeStyle = '#0a1210'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); c.stroke(); }   /* la cámara suelta */
  drawProf();
}
/* el punto del mapa (en metros) que se ha tocado en el minimapa */
export function miniClick(e) { const r = mini.getBoundingClientRect(); return [mox + clamp((e.clientX - r.left) / r.width, 0, 1) * MS / mk, moy + (1 - clamp((e.clientY - r.top) / r.height, 0, 1)) * MS / mk]; }
export function profClick(e) { const r = prof.getBoundingClientRect(); return clamp((e.clientX - r.left - 6) / (r.width - 12), 0, 1); }

/* nombres sobre el paisaje: 0 ciudad · 1 barrio o vereda · 2 lugar · 3 cumbre · 4 calle · 5 río */
const LK = [{ r: 16000, up: 150, fs: 17, w: '700 ', col: '#fbf7ea' }, { r: 1700, up: 46, fs: 13, w: '700 ', col: '#fbf7ea' }, { r: 820, up: 34, fs: 12, w: '600 ', col: '#ffd98a' }, { r: 95000, up: 70, fs: 12, w: '600 ', col: '#eef4ff' }, { r: 400, up: 9, fs: 11.5, w: '600 ', col: '#ffffff' }, { r: 900, up: 8, fs: 12, w: 'italic 600 ', col: '#b4dcff' }];
const v = new THREE.Vector3();
export function drawLabels(ctx, cam3, cam, Wd, Hd, peaksOk, pie) {   /* pie: a pie por la calle solo se rotulan los sitios y las calles de al lado */
  const boxes = []; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  const hidden = l => { const dx = l[1] - cam.x, dy = l[2] - cam.y, dz = l[4] - cam.z, D = Math.hypot(dx, dy); for (let q = 1; q <= 18; q++) { const t = q * 700 / D; if (t > .96) break; if (gz(cam.x + dx * t, cam.y + dy * t) > cam.z + dz * t + 25) return true; } return false; };
  const alto = cam.z - gz(cam.x, cam.y), hf = clamp(alto / 45, .32, 1);   /* a ras de calle los rótulos lejanos se amontonan tras los edificios */
  for (const l of M.labels) {
    const k = l[3], K = LK[k]; if (pie && k !== 2 && k !== 4) continue; const d = Math.hypot(l[1] - cam.x, l[2] - cam.y); if (d > K.r * (k === 0 || k === 3 ? 1 : hf) || (k === 3 && (d < 2500 || !peaksOk || alto < 7 || hidden(l)))) continue;
    v.set(l[1], (k === 3 ? l[4] : gz(l[1], l[2])) + K.up, -l[2]).project(cam3); if (v.z > 1 || v.z < -1) continue; const x = (v.x * .5 + .5) * Wd, y = (-v.y * .5 + .5) * Hd; if (x < 40 || x > Wd - 40 || y < 60 || y > Hd - 40) continue;
    ctx.font = K.w + K.fs + 'px "Barlow Condensed","Arial Narrow",sans-serif'; const t = k === 0 ? l[0].toUpperCase() : k === 3 ? '▲ ' + l[0] + ' · ' + fmt(l[4]) + ' m' : l[0], w = ctx.measureText(t).width / 2 + 5;
    if (x - w < 4 || x + w > Wd - 4) continue; if (boxes.some(b => Math.abs(b[0] - x) < b[2] + w && Math.abs(b[1] - y) < 15)) continue; boxes.push([x, y, w]);
    ctx.globalAlpha = k === 0 || k === 3 ? 1 : clamp(1.6 - d / (K.r * .7), 0, 1);
    if (k === 4) { ctx.fillStyle = 'rgba(18,78,56,.9)'; ctx.fillRect(x - w, y - 8.5, w * 2, 17); ctx.fillStyle = K.col; ctx.fillText(t, x, y + .5); continue; }
    ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(8,14,24,.82)'; ctx.strokeText(t, x, y); ctx.fillStyle = K.col; ctx.fillText(t, x, y);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
}
