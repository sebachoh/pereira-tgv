/* Avenida 30 de Agosto entre las calles 19 y 27 (avenida30.js): ejes de OpenStreetMap en metros del juego, de occidente a oriente, y lo que se
   leyó en Street View (febrero de 2026; algunas vistas, de 2024 y 2019) y en la foto aérea: anchos, cruces y la tabla de edificios.
   Los edificios se nombran por un punto de adentro, no por su número. */

/* calzada sur (hacia el oriente), su carril del Megabús, calzada norte (hacia el occidente) y el suyo */
export const SUR = [[2126.4, 3088.8], [2134.2, 3087.4], [2219.9, 3073.1], [2278.8, 3063.6], [2290.5, 3062.2], [2305.2, 3061.3], [2391.1, 3058.2], [2402, 3057.6], [2436.5, 3055.8], [2443.8, 3054.9], [2450.9, 3053.6], [2456.9, 3051.6], [2464, 3049], [2469.6, 3046.5], [2481.3, 3039.7], [2490, 3032.7], [2496.1, 3026.8], [2501.9, 3020.3], [2510, 3008.5], [2517.5, 2995.4], [2524.6, 2984.2], [2534.5, 2967.2], [2546.9, 2946.5], [2549.9, 2942.1], [2554.4, 2935.6], [2563.4, 2926.4], [2571.1, 2919.8], [2576.8, 2916.1], [2587.4, 2911], [2599.2, 2907.1], [2611.5, 2904.5], [2625.2, 2903.2], [2643.2, 2901], [2659.6, 2899.4], [2755.5, 2887.7], [2849.9, 2876.7], [2899.7, 2870.7], [2936.1, 2866.2]];
export const BUSS = [[2110, 3095.1], [2127, 3092.5], [2256.8, 3072.4], [2280.4, 3068.5], [2298.7, 3066.6], [2306.6, 3066], [2392.6, 3061.9], [2410.1, 3061.1], [2442.3, 3058.8], [2458.7, 3055], [2474.1, 3049.9], [2484, 3043.9], [2493.2, 3036.8], [2500.4, 3029.7], [2507.3, 3021.6], [2517.1, 3006.1], [2528, 2988.1], [2551, 2949.1], [2559.4, 2937], [2566.6, 2929.4], [2575.3, 2922.6], [2589.9, 2915.2], [2604.6, 2910.9], [2616.1, 2908.8], [2660.1, 2904.3], [2704.2, 2898.7], [2737.5, 2893.9], [2762.3, 2891.1], [2849.5, 2881.3], [2942.9, 2870.5]];
export const NOR = [[2120.8, 3103.6], [2189.4, 3092.9], [2202.3, 3092.2], [2225.3, 3089.1], [2277.5, 3080.1], [2311.2, 3075.8], [2336.5, 3074.3], [2364.3, 3073.3], [2400.4, 3071.8], [2412.6, 3070.9], [2444.6, 3069.8], [2465.6, 3065.9], [2476.8, 3062.8], [2493.8, 3057.8], [2524.3, 3047.7], [2562, 3034.8], [2574, 3031.4]];
export const BUSN = [[2105, 3102.5], [2128, 3099], [2283.7, 3074.4], [2307.3, 3071.1], [2392.9, 3067.8], [2400.2, 3067.6], [2410.4, 3066.4], [2443.3, 3064.8], [2461.3, 3060.9], [2490.9, 3053.1], [2533.8, 3038.8], [2582, 3023.9]];
/* del eje al sardinel de fuera, según x */
export const HS = [[2126, 4.7], [2290, 4.8], [2310, 5.2], [2395, 5.2], [2440, 4.7], [2472, 4], [2500, 3.6], [2640, 3.5], [2937, 3.5]];
export const HN = [[2120, 4.2], [2230, 4.3], [2300, 3.9], [2574, 3.7]];

/* cruces con semáforo: x del pare de cada calzada; cebras (x del centro, calzada: s, n o las dos); az: azul y blanca */
export const CEBRAS = [[2131.5, 'sn', 1], [2262, 'n', 1], [2393.5, 'sn', 0], [2411, 'sn', 0], [2608, 's', 1], [2653.5, 's', 1], [2668.5, 's', 1], [2841.5, 's', 1], [2932, 's', 1]];
export const SEMAF = [[2136, 's', -1], [2127.5, 'n', 1], [2390, 's', -1], [2414.5, 'n', 1], [2650.5, 's', -1], [2838, 's', -1], [2929, 's', -1]];
/* tramos sin separador del todo: boca de la calle 24 y de la 27 */
export const ABIERTO = [[2100, 2134], [2391, 2413.5]];

/* edificios: [x, y (un punto de adentro), alto sobre el andén, color de los muros, fachada, opciones]. alto 0: no se toca.
   Lo que se reconoce en las vistas de calle lleva su propia fachada; el resto, la de barrio, con pisos y color estimados */
export const EDIF = [
  /* sur, de oriente a occidente: carrera 14 */
  [2918, 2840, 7.6, '#a9a49a', 'bodega', { c: '#c9c4b6', s: '#7d2f28' }], [2880, 2845, 7.8, '#b9b6ae', 'bodega', { c: '#d9d7cf', s: '#3a4a66' }],
  [2730, 2871, 8.2, '#4b4e53', 'oscuro', {}], [2710, 2872, 8.4, '#e4e4e1', 'ford', {}], [2694, 2868, 5.6, '#8c5a44', 'ferreteria', {}], [2678, 2872, 6.2, '#bcd45c', 'limon', { park: 1 }],
  [2621, 2878, 5.4, '#9fb0bd', 'farmacia', {}], [2548, 2903, 9.6, '#e9c33a', 'mural', {}],
  [2492, 2975, 4.8, '#5b5d5c', 'locales', {}],
  /* calle 23 a 24 */
  [2476, 3021, 7, '#ecece6', 'asiu', { park: 1 }], [2467, 3033, 4.6, '#7f8f92', 'garaje', { t: 'LLANTAS', c: '#8f9a98' }], [2450, 3035, 16.2, '#7f9276', 'verde', {}], [2432, 3030, 16.6, '#c99c92', 'rosado', {}],
  [2424, 3025, 4.4, '#8b6a4a', 'pirotecnia', {}], [2419, 3029, 4.6, '#b9bcc0', 'barrio', { n: 1 }], [2411, 3029, 9.6, '#e6e4dc', 'barrio', { n: 3 }],
  /* 24 a 25: repuestos */
  [2377, 3030, 9.4, '#b5674a', 'ladrillo', { park: 1 }], [2360, 3038, 4.6, '#c9c7bf', 'barrio', { n: 1 }], [2352, 3037, 4.8, '#efefe9', 'llantas', {}], [2341, 3041, 4.4, '#d99a86', 'casita', {}],
  [2335, 3035, 10.4, '#e9e8e3', 'balcones', {}], [2328, 3035, 7, '#a9b733', 'oliva', {}], [2321, 3035, 9.8, '#8f9296', 'barrio', { n: 3 }], [2313, 3045, 5, '#e2d3a8', 'barrio', { n: 1 }], [2290, 3047, 18, '#e2e2dc', 'culata', {}],
  /* 26 a 27 */
  [2221, 3056, 4.4, '#d8d5cb', 'barrio', { n: 1 }], [2209, 3055, 6.6, '#e7e5dd', 'barrio', { n: 2, t: 'REPUESTOS' }], [2196, 3053, 6.8, '#dcdad2', 'bodega', { c: '#e6e4dd', s: '#c4622c' }], [2178, 3050, 11.6, '#3f6cb0', 'azul', {}], [2167, 3052, 11.2, '#b8bf2e', 'suministros', {}], [2160, 3055, 11.4, '#eceae4', 'tract', {}],
  [2148, 3075.5, 11.8, '#6f756f', 'lopez', {}], [2144, 3055, 11.7, '#6f756f', '', {}],
  /* norte, de oriente a occidente */
  [2553, 3048, 0, '', 'motos', { n: 1 }], [2512, 3059.5, 3.4, '#d9d7cf', 'grafiti', {}], [2525, 3057, 3.6, '#d9d7cf', 'grafiti', {}],
  [2485, 3085, 10.4, '#c3c8d0', 'gris', {}], [2462, 3080, 10.2, '#aeb8c6', 'gris', {}], [2438, 3082, 10.6, '#ecebe6', 'cda', {}], [2430, 3083, 5, '#d6d3c8', 'barrio', { n: 1 }], [2417, 3082, 7.2, '#e4e2da', 'barrio', { n: 2, t: 'MOTOS' }],
  [2388, 3095, 9, '#efeeea', 'bodega', { c: '#efeeea', s: '#2f62ad' }], [2368, 3087, 8.2, '#eeeeea', 'blanca', {}], [2355, 3088, 9.4, '#8f7f68', 'electronica', {}], [2346, 3088, 7, '#cfcabb', 'barrio', { n: 2 }], [2337, 3086, 13.4, '#d8cba8', 'crema', {}], [2322, 3087, 4.2, '#c9b9a0', 'barrio', { n: 1 }],
  [2291, 3125, 10.2, '#d98a55', 'naranja', {}], [2278, 3122, 10.6, '#8f9d97', 'naranja', {}],
  [2137, 3115, 7.4, '#b9bab6', 'yamaha', {}], [2138, 3128, 7, '#b9bab6', '', {}],
];
/* cubiertas del mapa que se cambian por lo que hay: las dos marquesinas de Terpel, la de Primax y los cobertizos del lote de la calle 20 Bis */
export const FUERA = [[2633, 2886.5], [2585, 2890], [2160, 3106]];
export const LOTE = [[2755, 2840, 2835, 2872]];   /* cobertizos bajos: 3 m */
