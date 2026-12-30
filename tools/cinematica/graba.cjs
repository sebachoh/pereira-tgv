#!/usr/bin/env node
/* Graba la cinemática de la pantalla de carga dentro del propio juego, cuadro a cuadro, en un Chromium sin ventana.

     python3 servidor.py 8765 &
     node tools/cinematica/graba.cjs h cuadros      (1280×720; con «v», 608×1080 para el celular)
     tools/cinematica/monta.sh h cuadros            (funde las tomas y deja assets/carga-h.mp4 y .jpg)

   Hace falta playwright (npm i playwright), 9 GB de memoria y paciencia: sin tarjeta gráfica son unos 3 s por cuadro.
   Las tomas están en tomas.json: «a» y «b» son el principio y el fin de cada una; «o» es [x, y, altura, distancia, acimut, elevación] alrededor
   de un punto y «p» [x, y, z, hacia x, y, z]; tod, la hora; ap, la abertura de la lente; bru, la bruma; s y v, el punto y la velocidad del tren. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , fmt = 'h', sal = 'cuadros', url = 'http://127.0.0.1:8765/'] = process.argv, V = fmt === 'v', N = +process.env.N || 75, lee = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: V ? { width: 608, height: 1080 } : { width: 1280, height: 720 } });
  if (process.env.THREE) await p.route(/three@0\.160\.0\//, r => r.fulfill({ path: process.env.THREE + '/' + r.request().url().split('three@0.160.0/')[1], contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));   /* copia local de three.js, sin red */
  await p.addInitScript(lee('pagina.js')); await p.goto(url + '?entrada=no'); await p.waitForFunction(() => window.TGV && TGV.ready && TGV.YO.on, null, { timeout: 9e5, polling: 500 }); await p.waitForTimeout(3000);
  await p.evaluate(() => CINE.para()); await p.evaluate(lee('cine.js'));
  for (const t of JSON.parse(lee('tomas.json'))) {
    const dir = path.join(sal, fmt, t.n); if (fs.existsSync(path.join(dir, String(N - 1).padStart(3, '0') + '.jpg'))) continue; fs.mkdirSync(dir, { recursive: true }); console.log(t.n);
    await p.evaluate(({ t, k }) => {
      window.TO = f => { const c = { ...t, ...t.b }, e = t.a.o ? 'o' : 'p'; delete c.a; delete c.b; delete c.n; c[e] = t.a[e].map((v, i) => v + (t.b[e][i] - v) * f); c.tod = t.a.tod + (t.b.tod - t.a.tod) * f; c.fov = t.fov * k; return c; };
      CN.corte(); for (let i = 0; i < 14; i++) { CN.tren = null; CN.pon(TO(0)); CINE.paso(29.9); } CN.revela();   /* unos cuadros en vacío para que la ciudad se detalle */
    }, { t, k: V ? 1.4 : 1 });
    if (t.n === 'bolivar') { await p.waitForFunction(() => TGV.BDES && TGV.BDES.listo, null, { polling: 300, timeout: 12e4 }); await p.evaluate(() => { CN.corte(); for (let i = 0; i < 10; i++) { CN.pon(TO(0)); CINE.paso(29.9); } CN.revela(); }); }   /* la escultura detallada se descarga aparte */
    for (let i = 0; i < N; i++) {
      const c = Buffer.from(await p.evaluate(f => { CN.pon(TO(f)); CINE.paso(29.9); return CN.revela(); }, i / 89), 'base64');
      if (c.length < 22000) { console.error(`Cuadro negro en ${t.n}: el navegador agotó la memoria gráfica. Vuelve a lanzarlo y sigue por esta toma.`); process.exit(1); }
      fs.writeFileSync(path.join(dir, String(i).padStart(3, '0') + '.jpg'), c);
    }   /* 29,9 ms por cuadro a 24 c/s: un punto de cámara lenta */
  }
  await b.close();
})();
