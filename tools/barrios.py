"""Los barrios de Pereira y Dosquebradas para el letrero de «dónde estamos» → data/pereira-barrios.js

    python3 tools/barrios.py CARPETA        (necesita shapely; CARPETA guarda lo descargado)

Fuentes:
 · OpenStreetMap (ODbL): límites de barrio (admin_level 9), comunas de Pereira (8), municipios (6) y conjuntos con nombre. Los números
   de esos objetos están en barrios_ids.json (salen del historial de ediciones de los límites, porque Overpass no respondía).
 · IGAC, cartografía básica 1:1.000 (2021, CC BY 4.0): el punto con el nombre de cada barrio. Solo se usa donde OSM no tiene límite;
   ahí el alcance del barrio es aproximado (el punto más cercano).
Salida, en metros del mapa:  b [nombre, municipio (0 Pereira, 1 Dosquebradas), 0 barrio | 1 conjunto, anillos]   p [nombre, municipio, x, y, alcance]
                            c [comuna, anillos]   m [anillos de Pereira, anillos de Dosquebradas] """
import sys, os, time, json, re, unicodedata, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import polygonize, unary_union

AQ = os.path.dirname(os.path.abspath(__file__)); CAR = sys.argv[1]; os.makedirs(CAR, exist_ok=True)
KX, KY, LAT0, LON0, X0, Y0 = 110923.05495029295, 110574, 4.84, -75.66, 6720, 6360   # la proyección de PMETA (world.js)
xy = lambda lon, lat: ((lon - LON0) * KX + X0, (lat - LAT0) * KY + Y0)
IDS = json.load(open(AQ + '/barrios_ids.json')); OSM = 'https://api.openstreetmap.org/api/0.6'
IGAC = 'https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer/%d/query?'

def baja(nombre, urls, saca):
    f = CAR + '/' + nombre
    if not os.path.exists(f):
        def pide(u):
            for k in range(4):   # el IGAC a veces responde con un error pasajero
                try: return saca(json.loads(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'map-demo/1.0'}), timeout=60).read()))
                except Exception as e: falla = e; time.sleep(3)
            raise falla
        with ThreadPoolExecutor(4) as h: r = [e for t in h.map(pide, urls) for e in t]
        json.dump(r, open(f, 'w'))
    return json.load(open(f))
def osm(tipo, ids, nombre): ids = sorted(ids); return [e for e in baja(nombre, [f'{OSM}/{tipo}s.json?{tipo}s=' + ','.join(map(str, ids[s:s + 400])) for s in range(0, len(ids), 400)], lambda d: d['elements']) if e.get('visible', True)]

rel = osm('relation', IDS['relation'], 'rel.json'); vias = osm('way', set(IDS['way']) | {m['ref'] for e in rel for m in e['members'] if m['type'] == 'way'}, 'vias.json')
sueltos = osm('node', IDS['node'], 'sueltos.json'); V = {e['id']: e for e in vias}
N = {e['id']: xy(e['lon'], e['lat']) for e in osm('node', {n for e in vias for n in e['nodes']}, 'nodos.json')}
q = lambda k, w: IGAC % k + urllib.parse.urlencode(dict(where=w, outFields='OBJECTID,NGNPrincip,NGCategori', outSR=4326, f='json'))
igac = baja('igac.json', [q(2, '1=1'), q(1, 'NGCategori=10'), q(1, 'NGCategori=11 AND NGSubcateg=2')], lambda d: [[f['attributes']['NGNPrincip'], f['attributes']['NGCategori'], f['geometry']['x'], f['geometry']['y']] for f in d['features']])

# ───────── nombres: sin prefijos, con sus tildes ─────────
TILDES = {''.join(c for c in unicodedata.normalize('NFD', w.lower()) if not unicodedata.combining(c)): w for w in '''Álamos Alcalá Alcázar Alegrías Alejandría América Andalucía Ángeles Antonio Bolívar Bretaña Cámbulos Canaán Campiña Cañaveral Cañarte Castaño César Córdoba Edén
 Enseñanza Etapa Félix Futuro Galán Galería Gaitán Getsemaní Héroes Inés Jardín Japón Jesús Joaquín José Júpiter Lucía López Málaga Marqués Márquez Martí Martín Matecaña Mejía Méjico Milán Millán Mónica Nariño Nicolás Normandía Olímpica Olímpico Oriental Otoño Otún
 Paraíso Peláez Peñol Pirámides Pízamo Plumón Policía Postobón Quimbayas Ramírez Rincón Río Rocío Sebastián Simón Sinaí Tananbí Tulcán Turín Unión Vélez Verdún Zaguán Belén Berlín Bogotá Boquía Catalán Montelíbano María Metropolitano Etapa Hernández Fernández Colibrí Mediterráneo Bambú Píos Reposo Sucre Café Matecaña Castañares Aragón Bárbara Estación Tanambí Ríos Córcega Fé'''.split()}
MANO = {'Bostón': 'Boston', 'Sector Lago Uribe': 'El Lago Uribe', 'Sector Galeria Central': 'Galería Central', 'Sector Parque La Libertad': 'Parque La Libertad', 'Sector 30 de Agosto': '30 de Agosto', 'Av Simon Bolivar': 'Avenida Simón Bolívar',
        'Cesar Nader Nader': 'César Nader', 'Primavera Asul': 'Primavera Azul', 'Guadacanal': 'Guadalcanal', 'Los Arrevoles': 'Los Arreboles', 'Omnes-Olimpica': 'Omnes – Olímpica', 'Porto Alegre Etp 2': 'Porto Alegre II', 'Campo Alegre #3': 'Campo Alegre III',
        'Bosques de Acuarela Et. III': 'Bosques de la Acuarela III', 'Bosques de la Acuarela Et. IV': 'Bosques de la Acuarela IV', 'Santa Isabel I Etapa': 'Santa Isabel I', 'Favi UTP': 'Favi – UTP', 'El Remanso Construcción)': 'El Remanso', 'Sabanitas condominio': 'Sabanitas', 'Villa Tury II Et': 'Villa Tury II', 'Barrio Nuevo': 'Barrio Nuevo', 'Santafe': 'Santa Fe', 'Conjuto Residencial Coomes': 'Coomnes'}
FUERA = re.compile(r'^(ma?n?zana|mazana|torres? (de )?(control|energ|coral|\d)|torre\b|plaza|parque el lago|urbanizaci[oó]n$)', re.I)
def limpia(n):
    n = re.sub(r'\s+', ' ', n).strip()
    if n in MANO: return MANO[n]
    n = re.sub(r'^(barrio|sector(?! (industrial|[a-z]$))|urbanizaci[oó]n( res)?|urb|conjun?to (residencial|cerrado)|parque residencial( y comercial)?|unidad residencial|condominios?|conj (res|cerrado)|conj|multifamiliares(?= los))\s+', '', n, flags=re.I)
    n = re.sub(r'(?<!^La)( –| -)? (condominio|apartamentos|(conjunto|parque) (residencial|campestre)( campestre)?)$', '', n, flags=re.I); n = re.sub(r'\s+(\d+ )?unidades.*$', '', n); n = re.sub(r'\s+(primera|i) et(apa)?\b\.?( ii)?$', ' I', n, flags=re.I); n = re.sub(r'\s+segunda et(apa)?$', ' II', n, flags=re.I); n = re.sub(r'\s+et(apa)?\.? ?(i+v?)$', r' \2', n, flags=re.I); n = re.sub(r'\s+(i+v?) et(apa)?$', r' \1', n, flags=re.I)
    if n in MANO: return MANO[n]
    n = n.replace(' - ', ' – '); out = []
    for k, w in enumerate(n.split(' ')):
        b = ''.join(c for c in unicodedata.normalize('NFD', w.lower()) if not unicodedata.combining(c))
        if b in TILDES: w = TILDES[b]
        elif re.fullmatch(r'i{1,3}|iv|v|vi|xii', b): w = b.upper()
        elif k and b in ('de', 'del', 'y', 'por'): w = b
        elif k and b in ('la', 'las', 'los', 'el') and out[-1] == 'de': w = b
        elif w.isupper() and len(w) > 3 or (w.islower() and k == 0): w = w.capitalize()
        out.append(w)
    n = ' '.join(out); return n[0].upper() + n[1:]
llave = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', re.sub(r'^(el|la|los|las) ', '', s.lower())).encode('ascii', 'ignore').decode())

# ───────── áreas ─────────
def area(e):
    if 'nodes' in e:
        p = [N[n] for n in e['nodes'] if n in N]; return Polygon(p).buffer(0) if len(p) > 3 and e['nodes'][0] == e['nodes'][-1] else None
    g = [LineString(p) for p in ([N[n] for n in V[m['ref']]['nodes'] if n in N] for m in e['members'] if m['type'] == 'way' and m['ref'] in V) if len(p) > 1]
    if not g: return None
    a = unary_union(list(polygonize(unary_union(g))))
    if a.is_empty:   # le falta un tramo (una vía borrada en OSM): se cierra en recta entre las dos puntas sueltas
        c = {}
        for m in e['members']:
            if m['type'] == 'way' and m['ref'] in V:
                for n in (V[m['ref']]['nodes'][0], V[m['ref']]['nodes'][-1]): c[n] = c.get(n, 0) + 1
        q = [N[n] for n, k in c.items() if k == 1 and n in N]
        if len(q) == 2 and Point(q[0]).distance(Point(q[1])) < 250: print('cierro', e['tags']['name'], round(Point(q[0]).distance(Point(q[1]))), 'm'); a = unary_union(list(polygonize(unary_union(g + [LineString(q)]))))
    return a if not a.is_empty else None
def abierta(e):   # un límite que no cierra: su centro, como punto aproximado
    p = [N[n] for m in e['members'] if m['type'] == 'way' and m['ref'] in V for n in V[m['ref']]['nodes'] if n in N]; return (sum(a for a, _ in p) / len(p), sum(b for _, b in p) / len(p))
def anillos(a, tol):
    a = a.simplify(tol); out = []
    for g in getattr(a, 'geoms', [a]):
        if g.geom_type == 'Polygon' and g.area > 60: out += [[round(v) for p in r.coords[:-1] for v in p] for r in [g.exterior, *g.interiors] if len(r.coords) > 3]
    return out
MUN = {e['tags']['name']: area(e) for e in rel if e['tags'].get('admin_level') == '6'}; MU = [MUN['Pereira'], MUN['Dosquebradas']]
muni = lambda p, t=None: 1 if t and t.get('addr:city') == 'Dosquebradas' else next((k for k, a in enumerate(MU) if a.contains(p)), None)
barrios, comunas, puntos, vistos = [], [], [], set()
for e in rel + [V[i] for i in IDS['way'] if i in V]:
    t = e['tags']; niv = t.get('admin_level')
    if niv in ('4', '6', '7') or FUERA.search(t['name']): continue
    a = area(e); n = limpia(t['name'])
    if a is None:
        if 'members' in e: x, y = abierta(e); k = muni(Point(x, y)); k is not None and puntos.append([n, k, x, y, 0, 'abierto'])
        continue
    k = muni(a.representative_point(), t)
    if k is None: continue
    if niv == '8': 
        if a.area < 4e6: comunas.append((n, a))
        continue
    r = (n, round(a.centroid.x / 20), round(a.centroid.y / 20))
    if r in vistos: continue
    vistos.add(r); barrios.append([n, k, 0 if niv in ('9', '10') or t.get('place') == 'neighbourhood' else 1, a])
# la raya entre El Lago y Centenario va por el eje de la 30 de Agosto; la avenida y la estación Centenario, de la calle 23 a la 28, se le dan enteras a Centenario
FRANJA = {'Centenario': LineString([(2015, 3109), (2127, 3097), (2262, 3076), (2400, 3066), (2470, 3053)]).buffer(24, cap_style=2)}
for b in barrios: b[3] = b[3].union(FRANJA[b[0]]).buffer(0) if b[0] in FRANJA else b[3].difference(FRANJA['Centenario']) if b[3].intersects(FRANJA['Centenario']) else b[3]
# lo que cae encima de un barrio con su mismo nombre sobra
barrios = [b for b in barrios if not (b[2] == 1 and any(c[2] == 0 and llave(c[0]) == llave(b[0]) and c[3].distance(b[3]) < 60 for c in barrios))]
def pon(n, k, x, y, alc, de):
    p = Point(x, y); L = llave(n)
    if any(b[3].contains(p) or (llave(b[0]) == L and b[3].distance(p) < 600) for b in barrios): return
    if any(llave(o[0]) == L and abs(o[2] - x) + abs(o[3] - y) < 500 for o in puntos): return
    puntos.append([n, k, x, y, alc, de])
for n, cat, lon, lat in igac:
    n = re.sub(r'\s+', ' ', n).strip()
    if cat != 10 and not re.match(r'urbanizaci|villas? ', n, re.I) or FUERA.search(n) or n in ('Barrio Olaya Herrera', 'Villa del', 'Urbanización Diego') or 'en construcción' in n: continue
    x, y = xy(lon, lat); k = muni(Point(x, y))
    if cat != 10 and not any(b[2] == 0 and b[3].distance(Point(x, y)) < 250 for b in barrios): continue   # lejos de la ciudad, «Villa …» suele ser una finca
    if k is not None: pon(limpia(n), k, x, y, 0, 'igac')
for e in sueltos:
    x, y = xy(e['lon'], e['lat']); k = muni(Point(x, y)); t = e['tags']
    if k is not None and not t['name'].startswith('Comuna'): pon(limpia(t['name']), k, x, y, 0 if t['place'] in ('neighbourhood', 'suburb') else 1, 'osm')
# a mano, lo que ninguna fuente trae: los corregimientos por donde pasa el juego
for n, x, y in [('Combia', -4044, 5362), ('Cerritos', -8900, 3430), ('Cerritos', -7600, 3480), ('Cerritos', -6400, 3420), ('Molivento', 6540, 5200), ('Molivento', 6440, 5130)]: puntos.append([n, int(n == 'Molivento'), x, y, 1, 'mano'])
marco = box(-22000, -14000, 16000, 20000)
D = dict(v=1, b=[[n, k, c, anillos(a, 1.5)] for n, k, c, a in sorted(barrios, key=lambda b: (b[1], b[0]))], p=[[n, k, round(x), round(y), al] for n, k, x, y, al, _ in sorted(puntos)], c=[[n, anillos(a, 6)] for n, a in comunas], m=[anillos(a.intersection(marco), 6) for a in MU])
D['b'] = [b for b in D['b'] if b[3]]
open(AQ + '/../data/pereira-barrios.js', 'w').write('/* Barrios de Pereira y Dosquebradas: límites, comunas y municipios de OpenStreetMap (© colaboradores, ODbL) y, donde no hay límite, el punto\n   del barrio en la cartografía básica 1:1.000 del IGAC (2021, CC BY 4.0). Metros del mapa. Lo genera tools/barrios.py; lo usa src/barrios.js. */\nconst PBARRIOS = ' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
for k, m in enumerate(('Pereira', 'Dosquebradas')): print(m, 'con límite', sum(b[1] == k and b[2] == 0 for b in D['b']), 'conjuntos', sum(b[1] == k and b[2] == 1 for b in D['b']), 'solo punto', sum(p[1] == k for p in D['p']))
json.dump(puntos, open(CAR + '/puntos.json', 'w'))
