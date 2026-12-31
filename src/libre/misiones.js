/* Las misiones de Mundo Libre: una lista de cosas por hacer en Pereira que se van marcando. Tocar una pone su sitio en el radar y ofrece ir en
   taxi. Lo cumplido se guarda solo en este navegador. Comer, ver el partido y mirar vitrinas se hacen aquí; subirse a algo lo avisa quien lo mueve
   con hecha('tren' | 'cable' | 'megabus'). */
import { $ } from '../util.js';
import { W } from '../world.js';
import { SIT, sirve } from './sitios.js';
import { PART, PUESTO, preparaPartido, pasoPartido, reinicia, marcador, balon } from './partido.js';
import { C } from '../gfx/estadiogradas.js';
import { paradas } from './megabus.js';
import { manoEnPrimeraPersona as conHelado } from './helado.js';
import { MIS2, preparaMis2, accionMis2, pasoMis2, puntos2, sitio2De } from './misiones2.js';
import { sirve2 } from './sitios2.js';

const LSK = 'tgv.misiones', CHICO = matchMedia('(pointer:coarse), (max-height:560px)');
/* vitrinas de almacenes que ya están en la calle 19: nombre, sitio en el andén y hacia dónde se mira */
const VIT = [['Calzatodo', 2920.1, 3432.9, 1.67], ['Croydon', 2918.6, 3414.6, 1.67], ['Katherine Mayo', 2936, 3669.3, -1.46], ['Novacentro', 2941.5, 3696, -1.46], ['Yayos Store', 2944.7, 3727.9, -1.46], ['LB Boutique', 2951.4, 3795.5, -1.47]], NV = 4, vistas = new Set();
const PUERTA = [C[0] - 103.7, C[1] + .4, 1279.1], FUERA = [PUERTA[0] - 5, PUERTA[1], PUERTA[2] + .15];   /* rellano de la entrada occidental del estadio */
export const MIS = [
  { id: 'cable', t: 'Montar en el MegaCable', d: 'Sube en una estación y bájate en otra', sitio: () => { const e = API.cable()[0].calle; return [e.x + Math.sin(e.h) * 3.6, e.y + Math.cos(e.h) * 3.6, e.h + Math.PI]; } },
  { id: 'megabus', t: 'Montar en el Megabús', d: 'Tómalo en Parque Olaya, Condina o cualquier parada de la 30 de Agosto', sitio: () => { const p = paradas().find(q => q.n === 'Parque Olaya'); return [p.x, p.y + 7.5, Math.PI]; } },
  { id: 'tren', t: 'Montar en el tren', d: 'El TGV sale de la estación del Parque Olaya', sitio: () => { const m = API.anden(); return [m.x, m.y, m.h, m.z]; } },
  { id: 'partido', t: 'Ver un partido del Pereira', d: 'En el estadio Hernán Ramírez Villegas', sitio: () => [FUERA[0], FUERA[1], Math.PI / 2, FUERA[2]] },
  { id: 'tambo', t: 'Ir al mirador del Tambo', d: 'Tambo El Privilegio, en la vía a Santa Rosa', sitio: () => SIT.tambo && SIT.tambo.llega },
  { id: 'cardal', t: 'Comer arepa del Cardal', d: 'Calle 86 n.º 38a-227, en El Cardal', sitio: () => SIT.cardal && SIT.cardal.llega },
  { id: 'vitrinas', t: 'Ir a vitrinear al centro', d: 'Mira ' + NV + ' vitrinas de la calle 19', sitio: () => { const v = VIT.find(q => !vistas.has(q[0])) || VIT[0]; return [v[1] - Math.sin(v[3]) * .4, v[2] - 5, 0]; } },
  { id: 'lucerna', t: 'Ir a comer en La Lucerna', d: 'Calle 19 n.º 6-43, en el centro', sitio: () => W.sitioLucerna && W.sitioLucerna.llega },
  ...MIS2,
];
export const MISION = { hechas: new Set(), sel: null, abierta: true };
let API = null, YO = null, el = null, sucio = true;
try { for (const k of JSON.parse(localStorage.getItem(LSK) || '[]')) if (MIS.some(m => m.id === k)) MISION.hechas.add(k); } catch (_) { /* sin almacenamiento */ }
export function hecha(id) {
  if (MISION.hechas.has(id)) return; const m = MIS.find(q => q.id === id); if (!m) return; MISION.hechas.add(id); if (MISION.sel === id) MISION.sel = null; sucio = true; try { localStorage.setItem(LSK, JSON.stringify([...MISION.hechas])); } catch (_) { /* sin almacenamiento */ }
  const n = MISION.hechas.size, a = $('#misLogro'); a.querySelector('b').textContent = n === MIS.length ? '¡Todas las misiones cumplidas!' : 'Misión cumplida'; a.querySelector('span').textContent = m.t + ' · ' + n + ' de ' + MIS.length; a.classList.remove('on'); void a.offsetWidth; a.classList.add('on');
}
/* nombre de los sitios que el mapa no trae */
export const sitioDe = (x, y) => { const c = SIT.cardal, t = SIT.tambo; return c && Math.hypot(c.x - x, c.y - y) < 160 ? ['Arepas del Cardal'] : t && Math.hypot(t.x - x, t.y - y) < 60 ? ['Mirador del Tambo'] : Math.hypot(C[0] - x, C[1] - y) < 190 ? ['Estadio'] : sitio2De(x, y); };
/* a dónde lleva la misión elegida, para el radar */
export const destino = () => { const m = MIS.find(q => q.id === MISION.sel), s = m && m.sitio(); return s ? { x: s[0], y: s[1] } : null; };

export function preparaMisiones(api, yo, cont) {
  API = api; YO = yo; preparaMis2(api, yo, { hecha, hechas: MISION.hechas, sienta, comida }); const d = document.createElement('div'); d.id = 'misiones'; d.className = 'glass'; d.innerHTML = '<button type="button" id="misTit" aria-expanded="true"><b>Misiones</b><span></span><kbd>L</kbd></button><ol></ol>'; cont.appendChild(d);
  const lo = document.createElement('div'); lo.id = 'misLogro'; lo.setAttribute('role', 'status'); lo.innerHTML = '<b></b><span></span>'; cont.appendChild(lo); el = d; const ol = d.querySelector('ol');
  for (const m of MIS) { const li = document.createElement('li'); li.innerHTML = '<button type="button" class="mis"><i aria-hidden="true"></i><span></span><em></em></button><div class="mas"><small></small><button type="button" class="ir">Ir en taxi</button></div>'; li.querySelector('.mis span').textContent = m.t; li.querySelector('small').textContent = m.d; m.li = li; ol.appendChild(li);
    li.querySelector('.mis').onclick = () => { MISION.sel = MISION.sel === m.id ? null : m.id; sucio = true; API.foco(); }; li.querySelector('.ir').onclick = () => { taxi(m); API.foco(); }; }
  $('#misTit').onclick = () => { abre(!MISION.abierta); API.foco(); }; abre(!CHICO.matches);
}
export function abre(si) { MISION.abierta = si; el.classList.toggle('cerrada', !si); $('#misTit').setAttribute('aria-expanded', si); }
function taxi(m) {
  if (YO.modo !== 'pie') { API.flash(YO.modo === 'nado' ? 'Sal del agua para tomar el taxi' : 'Bájate primero para tomar el taxi'); return; } const s = m.sitio(); if (!s) { API.flash('Ese lugar todavía no está en el mapa'); return; }
  if (CHICO.matches) abre(false);
  API.pasa(() => { const [x, y, h, z] = m.sitio(); API.pon(x, y, z == null ? null : z, h); YO.cam.yaw = h; YO.cam.pitch = -.1; if (z == null) YO.sitios = API.alrededor(x, y, h, 9); });
}
/* ───────── sentarse a algo: el puesto, lo que dura y a dónde se sale ───────── */
let quita = null; export const recoge = () => { if (quita) quita(); quita = null; };
function sienta(o) { API.pasa(() => { YO.modo = 'silla'; YO.vx = YO.vy = YO.v = 0; YO.aire = false; YO.cam.n = o.n || 0; YO.cam.yaw = o.p.h + (o.gira || 0); YO.cam.pitch = o.pitch == null ? -.22 : o.pitch; YO.cam.quieta = 9; let t = 0; o.ini && o.ini();
  YO.otro = { fov: o.fov, paso(dt) { const p = o.p; YO.x = p.x; YO.y = p.y; YO.z = YO.zv = p.z; YO.h = p.h; YO.lado = 0; YO.centro = { x: p.x, y: p.y, z: p.z + 1.15 }; if (!API.oscuro()) t += dt; const fin = o.paso(t, dt); API.accion(o.txt, fin ? o.listo : o.sub, () => API.pasa(() => { recoge(); YO.otro = null; YO.modo = 'pie'; YO.cam.n = 0; const q = o.sale; API.pon(q[0], q[1], q[2], q[3]); YO.cam.yaw = q[3]; })); }, tecla: () => false }; }); }
const comida = (id, s, que, zt, plato) => sienta({ ini: () => { if (zt) quita = plato ? sirve2(s.puesto, zt, plato) : sirve(s.puesto, zt); }, p: s.puesto, sale: s.sale, txt: 'Levantarte', sub: 'Buen provecho', listo: 'Quedaste lleno', gira: 2.6, paso: t => { if (t > 7) hecha(id); API.info(t > 7 ? que + ' · ¡delicioso!' : que); return t > 7; } });
const cercaDe = (x, y, r) => Math.hypot(YO.x - x, YO.y - y) < r;
/* lo que se puede hacer aquí, a pie */
export function accionMision() {
  if (cercaDe(PUERTA[0], PUERTA[1], 9)) { const f = PUESTO; API.accion('Entrar al estadio', 'Hoy juega el Deportivo Pereira', () => sienta({ p: f, sale: [...FUERA, -Math.PI / 2], fov: 36, txt: 'Salir del estadio', sub: 'El partido dura minuto y medio', listo: 'Se acabó el partido', n: 1, pitch: -.16, ini: () => { preparaPartido(); reinicia(); }, paso: (t, dt) => { /* sin tocar el ratón, la mirada sigue el balón */ if (YO.cam.quieta > 3) { const b = balon(), a = Math.atan2(b[0] - f.x, b[1] - f.y) - YO.cam.yaw; YO.cam.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 1.3)); } API.info((PART.aviso ? PART.aviso + ' · ' : '') + marcador()); if (PART.fin) hecha('partido'); return PART.fin; } })); return true; }
  const c = SIT.cardal; if (c && Math.abs(YO.z - c.z) < 2.5 && (cercaDe(c.x, c.y, 3.4) || cercaDe(c.pide[0], c.pide[1], 6))) { API.accion('Pedir una arepa', 'Arepas del Cardal · con queso y un tinto', () => comida('cardal', c, 'Arepa asada con queso')); return true; }
  const l = W.sitioLucerna; if (l && cercaDe(l.puesto.x, l.puesto.y, 2.5)) { API.accion('Comer en La Lucerna', 'Una mesa, una torta y un café', () => comida('lucerna', l, 'Torta con café', .8)); return true; }
  const pa = W.sitioPatateria; if (pa && Math.abs(YO.z - pa.puesto.z) < 1.5 && cercaDe(pa.puesto.x, pa.puesto.y, 2.5)) { API.accion('Comer en La Patatería', 'El mundo en una papa, junto a la jardinera', () => comida('patateria', pa, 'Papas rústicas y un café', .77)); return true; }
  const t = SIT.tambo; if (t && cercaDe(t.x, t.y, 5) && YO.z > t.zp - .6) { API.accion('Mirar el paisaje', 'Tambo El Privilegio · 1.768 m', () => { YO.h = t.h; YO.cam.yaw = t.h; YO.cam.pitch = -.06; YO.cam.n = 0; hecha('tambo'); }); return true; }
  for (const v of VIT) if (!vistas.has(v[0]) && cercaDe(v[1], v[2], 3)) { API.accion('Mirar la vitrina', v[0] + ' · llevas ' + vistas.size + ' de ' + NV, () => { vistas.add(v[0]); YO.h = v[3]; YO.cam.yaw = v[3]; sucio = true; if (vistas.size >= NV) hecha('vitrinas'); else API.flash('Vitrina ' + vistas.size + ' de ' + NV + ' · ' + v[0]); }); return true; }
  return accionMis2();
}
let tl = 0;
export function pasoMisiones(dt) {
  if (conHelado()) hecha('lucerna');   /* un helado también es comer en La Lucerna */
  if (cercaDe(C[0], C[1], 420)) { preparaPartido(); PART.grupo.visible = true; if (PART.fin && YO.modo !== 'silla') reinicia(); pasoPartido(dt); } else if (PART.grupo) PART.grupo.visible = false;
  pasoMis2(dt);
  tl -= dt; if (tl > 0 && !sucio) return; tl = .5; sucio = false; el.querySelector('#misTit span').textContent = MISION.hechas.size + '/' + MIS.length;
  for (const m of MIS) { const h = MISION.hechas.has(m.id), s = m.sitio(), em = m.li.querySelector('em'); m.li.classList.toggle('ok', h); m.li.classList.toggle('sel', MISION.sel === m.id); let q = ''; if (!s) q = 'pronto'; else if (!h || MISION.sel === m.id) { const d = Math.hypot(s[0] - YO.x, s[1] - YO.y); q = d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km'; } if (em.textContent !== q) em.textContent = q; m.li.querySelector('.ir').hidden = !s; }
}
export const visitas = () => VIT.filter(v => !vistas.has(v[0])).map(v => ({ x: v[1], y: v[2] }));
/* círculos de la calle que marcan dónde se hace cada cosa */
export const puntos = () => { const L = [{ x: PUERTA[0], y: PUERTA[1], z: PUERTA[2] }, ...visitas()]; if (SIT.tambo) L.push(SIT.tambo); if (SIT.cardal) L.push({ x: SIT.cardal.pide[0], y: SIT.cardal.pide[1], z: SIT.cardal.z }); if (W.sitioLucerna) L.push(W.sitioLucerna.puesto); return L.concat(puntos2()); };
