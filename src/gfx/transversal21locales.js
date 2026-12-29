/* Los frentes de la avenida Transversal 21: color, material, cubierta, vanos y locales de cada casa.

   VISTAS son las casas vistas una por una en Google Street View (abril de 2024 junto a las calles 21 y 25, en y = 4 531, 4 665, 4 798 y 4 850;
   julio de 2019 en las calles 22 y 23, y = 4 600 y 4 772; febrero de 2013, lo menos seguro, en y = 4 724). Sus linderos van a ojo, a
   un par de metros. Solo llevan rótulo los avisos que se leen («elMompa», «The King», «Taller Automotriz», «Pizza») y dos por su oficio (parrilla y peluquería). Las demás casas usan CASA: planta y pisos del
   mapa y un repertorio supuesto, sobre todo de vivienda, como es la calle.
   [costado (1 occidente, −1 oriente), desde, hasta, fondo, pisos, detalle]
   Detalle: c color · z color del primer piso · m muro (mur, lad, pie) · fr franja entre pisos · zoc zócalo · a_ cubierta (p plancha, t teja de
   barro, f fibrocemento) · tc color de la cubierta · v tipo de ventana (0 madera, 1 negra, 2 reja, 3 reja blanca, 4 ancha) · bal balcones · lt color
   de los costados · rl remate de ladrillo · al aleritos sobre las ventanas · ter terraza bajo cubierta metálica · ret antejardín en metros ·
   cer color de su reja · hc su alto · mc murete · tl techo de lámina del antejardín · L locales de izquierda a derecha */
const pu = c => ({ w: .5, t: 'pu', c: c || '#3a2c24' }), ga = c => ({ w: 1.2, t: 'ga', c: c || '#c9b48c' }), ve = { w: .9, t: 've' }, pe = c => ({ w: 1.1, t: 'pe', c: c || '#8a8f92' }), mu = { w: 1, t: 'mu' };
const NEG = '#1f2022', LAD = '#a85f45';
export const VISTAS = [
  /* occidente */
  [1, 4516, 4524.6, 9.8, 2, { c: '#e6e8ec', z: '#2f4f98', a_: 'p', v: 2, L: [ga('#2a4688'), pu('#2a4688')] }],
  [1, 4524.6, 4531, 11.3, 2, { c: '#e2dccd', fr: '#6f7462', a_: 'p', v: 2, ret: 2.8, cer: NEG, hc: 1.4, mc: '#d9b29a', L: [ga('#bfa27a'), pu('#d8cdb4'), ve] }],
  [1, 4531, 4541.8, 11.3, 2, { c: '#ecd79c', fr: '#e08c7c', a_: 'p', v: 2, al: 1, ret: 2.8, cer: '#8a7850', hc: 2.2, mc: '#a8735c', tl: '#b9bab6', L: [ga('#c9b48c'), ga('#c9b48c'), pu(), ve] }],
  [1, 4541.8, 4545.6, 14, 1, { c: '#ecebe6', a_: 't', v: 0, L: [pu('#5a2e22')] }],
  [1, 4557.4, 4568.5, 9.6, 2, { c: '#e9e0cc', a_: 't', v: 0, ret: 1.4, cer: '#4a3026', hc: .8, mc: LAD, L: [ve, pu('#5a2e22'), ve] }],
  [1, 4585.4, 4594.6, 14, 2, { c: '#e9e8e6', fr: '#8d8f92', a_: 'p', v: 1, bal: 1, L: [ga('#d5d5d2'), pu('#d5d5d2'), ve] }],
  [1, 4594.6, 4597, 14, 1, { c: '#3a3936', a_: 'p', L: [mu] }],
  [1, 4597, 4603.6, 12, 2, { c: '#ebebe8', fr: '#43474d', a_: 'p', v: 3, ter: 1, L: [ga('#e6e6e2'), pu('#e6e6e2')] }],
  [1, 4603.6, 4618.4, 7.6, 1, { c: '#e3d9c2', a_: 'p', rl: 1, L: [ga('#4a3426'), mu, ve, pu('#4a3426'), mu] }],
  [1, 4619.4, 4629.6, 9.5, 2, { c: '#8f8f88', a_: 'p', v: 2, bal: 2, ret: 2.6, cer: NEG, hc: 1.7, mc: '#8f8f88', L: [ga('#6a5030'), ga('#6a5030')] }],
  [1, 4655, 4664, 9, 2, { c: '#e8e9ea', z: '#e8e9ea', fr: '#3f6ba6', lt: '#3f6ba6', a_: 'p', v: 2, ret: 1.6, cer: '#c9cac8', hc: 1, mc: '#9a6a52', L: [ve, pu('#e8e9ea'), ve] }],
  [1, 4664, 4670.6, 9, 2, { c: '#ebeae6', a_: 't', v: 4, al: 1, ret: 1.6, L: [ga('#d9d7d0'), pu()] }],
  [1, 4670.6, 4677, 9, 2, { c: '#cbab82', m: 'lad', a_: 't', v: 0, ret: 1.6, L: [ga('#3f3630'), mu] }],
  [1, 4700.3, 4709, 11, 1, { c: '#dc9660', a_: 'f', ret: 2, cer: NEG, hc: 1.1, mc: '#c98a58', L: [ga('#e4e2dc'), ve, pu('#efeee8'), ve] }],
  [1, 4723.6, 4731.6, 9, 2, { c: '#e9dcb4', a_: 't', v: 0, L: [pu(), ve, ve] }],
  [1, 4764, 4770.4, 12, 1, { c: '#e4dccb', a_: 'f', ret: 2.4, cer: NEG, hc: 1.9, mc: '#a8503c', L: [ve, pu()] }],
  [1, 4770.4, 4777, 12, 2, { c: '#ecebe6', fr: '#a85f45', zoc: '#b03a30', a_: 'f', v: 4, bal: 1, ret: 2.4, cer: '#c09a3e', hc: 1.7, mc: '#b03a30', L: [ve, pu('#c09a3e'), ve] }],
  [1, 4786, 4797.8, 9.5, 2, { c: '#eceae2', fr: '#5d8a52', a_: 't', tc: '#5d8a52', v: 1, bal: 3, ret: 1.4, cer: '#5d8a52', hc: .8, mc: '#9c5340', L: [ve, pu(), ve, pu(), ve] }],
  [1, 4809, 4817.4, 9.5, 2, { c: '#8f8b90', a_: 'p', v: 4, ter2: 1, L: [{ w: 1.3, t: 'abcom', me: 1 }, { w: 1, t: 'vicom' }] }],
  [1, 4838, 4845, 11, 2, { c: '#efece0', fr: '#e3b84a', z: '#e8d48a', a_: 'p', v: 3, L: [ga('#ecebe6'), ve] }],
  [1, 4845, 4852.6, 11, 3, { c: '#e8c878', fr: '#d98a4c', a_: 'p', v: 4, L: [pu('#5a3a26'), ga('#6a4a30')] }],
  [1, 4852.6, 4859.2, 11, 1, { c: '#dfcba6', a_: 'f', zoc: '#8a7a66', L: [pu('#2c2c2e'), ve] }],
  [1, 4865, 4883.6, 14, 2, { c: '#e6cf86', fr: '#c9a94e', a_: 'p', v: 1, L: [pe('#c9b45a'), { w: 1, t: 'abcom', to: '#d8d4c8' }, pu(), pe('#c9b45a'), { w: 1, t: 'viaba' }] }],
  /* oriente */
  [-1, 4490.6, 4506.5, 9, 2, { c: '#eeede9', a_: 'f', v: 2, L: [{ w: 1, t: 'abbar', to: '#2a2a2c' }, { w: 1, t: 'abbar', to: '#2a2a2c' }, { w: 1, t: 'abcom', to: '#2a2a2c', r: ['PARRILLA', '#1c1c1e', '#e8c878'] }, pu()] }],
  [-1, 4506.5, 4514.5, 10, 1, { c: '#e6b98e', a_: 'p', rl: 1, L: [{ w: 1, t: 'vifar' }, ve] }],
  [-1, 4514.5, 4523.6, 12, 1, { c: '#e9b8a0', a_: 't', ret: 2.2, cer: '#f0efe9', hc: 1.7, mc: '#e9c4a8', L: [ve, pu('#efeee8'), ve] }],
  [-1, 4523.6, 4534.6, 16, 1, { c: '#e2dcc6', a_: 'f', ret: 6, cer: NEG, hc: .9, mc: '#e6cdb4', L: [ve, pu('#e8e6de'), ve, ga('#c9c2b0')] }],
  [-1, 4534.6, 4539.8, 14, 1, { c: '#77808c', a_: 'p', ret: 5, mc: '#6f86a8', hm: 2.3, L: [mu] }],
  [-1, 4539.8, 4557.7, 12.3, 4, { c: '#e8d29c', z: '#eceae4', fr: '#efede6', lt: '#2c3546', a_: 'p', v: 1, bal: 1, L: [ve, ve, ga('#6a4c34'), pu(), ve, ve] }],
  [-1, 4567.4, 4578.1, 25, 1, { c: '#cfa64c', a_: 't', zoc: '#8a5a3a', L: [ve, pu('#6a3f28'), ve, ve] }],
  [-1, 4586.6, 4596.5, 11, 2, { c: '#cdb58e', m: 'pie', z: '#e4e4e2', a_: 'p', v: 3, L: [ve, ve, pu('#c98a4a'), pe('#d8d8d4')] }],
  [-1, 4596.5, 4604.6, 12.9, 2, { c: '#eba97c', z: '#ead9b8', a_: 'p', v: 1, L: [{ w: 1, t: 'abrop', r: ['elMompa', '#8fc256', '#d8322a', 6.4], ancho: 1 }, pu(), { w: 1, t: 'ababa' }] }],
  [-1, 4604.6, 4609.5, 14, 1, { c: '#d8c8a8', a_: 't', tc: '#c23a30', zoc: '#4a8a4a', L: [{ w: 1, t: 'abcom', to: '#b8322a' }] }],
  [-1, 4609.5, 4615.2, 11.8, 2, { c: '#efe2de', fr: '#b8322e', zoc: '#b8322e', a_: 'f', v: 3, L: [ve, pu('#efeeea')] }],
  [-1, 4625, 4635.8, 14, 3, { c: '#ead9aa', fr: '#cf7c42', zoc: '#cf7c42', a_: 'p', v: 1, L: [ve, ga(NEG), pu(), ve] }],
  [-1, 4635.8, 4644.5, 10.3, 3, { c: '#c98a66', m: 'lad', a_: 'p', v: 1, bal: 2, L: [ga('#4a3630'), ga('#4a3630')] }],
  [-1, 4654.6, 4660.6, 12, 3, { c: '#eceae6', fr: '#e9b8a0', a_: 'p', v: 2, bal: 2, L: [pe('#6a3426'), pu('#7a3a28'), { w: 1.5, t: 'abpel', r: ['THE KING', '#2a4a36', '#d8dcd4', 2.6] }] }],
  [-1, 4660.6, 4666.4, 12, 3, { c: '#e6d8b8', a_: 'p', v: 1, bal: 0, L: [pu('#9a9c9e'), ve, pu('#9a9c9e')] }],
  [-1, 4666.4, 4672, 12, 2, { c: '#ecebe8', fr: '#e39a80', a_: 'p', v: 2, L: [ga('#4a3026'), pu('#4a3026')] }],
  [-1, 4709.8, 4717.6, 14, 1, { c: '#b9b2a4', a_: 'p', rl: 1, L: [pe('#3a3a3c'), pe('#3a3a3c')] }],
  [-1, 4717.6, 4723.6, 12.7, 2, { c: '#33456f', a_: 'p', v: 1, bal: 3, L: [{ w: 1, t: 'abcom', to: '#5a5a5e', me: 1 }] }],
  [-1, 4723.6, 4730.8, 12.7, 3, { c: '#dcbc6c', fr: '#efe6cc', a_: 'p', v: 0, bal: 1, L: [ve, ve, pu('#4a6a72')] }],
  [-1, 4739.4, 4751.1, 11.3, 3, { c: '#8ad0a4', z: '#8ad0a4', zoc: '#2a4a3a', a_: 'p', v: 2, bal: 1, L: [{ w: 1, t: 'vibar' }, pu(), ve] }],
  [-1, 4757.4, 4766.6, 18, 2, { c: '#eceae6', a_: 'p', rl: 1, v: 1, L: [ga('#3a3a3c'), pu(), ga('#3a3a3c')] }],
  [-1, 4766.6, 4773.6, 16, 4, { c: '#c4c2ba', rl: 1, lt: '#b9b7ae', a_: 'p', v: 2, L: [pe('#e6e6e2'), pu('#e6e6e2'), pe('#e6e6e2')] }],
  [-1, 4773.6, 4779, 12, 2, { c: '#b9a88a', a_: 'f', v: 0, bal: 0, L: [pe('#8a8a84'), pu()] }],
  [-1, 4779, 4788.4, 12.5, 4, { c: '#dcc6a4', a_: 'p', v: 4, bal: 1, L: [{ w: 1.2, t: 'abcom', to: '#c84a44', r: ['PIZZA', '#2f8a3a', '#ffffff', 2.2] }, pu(), pe('#3a3432')] }],
  [-1, 4796.1, 4807.3, 12, 3, { c: '#ecebe8', fr: '#8f9296', a_: 'p', v: 1, bal: 2, ret: 1.6, cer: NEG, hc: 1.5, mc: '#9a9b9a', L: [ve, pu(NEG), ve] }],
  [-1, 4832.4, 4840, 18, 2, { c: '#a8c83a', a_: 'p', v: 1, L: [pe(), ve] }],
  [-1, 4840, 4848, 18, 1, { c: '#dcd9d0', a_: 'f', L: [{ w: 1, t: 'pe', c: '#3a3634' }, pu(NEG), ve], ro: ['TALLER AUTOMOTRIZ', '#2a1410', '#f0b83a', 5.4] }],
  [-1, 4848, 4855.2, 18, 1, { c: '#ecebe6', zoc: '#7ad0ba', a_: 'p', L: [ve, pu(NEG), { w: 1.2, t: 'reja', r: ['PELUQUERÍA', '#e88aa8', '#ffffff', 2.6] }] }],
  [-1, 4855.2, 4863.2, 19, 3, { c: '#d6cfc0', m: 'pie', lt: '#3c3e42', a_: 'p', v: 1, bal: 2, L: [pe('#3a3634'), pu()] }],
  [-1, 4871.6, 4880.6, 17, 2, { c: '#b5694a', m: 'lad', z: '#6fc2b0', a_: 'f', v: 1, L: [mu, pe('#7a4a3a')] }]
];
const COL = ['#efe9da', '#e6d3a8', '#d9c7b0', '#c9d6c0', '#e8dcc8', '#e9e8e4', '#e2b48a', '#d9d6cf', '#c98f6a', '#efe3b0', '#dcbcae'], ZOC = ['#7a3b2e', '#8a8478', '#6f7462', null, null, null];
export function CASA(i, f, hash) {
  const [, a, b, , n] = f, L = b - a, r = k => hash(i * 7.3 + k * 1.9 + .37), m = Math.max(1, Math.round(L / 3.4)), Q = [];
  for (let k = 0; k < m; k++) { const t = r(20 + k); Q.push(k === ((r(5) * m) | 0) ? pu(['#5a3a28', '#e6e4de', '#3a3c40'][(r(6) * 3) | 0]) : t < .34 ? ga(['#b9bcbe', '#8a7458', '#c9c2b0', '#6a4a34'][(r(50 + k) * 4) | 0]) : t < .72 ? ve : t < .84 ? pe(['#8a9aa4', '#b9bcbe', '#7a4a3a'][(r(50 + k) * 3) | 0]) : { w: 1, t: ['viaba', 'abcom', 'viosc', 'ababa'][(r(40 + k) * 4) | 0], to: r(60 + k) < .5 ? ['#8a2f26', '#2f7a4a', '#5a5a5e'][(r(61 + k) * 3) | 0] : null }); }
  return { c: COL[(r(1) * COL.length) | 0], m: r(2) < .2 ? 'lad' : 'mur', z: r(3) < .25 ? COL[(r(4) * COL.length) | 0] : null, zoc: ZOC[(r(7) * ZOC.length) | 0], a_: n > 2 ? 'p' : r(8) < .45 ? 'p' : r(8) < .75 ? 't' : 'f', v: (r(9) * 5) | 0, bal: n > 1 && r(10) < .4 ? 1 : 0, fr: r(12) < .3 ? ['#e8e4da', '#8d8f92', '#c9763f'][(r(13) * 3) | 0] : null, L: Q };
}
