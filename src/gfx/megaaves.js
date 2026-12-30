/* Las aves de las cabinas del Megacable. De las cuatro caras de la cabina, la alta que no tiene puertas lleva un vinilo que cubre todo el vidrio: un ave grande de la
   región sobre follaje desenfocado, su nombre abajo en dos renglones y el logotipo en la esquina. En las caras anchas, el logotipo arriba y el número de la cabina abajo;
   por dentro, una placa en español e inglés. Las seis primeras especies se leen en fotos de las cabinas; las otras seis las nombra la prensa (El Tiempo, El Espectador, Semana).
   Los vinilos reales son fotografías de Juan Carlos Noreña Tobón; estos están pintados en un lienzo, sin copiar ninguna.
   n, nombre; c, científico; e, inglés; r, los dos renglones del rótulo con su color; f, los verdes del fondo. */
import * as THREE from 'three';

const RO = '#ee3524', BL = '#ffffff', AM = '#ffd21f', OSC = ['#0c2413', '#17401f', '#2c5a26', '#081a10'], CLA = ['#3d5a16', '#8a9a22', '#c9c23a', '#5a7a1c'], MED = ['#1c4a24', '#3f7a2c', '#86a83a', '#123018'];
export const AVES = [
  { n: 'Gallito de roca', c: 'Rupicola peruvianus', e: 'Andean Cock-of-the-rock', art: 'el', r: [['GALLITO', RO], ['DE ROCA', BL]], f: CLA },
  { n: 'Carpintero habado', c: 'Melanerpes rubricapillus', e: 'Red-crowned Woodpecker', art: 'el', r: [['CARPINTERO', RO], ['HABADO', BL]], f: OSC, tronco: true },
  { n: 'Pava caucana', c: 'Penelope perspicax', e: 'Cauca Guan', art: 'la', r: [['PAVA', BL], ['CAUCANA', RO]], f: CLA },
  { n: 'Dacnis turquesa', c: 'Dacnis hartlaubi', e: 'Turquoise Dacnis', art: 'el', r: [['DACNIS', BL], ['TURQUESA', AM]], f: OSC },
  { n: 'Tángara multicolor', c: 'Chlorochrysa nitidissima', e: 'Multicolored Tanager', art: 'la', r: [['TÁNGARA', AM], ['MULTICOLOR', AM]], f: MED },
  { n: 'Torito cabecirrojo', c: 'Eubucco bourcierii', e: 'Red-headed Barbet', art: 'el', r: [['TORITO', BL], ['CABECIRROJO', BL]], f: ['#2a4a1e', '#7a2c22', '#b4483a', '#1a3216'] },
  { n: 'Barranquero', c: 'Momotus aequatorialis', e: 'Andean Motmot', art: 'el', r: [['BARRANQUERO', BL], ['ANDINO', AM]], f: MED },
  { n: 'Azulejo real', c: 'Buthraupis montana', e: 'Hooded Mountain-Tanager', art: 'el', r: [['AZULEJO', BL], ['REAL', AM]], f: MED },
  { n: 'Bangsia de Tatamá', c: 'Bangsia aureocincta', e: 'Gold-ringed Tanager', art: 'la', r: [['BANGSIA', AM], ['DE TATAMÁ', BL]], f: OSC },
  { n: 'Toche enjalmado', c: 'Ramphocelus flammigerus', e: 'Flame-rumped Tanager', art: 'el', r: [['TOCHE', RO], ['ENJALMADO', BL]], f: CLA },
  { n: 'Barbudito paramuno', c: 'Oxypogon stuebelii', e: 'Buffy Helmetcrest', art: 'el', r: [['BARBUDITO', BL], ['PARAMUNO', AM]], f: ['#4a5a3a', '#8a8f5a', '#b9b27a', '#2f3f2a'] },
  { n: 'Lorito de Fuertes', c: 'Hapalopsittaca fuertesi', e: 'Indigo-winged Parrot', art: 'el', r: [['LORITO', AM], ['DE FUERTES', BL]], f: ['#20342c', '#3f5a48', '#8a9a6a', '#12241c'] }];

/* ───────── pincel ───────── */
const semilla = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const camino = (c, L) => { c.beginPath(); c.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 6) c.bezierCurveTo(L[i], L[i + 1], L[i + 2], L[i + 3], L[i + 4], L[i + 5]); c.closePath(); };
const mancha = (c, x, y, rx, ry, g, col) => { c.beginPath(); c.ellipse(x, y, rx, ry, g, 0, 7); c.fillStyle = col; c.fill(); };
/* plumas: trazos cortos y curvos sobre lo ya pintado, claros y oscuros, en la dirección del cuerpo */
function plumas(c, R, x0, y0, x1, y1, n, ang, l, f = .13) { for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * R(), y = y0 + (y1 - y0) * R(), a = ang + (R() - .5) * .6, m = l * (.6 + R() * .8); c.strokeStyle = R() < .5 ? `rgba(255,255,240,${f})` : `rgba(0,0,10,${f * 1.15})`; c.lineWidth = 1 + R() * 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * m * .5 + 2, y + Math.sin(a) * m * .5 - 3, x + Math.cos(a) * m, y + Math.sin(a) * m); c.stroke(); } }
const CUERPO = [126, 168, 130, 108, 205, 88, 238, 142, 282, 182, 372, 252, 388, 332, 400, 382, 376, 398, 344, 394, 262, 402, 168, 372, 148, 288, 136, 244, 142, 214, 126, 168];
const GORDO = [126, 168, 130, 108, 205, 92, 232, 146, 292, 166, 402, 226, 414, 318, 418, 394, 350, 424, 288, 420, 200, 418, 132, 366, 126, 286, 124, 236, 138, 212, 126, 168];
const ALA = [214, 226, 262, 186, 352, 268, 412, 404, 340, 392, 246, 356, 214, 226];

function posado(c, o, R) {
  const B = o.gordo ? GORDO : CUERPO;
  /* cola: tres plumas largas */
  { const [x, y] = o.cola || [448, 486]; for (const [d, k] of [[16, .8], [0, 1], [-15, .9]]) { c.beginPath(); c.moveTo(338, 356); c.lineTo(390, 330); c.lineTo(x + d * .9 + 10, y - d * .5 - 6); c.lineTo(x + d * .9 - 16, y - d * .5 + 6); c.closePath(); c.fillStyle = o.cc || o.ala; c.globalAlpha = k; c.fill(); c.globalAlpha = 1; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.stroke(); } }
  /* patas */
  c.strokeStyle = o.patas || '#3b3430'; c.lineCap = 'round'; c.lineWidth = 8; for (const x of [240, 282]) { c.beginPath(); c.moveTo(x + 8, 380); c.lineTo(x, 424); c.stroke(); c.lineWidth = 6; for (const d of [-16, -4, 9]) { c.beginPath(); c.moveTo(x, 422); c.lineTo(x + d, 436); c.stroke(); } c.lineWidth = 8; }
  if (o.antes) o.antes(c, R);
  /* cuerpo, con la barriga y el pecho encima */
  c.save(); camino(c, B); c.fillStyle = o.lomo; c.fill(); c.clip();
  if (o.vientre) { const g = c.createLinearGradient(150, 300, 330, 260); g.addColorStop(0, o.vientre); g.addColorStop(.75, o.vientre); g.addColorStop(1, o.lomo); c.beginPath(); c.moveTo(90, o.pecho || 215); c.bezierCurveTo(190, (o.pecho || 215) - 6, 214, 262, 240, 320); c.bezierCurveTo(280, 372, 340, 380, 400, 392); c.lineTo(400, 460); c.lineTo(90, 460); c.fillStyle = g; c.fill(); }
  if (o.dentro) o.dentro(c, R);
  plumas(c, R, 130, 100, 400, 400, 520, .95, 22);
  { const g = c.createLinearGradient(180, 90, 300, 420); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,20,.34)'); c.fillStyle = g; c.fillRect(80, 60, 360, 380); } c.restore();
  /* ala plegada, con coberteras y remeras */
  c.save(); camino(c, ALA); c.fillStyle = o.ala; c.fill(); c.clip(); if (o.enAla) o.enAla(c, R); for (let k = 0; k < 8; k++) { c.strokeStyle = o.filo || 'rgba(255,255,255,.28)'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(236 + k * 9, 252 + k * 15); c.quadraticCurveTo(312 + k * 5, 276 + k * 12, 404 + k, 398 + k * 2); c.stroke(); } plumas(c, R, 210, 200, 330, 330, 90, .8, 20, .16); c.restore();
  camino(c, ALA); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2.5; c.stroke();
  /* pico y ojo */
  if (o.pico !== null) { const p = o.pico || '#2a2a2c', q = o.lpico || 44; c.beginPath(); c.moveTo(134, 146); c.quadraticCurveTo(134 - q * .6, 148, 130 - q, 174); c.quadraticCurveTo(134 - q * .4, 184, 134, 184); c.closePath(); c.fillStyle = p; c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(136, 168); c.lineTo(132 - q, 173); c.stroke(); if (o.punta) { c.beginPath(); c.moveTo(150 - q, 156); c.lineTo(130 - q, 174); c.lineTo(152 - q, 178); c.fillStyle = o.punta; c.fill(); } }
  if (o.despues) o.despues(c, R);
  const [ex, ey] = o.en || [172, 150]; mancha(c, ex, ey, 12.5, 12.5, 0, o.ojo || '#3a2418'); mancha(c, ex, ey, 7.5, 7.5, 0, '#08080a'); mancha(c, ex - 3, ey - 4, 3, 3, 0, '#fff');
}
const DIBUJO = [
  /* gallito de roca: naranja encendido, cresta en disco que tapa el pico, alas negras con parche gris perla */
  (c, R) => posado(c, { lomo: '#f0461a', vientre: '#fa6a22', ala: '#17171a', cc: '#141416', pico: null, ojo: '#ffd23c', en: [178, 156], patas: '#e79a1f', enAla: c => { c.beginPath(); c.moveTo(222, 214); c.lineTo(330, 250); c.lineTo(350, 316); c.lineTo(250, 292); c.closePath(); c.fillStyle = '#b9bec4'; c.fill(); },
    despues: c => { const g = c.createRadialGradient(150, 116, 8, 150, 124, 78); g.addColorStop(0, '#ff8a3a'); g.addColorStop(1, '#ec3f16'); c.beginPath(); c.moveTo(214, 124); c.bezierCurveTo(212, 56, 128, 38, 96, 92); c.bezierCurveTo(74, 132, 92, 176, 122, 184); c.bezierCurveTo(150, 172, 160, 132, 214, 124); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(120,20,0,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(206, 108); c.bezierCurveTo(176, 62, 122, 70, 106, 108); c.bezierCurveTo(98, 134, 104, 160, 118, 174); c.stroke(); } }, R),
  /* carpintero habado: gris beige, corona y nuca rojas, espalda y alas barradas de blanco y negro */
  (c, R) => posado(c, { lomo: '#b3a78f', vientre: '#cdbfa2', ala: '#17161a', cc: '#1b1a1e', cola: [430, 470], filo: 'rgba(0,0,0,0)', pico: '#34343a', lpico: 62, patas: '#6a675f', dentro: c => { c.beginPath(); c.moveTo(150, 60); c.lineTo(260, 60); c.bezierCurveTo(290, 130, 270, 170, 250, 190); c.bezierCurveTo(236, 150, 200, 122, 152, 124); c.fillStyle = '#d3281c'; c.fill(); mancha(c, 140, 136, 20, 14, -.3, '#e6d9a8'); mancha(c, 320, 396, 60, 22, .2, '#d8604a'); c.strokeStyle = '#17161a'; c.lineWidth = 10; for (let k = 0; k < 9; k++) { c.beginPath(); c.moveTo(252 + k * 16, 170 + k * 18); c.lineTo(300 + k * 16, 150 + k * 18); c.stroke(); } }, enAla: c => { c.strokeStyle = '#ece6d6'; c.lineWidth = 8; for (let k = 0; k < 13; k++) { c.beginPath(); c.moveTo(196 + k * 15, 246 + k * 14); c.quadraticCurveTo(250 + k * 14, 232 + k * 12, 300 + k * 13, 196 + k * 14); c.stroke(); } } }, R),
  /* pava caucana: parda oscura, pecho escamado de blanco, garganta roja desnuda y cola castaña */
  (c, R) => posado(c, { gordo: true, lomo: '#4a4038', vientre: '#5a4c42', pecho: 190, ala: '#6a3b22', cc: '#7a3f20', cola: [486, 500], filo: 'rgba(220,150,100,.3)', pico: '#3a3a40', lpico: 34, ojo: '#b8322a', patas: '#b5483c', dentro: (c, R) => { for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) { const X = 128 + x * 17 + (y % 2) * 8, Y = 200 + y * 17; c.strokeStyle = `rgba(232,226,212,${.75 - y * .045})`; c.lineWidth = 3; c.beginPath(); c.arc(X, Y, 8, .3, 2.8); c.stroke(); } mancha(c, 166, 150, 34, 24, 0, '#5d6a78'); }, despues: c => { c.beginPath(); c.moveTo(134, 184); c.bezierCurveTo(122, 220, 134, 256, 156, 262); c.bezierCurveTo(182, 246, 190, 208, 180, 184); c.closePath(); c.fillStyle = '#d42c1e'; c.fill(); c.strokeStyle = 'rgba(90,0,0,.5)'; c.lineWidth = 3; c.stroke(); } }, R),
  /* dacnis turquesa: turquesa vivo, antifaz, lomo y alas negras, ojo amarillo */
  (c, R) => posado(c, { lomo: '#1fb0cf', vientre: '#2bc3dc', ala: '#101216', cc: '#101216', filo: 'rgba(60,190,215,.5)', ojo: '#ffdc2e', lpico: 36, dentro: c => { c.beginPath(); c.moveTo(110, 146); c.bezierCurveTo(170, 126, 226, 140, 262, 176); c.bezierCurveTo(330, 210, 380, 270, 400, 330); c.lineTo(330, 300); c.bezierCurveTo(270, 220, 210, 190, 112, 182); c.fillStyle = '#0f1115'; c.fill(); } }, R),
  /* tángara multicolor: cabeza amarilla, parche negro y castaño en la mejilla, manto verde y vientre azul brillante */
  (c, R) => posado(c, { lomo: '#2fa04a', vientre: '#1f9fd8', pecho: 232, ala: '#2f9a3c', cc: '#1f7f4a', filo: 'rgba(170,240,120,.5)', lpico: 32, dentro: c => { c.beginPath(); c.moveTo(80, 60); c.lineTo(240, 60); c.bezierCurveTo(262, 130, 236, 200, 186, 226); c.lineTo(90, 226); c.fillStyle = '#f8c812'; c.fill(); mancha(c, 226, 208, 27, 21, .6, '#15140f'); mancha(c, 240, 224, 15, 9, .6, '#a8481a'); mancha(c, 300, 214, 44, 26, .8, '#e8d62a'); mancha(c, 200, 320, 50, 70, -.4, 'rgba(20,70,190,.45)'); } }, R),
  /* torito cabecirrojo: cabeza y garganta rojas, pecho naranja, espalda verde, vientre amarillo rayado y pico amarillo grueso */
  (c, R) => posado(c, { lomo: '#4c8a2c', vientre: '#d9cf5a', pecho: 250, ala: '#3f7d2a', cc: '#3a7030', filo: 'rgba(200,235,120,.4)', pico: '#e2c93a', lpico: 40, ojo: '#a02818', patas: '#6a7a4a', dentro: (c, R) => { const g = c.createLinearGradient(170, 180, 200, 330); g.addColorStop(0, '#e02a18'); g.addColorStop(.5, '#f07a1c'); g.addColorStop(1, '#e8c23a00'); c.fillStyle = g; c.beginPath(); c.moveTo(80, 60); c.lineTo(236, 60); c.bezierCurveTo(262, 150, 226, 200, 226, 330); c.lineTo(90, 330); c.fill(); c.strokeStyle = 'rgba(60,100,30,.6)'; c.lineWidth = 5; for (let k = 0; k < 12; k++) { const x = 190 + R() * 120, y = 330 + R() * 50; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 12, y + 26); c.stroke(); } c.strokeStyle = '#a9c8d8'; c.lineWidth = 9; c.beginPath(); c.moveTo(250, 100); c.quadraticCurveTo(268, 160, 240, 206); c.stroke(); } }, R),
  /* barranquero: verde oliva, corona turquesa, antifaz negro, ojo rojo y las dos raquetas azules de la cola */
  (c, R) => posado(c, { lomo: '#3f8f4a', vientre: '#8f9a3e', ala: '#2f8d6a', cc: '#1f7f98', cola: [440, 452], filo: 'rgba(120,230,220,.4)', ojo: '#d8321c', lpico: 58, antes: c => { c.strokeStyle = '#176a86'; c.lineWidth = 5; for (const [x, y] of [[462, 482], [488, 462]]) { c.beginPath(); c.moveTo(420, 420); c.lineTo(x, y); c.stroke(); mancha(c, x + 4, y + 6, 13, 22, -.7, '#1d9cc4'); } }, dentro: c => { mancha(c, 186, 112, 58, 26, .15, '#28b4d6'); mancha(c, 190, 104, 32, 12, .15, '#121417'); c.beginPath(); c.moveTo(120, 150); c.quadraticCurveTo(176, 122, 236, 170); c.quadraticCurveTo(180, 188, 122, 174); c.fillStyle = '#101214'; c.fill(); mancha(c, 176, 262, 9, 15, .2, '#101214'); } }, R),
  /* azulejo real: capucha negra, lomo azul cobalto, vientre amarillo, ojo rojo */
  (c, R) => posado(c, { lomo: '#1f58c8', vientre: '#f6c416', pecho: 226, ala: '#1a49ad', cc: '#143a8e', filo: 'rgba(130,180,255,.5)', ojo: '#d7231b', dentro: c => { c.beginPath(); c.moveTo(80, 60); c.lineTo(228, 60); c.bezierCurveTo(252, 150, 218, 206, 184, 236); c.lineTo(90, 232); c.fillStyle = '#111215'; c.fill(); mancha(c, 344, 398, 42, 13, .1, '#141518'); } }, R),
  /* bangsia de Tatamá: aro dorado alrededor de la mejilla, pecho amarillo, lomo verde oliva, alas azuladas */
  (c, R) => posado(c, { lomo: '#4f7d2c', vientre: '#6f9434', ala: '#1f6f82', cc: '#1f6470', filo: 'rgba(110,210,220,.45)', patas: '#55504a', dentro: c => { mancha(c, 176, 262, 40, 66, -.35, '#f7c915'); mancha(c, 178, 150, 66, 62, 0, '#15180f'); c.strokeStyle = '#fbc70f'; c.lineWidth = 15; c.beginPath(); c.ellipse(186, 158, 40, 42, .1, -2.7, 2.5); c.stroke(); mancha(c, 182, 160, 30, 32, 0, '#24380f'); } }, R),
  /* toche enjalmado: negro terciopelo con la rabadilla escarlata y el pico azul plata de punta negra */
  (c, R) => posado(c, { lomo: '#131217', ala: '#17161c', cc: '#101014', filo: 'rgba(150,150,180,.28)', pico: '#a9c4d6', punta: '#22262b', ojo: '#5a1712', dentro: c => { const g = c.createRadialGradient(352, 288, 8, 352, 300, 104); g.addColorStop(0, '#ff5a1c'); g.addColorStop(.8, '#e62a12'); g.addColorStop(1, '#e62a1200'); c.fillStyle = g; c.fillRect(250, 180, 180, 230); }, despues: c => { c.save(); camino(c, CUERPO); c.clip(); c.beginPath(); c.moveTo(286, 188); c.bezierCurveTo(350, 214, 398, 290, 402, 372); c.lineTo(376, 344); c.bezierCurveTo(350, 280, 320, 236, 276, 212); c.fillStyle = '#f03a14'; c.fill(); c.restore(); } }, R),
  /* barbudito paramuno: colibrí de cresta alta blanca y negra, barba larga y pico corto */
  (c, R) => posado(c, { lomo: '#6d7140', vientre: '#b7a273', ala: '#4b4138', cc: '#7a5a2c', cola: [462, 494], lpico: 40, antes: c => { for (const [x, k] of [[150, '#f3efe2'], [172, '#17161a'], [196, '#f3efe2']]) { c.beginPath(); c.moveTo(x - 12, 118); c.quadraticCurveTo(x + 10, 60, x + 44, 18); c.quadraticCurveTo(x + 34, 70, x + 20, 122); c.fillStyle = k; c.fill(); } }, dentro: c => { mancha(c, 184, 156, 50, 46, 0, '#19181a'); c.strokeStyle = '#efe9d8'; c.lineWidth = 11; c.beginPath(); c.arc(184, 158, 50, -1.2, 1.9); c.stroke(); }, despues: c => { c.beginPath(); c.moveTo(132, 180); c.quadraticCurveTo(104, 236, 122, 306); c.quadraticCurveTo(160, 256, 176, 196); c.fillStyle = '#f5efdc'; c.fill(); c.beginPath(); c.moveTo(140, 186); c.quadraticCurveTo(124, 236, 126, 280); c.quadraticCurveTo(146, 238, 156, 192); c.fillStyle = '#c98a2a'; c.fill(); } }, R),
  /* lorito de Fuertes: verde, corona azul, frente amarilla con borde rojo, hombro rojo y remeras índigo */
  (c, R) => posado(c, { gordo: true, lomo: '#3f9a35', vientre: '#8fb53a', ala: '#2f8a34', cc: '#2b3f9c', cola: [452, 474], pico: null, ojo: '#f0d43a', en: [176, 150], patas: '#8d8074', dentro: c => { mancha(c, 190, 104, 54, 24, .25, '#3a63c4'); mancha(c, 136, 130, 24, 24, 0, '#efcf2d'); c.fillStyle = '#d5261e'; c.fillRect(120, 138, 20, 12); mancha(c, 196, 184, 30, 24, .3, '#7f9a3a'); }, enAla: c => { mancha(c, 232, 236, 38, 26, .7, '#d42a22'); c.beginPath(); c.moveTo(300, 330); c.lineTo(420, 410); c.lineTo(380, 300); c.fillStyle = '#2c3fa8'; c.fill(); }, despues: c => { c.beginPath(); c.moveTo(142, 140); c.bezierCurveTo(98, 128, 82, 176, 102, 208); c.bezierCurveTo(108, 188, 122, 184, 142, 188); c.fillStyle = '#c8c3b4'; c.fill(); c.strokeStyle = 'rgba(50,45,40,.7)'; c.lineWidth = 3; c.stroke(); mancha(c, 126, 194, 12, 9, .3, '#8e8778'); } }, R)];

/* ───────── lámina ───────── */
const VW = 576, VH = 512, PH = 208, COLS = 4, FIL = 3, CW = 110, ALTO = (VH + PH) * FIL + PH, ANCHO = VW * COLS, F = '"Barlow Condensed","Arial Narrow",sans-serif';
const lienzo = (w, h) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; };
function logo(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = 'butt'; c.lineJoin = 'miter'; for (const [q, d] of [['#d8281e', 0], ['#ffc81e', 34]]) { c.strokeStyle = q; c.lineWidth = 26; c.beginPath(); c.moveTo(34, 140 + d); c.lineTo(34, 60 + d); c.lineTo(92, 112 + d); c.lineTo(150, 60 + d); c.lineTo(150, 140 + d); c.stroke(); } c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '800 92px ' + F; c.fillText('MEGA', 186, 66, 310); c.fillText('CABLE', 186, 150, 310); c.restore(); }
function hoja(c, x, y, a, l, k0, k1) { c.save(); c.translate(x, y); c.rotate(a); const g = c.createLinearGradient(0, -l * .2, 0, l * .2); g.addColorStop(0, k0); g.addColorStop(1, k1); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .45, -l * .36, l, 0); c.quadraticCurveTo(l * .45, l * .36, 0, 0); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(225,245,190,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(l * .95, 0); c.stroke(); c.restore(); }
/* un vinilo: fondo de follaje fuera de foco (pintado en pequeño y ampliado), la rama o el tronco, el ave, y el rótulo abajo */
function vinilo(i) {
  const A = AVES[i], cv = lienzo(VW, VH), c = cv.getContext('2d'), R = semilla(1117 + i * 431); c.lineJoin = 'round'; c.imageSmoothingQuality = 'high';
  { const a = lienzo(72, 64), q = a.getContext('2d'); q.fillStyle = A.f[0]; q.fillRect(0, 0, 72, 64); for (let k = 0; k < 90; k++) { q.globalAlpha = .25 + R() * .45; mancha(q, R() * 72, R() * 64, 3 + R() * 9, 2 + R() * 6, R() * 3, A.f[R() * 4 | 0]); } q.globalAlpha = .3; for (let k = 0; k < 9; k++) mancha(q, R() * 72, R() * 40, 3 + R() * 3, 3 + R() * 3, 0, A.f[2]); const b = lienzo(24, 21), z = b.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(a, 0, 0, 24, 21); q.globalAlpha = .6; q.drawImage(b, 0, 0, 72, 64); c.drawImage(a, 0, 0, VW, VH); }
  c.save(); c.translate(66, -8); c.scale(.87, .87); if (A.tronco) { c.translate(256, 256); c.rotate(.5); c.translate(-256, -262); }
  c.lineCap = 'round';
  if (A.tronco) { const g = c.createLinearGradient(0, 420, 0, 520); g.addColorStop(0, '#8d7a62'); g.addColorStop(.5, '#5d4c3b'); g.addColorStop(1, '#2c231b'); c.fillStyle = g; c.fillRect(-260, 424, 1060, 88); for (let k = 0; k < 90; k++) { c.strokeStyle = R() < .5 ? 'rgba(20,14,8,.4)' : 'rgba(210,200,170,.25)'; c.lineWidth = 2 + R() * 3; const x = -260 + R() * 1000, y = 428 + R() * 78; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 30 + R() * 50, y + R() * 6 - 3); c.stroke(); } }
  else { for (const [q, w, d] of [['#3a2a1d', 24, 4], ['#6b503a', 17, 0], ['rgba(224,190,146,.5)', 5, -5]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(-120, 474 + d); c.bezierCurveTo(120, 420 + d, 300, 452 + d, 640, 408 + d); c.stroke(); }
    for (const [x, y, a, l] of [[20, 452, -2.3, 110], [70, 444, 2.2, 90], [470, 426, -.6, 110], [520, 424, 1, 90]]) hoja(c, x, y, a + R() * .4, l, '#6fbf4c', '#1f6a2c'); }
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 16; { const p = lienzo(512, 512), q = p.getContext('2d'); q.lineJoin = 'round'; DIBUJO[i](q, R); c.drawImage(p, 0, 0); } c.restore();
  /* luz de arriba y sombra abajo, para que el rótulo se lea */
  { let g = c.createLinearGradient(0, 0, VW * .4, VH); g.addColorStop(0, 'rgba(255,250,210,.2)'); g.addColorStop(.4, 'rgba(255,250,210,0)'); c.fillStyle = g; c.fillRect(0, 0, VW, VH); g = c.createLinearGradient(0, 345, 0, VH); g.addColorStop(0, 'rgba(0,12,4,0)'); g.addColorStop(.5, 'rgba(0,12,4,.6)'); g.addColorStop(1, 'rgba(0,12,4,.75)'); c.fillStyle = g; c.fillRect(0, 345, VW, VH - 345); }
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 6; c.font = '800 70px ' + F; c.fillStyle = A.r[0][1]; c.fillText(A.r[0][0], 88, 418, 384); c.font = '800 44px ' + F; c.fillStyle = A.r[1][1]; c.fillText(A.r[1][0], 90, 470, 236); c.shadowBlur = 0; logo(c, 352, 444, .24); return cv;
}
export function laminaAves() {
  const cv = lienzo(ANCHO, ALTO), c = cv.getContext('2d');
  AVES.forEach((a, i) => { const x = (i % COLS) * VW, y = (i / COLS | 0); c.drawImage(vinilo(i), x, y * VH); c.save(); c.translate(x, VH * FIL + y * PH); c.fillStyle = '#0f6b3c'; c.fillRect(4, 4, VW - 8, PH - 8); c.fillStyle = '#f4f3ea'; c.fillRect(12, 12, VW - 24, PH - 24); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#0f6b3c'; c.font = '700 62px ' + F; c.fillText(a.n, VW / 2, 56, VW - 50); c.fillStyle = '#4b4f4c'; c.font = 'italic 600 38px ' + F; c.fillText(a.c, VW / 2, 110, VW - 50); c.fillStyle = '#22302a'; c.font = '600 42px ' + F; c.fillText(a.e, VW / 2, 158, VW - 50); c.restore(); });
  /* última fila: el logotipo y las diez cifras del número de la cabina */
  { const y = (VH + PH) * FIL; logo(c, 0, y, 1); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 170px ' + F; for (let q = 0; q < 10; q++) c.fillText(q, VW + CW * (q + .5), y + PH / 2 + 8, CW - 12); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/* los adhesivos de una cabina en una sola malla instanciada. Cada instancia escoge su ave con `ave` y su número con `num`; `placa` dice qué es cada cara:
   0 vinilo, 1 placa de dentro, 2 logotipo, 3 decenas y 4 unidades. Desde dentro el vinilo es translúcido y deja ver la ciudad */
export function mallaAves(n, xh, zh, YM) {
  const P = [], U = [], K = [], CUA = [[0, 0], [1, 0], [1, 1], [0, 1]], mete = (L, uv, k) => { for (const q of [0, 1, 2, 0, 2, 3]) { P.push(...L[q]); U.push(...uv[q]); K.push(k); } };
  for (const s of [1, -1]) {
    const cara = (z0, z1, y0, y1, d, k) => mete([[z0, y0], [z1, y0], [z1, y1], [z0, y1]].map(([z, y]) => [s * (xh(y) + d), y, s * z]), CUA, k);
    cara(-.3, -.74, -2.95, -2.77, .014, 2); cara(-.52, -.6, -4.3, -4.15, .014, 3); cara(-.6, -.68, -4.3, -4.15, .014, 4);
    cara(.3, .8, -3.66, -3.48, -.02, 1);
  }
  /* el vinilo, en la cara alta sin puertas (z negativa), de marco a marco y siguiendo el quiebre del hexágono. Va de último para tapar por fuera lo que hay detrás */
  { const y0 = -4.62, y1 = -2.62, W = xh(YM) - .06, e = (s, y) => [s * (xh(y) - .06), y, -(zh(y) + .012)], w = p => [.5 - p[0] / (2 * W), (p[1] - y0) / (y1 - y0)]; for (const [a, b] of [[y0, YM], [YM, y1]]) { const L = [e(1, a), e(-1, a), e(-1, b), e(1, b)]; mete(L, L.map(w), 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('placa', new THREE.Float32BufferAttribute(K, 1)); g.computeVertexNormals();
  const ins = k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, ave = ins('ave'), num = ins('num');
  const lam = laminaAves(), m = new THREE.MeshStandardMaterial({ map: lam, emissive: 0xfff0d8, emissiveMap: lam, emissiveIntensity: 0, roughness: .45, transparent: true, side: THREE.DoubleSide, depthWrite: false, forceSinglePass: true });
  m.userData.night = .34;   /* de noche lo alumbra la luz de la cabina */
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ave; attribute float num; attribute float placa; varying float vPlaca;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n vPlaca = placa; { float cc = mod(ave, ${COLS}.0), ff = floor(ave / ${COLS}.0 + .001); vec2 w = clamp(uv, .004, .996); vec4 r = placa < .5 ? vec4(cc * ${VW}.0, ff * ${VH}.0, ${VW}.0, ${VH}.0) : placa < 1.5 ? vec4(cc * ${VW}.0, ${VH * FIL}.0 + ff * ${PH}.0, ${VW}.0, ${PH}.0) : vec4(0.0, ${(VH + PH) * FIL}.0, ${VW}.0, ${PH}.0); if (placa > 2.5) { float d = placa > 3.5 ? mod(num, 10.0) : floor(num / 10.0 + .001); r.x = ${VW}.0 + floor(d + .5) * ${CW}.0; r.z = ${CW}.0; } vMapUv = vec2((r.x + w.x * r.z) / ${ANCHO}.0, 1.0 - (r.y + (1.0 - w.y) * r.w) / ${ALTO}.0); }\n#ifdef USE_EMISSIVEMAP\n vEmissiveMapUv = vMapUv;\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPlaca;').replace('#include <map_fragment>', '#include <map_fragment>\n if (vPlaca > .5 && vPlaca < 1.5) { if (!gl_FrontFacing) discard; } else if (vPlaca < .5) diffuseColor.a *= gl_FrontFacing ? .95 : .5; else if (vPlaca > 2.5 && !gl_FrontFacing) discard; if (diffuseColor.a < .02) discard;');
  };
  const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; im.count = 0; im.renderOrder = 6; im.userData.sinChoque = true; return { im, ave, num };
}
