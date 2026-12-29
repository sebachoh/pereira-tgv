/* Parque de las Araucarias (Santa Rosa de Cabal) y su marco: lo que dan OpenStreetMap y el relieve de 30 m, en
   coordenadas del juego. Lo escribe tools/araucarias.py: no se edita a mano. */
/* el marco del módulo: origen en el cruce de la calle 12 con la carrera 15; u por la calle 12 hacia la carrera 14
   (95.3 m hasta su cruce); v hacia la calle 13 (el cruce nororiental cae en u 94.0, v 93.4) */
export const ARA_MARCO = { o: [10993.31, 9071.57], u: [0.95702, 0.29001], v: [-0.29001, 0.95702], lado: 95.3 };
/* ejes de las cuatro calles, en el marco (u, v), de OpenStreetMap */
export const ARA_EJES = { c12: [[-98.3, -1.6], [-8.1, -0.1], [0, 0], [16.3, 0.5], [70.5, 0.3], [95.3, 0], [191.5, -1.6]], c13: [[-121.1, 91.9], [-98.6, 91.9], [-1.1, 92.8], [94, 93.4], [191.2, 94.6]], k14: [[94, -98.7], [95.1, -89.7], [97, -78.3], [97.3, -56.8], [95.8, -22.7], [95.3, 0], [94, 93.4], [94, 191.7]], k15: [[-2.6, -98.9], [0, 0], [-1.1, 92.8], [-3.6, 191.7]] };
/* el contorno del parque según OpenStreetMap (vía 998065243) */
export const ARA_PARQUE = [[10975.6, 9151.1], [10996, 9091.3], [11004.4, 9086.5], [11070.8, 9106.5], [11074, 9114.6], [11053.7, 9176.7], [11045.6, 9179.4], [10980.8, 9159.4]];
/* Centro Administrativo Municipal (vía 654281907, building:levels = 8) y teatro (vía 1066605169) */
export const ARA_CAM = { pisos: 8, P: [[11096.6, 9110.7], [11105.3, 9113], [11106.7, 9107.9], [11127.6, 9113.6], [11124.6, 9124.6], [11118.9, 9123.1], [11115, 9137.2], [11126, 9140.2], [11124.2, 9146.7], [11089.3, 9137.2]] };
export const ARA_TEATRO = [[10892.8, 9089.2], [10880.3, 9129.8], [10898.9, 9134.7], [10905.7, 9111.9], [10942.8, 9121.9], [10948.3, 9105.6]];
/* el monumento a Bolívar (nodo tourism=artwork) y el punto de la basílica */
export const ARA_MONUMENTO = [11030.1, 9127.3];
export const ARA_BASILICA = [11036.3, 9079.3];
/* locales con nombre en las cuadras que dan al parque: [nombre, clase, x, y] */
export const ARA_LOCALES = [
  ["El Faro", 'newsagent', 10986.1, 9059.6],
  ["EMPOCABAL", 'water_utility', 10981.7, 9081.1],
  ["Basilica Menor Nuestra Señora de las Victorias", 'place_of_worship', 11036.3, 9079.3],
  ["Alcaldía Municipal de Santa Rosa de Cabal", 'townhall', 11089.4, 9113.4],
  ["Punto de informacion turistica", 'information', 10971.7, 9111.9],
  ["Apostar", 'lottery', 11079.6, 9128.8],
  ["ChoriSant", 'restaurant', 10969.2, 9119.7],
  ["Cruz Verde", 'pharmacy', 11072.8, 9160.6],
  ["WOM", 'mobile_phone', 10953.4, 9168.5],
  ["Opticolor", 'optician', 10954.3, 9166.0],
  ["Lor Men", 'clothes', 10955.0, 9163.7],
  ["Arreperos", 'restaurant', 10961.3, 9144.4],
  ["BBVA", 'bank', 10969.4, 9170.2],
  ["Hotel del Café", 'hotel', 10980.3, 9173.4],
  ["Davivienda", 'bank', 11018.7, 9182.9],
  ["Félix Burger", 'fast_food', 11029.9, 9183.9],
  ["Dulce Tentación", 'bakery', 11044.5, 9191.1],
  ["Aka", 'shoes', 10951.1, 9175.6],
  ["Evacol", 'clothes', 10951.9, 9173.4],
  ["Brooklyn Store", 'clothes', 10952.6, 9171.0],
  ["Banco W", 'bank', 10974.1, 9179.1],
  ["Bancolombia", 'bank', 11041.0, 9202.1]
];
/* plano ajustado a 961 cotas del relieve de 30 m (Terrain Tiles) en 300 × 300 m: z = z0 + gx·(x − x0) + gy·(y − y0);
   error medio 4.13 m, peor 12.59 m (copas y edificios incluidos) */
export const ARA_PLANO = { z0: 1699.99, gx: 0.02221, gy: -0.04110, x0: 11025.9, y0: 9129.5 };
