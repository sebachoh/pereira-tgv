/* La película de la cinemática de carga: sustituye la salida a pantalla del juego por una pasada con profundidad de campo, estela de movimiento, bruma con
   el Sol dispersado, destello anamórfico, aberración cromática y color de cine. La inyecta graba.cjs; en el juego no se carga. */
(async () => { const { gz } = await import('/src/world.js'), THREE = await import('three'), { G, POST, fly, dbg, W } = TGV, R = G.renderer, C = G.camera;
  document.querySelectorAll('.hud,#yo,#loading,.glass,#overlay').forEach(e => e.style.setProperty('display', 'none', 'important'));
  if (!window.CN) { const pr = R.setPixelRatio.bind(R); R.setPixelRatio = () => pr(1); pr(1); R.setSize(innerWidth, innerHeight, false); }   /* que el regulador no baje la resolución */
  let fov = 40; Object.defineProperty(C, 'fov', { get: () => fov, set() {}, configurable: true });
  POST.rt.depthTexture = new THREE.DepthTexture(4, 4); POST.rt.depthTexture.type = THREE.UnsignedIntType; POST.rt.dispose();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(g, null); q.frustumCulled = false; const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const u1 = { tA: { value: null }, tD: { value: null }, uInv: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uFoco: { value: 100 }, uAp: { value: 0 }, uAsp: { value: 1 }, uObt: { value: .5 }, uCam: { value: new THREE.Vector3() }, uS: { value: 0 }, uSol: { value: new THREE.Vector3() }, uBru: { value: 1 }, uCB: { value: new THREE.Color() }, uCS: { value: G.skyMat.uniforms.uSunCol.value }, uLuz: { value: 0 } };
  const m1 = new THREE.ShaderMaterial({ vertexShader: VS, uniforms: u1, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: `uniform sampler2D tA,tD; uniform mat4 uInv,uPrev; uniform vec3 uCam; uniform vec3 uSol,uCB,uCS; uniform float uBru,uLuz; uniform float uFoco,uAp,uAsp,uObt,uS; varying vec2 vUv;
    vec3 wp(vec2 uv){ float d=texture2D(tD,uv).r; vec4 p=uInv*vec4(vec3(uv,d)*2.-1.,1.); return p.xyz/p.w; }
    float coc(float d){ return clamp(uAp*abs(d-uFoco)/max(d,1.),0.,.014); }
    float h(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
    void main(){ vec3 P=wp(vUv); float d=distance(P,uCam), c0=coc(d); vec4 a=uPrev*vec4(P,1.); vec2 v=(vUv-(a.xy/a.w*.5+.5))*uObt; float l=length(v); if(l>.035) v*=.035/l;
      float j=h(gl_FragCoord.xy+uS*5.588); vec3 s=vec3(0.); float w=0.;
      for(int i=0;i<44;i++){ float f=(float(i)+j)/44., r=sqrt(f), t=float(i)*2.39996+j*6.283; vec2 o=vec2(cos(t),sin(t)*uAsp)*r; vec2 k=v*(fract(float(i)*.61803+j)-.5);
        vec2 uv=clamp(vUv+k,.001,.999); vec2 u2=clamp(uv+o*max(c0,.0),.001,.999); float ds=distance(wp(u2),uCam), cs=coc(ds); float ok=ds>d-1.-.02*d?1.:smoothstep(0.,1.,cs/max(c0*r,1e-5));
        vec3 c=min(texture2D(tA,u2).rgb,vec3(12.)); float p=ok+.02; p*=1.+min(dot(c,vec3(.33)),4.)*c0*60.; s+=c*p; w+=p; }
      vec3 c=s/w, D=normalize(P-uCam); float cs=max(dot(D,uSol),0.), dd=min(d,9000.), baja=exp(-max(P.y-uCam.y,0.)*.0012); float fg=(1.-exp(-dd*.00016*uBru))*mix(.35,1.,baja); if(d>60000.) fg=exp(-max(D.y,0.)*9.)*.35*uBru;
      vec3 lb=uCB+uCS*(pow(cs,5.)*.55+pow(cs,40.)*1.5)*uLuz; gl_FragColor=vec4(mix(c,lb,clamp(fg,0.,.85))+uCS*pow(cs,14.)*.16*uLuz,1.); }` });
  const u2 = { tA: { value: null }, tB: { value: null }, tS: { value: null }, uExp: { value: 1 }, uBl: { value: .4 }, uSt: { value: .3 }, uNoche: { value: 0 }, uAsp: { value: 1.78 } };
  const m2 = new THREE.ShaderMaterial({ vertexShader: VS, uniforms: u2, depthTest: false, depthWrite: false, fragmentShader: `uniform sampler2D tA,tB,tS; uniform float uExp,uBl,uSt,uNoche,uAsp; varying vec2 vUv;
    void main(){ vec2 q=vUv-.5; float r2=dot(q,q); vec2 ca=q*r2*.012; vec3 c=vec3(texture2D(tA,vUv+ca).r,texture2D(tA,vUv).g,texture2D(tA,vUv-ca).b);
      vec3 b=texture2D(tB,vUv).rgb; c+=b*uBl*vec3(1.12,.98,.86);                                     /* halo de película, tirando a cálido */
      vec3 st=vec3(0.); float w=0.; for(int i=-20;i<=20;i++){ float x=float(i)/20., k=exp(-x*x*5.); st+=max(texture2D(tS,vUv+vec2(x*.22/uAsp*1.78,0.)).rgb-.25,0.)*k; w+=k; } c+=st/w*uSt*vec3(.45,.75,1.25);   /* destello anamórfico */
      c*=uExp; gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      c=clamp(gl_FragColor.rgb,0.,1.); c=mix(c,c*c*(3.-2.*c),.42); float l=dot(c,vec3(.2126,.7152,.0722));
      c+=mix(vec3(-.018,.012,.030),vec3(.045,.008,-.045),smoothstep(.08,.72,l))*(1.-abs(l-.45)*.8);      /* sombras verdeazules, luces ámbar */
      c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.10); c=c*.965+vec3(.012,.016,.022);
      c=pow(c,vec3(.90)); c*=1.-.34*smoothstep(.10,.52,r2); gl_FragColor=vec4(clamp(c,0.,1.),1.); }` });
  const t1 = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), VP = new THREE.Matrix4(); let hay = false, n = 0;
  const CN = window.CN = { u1, u2, pon(c) { if (TGV.rig.view !== 'free' || TGV.YO.on) TGV.setView('free'); if (c.o) { const [X, Y, h, d, az, el] = c.o, z = gz(X, Y) + h, a = az * Math.PI / 180, e = el * Math.PI / 180; const x = X + Math.sin(a) * Math.cos(e) * d, y = Y + Math.cos(a) * Math.cos(e) * d; c.p = [x, y, Math.max(z + Math.sin(e) * d, gz(x, y) + 1.6), X, Y, z]; c.foco = c.foco || [X, Y]; } const [x, y, z, tx, ty, tz] = c.p; fly.x = x; fly.y = y; fly.z = z; fly.yaw = Math.atan2(tx - x, ty - y); fly.pitch = Math.atan2(tz - z, Math.hypot(tx - x, ty - y)); fly.vx = fly.vy = fly.vz = fly.push = 0; fov = c.fov || 40; C.updateProjectionMatrix(); dbg.focus = c.foco || null; u1.uFoco.value = c.d || Math.hypot(tx - x, ty - y, tz - z); u1.uAp.value = c.ap || 0; u1.uBru.value = c.bru ?? 1; u2.uExp.value = c.exp || 1; if (c.s !== undefined && CN.tren !== c.s) { CN.tren = c.s; TGV.S.auto = true; TGV.S.s = c.s; TGV.S.v = c.v; TGV.S.wait = 0; } if (c.tod !== undefined) TGV.time(c.tod); { const a = (G.tod - 6) / 12 * Math.PI, sa = Math.sin(a); u1.uSol.value.set(Math.cos(a), sa * .97, Math.abs(sa) * .243).normalize(); }   /* siempre el Sol, aunque el cielo aún lleve la Luna */ },
    corte() { hay = false; CN.tren = null; },
    revela() { t1.setSize(POST.w, POST.h); const ac = R.autoClear; R.autoClear = false; C.updateMatrixWorld(); const pv = new THREE.Matrix4().multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); if (!hay) VP.copy(pv); hay = true;
      u1.tA.value = POST.rt.texture; u1.tD.value = POST.rt.depthTexture; u1.uInv.value.copy(pv).invert(); u1.uPrev.value.copy(VP); u1.uCam.value.copy(C.position); u1.uAsp.value = POST.w / POST.h; u1.uS.value = n++ % 8; u1.uCB.value.copy(G.scene.fog.color).multiplyScalar(.8); u1.uLuz.value = Math.max(0, Math.min(1, (G.el + 9) / 9)); VP.copy(pv);
      q.material = m1; R.setRenderTarget(t1); R.render(q, oc); u2.tA.value = t1.texture; u2.tB.value = POST.U[0].texture; u2.tS.value = POST.U[1].texture; u2.uBl.value = .3 + .35 * G.night; u2.uSt.value = .22 + .4 * G.night; u2.uAsp.value = POST.w / POST.h; q.material = m2; R.setRenderTarget(null); R.render(q, oc); R.autoClear = ac;
      return R.domElement.toDataURL('image/jpeg', .96).slice(23); } };
  TGV.setView('free'); return 'ok'; })()
