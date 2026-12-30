/* Los frentes de la avenida Simón Bolívar (Dosquebradas), de El Progreso a la calle 57: color, material, cubierta, vanos y avisos.

   Los linderos y la distancia de cada fachada al eje salen de las plantas de OpenStreetMap; lo demás, de Google Street View (abril y mayo de
   2024), casa por casa. Solo llevan rótulo los avisos que se leen en la calle, compuestos de nuevo con letra corriente: no son los logotipos de cada negocio.
   Van supuestos los frentes que tapan los árboles, un bus o un camión: están marcados con «sup».
   [costado (1 noroeste, −1 suroriente), desde, hasta, fachada, fondo, pisos, detalle], en metros a lo largo del eje y desde él.
   Detalle: c color · z primer piso · m muro (mur, lad, pie, mad) · fr franja entre pisos · zoc zócalo · a_ cubierta (p plancha, t teja de barro,
   f lámina a dos aguas, m lámina que cae atrás) · tc su color · v ventanas (0 madera, 1 negra, 2 reja, 3 reja blanca, 4 ancha) · bal balcones
   (1 extremos, 2 todos) · cb color de la baranda · lt costados · rl remate de ladrillo · al aleritos · ter terraza cubierta · h1 alto del primer piso · hp
   de los demás · vol vuelo · ale alero corrido [color, saliente] · vi muro de vidrio con marcos de ese color · ats remate alto [m, color] · ro aviso de toda la
   fachada · rt letrero de pie en la terraza · L locales de izquierda a derecha: w ancho, t vano, c color, r aviso [texto, fondo, letra, ancho], to toldo, me mesas */
const pu = c => ({ w: .5, t: 'pu', c: c || '#3a2c24' }), ga = c => ({ w: 1.2, t: 'ga', c: c || '#c9b48c' }), ve = { w: .9, t: 've' }, pe = (c, r, w) => ({ w: w || 1.1, t: 'pe', c: c || '#8a8f92', r }), mu = { w: 1, t: 'mu' };
const ab = (k, r, to, w) => ({ w: w || 1.1, t: 'ab' + k, r, to }), vi = (k, r, to, w) => ({ w: w || 1.1, t: 'vi' + k, r, to });
const NEG = '#1f2022', ROJ = '#b52a26', BLA = '#e9e8e3', AZU = '#2a55a4', AMA = '#e8b21c', LAD = '#a85f45';
export const VISTAS = [
  /* ── noroeste ── */
  [1, 16.4, 22.9, 13.4, 36, 1, { c: '#6a4a34', a_: 'm', h1: 3.5, L: [ab('far', ['DROGAS LA ECONOMÍA', '#23438c', '#ffffff', 5.6], null, 1)] }],
  [1, 23.4, 30.4, 13.4, 36, 1, { c: '#232427', a_: 't', L: [pe(NEG), pu('#e6e6e2'), pe(NEG)] }],
  [1, 30.6, 47, 15.6, 41, 3, { c: '#e4e4e1', z: '#d9d8d3', a_: 'p', v: 4, h1: 4.2, hp: 3.3, aletas: 1, L: [{ w: 3, t: 'virop', r: ['D1', '#d5232c', '#ffffff', 2.4] }, { w: 2, t: 'ababa', c: '#fff' }] }],
  [1, 47, 54.8, 15.6, 41, 3, { c: '#87898c', z: '#d9d8d3', a_: 'p', v: 4, h1: 4.2, hp: 3.3, aletas: 1, L: [ab('fru', ['FRUVER LA GRANJA', '#3f8a3c', '#ffe9ef', 6.2], '#d98a72', 1)] }],
  [1, 62.9, 76, 13.8, 38, 2, { c: '#e3d5b0', a_: 'p', v: 1, rl: 1, h1: 3.4, zoc: '#6b2a22', L: [ab('com', ['PASTELERÍA LA MINA', '#4a261c', '#f3e2bb', 6.4], null, 2), pu('#4a3026'), vi('com')], ro2: ['MANHINATAN', '#17171a', '#e9e5da', 5.6] }],
  [1, 76, 83, 13.8, 38, 2, { c: '#c42a2a', a_: 'p', v: 4, h1: 3.4, L: [ab('rop', ['STANDARD', '#c42a2a', '#ffffff', 4.4])] }],
  [1, 86.6, 99.7, 15.2, 30, 4, { c: '#ecece8', a_: 'p', v: 1, bal: 2, cb: NEG, cl: '#e2ac1e', col: '#2a4fa0', fran: '#c22b28', h1: 3.6, ats: [.3, '#ecece8'], rt: ['HOTEL EL CRUCERO', '#111315', '#f2f0e8', 8.4], L: [pe(AZU), vi('com', ['HOTEL EL CRUCERO', '#ecece8', '#1f3f8a', 4.4]), pu('#5a3a26'), pe(AZU)] }],
  [1, 102.6, 108.6, 14.5, 23, 1, { c: '#dcd8cc', a_: 't', L: [ab('com', ['PANAMERICANO', '#2f7a43', '#ffffff', 4.8], null, 1), pe('#33363a')] }],
  [1, 109.2, 116.6, 13.8, 33, 2, { c: '#cfd1cf', a_: 'p', v: 1, h1: 3.2, rt: ['HOTEL ESTAMBUL', '#cfd1cf', '#22262c', 6], L: [pe('#8b8f92'), pu('#3a3c40'), ve] }],
  [1, 126.6, 134, 13.2, 28, 1, { c: '#ebeae6', m: 'mur', zoc: '#8b8578', a_: 'p', h1: 3.4, L: [ab('com', ['KOKORIKO', '#1a1718', '#e0342c', 4.6], '#b52a26', 1)] }],
  [1, 134.8, 145.1, 13.4, 28, 3, { c: '#dfe4e2', a_: 'p', vi: '#2e8a4c', h1: 3.6, L: [ab('far', ['DROGAS SUPER BARATAS', '#1f8a42', '#ffe11a', 8.6], null, 1), vi('far')] }],
  [1, 145.9, 152.6, 13.3, 38, 1, { c: '#4a2350', a_: 'm', h1: 3.6, L: [ab('com', null, '#1c1c1f'), pe('#2a2430')] }],
  [1, 153, 160.8, 13.3, 37, 3, { c: '#a5a49e', m: 'mur', a_: 'p', v: 1, rl: 1, L: [pe('#7f8386'), pu('#4a4a4c'), pe('#7f8386')] }],
  [1, 161.7, 170.4, 12.9, 29, 3, { c: '#eceeef', a_: 'p', v: 1, fr: '#2f5fb0', ats: [.7, '#2f5fb0'], zoc: '#2f5fb0', L: [pe('#2f5fb0'), ab('aba', null, '#2f5fb0'), pe('#2f5fb0')] }],
  [1, 229.4, 236.9, 14.6, 24, 1, { c: '#d8cdb6', a_: 't', L: [ve, pu('#5a3a26'), ve] }],   /* sup */
  [1, 240.7, 247.2, 13.2, 26, 2, { c: '#c9d3cd', a_: 'f', v: 3, L: [ga('#8a8f92'), pu()] }],   /* sup */
  [1, 249.1, 262, 12.9, 26, 3, { c: '#efe6c4', a_: 'p', v: 0, fr: '#d9a52a', cadre: '#d9a52a', L: [ab('fru', null, '#c8472c', 1.6), ab('fru', ['FRUTAS Y VERDURAS', '#d8552a', '#ffffff', 5]), pe('#b9bcbe')] }],
  [1, 262, 276.4, 12.9, 26, 3, { c: '#eceef0', a_: 'p', v: 3, col: '#2447a8', L: [pe('#8a9094'), ab('tec', ['Claro', '#c9252b', '#ffffff', 3.4]), vi('tec', null, null), pe('#c9252b')] }],
  [1, 286.8, 297.3, 13, 36, 2, { c: '#e9e9e6', a_: 'm', v: 1, tc: '#5f7a68', L: [pe('#3a5a8a'), ab('com', null, '#2f4f98'), pe('#3a5a8a')] }],
  [1, 313, 318.7, 13, 35, 2, { c: '#e6d9bd', a_: 'p', v: 1, L: [pe('#8a8f92'), pu()] }],   /* sup */
  [1, 319.5, 333.6, 13, 36, 2, { c: '#d9dcd9', a_: 'f', v: 4, L: [pe('#4a5a6a'), ab('aba', null, '#2f6a9a'), pe('#4a5a6a'), pu()] }],   /* sup */
  [1, 342.2, 351.7, 13, 37, 2, { c: '#e8d9ac', a_: 'p', v: 4, zoc: '#c9a23a', al: 0, L: [ab('com', ['COMIDAS RÁPIDAS', AMA, '#7a1f1a', 4.6], '#e8b21c'), pu('#2a4a8a'), vi('com')] }],
  [1, 351.7, 362.1, 14.2, 35, 1, { c: '#1e1e21', a_: 'm', h1: 5, L: [ab('bar', null, null, 1.2), { w: 1, t: 'pe', c: '#2a2a2d' }], ro: ['LA GOZADERA', '#17171a', '#e9c03a', 7.4] }],
  [1, 363.9, 369.4, 13, 18, 1, { c: '#e2742c', a_: 'm', h1: 3.6, L: [ab('com', ['RESTAURANTE', '#e2742c', '#ffffff', 4.6], '#8a2f1c')] }],
  [1, 369.7, 375.6, 13, 25, 1, { c: '#2c62ae', a_: 'm', h1: 3.6, L: [ab('tec', ['CICLO RÍOS', '#2c62ae', '#ffffff', 4.4])] }],
  [1, 376.4, 381.8, 13, 24, 3, { c: '#8fb58a', a_: 'p', v: 4, ter: 1, L: [vi('com'), pu('#e6e4de')] }],
  [1, 382.2, 386.1, 13.2, 30, 2, { c: '#e9e8e4', a_: 'f', v: 2, L: [ab('aba', null, '#d8d4c8')] }],
  [1, 386.1, 390.3, 13.2, 30, 2, { c: '#a9d0b4', a_: 'f', v: 0, bal: 2, cb: BLA, L: [ab('com', null, '#b8322a')] }],
  [1, 401, 415.1, 15.2, 36, 1, { c: '#3c3f42', a_: 'm', h1: 4.4, tc: '#d8dad8', ale: ['#d9dcda', 2.2], L: [ab('aba'), ab('tec'), vi('rop'), ab('rop')], ro: ['MONARCA', '#5a1f22', '#e8d9c0', 5.4], hon: 1 }],
  [1, 415.7, 421.2, 14.1, 36, 1, { c: '#8a5a3c', a_: 't', h1: 3.4, L: [ab('com', ['TEMPLO DEL ARROZ', '#3a2418', '#f0c04a', 5], null, 1)] }],
  [1, 421.6, 428, 13, 33, 2, { c: '#e2602a', a_: 'f', v: 4, bal: 1, cb: '#223f86', L: [pe('#223f86', ['PAL CELULAR', '#2447a8', '#ffffff', 3]), pe('#223f86')] }],
  [1, 428.6, 439.6, 12.7, 34, 3, { c: '#79828c', z: '#2a2c30', a_: 'p', v: 1, fr: '#565e68', L: [ab('rop', ['KNIVAL', '#17171a', '#ffffff', 2.8]), pe('#3a3c40'), ab('com', null, '#5a2420'), pe('#3a3c40')] }],
  [1, 440.6, 448, 12.9, 25, 1, { c: '#7f8a4a', a_: 't', ale: ['#b9b6ac', 2], L: [ab('com', null, '#d8d4c8'), ab('bar')] }],
  [1, 456.6, 470.9, 12.3, 36, 2, { c: '#e0a020', a_: 'p', v: 1, h1: 3.8, ats: [.5, '#e0a020'], L: [ab('aba'), vi('aba', ['CORONA', '#2c55a0', '#ffffff', 3.4]), ab('aba')], ro: ['FERRECENTRO', '#1b1b1e', '#f0b323', 7.6] }],
  [1, 471.3, 477.1, 12.3, 24, 2, { c: '#c22c2a', a_: 'p', v: 4, L: [ab('rop', ['STANDARD', '#c22c2a', '#ffffff', 4.2])] }],
  [1, 477.4, 483.2, 12.9, 32, 2, { c: '#e6e2d6', z: '#e0a82a', a_: 'p', v: 1, L: [pe('#d8a02a'), pu()] }],
  [1, 483.9, 489.9, 12.9, 32, 3, { c: '#7c848c', z: '#2a5cae', a_: 'p', v: 4, L: [ab('tec', ['CRISTIMOTOS', '#2a5cae', '#ffffff', 5])] }],
  [1, 490.5, 496.5, 12.8, 29, 1, { c: '#e9e8e2', zoc: '#3f8f86', a_: 't', L: [ab('com'), pe('#3f8f86')] }],
  [1, 497.1, 505.1, 12.8, 29, 1, { c: '#eceae4', a_: 't', L: [ve, pu('#e9e8e2'), ve] }],
  [1, 513.8, 522.6, 15.2, 27, 1, { c: '#dcd8cc', a_: 'f', L: [ve, pu(), ve] }],   /* sup */
  [1, 523.2, 534.6, 14, 28, 2, { c: '#e8e7e2', a_: 'p', v: 2, rl: 1, baja: .7, L: [ve, pu('#e9e8e2'), ve, mu] }],
  [1, 545.3, 558.6, 15.4, 24, 1, { c: '#3a4048', a_: 'p', h1: 4.6, ats: [.9, '#3a4048'], marco: '#e2641f', L: [vi('aba'), vi('aba'), pu('#cfd2d4'), vi('aba'), vi('aba')], rt: ['HIERROS FERRECENTRO', '#3a4048', '#e9eaea', 8.6] }],
  [1, 566.4, 581.3, 13, 25, 1, { c: '#a43a30', a_: 't', ale: ['#a8483a', 2.2], L: [{ w: 1, t: 'pe', c: '#3f8f4a' }, ab('com', null, null, 1), ab('com'), ab('bar')], me2: 1 }],
  [1, 582.2, 591.3, 12.6, 24, 1, { c: '#4d8f5a', a_: 'f', L: [pe('#3c4a46'), pe('#4a3a5a'), pe('#3c4a46')] }],
  [1, 592, 604.5, 12.6, 36, 1, { c: '#d8d6ce', a_: 't', L: [pe('#24519c', ['PINTURAS', '#24519c', '#ffffff', 3]), pe('#24519c'), pu(), ab('aba')] }],
  [1, 604.9, 612.2, 12.9, 30, 2, { c: '#ded6c6', z: '#2a56a0', a_: 't', tc: '#9a3a32', v: 1, L: [ab('tec', ['EVER', '#e9e9ea', '#2447a8', 3.2]), pe('#2a56a0')] }],
  [1, 612.7, 620, 13, 34, 2, { c: '#e3b548', a_: 'p', v: 4, L: [ab('tec', ['SAPOLIN', '#c8322a', '#ffffff', 4.2]), ab('aba')] }],
  [1, 620.7, 627.4, 13.2, 31, 2, { c: '#e6b03a', a_: 'p', v: 1, bal: 2, cb: BLA, L: [mu, pu('#8a5a2a'), pe('#b98a2e')] }],
  [1, 627.4, 633.5, 13.2, 31, 2, { c: '#e9e6df', a_: 'p', v: 1, zoc: '#6a2230', fr: '#6a2230', bal: 1, cb: '#6a2230', L: [pe('#6a2230'), pu('#6a2230')] }],
  [1, 655.6, 665, 16.4, 38, 2, { c: '#b8423a', a_: 'p', v: 1, rl: 1, bal: 1, cb: NEG, L: [ab('aba', null, '#5a2a24'), pu(), ga('#7a3a30')] }],
  [1, 682.5, 692, 19.6, 37, 1, { c: '#efeeea', zoc: '#9c2c2a', a_: 't', L: [ve, pu('#5a3426'), ve, pu('#5a3426'), ve] }],
  [1, 700.9, 710, 11.9, 31, 3, { c: '#c98f6e', m: 'lad', z: '#dcdad4', a_: 'p', v: 1, bal: 1, cb: BLA, L: [ab('aba', null, '#4a8a3a'), pe('#3a5a8a'), pu()] }],
  [1, 710.9, 722.6, 10.7, 26, 1, { c: '#cf7f4c', a_: 'f', zoc: '#7d776c', h1: 3.1, L: [ve, mu, pu('#4a3026'), mu, ve] }],
  [1, 728.8, 743.8, 12.2, 26, 1, { c: '#ecebe4', a_: 'p', zoc: '#d8a93a', h1: 2.9, ret2: 1, L: [ve, ve, pu('#3a3a3c'), ve, ve] }],
  /* ── suroriente ── */
  [-1, 12.6, 21, 14.2, 30, 2, { c: '#ecebe8', a_: 'p', v: 2, fr: '#8a2f2c', L: [ab('com', ['PANYMÁS', '#8a2f2c', '#f7e6c0', 3.6]), pe('#8a8f92')] }],
  [-1, 22.6, 28.6, 14.2, 30, 2, { c: '#e9e7e2', a_: 'p', v: 2, ats: [.5, '#a02a28'], L: [ab('com', ['BUCANERO', '#6a3a86', '#ffffff', 4.2], '#8f9296')] }],
  [-1, 28.6, 34.3, 14.2, 30, 2, { c: '#eceae6', a_: 'p', v: 2, ats: [.5, '#1f1f22'], L: [ab('aba', null, '#b52a26')] }],
  [-1, 35.1, 44.6, 14.4, 34, 2, { c: '#efeeea', a_: 'p', v: 2, ats: [.5, '#a02a28'], L: [ab('com', ['LA CENTRAL · CARNES', '#e2742c', '#ffffff', 6], '#e2742c'), pu()] }],
  [-1, 44.6, 55.6, 14.4, 34, 2, { c: '#e6e5e1', a_: 'p', v: 2, ats: [.5, '#1f1f22'], L: [pe('#4a4c50'), pu(NEG), pe('#4a4c50', ['BAILEMOS ACADEMY', '#17171a', '#ffffff', 5.4])] }],
  [-1, 56, 64.6, 13, 24, 1, { c: '#3f9a4a', a_: 'm', h1: 4.4, L: [ab('fru', null, '#2f8a3c'), ab('fru', null, '#2f8a3c')], ro: ['FRUVER', '#2f8a3c', '#ffe11a', 4.6] }],
  [-1, 66.4, 72.8, 13.6, 30, 2, { c: '#e2e0da', a_: 'f', v: 1, L: [ab('com', null, '#2f6a9a'), pe('#8a8f92')] }],
  [-1, 115, 121.8, 14.6, 39, 2, { c: '#eeeeea', a_: 'p', v: 4, fr: '#7f8a3c', L: [pe('#8a8f92'), ab('aba', null, '#7f8a3c')] }],
  [-1, 121.8, 128.6, 14.6, 39, 4, { c: '#eeeeea', a_: 'p', v: 1, bal: 2, cb: NEG, fr: '#7f8a3c', L: [pe('#8a8f92'), pu()] }],
  [-1, 129.5, 135.7, 14.6, 36, 2, { c: '#efefec', a_: 'p', v: 1, ats: [.6, '#3f9a55'], L: [ab('com', null, '#3f9a55'), pu()] }],
  [-1, 135.7, 141.9, 14.6, 36, 2, { c: '#a8713f', m: 'mad', z: '#5a3a24', a_: 'p', v: 1, L: [ab('com', null, '#3a2418'), vi('com')] }],
  [-1, 151.8, 160.1, 14.2, 26, 2, { c: '#eeeeeb', a_: 'p', v: 0, bal: 2, cb: BLA, matas: 1, L: [ab('rop', ['TAPICERÍA EL CRUCERO', '#eeeeeb', '#1f3f8a', 6]), pe('#2f62b0'), pe('#2f62b0')] }],
  [-1, 160.7, 169.9, 14.6, 30, 1, { c: '#8a8a84', a_: 'm', h1: 3.4, L: [{ w: 2, t: 'abosc' }, pu()], ro: ['PARQUEADERO LA CABAÑA', '#f0c51e', '#1a1a1c', 7.6] }],
  [-1, 152, 169, 27, 46, 5, { c: '#8e8f8f', a_: 'p', v: 1, lt: '#9a9a97', atras: 1, L: [mu] }],
  [-1, 182.1, 191.9, 14, 38, 3, { c: '#e9deb8', z: '#e2a22a', a_: 'p', v: 4, fr: '#2f5fb0', bal: 1, cb: '#2f5fb0', h1: 3.6, ats: [.5, '#2f5fb0'], L: [ab('aba', ['FERRETERÍA EL CRUCERO', '#17171a', '#f0c51e', 8.8], null, 1.4), pe('#3a3c40'), ab('aba')], ancho0: 1 }],
  [-1, 216.1, 221.1, 13.8, 30, 1, { c: '#a9d59a', a_: 'f', ale: ['#a8a69c', 2.4], L: [ab('aba'), pe('#5a9a5a')] }],
  [-1, 222.1, 235.6, 13.8, 38, 1, { c: '#1f1f22', a_: 'm', h1: 6.2, L: [ab('aba', null, '#e6dcc0'), ab('aba', null, '#e6dcc0'), ab('aba', null, '#e6dcc0')], valla: 1 }],
  [-1, 236.8, 244.3, 14.6, 31, 2, { c: '#eef0f2', a_: 'p', v: 3, fr: '#2f62b0', baja: 1.1, L: [ab('rop', ['COLCHONERÍA Y TAPICERÍA', '#2f62b0', '#ffffff', 6.4]), pu('#2f62b0')] }],
  [-1, 248.1, 261.1, 15.6, 32, 1, { c: '#e6ddc8', a_: 't', ale: ['#a35240', 1.4], L: [ab('com', null, null), pu(), ve, ab('aba', null, null), pu(), ve] }],
  [-1, 317.4, 321.4, 14.2, 24, 1, { c: '#d9d5c8', a_: 'f', L: [ab('rop', null, '#8a3a6a')] }],
  [-1, 405, 413.6, 20, 36, 1, { c: '#c98a64', m: 'lad', a_: 'f', h1: 3.8, L: [mu, ga('#3a302a')], ro: ['FERRETERÍA EL NOGAL', '#f0d21c', '#c8242a', 7] }],
  [-1, 514.1, 520, 14.6, 32, 3, { c: '#c2302b', z: '#c2302b', a_: 'p', v: 1, bal: 2, cb: NEG, L: [ab('bar', ['LICORES MARCHELL', '#c2302b', '#ffffff', 5.4]), pe('#e6e6e2')] }],
  [-1, 520.4, 528.9, 14.6, 32, 2, { c: '#e6e4de', a_: 'p', v: 2, L: [pe('#8a8f92'), ab('tec', ['CORRESPONSAL BANCARIO', '#3c4146', '#ffffff', 5]), pe('#8a8f92')] }],
  [-1, 529.1, 536.7, 14.4, 31, 2, { c: '#c9b9a0', a_: 'f', v: 0, L: [pe('#7a6a5a'), pu(), ab('aba')] }],   /* sup */
  [-1, 537.3, 544.3, 14.4, 35, 2, { c: '#e9e7e2', a_: 'f', v: 1, bal: 2, cb: '#b8322c', L: [ab('aba', ['FERRE ZULUAGA', '#cc3a30', '#ffffff', 5], '#d9a02a')] }],
  [-1, 544.7, 560.2, 14.4, 34, 1, { c: '#1d1d20', a_: 'm', h1: 6, zoc: '#23449c', L: [pe(NEG, ['BILLARES', '#223f86', '#f0d24a', 3]), pe(NEG), pe(NEG), pe(NEG, ['PARADOR LA 52', '#2447a8', '#ffffff', 3])], ro: ['PARADOR BAR LA 52', '#1d1d20', '#d8322c', 13], lam: 1 }],
  [-1, 560.8, 576.5, 14.4, 33, 2, { c: '#efeeea', a_: 'p', v: 1, fr: '#c2302b', zoc: '#c2302b', bal: 1, cb: '#c2302b', rt: ['HOTEL', '#efeeea', '#c2302b', 5], L: [ab('com', null, '#c2302b'), pu('#c2302b'), pe('#d8d6d0'), vi('com', ['HOTEL SAN DIEGO', '#c2302b', '#ffffff', 5])] }],
  [-1, 590.2, 601.2, 13.6, 24, 2, { c: '#d8583a', a_: 'f', v: 1, L: [pe('#8a8f92'), ab('aba'), pe('#8a8f92')] }],
  [-1, 601.9, 613.8, 13.6, 25, 1, { c: '#bd7a5c', m: 'lad', a_: 'f', h1: 4.8, pil: '#d9a62c', L: [ga('#26272a'), ga('#26272a'), ga('#26272a')], alta: 1 }],
  [-1, 614, 620.3, 13.4, 35, 1, { c: '#e6e6e2', a_: 'f', h1: 4.6, L: [{ w: 1, t: 'abosc' }], puertas: 1, alta: 1 }],
  [-1, 620.8, 627.9, 13.4, 36, 2, { c: '#e9e7e1', m: 'lad', a_: 'p', v: 1, bal: 2, cb: NEG, ats: [.9, '#dfe0dc'], L: [ab('tec', ['TECNO DIESEL', '#eceae4', '#b52a26', 4.6]), ab('osc')], rt: null }],
  [-1, 628.3, 635.7, 13.4, 39, 3, { c: '#a3a29c', z: '#a3a29c', a_: 'p', v: 1, rl: 1, L: [pe('#3a3a3c'), pe('#3a3a3c'), pu(NEG)] }],
  [-1, 660.6, 666, 22, 34, 3, { c: '#e2b84c', a_: 'f', v: 1, bal: 2, cb: '#6a4a30', L: [ab('aba', ['TIENDA', '#c2302b', '#ffffff', 2.6]), pu()] }]
];
