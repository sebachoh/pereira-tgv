/* Cruces con semáforo que el mapa (OpenStreetMap) no trae: [x, y, procedencia, nombre, ciclo en segundos, peatonal].
   El punto es aproximado: semaforos.js lo lleva al cruce de las dos vías.
   · confirmado: carreras 9, 10 y 11 con calles 24, 25 y 26 y carrera 9 con calle 27, con su ciclo (Instituto de Movilidad de Pereira, informe de la
     «ola verde», octubre de 2025: dos semáforos por poste, ciclos de 60 y 70 s sin coordinar, dos grupos peatonales en la calle 24);
     carrera 8.ª con calle 20 (Alcaldía de Pereira, mayo de 2022); calle 14 con Circunvalar (cebras semaforizadas de OpenStreetMap).
     Carrera 7.ª con calles 13, 14, 16, 17, 19, 21, 23 a 33 y carrera 8.ª con calles 13, 14, 16, 21, 23 a 28, 30 y 31: vistos en Street View (el punto exacto del poste es aproximado).
     Carrera 6.ª con calles 13, 14, 17, 18, 19, 21, 26 y 27: vistos en Street View (2019 y 2024); en las demás esquinas de la 6.ª no se ve ninguno.
   · estimado: las carreras 7.ª y 8.ª en las demás esquinas del Centro. Son los dos ejes principales, pero cada esquina está por verificar. */
const C = 'confirmado', E = 'estimado';
export const CRUCES_SEM = [
  [2440, 3429, C, 'Carrera 9 con calle 24', 60], [2430, 3336, C, 'Carrera 10 con calle 24', 60, 1], [2420, 3243, C, 'Carrera 11 con calle 24', 60],
  [2348, 3437, C, 'Carrera 9 con calle 25', 70], [2336, 3348, C, 'Carrera 10 con calle 25', 70], [2327, 3255, C, 'Carrera 11 con calle 25', 70],
  [2254, 3449, C, 'Carrera 9 con calle 26', 60], [2242, 3360, C, 'Carrera 10 con calle 26', 60], [2233, 3268, C, 'Carrera 11 con calle 26', 60],
  [2162, 3458, C, 'Carrera 9 con calle 27', 60], [2828, 3480, C, 'Carrera 8 con calle 20'], [3324, 2908, C, 'Calle 14 con avenida Circunvalar'],
  [3487, 3496, C, 'Carrera 7 con calle 13'], [3389, 3507, C, 'Carrera 7 con calle 14'], [3301, 3523, E, 'Carrera 7 con calle 15'], [3207, 3534, C, 'Carrera 7 con calle 16'],
  [3118, 3545, C, 'Carrera 7 con calle 17'], [3021, 3556, E, 'Carrera 7 con calle 18'], [2928, 3562, C, 'Carrera 7 con calle 19'], [2833, 3572, E, 'Carrera 7 con calle 20'],
  [2741, 3584, C, 'Carrera 7 con calle 21'], [2648, 3599, E, 'Carrera 7 con calle 22'], [2555, 3611, C, 'Carrera 7 con calle 23'], [2460, 3620, C, 'Carrera 7 con calle 24'],
  [2369, 3625, C, 'Carrera 7 con calle 25'],
  [3476, 3403, C, 'Carrera 8 con calle 13'], [3385, 3414, C, 'Carrera 8 con calle 14'], [3289, 3426, E, 'Carrera 8 con calle 15'], [3195, 3437, C, 'Carrera 8 con calle 16'],
  [3107, 3447, E, 'Carrera 8 con calle 17'], [3012, 3456, E, 'Carrera 8 con calle 18'], [2918, 3469, E, 'Carrera 8 con calle 19'], [2729, 3488, C, 'Carrera 8 con calle 21'],
  [2637, 3502, E, 'Carrera 8 con calle 22'], [2544, 3513, C, 'Carrera 8 con calle 23'], [2452, 3520, C, 'Carrera 8 con calle 24'], [2359, 3530, C, 'Carrera 8 con calle 25'],
  [2276, 3636, C, 'Carrera 7 con calle 26'], [2183, 3647, C, 'Carrera 7 con calle 27'], [2090, 3658, C, 'Carrera 7 con calle 28'], [1998, 3670, C, 'Carrera 7 con calle 29'],
  [1904, 3679, C, 'Carrera 7 con calle 30'], [1811, 3691, C, 'Carrera 7 con calle 31'], [1715, 3701, C, 'Carrera 7 con calle 32'], [1626, 3711, C, 'Carrera 7 con calle 33'],
  [2265, 3541, C, 'Carrera 8 con calle 26'], [2172, 3552, C, 'Carrera 8 con calle 27'], [2079, 3562, C, 'Carrera 8 con calle 28'], [1893, 3584, C, 'Carrera 8 con calle 30'],
  [1801, 3596, C, 'Carrera 8 con calle 31'],
  [3001, 2579, C, 'Calle 17 con carrera 17'], [3007, 2630, E, 'Calle 17 con carrera 16 Bis'], [3063, 3072, E, 'Calle 17 con carrera 12'],
  [3500, 3589, C, 'Carrera 6 con calle 13'], [3400, 3601, C, 'Carrera 6 con calle 14'], [3125, 3633, C, 'Carrera 6 con calle 17'], [3033, 3644, C, 'Carrera 6 con calle 18'], [2939, 3655, C, 'Carrera 6 con calle 19'], [2752, 3676, C, 'Carrera 6 con calle 21'], [2286, 3730, C, 'Carrera 6 con calle 26'], [2194, 3740, C, 'Carrera 6 con calle 27']];
