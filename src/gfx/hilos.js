/* Cables y otras líneas finas. Al dibujar sin tarjeta gráfica (SwiftShader, con suavizado 4×), un tramo que mide menos de una décima de píxel sale con
   color y profundidad inválidos: la catenaria del tren, a medio kilómetro, asomaba en puntitos blancos por delante de las fachadas. Cada vértice lleva
   el otro extremo de su tramo, y los tramos que no llegan a una fracción de píxel no se dibujan. */
import * as THREE from 'three';

const VERT = `#include <project_vertex>
  { vec4 q = projectionMatrix * modelViewMatrix * vec4(otro, 1.0);
    if (gl_Position.w > 0.0 && q.w > 0.0 && length(gl_Position.xy / gl_Position.w - q.xy / q.w) < .0006) gl_Position = vec4(0.0, 0.0, 2.0, 1.0); }`;
/* geo: pares de puntos sin índice, que no cambian después */
export function hilos(geo, mat) {
  const p = geo.attributes.position.array, o = new Float32Array(p.length);
  for (let i = 0; i + 5 < p.length; i += 6) for (let k = 0; k < 3; k++) { o[i + k] = p[i + 3 + k]; o[i + 3 + k] = p[i + k]; }
  geo.setAttribute('otro', new THREE.BufferAttribute(o, 3));
  if (!mat.userData.hilo) { mat.userData.hilo = true; const antes = mat.onBeforeCompile, clave = 'hilo' + antes.toString();   /* props.js ya retoca el suyo: se suman */
    mat.customProgramCacheKey = () => clave;
    mat.onBeforeCompile = (s, r) => { antes.call(mat, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 otro;').replace('#include <project_vertex>', VERT); }; }
  return new THREE.LineSegments(geo, mat);
}
