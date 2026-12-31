/* Arranque y bucle principal: carga, simulación, cámaras, teclado y tablero. */
import * as THREE from 'three';
import { $, $$, clamp, lerp, angDiff, RAD, fmt } from './util.js';
import { despejaCalzada, W, M, loadWorld, gz, gzDraw, CELL } from './world.js';
import { T, initTrack, initGrade, at, tunAt, planCrossings } from './track.js';
import { S, step, reverse, place, cars, LEN, poses, updatePoses } from './sim.js';
import { G, initScene, resize, applyTime, follow, setSombraPx } from './gfx/scene.js';
import { buildTerrain, updateTerrain } from './gfx/terrain.js';
import { OCU, preparaOculta, pasoOculta } from './gfx/oculta.js';
import { RIT, toca as tocaRitmo, prepRitmo, dpr } from './ritmo.js';
import { FLU, regula, reinicia, prepFluidez, marca, marcaI, tarjetaI, tarjetaF } from './fluidez.js';
import { CAL, calienta } from './gfx/calienta.js';
import { POST, AGUA, initPost, postBegin, postEnd, setPost } from './gfx/post.js';
import { LIEN, initLienzos, recogeLienzos, pasoLienzos, preveLienzos } from './gfx/lienzos.js';
import { prepRios, RIO } from './rios.js';
import { buildRios, updateRios, RIOS } from './gfx/rios.js';
import { buildTrack, TRK } from './gfx/trackgfx.js';
import { buildTrain, updateTrain, TR } from './gfx/traingfx.js';
import { buildCity, CITY } from './gfx/city.js';
import { initNear, updateNear, NEAR } from './gfx/near.js';
import { initVeg, updateVeg, VEG } from './gfx/veg.js';
import { initProps, updateProps, PROPS } from './gfx/props.js';
import { CARROS, initCarros, updateCarros } from './gfx/carros.js';
import { MBUS, updateMegabuses } from './gfx/megabusmodelo.js';
import { MB } from './libre/megabus.js';
import { buildLandmarks, prepLandmarks, updateLandmarks } from './gfx/landmarks.js';
import { prepOlaya, buildOlaya } from './gfx/olaya.js';
import { FVI, buildFerroviejo, updateFerroviejo } from './gfx/ferroviejo.js';
import { prepAvenida, buildAvenida } from './gfx/avenida.js';
import { padVictoria, prepVictoria, buildVictoria } from './gfx/victoria.js';
import { prepEncuentro, buildEncuentro } from './gfx/encuentro.js';
import { prepCentroVictoria, buildCentroVictoria } from './gfx/ccvictoria.js';
import { prepExito, buildExito } from './gfx/exito.js';
import { prepEgoya, buildEgoya } from './gfx/egoya.js';
import { prepPuentesFerro, buildPuentesFerro } from './gfx/puentesferro.js';
import { BARR, prepBarranquero, buildBarranquero } from './gfx/barranquero.js';
import { SHEL, prepSantaHelena, buildSantaHelena } from './gfx/santahelena.js';
import { CLUB, padClubComercio, prepClubComercio, buildClubComercio } from './gfx/clubcomercio.js';
import { JARD, padElJardin, prepElJardin, buildElJardin } from './gfx/eljardin.js';
import { CAST, padCastellana, prepCastellana, buildCastellana } from './gfx/castellana.js';
import { GLO, padGlorieta, prepGlorieta, buildGlorieta } from './gfx/glorieta.js';
import { FOSO, padFoso, buildFoso } from './gfx/foso.js';
import { POPA, padPopa, prepPopa, buildPopa } from './gfx/popa.js';
import { buildTalud6a } from './gfx/talud6a.js';
import { buildIsletas } from './gfx/isletas.js';
import { PAZ, prepPaz, buildPaz } from './gfx/paz.js';
import { C8, prepCarrera8, buildCarrera8 } from './gfx/carrera8.js';
import { C9, prepCarrera9, buildCarrera9 } from './gfx/carrera9.js';
import { C19, padCalle19, prepCalle19, buildCalle19 } from './gfx/calle19.js';
import { C17, prepCalle17, buildCalle17 } from './gfx/calle17.js';
import { C9L, padCarrera9L, prepCarrera9L, buildCarrera9L } from './gfx/carrera9lucy.js';
import { C4, padCarrera4, prepCarrera4, buildCarrera4 } from './gfx/carrera4.js';
import { C10, padCarrera10, prepCarrera10, buildCarrera10 } from './gfx/carrera10.js';
import { CAMPUS, padUTP, prepUTP, buildUTP } from './gfx/utp.js';
import { MIL, prepMilan, buildMilan } from './gfx/milan.js';
import { SMAR, padSantaMaria, prepSantaMaria, buildSantaMaria } from './gfx/santamaria.js';
import { CCS, padComercios, prepComercios, buildComercios } from './gfx/comercios.js';
import { padUnico, prepUnico, buildUnico } from './gfx/unico.js';
import { COO, padCoomnes, prepCoomnes, buildCoomnes } from './gfx/coomnes.js';
import { SBAR, padSantaBarbara, prepSantaBarbara, buildSantaBarbara } from './gfx/santabarbara.js';
import { RESM, padReservas, prepReservas, buildReservas } from './gfx/reservasmilan.js';
import { TEMI, padTerrazasMilan, prepTerrazasMilan, buildTerrazasMilan } from './gfx/terrazasmilan.js';
import { AVM, padAvMilan, padAvMilanFin, prepAvMilan, buildAvMilan } from './gfx/avmilan.js';
import { SAL, padSalesiano, prepSalesiano, buildSalesiano } from './gfx/salesiano.js';
import { PALJ, padPalacio, prepPalacio, buildPalacio } from './gfx/palacio.js';
import { MUSA, padMuseoArte, prepMuseoArte, buildMuseoArte } from './gfx/museoarte.js';
import { AREA, padAreandina, prepAreandina, buildAreandina } from './gfx/areandina.js';
import { HIPER, padHiper, prepHiper, buildHiper, epoca as epocaHiper } from './gfx/carrefour.js';
import { MAK, padMakro, prepMakro, buildMakro } from './gfx/makro.js';
import { GMAK, padGloMakro, prepGloMakro, buildGloMakro } from './gfx/glomakro.js';
import { FEDO, padFedexDollar, prepFedexDollar, buildFedexDollar } from './gfx/fedexdollar.js';
import { PARA, padParadise, prepParadise, buildParadise } from './gfx/paradise.js';
import { TUTA, padTutaina, prepTutaina, buildTutaina } from './gfx/tutaina.js';
import { BADEA, padLaBadea, prepLaBadea, buildLaBadea } from './gfx/labadea.js';
import { VALH, padValher, prepValher, buildValher } from './gfx/valher.js';
import { PSO, padPlazaSol, prepPlazaSol, buildPlazaSol } from './gfx/plazasol.js';
import { POSTO, prepPostobon, buildPostobon } from './gfx/postobon.js';
import { ARBO, prepArboleda, buildArboleda } from './gfx/arboleda.js';
import { C14, padCalle14, prepCalle14, buildCalle14 } from './gfx/calle14.js';
import { CIRC, prepCircunvalar, buildCircunvalar } from './gfx/circunvalar.js';
import { CRIO, prepCasinoRio, buildCasinoRio } from './gfx/casinorio.js';
import { MOV, padMovich, prepMovich, buildMovich } from './gfx/movich.js';
import { INV, prepInvico, buildInvico } from './gfx/invico.js';
import { TRIPO, prepTripoli, buildTripoli } from './gfx/tripoli.js';
import { CLIN, padComfamiliar, prepComfamiliar, buildComfamiliar } from './gfx/comfamiliar.js';
import { PPLA, padPereiraPlaza, prepPereiraPlaza, buildPereiraPlaza } from './gfx/pereiraplaza.js';
import { NOVA, padNovacentro, prepNovacentro, buildNovacentro } from './gfx/novacentro.js';
import { ECEN, padEstacionCentral, prepEstacionCentral, buildEstacionCentral } from './gfx/estacioncentral.js';
import { ENE, prepEnergia, buildEnergia } from './gfx/energia.js';
import { DIA, padDiario, prepDiario, buildDiario } from './gfx/diariootun.js';
import { LUCY, padLucy, prepLucy, buildLucy } from './gfx/lucytejada.js';
import { SJUD, padSanJudas, prepSanJudas, buildSanJudas } from './gfx/sanjudas.js';
import { MOSQ, padMosquera, prepMosquera, buildMosquera } from './gfx/mosquera.js';
import { C78, prepC78, buildC78 } from './gfx/carreras78todas.js';
import { LIBE, padLibertad, prepLibertad, buildLibertad } from './gfx/libertad.js';
import { NUDO, padNudo, prepNudo, buildNudo } from './gfx/nudo.js';
import { COMB, buildCombia } from './gfx/combia.js';
import { tiendeVias, levantaCasas } from './gfx/matecana.js';
import { Obra } from './gfx/bloques.js';
import { buildArboles, updateArboles, ARB } from './gfx/arboles.js';
import { ordenaArboles } from './gfx/hileras.js';
import { MAT, prepMatecana, buildMatecana } from './gfx/matecana.js';
import { EST, prepEstadio, buildEstadio } from './gfx/estadio.js';
import { LOBO, prepLobo, buildLobo, vistaLobo } from './gfx/lobo.js';
import { FERRO, prepElFerro, buildElFerro } from './gfx/elferro.js';
import { AVE, prepAvEstadio, buildAvEstadio } from './gfx/avestadio.js';
import { ENT, prepEntradaAero, buildEntradaAero } from './gfx/entradaaero.js';
import { CER, prepCerritos, buildCerritos } from './gfx/cerritos.js';
import { CONS, prepConsota, buildConsota } from './gfx/consota.js';
import { EXPO, prepExpofuturo, buildExpofuturo } from './gfx/expofuturo.js';
import { AUT, padAutonoma, prepAutonoma, buildAutonoma } from './gfx/autonoma.js';
import { UNI, prepUnilibre, buildUnilibre } from './gfx/unilibre.js';
import { CDL, prepCardal, buildCardal } from './gfx/cardal.js';
import { UCP, prepUCP, buildUCP } from './gfx/ucp.js';
import { CAN, padCanceles, prepCanceles, buildCanceles } from './gfx/canceles.js';
import { LAGO, padLago, prepLago, buildLago } from './gfx/lago.js';
import { PRAD, padPradera, prepPradera, buildPradera } from './gfx/pradera.js';
import { LPRA, padLagoPradera, prepLagoPradera, buildLagoPradera } from './gfx/lagopradera.js';
import { STAM, padStaMonica, prepStaMonica, buildStaMonica } from './gfx/stamonica.js';
import { HOSM, padHospitalSM, prepHospitalSM, buildHospitalSM } from './gfx/hospitalsm.js';
import { ABB, padAbb, prepAbb, buildAbb } from './gfx/abb.js';
import { CATP, buildCatedral } from './gfx/catedral.js';
import { SJOSE, padSanJose, prepSanJose, buildSanJose } from './gfx/sanjose.js';
import { CMZ, padCatedralMzl, prepCatedralMzl, buildCatedralMzl } from './gfx/catedralmzl.js';
import { BOSQ, padBosque, prepBosque, buildBosque } from './gfx/bosque.js';
import { PCAF, padParqueCafe, sueloParqueCafe, prepParqueCafe, buildParqueCafe } from './gfx/parquecafe.js';
import { SJOR, padSanJorge, prepSanJorge, buildSanJorge } from './gfx/sanjorge.js';
import { PBOL, prepPlazaBolivar, buildPlazaBolivar } from './gfx/plazabolivar.js';
import { padPlazaBolivar, prepPlazaEscaleras, buildPlazaEscaleras, PESC } from './gfx/plazaescaleras.js';
import { pideBolivar, buildBolivar, BDES } from './gfx/bolivardesnudo.js';
import { SINT, padSuperInter, prepSuperInter, buildSuperInter } from './gfx/superinter.js';
import { LJU, padLaJulita, prepLaJulita, buildLaJulita } from './gfx/lajulita.js';
import { PINM, padPinamar, prepPinamar, buildPinamar } from './gfx/pinamar.js';
import { PASA, padPasadena, prepPasadena, buildPasadena } from './gfx/pasadena.js';
import { JUAN, padJuanB, prepJuanB, buildJuanB } from './gfx/juanb.js';
import { PINA, padPinares, prepPinares, buildPinares } from './gfx/pinares.js';
import { CARU, padCarulla, prepCarulla, buildCarulla } from './gfx/carulla.js';
import { REBE, prepRebeca, buildRebeca } from './gfx/rebeca.js';
import { KOS, prepKos, buildKos } from './gfx/kos.js';
import { VIGI, prepVigilante, buildVigilante } from './gfx/vigilante.js';
import { CAMD, padCamDosq, prepCamDosq, buildCamDosq } from './gfx/camdosq.js';
import { MOLI, padMolivento, prepMolivento, buildMolivento } from './gfx/molivento.js';
import { UNAD, padUnad, prepUnad, buildUnad } from './gfx/unad.js';
import { CLI, padClinicas, prepClinicas, buildClinicas } from './gfx/clinicas.js';
import { L14, padLa14, prepLa14, buildLa14 } from './gfx/la14.js';
import { PVIB, padPuenteVibora, prepPuenteVibora, buildPuenteVibora } from './gfx/puentevibora.js';
import { T21, padT21, prepT21, buildT21 } from './gfx/transversal21.js';
import { SBO, padSBO, prepSBO, buildSBO } from './gfx/simonbolivar.js';
import { ROM, padROM, prepROM, buildRomelia } from './gfx/romelia.js';
import { VARM, padViaArmenia, prepViaArmenia, buildViaArmenia } from './gfx/viaarmenia.js';
import { COLM, padColmenares, prepColmenares, buildColmenares } from './gfx/colmenares.js';
import { TERM, padTerminal, prepTerminal, buildTerminal } from './gfx/terminal.js';
import { ARAU, padAraucarias, prepAraucarias, buildAraucarias } from './gfx/araucarias.js';
import { GPOS, padGloPostobon, prepGloPostobon, buildGloPostobon } from './gfx/glopostobon.js';
import { LUC, prepLucerna, buildLucerna } from './gfx/lucerna.js';
import { BIAN, padBianco, prepBianco, buildBianco } from './gfx/bianco.js';
import { SEM, buildSemaforos, updateSemaforos } from './gfx/semaforos.js';
import { JULI, padParqueJulia, prepParqueJulia, buildParqueJulia } from './gfx/parquejulia.js';
import { FRE, prepCircunfrentes, buildCircunfrentes } from './gfx/circunfrentes.js';
import { PAT, prepPatateria, buildPatateria } from './gfx/patateria.js';
import { ALPES, padLosAlpes, prepLosAlpes, buildLosAlpes } from './gfx/losalpes.js';
import { ZEL, prepZelva, buildZelva } from './gfx/zelva.js';
import { buildEstacion, updateEstacion } from './gfx/estacion.js';
import { buildGobernacion } from './gfx/gobernacion.js';
import { buildInterior, INT, screenText, interiorLight, reflejoSala } from './gfx/interior.js';
import { buildCabina, updateCabina, cabScreens, CAB } from './gfx/cabina.js';
import { padBrisas } from './gfx/megaestaciones.js';
import { prepMegacable, buildMegacable, updateMegacable } from './gfx/megacable.js';
import { prepMegabus, buildMegabus } from './gfx/megabus.js';
import { A30, padAvenida30, prepAvenida30, buildAvenida30 } from './gfx/avenida30.js';
import { A3O, TRECHOS, padAvenidaOeste, prepAvenidaOeste, buildAvenidaOeste, pasoAvenidaOeste, pintaAvenidaOeste } from './gfx/avenida30oeste.js';
import { AME, padAmericas, sueloAmericas, prepAmericas, buildAmericas } from './gfx/americas.js';
import { updateHud, initMaps, drawMaps, drawLabels, profClick, miniClick, short } from './ui/hud.js';
import { Snd } from './ui/sound.js';
import { TRA, pasoTrafico } from './libre/trafico.js';
import { prepSitios, buildSitios } from './libre/sitios.js';
import { SIT2, padSitios2, prepPiscinas, prepSitios2, buildSitios2 } from './libre/sitios2.js';
import { FLO, prepLaFlorida, buildLaFlorida } from './gfx/laflorida.js';
import { MIRA, buildMirador } from './gfx/mirador.js';
import { M2 } from './libre/misiones2.js';
import { WIL } from './libre/willys.js';
import { AVES } from './libre/aves.js';
import { ENT as VUELO, entrada, saltaEntrada, miraEntrada } from './libre/entrada.js';
import { YO, preparaYo, entraYo, saleYo, pasoYo, miraYo, giraYo, teclaYo, clicYo, radarYo, relojCable } from './libre/mundolibre.js';
import { preparaCol } from './libre/colision.js';

const fatal = m => { const f = $('#fatal'); f.textContent = m; f.hidden = false; };
window.addEventListener('error', e => fatal('Algo falló: ' + (e.message || e)));
window.addEventListener('unhandledrejection', e => fatal('Algo falló: ' + (e.reason && e.reason.message || e.reason)));

const cv = $('#view'), ov = $('#overlay'), octx = ov.getContext('2d');
const VIEWS = { chase: { az: 0, el: 12, dist: 54, fov: 56, up: 3.2, tgt: 9 }, cab: { fov: 66 }, aerial: { az: 24, el: 32, dist: 340, fov: 46, up: 4, tgt: 90 }, side: { az: 97, el: 5, dist: 62, fov: 48, up: 3, tgt: 60 }, seat: { fov: 62 }, free: { fov: 62 }, place: { fov: 50 }, yo: { fov: 58 } };
/* lugares que se pueden ir a ver de cerca: la cámara gira a su alrededor y la ciudad se detalla allí */
const PLACES = [{ n: 'Carrera 6 · del Viaducto a la calle 17', x: 3372, y: 3604, h: 4, d: 45, az: 97, el: 9, mira: 277 }, { n: 'Carrera 6 · de la calle 17 a la 24', x: 3110, y: 3635, h: 4, d: 45, az: 97, el: 9, mira: 277 }, { n: 'Carrera 6 · de la calle 24 a la 30', x: 2360, y: 3721, h: 4, d: 45, az: 97, el: 9, mira: 277 }, { n: 'Carrera 7 · del Viaducto a La Libertad', x: 3566, y: 3488, h: 4, d: 45, az: 97, el: 9, mira: 277 }, { n: 'Carrera 8 · del Viaducto a La Libertad', x: 3520, y: 3397, h: 4, d: 45, az: 277, el: 9, mira: 97 }, { n: 'Carrera 7 · de La Libertad a la Plaza de Bolívar', x: 3160, y: 3534, h: 4, d: 45, az: 97, el: 9, mira: 277 }, { n: 'Carrera 8 · de La Libertad a la Plaza de Bolívar', x: 3140, y: 3443, h: 4, d: 45, az: 277, el: 9, mira: 97 }, { n: 'Carrera 7 · de la Plaza de Bolívar al Lago', x: 2600, y: 3599, h: 4, d: 45, az: 97, el: 9, mira: 277 }, { n: 'Carrera 8 · de la Plaza de Bolívar al Lago', x: 2580, y: 3505, h: 4, d: 45, az: 277, el: 9, mira: 97 }, { n: 'Carrera 7 · del Lago a la calle 29', x: 2120, y: 3653, h: 4, d: 45, az: 97, el: 9, mira: 277 }, { n: 'Carrera 8 · del Lago a la calle 29', x: 2110, y: 3558, h: 4, d: 45, az: 277, el: 9, mira: 97 }, { n: 'Carrera 7 · cementerio San Camilo', x: 1770, y: 3695, h: 4, d: 45, az: 97, el: 9, mira: 277 }, { n: 'Carrera 8 · de la calle 29 a la 33', x: 1850, y: 3589, h: 4, d: 45, az: 277, el: 9, mira: 97 }, { n: 'Antigua Estación del Ferrocarril', x: 2805, y: 2898, h: 7, d: 75 }, { n: 'Gobernación de Risaralda', x: 2902, y: 2925, h: 8, d: 120 }, { n: 'Megacable · Olaya Herrera', x: 2706, y: 2920, h: 9, d: 85 }, { n: 'Palacio de Justicia · Calle 41', x: 866, y: 3757, h: 11, d: 80 }, { n: 'Centro Comercial Victoria', x: 3030, y: 3172, h: 10, d: 150 }, { n: 'El viejo Carrefour (avenida del Río)', x: 3925, y: 3694, h: 6, d: 105, az: 18, el: 12, ya: () => epocaHiper('carrefour') }, { n: 'El viejo Jumbo (avenida del Río)', x: 3925, y: 3694, h: 6, d: 105, az: 18, el: 12, ya: () => epocaHiper('jumbo') }, { n: 'Universidad Autónoma de las Américas', x: -4612, y: 2676, h: 8, d: 120, az: 0, el: 14 }, { n: 'Areandina (sede principal)', x: 2458, y: 3449, h: 10, d: 43, az: 275, el: 9 }, { n: 'Areandina · Cráter Living Lab', x: 2416.8, y: 3332, h: 3.8, d: 12.5, az: 10, el: 3 }, { n: 'Parque Egoyá y letras de Pereira', x: 3040, y: 3104, h: 5, d: 95 }, { n: 'Éxito Victoria', x: 3236, y: 3180, h: 8, d: 190 }, { n: 'Puente atirantado de la calle 13', x: 3427, y: 3014, h: 9, d: 120 }, { n: 'Talud de la carrera 6.ª', x: 4128, y: 3436, h: 7, d: 105 }, { n: 'Catedral de Nuestra Señora de la Pobreza', x: 2796, y: 3553, h: 17, d: 125 }, { n: 'Plaza de Bolívar', x: 2876, y: 3521, h: 5, d: 120 }, { n: 'Bolívar Desnudo', x: 2893.5, y: 3514.5, h: 6, d: 24 }, { n: 'Calle 19 · Gran Hotel', x: 2904, y: 3345, h: 7, d: 60 }, { n: 'Novacentro · calle 19', x: 2932.5, y: 3699, h: 3.9, d: 13.5, az: 97, el: 3 }, { n: 'Novacentro · el patio', x: 2917, y: 3699, h: 4.5, d: 13, az: 97, el: 14 }, { n: 'Novacentro · calle 20', x: 2857, y: 3717, h: 4.5, d: 21, az: 262, el: 3 }, { n: 'Viaducto César Gaviria Trujillo', x: 3795, y: 3790, h: 22, d: 430 }, { n: 'Universidad Tecnológica de Pereira', x: 3613, y: 1436, h: 8, d: 170 }, { n: 'UTP · Biblioteca y Planetario', x: 3480, y: 1115, h: 8, d: 170 }, { n: 'UTP · Bellas Artes y Jardín Botánico', x: 3400, y: 800, h: 10, d: 210 }, { n: 'Dosquebradas · Edificio Santa María de Milán', x: 5106, y: 5148, h: 4, d: 120, mira: 325 }, { n: 'Milán · Torre Santa María y Coomnes', x: 5100, y: 5110, h: 30, d: 230 }, { n: 'Dosquebradas · Centro Comercial Único', x: 4737, y: 5150, h: 6, d: 95 }, { n: 'Dosquebradas · Único por dentro: corredor principal', x: 4722, y: 5126, h: 1.7, d: 1, mira: 280 }, { n: 'Dosquebradas · Único: plazoleta de comidas', x: 4711, y: 5113, h: 1.7, d: 1, mira: 10 }, { n: 'Dosquebradas · Parqueadero del Único', x: 4778, y: 5122, h: 4, d: 62 }, { n: 'Dosquebradas · Parqueadero de afuera del Único, carrera 19', x: 4818, y: 5104, h: 4, d: 78 }, { n: 'Dosquebradas · Centro Comercial El Progreso', x: 5683, y: 5912, h: 7, d: 105 },
  { n: 'Pereira · Parque Consotá', x: -9700, y: 1640, h: 6, d: 520, az: 200, el: 32 }, { n: 'Pereira · Parque Consotá, piscina de olas y toboganes', x: -9590, y: 1888, h: 5, d: 95, az: 200, el: 24 }, { n: 'Pereira · Parque Consotá, réplica de Pereira antigua', x: -10008, y: 1630, h: 5, d: 62, az: 60, el: 16 }, { n: 'Pereira · Parque Consotá, Granja de Noé', x: -9815, y: 1775, h: 3, d: 85, az: 190, el: 28 }, { n: 'Pereira · Parque Consotá, lago de los botes', x: -9790, y: 1690, h: 2, d: 90, az: 260, el: 32 },
  { n: 'Dosquebradas · Lago de La Pradera', x: 5262, y: 4790, h: 8, d: 150 }, { n: 'Dosquebradas · Lago de La Pradera: pista y canchas', x: 5385, y: 4795, h: 8, d: 120 },
  { n: 'Pereira · Terminal de Transporte', x: 3018, y: 2135, h: 7, d: 150 }, { n: 'Pereira · Terminal de Transporte: bahía de taxis', x: 3058, y: 2124, h: 5, d: 62 },
  { n: 'Pereira · Vía a Armenia, saliendo del Terminal', x: 2909, y: 1912, h: 4, d: 75, az: 15, el: 12 }, { n: 'Pereira · Vía a Armenia, parroquia San Nicolás de Tolentino', x: 2876, y: 1827, h: 4, d: 34, az: 62, el: 12 }, { n: 'Pereira · Vía a Armenia, cruce de San Luis', x: 2835, y: 1463, h: 5, d: 90, az: 28, el: 18 }, { n: 'Pereira · Vía a Armenia, barrio San Luis', x: 2778, y: 1392, h: 8, d: 170, az: 30, el: 30 },
  { n: 'Pereira · Museo de Arte de Pereira', x: 2735, y: 2409, h: 5, d: 46, el: 14, az: 220 }, { n: 'Pereira · Calle 17, del Terminal a la glorieta', x: 3000, y: 2572, h: 5, d: 62, az: 170, el: 12, mira: 352 }, { n: 'Pereira · Calle 17, de la carrera 10 a la 7', x: 3098, y: 3392, h: 4, d: 42, az: 186, el: 9, mira: 6 }, { n: 'Pereira · Centro Comercial La 14', x: 2868, y: 2240, h: 5, d: 165 }, { n: 'Pereira · Parque Gaitán y Hospital San Jorge', x: 2392, y: 3903, h: 6, d: 130 }, { n: 'Pereira · Carrera 4', x: 3170, y: 3817, h: 5, d: 95 }, { n: 'Pereira · Carrera 9 detrás del Lucy Tejada', x: 3140, y: 3341, h: 5, d: 62 }, { n: 'Pereira · Coliseo Menor', x: 2942, y: 3856, h: 7, d: 75 }, { n: 'Pereira · Alianza Francesa', x: 2773, y: 3824, h: 3, d: 32 }, { n: 'Dosquebradas · CAM, Centro Administrativo Municipal', x: 5484, y: 5682, h: 7, d: 105 }, { n: 'Dosquebradas · UNAD', x: 5530, y: 5243, h: 3, d: 125, az: 200, el: 27 }, { n: 'Dosquebradas · UNAD, portada de la diagonal 25F', x: 5488, y: 5205, h: 4, d: 26, az: 242, el: 6 }, { n: 'Dosquebradas · UNAD, pabellones', x: 5490, y: 5262, h: 3, d: 42, az: 165, el: 16 }, { n: 'Dosquebradas · Mirador de Molivento', x: 6450, y: 5136, h: 3, d: 105 }, { n: 'Dosquebradas · Avenida de Molivento', x: 6080, y: 5188, h: 7, d: 120 }, { n: 'Dosquebradas · Avenida Transversal 21', x: 5106, y: 4690, h: 7, d: 90 }, { n: 'Dosquebradas · Avenida Transversal 21, glorieta', x: 5126, y: 4921, h: 6, d: 85 },
  { n: 'Dosquebradas · La Castellana', x: 6470, y: 6650, h: 5, d: 230, az: 235, el: 36, mira: 55 }, { n: 'Dosquebradas · La Castellana, avenida Simón Bolívar', x: 6398, y: 6680, h: 5, d: 50, az: 213, el: 12, mira: 33 }, { n: 'Dosquebradas · La Castellana, calle 64 y cancha', x: 6592, y: 6714, h: 3, d: 52, az: 118, el: 22, mira: 298 }, { n: 'Dosquebradas · La Castellana, patio de camiones', x: 6490, y: 6640, h: 4, d: 60, az: 215, el: 22, mira: 35 }, { n: 'Dosquebradas · La Castellana, puente de la vía nueva', x: 6603, y: 6600, h: 3, d: 48, az: 75, el: 16, mira: 255 },
  { n: 'Pereira · El Jardín, primera etapa', x: 930, y: 3030, h: 6, d: 190, az: 200, el: 34 }, { n: 'Pereira · El Jardín, segunda etapa', x: 520, y: 2960, h: 6, d: 190, az: 190, el: 34 }, { n: 'Pereira · El Jardín, carrera 17', x: 900, y: 3036, h: 2.5, d: 34, az: 278, el: 10 },
  { n: 'Pereira · Bosques de Santa Helena 2', x: 62, y: 2815, h: 5, d: 125, az: 20, el: 30 }, { n: 'Pereira · Bosques de Santa Helena 2, portería', x: -150, y: 2765, h: 2.5, d: 26, az: 110, el: 9 }, { n: 'Pereira · Bosques de Santa Helena 2, piscina', x: 35, y: 2833, h: 3, d: 42, az: 200, el: 24 },
  { n: 'Pereira · Expofuturo', x: -3925, y: 2590, h: 6, d: 150 },
  { n: 'Pereira · Universidad Libre', x: -4375, y: 2590, h: 12, d: 190, az: 215, el: 28 }, { n: 'Pereira · Universidad Libre, portería Belmonte', x: -4533, y: 2711, h: 4, d: 34, az: 287, el: 7 },
  { n: 'Pereira · Cerritos Mall', x: -8948, y: 3420, h: 12, d: 150 }, { n: 'Pereira · Avenida de Cerritos, túnel de samanes', x: -7680, y: 3480, h: 3, d: 24, el: 5 }, { n: 'Pereira · Avenida de Cerritos, intercambiador de Belmonte', x: -5147, y: 3314, h: 6, d: 170 },
  { n: 'Dosquebradas · La Romelia', x: 7200, y: 8140, h: 5, d: 130, el: 20 }, { n: 'Dosquebradas · Trébol de La Romelia', x: 7046, y: 7838, h: 6, d: 190, el: 30 }, { n: 'Dosquebradas · La Romelia: puente atirantado', x: 7086, y: 7914, h: 5, d: 70, el: 12 }, { n: 'Dosquebradas · Avenida Simón Bolívar', x: 5958, y: 6229, h: 5, d: 120, el: 20 }, { n: 'Dosquebradas · Avenida Simón Bolívar: puente peatonal', x: 5761, y: 6052, h: 5, d: 62, el: 14 }, { n: 'Dosquebradas · Avenida Simón Bolívar: quebrada Molinos', x: 5846, y: 6129, h: 4, d: 70, el: 18 },
  { n: 'Pereira · Avenida 30 de Agosto, calle 32', x: 1700, y: 3232, h: 4, d: 120, el: 16 }, { n: 'Pereira · Avenida 30 de Agosto, calle 40', x: 880, y: 3428, h: 4, d: 120, el: 16 }, { n: 'Pereira · Avenida 30 de Agosto, Maraya', x: 40, y: 3704, h: 4, d: 120, el: 16 }, { n: 'Pereira · Avenida 30 de Agosto, batallón San Mateo', x: -400, y: 3680, h: 4, d: 120, el: 16 }, { n: 'Pereira · Monumento El Viajero', x: -1572, y: 3395, h: 5, d: 60, el: 14 },
  { n: 'Pereira · Avenida al estadio por La Villa', x: -3452, y: 2785, h: 4, d: 120, el: 16 }, { n: 'Pereira · Homecenter y Constructor', x: 500, y: 2606, h: 5, d: 125, az: 160, el: 16 }, { n: 'Pereira · Alkosto', x: 300, y: 2738, h: 6, d: 95, az: 170, el: 13 }, { n: 'Pereira · Policía Metropolitana', x: 335, y: 2592, h: 7, d: 95, az: 50, el: 13 }, { n: 'Pereira · Universidad Católica', x: -545, y: 2480, h: 4, d: 190, az: 35, el: 30 }, { n: 'Pereira · Portada de la Universidad Católica', x: -603, y: 2782, h: 4, d: 32, az: 0, el: 6 }, { n: 'Pereira · Glorieta y obelisco de La Villa', x: -3537, y: 2632, h: 13, d: 105, el: 12 },
  { n: 'Dosquebradas · Super Inter de Playa Rica', x: 4950, y: 6205, h: 6, d: 100 },
  { n: 'Dosquebradas · Puentes de La Víbora, entre La Pradera y Milán', x: 5122, y: 4952, h: 2, d: 46, az: 40, el: 26 }, { n: 'Dosquebradas · Conjunto Residencial Coomnes', x: 5092, y: 5012, h: 7, d: 95 }, { n: 'Dosquebradas · Multifamiliares Pasadena', x: 4678, y: 5388, h: 6, d: 70 }, { n: 'Dosquebradas · Unidad Residencial Colmenares', x: 5180, y: 5052, h: 4, d: 105 }, { n: 'Dosquebradas · Conjunto Santa Bárbara', x: 4902, y: 5072, h: 4, d: 105, az: 60, el: 32 }, { n: 'Dosquebradas · Santa Bárbara, portería', x: 4932, y: 5128, h: 3, d: 22, az: 0, el: 8 }, { n: 'Dosquebradas · Santa Bárbara, piscina', x: 4922, y: 4999, h: 1.5, d: 30, az: 250, el: 24 }, { n: 'Dosquebradas · Conjunto Reservas de Milán', x: 5026, y: 5114, h: 7, d: 34, az: 80, el: 8 }, { n: 'Dosquebradas · Terrazas de Milán', x: 5099, y: 5080, h: 4, d: 78, az: 30, el: 22 }, { n: 'Dosquebradas · Avenida de Milán', x: 5040, y: 5126, h: 9, d: 110 }, { n: 'Dosquebradas · Colegio Salesiano', x: 5222, y: 5392, h: 8, d: 120 }, { n: 'Dosquebradas · Glorieta de Makro', x: 3885, y: 4666, h: 7, d: 95 }, { n: 'Dosquebradas · Makro', x: 4030, y: 4545, h: 8, d: 150 }, { n: 'Dosquebradas · FedEx y Dollarcity', x: 4129, y: 4621, h: 4, d: 72, az: 105, el: 13 }, { n: 'Discoteca K-OS', x: 4454, y: 2856, h: 2, d: 26, az: 222, el: 9 }, { n: 'Dosquebradas · Discotecas de La Badea', x: 1886, y: 4612, h: 3, d: 62, az: 60, el: 14 }, { n: 'Dosquebradas · Discoteca Paradise', x: 1712, y: 4654, h: 3, d: 58, az: 150, el: 12 }, { n: 'Dosquebradas · Parque Valher', x: 4304, y: 4452, h: 8, d: 115 }, { n: 'Dosquebradas · Transformadores ABB', x: 3985, y: 4455, h: 8, d: 150 }, { n: 'Dosquebradas · Avenida La Pradera', x: 4580, y: 4944, h: 7, d: 85 }, { n: 'Dosquebradas · Avenida La Pradera, iglesia La Milagrosa', x: 4935, y: 4632, h: 7, d: 95 }, { n: 'Dosquebradas · Avenida Santa Mónica', x: 4610, y: 4670, h: 7, d: 95 }, { n: 'Dosquebradas · Hospital Santa Mónica', x: 4535, y: 4610, h: 8, d: 120 }, { n: 'Dosquebradas · Centro Comercial Santa Mónica', x: 4338, y: 4772, h: 7, d: 85 }, { n: 'Dosquebradas · Plaza del Sol y estación Milán', x: 4557, y: 5150, h: 7, d: 110 }, { n: 'Dosquebradas · Postobón', x: 4455, y: 5285, h: 9, d: 200 }, { n: 'Pereira · Puente Barranquero (calle 13)', x: 3427, y: 2985, h: 9, d: 110 }, { n: 'Pereira · Avenida Circunvalar, locales de la calle 8', x: 3812, y: 2772, h: 6, d: 85 }, { n: 'Parque Arboleda y avenida Circunvalar', x: 4082, y: 2700, h: 14, d: 95 }, { n: 'La Patatería · avenida Circunvalar con calle 6', x: 4049, y: 2650, h: 5, d: 30 }, { n: 'Casino Río y McDonald\'s', x: 3354, y: 2938, h: 5, d: 58, az: 232, el: 13 }, { n: 'Hotel Movich Pereira', x: 3180, y: 2912, h: 20, d: 115 }, { n: 'Edificio Invico', x: 3350, y: 2872, h: 20, d: 105 }, { n: 'Edificio Trípoli', x: 3870, y: 2205, h: 12, d: 72, az: 100, el: 12 }, { n: 'Pereira · Centro comercial Pereira Plaza', x: 3196, y: 2806, h: 7, d: 110, az: 150, el: 16 }, { n: 'Pereira · Centro comercial Estación Central', x: 2862, y: 3653, h: 6, d: 62, az: 325, el: 14 }, { n: 'Energía de Pereira · Torre Central', x: 3030, y: 3240, h: 26, d: 135 }, { n: 'Pereira · Carrera 10', x: 2920, y: 3279, h: 7, d: 95 }, { n: 'Pereira · Edificio Diario del Otún', x: 2866, y: 3309, h: 32, d: 160 }, { n: 'Centro Cultural Lucy Tejada', x: 3134, y: 3284, h: 15, d: 120 }, { n: 'Parque La Libertad', x: 3436, y: 3455, h: 5, d: 105 }, { n: 'Pereira · Parque El Lago Uribe Uribe', x: 2411, y: 3573, h: 5, d: 100 }, { n: 'Puente Mosquera y río Otún', x: 4164, y: 3598, h: 12, d: 78 }, { n: 'Puente de Los Alcázares a San Judas', x: 3708, y: 3961, h: 9, d: 62 }, { n: 'Dosquebradas · Intercambiador de La Popa', x: 3932, y: 4188, h: 18, d: 170 }, { n: 'Aeropuerto Internacional Matecaña', x: -1930, y: 3600, h: 40, d: 330 }, { n: 'Pereira · Entrada al aeropuerto, intercambiador', x: -985, y: 3650, h: 8, d: 150 }, { n: 'Pereira · Entrada al aeropuerto, glorieta', x: -2110, y: 3638, h: 6, d: 85 }, { n: 'Pereira · Estadio Hernán Ramírez Villegas', x: -3491, y: 2441, h: 62, d: 255 }, { n: 'Pereira · La Ferro (calle El Ferro, carrera 11)', x: -1444, y: 3743, h: 4, d: 62 }, { n: 'Pereira · La Ferro: parque y cancha de Nacederos', x: -1335, y: 3714, h: 4, d: 70 }, { n: 'Pereira · Cerro Canceles', x: 5231, y: 2146, h: 9, d: 95 }, { n: 'Pereira · Discoteca Tutaina', x: 4654, y: 2853, h: 4, d: 40, az: 200, el: 9 }, { n: 'Pereira · Parque La Rebeca', x: 4402, y: 2831, h: 8, d: 62 }, { n: 'Pereira · Parque El Vigilante', x: 4349, y: 2901, h: 2.5, d: 24, az: 200, el: 14 }, { n: 'Pereira · Avenida Juan B. Gutiérrez', x: 4166, y: 2527, h: 9, d: 95 }, { n: 'Pereira · Oval Médica', x: 3897, y: 2241, h: 15, d: 62, az: 125, el: 7 }, { n: 'Pereira · Pinares Médica', x: 3754, y: 2139, h: 8, d: 62, az: 115, el: 14 }, { n: 'Pereira · Vía La Julita, puente y MegaCable', x: 3738, y: 2000, h: 4, d: 105, el: 24 }, { n: 'Pereira · Edificio Pinamar', x: 3978, y: 1902, h: 14, d: 95, el: 14 }, { n: 'Pereira · Barrio La Julita', x: 4030, y: 2040, h: 12, d: 190, el: 24 }, { n: 'Pereira · Glorieta de Pinares (calle 14)', x: 3277.6, y: 2565.1, h: 12, d: 105 }, { n: 'Pereira · Avenida Pinares (carrera 17)', x: 3680, y: 2420, h: 10, d: 110 }, { n: 'Pereira · Carulla de Pinares', x: 3786, y: 2371, h: 4, d: 40, az: 10, el: 14 }, { n: 'Pereira · Avenida Pinares, casas de Aragón y Monte Blanco', x: 3850, y: 2393, h: 9, d: 80 }, { n: 'Pereira · Calle 14 hacia la UTP', x: 3222, y: 2050, h: 10, d: 120 }, { n: 'Pereira · Calle 14 con carrera 27, entrada a la UTP', x: 3171, y: 1600, h: 8, d: 90 },
  LUC.vista, BIAN.vista, vistaLobo,
  { n: 'Pereira · Avenida de las Américas, muro de la calle 17', x: 2850, y: 2374, h: 4, d: 75, el: 18 }, { n: 'Pereira · Avenida de las Américas, talleres', x: 2290, y: 2646, h: 4, d: 80, el: 18 }, { n: 'Pereira · Avenida de las Américas, puente peatonal', x: 1930, y: 2620, h: 5, d: 90, el: 18 }, { n: 'Pereira · Avenida de las Américas, palmas y Terpel', x: 1690, y: 2682, h: 4, d: 80, el: 18 }, { n: 'Pereira · Avenida de las Américas, El Jardín', x: 1130, y: 2825, h: 5, d: 95, el: 18 }, { n: 'Pereira · Avenida 30 de Agosto junto al MegaCable', x: 2672, y: 2893, h: 4, d: 78, el: 20 }, { n: 'Pereira · Avenida 30 de Agosto, unión de la calle 23', x: 2480, y: 3044, h: 4, d: 95, el: 24 }, { n: 'Pereira · Avenida 30 de Agosto, palmas de la calle 26', x: 2205, y: 3082, h: 5, d: 85, el: 18 },
  { n: 'Pereira · Clínica Comfamiliar', x: 4391, y: 2672, h: 4, d: 120, az: 305, el: 18 }, { n: 'Pereira · Clínica Comfamiliar, entrada', x: 4402, y: 2690, h: 2.5, d: 34, az: 320, el: 7 },
  { n: 'Pereira · Parque La Julia', x: 3726, y: 2822, h: 4, d: 62, el: 24 },
  { n: 'Pereira · Club del Comercio', x: 3946, y: 2664, h: 4, d: 62, az: 20, el: 14 }, { n: 'Pereira · Club del Comercio, piscina y canchas', x: 3956, y: 2590, h: 2, d: 135, az: 200, el: 34 },
  { n: 'Pereira · Zelva y OKO Tower', x: 3886, y: 2477, h: 12, d: 62, az: 128, el: 14 }, { n: 'Pereira · Calle 8, la cuesta de Pinares', x: 3902, y: 2500, h: 4, d: 58, az: 8, el: 13 }, { n: 'Pereira · Los Alpes', x: 3620, y: 2690, h: 8, d: 190, el: 30 }, { n: 'Pereira · Los Alpes, glorieta de la calle 8 Bis', x: 3792.7, y: 2717.4, h: 5, d: 46, el: 20 },
  { n: 'Dosquebradas · Glorieta de Postobón', x: 4443, y: 5451, h: 5, d: 105 },
  { n: 'Pereira · Parque Metropolitano del Café', x: -110, y: 3010, h: 6, d: 200, el: 26 }, { n: 'Pereira · Parque del Café, piscinas', x: -340, y: 3010, h: 4, d: 120, el: 26 }, { n: 'Pereira · Templo de San José', x: 3214, y: 2968, h: 11, d: 62, az: 128, el: 14 }, { n: 'Manizales · Catedral Basílica', x: 22546, y: 31506, h: 44, d: 185 }, { n: 'Manizales · Plaza de Bolívar', x: 22543, y: 31580, h: 5, d: 92 }, { n: 'Manizales · Bosque Popular El Prado', x: 26980, y: 28040, h: 6, d: 170, el: 24 }, { n: 'Manizales · Bosque Popular, patinódromo y pistas', x: 26555, y: 28030, h: 5, d: 170, el: 40 },
  { n: 'Pereira · Combia', x: -4020, y: 5420, h: 10, d: 330, el: 14 }, { n: 'Pereira · Alto El Nudo', x: 1266, y: 10046, h: 10, d: 420, el: 14 }, { n: 'Pereira · Alto El Eraso, sobre Dosquebradas', x: 635, y: 7665, h: 10, d: 420, el: 14 },
  { n: 'Santa Rosa de Cabal · Parque de las Araucarias', x: 11029, y: 9124, h: 34, d: 135 }, { n: 'Santa Rosa de Cabal · Basílica de las Victorias', x: 11032, y: 9096, h: 12, d: 62 },
  { n: 'Pereira · Arepas El Cardal', x: -1544, y: 893, h: 2, d: 26, el: 14 },
  { n: 'Pereira · La Florida, en el valle del Otún', x: 12100, y: -2640, h: 8, d: 190, el: 22 }, { n: 'Pereira · canchas de Canaán', x: 3040, y: 768, h: 3, d: 95, el: 26 }, { n: 'Dosquebradas · Alto del Oso', x: 9696, y: 4866, h: 3, d: 42, el: 20 },
  { n: 'La Florida · la esquina del Cine Club', x: 12074, y: -2571, h: 4, d: 34, el: 9 }, { n: 'La Florida · la capilla', x: 12131, y: -2592, h: 6, d: 42, el: 12 }, { n: 'La Florida · puente Albán, sobre el Otún', x: 12248, y: -2360, h: 2, d: 48, el: 14 }];
let placeI = 0;
const rig = { view: 'chase', az: 0, el: 0, zoom: 1, yaw: 0 }, cam = { x: 0, y: 0, z: 0, yaw: 0 }, keys = new Set(), touch = { thr: false, brk: false }, P = {}, Pc = {};
let sombraN = 0, Wd = 1, Hd = 1, last = 0, ready = false, warp = 1, hudT = 0, fpsT = 0, frames = 0;
const say = (m, p) => { $('#loadMsg').textContent = m; if (p != null) $('#loadBar').style.transform = `scaleX(${p})`; return new Promise(r => setTimeout(r, 30)); };

function size() { const r = cv.getBoundingClientRect(); if (r.width < 10) return; Wd = Math.round(r.width); Hd = Math.round(r.height); resize(Wd, Hd, FLU.escala, dpr(Wd, Hd)); const d = Math.min(window.devicePixelRatio || 1, 2); ov.width = Wd * d; ov.height = Hd * d; octx.setTransform(d, 0, 0, d, 0, 0); }
/* Solo hay dos modos, Libre y Mundo Libre. Las cinco cámaras del tren son para quien va en él: sus botones, el ritmo y el autopiloto salen
   con la clase «tren» del cuerpo de la página, y se esconden al bajarse. */
const TREN = ['chase', 'cab', 'aerial', 'side', 'seat'], enTren = () => TREN.includes(rig.view);
function setView(v) { if (v === 'yo') { entraYo(); return; } if (!VIEWS[v]) return; saleYo(); if (v === 'free' && rig.view !== 'free') flyStart(); rig.view = v; rig.az = 0; rig.el = 0; rig.zoom = 1; if (!enTren()) setWarp(1); botones(v); }
/* cambia de cámara sin bajarse del tren, también de pasajero en Mundo Libre */
const camaraTren = v => { if (enTren()) (YO.on ? vistaYo : setView)(v); };
const setWarp = n => { warp = n; $$('#warp button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.w === n)); };
const botones = v => { $$('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === rig.view)); $('#btnLibre').setAttribute('aria-pressed', v === 'free'); $('#btnYo').setAttribute('aria-pressed', v === 'yo'); document.body.classList.toggle('tren', enTren()); };
const vistaYo = v => { rig.view = v; rig.az = rig.el = 0; rig.zoom = 1; botones('yo'); };   /* Mundo Libre cambia de vista sin salir de su modo: a pie, sentado en el tren… */

/* Modo libre: la cámara se suelta del tren y recorre el mapa, volando o a pie. El tren sigue a lo suyo (con piloto automático)
   o se detiene (si lo llevabas tú); el detalle de la ciudad y las sombras pasan a seguir a la cámara. */
const fly = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0, v: 0, pie: false, push: 0, fx: 0, fy: 0 };
const FLY_Y0 = -3200, FLY_X0 = -10250;   /* por el sur, hasta La Florida (gfx/laflorida.js) */
/* por el occidente la cámara libre llega hasta el Parque Consotá (gfx/consota.js) y Cerritos Mall (gfx/cerritos.js), pasando por el anexo del aeropuerto (gfx/matecana.js) y el estadio (gfx/estadio.js) */
const suelo = (x, y) => Math.max(gz(x, y), gzDraw(x, y));
function flyStart() {
  const dentro = rig.view === 'cab' || rig.view === 'seat'; G.camera.getWorldDirection(v1);
  fly.x = cam.x; fly.y = cam.y; fly.z = cam.z + (dentro ? 4.5 : 0);   /* desde dentro del tren se sale por el techo */
  fly.yaw = Math.atan2(v1.x, -v1.z); fly.pitch = clamp(Math.asin(clamp(v1.y, -1, 1)), -1.5, 1.2); fly.vx = fly.vy = fly.vz = fly.push = 0; fly.pie = false; fly.fx = fly.x; fly.fy = fly.y;
  flash('Modo libre · W A S D para moverte, arrastra para mirar, Q y E suben y bajan, Mayús corre, G a pie');
}
/* lleva la cámara libre a d metros de un punto y h metros por encima, mirándolo, sin cambiar el rumbo */
function flyTo(x, y, d, h) {
  if (rig.view !== 'free') setView('free'); const g = suelo(x, y);
  fly.x = clamp(x - Math.sin(fly.yaw) * d, FLY_X0, W.lx * CELL - 30); fly.y = clamp(y - Math.cos(fly.yaw) * d, FLY_Y0, W.ly * CELL - 30); fly.z = Math.max(g + h, suelo(fly.x, fly.y) + 2);
  fly.pitch = clamp(Math.atan2(g + 2 - fly.z, Math.max(1, d)), -1.5, 1.2); fly.vx = fly.vy = fly.vz = fly.push = 0; fly.pie = false;
}
function flyStep(dt) {
  const k = keys, r = dt * 70 * RAD;
  if (k.has('ArrowLeft')) fly.yaw -= r; if (k.has('ArrowRight')) fly.yaw += r; if (k.has('KeyZ')) fly.pitch += r * .7; if (k.has('KeyX')) fly.pitch -= r * .7; fly.pitch = clamp(fly.pitch, -1.5, 1.2);
  const alto = Math.max(0, fly.z - suelo(fly.x, fly.y)), corre = k.has('ShiftLeft') || k.has('ShiftRight');
  /* la velocidad crece con la altura: a ras de calle se pasea, desde arriba se cruza el mapa */
  const vmax = (fly.pie ? 5 : clamp(alto * .9, 7, 520)) * (corre ? 4 : 1);
  const f = (k.has('KeyW') || k.has('ArrowUp') || touch.thr ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') || touch.brk ? 1 : 0) + fly.push, l = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0), u = fly.pie ? 0 : (k.has('KeyQ') ? 1 : 0) - (k.has('KeyE') ? 1 : 0);
  fly.push *= Math.exp(-dt * 3); if (Math.abs(fly.push) < .01) fly.push = 0;
  const sy = Math.sin(fly.yaw), cy = Math.cos(fly.yaw), cp = fly.pie ? 1 : Math.cos(fly.pitch), sp = fly.pie ? 0 : Math.sin(fly.pitch), e = 1 - Math.exp(-dt * 7);
  fly.vx += ((sy * cp * f + cy * l) * vmax - fly.vx) * e; fly.vy += ((cy * cp * f - sy * l) * vmax - fly.vy) * e; fly.vz += ((sp * f + u * .7) * vmax - fly.vz) * e;
  fly.x = clamp(fly.x + fly.vx * dt, FLY_X0, W.lx * CELL - 30); fly.y = clamp(fly.y + fly.vy * dt, FLY_Y0, W.ly * CELL - 30);
  const g = suelo(fly.x, fly.y); if (fly.pie) fly.z += (g + 1.7 - fly.z) * (1 - Math.exp(-dt * 9)); else fly.z = clamp(fly.z + fly.vz * dt, g + 1.5, 9000);
  fly.v = Math.hypot(fly.vx, fly.vy, fly.pie ? 0 : fly.vz);
  /* dónde se detalla la ciudad: delante de la cámara, en el punto del suelo al que mira (o un poco por delante si mira al horizonte) */
  const d = fly.pitch < -.1 ? Math.min(320, (fly.z - g) / Math.tan(-fly.pitch)) : Math.min(320, 40 + (fly.z - g)); fly.fx = fly.x + sy * d; fly.fy = fly.y + cy * d;
}

const tgt = new THREE.Vector3(), pos = new THREE.Vector3(), up = new THREE.Vector3(), v1 = new THREE.Vector3(); let tunB = 0;
function camera(dt) {
  if (YO.on) pasoYo(dt); let fovYo = 0;
  const V = VIEWS[rig.view], head = poses[0], hd = Math.atan2(head.fx, head.fy), c = G.camera; rig.yaw += angDiff(hd, rig.yaw) * (dt > 0 ? 1 - Math.exp(-dt * 3.2) : 1);
  if (rig.view === 'yo') { fovYo = miraYo(dt, pos, tgt, up, cam); if (VUELO.on) fovYo = miraEntrada(dt, pos, tgt, cam, fovYo); }
  else if (rig.view === 'cab') {
    /* el ojo del conductor: sentado en el eje, detrás del parabrisas (gfx/cabina.js) */
    const x = CAB.eye[0], h = CAB.eye[2], ex = head.cx + head.fx * x + head.ux * h, ey = head.cy + head.fy * x + head.uy * h, ez = head.cz + head.fz * x + head.uz * h, yaw = hd + rig.az * RAD, pitch = Math.asin(clamp(head.fz, -1, 1)) + (rig.el - 4) * RAD;
    pos.set(ex, ez, -ey); tgt.set(ex + Math.sin(yaw) * Math.cos(pitch) * 50, ez + Math.sin(pitch) * 50, -(ey + Math.cos(yaw) * Math.cos(pitch) * 50)); up.set(head.ux, head.uz, -head.uy);
    cam.x = ex; cam.y = ey; cam.z = ez; cam.yaw = yaw;
  } else if (rig.view === 'place') {
    const pl = PLACES[placeI], tz = gz(pl.x, pl.y) + pl.h, a = (rig.az + (pl.az ?? (40 + G.time * 2.5))) * RAD, el = clamp((pl.el || 16) + rig.el, 3, 82) * RAD, dist = pl.d * rig.zoom; let x = pl.x + Math.sin(a) * Math.cos(el) * dist, y = pl.y + Math.cos(a) * Math.cos(el) * dist, z = Math.max(tz + Math.sin(el) * dist, gz(x, y) + 2.5);
    pos.set(x, z, -y); tgt.set(pl.x, tz, -pl.y); up.set(0, 1, 0); cam.x = x; cam.y = y; cam.z = z; cam.yaw = Math.atan2(pl.x - x, pl.y - y);
  } else if (rig.view === 'free') {
    const cp = Math.cos(fly.pitch); pos.set(fly.x, fly.z, -fly.y); tgt.set(fly.x + Math.sin(fly.yaw) * cp * 50, fly.z + Math.sin(fly.pitch) * 50, -(fly.y + Math.cos(fly.yaw) * cp * 50)); up.set(0, 1, 0);
    cam.x = fly.x; cam.y = fly.y; cam.z = fly.z; cam.yaw = fly.yaw;
  } else if (rig.view === 'seat') {   /* sentado junto a la ventanilla izquierda del piso alto, mirando hacia donde vamos */
    const p = poses[INT.car], e = INT.eye, ex = p.cx + p.fx * e[0] + p.lx * e[1] + p.ux * e[2], ey = p.cy + p.fy * e[0] + p.ly * e[1] + p.uy * e[2], ez = p.cz + p.fz * e[0] + p.lz * e[1] + p.uz * e[2];
    rig.el = clamp(rig.el, -50, 60); const a = (rig.az - 30) * RAD, el = (rig.el - 3) * RAD, ca = Math.cos(a) * Math.cos(el), sa = Math.sin(a) * Math.cos(el), se = Math.sin(el), dx = p.fx * ca - p.lx * sa + p.ux * se, dy = p.fy * ca - p.ly * sa + p.uy * se, dz = p.fz * ca - p.lz * sa + p.uz * se;
    pos.set(ex, ez, -ey); tgt.set(ex + dx * 10, ez + dz * 10, -(ey + dy * 10)); up.set(p.ux, p.uz, -p.uy); cam.x = ex; cam.y = ey; cam.z = ez; cam.yaw = Math.atan2(dx, dy);
  } else {
    at(S.s - S.dir * V.tgt, P);
    const a = rig.yaw + Math.PI + (V.az + rig.az) * RAD, el = clamp(V.el + rig.el, -4, 86) * RAD, dist = V.dist * rig.zoom, tz = P.z + V.up;
    let x = P.x + Math.sin(a) * Math.cos(el) * dist, y = P.y + Math.cos(a) * Math.cos(el) * dist, z = tz + Math.sin(el) * dist; z = Math.max(z, gz(x, y) + 2.2);
    pos.set(x, z, -y); tgt.set(P.x, tz + (rig.view === 'chase' ? dist * .1 : 0), -P.y); up.set(0, 1, 0);
    /* dentro de un túnel la cámara baja a la bóveda, sobre el techo del tren */
    const inT = rig.view !== 'aerial' && T.TUN[clamp(Math.round((S.s - S.dir * 34) / 10), 0, T.n - 1)] === 1; tunB = clamp(tunB + (inT ? 1 : -1) * dt * 1.5, 0, 1);
    if (tunB > 0) { const e = tunB * tunB * (3 - 2 * tunB); at(S.s - S.dir * 30, Pc); v1.set(Pc.x, Pc.z + 5.3, -Pc.y); pos.lerp(v1, e); at(S.s + S.dir * 30, Pc); v1.set(Pc.x, Pc.z + 2.2, -Pc.y); tgt.lerp(v1, e); }
    cam.x = pos.x; cam.y = -pos.z; cam.z = pos.y; cam.yaw = Math.atan2(tgt.x - pos.x, -(tgt.z - pos.z));
  }
  if (dbg.free) { const f = dbg.free; pos.set(f[0], f[2], -f[1]); tgt.set(f[3], f[5], -f[4]); up.set(0, 1, 0); cam.x = f[0]; cam.y = f[1]; cam.z = f[2]; }   /* cámara libre, para inspeccionar desde la consola: TGV.dbg.free = [x, y, z, hacia x, y, z] */
  const fov = fovYo || rig.view === 'seat' ? fovYo || clamp(V.fov * Math.sqrt(rig.zoom), 28, 84) : V.fov;
  c.position.copy(pos); c.up.copy(up); c.lookAt(tgt); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); }
}
function input(dt) {
  const k = keys, r = dt * 70;
  if (YO.on && (S.auto || !enTren())) { if (enTren()) { if (k.has('ArrowLeft') || k.has('KeyA')) rig.az -= r; if (k.has('ArrowRight') || k.has('KeyD')) rig.az += r; if (k.has('ArrowUp') || k.has('KeyW')) rig.el += r * .6; if (k.has('ArrowDown') || k.has('KeyS')) rig.el -= r * .6; rig.el = clamp(rig.el, -40, 80); } return { thr: false, brk: false, emer: false }; }   /* Mundo Libre: el tren lo lleva el piloto automático, hasta que quien va a bordo lo quita */
  if (rig.view === 'free') { flyStep(dt); return { thr: false, brk: !S.auto && Math.abs(S.v) > .05, emer: false }; }   /* nadie a los mandos: el tren que llevabas tú se detiene */
  if (k.has('ArrowLeft') || k.has('KeyA')) rig.az -= r; if (k.has('ArrowRight') || k.has('KeyD')) rig.az += r;
  if (k.has('KeyQ')) rig.el += r * .6; if (k.has('KeyE')) rig.el -= r * .6;
  if (k.has('KeyZ') || k.has('Equal') || k.has('NumpadAdd')) rig.zoom = clamp(rig.zoom * (1 - dt * 1.3), .25, 6); if (k.has('KeyX') || k.has('Minus') || k.has('NumpadSubtract')) rig.zoom = clamp(rig.zoom * (1 + dt * 1.3), .25, 6);
  rig.el = clamp(rig.el, -40, 80);
  return { thr: k.has('KeyW') || k.has('ArrowUp') || touch.thr, brk: k.has('KeyS') || k.has('ArrowDown') || touch.brk, emer: k.has('Space') };
}
const focus = new THREE.Vector3(), hooks = [];
/* los nombres sobre el paisaje solo se vuelven a pintar si la cámara se mueve o cada cuarto de segundo */
const rotM = new THREE.Matrix4(), rotP = new THREE.Matrix4(); let rotT = -1e9, rotV = '';
function rotulosQuietos(now) { const c = G.camera, v = rig.view + Wd + 'x' + Hd + (YO.on ? 1 : 0) + (S.atStation ? 1 : 0); if (v === rotV && now - rotT < 250 && rotM.equals(c.matrixWorld) && rotP.equals(c.projectionMatrix)) return true; rotM.copy(c.matrixWorld); rotP.copy(c.projectionMatrix); rotT = now; rotV = v; return false; }
export const onFrame = f => hooks.push(f);
/* las casas y los árboles de alrededor se hacen por turnos: un cuadro unas, otro los otros, y poco rato. Recién llegado a un sitio, con casi todo por hacer, más deprisa */
let turnoC = 0; function turnoCarga() { turnoC ^= 1; return NEAR.pending > 14 ? [6, 4] : turnoC ? [3, 0] : [0, 2.5]; }
function frame(now) {
  requestAnimationFrame(frame); if (!ready || !tocaRitmo(now, G.camera)) return;
  const raw = now - last, dt = Math.min(.1, Math.max(0, raw / 1000)); last = now;
  marcaI(); const inp = input(dt); for (let k = 0; k < warp; k++) step(dt, inp);
  updatePoses(); applyTime(dt, Math.min(1, Math.max(0, raw / 1000))); AGUA.uT.value = G.time; camera(dt); updateTrain(dt * warp, rig.view === 'cab'); const h = poses[0];
  if (TRK.nightMats) for (const m of TRK.nightMats) m.emissiveIntensity = m.userData.night * G.night;
  updateTerrain(cam.x, cam.y); updateRios(G.time, cam.x, cam.y); updateProps(dt * warp); updateMegacable(relojCable()); updateLandmarks(G.night, dt * warp); updateFerroviejo(); cullRun(); CITY.uni.uNight.value = G.night; NEAR.mFac.emissiveIntensity = G.night * 1.25;
  marca(0); const [mn, mv] = turnoCarga();
  if (dbg.focus) { updateNear(dbg.focus[0], dbg.focus[1], 6); updateVeg(dbg.focus[0], dbg.focus[1], 4); } else if (rig.view === 'place') { const pl = PLACES[placeI]; updateNear(pl.x, pl.y, mn); updateVeg(pl.x, pl.y, mv); } else if (rig.view === 'yo') { updateNear(YO.foco.x + YO.vx, YO.foco.y + YO.vy, YO.espera ? 45 : mn); updateVeg(YO.foco.x + YO.vx, YO.foco.y + YO.vy, YO.espera ? 20 : mv); } else if (rig.view === 'free') { updateNear(fly.fx, fly.fy, mn); updateVeg(fly.fx, fly.fy, mv); } else { const la = clamp(S.v * 1.6, 0, 170) * S.dir; updateNear(h.cx + h.fx * la, h.cy + h.fy * la, mn); updateVeg(h.cx + h.fx * la * 2, h.cy + h.fy * la * 2, mv); }
  if (rig.view === 'place') { const pl = PLACES[placeI]; focus.set(pl.x, gz(pl.x, pl.y), -pl.y); } else if (rig.view === 'yo') focus.set(YO.foco.x, YO.foco.z, -YO.foco.y); else if (rig.view === 'free' && !dbg.free) focus.set(fly.fx, gz(fly.fx, fly.fy), -fly.fy); else focus.set(h.cx, h.cz, -h.cy); follow(focus); updateArboles(G.camera); updateEstacion();
  marca(1); for (const f of hooks) f(dt, cam, rig);
  /* el mapa de sombras se rehace un cuadro sí y otro no: es un tercio del coste de dibujar la escena dos veces y la sombra solo va un cuadro por detrás */
  G.renderer.shadowMap.autoUpdate = false; if ((sombraN = (sombraN + 1) & 1) === 0) G.renderer.shadowMap.needsUpdate = true;
  pasoTrafico(dt, focus.x, -focus.z, cam); updateCarros(G.camera); updateMegabuses(G.camera, dt); updateSemaforos(); pasoAvenidaOeste(G.camera);
  marca(0); if (pasoLienzos(dt)) return;   /* recién saltado a otro lugar: un instante más del cuadro anterior mientras se abren sus fachadas (gfx/lienzos.js) */
  marca(1); tarjetaI(); pasoOculta(focus, rig.view);   /* qué tapan los edificios y no hace falta dibujar (gfx/oculta.js) */
  const sala = rig.view === 'seat', cabina = rig.view === 'cab' && !dbg.free && CAB.on, pp = postBegin();
  if (cabina) {   /* lo mismo en la cabina: primero su cáscara en profundidad, luego el paisaje y encima el puesto de conducción */
    const r = G.renderer; updateCabina(poses[0], G.camera, G.night, TR.tun || 0, S, dt); r.autoClear = false; r.clear(); r.render(CAB.mask, CAB.cam);
  }
  if (sala) {   /* la sala tapa casi toda la pantalla: antes que el paisaje va su cáscara, solo en profundidad, para no pintar lo que quedará detrás de las paredes */
    const r = G.renderer, ic = INT.cam, mc = G.camera; ic.position.copy(mc.position); ic.quaternion.copy(mc.quaternion); if (ic.fov !== mc.fov || ic.aspect !== mc.aspect) { ic.fov = mc.fov; ic.aspect = mc.aspect; ic.updateProjectionMatrix(); }
    INT.group.matrix.copy(TR.cars[INT.car].matrix); INT.group.matrixWorldNeedsUpdate = true; INT.mgroup.matrix.copy(INT.group.matrix); INT.mgroup.matrixWorldNeedsUpdate = true;
    r.autoClear = false; r.clear(); r.render(INT.mask, ic);
  }
  G.renderer.render(G.scene, G.camera);
  if (sala) {   /* y después del paisaje, el interior del coche con su propia cámara de plano cercano corto */
    const r = G.renderer; interiorLight(G.night, TR.tun || 0); reflejoSala(r, G.night, TR.tun || 0);   /* antes, la sala en espejo para el cristal de la ventana */
    r.shadowMap.needsUpdate = true;   /* las sombras de la sala viajan con el coche: se rehacen en cada cuadro */
    r.clearDepth(); r.render(INT.scene, INT.cam); r.autoClear = true;
  }
  if (cabina) { const r = G.renderer; r.clearDepth(); r.render(CAB.scene, CAB.cam); r.autoClear = true; }
  if (pp) postEnd(G.night, G.time); tarjetaF(); marca(2);   /* resplandor y salida a pantalla (gfx/post.js) */
  if (rotulosQuietos(now)) { /* la cámara no se ha movido: los rótulos del cuadro anterior valen */ } else { octx.clearRect(0, 0, Wd, Hd); if (rig.view !== 'seat' && (rig.view === 'free' || rig.view === 'yo' || !tunAt(S.s))) drawLabels(octx, G.camera, cam, Wd, Hd, rig.view === 'aerial' || cam.z - gz(cam.x, cam.y) > 9 || (W.LC[clamp((cam.y / CELL) | 0, 0, W.ly - 1) * W.lx + clamp((cam.x / CELL) | 0, 0, W.lx - 1)] !== 2), YO.on); }
  Snd.tick(S.v, S.thr, rig.view === 'free' || rig.view === 'yo' ? clamp(1.1 - Math.hypot(cam.x - h.cx, cam.y - h.cy, cam.z - h.cz) / 450, 0, 1) : 1);   /* suelto del tren, se le oye según lo lejos que quede */
  frames++;
  if (now - fpsT > 1000) { $('#fps').textContent = Math.round(frames * 1000 / (now - fpsT)) + ' c/s'; fpsT = now; frames = 0; }
  if (now - hudT > 90) { hudT = now; const libre = rig.view === 'free' ? fly : null; updateHud(warp, libre); if (YO.on) { radarYo(cam); $('#banner').hidden = true; } else drawMaps(cam, !!libre); if (rig.view === 'cab') cabScreens(S, S.atStation ? S.atStation.n : S.next ? short(S.next.st.n) : 'Manizales', G.tod); if (rig.view === 'seat') screenText(S.atStation ? S.atStation.n : S.next ? 'Próxima: ' + short(S.next.st.n) : 'Pereira – Manizales', Math.round(Math.abs(S.v) * 3.6) + ' km/h · ' + Math.round(S.z) + ' m s. n. m.'); }
  /* si el equipo va justo baja la nitidez, y si no basta fija un ritmo parejo (fluidez.js) */
  marca(3); if (regula(now, raw) && G.sombraPx > 1024) setSombraPx(1024);
}
function goto(i, dir) { place(T.ST[i], dir || (i === T.ST.length - 1 ? -1 : 1)); S.auto = false; rig.yaw = at(S.s, P).yaw + (S.dir < 0 ? Math.PI : 0); }

async function boot() {
  initScene(cv); await initLienzos(); initPost(G.renderer); if (/[?&]brillo=0\b/.test(location.search)) setPost(false); size();   /* el brillo va siempre; sin él, solo para comparar */
  /* si el navegador pierde el contexto gráfico (memoria de vídeo agotada, cambio de tarjeta) se deja que lo recupere en vez de quedarse en negro */
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; flash('Se perdió el contexto gráfico; recuperando…'); }); cv.addEventListener('webglcontextrestored', () => { G.envAt = -99; size(); last = performance.now(); ready = true; }); new ResizeObserver(size).observe(cv);
  await loadWorld(m => say(m, .15), () => { padCalle19(); padPlazaBolivar(); pideBolivar(); padGloMakro(); initTrack(); initGrade(); padLosAlpes(); padLaJulita(); padPinamar(); padPasadena(); padVictoria(); padGlorieta(); padGloPostobon(); padFoso(); padPopa(); padUTP(); padAvMilan(); padTerrazasMilan(); padComercios(); padUnico(); padCoomnes(); padMovich(); padPereiraPlaza(); padComfamiliar(); padNovacentro(); padEstacionCentral(); padNudo(); padCatedralMzl(); padLucy(); padSanJudas(); padMosquera(); padLibertad(); padCarrera10(); padCarrera4(); padDiario(); padMuseoArte(); padSalesiano(); padHiper(); padAreandina(); padMakro(); padFedexDollar(); padParadise(); padTutaina(); padLaBadea(); padValher(); padPlazaSol(); padSantaMaria(); padReservas(); padSantaBarbara(); padAvMilanFin(); padCanceles(); padLago(); padPradera(); padLagoPradera(); padStaMonica(); padHospitalSM(); padAbb(); padSanJorge(); padCamDosq(); padMolivento(); padUnad(); padT21(); padSBO(); padROM(); padCastellana(); padColmenares(); padAraucarias(); padPuenteVibora(); padSitios2(); padSuperInter(); padLa14(); padCalle14(); padTerminal(); padViaArmenia(); padBosque(); padParqueJulia(); padBrisas(); padJuanB(); padClinicas(); padPinares(); padCarulla(); padAvenida30(); padAvenidaOeste(); padAmericas(); padElJardin(); padCarrera9L(); padPalacio(); padParqueCafe(); padClubComercio(); padBianco(); padSanJose(); }, prepRios); planCrossings();
  await say('Modelando el relieve', .3); await buildTerrain(say); prepMatecana(); sueloParqueCafe(); prepEstadio(); prepLobo(); prepEntradaAero(); prepElFerro(); prepCerritos(); prepConsota(); prepUnilibre(); padAutonoma(); prepAutonoma(); prepCardal(); prepLaFlorida(); prepPiscinas(); prepAvEstadio(); prepExpofuturo(); sueloAmericas(); prepUCP();   /* al final: su malla fina parte del relieve ya retocado por los demás */
  { const tr = G.scene.getObjectByName('terreno'); if (tr) tr.traverse(o => { if (o.isMesh) o.renderOrder = -8; }); }   /* el relieve se pinta antes que nada: las trincheras de los pasos deprimidos se abren sobre él */
  await say('Tendiendo la vía', .56); buildTrack();
  prepLandmarks(); prepSitios(); prepSitios2(); prepMegacable(); prepMegabus(); prepOlaya(); prepAvenida(); prepVictoria(); prepEncuentro(); prepCentroVictoria(); prepExito(); prepEgoya(); prepPuentesFerro(); prepBarranquero(); prepGlorieta(); prepPopa(); prepPaz(); prepCarrera8(); prepCarrera9(); prepUTP(); prepMilan(); prepComercios(); prepUnico(); prepCoomnes(); prepAvMilan(); prepSantaMaria(); prepSantaBarbara(); prepReservas(); prepTerrazasMilan(); prepSalesiano(); prepMakro(); prepFedexDollar(); prepGloMakro(); prepParadise(); prepLaBadea(); prepHiper(); prepAreandina(); prepValher(); prepPlazaSol(); prepPostobon(); prepArboleda(); prepCircunvalar(); prepTutaina(); prepJuanB(); prepClinicas(); prepLaJulita(); prepPinamar(); prepPasadena(); prepRebeca(); prepKos(); prepVigilante(); prepMovich(); prepEstacionCentral(); prepCasinoRio(); prepInvico(); prepTripoli(); prepComfamiliar(); prepPereiraPlaza(); prepNovacentro(); prepEnergia(); prepDiario(); prepMuseoArte(); prepLucy(); prepCarrera10(); prepC78(); prepCarrera9L(); prepSanJudas(); prepMosquera(); prepLibertad(); prepNudo(); prepCatedralMzl(); prepBosque(); prepCanceles(); prepLago(); prepPradera(); prepLagoPradera(); prepStaMonica(); prepHospitalSM(); prepAbb(); prepSanJorge(); prepPlazaBolivar(); prepPlazaEscaleras(); prepCarrera4(); prepLucerna(); prepCalle19(); prepCamDosq(); prepMolivento(); prepUnad(); prepT21(); prepSBO(); prepROM(); prepColmenares(); prepAraucarias(); prepPuenteVibora(); prepSuperInter(); prepLa14(); prepCalle14(); prepPinares(); prepCarulla(); prepTerminal(); prepViaArmenia(); prepGloPostobon(); prepParqueJulia(); prepLosAlpes(); prepCircunfrentes(); prepPatateria(); prepSanJose(); prepZelva(); prepAvenida30(); prepAvenidaOeste(); prepPalacio(); prepAmericas(); prepSantaHelena(); prepElJardin(); prepCastellana(); prepParqueCafe(); prepClubComercio(); prepBianco(); prepCalle17(); await buildCity(say);
  ordenaArboles();   /* con todas las calles ya en su sitio: ningún árbol del mapa en la calzada ni dentro de una casa */
  /* cada lugar se levanta por separado: si uno falla se anota en la consola y el resto del mapa carga igual; entre uno y otro se cede el turno
     al navegador cada 40 ms para que la barra avance y la pestaña no se quede «sin responder» */
  W.despejados = despejaCalzada(); { const L = [buildRios, initNear, initVeg, initProps, initCarros, buildLandmarks, buildCatedral, buildGobernacion, buildOlaya, buildFerroviejo, buildEstacion, buildAvenida, buildVictoria, buildEncuentro, buildCentroVictoria, buildExito, buildEgoya, buildPuentesFerro, buildBarranquero, buildGlorieta, buildFoso, buildPopa, buildTalud6a, buildIsletas, buildPaz, buildCarrera8, buildCarrera9, buildCarrera10, buildC78, buildUTP, buildMilan, buildComercios, buildUnico, buildCoomnes, buildAvMilan, buildSantaMaria, buildSantaBarbara, buildReservas, buildTerrazasMilan, buildSalesiano, buildMakro, buildFedexDollar, buildGloMakro, buildParadise, buildLaBadea, buildHiper, buildAreandina, buildValher, buildPlazaSol, buildPostobon, buildArboleda, buildCircunvalar, buildTutaina, buildJuanB, buildClinicas, buildLaJulita, buildPinamar, buildPasadena, buildRebeca, buildKos, buildVigilante, buildMovich, buildCasinoRio, buildInvico, buildTripoli, buildComfamiliar, buildPereiraPlaza, buildNovacentro, buildEstacionCentral, buildEnergia, buildDiario, buildMuseoArte, buildLucy, buildSanJudas, buildMosquera, buildLibertad, buildNudo, buildMatecana, buildEstadio, buildLobo, buildEntradaAero, buildElFerro, buildAvEstadio, buildCerritos, buildConsota, buildExpofuturo, buildUnilibre, buildAutonoma, buildUCP, buildCanceles, buildCardal, buildSitios, buildSitios2, buildLaFlorida, buildMirador, buildLago, buildPradera, buildLagoPradera, buildStaMonica, buildHospitalSM, buildAbb, buildSanJorge, buildPlazaBolivar, buildPlazaEscaleras, buildBolivar, buildCalle19, buildLucerna, buildCarrera4, buildCarrera9L, buildCamDosq, buildMolivento, buildUnad, buildT21, buildSBO, buildRomelia, buildSuperInter, buildColmenares, buildPuenteVibora, buildCalle14, buildPinares, buildCarulla, buildGloPostobon, buildTerminal, buildViaArmenia, buildLa14, buildCatedralMzl, buildBosque, buildAraucarias, buildParqueJulia, buildLosAlpes, buildCircunfrentes, buildPatateria, buildSanJose, buildZelva, buildAvenida30, buildAvenidaOeste, buildPalacio, buildAmericas, buildCalle17, buildSantaHelena, buildElJardin, buildCastellana, buildParqueCafe, buildClubComercio, buildBianco, buildMegacable, buildMegabus, function combia() { buildCombia(tiendeVias, levantaCasas, Obra); }, buildArboles, buildSemaforos]; let t0 = performance.now(), k = 0; for (const f of L) { try { f(); } catch (e) { console.error('No se pudo construir ' + f.name + ':', e); } k++; if (performance.now() - t0 > 40) { await recogeLienzos(); await say('Levantando la ciudad', .62 + .16 * k / L.length); t0 = performance.now(); } } await recogeLienzos(); }
  if (LIEN.on) await pintaAvenidaOeste(() => new Promise(r => setTimeout(r)), recogeLienzos);
  await say('Sacando el tren de cocheras', .8); buildTrain(); buildInterior(); buildCabina();
  for (const m of mods) { await say(m.msg, m.p); await m.init({ onFrame, cam, rig }); }
  place(T.ST[0], 1); step(0, {}); updatePoses(); rig.yaw = at(S.s, P).yaw; applyTime(0); initMaps();
  { let left = 1, n0 = 0; const t0 = performance.now(); while (left > 0 && performance.now() - t0 < 20000) { left = updateNear(poses[0].cx, poses[0].cy, 50) + updateVeg(poses[0].cx, poses[0].cy, 50); n0 = Math.max(n0, left); await say('Detallando las casas del barrio', .86 + .12 * (1 - left / (n0 || 1))); } }
  cullAdd(TRK.group, () => 6000); if (CATP.group) cullAdd(CATP.group, o => o.userData.lejos); if (SJOSE.group) cullAdd(SJOSE.group, o => o.userData.lejos); if (COMB.group) { cullAdd(COMB.casasG, o => o.userData.lejos || 4200); cullAdd(COMB.group, o => o.userData.lejos || (o.name === 'monte-lejos' ? 11000 : 0)); } if (TERM.group) cullAdd(TERM.group, o => o.userData.lejos || 3000); if (MAT.group) cullAdd(MAT.group, o => (o.userData.lejos === undefined ? 3000 : o.userData.lejos)); if (EST.group) cullAdd(EST.group, o => (o.userData.lejos === undefined ? 3000 : o.userData.lejos)); if (FERRO.group) cullAdd(FERRO.group, o => (o.userData.lejos === undefined ? 3000 : o.userData.lejos)); if (CDL.group) cullAdd(CDL.group, o => (o.userData.lejos === undefined ? 3000 : o.userData.lejos)); if (AUT.group) cullAdd(AUT.group, o => o.userData.lejos || 3000); if (CONS.group) cullAdd(CONS.group, o => (o.userData.lejos === undefined ? 3000 : o.userData.lejos)); if (CER.group) cullAdd(CER.group, o => (o.userData.lejos === undefined ? 3000 : o.userData.lejos)); if (CAN.group) cullAdd(CAN.group, o => (o.userData.lejos === undefined ? 3000 : o.userData.lejos)); if (LAGO.group) cullAdd(LAGO.group, o => (o.userData.lejos === undefined ? 3000 : o.userData.lejos)); if (VALH.group) cullAdd(VALH.group, o => (o.userData.lejos === undefined ? 3000 : o.userData.lejos)); if (LPRA.group) cullAdd(LPRA.group, o => (o.userData.lejos === undefined ? 3000 : o.userData.lejos)); for (const X of [ZEL, SIT2, FLO, MIRA, PALJ, HIPER, FEDO, PPLA, NOVA, ECEN, PARA, TUTA, BADEA, UNI, MUSA, AREA, LOBO, EXPO, ENT, PRAD, STAM, HOSM, ABB, ARAU, SJOR, PBOL, PESC, BDES, CAMD, MOLI, UNAD, T21, PVIB, SBO, ROM, VARM, GPOS, GMAK, SINT, JUAN, CLI, PINA, CARU, LJU, REBE, KOS, VIGI, L14, ...C19.tramos, ...C4.tramos, ...C9L.tramos, ...C78.tramos.map(t => t.C), COLM, SBAR, BOSQ, JULI, ALPES, LUC, BIAN, PAT, A30, ...TRECHOS.map(t => t.A3O), AME, SHEL, RESM, CLUB, JARD, CAST, AVE, UCP, PCAF, SEM]) if (X.group) cullAdd(X.group, o => (o.userData.lejos === undefined ? 3000 : o.userData.lejos)); if (CMZ.group) cullAdd(CMZ.group, o => (o.userData.lejos === undefined ? 3000 : o.userData.lejos)); if (DIA.group) cullAdd(DIA.group, o => (o.geometry.boundingSphere && o.geometry.boundingSphere.radius < 25 ? 1500 : 9000)); cullAdd(CITY.group, o => (o.material.vertexColors ? 13000 : o.renderOrder === 1 ? 9000 : o.renderOrder === 0 ? 6000 : 4500)); cullAdd(PROPS.group, o => (o.geometry.boundingSphere && o.geometry.boundingSphere.radius > 600 ? 0 : 1800));
  /* los lugares hechos a mano que no tenían tope: de lejos (3 km, o 30 veces su radio si son grandes) dejan de dibujarse. Sus parches de relieve (keep) se quedan */
  { const ya = new Set(CULL.map(e => e.o)), LUG = new Set(['pasadena', 'puente-barranquero', 'circunfrentes', 'gobernacion', 'parque-olaya', 'estacion-ferrocarril', 'estacion-sncf', 'avenida-30-agosto', 'ciudad-victoria', 'calle-encuentro', 'cc-victoria', 'exito', 'parque-egoya', 'glorieta', 'popa', 'costados-carrera-6a', 'isletas-glorieta-carrera-6a', 'parque-de-la-paz', 'carrera-8', 'carrera-9', 'carrera-10', 'utp', 'milan', 'comercios', 'unico', 'coomnes', 'avmilan', 'santa-maria-milan', 'terrazas-de-milan', 'salesiano', 'makro', 'plazasol', 'postobon', 'arboleda', 'circunvalar', 'movich', 'casino-rio', 'invico', 'comfamiliar', 'pinamar', 'energia', 'lucytejada', 'libertad', 'nudo', 'calle14']);
    for (const ch of G.scene.children) if (LUG.has(ch.name)) cullAdd(ch, o => { if (ya.has(o) || o.userData.keep || o.renderOrder < 0 || o.isInstancedMesh) return 0; const bs = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); return o.userData.lejos === undefined ? Math.max(3000, bs.radius * 30) : o.userData.lejos; }); }
  /* lo que no se mueve no se recorre en cada fotograma: miles de piezas fijas menos que revisar */
  for (const n of ['terreno', 'cordillera', 'via', 'ciudad', 'hitos', 'estacion-ferrocarril', 'megacable', 'megabus', 'cerca', 'vegetacion']) { const o = G.scene.getObjectByName(n); if (o) { o.updateMatrixWorld(true); o.matrixWorldAutoUpdate = false; } }
  await recogeLienzos(); await say('Preparando los materiales', .99); camera(0); preparaCol(YO.x, YO.y, 60); await calienta();
  prepFluidez(size); prepRitmo(() => { reinicia(); size(); }); preparaOculta(); bind(); await say('Listo', 1); ready = true; last = performance.now(); G.reloj = false; const h0 = G.tod; entrada().finally(() => { if (G.tod === h0) G.reloj = true; });   /* el reloj del día espera a que se quite el letrero de carga: el vuelo empieza a las 6 en punto */   /* se empieza a pie en el Parque Olaya: el letrero se quita al empezar el vuelo de entrada */
  try { cv.focus({ preventScroll: true }); } catch (_) { /* no pasa nada */ } hint();
}
/* módulos gráficos opcionales (ciudad, calles, vegetación): se registran aquí conforme existen */
const mods = [];
export const use = (msg, p, init) => mods.push({ msg, p, init });

let hint = () => {}, flash = () => {};
function bind() {
  const GAME = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyZ', 'KeyX', 'KeyC', 'KeyR', 'KeyB', 'KeyP', 'KeyT', 'KeyH', 'KeyL', 'KeyF', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'KeyV', 'KeyG', 'KeyU', 'ShiftLeft', 'ShiftRight', 'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract']);
  let ft = 0; const seePlace = i => { const pl = PLACES[i]; placeI = i + 1; if (pl.ya) pl.ya(); if (pl.mira !== undefined) { if (rig.view !== 'free') setView('free'); fly.yaw = pl.mira * RAD; } flyTo(pl.x, pl.y, pl.d * .75, pl.h + pl.d * .28); flash(pl.n); }; flash = m => { const f = $('#flash'); f.textContent = m; f.hidden = false; clearTimeout(ft); ft = setTimeout(() => { f.hidden = true; }, m.length > 60 ? 6500 : 2600); };
  const doReverse = () => { if (reverse()) { S.auto = false; rig.yaw += Math.PI; } else flash('Detén el tren para invertir la marcha'); };
  const toggleAuto = () => { S.auto = !S.auto; S.wait = 0; };
  const toggleHelp = () => { const h = $('#help'); h.hidden = !h.hidden; };
  /* las teclas del tren, solo a bordo. De pasajero en Mundo Libre conducen únicamente sin piloto automático */
  const teclaTren = c => {
    if (c === 'KeyC') camaraTren(TREN[(TREN.indexOf(rig.view) + 1) % TREN.length]); else if (c.startsWith('Digit')) camaraTren(TREN[+c.slice(5) - 1]);
    else if (c === 'KeyP') toggleAuto(); else if (c === 'KeyT') setWarp(warp % 4 + 1); else if (c === 'KeyB') Snd.horn(); else if (c === 'KeyR') { if (!YO.on || !S.auto) doReverse(); }
    else return false; return true;
  };
  cv.addEventListener('keydown', e => {
    if (e.code === 'Escape') { cv.blur(); return; }
    if (!GAME.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (e.repeat || saltaEntrada()) return; keys.add(e.code);
    if (enTren() && teclaTren(e.code)) return;
    if (YO.on ? teclaYo(e.code) : e.code === 'KeyU' && (setView('yo'), true)) return;
    if (e.code === 'KeyV') { if (rig.view !== 'free') setView('free'); }
    else if (e.code === 'KeyG') { if (rig.view === 'free') { fly.pie = !fly.pie; flash(fly.pie ? 'A pie' : 'Volando'); } }
    else if (e.code === 'KeyL') seePlace(placeI % PLACES.length); else if (e.code === 'KeyH') toggleHelp();
  });
  cv.addEventListener('keyup', e => keys.delete(e.code));
  let drag = null; hint = () => { $('#focusHint').hidden = document.activeElement === cv && document.hasFocus(); };
  cv.addEventListener('blur', () => { keys.clear(); hint(); }); cv.addEventListener('focus', hint); window.addEventListener('blur', () => { keys.clear(); hint(); }); window.addEventListener('focus', hint);
  $('#focusHint').onclick = () => cv.focus({ preventScroll: true });
  /* en Mundo Libre el primer clic captura el ratón y los demás pegan o lanzan. Donde el navegador no deja capturarlo, vale el clic que no arrastra */
  let sinCaptura = !cv.requestPointerLock, clic = null; document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) sinCaptura = false; }); cv.addEventListener('contextmenu', e => { if (YO.on) e.preventDefault(); });
  cv.addEventListener('pointerup', e => { if (clic && sinCaptura && rig.view === 'yo' && performance.now() - clic.t < 400 && Math.hypot(e.clientX - clic.x, e.clientY - clic.y) < 6) clicYo(e.button === 2); clic = null; });
  cv.addEventListener('pointerdown', e => { cv.focus({ preventScroll: true }); if (saltaEntrada()) return; if (YO.on && rig.view === 'yo' && e.pointerType === 'mouse' && (e.button === 0 || e.button === 2)) { if (document.pointerLockElement === cv) { clicYo(e.button === 2); return; } clic = { x: e.clientX, y: e.clientY, t: performance.now() }; } if (YO.on && rig.view === 'yo' && e.pointerType === 'mouse' && !document.pointerLockElement && cv.requestPointerLock) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { sinCaptura = true; }); } catch (_) { sinCaptura = true; /* sin captura del ratón: se mira arrastrando */ } } drag = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* sin captura */ } });
  cv.addEventListener('pointermove', e => { if (document.pointerLockElement === cv) { if (rig.view === 'yo') giraYo(e.movementX, e.movementY); else { rig.az += e.movementX * .12; rig.el = clamp(rig.el - e.movementY * .1, -40, 80); } return; } if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (rig.view === 'yo') giraYo(dx * 1.6, dy * 1.4); else if (rig.view === 'free') { fly.yaw -= dx * .0038; fly.pitch = clamp(fly.pitch + dy * .0034, -1.5, 1.2); } else { rig.az -= dx * .32; rig.el = clamp(rig.el + dy * .25, -40, 80); } });
  cv.addEventListener('pointerup', () => { drag = null; }); cv.addEventListener('pointercancel', () => { drag = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); if (rig.view === 'free') fly.push = clamp(fly.push - e.deltaY * .012, -4, 4); else rig.zoom = clamp(rig.zoom * Math.exp(e.deltaY * .0012), .25, 6); }, { passive: false });   /* en modo libre la rueda empuja la cámara hacia donde mira */
  $('#mini').addEventListener('click', e => { if (YO.on) return; const q = miniClick(e); flyTo(q[0], q[1], 260, 210); flash('Modo libre'); cv.focus({ preventScroll: true }); });   /* un toque en el mapa: la cámara libre salta allí */
  $$('#views button').forEach(b => { b.onclick = () => { camaraTren(b.dataset.v); cv.focus({ preventScroll: true }); }; });
  $('#btnYo').onclick = () => { if (!YO.on) setView('yo'); cv.focus({ preventScroll: true }); };
  $('#btnLibre').onclick = () => { if (YO.on) saleLibre(); else if (rig.view !== 'free') setView('free'); cv.focus({ preventScroll: true }); };
  /* al salir de Mundo Libre la cámara queda suelta donde uno esté */
  const saleLibre = () => { setView('free'); fly.z += 2; };
  preparaYo({ rig, keys, tecla: c => (enTren() && teclaTren(c)) || teclaYo(c), setWarp, warp: () => warp, flash: m => flash(m), vista: vistaYo, sale: saleLibre, camara: () => (rig.view === 'free' || rig.view === 'place' ? { x: cam.x, y: cam.y, h: cam.yaw } : null), foco: () => cv.focus({ preventScroll: true }) });
  botones(rig.view);
  $$('#warp button').forEach(b => { b.onclick = () => { setWarp(+b.dataset.w); cv.focus({ preventScroll: true }); }; });
  $('#btnRev').onclick = doReverse; $('#btnHorn').onclick = () => Snd.horn(); $('#btnAuto').onclick = toggleAuto;
  $('#btnSnd').onclick = () => { const on = Snd.toggle(); $('#btnSnd').setAttribute('aria-pressed', on); $('#btnSnd span').textContent = on ? 'Sonido sí' : 'Sonido no'; };
  T.ST.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = short(s.n); b.onclick = () => { if (enTren()) goto(i); else { flyTo(T.X[s.i], T.Y[s.i], 110, 38); flash(s.n); } cv.focus({ preventScroll: true }); }; $('#jump').appendChild(b); });
  /* fila «Ver»: los lugares */
  { for (const l of M.labels) if (l[3] === 2 && /^(Viaducto (Lucas|Dom)|Puente (Helicoidal|Jorge|Olivares|San Eugenio))/.test(l[0])) PLACES.push({ n: l[0], x: l[1], y: l[2], h: 10, d: 260 });
    for (const mo of M.mon || []) if (mo[0] && !/Bol[ií]var/.test(mo[0])) PLACES.push({ n: mo[0], x: mo[1], y: mo[2], h: 4, d: 20 });
    const row = document.createElement('div'); row.className = 'row'; row.id = 'places'; row.innerHTML = '<span class="lab">Ver</span>'; $('#jump').after(row);
    PLACES.forEach((pl, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = pl.n.replace(/ del Ferrocarril| de Risaralda| de Nuestra Señora de la Pobreza| César Gaviria Trujillo| · Olaya Herrera/, ''); b.title = pl.n; b.onclick = () => { seePlace(i); cv.focus({ preventScroll: true }); }; b.onpointerenter = () => preveLienzos(pl.x, pl.y, gz(pl.x, pl.y) + pl.h); row.appendChild(b); }); }
  const hold = (id, key) => { const b = $(id), dn = e => { e.preventDefault(); touch[key] = true; b.classList.add('on'); }, upF = () => { touch[key] = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', upF); b.addEventListener('pointerleave', upF); b.addEventListener('pointercancel', upF); };
  hold('#tThr', 'thr'); hold('#tBrk', 'brk');
  $('#prof').addEventListener('pointerdown', e => { const f = profClick(e); S.s = clamp(f * T.len, S.dir > 0 ? LEN + 1 : 1, S.dir > 0 ? T.len - 1 : T.len - LEN - 1); S.v = 0; S.wait = 0; rig.yaw = at(S.s, P).yaw + (S.dir < 0 ? Math.PI : 0); });
}
/* para pruebas y depuración desde la consola. TGV.time(20) para el reloj del día a las 20:00; TGV.time() lo echa a andar otra vez */
/* lo pequeño no se dibuja de lejos: calles a más de 4,5 km, vía a más de 6, señales a más de 1,8… */
const CULL = [];
function cullAdd(root, maxOf) { const walk = o => { if (o.userData.cull) { CULL.push({ o, c: new THREE.Vector3(o.userData.cull.x, o.userData.cull.y, o.userData.cull.z), r: 30, max: o.userData.cull.max }); return; }
    if ((o.isMesh || o.isLineSegments || o.isPoints) && o.frustumCulled) { const max = maxOf(o); if (max) { const bs = o.isInstancedMesh ? (o.boundingSphere || (o.computeBoundingSphere(), o.boundingSphere)) : (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)); o.updateMatrixWorld(); CULL.push({ o, c: bs.center.clone().applyMatrix4(o.matrixWorld), r: bs.radius, max }); } }
    for (const ch of o.children) walk(ch); }; walk(root); }
/* una octava parte en cada cuadro */
let cullN = 0; function cullRun() { const p = G.camera.position; cullN = (cullN + 1) & 7; for (let k = cullN; k < CULL.length; k += 8) { const e = CULL[k]; const v = e.c.distanceTo(p) - e.r < e.max; if (e.o.visible !== v) e.o.visible = v; } }
const dbg = { free: null };
window.TGV = { SMAR, SBAR, TEMI, ROM, CAST, FLU, BIAN, CAL, CATP, SJOSE, C17, ECEN, FRE, BARR, CLUB, ZEL, CLI, FVI, PINM, PASA, SIT2, FLO, MIRA, M2, WIL, AVES, OCU, RIT, INV, TRIPO, CLIN, LIEN, SHEL, BDES, PALJ, CDL, MUSA, C78, UNI, MB, MBUS, TRA, SEM, COMB, A30, A3O, AME, CARROS, YO, POST, FERRO, LOBO, AVE, EXPO, UCP, dbg, fly, flyTo, PLACES, place: i => { placeI = i; if (PLACES[i].ya) PLACES[i].ya(); setView('place'); }, G, S, T, W, rig, cam, goto, NEAR, CITY, VEG, ARB, RIO, RIOS, CAB, INT, GLO, FOSO, POPA, PAZ, C8, C9, C19, C4, C9L, C10, CAMPUS, MIL, CCS, COO, AVM, SAL, MAK, FEDO, PARA, TUTA, BADEA, HIPER, AREA, VALH, LPRA, PSO, POSTO, GPOS, ARBO, CIRC, MOV, CRIO, ENE, DIA, LUCY, SJUD, MOSQ, LIBE, NUDO, MAT, EST, ENT, CER, CONS, AUT, CAN, LAGO, PRAD, STAM, HOSM, ABB, CMZ, ARAU, C14, SJOR, PBOL, CAMD, MOLI, UNAD, T21, PVIB, SBO, VARM, SINT, JUAN, PINA, CARU, LJU, REBE, KOS, VIGI, BOSQ, PCAF, COLM, TERM, L14, JULI, ALPES, setView, at, get ready() { return ready; }, time: t => { G.reloj = t === undefined; if (!G.reloj) G.tod = t; }, warp: n => { warp = n; } };
requestAnimationFrame(frame);
boot().catch(e => { fatal('No se pudo arrancar: ' + (e && e.message || e)); console.error(e); });
