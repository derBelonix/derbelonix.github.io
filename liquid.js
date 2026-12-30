/* BELO VINTAGE · Liquid Glass: Hintergrund, Startanimation, Vorschau-Karte, Besucher-Anzeige */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const lock = $('#drop-lock'), intro = $('#belo-intro');
  const get = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };

  /* ---------- flüssiger Hintergrund ---------- */
  (function liquid() {
    const cv = $('#belo-liquid'), gl = cv && cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;
    const fs = `precision mediump float;uniform vec2 r,m;uniform float t,p;
float h(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*45758.5);}
float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float f(vec2 v){return n(v)*.6+n(v*2.02+7.)*.28+n(v*4.1+3.)*.12;}
void main(){vec2 u=gl_FragCoord.xy/r;float a=r.x/r.y;vec2 q=vec2(u.x*a,u.y)*1.45;vec2 d=vec2((u.x-m.x)*a,u.y-m.y);float l=length(d);
q+=d*.22*exp(-l*5.)+normalize(d+.0001)*sin(l*26.-t*4.)*.012*exp(-l*5.);
vec2 w=vec2(f(q+t*.05),f(q+vec2(5.2,1.3)-t*.04));vec2 z=q+2.1*w;float k=f(z+t*.03);float e=.012;
float gx=f(z+vec2(e,0.)+t*.03)-k,gy=f(z+vec2(0.,e)+t*.03)-k;vec3 N=normalize(vec3(-gx*15.,-gy*15.,.32));
float side=a>1.?smoothstep(.36,.98,u.x):smoothstep(.72,.05,u.y);float den=smoothstep(.56-.13*side*p,.66-.10*side*p,k)*mix(.10,1.,side*p+(1.-p)*.22);
vec3 c=mix(vec3(.945,.925,.885),vec3(.865,.840,.790),smoothstep(.25,.75,w.y));
c=mix(c,vec3(.62,.72,.85),smoothstep(.42,.60,k)*.6*mix(.3,1.,side));c=mix(c,vec3(.165,.275,.44),den*.92);
c=mix(c,vec3(.55,.24,.21),smoothstep(.62,.80,w.x)*.30*(1.-den));
float s=pow(max(dot(N,normalize(vec3(-.45,.62,.64))),0.),38.);c+=s*vec3(.42,.44,.48)*mix(.35,1.,side);
c+=(h(gl_FragCoord.xy)-.5)*.014;gl_FragColor=vec4(c,1.);}`;
    const sh = (ty, s) => { const x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['r', 'm', 't', 'p'].forEach((k) => (U[k] = gl.getUniformLocation(pr, k)));
    const M = [0.7, 0.5], T = [0.7, 0.5]; let last = 0, open = document.body.classList.contains('drop-locked') ? 1 : 0;
    const size = () => { const s = innerWidth > 900 ? 0.55 : 0.7; cv.width = Math.round(innerWidth * s); cv.height = Math.round(innerHeight * s); gl.viewport(0, 0, cv.width, cv.height); };
    size(); addEventListener('resize', () => { size(); if (calm) draw(9000); });
    addEventListener('pointermove', (e) => { T[0] = e.clientX / innerWidth; T[1] = 1 - e.clientY / innerHeight; }, { passive: true });
    function draw(now) {
      M[0] += (T[0] - M[0]) * 0.07; M[1] += (T[1] - M[1]) * 0.07;
      open += ((document.body.classList.contains('drop-locked') ? 1 : 0) - open) * 0.05;
      gl.uniform2f(U.r, cv.width, cv.height); gl.uniform2f(U.m, M[0], M[1]); gl.uniform1f(U.t, now / 1000 + 20); gl.uniform1f(U.p, open); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (calm) { draw(9000); return; }
    (function loop(now) { if (!document.hidden && now - last > 30) { last = now; draw(now || 0); } requestAnimationFrame(loop); })(0);
  })();

  /* ---------- echte Lichtbrechung am Glasrand (Chrome/Edge), sonst normales Milchglas ---------- */
  function refract(el, depth, blur) {
    if (!el || !(window.chrome && CSS.supports('backdrop-filter', 'url(#a)'))) return;
    const w = Math.round(el.offsetWidth), hh = Math.round(el.offsetHeight); if (!w || !hh) return;
    const rad = Math.min(parseFloat(getComputedStyle(el).borderRadius) || 0, w / 2, hh / 2), c = document.createElement('canvas'); c.width = w; c.height = hh;
    const g = c.getContext('2d'), im = g.createImageData(w, hh), edge = Math.min(depth, hh / 2);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2, py = y + 0.5 - hh / 2, qx = Math.abs(px) - w / 2 + rad, qy = Math.abs(py) - hh / 2 + rad;
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy), dist = rad - len - Math.min(Math.max(qx, qy), 0);
      let nx = 0, ny = 0; if (len > 0) { nx = ox / len; ny = oy / len; } else if (qx > qy) nx = 1; else ny = 1;
      const k = Math.pow(Math.max(0, 1 - dist / edge), 2.2), i = (y * w + x) * 4;
      im.data[i] = 128 - Math.sign(px) * nx * k * 127; im.data[i + 1] = 128 - Math.sign(py) * ny * k * 127; im.data[i + 2] = 128; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    let svg = $('#lq-filters'); if (!svg) { document.body.insertAdjacentHTML('beforeend', '<svg id="lq-filters" width="0" height="0" style="position:absolute" aria-hidden="true"></svg>'); svg = $('#lq-filters'); }
    const id = el.dataset.glass || (el.dataset.glass = 'lqf' + svg.childElementCount); const old = document.getElementById(id); if (old) old.remove();
    svg.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${hh}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${hh}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${edge * 1.7}" xChannelSelector="R" yChannelSelector="G"/></filter>`);
    el.style.backdropFilter = `blur(${blur}px) url(#${id}) saturate(1.6) brightness(1.05)`;
  }
  const glassAll = () => { refract($('.lq-slab'), 46, 5); refract($('.lq-clock'), 26, 4); refract($('.lq-row'), 20, 4); refract($('.bar'), 22, 9); };

  /* ---------- Startanimation ---------- */
  document.querySelectorAll('.lq-w>span').forEach((s, i) => s.style.setProperty('--i', i));
  const locked = document.body.classList.contains('drop-locked');
  function enter() {
    root.classList.add('lq-go'); void root.offsetWidth; root.classList.remove('lq-pre');
    setTimeout(() => root.classList.remove('lq-go'), 2300);
  }
  function endIntro() { if (intro && intro.parentNode) intro.remove(); }
  if (locked && !calm) {
    root.classList.add('lq-pre');
    if (get('belo_intro') === '1') { root.classList.add('lq-seen'); requestAnimationFrame(() => requestAnimationFrame(enter)); setTimeout(endIntro, 50); }
    else {
      try { sessionStorage.setItem('belo_intro', '1'); } catch (e) {}
      let done = false; const go = () => { if (done) return; done = true; enter(); };
      setTimeout(go, 1950); setTimeout(endIntro, 3000);
      intro.addEventListener('click', () => { go(); endIntro(); });
    }
  } else endIntro();
  requestAnimationFrame(glassAll);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(glassAll, 250); });
  if (lock) new MutationObserver(() => { if (lock.hidden) setTimeout(glassAll, 60); }).observe(lock, { attributes: true, attributeFilter: ['hidden'] });

  /* ---------- Solange keine Produkte online sind: Vorschau-Jeans im Shop-Kopf ---------- */
  const leine = $('#leine');
  if (leine && typeof PRODUKTE !== 'undefined' && !PRODUKTE.length) leine.insertAdjacentHTML('afterend', '<div class="lq-next"><div class="lq-glass"></div><img src="bilder/vorschau/jeans-front.webp" alt="True Luck Jeans, Vorschau auf den ersten Drop" loading="lazy"><p><b>True Luck Jeans</b>Kommt mit dem ersten Drop</p></div>');

  /* ---------- Countdown-Ticken ---------- */
  if (!calm) ['days', 'hours', 'minutes', 'seconds'].forEach((k) => {
    const el = $('#cd-' + k); if (!el) return; let v = el.textContent;
    new MutationObserver(() => { if (el.textContent === v) return; v = el.textContent; el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }).observe(el, { childList: true, characterData: true, subtree: true });
  });

  /* ---------- Besucher live: zeigt nur echte Zahlen vom Bestellsystem ---------- */
  const count = $('#wait-live-count');
  if (count) {
    const hist = []; let old = null;
    new MutationObserver(() => {
      const v = +count.textContent || 0; hist.push(v); if (hist.length > 14) hist.shift();
      const a = Math.min(...hist), b = Math.max(...hist, a + 1);
      $('#wait-spark').setAttribute('d', hist.length < 2 ? 'M0 10H64' : hist.map((x, i) => (i ? 'L' : 'M') + (i / (hist.length - 1) * 64).toFixed(1) + ' ' + (17 - (x - a) / (b - a) * 14).toFixed(1)).join(''));
      if (old !== null && old !== v) { count.classList.remove('up'); void count.offsetWidth; count.classList.add('up'); }
      old = v;
    }).observe(count, { childList: true });
  }

  /* ---------- Vorschau-Karte ---------- */
  const card = $('#lq-card'), stage = $('#lq-stage'), lens = $('#lq-lens'); if (!card) return;
  const order = ['front', 'back', 'masse', 'naht', 'patch'], thumb = $('#lq-thumb'), hint = $('#lq-hint');
  const img = () => $('.lq-view.is-on', stage);
  function view(v) {
    stage.dataset.view = v; stage.classList.toggle('is-mass', v === 'masse'); stage.querySelectorAll('.lq-view').forEach((i) => i.classList.toggle('is-on', i.dataset.v === (v === 'masse' ? 'front' : v)));
    card.querySelectorAll('.lq-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    thumb.style.transform = `translateX(${order.indexOf(v) * 100}%)`; $('.lq-word').style.opacity = order.indexOf(v) > 1 ? 0 : 1; stage.classList.remove('is-lens');
  }
  $('.lq-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { view(b.dataset.v); auto = false; } });
  // Lupe: gleiche Aufnahme in groß, exakt an der Stelle unter dem Glas
  function look(e) {
    if (stage.dataset.view === 'masse') return;
    const s = stage.getBoundingClientRect(), i = img(), sw = stage.offsetWidth, shh = stage.offsetHeight;
    const x = (e.clientX - s.left) / s.width * sw, y = (e.clientY - s.top) / s.height * shh; if (x < 0 || y < 0 || x > sw || y > shh) { stage.classList.remove('is-lens'); return; }
    const L = i.offsetLeft, Tt = i.offsetTop, W = i.offsetWidth, H = i.offsetHeight, nw = i.naturalWidth || 1, nh = i.naturalHeight || 1, cov = i.classList.contains('lq-zoom');
    const k = cov ? Math.max(W / nw, H / nh) : Math.min(W / nw, H / nh), dw = nw * k, dh = nh * k, ox = L + (W - dw) / 2, oyy = Tt + (H - dh) / 2, Z = cov ? 1.9 : 2.5;
    lens.style.setProperty('--lx', x + 'px'); lens.style.setProperty('--ly', y + 'px');
    lens.style.backgroundImage = `url("${i.currentSrc || i.src}"),linear-gradient(150deg,rgba(236,241,248,.9),rgba(190,205,226,.9))`;
    lens.style.backgroundSize = `${dw * Z}px ${dh * Z}px,cover`; lens.style.backgroundPosition = `${84 - (x - ox) * Z}px ${84 - (y - oyy) * Z}px,center`;
    stage.classList.add('is-lens'); hint.classList.add('is-done'); auto = false;
  }
  let auto = true;
  stage.addEventListener('pointermove', look); stage.addEventListener('pointerdown', look);
  ['pointerleave', 'pointercancel', 'pointerup'].forEach((n) => stage.addEventListener(n, (e) => { if (n !== 'pointerup' || e.pointerType !== 'mouse') stage.classList.remove('is-lens'); }));
  if (!fine) hint.textContent = 'Wisch mit dem Finger über den Stoff';
  if (calm) return;
  const R = [0, 0], G = [0, 0]; let used = 0;
  if (fine) addEventListener('pointermove', (e) => { if (lock.hidden) return; const b = card.getBoundingClientRect(); G[1] = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / innerWidth * 1.7)) * 15; G[0] = -Math.max(-1, Math.min(1, (e.clientY - b.top - b.height / 2) / innerHeight * 1.7)) * 10; used = performance.now(); }, { passive: true });
  (function tilt(now) {
    if (!lock.hidden && !document.hidden) {
      if (!fine || now - used > 2500) { G[0] = Math.sin(now / 1900) * 3.5; G[1] = Math.sin(now / 2600) * 8; }
      R[0] += (G[0] - R[0]) * 0.07; R[1] += (G[1] - R[1]) * 0.07;
      card.style.setProperty('--rx', R[0].toFixed(2) + 'deg'); card.style.setProperty('--ry', R[1].toFixed(2) + 'deg'); card.style.setProperty('--sheen', (135 + R[1] * 5).toFixed(0) + 'deg');
    }
    requestAnimationFrame(tilt);
  })(0);
  // zeigt von selbst kurz die Rückseite, bis jemand die Karte benutzt
  setInterval(() => { if (auto && !lock.hidden && !document.hidden) view(stage.dataset.view === 'front' ? 'back' : 'front'); }, 6500);
})();
