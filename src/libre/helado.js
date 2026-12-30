/* El cucurucho se crea una sola vez, al pedirlo. Su origen es el punto de agarre.
   La postura se aplica después de mezclar la marcha y se deshace antes de la siguiente mezcla. */
import * as THREE from 'three';
import { enMostrador } from '../gfx/lucerna.js';
import { Buf } from '../gfx/victoria.js';
import { tubo, rgb } from '../gfx/calle.js';
import { rnd } from '../gfx/pintadas.js';

function cucurucho(luz, bolas = true) {
  const B = new Buf(), R = rnd(6143), vuelta = 2 * Math.PI;
  const aro = (z, r, h, rt, c) => tubo(B, 0, 0, z, z+h, r, rt, rgb(c), 20);
  aro(-.112,.002,.205,.053,'#ca7931');
  /* El rombo de la galleta, dos familias de hélices que se cierran hacia la punta. */
  for (let j=0;j<12;j++) for (const dir of [-1,1]) {
    const p = (t,d) => {
      const a = j*vuelta/12 + dir*t*2.7 + d, r = .003 + t*.051;
      return [Math.sin(a)*r,Math.cos(a)*r,-.112+t*.205];
    };
    for (let i=0;i<10;i++) B.quad(p(i/10,0),p(i/10,.073),p((i+1)/10,.073),p((i+1)/10,0),null,rgb('#f2b459'));
  }
  aro(.083,.054,.012,.056,'#f1ab4e');
  aro(-.086,.01,.129,.043,'#fff5df');
  aro(.028,.04,.008,.042,'#198297');
  aro(.039,.0425,.005,.044,'#ae1748');
  const bola = (x,y,z,r,h,c,n) => {
    const p = (i,j) => {
      const a = i*vuelta/n, b = Math.PI*(j/(n/2)-.5), d = r*Math.cos(b);
      return [x+d*Math.cos(a),y+d*Math.sin(a),z+h*Math.sin(b)];
    };
    for (let j=0;j<n/2;j++) for (let i=0;i<n;i++)
      B.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),null,rgb(c).map(k=>k*(.91+R()*.09)));
  };
  if (bolas) {
  bola(0,0,.108,.064,.045,'#fff3cc',14);
  bola(0,0,.153,.056,.054,'#e96595',16);
  for (let i=0;i<26;i++) {
    const a=R()*vuelta, e=R()*1.45, r=.055*Math.cos(e);
    bola(Math.cos(a)*r,Math.sin(a)*r,.153+.054*Math.sin(e),.005,.004,i%4?'#fff5d5':'#78183d',4);
  }
  }
  const m = B.mesh(new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.83, side:THREE.DoubleSide }),true);
  /* Recibe la misma luz nocturna que la mano. */
  m.material.onBeforeCompile = shader => {
    shader.uniforms.uLuz = luz;
    shader.fragmentShader = 'uniform float uLuz;\n' + shader.fragmentShader.replace('#include <lights_fragment_end>',
      '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.,.84,.62) * uLuz;');
  };
  m.name = 'cucurucho-lucerna'; m.userData.sinChoque = true;
  m.rotation.x = Math.PI/2; m.position.set(.069,.045,-.004); m.updateMatrix();
  return m;
}

/* Ejes de Rocketbox: +X va de la articulación a la siguiente. En la mano derecha
   +Y mira hacia la palma y +Z sale por el lado del pulgar. */
const ejeX = new THREE.Vector3(), ejeY = new THREE.Vector3(), ejeZ = new THREE.Vector3();
const mat = new THREE.Matrix4(), giro = new THREE.Quaternion(), padre = new THREE.Quaternion();
function orientar(hueso, personaje, x, y, z, arriba) {
  ejeX.set(x,y,z).normalize();
  ejeY.crossVectors(arriba,ejeX).normalize();
  ejeZ.crossVectors(ejeX,ejeY);
  giro.setFromRotationMatrix(mat.makeBasis(ejeX,ejeY,ejeZ)).premultiply(personaje.quaternion);
  hueso.parent.getWorldQuaternion(padre);
  hueso.quaternion.copy(padre.invert().multiply(giro));
}
const lateral = new THREE.Vector3(1,0,0), vertical = new THREE.Vector3(0,1,0);
let agarre = null, pedido = false; const tactil = matchMedia('(pointer:coarse)');

function preparaAgarre(per) {
  const huesos = {};
  per.modelo.traverse(o => {
    if (o.isBone && o.name.startsWith('Bip01_R_')) huesos[o.name.slice(8)] = o;
  });
  const { UpperArm, Forearm, Hand } = huesos;
  if (!UpperArm || !Forearm || !Hand) return null;
  const cono = cucurucho(per.luz); Hand.add(cono);
  const dedos = [];
  for (let i=1;i<=4;i++) for (const [j,angulo] of [['',1.04],['1',1.03],['2',.55]]) {
    const d = huesos['Finger'+i+j];
    if (d) dedos.push([d,angulo]);
  }
  const pulgar = huesos.Finger0;
  if (pulgar) dedos.push([pulgar,.4]);
  const originales = [UpperArm,Forearm,Hand,...dedos.map(d=>d[0])].map(o=>[o,o.quaternion.clone()]);
  return { UpperArm, Forearm, Hand, cono, galleta: cucurucho(per.luz,false).geometry, dedos, originales };
}

export function ofreceHelado(yo, per, accion, flash) {
  if (yo.aire || !enMostrador(yo.x,yo.y,yo.z)) return;
  if (pedido) return '¡Aquí tienes tu helado de mora y coco! ' + (tactil.matches ? 'Toca «Lanzar» para tirarlo' : 'Con un clic lo lanzas');
  accion('Pedir un helado', 'La Lucerna · Cucurucho de mora y coco', () => {
    if (pedido || !enMostrador(yo.x,yo.y,yo.z)) return;
    agarre ??= preparaAgarre(per);
    if (!agarre) return flash('No se pudo colocar el helado en la mano');
    pedido = true; yo.accion = null;
  });
}

export function sueltaPostura(salir = false) {
  if (!agarre) return;
  if (agarre.aplicado) for (const [o,q] of agarre.originales) o.quaternion.copy(q);
  agarre.aplicado = false; agarre.cono.visible = false;
  if (salir) pedido = false;
}

export function llevaHelado(yo, per) {
  if (!pedido || yo.modo !== 'pie') return;
  const { UpperArm, Forearm, Hand, cono, dedos, originales } = agarre;
  for (const [o,q] of originales) q.copy(o.quaternion);
  const cerca = yo.cam.n === 2;
  orientar(UpperArm,per.group,cerca ? -.12 : -.48,cerca ? -.38 : -.66,cerca ? .88 : .52,lateral);
  orientar(Forearm,per.group,cerca ? .05 : -.22,.82,.92,lateral);
  orientar(Hand,per.group,cerca ? .68 : .12,0,1,vertical);
  for (const [d,angulo] of dedos) d.rotation.z = angulo;
  agarre.aplicado = true; cono.visible = true;
}

/* para lanzarlo (golpe.js): si se lleva uno, las piezas, y quitarlo de la mano. La postura se deshace en el cuadro siguiente */
export const conHelado = () => pedido;
export const helado = () => (pedido ? agarre : null);
export function sueltaHelado() { pedido = false; agarre.cono.visible = false; }

export function manoEnPrimeraPersona() { return pedido && agarre.aplicado; }
