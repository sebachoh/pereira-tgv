/* ───────── Hospital Santa Mónica y Centro Comercial Santa Mónica (Dosquebradas) ─────────
   Los dos predios grandes del sector de Santa Mónica. El mapa traía media docena de bloques de vivienda de hasta 16 m donde hay un
   hospital de uno a tres pisos, y un edificio de apartamentos donde hay locales de un piso.

   · Las plantas salen del IGAC 1:1.000 (hospitalsmdata.js, de tools/hospitalsm.py). El hospital y la Secretaría de Salud vienen allí
     como UN contorno de 234 vértices; aquí se parte a mano en cuerpos sobre la foto aérea, con la cota de cubierta del IGAC.
   · E.S.E. Hospital Santa Mónica: bloque nuevo de tres pisos (blanco, con esquinas azul pálido y membrana blanca de cubierta) sobre la
     carrera 19A; urgencias, en L, con cubierta azul y marquesina de cercha negra; consulta externa y hospitalización con sus cubiertas
     azules y el patio; nave de dos pisos con pórtico de columnas de concreto y franja azul sobre la carrera 19; pórtico de entrada azul
     con el nombre, plazoleta de adoquín y portones de malla en la avenida; tanques azules, parqueadero de motos bajo teja roja.
   · Secretaría de Salud y centro de rehabilitación física: torre de cuatro pisos y ala de tres en ladrillo, con ventana corrida entre
     machones, remate de concreto con almenas en punta, escalera acristalada, mosaico de la entrada y dos quioscos hexagonales blancos.
   · Cerramiento: murete azul, postes de concreto doblados, seto de 2 m o malla.
   · Centro comercial: L de un piso con alero y friso gris y vino, locales de vidriera, parqueadero de bordillo amarillo; al lado, el
     galpón de ladrillo de los gases industriales.

   El relieve del juego (de 30 m) hunde aquí la carrera 19 hasta 4 m: padHospitalSM pone la superficie medida por el IGAC y la
   funde con el terreno alrededor; a menos de 7 m del eje de la avenida Santa Mónica no toca nada (la calle es de stamonica.js). */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
import { W, M as MAPA, gz } from '../world.js';
import { G } from './scene.js';
import { TRK } from './trackgfx.js';
import { mergeStatic } from './merge.js';
import { tex } from './landmarks.js';
import { box, cyl, beam } from './victoria.js';
import { Obra, Mascara, rnd, hash, dentro, dlinea, caja, bbox, centro, areaP, suelo } from './bloques.js';
import { arbol } from './arboles.js';
import { Lienzo, PALO } from './coomnes.js';
import { HSM_SUELO as SU, HSM_CONTORNO, HSM_SUELTOS, HSM_PLACAS, HSM_PATIOS, CCSM_CONTORNO } from './hospitalsmdata.js';

export const HOSM = { ready: false, tri: 0, group: null, mallas: 0, arboles: 0, ocultos: 0, vias: 0, galpon: true };
const v = i => [HSM_CONTORNO[i][0], HSM_CONTORNO[i][1]], cv = i => [CCSM_CONTORNO[i][0], CCSM_CONTORNO[i][1]], s2 = k => HSM_SUELTOS[k].map(p => [p[0], p[1]]), pl = k => HSM_PLACAS[k].map(p => [p[0], p[1]]);
const ccw = P => (areaP(P) > 0 ? P : P.slice().reverse());
const un = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), p3 = (p, z) => [p[0], p[1], z];
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

/* ───────── cotas ───────── */
const AV = [[4372, 4788], [4512.1, 4692.6], [4549.2, 4672.9], [4566.6, 4665], [4652, 4667]], AVC = [[4298, 4826], [4336.3, 4801.3], [4367.2, 4780.4], [4512.1, 4692.6]];   /* ejes de la avenida (OSM) */
const CRA19 = [[4512.1, 4692.6], [4484.8, 4649.1], [4449.5, 4593.7], [4431.2, 4564.7], [4407.9, 4524.5]];
const QUEB = [[4385, 4498], [4402, 4481], [4415, 4470], [4439, 4475], [4448, 4489], [4457, 4494], [4470, 4498], [4493, 4499], [4522, 4486]];
/* cerramiento: donde los muros del IGAC lo fijan (carrera 19, urgencias); lo demás, a la distancia de los andenes en la foto */
const NO = [4514.5, 4684], NE = [4560.3, 4660.5], POR_E = [4545, 4667.7], POR_O = [4536.6, 4672.2];
const PREDIO = ccw([NO, [4499, 4658.3], [4488.2, 4640.4], [4475.1, 4619.9], [4463.8, 4601.8], [4450.6, 4580.6], [4446.6, 4574.3], [4430.6, 4548.6], [4424, 4537], [4415.3, 4523.1], [4409.8, 4512], [4414.6, 4499], [4418.2, 4482.8], [4439.5, 4482.3],
  [4452, 4498], [4465, 4513], [4484, 4503.7], [4505, 4509], [4517.5, 4508], [4519.5, 4512], [4524.8, 4521], [4535, 4528.8], [4546.5, 4533.2], [4558.6, 4534.6], [4559.7, 4574], [4560.1, 4606], NE, POR_E, POR_O]);
const REG = CRA19.concat([[4412, 4500], [4419, 4483], [4440, 4482], [4452, 4497], [4470, 4504], [4500, 4506], [4523.7, 4502.3], [4531, 4516.7], [4547.7, 4526.7], [4564.3, 4528], [4564.8, 4596.8], [4566.6, 4665], [4549.2, 4672.9]]);
const CCP = ccw([[4337.2, 4788.6], [4322.5, 4765], [4320.1, 4761.1], [4322.6, 4759.6], cv(4), cv(3)]), GAL = ccw([[4305.7, 4775.3], [4322.2, 4765], [4336.4, 4787.7], [4319.7, 4798.2]]);
const REGC = [[4319.7, 4798.2], [4305.7, 4775.3], [4322.6, 4759.6], [4339, 4746], [4344, 4742.5], [4348, 4745], [4369, 4778], [4336.4, 4799]];
const BH = bbox(REG, 24), BC = bbox(REGC, 18);
const placa = (x, y) => { const a = (x - SU.x0) / 50, b = (y - SU.y0) / 50, c = SU.c; return 1400 + c[0] + c[1] * a + c[2] * b + c[3] * a * a + c[4] * a * b + c[5] * b * b; };
const fuera = (x, y, P) => (dentro(x, y, P) ? 0 : dlinea(x, y, P, true));
/* el centro comercial va a nivel con la avenida, como en el IGAC: su plano se lee de la cota que tenga la calle (sin esta explanada) */
const EA = un(AVC[1], AVC[2]); let apagada = false, ccz = null;
function planoCC(x, y) {
  if (!ccz) { apagada = true; const q = s => gz(AVC[1][0] + EA[0] * s + EA[1] * 4.5, AVC[1][1] + EA[1] * s - EA[0] * 4.5), z0 = (q(0) + q(5)) / 2, z1 = (q(32) + q(37)) / 2; apagada = false; ccz = [z0, (z1 - z0) / 32]; }
  return ccz[0] + ccz[1] * clamp((x - AVC[1][0]) * EA[0] + (y - AVC[1][1]) * EA[1] - 2.5, -22, 40);
}
function altoH(x, y, z) { const w = (1 - smooth(4, 24, fuera(x, y, REG))) * smooth(7, 17, dlinea(x, y, AV, false)) * smooth(2.5, 8, dlinea(x, y, QUEB, false)); return w > 0 ? lerp(z, placa(x, y), w) : z; }
function altoC(x, y, z) { const w = (1 - smooth(1, 17, fuera(x, y, REGC))) * smooth(7, 8.4, dlinea(x, y, AVC, false)); return w > 0 ? lerp(z, planoCC(x, y), w) : z; }
/* losas y edificios: ahí el terreno dibujado baja 30 cm para no asomar */
const HOYOS = [];
export function padHospitalSM() {
  const rebaja = (x, y, z) => { for (const e of HOYOS) if (x > e.bb[0] && x < e.bb[2] && y > e.bb[1] && y < e.bb[3] && dentro(x, y, e.P)) { const d = dlinea(x, y, e.P, true); if (d > .1) return z - .3 * smooth(.1, .7, d); } return z; };
  for (const [B, f] of [[BH, altoH], [BC, altoC]]) { const top = (x, y, z) => (apagada ? z : f(x, y, z)); (W.pads = W.pads || []).push({ x0: B[0], y0: B[1], x1: B[2], y1: B[3], calles: true, top, cut: (x, y, z) => rebaja(x, y, top(x, y, z)) }); }
  HOSM.pad = true;
}

/* ───────── cuerpos del hospital ─────────
   P: planta; z: cota de la cubierta (IGAC, −1400); c: color del muro; t: cubierta; v: filas de ventanas [calca, ancho, alto, altura sobre
   el piso, paso]; az: [lado, desde, hasta] en metros, paños azul pálido; sin: lados sin ventana */
const C = { bla: rgb('#e6e3dc'), gri: rgb('#d8d5ce'), azp: rgb('#93b0bd'), azm: rgb('#5c7f9e'), azv: rgb('#6f9ad0'), con: rgb('#a5a298'), cre: rgb('#d9c9b0'), blc: rgb('#f1f0ec'), osc: rgb('#4b5560'), rojo: rgb('#a93237') };
const A_O = [4547.2, 4657.3], A_S = [4527.2, 4621.2], LSO = [4514, 4590.5], LSE = [4523.7, 4584.2], LC = [4530.9, 4593.2], LP = [4540.3, 4587], LQ = [4551, 4579.8], LR = [4556, 4586.8], LU = [4549, 4591.8], LV = [4552.9, 4597.6];
const ALTA = [['vn', 1.25, 1.2, 5, 2.7]], BAJA = [['vn', 1.25, 1.2, 1.4, 2.9]], PERS = [['per', .95, 1.25, 1.35, 1.55]];
const CUERPOS = [
  { n: 'nuevo', z: 37.1, c: 'bla', t: 'memb', P: [A_S, [4531.6, 4616.4], [4529.6, 4613.2], [4535.7, 4608.8], [4553.2, 4598], [4559.3, 4606], [4559.4, 4614.7], [4544.3, 4625.6], [4547.7, 4631.9], [4546, 4633.4], [4551.6, 4644.2], [4553.6, 4643.2], [4559.4, 4652], [4549.4, 4659.2], A_O],
    v: [['vn', 1.25, 1.2, 6.1, 2.8], ['per', .8, 1.2, 1.5, 5.6]], az: [[4, 0, 2.6], [4, 8.2, 10], [13, 0, 1.9], [14, 0, 2.4], [14, 13, 16.5]], sin: [4] },
  { n: 'bajo', z: 33, c: 'gri', t: 'azc', P: [[4544.3, 4625.6], [4559.4, 4614.7], v(19), v(18), v(17), v(13), v(12), v(11), v(10), [4559.4, 4652], [4553.6, 4643.2], [4551.6, 4644.2], [4546, 4633.4], [4547.7, 4631.9]], H: [[4550.6, 4630], [4553.8, 4639.6], [4558.6, 4639.6], [4558.6, 4623.4]], v: PERS, pil: 1 },
  { n: 'urgencias', z: 33.7, c: 'gri', t: 'azul', P: [LSO, LSE, LC, LP, LQ, LR, LU, LV, [4535.7, 4608.8], [4529.6, 4613.2], [4527.3, 4611.4]], v: [], az: [[4, 5.6, 8.6], [5, 0, .9]] },
  { n: 'central', z: 33, c: 'gri', t: 'gris', P: [[4514.6, 4567.5], [4531.4, 4558.6], [4544, 4576], [4543.5, 4580.6], [4548.2, 4581.7], LP, LC, LSE, [4514, 4569.7]], v: BAJA, az: [[0, 13, 19], [1, 18, 21.4], [2, 0, 4.6], [3, 0, 4.8]] },
  { n: 'blanco', z: 31.7, c: 'blc', t: 'memb', P: [[4532.6, 4558.3], [4538.2, 4553.9], [4548.4, 4568.4], [4543.2, 4574.4]], v: BAJA },
  { n: 'eje', z: 32, c: 'bla', t: 'gris', P: [[4487.9, 4561], [4498.6, 4555], [4508.6, 4569.4], [4514, 4569.7], LSE, LSO, [4526.4, 4610.8], [4520.6, 4611.8], [4497.3, 4577]], v: BAJA },
  { n: 'servicios', z: 31.2, c: 'bla', t: 'gris', P: [v(85), [4499.6, 4531.6], [4514.9, 4523.6], [4524.9, 4537.4], [4498.6, 4555], [4487.9, 4561]], v: [['vn', 1.25, 1.1, 1.3, 3.4]], az: [[2, 0, 16]] },
  { n: 'servicios2', z: 29.8, c: 'azp', t: 'azc', P: [[4484.2, 4541.6], [4482.6, 4537.6], [4491.5, 4531.3], [4497.6, 4532.6]], v: [] },
  { n: 'laboratorio', z: 30.4, c: 'blc', t: 'azc', P: [[4504.2, 4551.9], [4515.9, 4543.8], [4519.4, 4548.7], [4507.9, 4556.7]], v: BAJA },
  { n: 'anexo', z: 32.2, c: 'con', t: 'gris', P: [[4462.8, 4550], [4474.4, 4541.6], [4485.4, 4557.3], [4482.3, 4559.6], [4474, 4565.4]], v: BAJA },
  { n: 'cirugia', z: 31.2, c: 'blc', t: 'blanca', P: [v(171), v(170), v(184), v(183)], v: [['rej', 1.6, 1.5, 1.2, 4.2]] },
  { n: 'esterilizacion', z: 31.6, c: 'bla', t: 'azc', P: [[4489.1, 4587.2], [4498.7, 4578], [4512.7, 4598.2], [4497, 4608.6], [4488.6, 4596.6], [4492.8, 4592.6]], v: BAJA },
  { n: 'consulta', z: 32.6, c: 'azp', t: 'azul', P: [v(188), [4495.4, 4613.6], [4502.7, 4607.6], [4519.6, 4629.3], [4514, 4634.5], [4505, 4642], v(195), v(194), v(192), v(191), v(189)], H: HSM_PATIOS[0].slice(0, 4), v: [['vn', 2.4, 1.3, 1.3, 3.6]] },
  { n: 'lamina', z: 32, c: 'bla', t: 'gris', P: [[4509, 4614.8], [4517, 4609], [4524.9, 4619.6], [4516.6, 4625]], v: BAJA },
  { n: 'vestibulo', z: 32.6, c: 'azp', t: 'gris', P: [[4505, 4642], [4514, 4634.5], [4519.6, 4629.3], [4522.8, 4627.1], [4528.4, 4623.4], [4539.4, 4643.2], v(228), v(226), v(225), v(223), v(222), [4516, 4645.6], [4504.9, 4648.1]], v: [['rej', 2.4, 1.7, .9, 3.2]] },
  { n: 'consultorios', z: 35.6, c: 'blc', t: 'azc', P: [[4504.9, 4648.1], [4516, 4645.6], v(222), v(218), [4523.4, 4662.9], v(206), v(204), v(203), v(202), v(199)], v: [['cor', 3, 1.3, 5.1, 3.5], ['vn', 1.25, 1.2, 1.4, 3.4]], az: [[4, 0, 2.2]] },
  { n: 'cubo', z: 33.4, c: 'azp', t: 'gris', P: [v(206), [4523.4, 4662.9], v(215), v(209)], v: [] }
];
/* nave de dos pisos con pórtico (carrera 19), nave blanca de fajas de ladrillo, y la Secretaría de Salud */
const NAVE = [v(166), [4487.6, 4560.9], [4496.6, 4577.6], v(168)], FAJA = [v(149), v(94), v(92), v(150)];
const TORRE = [[4424.2, 4535.2], [4427, 4531.7], [4438.4, 4524.5], [4447, 4533.9], v(143)], ALA = [v(98), [4447, 4533.9], [4438.4, 4524.5], [4449.4, 4521.2], [4446.2, 4514.4], [4448.2, 4512.8], [4435.7, 4492.3], v(110), v(107), v(103)];
const HEXS = [[4421.4, 4510.4], [4433.4, 4516.6]], RHEX = 7;
const PATIO_SEC = [[4424.2, 4535.2], [4415.6, 4523.2], [4410.2, 4512], [4415, 4499.2], [4420.2, 4492.5], [4435.7, 4492.3], [4448.2, 4512.8], [4446.2, 4514.4], [4449.4, 4521.2], [4438.4, 4524.5], [4427, 4531.7]];
const TERRAZA = [[4430.2, 4544.5], [4424.2, 4535.2], [4420.1, 4537.85], [4426.1, 4547.15]];
const URG = ccw([[4560.1, 4574.4], [4560.1, 4606], [4559.3, 4606], [4552.9, 4597.6], LU, LR, LQ, [4544.6, 4580.6], [4544.2, 4576.2], [4550.8, 4574.2]]);
const PLAZA = ccw([POR_E, [4541.4, 4661.2], [4537.6, 4656.4], [4533, 4659.8], [4530.2, 4656], [4523.9, 4660.2], [4527.4, 4667.1], [4520, 4672.2], [4523.2, 4676.9], [4533.8, 4670.6], POR_O]);
const SUR = [[4524.9, 4537.3], [4514.9, 4523.8], [4491.1, 4523.7], [4494.7, 4519.4], [4504, 4513.4], [4518, 4516.2], [4530.5, 4530.6], [4536.5, 4539], [4529.1, 4543.3]];
const LOSAS = [[pl(9038), 'con', .06], [pl(9032), 'asf', .05], [pl(9039), 'asf', .05], [SUR, 'asf', .04], [URG, 'con', .08], [PLAZA, 'ado', .07], [PATIO_SEC, 'ado', .06], [TERRAZA, 'ado', .3]];
/* marcos del centro comercial: u a lo largo de la fachada, o hacia la calle */
const marco = (a, b, ref) => { const d = un(a, b); let n = [d[1], -d[0]]; if ((ref[0] - a[0]) * n[0] + (ref[1] - a[1]) * n[1] > 0) n = [-n[0], -n[1]]; return { a, b, d, n, L: dist(a, b), p: (u, o) => [a[0] + d[0] * u + n[0] * (o || 0), a[1] + d[1] * u + n[1] * (o || 0)] }; };
const cCC = centro(CCP), F1 = marco([4337.2, 4788.6], cv(3), cCC), F2 = marco(cv(3), cv(4), cCC), FG = marco(GAL[2], GAL[3], centro(GAL)), AL = 3.2;
const ESQ = (() => { const k = AL / (1 + F1.n[0] * F2.n[0] + F1.n[1] * F2.n[1]); return [F1.b[0] - (F1.n[0] + F2.n[0]) * k, F1.b[1] - (F1.n[1] + F2.n[1]) * k]; })();
const esqO = o => { const k = o / (1 + F1.n[0] * F2.n[0] + F1.n[1] * F2.n[1]); return [F1.b[0] + (F1.n[0] + F2.n[0]) * k, F1.b[1] + (F1.n[1] + F2.n[1]) * k]; };
const AND = .9, AND2 = .55, CAL1 = [4.8, 4.05], CAL2 = 2.65;   /* vuelo del andén sobre el friso; fondo del parqueadero hasta el andén de la avenida (oeste, este) y hasta la calzada de la diagonal */
const PLATAF = ccw([F1.p(0, -AL), F1.p(0, AND), F1.p(F1.L - .6, AND), [lerp(esqO(AND)[0], F1.b[0], .3), lerp(esqO(AND)[1], F1.b[1], .3)], F2.p(.6, AND2), F2.p(F2.L, AND2), F2.p(F2.L, -AL), ESQ]);
const PARQ1 = ccw([F1.p(0, AND), F1.p(0, CAL1[0]), F1.p(F1.L + 1, CAL1[1]), F1.p(F1.L + 1, AND)]), PARQ2 = ccw([F2.p(1.2, AND2), F2.p(1.2, CAL2), F2.p(F2.L, CAL2), F2.p(F2.L, AND2)]), FRENTE_G = ccw([FG.p(0, -.1), FG.p(0, 4.9), FG.p(FG.L, 5.4), FG.p(FG.L, -.1)]);
for (const P of LOSAS.map(e => e[0]).concat([PLATAF, PARQ1, PARQ2, FRENTE_G, CCP, GAL], CUERPOS.map(c => c.P), [NAVE, TORRE, ALA, FAJA])) HOYOS.push({ P, bb: bbox(P, 0) });

/* ───────── antes de levantar la ciudad ───────── */
const planta = (x, y, h, esp) => { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const ci = Math.min(W.ly - 1, (y / 60) | 0) * W.lx + Math.min(W.lx - 1, (x / 60) | 0), key = Math.round(x * 2) + '_' + Math.round(y * 2); W.forceTree = W.forceTree || new Map(); if (!W.forceTree.has(key)) (W.cellPT[ci] || (W.cellPT[ci] = [])).push(x, y); W.forceTree.set(key, { sp: 0, h, m3: 1 }); arbol(x, y, h, esp, null); HOSM.arboles++; };
function siembra() {
  const R = rnd(4692);
  for (const [x, y, h, e] of [
    /* frente a la avenida: palmas del pórtico y del prado del nororiente, mata grande del noroccidente */
    [4541.6, 4654.4, 6.4, 'plumosa'], [4539, 4649.8, 6.8, 'plumosa'], [4543.4, 4658, 6, 'plumosa'], [4553.8, 4661.4, 8, 'plumosa'], [4556.4, 4659.4, 7.2, 'plumosa'],
    [4511.8, 4676, 8, 'mango'], [4505.8, 4668.2, 9.5, 'mango'], [4503.6, 4661.6, 8.5, 'mango'], [4517, 4677.6, 4.6, 'duranta'], [4500.2, 4652.8, 6, 'plumosa'],
    /* tras el seto de la carrera 19 */
    [4489.8, 4633.6, 7.5, 'ficus'], [4481.4, 4624.6, 6.5, 'almendro'], [4484.8, 4617.6, 8.5, 'mango'], [4491.6, 4612.4, 7, 'mango'], [4471.6, 4611.6, 9.5, 'mango'], [4455.6, 4585.2, 5, 'plumosa'], [4461, 4577.4, 5.5, 'plumosa'], [4468.8, 4571.2, 5, 'plumosa'],
    /* patios y jardines interiores */
    [4512, 4607.4, 6.5, 'plumosa'], [4508, 4609.4, 5.5, 'almendro'], [4506.6, 4565, 6, 'ficus'], [4521.6, 4557.4, 8.5, 'mango'], [4525.6, 4554.6, 9, 'saman'],
    /* el prado del suroriente: el árbol grande de los tanques y la arboleda de la calle 12 */
    [4555.4, 4566.4, 12.5, 'saman'], [4555.6, 4549, 10, 'ficus'], [4543.6, 4549.6, 9.5, 'mango'], [4541, 4533.6, 9, 'ficus'], [4534.6, 4533, 9.5, 'mango'], [4526, 4530, 8, 'almendro'], [4521, 4520.4, 9, 'saman'],
    /* Secretaría de Salud: palmas de la portería y de la entrada */
    [4417.4, 4524.6, 8, 'real'], [4419, 4522.2, 7.4, 'real'], [4421.2, 4539.8, 3.4, 'plumosa'], [4423.4, 4543.4, 3.6, 'plumosa'], [4436.2, 4504.6, 5.5, 'plumosa'],
    /* las palmas del galpón */
    [FG.p(2.6, 1.4)[0], FG.p(2.6, 1.4)[1], 6.8, 'plumosa'], [FG.p(16.2, 1.5)[0], FG.p(16.2, 1.5)[1], 6, 'plumosa'], [4316.6, 4759.2, 8, 'mango']]) planta(x, y, h, e);
  /* el borde de la quebrada Frailes: guadua, yarumo y rastrojo */
  for (let k = 0; k < 22; k++) { const t = k / 21, x = lerp(4456, 4517, t), y = 4503.5 + Math.sin(k * 2.3) * 1.6 + (k % 2 ? 0 : 3.6) - (k > 15 ? 0 : k * .06); if (dentro(x, y, SUR) || dentro(x, y, HSM_PLACAS[9032]) || dlinea(x, y, QUEB, false) < 2) continue; planta(x, y, 6 + R() * 6, ['guadua', 'yarumo', 'mango', 'guadua', 'arbusto'][(R() * 5) | 0]); }
  for (const [x, y] of [[4508.6, 4503], [4512.4, 4505.4], [4515.4, 4501.6], [4460.6, 4504.4], [4450.6, 4492.6]]) planta(x, y, 2.6 + R(), 'platano');
}
export function prepHospitalSM() {
  if (!HOSM.pad || !W.cellPT || !W.bHide) return;
  for (let b = 0; b < W.nb; b++) { const x = W.bCx[b], y = W.bCy[b]; if (x < BC[0] || x > BH[2] || y < BH[1] || y > BC[3]) continue;
    if (dentro(x, y, GAL) && W.bHide[b]) HOSM.galpon = false;   /* la fachada del galpón ya la puso otro módulo */
    if (!W.bHide[b] && (dentro(x, y, PREDIO) || dentro(x, y, CCP) || dentro(x, y, GAL))) { W.bHide[b] = 1; HOSM.ocultos++; } }
  if (W.ways) for (const Q of W.ways) { const n = Q.length / 2; if (n < 2 || Q.rio) continue;
    if (Q.cls >= 5) { let k = 0, d = 0; for (; k < n; k++) { const x = Q[k * 2], y = Q[k * 2 + 1]; if (dentro(x, y, PREDIO)) d++; else if (dlinea(x, y, PREDIO, true) > 7) break; } if (k === n && d * 2 >= n) { Q.park = 1; HOSM.vias++; for (const h of ['sinAnden', 'sinPoste', 'sinFarola']) Q[h] = () => true; } }
    /* la diagonal 17 frente a los locales no tiene andén: ahí empieza el parqueadero */
    else if (n === 2 && Math.hypot(Q[0] - 4367.2, Q[1] - 4780.4) < 1 && Math.hypot(Q[2] - 4343.9, Q[3] - 4743.4) < 1) for (const h of ['sinAnden', 'sinPoste', 'sinFarola']) { const p = Q[h]; Q[h] = (x, y) => (p && p(x, y)) || dlinea(x, y, [F2.a, F2.b], false) < 9; } }
  if (W.junc) for (const J of W.junc) if (dentro(J.x, J.y, PREDIO) && dlinea(J.x, J.y, PREDIO, true) > 2) { J.sinAnden = true; J.plano = true; J.lift = -10; }
  { const prev = W.sinZona; W.sinZona = (x, y) => (prev && prev(x, y)) || (x > 4400 && x < 4562 && y > 4480 && y < 4686 && dentro(x, y, PREDIO)); }
  const m = new Mascara(BC[0], BH[1], BH[2], BC[3], 2); m.poli(PREDIO, .5); m.poli(CCP, 1); m.poli(GAL, 1); m.poli(PARQ1, 1); m.poli(PARQ2, .5); m.poli(FRENTE_G, 1); m.aplica(); HOSM.mask = m;
  if (MAPA.labels) for (const [n, x, y] of [['Hospital Santa Mónica', 4515, 4610], ['Centro Comercial Santa Mónica', 4337, 4769]]) if (!MAPA.labels.some(l => l[0] === n)) MAPA.labels.push([n, x, y, 2]);
  siembra();
}

/* ───────── materiales y calcas ───────── */
const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function materiales() {
  const R = rnd(1851), DS = THREE.DoubleSide, M = {}, liso = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: 0 }, o || {}));
  const ruido = (c, w, h, n, cols, a) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.fillRect(R() * w, R() * h, 1 + R() * (a || 4), 1 + R() * (a || 4)); } };
  const lam = (base, manchas) => rep(tex(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 21.33) { c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x + 3, 0, 3, h); } ruido(c, w, h, manchas, ['rgba(20,30,50,.07)', 'rgba(255,255,255,.08)'], 26); }));
  /* pañete con dilatación horizontal cada 2 m: el color lo pone el vértice */
  M.mur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, side: DS, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#fbfbfb'; c.fillRect(0, 0, w, h); ruido(c, w, h, 900, ['rgba(70,72,70,.018)', 'rgba(255,255,255,.12)'], 9); for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(80,80,72,.016)'; c.fillRect(R() * w, R() * h, 3 + R() * 6, 40 + R() * 120); } c.fillStyle = 'rgba(60,65,68,.17)'; c.fillRect(0, 0, w, 1.6); c.fillRect(0, h / 2, w, 1.6); })) });
  M.lad = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, metalness: 0, side: DS, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#b9785c'; c.fillRect(0, 0, w, h); const K = ['#c57a58', '#bd704f', '#cc8462', '#b76a4b', '#c98060']; for (let j = 0; j < 32; j++) for (let i = -1; i < 8; i++) { c.fillStyle = K[(R() * K.length) | 0]; c.fillRect((i + (j & 1) * .5) * 64 + 1, j * 16 + 1, 62, 14); } ruido(c, w, h, 1200, ['rgba(60,30,20,.09)', 'rgba(255,220,195,.08)'], 9); })) });
  M.azul = new THREE.MeshStandardMaterial({ map: lam('#5b84c9', 160), roughness: .55, metalness: .15, side: DS }); M.azc = new THREE.MeshStandardMaterial({ map: lam('#7ba0c6', 420), roughness: .65, metalness: .1, side: DS }); M.gris = new THREE.MeshStandardMaterial({ map: lam('#77756b', 500), roughness: .92, metalness: 0, side: DS }); M.blanca = new THREE.MeshStandardMaterial({ map: lam('#f1f1ee', 60), roughness: .6, metalness: .05, side: DS });
  M.memb = new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, side: DS, map: rep(tex(512, 512, (c, w, h) => { c.fillStyle = '#eceae3'; c.fillRect(0, 0, w, h); for (let k = 0; k < 26; k++) { c.fillStyle = `rgba(${R() < .7 ? '120,116,98' : '255,255,255'},.09)`; c.beginPath(); c.ellipse(R() * w, R() * h, 14 + R() * 60, 8 + R() * 30, R() * 3, 0, 6.3); c.fill(); } ruido(c, w, h, 1500, ['rgba(90,86,70,.12)', 'rgba(255,255,255,.2)'], 7); c.fillStyle = 'rgba(90,90,84,.2)'; for (let y = 0; y < h; y += 64) c.fillRect(0, y, w, 1.5); })) });
  M.seto = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: DS, map: rep(tex(256, 256, (c, w, h) => { c.fillStyle = '#5b7f33'; c.fillRect(0, 0, w, h); ruido(c, w, h, 5600, ['rgba(34,58,20,.45)', 'rgba(132,166,66,.45)', 'rgba(84,120,44,.5)', 'rgba(170,196,90,.28)', 'rgba(26,44,16,.35)'], 6); { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(176,204,80,.4)'); g.addColorStop(.28, 'rgba(176,204,80,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } })) });
  M.malla = new THREE.MeshStandardMaterial({ roughness: .7, side: DS, alphaTest: .3, map: rep(tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#c9cdca'; c.lineWidth = 3; for (let k = -w; k < 2 * w; k += 32) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + h, h); c.moveTo(k, h); c.lineTo(k + h, 0); c.stroke(); } })) });
  M.barr = new THREE.MeshStandardMaterial({ roughness: .55, side: DS, alphaTest: .5, map: rep(tex(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#b9bdbd'; for (let x = 1; x < w; x += 9.14) c.fillRect(x, 0, 3.4, h); c.fillRect(0, 1, w, 6); c.fillRect(0, h - 8, w, 7); })) }); M.barr.map.wrapT = THREE.ClampToEdgeWrapping;
  /* piso del comercio: baldosa en franjas diagonales gris y parda */
  M.bald = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3, map: rep(tex(256, 256, (c, w, h) => { const K = ['#8c8a84', '#a08e7a', '#77756f', '#94877a']; for (let k = -4; k < 8; k++) { c.fillStyle = K[((k % 4) + 4) % 4]; c.beginPath(); c.moveTo(k * 64, 0); c.lineTo(k * 64 + 64, 0); c.lineTo(k * 64 + 320, h); c.lineTo(k * 64 + 256, h); c.fill(); } ruido(c, w, h, 2600, ['rgba(40,38,34,.1)', 'rgba(240,235,220,.09)'], 3); })) });
  M.auto = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .15, side: DS });
  M.fri = liso(0x4a505a, { roughness: .7 }); M.vin = liso(0x5a4245, { roughness: .7 }); M.amar = liso(0xe3b325, { roughness: .8 }); M.azb = liso(0x7ea2cc, { roughness: .9 }); M.azp = liso(0x93b0bd, { roughness: .9 }); M.hor = liso(0xa7a499, { roughness: .95 }); M.bla = liso(0xf0efea, { roughness: .7 }); M.neg = liso(0x24272b, { roughness: .6, metalness: .3 }); M.tan = liso(0x2f7fc4, { roughness: .5 }); M.lad2 = liso(0xb9694a, { roughness: .95 }); M.pla = liso(0xb4b8b9, { roughness: .45, metalness: .5 }); M.taxi = liso(0xf2c21c, { roughness: .4, metalness: .2 }); M.verde = liso(0x1f6b4a); M.rojo = liso(0xc6352f);
  return M;
}
function calcas() {
  const A = new Lienzo(2048, 2048), LZ = ['#ffe2b0', '#eaf0ff', '#ffd694'], N = '#1d2226';
  const tx = (d, t, x, y, a, col, e, est, f) => { d.texto(t, x, y, a, col, est || '700', f || PALO); d.e.fillStyle = e; d.e.font = d.c.font; d.e.textAlign = 'center'; d.e.fillText(t, d.X(x), d.Y(y)); };
  const vid = (d, x, y, a, b, l) => { d.grad(x, y, a, b, '#2a363e', '#687c86'); d.r(x + a * .1, y + b * .1, a * .16, b * .8, 'rgba(255,255,255,.08)'); if (l) d.luz(x, y, a, b, l); };
  /* ventana corrediza de marco blanco: encendida y apagada */
  for (const [k, l] of [['vn', LZ[1]], ['vn2', null], ['vn3', null]]) A.add(k, 1.25, 1.2, 110, d => { d.rr(0, 0, 1.25, 1.2, '#eceeed'); vid(d, .07, .1, .53, 1.02, l); vid(d, .65, .1, .53, 1.02, l); d.rr(0, 0, 1.25, .06, '#b8bcbc'); if (k === 'vn3') d.r(.07, .1, .53, 1.02, 'rgba(235,232,220,.55)'); });
  A.add('per', .95, 1.25, 110, d => { d.rr(0, 0, .95, 1.25, '#cfd3d3'); for (let y = .06; y < 1.2; y += .13) { d.rr(.05, y, .85, .075, '#33393e'); d.rr(.05, y + .075, .85, .045, '#f0f1f0'); } });
  A.add('rej', 2.4, 1.6, 110, d => { d.rr(0, 0, 2.4, 1.6, '#eef0ef'); for (let k = 0; k < 3; k++) vid(d, .07 + k * .78, .08, .7, 1.44, k < 2 ? LZ[1] : null); for (let x = .1; x < 2.4; x += .14) d.rr(x, .04, .03, 1.52, '#f4f5f3'); });
  A.add('cor', 3, 1.3, 110, d => { d.rr(0, 0, 3, 1.3, '#e9ebea'); for (let k = 0; k < 4; k++) vid(d, .06 + k * .735, .07, .68, 1.16, k % 3 ? LZ[1] : null); });
  A.add('osc', .95, 1.05, 110, d => { d.rr(0, 0, .95, 1.05, N); vid(d, .06, .06, .4, .93, LZ[0]); vid(d, .49, .06, .4, .93, null); });
  /* ventana corrida de la Secretaría entre machones de concreto */
  for (const [k, l] of [['cin', LZ[1]], ['cin2', null]]) A.add(k, 3.6, 1.8, 90, d => { d.rr(0, 0, 3.6, 1.8, '#a5a298'); d.rr(.32, .12, 3.0, 1.6, N); for (let q = 0; q < 3; q++) vid(d, .36 + q * .99, .16, .94, 1.52, q === 1 ? l : l && LZ[0]); d.rr(.32, 1.1, 3, .05, N); });
  A.add('cort', 4.2, 14.2, 44, d => { d.rr(0, 0, 4.2, 14.2, '#5b534a'); for (let j = 0; j < 14; j++) for (let i = 0; i < 6; i++) { d.grad(.1 + i * .68, .12 + j * 1.005, .6, .9, '#3d3226', '#8a7354'); if ((i * 5 + j * 3) % 7 < 3) d.luz(.1 + i * .68, .12 + j * 1.005, .6, .9, '#c9a56a'); } });
  A.add('pta', 1.5, 2.3, 100, d => { d.rr(0, 0, 1.5, 2.3, '#f2f3f1'); for (let j = 0; j < 7; j++) for (const x of [.1, .8]) d.rr(x, .15 + j * .3, .6, .17, '#3a4147'); });
  A.add('acero', 3.3, 2.4, 100, d => { d.rr(0, 0, 3.3, 2.4, '#8b8f91'); for (let k = 0; k < 4; k++) { d.grad(.06 + k * .81, .03, .75, 2.3, '#8f9496', '#c9cdce'); if (k === 1 || k === 2) { d.r(.3 + k * .81, 1.4, .26, .34, N); d.luz(.3 + k * .81, 1.4, .26, .34, LZ[1]); } } });
  A.add('urg', 4.1, .62, 110, d => { d.texto('URGENCIAS', 2.05, .08, .56, '#c62a30', '700', PALO); d.e.fillStyle = '#ff3b40'; d.e.font = d.c.font; d.e.textAlign = 'center'; d.e.fillText('URGENCIAS', d.X(2.05), d.Y(.08)); });
  A.add('smo', 5, 1, 110, d => { d.rr(0, 0, 5, 1, '#86adc4'); d.texto('HOSPITAL', 1.65, .74, .17, '#eaf3f6', '700', PALO); tx(d, 'Santa Mónica', 2.95, .16, .56, '#e9f8f8', '#cfeeee'); d.r(.2, .2, .12, .5, '#2b63a6'); d.r(.42, .2, .12, .5, '#2f8fa0'); d.r(.12, .5, .5, .1, '#2b63a6'); });
  A.add('hsm', 4, 1.15, 110, d => { d.rr(0, 0, 4, 1.15, '#f3f5f4'); d.r(.16, .22, .13, .62, '#1d4f9a'); d.r(.42, .22, .13, .62, '#2f8f9c'); d.r(.08, .56, .56, .12, '#1d4f9a'); d.texto('E.S.E. Hospital', 1.75, .86, .19, '#1d6d86', '700', PALO); d.texto('Santa Mónica', 2.3, .4, .42, '#1f7f8e', '700', PALO); d.texto('Centro de Rehabilitación Física', 2.3, .12, .19, '#1d4f9a', '700', PALO); d.luz(0, 0, 4, 1.15, '#55605f'); });
  A.add('hsp', 4, 1.15, 110, d => { d.rr(0, 0, 4, 1.15, '#f3f5f4'); d.r(.16, .22, .13, .62, '#1d4f9a'); d.r(.42, .22, .13, .62, '#2f8f9c'); d.r(.08, .56, .56, .12, '#1d4f9a'); d.texto('E.S.E. Hospital', 1.75, .82, .2, '#1d6d86', '700', PALO); d.texto('Santa Mónica', 2.3, .26, .46, '#1f7f8e', '700', PALO); d.luz(0, 0, 4, 1.15, '#4a5554'); });
  A.add('mos', 4.4, 1.1, 90, d => { d.rr(0, 0, 4.4, 1.1, '#c9a75a'); const rm = (x, r, col) => { d.c.fillStyle = col; d.c.beginPath(); d.c.moveTo(d.X(x - r), d.Y(.55)); d.c.lineTo(d.X(x), d.Y(.55 + r)); d.c.lineTo(d.X(x + r), d.Y(.55)); d.c.lineTo(d.X(x), d.Y(.55 - r)); d.c.fill(); }; for (const x of [.75, 2.2, 3.65]) { rm(x, .54, '#27345c'); rm(x, .39, '#c46a3c'); rm(x, .32, '#5d7f7a'); rm(x, .16, '#27345c'); } for (let k = 0; k < 900; k++) d.r(hash(k) * 4.4, hash(k + 999) * 1.1, .035, .02, 'rgba(240,238,225,.28)'); });
  A.add('vest', 4.4, 2.7, 90, d => { d.rr(0, 0, 4.4, 2.7, '#5e7f92'); for (let k = 0; k < 4; k++) { vid(d, .1 + k * 1.06, .04, 1.0, 2.5, LZ[k % 2]); } d.r(0, 2.56, 4.4, .06, N); });
  A.add('dis', 1, 1, 80, d => { d.rr(0, 0, 1, 1, '#2f66b4'); d.aro(.46, .34, .2, '#f4f4f0', .07); d.linea(.46, .34, .46, .72, '#f4f4f0', .09); d.linea(.46, .5, .7, .5, '#f4f4f0', .08); d.linea(.66, .5, .76, .2, '#f4f4f0', .08); });
  /* locales: vidriera con enrollable recogido; abiertos, con persiana metálica a medias y en arriendo */
  const local = (d, a, o) => { d.rr(0, 0, a, 3.1, o.m || '#3a3134'); d.rr(.16, 2.35, a - .32, .5, '#9b9fa1'); for (let y = 2.38; y < 2.85; y += .1) d.rr(.16, y, a - .32, .02, '#74787a'); const n = Math.round((a - .4) / 1.05), w = (a - .4) / n; for (let k = 0; k < n; k++) { vid(d, .2 + k * w, .06, w - .06, 2.26, o.luz); d.rr(.2 + k * w - .03, .06, .05, 2.26, '#c9cccc'); } if (o.num) d.texto(o.num, a * .72, 2.45, .3, '#2c4a3c', '700', PALO); };
  A.add('l3', 4.4, 3.1, 90, d => { local(d, 4.4, { num: '3', luz: LZ[0] }); d.r(1.5, .1, 1.7, 1, '#7a6350'); d.r(1.6, .55, 1.5, .4, '#d9cdb4'); d.luz(1.6, .55, 1.5, .4, '#ffe9c4'); });
  A.add('l0', 4.4, 3.1, 90, d => { local(d, 4.4, { luz: LZ[1] }); d.r(1.6, .1, 1.3, .8, '#8a7660'); });
  A.add('l5', 4.4, 3.1, 90, d => { local(d, 4.4, { num: '5' }); d.rr(2.1, 1.2, .55, .7, '#f2f2ec'); d.rr(2.1, 1.2, .55, .22, '#e7c22b'); });
  A.add('l4', 4.4, 3.1, 90, d => { local(d, 4.4, { num: '4' }); d.rr(.5, 1.2, .4, .55, '#f2f2ec'); d.rr(3, 1.2, .5, .4, '#f0e9e4'); });
  A.add('la', 4.4, 3.1, 90, d => { local(d, 4.4, {}); d.rr(1.6, 2.35, 1.15, .55, '#e7c22b'); d.texto('SE ARRIENDA', 2.17, 2.55, .15, '#b5262a', '700', PALO); d.rr(.7, 1.1, .6, .7, '#f2f2ec'); d.rr(3, 1.2, .5, .4, '#f0e9e4'); });
  A.add('l2', 4.6, 3.1, 90, d => { local(d, 4.6, { num: '2', luz: LZ[1] }); d.rr(.35, .5, 1.1, 1.5, '#3c4148'); for (let k = 0; k < 6; k++) d.r(.45, .7 + k * .2, .9, .08, '#cfd6da'); d.texto('ENFOQUE ÓPTICO', 2.9, 1.5, .17, '#eef3f6', '700', PALO); });
  A.add('d1', 10.4, 3.1, 78, d => { d.rr(0, 0, 10.4, 3.1, '#a92b35'); vid(d, .7, .06, 1.2, 2.3, LZ[1]); vid(d, 2, .06, 1.7, 2.3, LZ[1]); vid(d, 3.8, .06, 1.1, 2.3, LZ[1]); for (const x of [.65, 1.93, 3.72, 4.9]) d.rr(x, .06, .07, 2.36, '#e9ebea'); d.rr(5, 0, 4.7, 2.45, '#eceeed'); for (let k = 0; k < 4; k++) vid(d, 5.15 + k * 1.12, .55, 1.04, 1.8, LZ[1]); d.r(5.15, .55, 4.4, .35, 'rgba(235,238,238,.7)'); d.r(1.1, 1.2, .5, .5, '#62a94a'); d.rr(6.9, .35, .8, .5, '#f6f6f2'); });
  A.add('d1r', 1.9, 2.4, 110, d => { d.rr(0, 0, 1.9, 2.4, '#f6f6f3'); d.r(.06, .42, 1.78, 1.92, '#d3222c'); d.texto('Tiendas', .95, 1.95, .28, '#fff', '700', PALO); d.texto('D', .72, .62, 1.3, '#fff', '700', PALO); d.c.fillStyle = '#f3c531'; d.c.beginPath(); d.c.arc(d.X(1.38), d.Y(1.42), .3 * d.sx, 0, 6.3); d.c.fill(); d.texto('1', 1.38, 1.24, .46, '#1f3c88', '700', PALO); d.texto('de todos!', .95, .12, .26, '#1f3c88', '700', PALO); d.luz(0, 0, 1.9, 2.4, '#3a1c18'); });
  A.add('eo', 3.4, 1, 110, d => { d.rr(0, 0, 3.4, 1, '#4a505a'); d.c.fillStyle = '#cfe4ef'; d.c.beginPath(); d.c.ellipse(d.X(.75), d.Y(.52), .55 * d.sx, .3 * d.sy, 0, 0, 6.3); d.c.fill(); d.c.fillStyle = '#4f8fc0'; d.c.beginPath(); d.c.arc(d.X(.75), d.Y(.52), .24 * d.sx, 0, 6.3); d.c.fill(); tx(d, 'ENFOQUE', 2.3, .55, .32, '#f3f5f6', '#e8eef2'); tx(d, 'ÓPTICO', 2.15, .18, .32, '#f3f5f6', '#e8eef2'); });
  A.add('ven', 3.4, .95, 110, d => { d.rr(0, 0, 3.4, .95, '#5a4245'); tx(d, 'Venecia', 1.95, .22, .68, '#a9d9bd', '#a9d9bd', 'italic 700', 'Georgia, serif'); d.r(.35, .2, .3, .12, '#a9d9bd'); d.r(.42, .32, .16, .4, '#a9d9bd'); });
  A.add('mes', 3.6, 1, 110, d => { d.rr(0, 0, 3.6, 1, '#b9785c'); d.texto('MESSER', 1.5, .27, .5, '#1f3f8f', '700', PALO); d.r(2.95, .3, .4, .4, '#c23a34'); });
  A.add('paz', 4.9, 4.9, 70, d => { d.rr(0, 0, 4.9, 4.9, '#2f6ea6'); for (let x = 0; x < 4.9; x += .16) { d.r(x, 0, .05, 4.9, 'rgba(0,0,0,.2)'); d.r(x + .06, 0, .03, 4.9, 'rgba(255,255,255,.12)'); } d.rr(2.43, 0, .05, 4.9, '#1c4870'); d.r(0, 2.4, 4.9, .06, '#1c4870'); });
  A.add('enr', 2.6, 2.7, 80, d => { d.rr(0, 0, 2.6, 2.7, '#8d9194'); for (let y = 0; y < 2.7; y += .11) d.rr(0, y, 2.6, .025, '#64686b'); });
  A.add('no', 1.7, .9, 100, d => { d.rr(0, 0, 1.7, .9, N); vid(d, .06, .06, .76, .78, LZ[0]); vid(d, .88, .06, .76, .78, null); });
  A.add('cruz', 1.2, .5, 100, d => { d.rr(0, 0, 1.2, .5, '#f4f4f0'); d.r(.5, .19, .24, .12, '#c8242c'); d.r(.56, .13, .12, .24, '#c8242c'); });
  return A;
}

/* ───────── la obra ───────── */
export function buildHospitalSM() {
  if (!HOSM.pad || !HOSM.mask) return;
  const O = new Obra('hospitalsm'), S = O.S, T = O.T, R = rnd(733), M = materiales(), A = calcas(), cal = A.mat(1), LUCES = []; TRK.nightMats = (TRK.nightMats || []).concat([cal]);
  const Bc = O.buf(cal, false), Bm = O.buf(M.mur), Bl = O.buf(M.lad), RO = { azul: [M.azul, 2.6], azc: [M.azc, 2.6], gris: [M.gris, 3], blanca: [M.blanca, 2.6], memb: [M.memb, 10] };
  const sueloMin = (a, b) => { const n = Math.max(1, Math.ceil(dist(a, b) / 3)); let z = 1e9; for (let k = 0; k <= n; k++) z = Math.min(z, suelo(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n))); return z; };
  const piso = P => { let s = 0; for (const p of P) s += suelo(p[0], p[1]); return s / P.length; };
  /* paño de muro entre a y b (la cara exterior a la derecha del avance); f: separación hacia fuera */
  const pano = (B, a, b, z0, z1, col, k, f) => { const d = un(a, b), L = dist(a, b), o = f || 0, a2 = [a[0] + d[1] * o, a[1] - d[0] * o], b2 = [b[0] + d[1] * o, b[1] - d[0] * o]; B.quad(p3(a2, z0), p3(b2, z0), p3(b2, z1), p3(a2, z1), [0, z0 / k, L / k, z0 / k, L / k, z1 / k, 0, z1 / k], col); };
  const muros = (B, P, zT, col, k, sin) => { const n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if (dist(a, b) > .05 && !(sin && sin.includes(i))) pano(B, a, b, sueloMin(a, b) - .6, zT, col, k); } };
  /* carro de verdad: perfil lateral extruido, franja de vidrio y ruedas, todo en una malla de color por vértice */
  const COLS = ['#e9e9e6', '#3b3f44', '#b9bdbf', '#8e2a2c', '#2c4a78', '#dfe0dd', '#6d7174'].map(rgb), VID = rgb('#1f272d'), RUE = rgb('#17181a'), Ba = O.buf(M.auto, true), Br = O.buf(M.auto, false);
  const perfil = (B, p, d, z, an, P, col) => { const n = [d[1], -d[0]], q = (u, h, w) => [p[0] + d[0] * u + n[0] * w, p[1] + d[1] * u + n[1] * w, z + h], m = P.length, c = [P.reduce((s, e) => s + e[0], 0) / m, P.reduce((s, e) => s + e[1], 0) / m]; for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % m], w = an / 2; B.quad(q(a[0], a[1], w), q(b[0], b[1], w), q(b[0], b[1], -w), q(a[0], a[1], -w), null, col); for (const s of [w, -w]) B.tri(q(a[0], a[1], s), q(b[0], b[1], s), q(c[0], c[1], s), null, col); } };
  const auto = (p, d, k) => { const z = suelo(p[0], p[1]) + .06, col = typeof k === 'number' ? COLS[k % COLS.length] : k; perfil(Ba, p, d, z, 1.72, [[-2, .3], [2, .3], [2.03, .62], [1.88, .8], [1.05, .93], [-1.75, .97], [-2, .82]], col); perfil(Ba, p, d, z, 1.46, [[-1.72, .9], [1.02, .9], [.32, 1.4], [-1.05, 1.42]], VID); perfil(Br, p, d, z, 1.4, [[-1.12, 1.41], [.36, 1.39], [.2, 1.46], [-.98, 1.48]], col); for (const u of [-.32]) perfil(Br, p, d, z, 1.5, [[u - .06, .9], [u + .06, .9], [u + .05, 1.42], [u - .05, 1.42]], col);
    for (const u of [-1.25, 1.25]) perfil(Br, p, d, z - .03, 1.76, [0, 1, 2, 3, 4, 5, 6, 7].map(i => [u + Math.cos(i * .7854) * .31, .31 + Math.sin(i * .7854) * .31]), RUE); };
  /* calca centrada en c, de cara a n, con el pie en z0 */
  const calca = (k, c, n, w, h, z0, f) => { const d = [-n[1], n[0]], o = f === undefined ? .04 : f, q = s => [c[0] + d[0] * w / 2 * s + n[0] * o, c[1] + d[1] * w / 2 * s + n[1] * o]; Bc.quad(p3(q(-1), z0), p3(q(1), z0), p3(q(1), z0 + h), p3(q(-1), z0 + h), A.uv(k)); };
  const TODOS = CUERPOS.map(c => ({ P: c.P, z: 1400 + c.z, H: c.H })).concat([{ P: NAVE, z: 1435 }, { P: TORRE, z: 1442 }, { P: ALA, z: 1440 }, { P: FAJA, z: 1431 }]);
  const tapado = (p, z, yo) => TODOS.some(q => q.P !== yo && q.z > z && dentro(p[0], p[1], q.P) && !(q.H && dentro(p[0], p[1], q.H)));
  let nv = 0; const filas = (P, zP, zT, V, sin, yo) => { const n = P.length; for (let i = 0; i < n; i++) { if (sin && sin.includes(i)) continue; const a = P[i], b = P[(i + 1) % n], L = dist(a, b), d = un(a, b), nr = [d[1], -d[0]];
    for (const [k, w, h, z, paso] of V) { if (zP + z + h > zT - .2) continue; const m = Math.floor((L - .5) / paso); for (let q = 0; q < m; q++) { const u = L / 2 + (q - (m - 1) / 2) * paso, c = [a[0] + d[0] * u, a[1] + d[1] * u]; if (tapado([c[0] + nr[0] * .7, c[1] + nr[1] * .7], zP + z, yo || P) || zP + z < suelo(c[0] + nr[0], c[1] + nr[1]) + .2) continue; const kk = k === 'vn' ? ['vn', 'vn2', 'vn3', 'vn2'][(hash(++nv * 1.7) * 4) | 0] : k === 'cin' ? (hash(++nv * 2.3) < .45 ? 'cin' : 'cin2') : k; calca(kk, c, nr, w, h, zP + z); } } } };
  /* albardilla: remate de los antepechos */
  const albardilla = (P, z, mat) => { const n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if (dist(a, b) > .3) beam(O.parts, p3(a, z), p3(b, z), .3, .12, mat || O.M.piedra, false); } };

  /* ── 1. suelos: una losa de fondo bajo todo lo pavimentado y encima cada piso ── */
  const mat = { con: [S.con, 4], asf: [S.asf, 4], ado: [S.ado, 3] };
  for (const [P, m, dz] of LOSAS) O.losa(ccw(P), null, dz, mat[m][0], mat[m][1], null, 6);
  O.losa(pl(9057), null, .05, S.con, 4); O.losa(ccw([v(171), v(173), [4479.8, 4611.6], v(183), [4486, 4617.5], [4478.4, 4621], [4466.4, 4602.6]]), null, .04, S.con, 4, null, 6);
  O.losa(ccw(HSM_PATIOS[0].slice(0, 4).map(p => [p[0], p[1]])), null, .05, S.pas, 4); O.losa(ccw([[4550.6, 4630], [4553.8, 4639.6], [4558.6, 4639.6], [4558.6, 4623.4]]), null, .05, S.con, 4);
  /* senda de la portería de la carrera 19 al hospital, junto a la nave de dos pisos */
  O.cinta([[4445.6, 4579.6], [4452.6, 4576], [4470.6, 4563.8], [4486, 4556.4]], 1.1, .09, S.con, 2);

  /* ── 2. los cuerpos ── */
  for (const e of CUERPOS) { const P = e.P, zT = 1400 + e.z, zP = piso(P), [mr, tl] = RO[e.t], cj = caja(P); if (areaP(P) < 0) console.warn('hospitalsm: contorno horario', e.n);
    muros(Bm, P, zT, C[e.c], 4); if (e.H) { const h = ccw(e.H.map(p => [p[0], p[1]])).reverse(); muros(Bm, h, zT, C[e.c], 4); O.tapa(P, [h], zT - .35, mr, tl, cj); albardilla(h, zT); } else if (e.n === 'nuevo') { const h = ccw(HSM_PATIOS[2].slice(0, 4).map(p => [p[0], p[1]])).reverse(); muros(Bm, h, zT, C.gri, 4); O.tapa(P, [h], zT - .35, mr, tl, cj); albardilla(h, zT); } else if (e.t === 'azul') O.cuatroAguas(P, null, zT - .3, mr, tl, cj, { pend: .1, alto: .9, malla: 4 }); else O.tapa(P, null, zT - .3, mr, tl, cj);
    filas(P, zP, zT, e.v, e.sin); albardilla(P, zT, e.c === 'azp' ? M.azp : null);
    for (const [i, t0, t1] of e.az || []) { const a = P[i], b = P[(i + 1) % P.length], d = un(a, b), L = dist(a, b), q = t => [a[0] + d[0] * Math.min(t, L), a[1] + d[1] * Math.min(t, L)]; pano(Bm, q(t0), q(t1), sueloMin(q(t0), q(t1)) - .3, zT - .06, C.azp, 4, .025); }
    e.zP = zP; }
  const cu = n => CUERPOS.find(e => e.n === n);
  /* pilastras azules del muro bajo de la carrera 19A */
  for (const p of [[4559.75, 4622], [4559.95, 4630.5], [4560.1, 4637.5]]) box(O.parts, p, suelo(p[0], p[1]) - .3, .32, .34, 1433.25 - suelo(p[0], p[1]) + .3, [0, 1], M.azb);
  /* frente del bloque nuevo sobre urgencias: ventana corrida en el piso alto, puerta y ventanas de reja abajo */
  { const P = cu('nuevo').P, a = P[4], b = P[5], d = un(a, b), nr = [d[1], -d[0]], z = suelo(4558, 4600) + .08, q = u => [a[0] + d[0] * u, a[1] + d[1] * u]; calca('cor', q(4.3), nr, 3, 1.5, z + 5.3, .05); calca('cor', q(7.3), nr, 3, 1.5, z + 5.3, .05); calca('rej', q(1.5), nr, 1.5, 1.25, z + 1, .06); calca('pta', q(5), nr, 1.5, 2.3, z, .05); calca('rej', q(7.7), nr, 2.6, 1.35, z + 1, .05); calca('per', q(3.4), nr, .8, 1, z + 1.1, .05); }
  /* máquinas del aire en la cubierta del vestíbulo */
  { const d = un([4524, 4627], [4536, 4646]); for (const [x, y, w, l, h] of [[4529.5, 4632.5, 1.6, 3.4, 1.3], [4532.3, 4637.4, 1.8, 4.2, 1.6], [4527, 4637, 1.4, 2.2, 1.1], [4530, 4642.4, 1.5, 3, 1.3], [4523.6, 4634.4, 1.3, 1.6, 1]]) { box(O.parts, [x, y], 1432.3, l, w, h, d, M.bla); box(O.parts, [x, y], 1432.3 + h, l * .6, w * .6, .12, d, M.neg, false); } beam(O.parts, [4525.4, 4634.4, 1432.9], [4533, 4641.6, 1432.9], .5, .4, M.pla); }

  /* ── 3. urgencias: puerta de acero, rótulo rojo y marquesina de cercha negra con lámina azul ── */
  { const d = un(LU, LV), nr = [d[1], -d[0]], c = [(LU[0] + LV[0]) / 2, (LU[1] + LV[1]) / 2], z = suelo(c[0] + 1, c[1]) + .08; calca('acero', c, nr, 3.3, 2.4, z, .05); calca('urg', c, nr, 4.1, .62, z + 2.75, .09);
    const Q = [LU, LR, [4560.5, 4589.8], [4560.5, 4606.2], [4559.3, 4606], LV], zq = z + 4.35; O.tapa(Q, null, zq + .5, M.azul, 2.6, caja(Q)); O.tapa(Q, null, zq + .46, M.azc, 2.6, caja(Q));
    const cer = (a, b) => { const n = Math.max(2, Math.round(dist(a, b) / 1.1)), q = (t, dz) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), zq + dz]; beam(O.parts, q(0, .42), q(1, .42), .1, .1, M.neg, false); beam(O.parts, q(0, -.12), q(1, -.12), .1, .1, M.neg, false); for (let k = 0; k < n; k++) beam(O.parts, q(k / n, k % 2 ? .42 : -.12), q((k + 1) / n, k % 2 ? -.12 : .42), .05, .05, M.neg, false); };
    cer(LR, Q[2]); cer(Q[2], Q[3]); cer(Q[3], Q[4]); cer([4550.8, 4594.6], [4560.5, 4594.6]); cer([4555.2, 4600.8], [4560.5, 4600.8]);
    beam(O.parts, p3(LR, zq + .56), p3(Q[2], zq + .56), .16, .2, M.azul, false); beam(O.parts, p3(Q[2], zq + .56), p3(Q[3], zq + .56), .16, .2, M.azul, false);
    for (const p of [[4560.3, 4590.2], [4560.3, 4605.6]]) cyl(O.parts, p, suelo(p[0], p[1]) - .3, .1, .1, zq + .3 - suelo(p[0], p[1]), M.neg, 8);
    LUCES.push([4556, 4594, z], [4558, 4602, z]);
    /* ambulancia bajo la marquesina y un taxi */
    const amb = (p, e) => { const s = suelo(p[0], p[1]) + .06; box(O.parts, [p[0] - e[0] * .5, p[1] - e[1] * .5], s + .45, 3.9, 2, 1.95, e, M.bla); box(O.parts, [p[0] + e[0] * 2.2, p[1] + e[1] * 2.2], s + .45, 1.5, 1.9, 1.05, e, M.bla); box(O.parts, [p[0] + e[0] * 1.75, p[1] + e[1] * 1.75], s + 1.5, .7, 1.8, .7, e, M.neg); box(O.parts, [p[0] - e[0] * .5, p[1] - e[1] * .5], s + 1.15, 3.94, 2.04, .22, e, M.rojo, false); box(O.parts, [p[0] + e[0] * 1.2, p[1] + e[1] * 1.2], s + 2.4, .35, 1.3, .18, e, M.rojo, false); box(O.parts, p, s + .32, 4.6, 1.8, .18, e, M.neg, false); for (const u of [-1.5, 1.9]) perfil(Br, [p[0] + e[0] * u, p[1] + e[1] * u], e, s - .06, 2.02, [0, 1, 2, 3, 4, 5, 6, 7].map(i => [Math.cos(i * .7854) * .36, .36 + Math.sin(i * .7854) * .36]), RUE); for (const n of [[e[1], -e[0]], [-e[1], e[0]]]) calca('cruz', [p[0] - e[0] * .5 + n[0], p[1] - e[1] * .5 + n[1]], n, 1.6, .7, s + 1.5, .05); };
    amb([4556.6, 4581.8], un([4551, 4579], [4556, 4586])); const t = [4557.6, 4598.6], e = [.15, .99], s = suelo(t[0], t[1]) + .06; auto(t, e, rgb('#eebd18')); box(O.parts, [t[0] - e[0] * .3, t[1] - e[1] * .3], s + 1.47, .22, .6, .16, e, M.bla, false); }

  /* ── 4. pórtico de la entrada: dos machones azules, viga con el nombre y vestíbulo de vidrio ── */
  { const e = s2(21494), a = v(226), b = v(225), d = un(b, a), nr = [-d[1], d[0]], n = (nr[0] + nr[1]) > 0 ? nr : [-nr[0], -nr[1]], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z = suelo(c[0] + n[0] * 5, c[1] + n[1] * 5) + .07, w = 6.4, p = (u, o) => [c[0] + d[0] * u + n[0] * o, c[1] + d[1] * u + n[1] * o]; HOSM.portico = { c, n, z, planta: e };
    box(O.parts, p(0, 4.2), z + 3.05, w, 8.6, .5, d, M.azp); box(O.parts, p(0, 4.2), z + 3.55, w - .5, 8, .08, d, M.bla, false);
    for (const u of [-w / 2, w / 2]) { box(O.parts, p(u, 8.3), z - .3, .8, .8, 5.6, d, M.azp); box(O.parts, p(u, 4), z - .3, .4, .4, 3.4, d, M.azp); }
    box(O.parts, p(0, 8.2), z + 3.55, w - .7, .35, 1.35, d, M.azp); calca('smo', p(0, 8.38), n, 5, 1, z + 3.75, .03); calca('vest', p(0, .15), n, 5.6, 2.8, z, .05); LUCES.push([p(0, 5)[0], p(0, 5)[1], z], [p(0, 13)[0], p(0, 13)[1], z]);
    /* materas azules y jardineras de la plazoleta */
    for (const [u, o] of [[4.2, 9.6], [4.2, 11.6], [4.2, 13.6]]) { const q = p(u, o); if (dentro(q[0], q[1], PLAZA)) { box(O.parts, q, suelo(q[0], q[1]), .8, .8, .8, d, M.azb); cyl(O.parts, q, suelo(q[0], q[1]) + .8, .5, .3, .7, M.verde, 7); } }
    for (const [P, h] of [[[[4541.6, 4668.4], [4540.4, 4665.9], [4547, 4663.3], [4548.2, 4665.6]], .5], [[[4551.8, 4662.2], [4551.4, 4660.4], [4559.4, 4657.6], [4559.5, 4659.6]], .55], [[[4534.6, 4670.6], [4530, 4664.3], [4531.8, 4663.3], [4536.4, 4669.8]], .45]]) { const n = P.length, B = O.buf(M.seto, false), Q = ccw(P); for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n], za = suelo(a[0], a[1]), zb = suelo(b[0], b[1]), l = dist(a, b) / 2.2; beam(O.parts, p3(a, za + .08), p3(b, zb + .08), .16, .3, M.hor, false); B.quad(p3(a, za - .1), p3(b, zb - .1), p3(b, zb + h), p3(a, za + h), [0, 0, l, 0, l, .3, 0, .3]); } const zs = Q.map(p => suelo(p[0], p[1]) + h); B.quad(p3(Q[0], zs[0]), p3(Q[1], zs[1]), p3(Q[2], zs[2]), p3(Q[3], zs[3]), [0, 0, 2, 0, 2, 1, 0, 1]); } }

  /* ── 5. nave de dos pisos con pórtico de columnas ── */
  { const cj = caja(NAVE), zP = piso(NAVE) + .15, ze = 1434.2, dir = (() => { const q = cj.pt(1, 0), w = NAVE[0]; return (q[0] - cj.cx) * (w[0] - cj.cx) + (q[1] - cj.cy) * (w[1] - cj.cy) > 0 ? 1 : -1; })();   /* +u: hacia la carrera 19 */
    const f = (u, w) => cj.pt(u * dir, w), sud = (() => { const q = f(0, cj.W / 2), r = [4470, 4560]; return dist(q, r) < dist(f(0, -cj.W / 2), r) ? 1 : -1; })(), L2 = cj.L / 2, W2 = cj.W / 2, g = (u, w) => f(u, w * sud);   /* +w: hacia el parqueadero */
    const N = ccw([g(L2 - 1.7, W2 - 2), g(-L2, W2 - 2), g(-L2, -W2), g(L2 - 1.7, -W2)]); O.losa(ccw([g(L2, W2), g(-L2, W2), g(-L2, -W2), g(L2, -W2)]), null, .12, S.con, 4);
    muros(Bm, N, ze + .3, C.bla, 4); filas(N, zP, ze + .3, [['osc', .95, 1.05, 4.9, 2.6], ['osc', .95, 1.05, 1.3, 5.2]], null, NAVE);
    for (let i = 0; i < 4; i++) { const a = N[i], b = N[(i + 1) % 4]; pano(Bm, a, b, zP + 3.7, zP + 4.1, C.azm, 4, .03); }
    const zr = O.dosAguas(cj, ze, M.gris, 3, 1, null, { vuelo: .5, pend: .13 });
    for (const u of [L2 - .02, -L2 + .02]) Bm.tri(p3(g(u, W2), ze), p3(g(u, -W2), ze), p3(g(u, 0), zr), [0, 0, 4, 0, 2, 1], C.azm);
    const du = un(g(0, 0), g(1, 0)); for (let k = 0; k < 4; k++) { const q = g(L2 - .45, lerp(W2 - .4, -W2 + .4, k / 3)); box(O.parts, q, suelo(q[0], q[1]) - .3, .95, .6, ze - suelo(q[0], q[1]) + .3, du, M.hor); }
    const nc = Math.round(cj.L / 5.2); for (let k = 1; k <= nc; k++) { const q = g(L2 - .45 - k * (cj.L - .9) / nc, W2 - .4); box(O.parts, q, suelo(q[0], q[1]) - .3, .6, .7, ze - suelo(q[0], q[1]) + .3, du, M.hor); beam(O.parts, p3(q, ze - .25), p3(g(L2 - .45 - k * (cj.L - .9) / nc, W2 - 2), ze - .25), .35, .4, M.hor, false); }
    for (const w of [W2 + .3, -W2 - .3]) beam(O.parts, p3(g(L2 + .4, w), ze - .1), p3(g(-L2 - .4, w), ze - .1), .28, .3, M.hor);
    /* ductos plateados y ojo de buey del frente, y aviso del hospital sobre marco */
    { const q = g(L2 - 1.2, -W2 + 3.1), z = suelo(q[0], q[1]); box(O.parts, q, z, 1, 1.5, 2.5, du, M.pla); beam(O.parts, p3(q, z + 2.6), p3(g(L2 - 1.4, -W2 + 5), z + 2.6), .8, .8, M.pla, false); const a = g(L2 - .2, W2 + 2.6), b = g(L2 - .2, W2 + 6.2); for (const p of [a, b]) cyl(O.parts, p, suelo(p[0], p[1]) - .3, .07, .07, 5.6, M.hor, 6); const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], zc = suelo(c[0], c[1]) + 4.1; box(O.parts, c, zc, .12, 3.9, 1.2, du, M.bla); calca('hsp', c, du, 3.9, 1.13, zc + .03, .08); calca('hsp', c, [-du[0], -du[1]], 3.9, 1.13, zc + .03, .08); } }
  /* tanque elevado de concreto con paños azules, detrás de la nave */
  { const P = [[4474, 4565.2], [4470.9, 4560.9], [4479.3, 4555.2], [4482.3, 4559.5]], zT = 1435.9; muros(Bm, P, zT, C.con, 4); for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], d = un(a, b), L = dist(a, b); pano(Bm, [a[0] + d[0] * .7, a[1] + d[1] * .7], [a[0] + d[0] * (L - .7), a[1] + d[1] * (L - .7)], 1433.1, zT - .5, C.azm, 4, .04); } O.tapa(P, null, zT, M.gris, 3, caja(P)); albardilla(P, zT); }

  /* ── 6. nave blanca con faja volada de ladrillo ── */
  { const cj = caja(FAJA), z = piso(FAJA), zT = 1431.2, n = 4, Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => cj.pt(a * (cj.L / 2 - 1), b * (cj.W / 2 - 1))), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => cj.pt(a * cj.L / 2, b * cj.W / 2)); muros(Bm, Q, z + 2.3, C.bla, 4); filas(Q, z, z + 2.4, [['rej', 2, 1.05, 1, 3]], null, FAJA); for (let i = 0; i < n; i++) pano(Bl, P[i], P[(i + 1) % n], z + 2, zT, null, 2.4); O.tapa(P, null, z + 2.02, M.gris, 3, cj); O.tapa(P, null, zT - .25, M.blanca, 2.6, cj); albardilla(P, zT, M.lad2); }

  /* ── 7. Secretaría de Salud: torre de cuatro pisos y ala de tres ── */
  { const zb = piso(TORRE) + .3, zT = 1441.6, zA = 1439.9, zp = piso(ALA) + .2;
    muros(Bl, ALA, zA, null, 2.4); muros(Bl, TORRE, zT, null, 2.4); O.tapa(ALA, null, zA - .4, M.gris, 3, caja(ALA)); O.tapa(TORRE, null, zT - .4, M.gris, 3, caja(TORRE));
    const faja = (P, z0, z1, c, f) => { for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = un(a, b); if (dist(a, b) > .4 && !tapado([m[0] + d[1] * .6, m[1] - d[0] * .6], z1 + (P === ALA ? 0 : -3), P)) pano(Bm, a, b, z0, z1, c, 4, f); } };
    faja(ALA, zA - 1.7, zA, C.con, .05); faja(ALA, zA - 1.95, zA - 1.78, C.azm, .06); faja(ALA, zA - 5.65, zA - 5.48, C.azm, .05); faja(TORRE, zT - 1.3, zT, C.con, .05); for (const h of [3.45, 6.7, 9.9]) faja(TORRE, zb + h, zb + h + .14, C.azm, .05);
    filas(ALA, zp, zA, [['cin', 3.6, 1.8, 8.6, 3.6], ['cin', 3.6, 1.8, 4.9, 3.6], ['cin', 3.6, 1.8, 1, 3.6]]); albardilla(ALA, zA + .02, M.hor); albardilla(TORRE, zT + .02, M.hor);
    /* almenas en punta sobre el remate del ala */
    for (let i = 0; i < ALA.length; i++) { const a = ALA[i], b = ALA[(i + 1) % ALA.length], L = dist(a, b), d = un(a, b), m = Math.floor(L / 5.4), nr = [d[1], -d[0]]; for (let k = 0; k < m; k++) { const u = L * (k + .5) / m, q = (s, o) => [a[0] + d[0] * (u + s) + nr[0] * o, a[1] + d[1] * (u + s) + nr[1] * o]; if (tapado(q(0, .7), zA - .5, ALA)) continue; for (const o of [.08, -.3]) Bm.tri(p3(q(-1, o), zA), p3(q(1, o), zA), p3(q(0, o), zA + 1), [0, 0, .5, 0, .25, .3], C.con); Bm.quad(p3(q(-1, .08), zA), p3(q(0, .08), zA + 1), p3(q(0, -.3), zA + 1), p3(q(-1, -.3), zA), null, C.con); Bm.quad(p3(q(0, .08), zA + 1), p3(q(1, .08), zA), p3(q(1, -.3), zA), p3(q(0, -.3), zA + 1), null, C.con); } }
    /* torre: cara de la carrera 19 (lado 4), con piso bajo blanco, balcones de concreto, marquesina y aviso */
    const a = TORRE[4], b = TORRE[0], d = un(a, b), nr = [d[1], -d[0]], L = dist(a, b), q = (u, o) => [a[0] + d[0] * u + nr[0] * (o || 0), a[1] + d[1] * u + nr[1] * (o || 0)]; HOSM.torre = { q: q(L / 2, 0), nr, zb };
    pano(Bm, a, b, suelo(a[0], a[1]) - .3, zb + 3.3, C.blc, 4, .04); calca('no', q(2, 0), nr, 1.5, 1.3, zb + 1, .07); calca('vest', q(5.2, 0), nr, 2.6, 2.4, zb, .07); calca('no', q(9, 0), nr, 2.6, 1.35, zb + .9, .07); box(O.parts, q(5.2, .12), zb + 2.45, 3.7, .12, 1.07, d, M.bla); calca('hsm', q(5.2, .2), nr, 3.7, 1.06, zb + 2.46, .02);
    for (let k = 1; k < 4; k++) { const z = zb + k * 3.3; for (const u of [4, 9.4]) { box(O.parts, q(u, .55), z + .35, u > 5 ? 3 : 1.8, 1.1, 1.05, d, M.hor); calca('no', q(u, 0), nr, u > 5 ? 2.8 : 1.6, 1.5, z + 1.45, .06); } calca('osc', q(1.5, 0), nr, 1, 1.2, z + 1.2, .06); }
    { const zm = zb + 3.95, c0 = q(1.4, 2.7), c1 = q(9.4, 2.7), e0 = q(1.4, 0), e1 = q(9.4, 0); O.buf(T.plast, false).quad(p3(e0, zm + .5), p3(c0, zm + .15), p3(c1, zm + .15), p3(e1, zm + .5)); beam(O.parts, p3(c0, zm), p3(c1, zm), .12, .22, M.neg); for (let k = 0; k <= 5; k++) { const u = 1.4 + k * 1.6; beam(O.parts, p3(q(u, 0), zm + .36), p3(q(u, 2.7), zm + .02), .07, .12, M.neg, false); beam(O.parts, p3(q(u, 0), zm - .4), p3(q(u, 2.2), zm), .05, .05, M.neg, false); } }
    /* escalera acristalada en el chaflán, y ventanas del costado norte */
    { const e = TORRE[0], f = TORRE[1], g = un(e, f), m = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2]; calca('cort', m, [g[1], -g[0]], Math.min(4.1, dist(e, f) - .1), zT - 1.4 - zb, zb, .05); }
    { const e = TORRE[3], f = TORRE[4], g = un(e, f), M2 = dist(e, f), nn = [g[1], -g[0]]; for (let k = 0; k < 4; k++) for (const u of [M2 * .3, M2 * .62]) calca('no', [e[0] + g[0] * u, e[1] + g[1] * u], nn, 1.5, 1.15, zb + 1.2 + k * 3.3, .05); }
    { const e = TORRE[1], f = TORRE[2], g = un(e, f), nn = [g[1], -g[0]], M2 = dist(e, f); for (let k = 0; k < 4; k++) for (const u of [2.6, M2 - 2.6]) calca('no', [e[0] + g[0] * u, e[1] + g[1] * u], nn, 1.7, 1.1, zb + 1.2 + k * 3.3, .05); }
    /* terraza de la entrada: muro de mosaico, gradas y jardinera de palmas */
    { const m = q(3.4, 5.1), z = suelo(m[0], m[1]); box(O.parts, m, z - .3, 4.5, .28, 1.55, d, M.hor); calca('mos', q(3.4, 5.24), nr, 4.4, 1.1, z + .1, .02); calca('mos', q(3.4, 4.96), [-nr[0], -nr[1]], 4.4, 1.1, z + .1, .02); for (let k = 0; k < 3; k++) { const p = q(7.4, 5 + k * .34), s = suelo(p[0], p[1]); box(O.parts, p, s - .2, 3, .36, .42 - k * .1, d, M.lad2, false); } LUCES.push([q(5, 3)[0], q(5, 3)[1], zb]); } }
  /* quioscos hexagonales de cubierta blanca, con antepecho de ladrillo */
  for (const c of HEXS) { const z = suelo(c[0], c[1]), h = z + 3.5, q = (k, r) => [c[0] + Math.cos(k * Math.PI / 3) * r, c[1] + Math.sin(k * Math.PI / 3) * r], B = O.buf(M.blanca); O.losa([0, 1, 2, 3, 4, 5].map(k => q(k, RHEX - .5)), null, .14, M.bald, 3);
    for (let k = 0; k < 6; k++) { const a = q(k, RHEX), b = q(k + 1, RHEX); B.tri(p3(a, h + .5), p3(b, h + .5), p3(c, h + 1.5), [0, 0, 2.6, 0, 1.3, 2.4]); pano(Bm, a, b, h, h + .52, C.blc, 4); const e = q(k, RHEX - .7), f = q(k + 1, RHEX - .7); cyl(O.parts, e, z - .3, .13, .13, 3.9, M.hor, 6); if (k % 3) pano(Bl, e, f, z - .3, z + 1.05, null, 2.4); } LUCES.push([c[0], c[1], z]); }
  /* portería de la Secretaría: caseta de concreto con alero, murete y portones blancos sobre la carrera 19 */
  { const L = [[4424, 4537.2], [4415.4, 4523.2], [4410, 4512.2]], c = [4416.6, 4519.6], z = suelo(c[0], c[1]), d = un(L[1], L[2]); box(O.parts, c, z - .3, 2.4, 2.4, 2.9, d, M.hor); box(O.parts, c, z + 1.1, 2.46, 2.46, .95, d, M.neg, false); box(O.parts, c, z + 2.6, 3.8, 3.8, .8, d, M.hor);
    for (let i = 0; i < 2; i++) { const a = L[i], b = L[i + 1], g = un(a, b), n = Math.round(dist(a, b) / 2.6); for (let k = 0; k < n; k++) { const e = [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)], f = [lerp(a[0], b[0], (k + 1) / n), lerp(a[1], b[1], (k + 1) / n)], ze = suelo(e[0], e[1]), zf = suelo(f[0], f[1]), puerta = (i === 0 && (k === 3 || k === 4)) || (i === 1 && (k === 2 || k === 3)); if (!puerta) beam(O.parts, p3(e, ze + .2), p3(f, zf + .2), .24, 1, M.bla); O.buf(puerta ? M.barr : M.malla, false).quad(p3(e, ze + (puerta ? .1 : .7)), p3(f, zf + (puerta ? .1 : .7)), p3(f, zf + 2.3), p3(e, ze + 2.3), puerta ? [0, 0, 2.6, 0, 2.6, 1, 0, 1] : [0, 0, 4, 0, 4, 2.4, 0, 2.4]); cyl(O.parts, e, ze - .3, .09, .09, 2.8, M.bla, 6, false); beam(O.parts, p3(e, ze + 2.45), [e[0] - g[1] * .4, e[1] + g[0] * .4, ze + 2.85], .14, .14, M.verde, false); } } }

  /* ── 8. menores: tanques, quiosco redondo, depósito, planta de gases, parqueadero de motos y portería peatonal ── */
  for (const [x, y] of [[4549.6, 4564.6], [4550.4, 4560.2]]) { const z = suelo(x, y); cyl(O.parts, [x, y], z - .3, 2, 2, .6, M.hor, 18); cyl(O.parts, [x, y], z + .3, 1.75, 1.75, 4.1, M.tan, 20); for (let k = 1; k < 5; k++) cyl(O.parts, [x, y], z + .3 + k * .8, 1.79, 1.79, .06, M.azb, 20, false); cyl(O.parts, [x, y], z + 4.4, 1.75, .3, .45, M.tan, 20); }
  { const c = [4546.6, 4567.6], z = suelo(c[0], c[1]); for (const [a, b] of [[-.8, -.8], [.8, -.8], [.8, .8], [-.8, .8]]) beam(O.parts, [c[0] + a, c[1] + b, z], [c[0] + a, c[1] + b, z + 5.4], .09, .09, M.amar, false); for (const h of [1.5, 3, 4.5, 5.4]) for (const [a, b, e, f] of [[-.8, -.8, .8, -.8], [.8, -.8, .8, .8], [.8, .8, -.8, .8], [-.8, .8, -.8, -.8]]) beam(O.parts, [c[0] + a, c[1] + b, z + h], [c[0] + e, c[1] + f, z + h], .06, .06, M.amar, false); beam(O.parts, [c[0] + 3, c[1] - 1.4, z + 4.7], [c[0] + .6, c[1], z + 4.7], .8, .06, M.amar, false); }
  { const o = centro(s2(21415)), c = [o[0], o[1] + 1.2], z = suelo(c[0], c[1]); cyl(O.parts, c, z - .2, 3, 3, .34, M.hor, 20, false); cyl(O.parts, c, z + 2.6, 3.3, .2, 1.1, M.lad2, 18); for (let k = 0; k < 6; k++) cyl(O.parts, [c[0] + Math.cos(k * 1.0472) * 2.6, c[1] + Math.sin(k * 1.0472) * 2.6], z, .1, .1, 2.7, O.M.madera, 6); }
  { const P = [[4550.2, 4540.4], [4555.4, 4540.4], [4555.8, 4553.6], [4550.6, 4553.8]], z = piso(P); muros(Bm, P, z + 2.8, C.blc, 4); O.tapa(P, null, z + 2.7, M.azc, 2.6, caja(P)); filas(P, z, z + 2.8, [['per', .95, 1, 1.2, 3]]); albardilla(P, z + 2.8); }
  { const c = [4472.6, 4607.2], z = suelo(c[0], c[1]), d = un([4463.8, 4601.8], [4475.1, 4619.9]), q = (u, o) => [c[0] + d[0] * u + d[1] * o, c[1] + d[1] * u - d[0] * o]; for (let k = 0; k < 7; k++) { const p = q(-1.5 + k * .5, 0); cyl(O.parts, p, z + .1, .13, .13, 1.5, k % 2 ? M.verde : M.bla, 8, false); } beam(O.parts, p3(q(-2, -.3), z + 1.7), p3(q(2, -.3), z + 1.7), .1, .1, M.neg, false); beam(O.parts, p3(q(-2, -.3), z + .8), p3(q(2, -.3), z + .8), .1, .1, M.neg, false); for (const u of [-2, 0, 2]) beam(O.parts, p3(q(u, -.3), z), p3(q(u, -.3), z + 1.8), .1, .1, M.neg, false); }
  const moto = (p, d, m) => { const z = suelo(p[0], p[1]) + .05; for (const u of [-.62, .62]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.29, .29, .1, 9), M.neg); w.rotation.set(Math.PI / 2, 0, 0); w.rotation.order = 'YXZ'; w.rotation.y = Math.atan2(d[1], d[0]); w.position.set(p[0] + d[0] * u, z + .29, -(p[1] + d[1] * u)); w.updateMatrix(); w.matrixAutoUpdate = false; O.parts.add(w); } box(O.parts, p, z + .35, 1, .26, .42, d, m, false); box(O.parts, [p[0] - d[0] * .25, p[1] - d[1] * .25], z + .77, .7, .28, .1, d, M.neg, false); beam(O.parts, [p[0] + d[0] * .45 - d[1] * .33, p[1] + d[1] * .45 + d[0] * .33, z + 1], [p[0] + d[0] * .45 + d[1] * .33, p[1] + d[1] * .45 - d[0] * .33, z + 1], .05, .05, M.neg, false); };
  { const P = s2(21438), cj = caja(P); O.cobertizo(P, { m: 'roja', h: 2.35, paso: 4 }); const d = [-cj.uy, cj.ux]; for (let k = 0; k < 13; k++) if (R() < .9) moto(cj.pt(-cj.L / 2 + .8 + k * 1.05, 0), d, [M.neg, M.rojo, M.azb, O.M.oscuro, M.pla][(R() * 5) | 0]); }
  { const P = [[4454.3, 4576.9], [4456.4, 4579.8], [4453.9, 4581.6], [4451.8, 4578.9]], z = piso(P); muros(Bm, P, z + 2.5, C.azp, 4); O.tapa(P, null, z + 2.5, M.blanca, 2.6, caja(P)); albardilla(P, z + 2.52, M.bla); const d = un(P[3], P[0]); calca('no', [(P[3][0] + P[0][0]) / 2, (P[3][1] + P[0][1]) / 2], [d[1], -d[0]], 1.7, .9, z + 1.1); }
  /* pasillo cubierto en arco desde la portería hasta la nave */
  { const a = [4455.4, 4577.4], b = [4469, 4567.6], d = un(a, b), n = [d[1], -d[0]], B = O.buf(M.blanca, true), L = dist(a, b), q = (u, w) => [a[0] + d[0] * u + n[0] * w, a[1] + d[1] * u + n[1] * w], z = suelo(...q(L / 2, 0)) + 2.35; for (let k = 0; k < 6; k++) { const t0 = k / 6 * Math.PI, t1 = (k + 1) / 6 * Math.PI, w0 = -Math.cos(t0) * 1.2, w1 = -Math.cos(t1) * 1.2, h0 = z + Math.sin(t0) * .6, h1 = z + Math.sin(t1) * .6; B.quad(p3(q(0, w0), h0), p3(q(L, w0), h0), p3(q(L, w1), h1), p3(q(0, w1), h1), [0, k * .3, L / 2.6, k * .3, L / 2.6, k * .3 + .3, 0, k * .3 + .3]); } for (let u = 0; u <= L + .1; u += L / 4) for (const w of [-1.15, 1.15]) { const p = q(u, w); cyl(O.parts, p, suelo(p[0], p[1]) - .2, .05, .05, z - suelo(p[0], p[1]) + .25, M.bla, 6, false); } }

  /* ── 9. cerramiento: murete azul, postes doblados hacia la calle y, detrás, seto o malla ── */
  const cerca = (P, seto) => { const Bs = O.buf(M.seto), Bk = O.buf(M.malla, false); let s = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L = dist(a, b), n = Math.max(1, Math.round(L / 3)), d = un(a, b); let o = [d[1], -d[0]]; { const m = [(a[0] + b[0]) / 2 + o[0], (a[1] + b[1]) / 2 + o[1]]; if (dentro(m[0], m[1], PREDIO)) o = [-o[0], -o[1]]; }
    for (let k = 0; k < n; k++) { const e = [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)], f = [lerp(a[0], b[0], (k + 1) / n), lerp(a[1], b[1], (k + 1) / n)], ze = suelo(e[0], e[1]), zf = suelo(f[0], f[1]), l = L / n, q = (p, w) => [p[0] - o[0] * w, p[1] - o[1] * w], hA = 2.15 + .2 * hash(s * 3.1), hB = 2.15 + .2 * hash((s + 1) * 3.1);
      beam(O.parts, p3(e, ze + .12), p3(f, zf + .12), .34, .86, M.azb);
      { const p = q(e, .05); beam(O.parts, p3(p, ze + .3), p3(p, ze + 2.45), .16, .16, M.hor, false); beam(O.parts, p3(p, ze + 2.42), [p[0] + o[0] * .38, p[1] + o[1] * .38, ze + 2.86], .14, .14, M.hor, false); }
      beam(O.parts, [e[0] + o[0] * .3, e[1] + o[1] * .3, ze + 2.75], [f[0] + o[0] * .3, f[1] + o[1] * .3, zf + 2.75], .03, .03, M.pla, false);
      if (seto) { const [e1, f1, e2, f2] = [q(e, .16), q(f, .16), q(e, .95), q(f, .95)], u0 = s * 1.21, u1 = u0 + l / 2.2; for (const [g, h] of [[e1, f1], [e2, f2]]) Bs.quad(p3(g, ze - .2), p3(h, zf - .2), p3(h, zf + hB), p3(g, ze + hA), [u0, 0, u1, 0, u1, hB / 2.2, u0, hA / 2.2]); Bs.quad(p3(e1, ze + hA), p3(f1, zf + hB), p3(f2, zf + hB), p3(e2, ze + hA), [u0, 0, u1, 0, u1, .36, u0, .36]); for (const [c, c2, zc, hc, si] of [[e1, e2, ze, hA, k === 0 && i === 0], [f1, f2, zf, hB, k === n - 1 && i === P.length - 2]]) if (si) Bs.quad(p3(c, zc - .2), p3(c2, zc - .2), p3(c2, zc + hc), p3(c, zc + hc), [0, 0, .36, 0, .36, 1, 0, 1]); }
      else Bk.quad(p3(e, ze + .5), p3(f, zf + .5), p3(f, zf + 2.4), p3(e, ze + 2.4), [0, 0, l / .5, 0, l / .5, 3.8, 0, 3.8]);
      s++; } } };
  const porton = (a, b, mt, h) => { const n = Math.max(1, Math.round(dist(a, b) / 2.6)), d = un(a, b); for (let k = 0; k <= n; k++) { const e = [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)], ze = suelo(e[0], e[1]); beam(O.parts, p3(e, ze - .2), p3(e, ze + h + .1), .12, .12, M.pla, false); if (k < n) { const f = [lerp(a[0], b[0], (k + 1) / n), lerp(a[1], b[1], (k + 1) / n)], zf = suelo(f[0], f[1]), l = dist(e, f); O.buf(mt, false).quad(p3(e, ze + .1), p3(f, zf + .1), p3(f, zf + h), p3(e, ze + h), mt === M.barr ? [0, 0, l / 1.05, 0, l / 1.05, 1, 0, 1] : [0, 0, l / .5, 0, l / .5, h / .5, 0, h / .5]); for (const z of [.1, h]) beam(O.parts, p3(e, ze + z), p3(f, zf + z), .07, .07, M.pla, false); } } return d; };
  const enT = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  { const m1 = enT(POR_E, NE, .3); cerca([POR_E, m1], false); cerca([m1, NE], true); cerca([NE, [4560.2, 4643]], true); cerca([[4560.2, 4643], [4560.15, 4627]], false); cerca([[4560.15, 4627], [4560.12, 4620]], true); cerca([[4560.12, 4620], [4560.1, 4607.2]], false); }
  { const m = enT(POR_O, NO, .22); porton(POR_E, enT(POR_E, POR_O, .55), M.malla, 2.3); porton(enT(POR_E, POR_O, .55), POR_O, M.barr, 2.3); cerca([POR_O, m], false); cerca([m, NO], true); }
  cerca([NO, [4499, 4658.3], [4488.2, 4640.4], [4475.1, 4619.9], [4463.8, 4601.8], [4451.4, 4581.8]], true);
  porton([4450.4, 4580], [4447.3, 4575.2], M.barr, 2.3); cerca([[4446.8, 4574.4], [4438.2, 4560.7]], false); cerca([[4438.2, 4560.7], [4431, 4549.2]], true);
  porton([4559.6, 4574.6], [4551, 4574.6], M.barr, 2.2); cerca([[4559.7, 4574], [4558.6, 4534.6], [4546.5, 4533.2], [4535, 4528.8], [4524.8, 4521], [4519.5, 4512], [4517.5, 4508]], true); cerca([[4551, 4574.6], [4547.6, 4576.6]], false);

  /* ── 10. centro comercial: locales, alero con friso, cubierta y parqueadero ── */
  { const zf = [F1.p(0, 0), F1.p(F1.L, 0), F2.p(F2.L, 0)].map(p => suelo(p[0], p[1])), zS = Math.max(...zf) + 3.3, cj = caja(CCP), IN = ccw([F1.p(0, -AL), ESQ, F2.p(F2.L, -AL), [4322.6, 4759.6], [4320.1, 4761.1], [4322.5, 4765]]); HOSM.cc = { zS, zf };
    muros(Bm, IN, zS + .9, C.cre, 4); O.tapa(CCP, null, zS, M.blanca, 2.6, cj); O.tapa(CCP, null, zS + .85, M.gris, 3, cj); { const Q = CCP.filter(p => dist(p, F1.b) > 1 && dist(p, F1.a) > .2); for (let i = 0; i < CCP.length; i++) { const a = CCP[i], b = CCP[(i + 1) % CCP.length]; if (dist(a, F1.b) > 1 && dist(b, F1.b) > 1) pano(Bm, a, b, zS - .05, zS + 1.05, C.cre, 4); } HOSM.cc.trasera = Q.length; }
    O.losa(PLATAF, null, .17, M.bald, 3, null, 5);
    /* friso por tramos: vino en la esquina, gris en las puntas */
    const friso = (F, u0, u1, m) => { const a = F.p(u0, -.12), b = F.p(u1, -.12); box(O.parts, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], zS - .06, u1 - u0, .26, 1.4, F.d, m); }; friso(F1, 0, 14.6, M.fri); friso(F1, 14.6, F1.L + .02, M.vin); friso(F2, 0, 18.4, M.vin); friso(F2, 18.4, F2.L, M.fri);
    /* cubiertas altas del fondo: volumen blanco, lucernario azul y la franja translúcida */
    { const E = [cj.ux, cj.uy], sg = cj.uv(...F2.b)[0] > 0 ? 1 : -1, c = cj.pt(-sg * 1.5, 0); const vb = cj.uv(...F2.p(10, 0))[1] > 0 ? -1 : 1, q = cj.pt(-sg * 5, vb * 3.4); box(O.parts, q, zS + .85, 15, 8.6, 1.25, E, M.bla); O.tapa([[-7, -3.9], [7, -3.9], [7, 3.9], [-7, 3.9]].map(([a, b]) => [q[0] + E[0] * a - E[1] * b, q[1] + E[1] * a + E[0] * b]), null, zS + 2.13, M.azul, 2.6, cj); beam(O.parts, p3(cj.pt(-cj.L / 2 + 1, vb * (cj.W / 2 - 1.4)), zS + 1), p3(cj.pt(cj.L / 2 - 4, vb * (cj.W / 2 - 1.4)), zS + 1), .9, .3, M.bla, false); for (const [u, w] of [[8.5, 2], [10.5, -2], [-11, -5]]) { const p = cj.pt(u, w); box(O.parts, p, zS + .85, 1, .9, 1, E, M.bla); } HOSM.cc.c = c; }
    /* vidrieras: [calca, ancho, desde] a lo largo del muro de fondo */
    const vitr = (F, u0, w, k) => { const c = F.p(u0 + w / 2, -AL), p = suelo(c[0], c[1]) + .17, sig = zS - p; calca(k, c, F.n, w, Math.min(3.1, sig), p, .05); return c; };
    const l1 = dist(F1.p(0, -AL), ESQ); vitr(F1, .15, 10.4, 'd1'); vitr(F1, 10.8, 4.6, 'l2'); vitr(F1, l1 - 4.6, 4.4, 'l3');
    const o2 = (ESQ[0] - F2.a[0]) * F2.d[0] + (ESQ[1] - F2.a[1]) * F2.d[1]; ['l3', 'l0', 'l5', 'la', 'la', 'l4'].forEach((k, i) => vitr(F2, o2 + .15 + i * 4.05, 3.9, k)); vitr(F2, o2 + 24.6, 2.4, 'enr'); vitr(F2, F2.L - 1.5, 1, 'per');
    for (let i = 0; i <= 6; i++) { const p = F2.p(o2 + .1 + i * 4.05, -AL + .1), z = suelo(p[0], p[1]); box(O.parts, p, z, .22, .3, zS - z, F2.d, M.neg, false); }
    /* rótulos del friso */
    const enF = (F, u, k, w, h, dz, f) => calca(k, F.p(u, .01), F.n, w, h, zS + dz, f || .04); enF(F1, 6.4, 'd1r', 1.9, 2.4, -.75, .14); box(O.parts, F1.p(6.4, .07), zS - .75, 1.92, .12, 2.42, F1.d, M.bla, false); enF(F1, 12.4, 'eo', 3.4, 1, .13); enF(F1, 19.6, 'ven', 3.4, .95, .14); enF(F2, 3.8, 'ven', 3.4, .95, .14);
    /* tótem del D1 en la esquina de la avenida */
    { const p = F1.p(.2, 4.2), z = suelo(p[0], p[1]); cyl(O.parts, p, z - .3, .1, .1, 3.6, M.neg, 8); box(O.parts, p, z + 3, 1.94, .24, 2.44, F1.n, M.bla); for (const s of [1, -1]) calca('d1r', [p[0] + F1.d[0] * .12 * s, p[1] + F1.d[1] * .12 * s], [F1.d[0] * s, F1.d[1] * s], 1.9, 2.4, z + 3.02, .02); }
    /* bordillo amarillo, plazas y carros */
    const linea = (a, b, w, h, dz) => { const n = Math.max(1, Math.ceil(dist(a, b) / 4)); for (let k = 0; k < n; k++) { const e = enT(a, b, k / n), f = enT(a, b, (k + 1) / n); beam(O.parts, p3(e, suelo(e[0], e[1]) + dz), p3(f, suelo(f[0], f[1]) + dz), w, h, M.amar, false); } };
    O.losa(PARQ1, null, .05, S.con, 5, null, 5); O.losa(PARQ2, null, .05, S.con, 5, null, 5); { const E = [F1.p(0, AND), F1.p(F1.L - .6, AND), PLATAF.reduce((q, p) => (dist(p, esqO(AND)) < dist(q, esqO(AND)) ? p : q)), F2.p(.6, AND2), F2.p(F2.L, AND2)]; for (let i = 0; i < E.length - 1; i++) linea(E[i], E[i + 1], .24, .3, .08); }
    const fondo = u => lerp(CAL1[0], CAL1[1], u / F1.L) - .1; for (let u = .3; u < F1.L; u += 2.6) linea(F1.p(u, AND + .1), F1.p(u, fondo(u)), .11, .03, .07); for (let u = 2.4; u < F2.L - .4; u += 5) linea(F2.p(u, AND2 + .1), F2.p(u, CAL2 - .05), .11, .03, .07);
    for (const [u, k] of [[1.6, 0], [6.9, 3], [9.4, 2], [14.6, 1], [17.2, 0], [22.4, 4]]) auto(F1.p(u, AND + 2.15), [-F1.n[0], -F1.n[1]], k); for (const [u, k] of [[4.9, 0], [9.9, 5], [14.9, 3], [24.9, 1]]) auto(F2.p(u, AND2 + 1.08), F2.d, k);
    moto(F1.p(4.2, AND + 1.6), F1.n, M.neg); moto(F1.p(5, AND + 1.6), F1.n, M.rojo);
    { const p = F2.p(29.6, 1.6), z = suelo(p[0], p[1]) + .075, k = A.uv('dis'), r = (a, b) => { const q = [p[0] + F2.d[0] * a + F2.n[0] * b, p[1] + F2.d[1] * a + F2.n[1] * b]; return p3(q, suelo(q[0], q[1]) + .09); }; Bc.quad(r(-.9, .8), r(.9, .8), r(.9, -.8), r(-.9, -.8), k); HOSM.cc.dis = z; }
    /* materas altas de sansevieria */
    for (const p of [F1.p(10.9, .35), F1.p(15.6, .35), F1.p(20, .35), F2.p(5.2, .15), F2.p(12.2, .15), F2.p(19, .15)]) { const z = suelo(p[0], p[1]) + .17; cyl(O.parts, p, z, .2, .28, .8, M.vin, 6); for (let k = 0; k < 7; k++) beam(O.parts, p3(p, z + .75), [p[0] + Math.cos(k * .9) * .42, p[1] + Math.sin(k * .9) * .42, z + 1.75 + hash(k) * .3], .05, .02, M.verde, false); }
    /* mesas del café de la esquina */
    for (const p of [F2.p(4.2, -1.5), F2.p(6.4, -1.6), F1.p(20.4, -1.5)]) { const z = suelo(p[0], p[1]) + .17; cyl(O.parts, p, z, .05, .05, .72, M.neg, 6, false); cyl(O.parts, p, z + .72, .38, .38, .04, M.bla, 12, false); for (const s of [1, -1]) box(O.parts, [p[0] + F2.d[0] * .75 * s, p[1] + F2.d[1] * .75 * s], z + .42, .42, .42, .05, F2.d, M.neg, false); for (const s of [1, -1]) box(O.parts, [p[0] + F2.d[0] * .95 * s, p[1] + F2.d[1] * .95 * s], z, .05, .42, .88, F2.d, M.neg, false); }
    for (const [F, u] of [[F1, 4], [F1, 13], [F1, 21], [F2, 7], [F2, 16], [F2, 26]]) { const p = F.p(u, -.4); LUCES.push([p[0], p[1], suelo(p[0], p[1]) + .1]); } }

  /* ── 11. galpón de ladrillo de los gases: marco de concreto, portón azul y cubierta a dos aguas ── */
  if (HOSM.galpon) { const z = piso(GAL), zT = z + 6.2, cj = caja(GAL), L = FG.L; muros(Bl, GAL, zT, null, 2.4); const zr = O.dosAguas(cj, zT + .05, M.gris, 3, 1, null, { vuelo: .15, pend: .2 }); O.losa(FRENTE_G, null, .05, S.con, 4);
    for (const s of [1, -1]) { const q = w => cj.pt(s * cj.L / 2, w); Bl.tri(p3(q(-cj.W / 2), zT), p3(q(cj.W / 2), zT), p3(q(0), zr), [0, 0, cj.W / 2.4, 0, cj.W / 4.8, (zr - zT) / 2.4]); }
    for (const u of [.2, 7, 12.6, L - .2]) { const p = FG.p(u, .02); box(O.parts, p, suelo(p[0], p[1]) - .3, .4, .4, zT - suelo(p[0], p[1]) + .3, FG.d, M.hor); } for (const h of [2.7, 5.1]) for (const [u0, u1] of h < 3 ? [[.2, 7], [12.6, L - .2]] : [[.2, L - .2]]) beam(O.parts, p3(FG.p(u0, .04), z + h), p3(FG.p(u1, .04), z + h), .3, .34, M.hor, false);
    for (const u of [2, 5, 14.6, 17.4]) for (const h of [.5, 3.1]) box(O.parts, FG.p(u, .03), z + h, .5, .1, h < 1 ? 1.9 : 1.8, FG.d, M.lad2, false);
    { const p = FG.p(9.8, 0), s = suelo(p[0], p[1]) + .06; calca('paz', p, FG.n, 5.2, z + 5 - s, s, .08); calca('mes', p, FG.n, 3.6, 1, z + 5.55, .12); LUCES.push([FG.p(9.8, 2)[0], FG.p(9.8, 2)[1], s]); }
    auto(FG.p(2.6, 2.9), [-FG.n[0], -FG.n[1]], 0); auto(FG.p(5.4, 2.9), [-FG.n[0], -FG.n[1]], 1); }

  /* ── 12. carros del hospital y farolas ── */
  { const e = un(v(98), v(103)), n = [-e[1], e[0]], ins = (p, k, d) => { if (dentro(p[0], p[1], HSM_PLACAS[9032]) && dlinea(p[0], p[1], HSM_PLACAS[9032], true) > 1.6) auto(p, d, k); }; const f = un([4454, 4509], [4473, 4537]); void n;
    for (let k = 0; k < 9; k++) if (R() < .85) ins([4458.6 + f[0] * k * 2.7 + 2, 4508.6 + f[1] * k * 2.7], (R() * 97) | 0, [f[1], -f[0]]);
    for (let k = 0; k < 6; k++) if (R() < .85) ins([4471 + k * 2.5, 4506 + k * 2.35], (R() * 97) | 0, [.67, -.74]); for (let k = 0; k < 5; k++) if (R() < .85) ins([4474.6 + k * 2.4, 4524.8 - k * 1.7], (R() * 97) | 0, [.58, .81]);
    for (const [x, y] of [[4455.6, 4564.4], [4459, 4562], [4453.6, 4557], [4457, 4554.8]]) auto([x, y], [.53, .85], (R() * 97) | 0); for (const [x, y, a, b] of [[4511, 4560.4, .8, -.58], [4502.4, 4513.6, .9, .3], [4508, 4516.6, .9, .3]]) auto([x, y], [a, b], (R() * 97) | 0); }
  for (const p of [[4531.2, 4662.6], [4546.4, 4662.2], [4547.6, 4579.2], [4534.6, 4549.4], [4513, 4551.4], [4489.4, 4527.4], [4476, 4520], [4458.6, 4500.6], [4451, 4570.6], [4465, 4555.6], [4426.6, 4523.2]]) { O.farola(p, 5); LUCES.push([p[0], p[1], suelo(p[0], p[1])]); }

  /* ── 13. de noche: charcos de luz ── */
  { const tP = tex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), mPool = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xfff2da, emissiveMap: tP, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mPool.userData.night = .3;
    const pg = new THREE.Group(); for (const q of LUCES) { const m = new THREE.Mesh(new THREE.CircleGeometry(7, 20).rotateX(-Math.PI / 2), mPool); m.position.set(q[0], q[2] + .32, -q[1]); pg.add(m); } const pm = mergeStatic(pg); pm.traverse(o => { if (o.isMesh) { o.renderOrder = 9; o.castShadow = false; o.receiveShadow = false; } }); O.extra.push(pm); TRK.nightMats = (TRK.nightMats || []).concat([mPool]); }

  const g = O.fin(); G.scene.add(g); HOSM.group = g; HOSM.tri = O.tri; HOSM.mallas = 0; g.traverse(o => { if (o.isMesh) HOSM.mallas++; }); HOSM.luces = LUCES.length; HOSM.ready = true;
}
