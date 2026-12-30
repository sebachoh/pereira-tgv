/* Lucerna, calle 19 #6-43. Fachada y acceso vistos desde la calle (marzo de 2024) y desde
   la tienda (septiembre de 2023). Fondo y distribución del comedor aproximados.
   Coordenadas locales en metros: u hacia la derecha mirando la entrada, v hacia adentro,
   z desde el piso de la tienda. Se usa el mismo eje y abscisa que en calle19.js. */
import * as THREE from 'three';
import { W } from '../world.js';
import { G } from './scene.js';
import { C19D } from './calle19data.js';
import { gt, caja, tubo, barra, rgb } from './calle.js';
import { Buf } from './victoria.js';
import { rnd } from './pintadas.js';

const A = C19D.eje[7], B = C19D.eje[8], H = Math.atan2(B[1] - A[1], -(B[0] - A[0]));
const E = Math.sin(H), N = Math.cos(H), S = 621.62 - C19D.cruces[7], D = 5.3;
const xy = (u, v) => [A[0] - N * (S - u) + E * (v + D), A[1] + E * (S - u) + N * (v + D)];
const [x0, y0] = xy(0, 0), [x, y] = xy(6.6, 0);
export const LUC = { group: null, vista: { n: 'La Lucerna · Calle 19', x, y, h: 3.8, d: 8.8, el: 3, az: -71 } };
const mesa = [3.25, 11.25], puerta = 8.55, barraHelados = 10.1;

export function prepLucerna() {
  /* Solo el volumen de la tienda. Antes de que calle19 cuelgue una fachada sobre él. */
  for (let b = 0; b < W.nb; b++) {
    const dx = W.bCx[b] - x0, dy = W.bCy[b] - y0;
    if (Math.abs(dx) > 24 || Math.abs(dy) > 20) continue;
    const u = N * dx - E * dy, v = E * dx + N * dy;
    if (u > 0 && u < 9.8 && v > 0 && v < 16.8) W.bHide[b] = 1;
  }
}

export function enMostrador(x, y, z) {
  if (!LUC.group || Math.abs(z - LUC.z) > .3 || Math.abs(x - x0) > 15 || Math.abs(y - y0) > 15) return false;
  const dx = x - x0, dy = y - y0, u = N * dx - E * dy, v = E * dx + N * dy;
  return u > 6 && u < 9.85 && v >= barraHelados - 1.75 && v < barraHelados;
}

/* Todas las letras, la carta y los avisos comparten un solo lienzo. */
function letreros(buf) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
  const c = cv.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle';
  const texto = (s, x, y, tam, col, ancho, tipo = 'Georgia,serif') => {
    c.font = '900 ' + tam + 'px ' + tipo; c.fillStyle = col; c.fillText(s, x, y, ancho);
  };
  function frente(u, v, z, w, h, x, y, a, b) {
    const l = x / 1024, r = (x + a) / 1024, t = 1 - y / 512, f = 1 - (y + b) / 512;
    buf.quad([u,v,z], [u+w,v,z], [u+w,v,z+h], [u,v,z+h], [l,f,r,f,r,t,l,t]);
  }
  for (const [dy, col] of [[9, '#372514'], [5, '#a35f21'], [0, '#ffb948']])
    for (let k = 0; k < 7; k++) texto('LUCERNA'[k], 98 + 138*k, 86 + dy, 161, col, 137);
  frente(6.85, -.085, 3.09, 5.25, 1.02, 0, 0, 1024, 182);
  texto('Gelatería', 310, 230, 46, '#ffdea7');
  texto('LUCERNA', 310, 302, 106, '#fff3d4', 590);
  texto('C U C U R U C H O S', 310, 411, 35, '#51231d', 575, 'sans-serif');
  texto('Mora y coco   ·   Maní   ·   Brownie', 310, 468, 32, '#572820', 583, 'sans-serif');
  frente(6.68, 12.06, 2.05, 2.66, .76, 0, 191, 620, 173);
  frente(6.74, barraHelados - .018, .22, 2.45, .47, 0, 372, 620, 138);
  for (let i = 0; i < 3; i++) {
    texto(['6-43','6-47','6-49'][i], 818, 228 + i*101, 67, '#795122');
    frente([.2,2.52,6.12][i], -.064, 2.68, .52, .18, 635, 190 + i*101, 380, 71);
  }
  texto('Desde 1959', 831, 490, 38, '#ffdc9c', 365);
  frente(7.31,12.055,1.81,1.38,.22,636,466,386,46);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/* Baldosa de dos tonos con rombos en las juntas del comedor, y sombras de contacto. */
function baldosas(mesas) {
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 1024;
  const c = cv.getContext('2d'), r = rnd(6143); c.scale(60, 60);
  c.fillStyle = '#795849'; c.fillRect(0, 0, 13, 18);
  for (let i = 0; i < 26; i++) for (let j = 0; j < 35; j++) {
    const x = i/2, y = j/2, salon = i < 12 && j > 11;
    c.fillStyle = salon ? (i%6 && j%6 ? '#ddb890' : '#bd885f') : '#e5d5bf';
    c.fillRect(x+.005, y+.005, .49, .49);
    c.fillStyle = 'rgba(86,45,20,' + r()*.09 + ')'; c.fillRect(x, y, .5, .5);
    if (salon) { c.save(); c.translate(x,y); c.rotate(.7854); c.fillStyle = '#965e3b'; c.fillRect(-.055,-.055,.11,.11); c.restore(); }
  }
  const sombra = (x,y,w,h) => {
    c.save(); c.translate(x,y); c.scale(w,h);
    const g = c.createRadialGradient(0,0,0,0,0,1); g.addColorStop(0,'#30160b99'); g.addColorStop(1,'#30160b00');
    c.fillStyle = g; c.fillRect(-1,-1,2,2); c.restore();
  };
  for (const [u,v] of mesas) sombra(u,v,1.15,1.32);
  for (const u of [6.45,11.55]) sombra(u,4.7,1.25,5.5);
  sombra(8,10.6,3,1.3); sombra(2.5,16.3,6,2.1);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function buildLucerna() {
  if (LUC.group) return;
  const z = gt(...xy(puerta,0)) + .32 + .64;
  const grupo = new THREE.Group(); grupo.name = 'la-lucerna';
  grupo.position.set(x0,z,-y0); grupo.rotation.y = -H;
  const fachada = new Buf(), salon = new Buf(), adorno = new Buf(), luz = new Buf(), cristal = new Buf(), letras = new Buf(), piso = new Buf();
  const F = { a: [0,0], tx: 1, ty: 0, nx: 0, ny: -1 }, colores = new Map(), R = rnd(1943);
  const tinte = c => { if (!colores.has(c)) colores.set(c,rgb(c)); return colores.get(c); };
  const b = (m,u,v,h,w,d,a,c) => caja(m,F,u,u+w,-v-d,-v,h,h+a,tinte(c));
  const cil = (m,u,v,h,r,s,a,c,n) => tubo(m,u,v,h,h+a,r,s,tinte(c),n);
  const crema = '#f1e4ce', azul = '#657289', oro = '#e0ab59', nogal = '#643c2c', roble = '#c48c58', hierro = '#30272a', blanco = '#fff4dd';
  const exterior = (...args) => b(fachada,...args), interior = (...args) => b(salon,...args), detalle = (...args) => b(adorno,...args);
  const tira = (...args) => b(luz,...args,'#fff0c1');

  /* Volumen de los tres pisos altos. El predio se angosta detrás del salón de ventas. */
  exterior(-.25,-.015,-1.3,.26,7.8,14.99,'#d7c7ae');
  exterior(0,0,2.94,12.58,8.35,10.75,crema);
  exterior(0,8.35,2.94,9.54,8.7,10.75,crema);
  exterior(0,0,-1.3,6.58,1.07,4.25,crema);
  exterior(12.27,0,-1.3,.31,8.4,4.25,crema);
  exterior(.02,-.04,6.64,2.6,.04,6.95,azul);
  exterior(6.63,-.04,2.95,5.61,.04,3.7,azul);
  exterior(4.09,-.05,6.64,6.15,.05,7.05,'#495568');
  function ventana(u,z,w,h,vidrio = '#303137') {
    exterior(u,-.055,z,w,.06,h,hierro);
    exterior(u+.055,-.062,z+.06,w-.11,.01,h-.12,vidrio);
    exterior(u,-.12,z-.05,w,.13,.06,'#c7beb0');
    detalle(u+w*.5,-.087,z,.04,.05,h,hierro);
    for (let j = 1; j <= 4; j++) detalle(u,-.079,z+h-j*.048,w,.03,.021,hierro);
  }
  for (const u of [4.23,6.7,10.56]) ventana(u,4.18,1.62,1.77);
  ventana(.42,4.27,1.84,1.84);
  for (const h of [6.68,10.02]) {
    ventana(.45,h+.56,1.83,1.96,'#485465'); ventana(2.95,h+.54,.92,2.17);
    ventana(10.98,h+1.47,1.1,.62); ventana(4.75,h+.04,4.82,2.31);
    exterior(4.1,-.97,h,6.15,.97,.99,azul);
    exterior(4.1,-.97,h+.93,6.15,1,.066,'#8e98a3');
    exterior(4.1,-.97,h-.085,6.15,1,.09,'#444a55');
    for (const u of [4.82,7.18,9.59]) detalle(u,-1.04,h+.33,.09,.08,.105,hierro);
  }
  exterior(4.1,-.97,13.35,6.15,1,.36,azul);
  /* Aleros, placa de latón y juntas de la piedra del primer cuerpo. */
  for (let i=0;i<13;i++) detalle(.02,-.018,.06+i*.515,6.53,.022,.009,'#cabbab');
  detalle(1.33,-.055,3.04,1.1,.09,1.4,oro);
  detalle(1.4,-.062,3.11,.96,.01,1.26,crema);
  for (const s of [-1,1]) {
    barra(adorno,[1.88,-.08,4.17],[1.88+s*.34,-.08,3.74],.018,tinte(oro));
    barra(adorno,[1.88,-.08,3.31],[1.88+s*.34,-.08,3.74],.018,tinte(oro));
  }
  for (const u of [.22,2.33]) { ventana(u,-.43,1.03,3.04); detalle(u+.78,-.125,.61,.038,.06,.58,oro); }
  ventana(1.56,.54,.56,2); exterior(3.82,-.052,.01,2.2,.06,2.76,'#201e20');
  for (let i = 0; i < 21; i++) detalle(3.84+i*.107,-.077,.03,.014,.026,2.72,'#655b55');
  for (let j = 0; j < 29; j++) detalle(3.84,-.077,.032+j*.097,2.16,.025,.014,'#655b55');
  for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) detalle(4+i*.43,-.105,.18+j*.39,.135,.04,.152,oro);
  /* Cuatro huellas, la última a nivel del salón. El vidrio fijo deja abierto el paso. */
  for (let i = 0; i < 4; i++) {
    const h = (i-3)*.16;
    exterior(6.58,i*.32,-1.18,5.69,.325,1.18+h,'#965342');
    detalle(6.58,i*.32-.012,h-.018,5.69,.035,.021,'#deb597');
    for (let j=1;j<12;j++) detalle(6.58+j*.475,i*.32-.004,h-.157,.008,.32,.16,'#c48f77');
  }
  exterior(6.53,-.11,2.9,5.79,.25,.085,hierro);
  interior(10.06,1.33,0,.49,.5,2.94,roble);
  b(cristal,10.55,1.47,.05,1.72,.035,2.84,'#bddef3');
  interior(10.55,1.43,.97,1.72,.06,.17,'#b3a992');
  interior(10.55,1.43,0,1.72,.08,.08,hierro);
  for (const v of [.25,1.24]) cil(salon,11.8,v,-.57,.026,.026,1.49,'#bab5a7');
  barra(adorno,[11.8,.22,.92],[11.8,1.26,.92],.035,tinte('#d8d1c6'));

  /* Piso continuo y muros. Los detalles de las vitrinas no entran en la colisión. */
  interior(0,1.06,-1.28,12.28,7.29,1.27,nogal); interior(0,8.35,-1.28,9.54,8.7,1.27,nogal);
  for (const [v0,v1,w] of [[1.06,8.35,12.28],[8.35,17.05,9.54]])
    piso.quad([0,v0,0],[w,v0,0],[w,v1,0],[0,v1,0],[0,1-v0/17.067,w/12.8,1-v0/17.067,w/12.8,1-v1/17.067,0,1-v1/17.067]);
  interior(.01,1,0,.19,16,2.95,'#543c31'); interior(0,16.86,0,9.55,.19,2.95,'#6a685a');
  interior(9.34,8.21,0,3.04,.17,2.95,crema); interior(9.36,8.35,0,.18,8.7,2.95,crema);
  /* El vecino de atrás entra unos 25 cm en el salón; un forro de pared lo tapa. */
  interior(9.02,13.86,0,.34,3.05,2.95,crema);
  interior(0,1.07,2.85,12.27,7.28,.08,'#b59779'); interior(.1,8.35,2.85,9.38,8.6,.08,'#996e4e');
  interior(6.8,12.09,0,2.58,.2,2.9,nogal);
  for (let i=0;i<32;i++) detalle(6.84+i*.078,12.065,0,.043,.045,2.85,roble);
  for (let k=0;k<8;k++) {
    const v = 1.2 + k*1.35;
    tira(7.84,v,2.805,1.57,.07,.045);
    for (const u of [6.16,10.82]) if (u < 10 || v < 8) cil(luz,u,v,2.8,.085,.085,.04,'#fff1c8');
  }
  for (let i=0;i<12;i++) detalle(.18,1.4+i*1.33,2.65,5.64,.11,.2,nogal);
  for (const v of [3.25,7.43,13.09]) {
    interior(5.41,v,0,.33,.32,2.95,roble);
    tira(5.755,v+.13,.93,.018,.05,1.65);
  }

  /* A la izquierda, pastelería. A la derecha, los estantes de dulces y turrones. */
  const dulces = ['#d59639','#eaad78','#954732','#853d29','#efddac','#d26554','#a3ccaf'];
  for (const u of [6.25,10.86]) {
    const cara = u < 8 ? u+.88 : u;
    interior(u,2.24,0,.88,4.82,.58,roble);
    detalle(u,2.22,.04,.89,4.86,.11,nogal);
    detalle(u,2.21,.56,.91,4.9,.05,hierro);
    b(cristal,u,2.24,.61,.88,4.82,.82,'#e1fcff');
    for (let j = 0; j <= 3; j++) {
      detalle(cara-.018,2.24+j*1.6,.57,.036,.038,.9,hierro);
      detalle(u,2.24+j*1.6,1.42,.89,.038,.04,hierro);
    }
    for (let k=0;k<3;k++) {
      const z = .61 + k*.28;
      detalle(u,2.24,z,.88,4.82,.024,crema);
      tira(cara-.016,2.24,z+.02,.034,4.8,.018);
      for (let j=0;j<12;j++) {
        const v=2.46+j*.38, color=dulces[(j+3*k)%dulces.length];
        if (u < 8) {
          cil(adorno,u+.49,v,z+.026,.15,.15,.105,color,9);
          cil(adorno,u+.49,v,z+.13,.158,.146,.032,blanco,9);
          cil(adorno,u+.49,v,z+.162,.058,.031,.042,'#ad2034');
        } else detalle(u+.13,v-.14,z+.025,.46,.32,.205,color);
      }
    }
    detalle(u,2.24,1.42,.89,4.82,.04,hierro);
  }
  for (let j=0;j<5;j++) {
    detalle(11.86,1.98,.48+j*.44,.4,5.55,.05,nogal);
    tira(11.86,1.98,.44+j*.44,.03,5.55,.022);
    for (let k=0;k<21;k++) detalle(11.91,2.02+k*.26,.53+j*.44,.3,.22,.24+R()*.12,dulces[((k>>2)+j)%dulces.length]);
  }

  /* Mostrador del fondo. La vitrina tiene un frente sólido y la tapa de vidrio. */
  const v = barraHelados;
  interior(6.43,v,0,2.9,.94,.85,roble);
  interior(6.41,v-.01,.74,2.94,.97,.13,hierro);
  b(cristal,6.43,v,.87,2.9,.94,.44,'#cce8f6');
  for (const u of [6.43,7.88,9.3]) detalle(u,v,.85,.033,.95,.48,hierro);
  detalle(6.42,v,1.29,2.93,.035,.045,hierro);
  tira(6.48,v+.07,1.275,2.78,.035,.023);
  for (let i=0;i<8;i++) {
    const u = 6.51 + i*.35;
    detalle(u,v+.07,.87,.32,.7,.08,'#b3b0ac');
    const sabor = ['#fff0bd','#e690ae','#562718','#bdcf76','#f3ab43','#bd477b','#965331','#f0c992'][i];
    for (let j=0;j<3;j++) cil(adorno,u+.16,v+.2+j*.21,.949,.136,.092,.078+R()*.04,sabor,8);
  }
  for (let j=0;j<3;j++) for (let i=0;i<5;i++)
    cil(adorno,6.64+j*.19,10.8,1.34+.032*i,.025,.089,.2,'#d7984f',9);
  detalle(8.67,10.66,1.34,.4,.12,.25,hierro);
  detalle(8.7,10.65,1.37,.34,.02,.19,'#79bbbe');

  /* Listones de madera, apliques y paneles de color de la pared lateral. */
  detalle(9.33,8.35,0,.03,3.73,2.85,'#512e25');
  for (let i=0;i<33;i++) detalle(9.29,8.38+i*.11,0,.055,.067,2.83,'#90563e');
  detalle(9.36,8.15,0,2.87,.06,.94,nogal);
  detalle(9.34,8.14,.91,2.89,.09,.055,roble);
  for (const u of [9.56,11.06]) {
    detalle(u,8.125,1.28,1.05,.08,1.17,hierro);
    detalle(u+.045,8.112,1.325,.96,.02,1.08,crema);
    /* Dos láminas de la casa: cucurucho y pastel. */
    if (u < 10) {
      adorno.tri([u+.52,8.094,1.43],[u+.27,8.094,1.97],[u+.77,8.094,1.97],null,tinte(roble));
      for (let i=0;i<16;i++) {
        const p = k => [u+.52+Math.cos(k*Math.PI/8)*.26,8.088,1.99+Math.sin(k*Math.PI/8)*.24];
        adorno.tri([u+.52,8.088,1.99],p(i),p(i+1),null,tinte('#ae3955'));
      }
    } else {
      for (let j=0;j<5;j++) detalle(u+.21,8.09,1.59+j*.084,.63,.03,.084,j%2?oro:nogal);
      for (const x of [.36,.52,.68]) detalle(u+x-.055,8.09,2.01,.11,.03,.105,'#ae3955');
    }
    tira(u+.08,8.07,2.52,.88,.06,.027);
  }
  for (let i=0;i<6;i++) {
    const v=2.24+i*2.52;
    detalle(.19,v,0,.084,.11,2.68,roble);
    detalle(.26,v-.055,1.53,.11,.21,.6,hierro);
    tira(.37,v-.027,1.58,.018,.16,.5);
    for (let k=0;k<8;k++) detalle(.205,v+.23+k*.26,.08,.04,.205,.98,nogal);
  }
  detalle(.22,1.28,1.05,.12,15.46,.06,roble);

  /* Comedor, con una silla libre que mira hacia la mesa y espacio para salir a su derecha. */
  function silla(u,v,signo) {
    interior(u-.237,v-.231,.398,.474,.462,.052,crema);
    interior(u-.239,v-signo*.218-.025,.46,.478,.05,.414,'#b48661');
    for (const a of [-.18,.18]) for (const f of [-.17,.17])
      barra(adorno,[u+1.12*a,v+1.12*f,0],[u+a,v+f,.41],.023,tinte(nogal));
  }
  const mesas = [mesa,[1.34,8.16],[3.77,7.37],[1.35,12.05],[3.9,14.18],[1.45,14.88],[3.48,3.8],[1.38,4.61],[7.09,14.91]];
  for (const [u,v] of mesas) {
    cil(salon,u,v,0,.25,.25,.04,hierro,10); cil(salon,u,v,.04,.073,.073,.7,hierro);
    cil(salon,u,v,.735,.534,.534,.065,'#f3d9b3',20);
    detalle(u-.092,v-.04,.8,.184,.078,.164,nogal); detalle(u-.066,v-.044,.838,.132,.01,.095,oro);
    for (const s of [-1,1]) silla(u,v-s*.81,s);
    /* Pantallas de mimbre y el cordón hasta el techo. */
    cil(adorno,u,v,2.45,.011,.011,.41,hierro,5);
    cil(luz,u,v,2.18,.22,.13,.34,'#ffcb71',12);
    for (let j=0;j<5;j++) cil(adorno,u,v,2.16+j*.07,.237-j*.018,.245-j*.018,.023,'#b16f32',14);
  }

  /* Jardineras, con hojas dobladas en la nervadura. */
  for (const [u,v,w] of [[.25,16.12,8.95],[.42,1.51,4.92]]) {
    interior(u,v,0,w,.59,.56,'#5d5041');
    detalle(u-.02,v-.03,.53,w+.05,.65,.08,'#877765');
    for (let j=0;j<w*16;j++) {
      const x=u+R()*w, y=v+.31, h=.25+R()*(v>10?1.7:.6), dx=R()*.6-.3, dy=R()*.57-.38;
      const a=[x,y,.61], c=[x+dx,y+dy,.61+h], m=[x+dx*.6,y+dy*.6-.065,.61+h*.68];
      for (const s of [-1,1]) {
        const q=[m[0]+s*.113,m[1]+.065,m[2]], f=tinte(s<0?'#497335':'#7da347');
        adorno.quad(a,q,c,m,null,f);
      }
    }
  }

  /* Luz cálida integrada al material. No se añaden luces que afecten al resto del mapa. */
  const mate = (calor,map=null) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.79, side:THREE.DoubleSide, map });
    if (calor) m.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>',
        '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.55,.41,.29) * (.74 + .26 * normal.y);');
    };
    return m;
  };
  const pon = (buf, mat, lejos, choca, sombra=false) => {
    const m = buf.mesh(mat,sombra);
    m.userData.lejos = lejos;
    if (!choca) m.userData.sinChoque = true;
    grupo.add(m);
  };
  const madera = mate(true);
  pon(fachada,mate(false),2200,true,true);
  pon(salon,madera,130,true);
  pon(adorno,madera,60,false);
  pon(piso,mate(true,baldosas(mesas)),95,true);
  pon(cristal,new THREE.MeshStandardMaterial({ transparent:true, depthWrite:false, opacity:.18, roughness:.18, vertexColors:true }),70,true);
  pon(luz,new THREE.MeshBasicMaterial({ vertexColors:true, toneMapped:false }),80,false);
  const rotulos = letreros(letras);
  pon(letras,new THREE.MeshBasicMaterial({ map:rotulos, alphaTest:.39, toneMapped:false }),180,false);
  grupo.updateMatrixWorld(true); grupo.matrixAutoUpdate = false;
  G.scene.add(grupo); LUC.group = grupo; LUC.z = z;
  const [x,y] = xy(mesa[0],mesa[1]-.81);
  W.sitioLucerna = {
    puesto: { x, y, z, h:H },
    sale: [...xy(mesa[0]+.96,mesa[1]-.81), z, H],
    llega: [...xy(puerta,-1.14), H]
  };
}
