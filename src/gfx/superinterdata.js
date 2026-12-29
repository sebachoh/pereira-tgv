/* Super Inter de Playa Rica (Dosquebradas), en metros. Cartografía 1:1.000 del IGAC y, el contorno de la tienda, OpenStreetMap
   (© colaboradores, ODbL). marco: esquina occidental de la nave en el mapa del juego y ejes u (de atrás hacia la avenida) y v (al
   nororiente); todo lo demás va en [u, v] o [u, v, cota sobre 1.400 m]. Lo escribe tools/superinter.py: no se edita a mano. */
export const SINTER = {
  marco: { x: 4892.72, y: 6223.23, ux: 0.8051, uy: -0.5931 },
  tienda: [[2.3,3.8],[57.0,2.7],[63.3,9.0],[64.2,40.1],[3.3,41.3]],
  fondo: 142.3, alero: 33.7,
  pie34: [[57.9,1.5,26.3],[57.0,0.5,26.3],[44.4,0.3,25.7],[31.6,0.3,25.1],[17.6,0.2,24.8],[4.5,0.1,24.5],[-0.4,-0.0,24.4],[-0.4,20.4,26.0],[-0.4,22.2,25.9]],
  bordillo: [[53.7,140.1,26.4],[53.8,142.9,26.4],[67.0,142.2,26.4],[67.9,141.6,26.4],[68.0,141.5,26.4],[64.0,84.4,26.1]],
  muro: [[79.5,4.6,28.2],[80.1,23.6,28.5],[80.9,44.5,28.8],[81.8,65.6,28.8],[82.3,81.0,28.8],[82.8,94.9,28.8],[83.2,109.6,28.8],[83.7,126.0,29.1],[84.0,143.0,29.1],[84.4,154.4,29.1],[84.9,164.4,29.1],[85.9,164.5,29.1]]
};
