# Pereira en TGV M

Un TGV M que se conduce con el teclado por el trazado del antiguo Ferrocarril de Caldas:
Pereira → Dosquebradas → Santa Rosa de Cabal → Chinchiná → Villamaría → Manizales.
59,2 km sobre el relieve real, con los 69 000 edificios del mapa, sus calles, ríos, parques y canchas. La línea sale del Parque Olaya Herrera, donde estuvo la estación del Ferrocarril de Caldas, y va limitada a 170 km/h.

Todo se dibuja en la tarjeta gráfica con WebGL (three.js r160). No hay paso de compilación: son módulos de JavaScript tal cual.

## Cómo se arranca

```bash
./iniciar.sh
```

Levanta un servidor local en el puerto 8765 y abre el navegador. A mano:

```bash
python3 servidor.py 8765
```

y luego `http://localhost:8765/`. Hace falta un navegador con WebGL 2 (Chrome, Edge o Firefox recientes) y conexión a internet la primera vez, porque three.js y las tipografías se cargan desde su CDN.

## Mandos

| Tecla | Qué hace |
| --- | --- |
| `W` / `↑` | Tracción |
| `S` / `↓` | Freno |
| `Espacio` | Freno de emergencia |
| `←` `→` (o `A` `D`), `Q` `E` | Girar e inclinar la cámara (también arrastrando con el ratón) |
| `Z` `X` o la rueda | Acercar y alejar |
| `C`, `1`–`5` | Cámara: detrás, cabina, aérea, lateral, pasajero (sentado junto a la ventanilla del piso alto) |
| `R` | Invertir la marcha (con el tren parado) |
| `T` | Ritmo ×1 a ×4 |
| `N` | Hora del día: mañana, atardecer, noche, amanecer |
| `P` | Piloto automático (para en todas las estaciones) |
| `L` | Ver los lugares de Pereira (catedral, plaza, antigua estación, viaducto, monumentos…); también con la fila «Ver» |
| `M` | Nombres de lugares |
| `B` | Bocina |
| `H` | Ayuda |

Un clic en el perfil de la línea (abajo) lleva el tren a ese punto; los botones «Ir a» lo dejan en cada estación.

## Qué hay dentro

```
index.html            página y tablero
css/style.css         estilos del tablero
data/pereira-data.js  mapa empaquetado: relieve, usos del suelo, calles, edificios, zonas, trazado
data/pereira-igac.js  altura real de los edificios de Pereira (IGAC 1:1.000)
servidor.py           servidor local sin caché
tools/                utilidades de datos en Python (no hacen falta para jugar)
src/
  main.js             arranque, bucle, cámaras, teclado
  world.js            descompresión del mapa, altura del suelo, consultas espaciales
  track.js            trazado, peralte y explanación (terraplenes y trincheras)
  sim.js              física del tren y piloto automático
  util.js             utilidades
  ui/hud.js           tablero, minimapa, perfil y rótulos
  ui/sound.js         sonido
  gfx/scene.js        luz, cielo, niebla, hora del día
  gfx/terrain.js      relieve (malla fina junto a la vía, cordillera a lo lejos)
  gfx/trackgfx.js     balasto, carriles, catenaria, viaductos, túneles, estaciones
  gfx/traingfx.js     el TGV M
  gfx/city.js         calles, andenes, ríos, parques y canchas; todos los edificios en volumen sencillo
  gfx/near.js         casas detalladas alrededor del tren
  gfx/facades.js      texturas de fachadas y cubiertas
  gfx/style.js        colores y materiales de las casas
  gfx/veg.js          vegetación
  gfx/props.js        farolas, semáforos, señales, carros, pasos a nivel, señales ferroviarias
  gfx/landmarks.js    hitos modelados a mano: antigua estación, Gobernación, viaducto César Gaviria Trujillo,
                      Catedral, Plaza de Bolívar y Bolívar Desnudo
  gfx/megacable.js    Megacable: estaciones, torres, cables y cabinas en movimiento
  gfx/megadata.js     trazado del Megacable tomado de OpenStreetMap
  gfx/interior.js     sala de pasajeros del piso alto (la cámara «pasajero»)
  gfx/merge.js        fusión de piezas fijas
  gfx/bridgedata.js   niveles de puentes y túneles según OpenStreetMap
  gfx/roadtunnels.js  bocas de los túneles de carretera
```

### Cómo se mantiene fluido

- **Dos niveles de ciudad.** Todos los edificios existen siempre como volúmenes sencillos (una malla por cada 960 m). En las celdas de 240 m que rodean al tren se sustituyen por la versión detallada —fachadas con puertas, ventanas, balcones y rejas; tejados de teja, zinc o plancha— y un sombreador oculta ahí los volúmenes sencillos.
- **Se construye poco a poco.** Casas, árboles y mobiliario de cada celda se generan con un tope de milisegundos por fotograma, así que el tren no da tirones al avanzar ni a ritmo ×4.
- **Relieve a tres escalas.** Malla de 6 m junto a la vía (recoge terraplenes y trincheras), de 30 m en la ciudad y fundida en piezas grandes a lo lejos; más allá, la cordillera a 300 m.
- **Regulador.** Si el equipo va justo, baja la resolución de dibujo; si va sobrado, la recupera.

### El trazado en Pereira

`tools/retrazar.py` rehízo el arranque de la línea sobre el mapa real:

- La cabecera está en el borde norte del **Parque Olaya Herrera**, junto a la avenida. El edificio de la antigua estación, con su torre del reloj y el coche de viajeros que se conserva delante, está modelado en su sitio, al borde sur del parque.
- La vía sale hacia la Avenida del Ferrocarril en **puente sobre la glorieta**, para que las calles pasen por debajo.
- En el tramo urbano la vía se corre de lado hasta 4,4 m para no pisar las calzadas paralelas. Lo que aun así queda encima del corredor (sobre todo el carril exclusivo de buses, que hoy ocupa la antigua banca del tren) no se dibuja.
- Donde una calle cruza a ras de suelo, la calzada sube en rampa hasta la cabeza del carril: es un paso a nivel de verdad.

La herramienta no se puede pasar dos veces sobre el mismo archivo: para repetirla hay que restaurar antes `data/pereira-data.js.antes`.

```bash
python3 -I tools/retrazar.py            # informa, sin tocar nada
```

```bash
python3 -I tools/retrazar.py --escribir
```

### Calles, vía y puentes

- **La vía tiene su corredor.** Una calzada que corre en paralelo se aparta hasta dejar 3,6 m libres entre su borde y el eje de la vía; así el tren queda entre las dos calzadas de las avenidas. En ciudad la plataforma va entre bordillos y con cerramiento a los lados.
- **Pasos a nivel contados.** Solo cruzan la vía las avenidas, las calles principales y una calle de barrio cada 350 m, con rampa hasta el carril, barreras y luces. El resto de calles se corta contra el cerramiento.
- **Puentes.** El nivel de cada puente, túnel y acceso viene de OpenStreetMap (`src/gfx/bridgedata.js`, 715 vías; casan los 439 puentes del mapa). OpenStreetMap da el orden de apilado, no la altura en metros, y el relieve de 30 m no ve ni las quebradas ni los pasos elevados. Por eso la altura se normaliza según lo que cruza cada puente: sobre otra calle o sobre la vía sube 6 m, con rampas del 7 %, pretiles, muros de acompañamiento y pilas; sobre una quebrada sube 1,4 m; sobre una vaguada honda queda tendido de estribo a estribo. Un viaducto de carretera paralelo a la vía se aparta igual que una calzada. Los puentes de segundo nivel suben un piso más (12 m); los accesos que el mapa marca en nivel 1 sin ser puente mantienen la altura en vez de bajar en rampa; las pasarelas peatonales van a 5,6 m con escalera en cada extremo; los puentes colgantes llevan pórticos y cables. Los túneles de carretera, que el mapa empaquetado no traía, también salen de ahí: de los 16 pasos deprimidos de avenidas y calles principales, 9 van hundidos de verdad —el tramo cubierto baja hasta 5,2 m y las calles que llegan a él descienden en rampa dentro de una trinchera con muros, pretil y boca— y la vía de encima queda a nivel; los otros 7 siguen a nivel con la vía de encima en puente, porque tienen un cruce pegado a la boca (no hay sitio para la rampa) o caen en el corredor del tren. La trinchera se abre sin rehacer la malla del relieve: tras pintar el terreno, una máscara marca en pantalla el hueco y una segunda pasada borra allí la profundidad, de modo que la calzada y los muros que quedan bajo tierra se ven (`sinkUnderpasses` en `src/world.js`, la trinchera en `src/gfx/city.js`). El túnel del Puente Helicoidal, el único que atraviesa un cerro, lleva sus dos bocas de hormigón y el falso túnel cubierto de tierra (`src/gfx/roadtunnels.js`).
- **Cruces de calles.** En cada cruce las marcas viales se interrumpen, una losa de asfalto tapa los empalmes y, en ciudad, hay corona de andén y cebras donde entra una vía principal. Los andenes van levantados sobre su bordillo y se rebajan al llegar al cruce.
- **De lejos se dibuja menos.** Calles a más de 4,5 km, vía a más de 6 km y señales a más de 1,8 km no se pintan; el relieve fino lejano va en una sola malla.

### Hitos de Pereira

Están modelados a mano y sustituyen al volumen genérico que el mapa trae en su sitio:

- **Antigua Estación del Ferrocarril** y el coche de viajeros que se conserva delante, al borde sur del Parque Olaya Herrera.
- **Gobernación de Risaralda**, junto al parque.
- **Catedral de Nuestra Señora de la Pobreza**: ladrillo a la vista abajo, estuco verde oliva arriba, tres torres con cúpula y la cúpula del crucero.
- **Plaza de Bolívar**, con sus mangos, y el **Bolívar Desnudo** de Arenas Betancourt (una silueta en bronce, no un retrato fiel de la escultura).
- **Viaducto César Gaviria Trujillo**, con sus dos pilonos en Y invertida.
- Los demás **monumentos** que trae el mapa (La Rebeca en su fuente, El Gran Hombre, la Bailarina, A los Fundadores…) tienen pedestal y una figura de bronce genérica; alrededor de todos ellos no se siembran árboles.
- **Megacable**: las cuatro estaciones (Olaya Herrera, Terminal, UTP y Las Brisas), 18 torres y unas 60 cabinas que circulan a 5 m/s. El trazado es el de OpenStreetMap; la altura de las torres se calcula para que el cable libre el suelo y los techos, y los colores de las cabinas son aproximados.

## Pereira real

No existe una malla 3D fotorrealista de Pereira como la de Apple Maps en París o Lille: ni Apple ni Google la tienen (el mapa oficial de cobertura de Google no marca nada en el Eje Cafetero). Lo más cercano con datos abiertos es la cartografía 1:1.000 del IGAC, que trae los contornos de las construcciones con la cota de su cubierta y las vías con la cota de la calle.

- **Alturas.** `tools/igac_dl.py` descarga esos contornos y vías; `tools/igac_alt.py` los cruza con los edificios del mapa (cota de cubierta junto a cada edificio menos cota de la calle más cercana) y escribe `data/pereira-igac.js`. De los 14 408 edificios del mapa al sur del Otún, 5 664 quedan con altura real; 138 pasan de 30 m. Las torres que ya tenían altura en OpenStreetMap coinciden (85 m ↔ 81 m, 61 m ↔ 60 m).
- **Lo que falta.** La cartografía oficial no cubre todas las manzanas, así que el resto de edificios conserva una altura estimada. Fachadas y cubiertas siguen siendo recreación: no hay ortofoto abierta nítida de la ciudad (la nacional del IGAC es de unos 10 m por píxel). El mapa empaquetado solo trae edificios cerca de la línea; el occidente y el sur de Pereira están sin construir.

## Datos y licencias

- Calles, edificios, ríos, parques y nombres: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL.
- Alturas reales de los edificios de Pereira: cartografía básica 1:1.000 de Pereira, Dosquebradas y La Virginia, IGAC y AMCO (2021, restitución fotogramétrica); datos abiertos del IGAC, CC BY 4.0.
- Relieve: Terrain Tiles (Mapzen), distribuidos por AWS Open Data.
- Motor gráfico: [three.js](https://threejs.org/), licencia MIT.
- Referencias visuales de los hitos: fotografías de Wikimedia Commons (antigua estación del Parque Olaya Herrera, Gobernación de Risaralda, viaducto César Gaviria Trujillo, Catedral de Nuestra Señora de la Pobreza, Bolívar Desnudo, estaciones y torres del Megacable). Solo se usaron para tomar formas, proporciones y colores.

La línea es ficticia: sigue el corredor del antiguo Ferrocarril de Caldas, levantado a mediados del siglo XX, con el trazado suavizado para alta velocidad. Las alturas de los edificios sin dato en el mapa, los colores y los árboles son verosímiles pero inventados.
