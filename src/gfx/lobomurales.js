/* Los murales de la calle del Lobo (lobo.js), pintados con el pincel de pintadas.js. Son dibujos propios hechos mirando las fotos de Street View
   (abril de 2024), no copias: los dos lobos con el escudo en llamas, la esquina de «La Previa» y el muro rojo de la calle 85. Los hinchas son
   personajes de caricatura; ninguno retrata a una persona real. Cada función pinta el rectángulo (x, y, w, h), en metros. */
const TAU = 6.2832, VT = '#7d2320', AM = '#f2bd2c', NE = '#141216', NA = '#ee9a26', RJ = '#c22a22';
const blob = (d, cx, cy, rx, ry, f, col, n) => { const P = []; n = n || 30; for (let k = 0; k < n; k++) { const a = k / n * TAU, r = f ? f(a, k) : 1; P.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); } d.poly(P, col); };
const cinta = (d, p, col, n) => { const A = [], B = []; n = n || 18; for (let k = 0; k <= n; k++) { const t = k / n, a = p(t), b = p(Math.min(1, t + .02)), c = p(Math.max(0, t - .02)), dx = b[0] - c[0], dy = b[1] - c[1], l = Math.hypot(dx, dy) || 1; A.push([a[0] - dy / l * a[2], a[1] + dx / l * a[2]]); B.push([a[0] + dy / l * a[2], a[1] - dx / l * a[2]]); } d.poly(A.concat(B.reverse()), col); };
/* línea quebrada de grueso g */
const raya = (d, P, g, col) => { for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1]; cinta(d, t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, g / 2], col, 1); d.el(a[0], a[1], g / 2, g / 2, col); d.el(b[0], b[1], g / 2, g / 2, col); } };
/* mechones de pelo o de llama: m trazos que salen de la línea a–b hacia (ux, uy) */
const mechas = (d, a, b, ux, uy, l, g, m, cols) => { for (let k = 0; k < m; k++) { const t = d.R(), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, q = l * (.55 + d.R() * .7), c = (d.R() - .5) * .5; cinta(d, s => [x + ux * q * s - uy * c * q * s * s, y + uy * q * s + ux * c * q * s * s, g * (1 - s)], cols[(d.R() * cols.length) | 0], 6); } };
const llamas = (d, x, y, w, h, m, cols) => { for (let k = 0; k < m; k++) { const px = x + d.R() * w, q = h * (.35 + d.R() * .65), c = (d.R() - .5) * .5, f = d.R() * 6, g = w * .012 + d.R() * .05; cinta(d, s => [px + c * q * s + Math.sin(s * 5 + f) * .06, y + q * s, g * (1 - s) + .008], cols[(d.R() * cols.length) | 0], 9); } };

/* cabeza de lobo de caricatura, de perfil. m = 1 mira a la derecha, −1 a la izquierda; r: radio */
function loboCabeza(d, cx, cy, r, m) {
  const X = u => cx + u * r * m, Y = v => cy + v * r, P = (L, c) => d.poly(L.map(q => [X(q[0]), Y(q[1])]), c), pa = '#3b2418', cl = '#c9a27a';
  P([[-.72, .4], [-.62, 1.35], [-.12, .72]], pa); P([[.02, .68], [.32, 1.3], [.5, .55]], pa); P([[-.58, .55], [-.56, 1.1], [-.27, .72]], '#8a5a48'); P([[.14, .68], [.3, 1.08], [.4, .6]], '#8a5a48');
  blob(d, X(-.1), Y(.1), r * .82, r * .74, (a, k) => 1 + (k & 1 ? .1 : -.03), pa, 26);
  /* hocico abierto */
  P([[.1, .28], [1.12, .34], [1.36, .16], [1.24, -.04], [.45, -.14], [.05, -.1]], cl); P([[.0, -.14], [.4, -.18], [.92, -.52], [.78, -.8], [.3, -.72], [-.12, -.42]], cl); P([[.24, -.12], [1.12, -.06], [.84, -.5], [.34, -.56]], '#3a0c0e');
  for (let k = 0; k < 5; k++) { const u = .42 + k * .155; P([[u, -.1], [u + .11, -.09], [u + .06, -.3 + (k === 4 ? -.06 : 0)]], '#f6f1e4'); } for (let k = 0; k < 4; k++) { const u = .4 + k * .12; P([[u, -.55 + k * .02], [u + .09, -.54 + k * .02], [u + .05, -.38]], '#f6f1e4'); }
  cinta(d, t => [X(.4 - t * .35 + Math.sin(t * 2.6) * .1), Y(-.42 - t * .85), r * (.13 + .07 * Math.sin(t * 3.1))], '#d8362c', 12); cinta(d, t => [X(.4 - t * .33 + Math.sin(t * 2.6) * .1), Y(-.45 - t * .7), r * .018], '#8a1a18', 10);
  blob(d, X(1.28), Y(.28), r * .17, r * .14, null, NE, 14); blob(d, X(.28), Y(.48), r * .24, r * .26, null, '#f7f2dc', 16); d.el(X(.36), Y(.46), r * .09, r * .11, NE); cinta(d, t => [X(.02 + t * .56), Y(.84 - t * .22), r * .06], NE, 4);
  for (const v of [.18, .1, .24]) d.el(X(.86 + v), Y(.1 + v * .3), r * .02, r * .02, '#5a3a28');
}
export const MURAL = {
  /* dos lobos de melena blanca a los lados del escudo, con nube roja encima y llamas al pie */
  lobos(d, x, y, w, h) {
    const X = u => x + u * w, Y = v => y + v * h;
    for (const [u, v, r] of [[.17, .86, .12], [.27, .92, .13], [.4, .95, .13], [.52, .93, .13], [.63, .9, .12], [.73, .87, .11]]) { blob(d, X(u), Y(v - .06), w * r, h * r * 1.05, (a, k) => 1 + .05 * Math.sin(k * 2.1), '#b9302a', 24); raya(d, [0, 1, 2, 3, 4, 5].map(k => { const a = .4 + k * .45; return [X(u) + Math.cos(a) * w * r * .8, Y(v - .06) + Math.sin(a) * h * r * .8]; }), .025, '#d8574a'); }
    d.poly([[X(.2), Y(0)], [X(.94), Y(0)], [X(.95), Y(.8)], [X(.3), Y(.86)]], '#a32a20'); d.poly([[X(.2), Y(0)], [X(.94), Y(0)], [X(.92), Y(.42)], [X(.7), Y(.2)], [X(.45), Y(.16)]], '#c8621e');
    llamas(d, X(.2), Y(0), w * .74, h * .5, 90, ['#f2b62a', '#e88a1e', '#f7d65a', '#c8481c']); llamas(d, X(.74), Y(0), w * .2, h * .8, 46, ['#f2b62a', '#e8901e', '#f7d65a']);
    /* melenas y cuerpos */
    d.poly([[X(.0), Y(.2)], [X(.03), Y(.6)], [X(.1), Y(.86)], [X(.24), Y(.97)], [X(.34), Y(.9)], [X(.36), Y(.7)], [X(.24), Y(.35)], [X(.16), Y(0)], [X(.08), Y(.02)]], '#c9ccd2'); mechas(d, [X(.02), Y(.5)], [X(.14), Y(.04)], -.55, -.8, h * .13, .05, 40, ['#f3f3f2', '#b8bcc6', '#e2e4ea']); mechas(d, [X(.04), Y(.62)], [X(.3), Y(.94)], -.7, .55, h * .1, .05, 40, ['#f5f5f3', '#c2c6d0', '#e4e6ec']);
    d.poly([[X(.13), Y(.72)], [X(.3), Y(.8)], [X(.36), Y(.62)], [X(.34), Y(.42)], [X(.24), Y(.16)], [X(.2), Y(.2)], [X(.14), Y(.45)]], '#17151a'); mechas(d, [X(.16), Y(.5)], [X(.24), Y(.2)], -.2, -.95, h * .13, .05, 24, ['#17151a', '#2a262e']);
    d.poly([[X(.8), Y(.97)], [X(.93), Y(.93)], [X(1), Y(.72)], [X(.99), Y(.42)], [X(.94), Y(.24)], [X(.9), Y(.5)], [X(.9), Y(.8)], [X(.76), Y(.88)]], '#cfd2da'); mechas(d, [X(.95), Y(.86)], [X(.97), Y(.35)], .6, -.75, h * .09, .045, 44, ['#f5f5f3', '#c2c6d0', '#e4e6ec']); mechas(d, [X(.74), Y(.88)], [X(.92), Y(.94)], .15, .95, h * .07, .04, 26, ['#f5f5f3', '#d4d8e0']);
    d.poly([[X(.8), Y(.8)], [X(.93), Y(.8)], [X(.93), Y(.5)], [X(.84), Y(.46)]], '#17151a'); mechas(d, [X(.82), Y(.52)], [X(.93), Y(.54)], -.25, -.95, h * .16, .05, 26, ['#17151a', '#2c2620']);
    loboCabeza(d, X(.33), Y(.72), h * .125, 1); loboCabeza(d, X(.87), Y(.8), h * .115, -1);
    /* escudo partido en diagonal, con la D y la P, y la O suelta encima */
    const e0 = .475, e1 = .725, S = [[e0, .7], [e1, .7], [e1, .2], [(e0 + e1) / 2 + .05, .17], [(e0 + e1) / 2, .13], [(e0 + e1) / 2 - .05, .17], [e0, .2]], q = S.map(p => [X(p[0]), Y(p[1])]);
    d.poly(q, VT); d.poly([[X(e1), Y(.7)], [X(e1), Y(.2)], [X(.65), Y(.17)], [X(.6), Y(.13)], [X(.55), Y(.17)], [X(e0), Y(.2)]], AM); for (let k = 0; k < 16; k++) { const t = d.R(); raya(d, [[X(e0 + .02 + t * .22), Y(.2 + d.R() * t * .4)], [X(e0 + .05 + t * .2), Y(.22 + t * .42)]], .012, 'rgba(200,120,20,.5)'); }
    raya(d, q.concat([q[0]]), .075, NE); d.t('D', X(.54), Y(.57), h * .14, '#ece8e2', { ff: 'Arial, sans-serif' }); d.t('D', X(.54), Y(.57), h * .1, VT); d.t('P', X(.665), Y(.4), h * .17, '#b0281e'); { const P = []; for (let k = 0; k <= 16; k++) P.push([X(.605) + Math.cos(k / 16 * TAU) * h * .075, Y(.74) + Math.sin(k / 16 * TAU) * h * .075]); raya(d, P, .035, '#e4e0dc'); }
    llamas(d, X(.48), Y(0), w * .27, h * .16, 26, ['#f2b62a', '#e88a1e', '#f7d65a']);
  },
  /* la persiana de La Previa */
  previa(d, x, y, w, h) {
    d.f(x, y, w, h, '#1b1012'); d.n(x, y, w, h, 16, ['rgba(160,40,30,.55)', 'rgba(220,120,40,.3)', 'rgba(20,10,12,.6)'], .04, .16);
    const lt = (s, cx, cy, hh, c) => { d.t(s, cx + .03, cy - .03, hh, '#5a0f0c', { wt: '900', ff: 'Impact, Arial Black, sans-serif' }); d.t(s, cx, cy, hh, c, { wt: '900', ff: 'Impact, Arial Black, sans-serif' }); };
    const T = 'LA PREVIA'; for (let k = 0; k < T.length; k++) lt(T[k], x + w * (.09 + k * .1025), y + h * .905, h * .115, k & 1 ? '#c8402a' : '#d8622e');
    ['L', 'S', 'P'].forEach((c, k) => lt(c, x + w * .08, y + h * (.68 - k * .2), h * .13, '#d8442c')); ['1', '9', '9', '9'].forEach((c, k) => lt(c, x + w * .925, y + h * (.74 - k * .17), h * .13, '#e0542c'));
    const cx = x + w * .5, cy = y + h * .42, r = Math.min(w * .345, h * .4); d.el(cx, cy, r * 1.05, r * 1.05, NE); d.el(cx, cy, r, r, '#f4cf2e'); d.el(cx, cy, r * .7, r * .7, NE); d.el(cx, cy, r * .665, r * .665, '#f6d63a');
    const arco = (s, a0, a1, up) => { for (let k = 0; k < s.length; k++) { const a = a0 + (a1 - a0) * (s.length > 1 ? k / (s.length - 1) : .5); d.t(s[k], cx + Math.cos(a) * r * .845, cy + Math.sin(a) * r * .845, r * .17, '#1a1214', { wt: '900', rot: up ? Math.PI / 2 - a : -Math.PI / 2 - a }); } }; arco('BORRACHOS', 2.75, .4, true); arco('SIN FRONTERAS', 3.55, 5.88, false);
    /* la mano: puño con el pulgar hacia atrás y el meñique estirado */
    const m = r * .5, M = L => L.map(p => [cx + p[0] * m, cy + p[1] * m]), mano = [[-.98, .78], [-.72, .86], [-.52, .42], [-.36, .3], [-.22, .56], [-.02, .54], [.02, .36], [.18, .52], [.36, .46], [.38, .26], [.54, .34], [.7, .2], [.68, .02], [1.06, .1], [1.24, -.02], [1.12, -.2], [.62, -.36], [.3, -.62], [-.3, -.7], [-.72, -.46], [-.86, -.02]];
    d.poly(mano.map(p => [cx + p[0] * m * 1.09, cy + p[1] * m * 1.09 - .01]), NE); d.poly(M(mano), RJ); for (const [a, b] of [[[-.22, .5], [-.2, .02]], [[.03, .42], [.06, -.04]], [[.38, .3], [.36, -.08]], [[.68, .04], [.5, -.12]]]) raya(d, M([a, b]), .035, '#5a0c0c');
    for (let q = y; q < y + h; q += .11) d.f(x, q, w, .028, 'rgba(0,0,0,.3)'); d.lit(x, y, w, h, 'rgba(255,206,140,.3)');
  },
  /* hincha gigante con sombrero rojo y bombo */
  bombo(d, x, y, w, h) {
    const X = u => x + u * w, Y = v => y + v * h; d.g(x, y, w, h, '#f0a22a', '#d8741c'); escamas(d, x, y, w, h); d.poly([[X(0), Y(0)], [X(0), Y(.7)], [X(.1), Y(.2)]], VT);
    /* brazo y baqueta */ raya(d, [[X(.3), Y(1)], [X(.36), Y(.72)]], .09, '#e4c89a'); cinta(d, t => [X(.34 + t * .26), Y(.76 - t * .16 + Math.sin(t * 3) * .05), h * .06], '#7a4a34', 10); blob(d, X(.33), Y(.78), w * .055, h * .05, null, '#8a5640', 14);
    /* torso a rayas */
    d.poly([[X(.42), Y(.64)], [X(.9), Y(.68)], [X(1), Y(.5)], [X(1), Y(0)], [X(.5), Y(0)]], '#c8301e'); for (let k = 0; k < 5; k++) d.poly([[X(.46 + k * .1), Y(.65)], [X(.51 + k * .1), Y(.655)], [X(.6 + k * .1), Y(0)], [X(.53 + k * .1), Y(0)]], '#f2b62a');
    cinta(d, t => [X(.95 - t * .5), Y(.5 - t * .12), h * .065], '#7a4a34', 8); blob(d, X(.46), Y(.38), w * .06, h * .055, null, '#8a5640', 14);
    /* cabeza */
    blob(d, X(.63), Y(.76), w * .17, h * .115, null, '#1c1416'); blob(d, X(.61), Y(.735), w * .115, h * .105, (a) => 1 + .04 * Math.sin(a * 3), '#8a5a42'); blob(d, X(.57), Y(.71), w * .045, h * .03, null, '#a8705a', 14);
    d.poly([[X(.52), Y(.685)], [X(.68), Y(.7)], [X(.66), Y(.655)], [X(.56), Y(.65)]], '#f3ecdc'); raya(d, [[X(.52), Y(.67)], [X(.67), Y(.677)]], .02, '#3a1a16'); for (const u of [.56, .65]) { d.el(X(u), Y(.755), w * .022, h * .013, '#f6f0e0'); d.el(X(u), Y(.755), w * .01, h * .011, NE); raya(d, [[X(u - .03), Y(.785)], [X(u + .03), Y(.775)]], .035, NE); }
    d.poly([[X(.4), Y(.82)], [X(.84), Y(.85)], [X(.8), Y(.8)], [X(.44), Y(.78)]], '#8a1f18'); d.poly([[X(.49), Y(.825)], [X(.52), Y(.95)], [X(.71), Y(.965)], [X(.76), Y(.845)]], RJ); d.poly([[X(.49), Y(.83)], [X(.755), Y(.85)], [X(.75), Y(.88)], [X(.5), Y(.86)]], '#f2b62a');
    /* bombo con el escudo */
    const bx = X(.33), by = Y(.25), br = Math.min(w * .29, h * .235); d.el(bx, by, br * 1.12, br * 1.12, NE); d.el(bx, by, br * 1.05, br * 1.05, '#9a9ea6'); d.el(bx, by, br * .93, br * .93, '#f0ede4'); const k = br * .56, E = [[-1, 1], [1, 1], [1, -.75], [0, -1.15], [-1, -.75]].map(p => [bx + p[0] * k * .78, by + p[1] * k]); d.poly(E, VT); d.poly([E[1], E[2], E[3], E[4]], '#ee8f22'); raya(d, E.concat([E[0]]), .045, NE); d.t('D', bx - k * .32, by + k * .4, k * .6, '#f4ead0'); d.t('P', bx + k * .3, by - k * .35, k * .6, '#f4ead0'); d.t('O', bx, by + k * .05, k * .4, '#f4ead0');
    d.lit(x, y, w, h, 'rgba(255,206,140,.3)');
  },
  /* hincha gigante que grita, de perfil, con el gorro «BSF» y la bandera en el puño */
  grito(d, x, y, w, h) {
    const X = u => x + u * w, Y = v => y + v * h, PI0 = '#8a6650', PI1 = '#6a4a3a', PI2 = '#a88468'; d.g(x, y, w, h, '#f4ac2e', '#e88a1c'); escamas(d, x, y, w, h);
    for (const [a, b] of [[.98, .82], [.66, .5], [.36, .2], [.08, 0]]) d.poly([[X(0), Y(a)], [X(.38), Y(.42)], [X(0), Y(b)]], a > .9 ? '#8a1f18' : RJ);
    /* camiseta a rayas y bandera */
    d.poly([[X(.36), Y(.5)], [X(.72), Y(.5)], [X(.84), Y(.32)], [X(.8), Y(0)], [X(.3), Y(0)]], '#f2b62a'); for (let k = 0; k < 5; k++) d.poly([[X(.4 + k * .075), Y(.49)], [X(.435 + k * .075), Y(.49)], [X(.42 + k * .09), Y(0)], [X(.37 + k * .09), Y(0)]], RJ); d.poly([[X(.26), Y(.4)], [X(.92), Y(0)], [X(.55), Y(0)]], RJ); d.poly([[X(.26), Y(.4)], [X(.55), Y(0)], [X(.34), Y(0)]], AM); d.poly([[X(.26), Y(.4)], [X(.34), Y(0)], [X(.12), Y(0)]], '#8a1f18');
    /* brazo alzado por detrás de la cabeza */
    cinta(d, t => [X(.8 + Math.sin(t * 2.6) * .1), Y(.38 + t * .46), w * (.07 - t * .025)], PI1, 12); cinta(d, t => [X(.82 + Math.sin(t * 2.6) * .1), Y(.38 + t * .46), w * (.045 - t * .02)], PI0, 12); blob(d, X(.8), Y(.88), w * .1, h * .05, (a) => 1 + .08 * Math.sin(a * 5), PI0, 20); for (let k = 0; k < 4; k++) cinta(d, t => [X(.76 - t * .07 + k * .03), Y(.88 - t * .05 + k * .012), w * .017], k & 1 ? PI2 : PI1, 4);
    /* cuello y cabeza de perfil, mirando a la derecha */
    d.poly([[X(.44), Y(.6)], [X(.62), Y(.56)], [X(.66), Y(.44)], [X(.42), Y(.42)]], PI1); blob(d, X(.52), Y(.64), w * .13, h * .11, null, '#1a1416'); d.poly([[X(.5), Y(.76)], [X(.72), Y(.76)], [X(.745), Y(.7)], [X(.8), Y(.665)], [X(.76), Y(.645)], [X(.765), Y(.625)], [X(.7), Y(.6)], [X(.73), Y(.53)], [X(.69), Y(.49)], [X(.56), Y(.5)], [X(.5), Y(.6)]], PI0);
    d.poly([[X(.765), Y(.628)], [X(.68), Y(.62)], [X(.64), Y(.57)], [X(.66), Y(.53)], [X(.735), Y(.525)]], '#3a0c10'); d.poly([[X(.75), Y(.626)], [X(.69), Y(.618)], [X(.695), Y(.6)], [X(.75), Y(.608)]], '#f4eede'); d.poly([[X(.69), Y(.535)], [X(.73), Y(.532)], [X(.725), Y(.55)], [X(.69), Y(.552)]], '#f4eede'); d.el(X(.68), Y(.565), w * .025, h * .012, '#c0483e');
    d.el(X(.69), Y(.705), w * .025, h * .01, '#f4eede'); d.el(X(.7), Y(.705), w * .01, h * .009, NE); raya(d, [[X(.65), Y(.735)], [X(.735), Y(.722)]], .06, '#231618'); blob(d, X(.52), Y(.65), w * .03, h * .03, null, PI2, 14); raya(d, [[X(.62), Y(.66)], [X(.64), Y(.62)], [X(.63), Y(.57)]], .025, PI1);
    /* gorro */
    d.poly([[X(.36), Y(.72)], [X(.78), Y(.8)], [X(.86), Y(.755)], [X(.66), Y(.73)], [X(.4), Y(.665)]], '#e8941e'); d.poly([[X(.42), Y(.725)], [X(.48), Y(.88)], [X(.68), Y(.905)], [X(.76), Y(.79)]], '#f6b83a'); d.poly([[X(.42), Y(.73)], [X(.77), Y(.795)], [X(.75), Y(.83)], [X(.43), Y(.765)]], '#c8481c'); d.t('BSF', X(.585), Y(.777), h * .032, '#2a1412', { rot: -.2 });
    /* puño que agarra la bandera */
    cinta(d, t => [X(0 + t * .24), Y(.36 + t * .05), h * (.06 - t * .015)], PI0, 6); blob(d, X(.26), Y(.42), w * .085, h * .055, null, PI0, 18); for (let k = 0; k < 4; k++) blob(d, X(.31 - k * .004), Y(.455 - k * .024), w * .032, h * .013, null, k & 1 ? PI2 : PI1, 12);
    d.lit(x, y, w, h, 'rgba(255,206,140,.3)');
  },
  /* lobo gris de frente sobre fondo negro, encima de un escudo redondo con laurel */
  lobo(d, x, y, w, h) {
    const X = u => x + u * w, Y = v => y + v * h, cx = X(.42); d.poly([[X(.02), Y(.04)], [X(.0), Y(.88)], [X(.2), Y(.92)], [X(.62), Y(.9)], [X(1), Y(.93)], [X(.98), Y(.05)], [X(.5), Y(0)]], '#17161a'); for (let k = 0; k < 26; k++) blob(d, X(d.R()), Y(.05 + d.R() * .35), .12 + d.R() * .25, .1 + d.R() * .2, a => 1 + .2 * Math.sin(a * 3 + k), ['rgba(110,112,122,.4)', 'rgba(150,40,34,.45)', 'rgba(60,62,72,.5)'][(d.R() * 3) | 0], 14); d.scr(X(.6), Y(.05), w * .36, h * .3, 4, 'rgba(210,70,50,.8)'); d.scr(X(.05), Y(.05), w * .3, h * .25, 3, 'rgba(220,170,60,.7)');
    const r = Math.min(w * .27, h * .17), cy = Y(.68), P = (L, c) => { d.poly(L.map(q => [cx + q[0] * r, cy + q[1] * r]), c); }, S = (L, c) => { P(L, c); P(L.map(q => [-q[0], q[1]]), c); };
    S([[-.92, .55], [-.7, 2], [-.12, .85]], '#3c4048'); S([[-.76, .7], [-.65, 1.62], [-.3, .85]], '#7d828c'); S([[-.66, .75], [-.62, 1.3], [-.42, .8]], '#23252b');
    P([[-.9, .6], [-.3, .95], [.3, .95], [.9, .6], [1.12, -.1], [.8, -.62], [.34, -1.32], [0, -1.5], [-.34, -1.32], [-.8, -.62], [-1.12, -.1]], '#5d626c'); S([[-1.12, -.1], [-.8, -.62], [-.34, -1.32], [-.3, -.6], [-.62, .02]], '#a4a9b2'); S([[-.62, .5], [-.12, .3], [-.2, -.1], [-.7, .1]], '#33363d'); P([[-.16, .92], [.16, .92], [.2, .1], [.27, -.7], [0, -1.02], [-.27, -.7], [-.2, .1]], '#8c919b'); P([[-.06, .9], [.06, .9], [.08, -.5], [-.08, -.5]], '#c4c8ce'); P([[-.27, -.7], [.27, -.7], [.3, -1.05], [0, -1.42], [-.3, -1.05]], '#c9ccd2');
    S([[-.56, .2], [-.24, .1], [-.27, .27], [-.42, .33]], '#e9eef0'); for (const k of [-1, 1]) { d.el(cx + k * r * .37, cy + r * .21, r * .075, r * .085, '#7fb8c8'); d.el(cx + k * r * .37, cy + r * .21, r * .035, r * .06, NE); } P([[-.2, -.66], [.2, -.66], [.14, -.88], [0, -.98], [-.14, -.88]], '#101014'); raya(d, [[cx - r * .3, cy - r * 1.1], [cx, cy - r * 1.02], [cx + r * .3, cy - r * 1.1]], .025, '#24262c');
    for (let k = 0; k < 60; k++) { const a = d.R() * TAU, q = .85 + d.R() * .3, px = cx + Math.cos(a) * r * q * .95, py = cy - r * .2 + Math.sin(a) * r * q; if (py > cy + r * .6) continue; cinta(d, s => [px + Math.cos(a) * r * .28 * s, py + (Math.sin(a) - .3) * r * .28 * s, .022 * (1 - s)], ['#b4b8c0', '#464a52', '#7a808a'][(d.R() * 3) | 0], 4); }
    /* escudo redondo con laurel */
    const ex = cx, ey = Y(.27), er = Math.min(w * .19, h * .2); d.el(ex, ey, er * 1.12, er * 1.22, '#f0c22e'); d.el(ex, ey, er, er * 1.1, NE); d.poly([[ex - er * .62, ey + er * .8], [ex + er * .62, ey + er * .8], [ex + er * .62, ey - er * .45], [ex, ey - er * .95], [ex - er * .62, ey - er * .45]], RJ); d.poly([[ex + er * .62, ey + er * .8], [ex + er * .62, ey - er * .45], [ex, ey - er * .95], [ex - er * .62, ey - er * .45]], AM); d.t('DP', ex, ey, er * .6, NE);
    for (const k of [-1, 1]) for (let q = 0; q < 9; q++) { const a = -1.45 + q * .3, px = ex + k * Math.cos(a) * er * 1.42, py = ey + Math.sin(a) * er * 1.5; cinta(d, s => [px + k * s * er * .12, py + s * er * .42, er * .09 * Math.sin(s * 3.1)], q & 1 ? '#e8e6de' : '#b8bcc0', 6); }
    d.lit(x, y, w, h, 'rgba(255,206,140,.28)');
  },
  /* figura de jugador, de amarillo y rojo */
  jugador(d, x, y, w, h) {
    const X = u => x + u * w, Y = v => y + v * h; d.poly([[X(.3), Y(.0)], [X(.46), Y(.42)], [X(.5), Y(.0)]], '#f2b62a'); d.poly([[X(.55), Y(0)], [X(.52), Y(.42)], [X(.75), Y(0)]], '#d89a1c'); d.poly([[X(.22), Y(.72)], [X(.72), Y(.74)], [X(.7), Y(.36)], [X(.28), Y(.36)]], RJ); for (const u of [.32, .46, .6]) d.poly([[X(u), Y(.73)], [X(u + .06), Y(.73)], [X(u + .06), Y(.37)], [X(u), Y(.37)]], AM); d.t('17', X(.49), Y(.56), h * .12, '#1a1214', { wt: '900' }); cinta(d, t => [X(.24 - t * .1 + Math.sin(t * 3) * .1), Y(.7 - t * .3), w * .055], '#8a5a42', 8); cinta(d, t => [X(.7 + t * .16), Y(.7 + t * .16), w * .055], '#8a5a42', 6); blob(d, X(.47), Y(.83), w * .12, h * .08, null, '#8a5a42', 18); blob(d, X(.47), Y(.88), w * .15, h * .06, null, '#ee9a26', 16);
  },
  /* el muro rojo de la calle 85: carnaval, con cinta, bombo y máscaras */
  carnaval(d, x, y, w, h) {
    const X = u => x + u * w, Y = v => y + v * h; d.f(x, y, w, h, '#b83a26'); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; d.clip(x, y, w, h, () => d.poly([[X(.5), Y(.4)], [X(.5) + Math.cos(a) * w, Y(.4) + Math.sin(a) * w], [X(.5) + Math.cos(a + .22) * w, Y(.4) + Math.sin(a + .22) * w]], k & 1 ? '#e8862a' : '#8a1f18')); }
    d.clip(x, y, w, h, () => { blob(d, X(.72), Y(.34), h * .3, h * .3, null, NE); blob(d, X(.72), Y(.34), h * .24, h * .24, null, '#e8e6de'); blob(d, X(.72), Y(.74), h * .17, h * .2, a => 1 + .08 * Math.sin(a * 7), '#4a4f58'); for (const k of [-1, 1]) { d.el(X(.72) + k * h * .07, Y(.76), h * .035, h * .035, '#f4d84a'); } blob(d, X(.3), Y(.68), h * .16, h * .2, null, '#f0e8d8'); for (const k of [-1, 1]) d.el(X(.3) + k * h * .06, Y(.7), h * .03, h * .045, NE); blob(d, X(.3), Y(.57), h * .07, h * .03, null, RJ); for (let k = 0; k < 5; k++) { const a = .5 + k * .53; blob(d, X(.3) + Math.cos(a) * h * .2, Y(.72) + Math.sin(a) * h * .2, h * .075, h * .075, null, k & 1 ? AM : '#e87a2a', 12); }
      cinta(d, t => [X(.04 + t * .56), Y(.26 + Math.sin(t * 4.2) * .09), h * .095], AM, 20); });
    const T = 'CARNAVAL'; for (let k = 0; k < T.length; k++) { const t = .06 + k / (T.length - 1) * .88; d.t(T[k], X(.04 + t * .56), Y(.26 + Math.sin(t * 4.2) * .09), h * .11, '#7a1a14', { wt: '900', rot: -Math.cos(t * 4.2) * .35 }); }
  },
};
/* escamas de malla naranja, el fondo de los dos hinchas */
function escamas(d, x, y, w, h) { const a = .3; d.clip(x, y, w, h, () => { for (let j = 0, q = y; q < y + h + a; q += a * .62, j++) for (let p = x - a; p < x + w + a; p += a) { const X = p + (j & 1 ? a / 2 : 0); raya(d, [[X, q], [X + a * .28, q + a * .3], [X + a * .72, q + a * .3], [X + a, q]], .022, 'rgba(196,96,20,.55)'); } }); }
export { raya, cinta, blob };
