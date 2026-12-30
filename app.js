/* Shop-Logik – hier musst du normalerweise nichts ändern. */
(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const euro = (n) => Number(n).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
  const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'One Size'];
  const DEMO = !SHOP.bestellURL;
  const LIVE = !DEMO;
  const soldRemote = new Set();
  const isSold = (p) => !!p.verkauft || soldRemote.has(p.id);
  const byId = (id) => PRODUKTE.find((x) => x.id === id);
  const SHIP = Number(SHOP.versandkosten || 0);
  const MAX_CART = 10;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  // ---------- Rabattcode ----------
  let code = store.get('belo_code', null);
  const normalizedCode = (value) => String(value || '').trim().toUpperCase();
  const couponPercent = (value) => {
    const c = normalizedCode(value);
    const configured = SHOP.gutscheine && SHOP.gutscheine[c];
    if (configured && configured.aktiv !== false) return Number(configured.prozent) || 0;
    if (/^BELO20-[A-Z0-9]{4}$/.test(c)) return 20;
    return 0;
  };
  const activePercent = () => couponPercent(code);
  const discounted = () => !!code && activePercent() > 0;
  const currentRate = () => activePercent() / 100;
  const priceHTML = (p) => discounted() ? `<s>${esc(euro(p))}</s>${esc(euro(p * (1 - currentRate())))}` : esc(euro(p));

  // ---------- Warenkorb (bleibt im Browser gespeichert) ----------
  const CART_KEY = 'belo_warenkorb';
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]').filter((id) => typeof id === 'string'); } catch (e) { cart = []; }
  const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {} };
  const inCart = (id) => cart.includes(id);
  const cartItems = () => cart.map(byId).filter(Boolean);
  function updateBadge(bump) {
    const n = cart.length, b = $('#cart-btn');
    $('#cart-n').textContent = n;
    b.classList.toggle('has', n > 0);
    b.setAttribute('aria-label', 'Warenkorb öffnen, ' + n + (n === 1 ? ' Teil' : ' Teile'));
    if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  }
  function addToCart(id) {
    if (inCart(id)) return true;
    if (cart.length >= MAX_CART) { toast('Maximal ' + MAX_CART + ' Teile pro Bestellung.'); return false; }
    cart.push(id); saveCart(); updateBadge(true); render(); return true;
  }
  function removeFromCart(ids) {
    const before = cart.length; cart = cart.filter((id) => !ids.includes(id));
    if (cart.length !== before) { saveCart(); updateBadge(); render(); }
  }
  function pruneCart() {
    const gone = cart.filter((id) => { const p = byId(id); return !p || isSold(p); });
    if (!gone.length) return [];
    removeFromCart(gone); return gone;
  }
  window.addEventListener('storage', (e) => {
    if (e.key !== CART_KEY) return;
    try { cart = JSON.parse(e.newValue || '[]'); } catch (err) { cart = []; }
    updateBadge(); render();
    if (!$('#drawer').hidden && !$('#step-checkout').hidden) renderCart();
    if (!$('#drawer').hidden && !$('#step-item').hidden && cur) renderActions(cur);
  });

  // ---------- Grunddaten ----------
  document.title = SHOP.name + ' – Independent Clothing Archive, Berlin';
  ['#logo', '#hero-name', '#foot-name'].forEach((s) => ($(s).textContent = SHOP.name));
  $('#hero-slogan').textContent = SHOP.slogan;
  $('#ship-text').textContent = SHOP.versand;
  $('#ship-cost').textContent = euro(SHIP) + ' pro Bestellung, egal wie viele Teile';
  const chips = ['Karte', 'Apple Pay', 'Google Pay', 'Klarna', 'Lastschrift'].map((x) => `<span>${x}</span>`).join('');
  $('#pay-chips').innerHTML = chips; $('#cart-chips').innerHTML = chips;
  if (SHOP.instagram) $('#ask-link').innerHTML = `<a href="https://instagram.com/${esc(SHOP.instagram)}" target="_blank" rel="noopener">Instagram @${esc(SHOP.instagram)}</a>`;
  else if (SHOP.email) $('#ask-link').textContent = SHOP.email;
  function ticker() {
    const marks = (SHOP.marken && SHOP.marken.length ? SHOP.marken : ['Vintage', 'Streetwear']);
    const extra = 'Vintage · Streetwear · Einzelstücke';
    const one = marks.map((m, i) => `<span class="m${i % 2 ? ' o' : ''}">${esc(m)}</span><span class="spark"></span>`).join('') +
      `<span class="note">${esc(extra)}</span><span class="spark"></span>`;
    $('#ticker').innerHTML = one + one + one + one;
  }
  ticker();
  const c = [];
  if (SHOP.instagram) c.push(`<a href="https://instagram.com/${esc(SHOP.instagram)}" target="_blank" rel="noopener">Instagram @${esc(SHOP.instagram)}</a>`);
  if (SHOP.email) c.push(`<a href="mailto:${esc(SHOP.email)}">${esc(SHOP.email)}</a>`);
  $('#contact').innerHTML = c.join('');

  // ---------- Wäscheleine im Hero ----------
  function leine() {
    const box = $('#leine');
    const avail = PRODUKTE.filter((p) => !isSold(p) && p.bilder && p.bilder.length);
    const pool = (avail.length ? avail : PRODUKTE.filter((p) => p.bilder && p.bilder.length)).slice().reverse();
    const max = window.innerWidth < 600 ? 3 : 4, cards = [];
    for (let k = 0; cards.length < max && k < 6; k++) {
      pool.forEach((p) => { if (cards.length < max && p.bilder[k]) cards.push({ p, src: p.bilder[k] }); });
    }
    const n = cards.length;
    if (!n) { box.hidden = true; return; }
    const rots = [-4, 3, -2, 5, -3, 2];
    box.innerHTML = `<svg class="rope" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8 Q50 74 100 8" vector-effect="non-scaling-stroke"/></svg>` +
      cards.map(({ p, src }, i) => {
        const t = (i + 0.5) / n, y = 8 + 132 * t * (1 - t);
        return `<button class="peg" type="button" data-id="${esc(p.id)}" style="left:calc(${(t * 100).toFixed(1)}% - clamp(50px,6vw,85px));top:${(y - 6).toFixed(0)}px;--r:${rots[i % rots.length]}deg;--d:${(4 + i * 0.7).toFixed(1)}s" aria-label="${esc(p.titel)} ansehen">
          <span class="pin" aria-hidden="true"></span>
          <span class="pic"><img src="${esc(src)}" alt="" loading="lazy"><span class="cap">${esc(p.marke)} · Gr. ${esc(p.groesse)}</span></span>
          <span class="price">${esc(euro(p.preis))}</span>
        </button>`;
      }).join('');
  }
  $('#leine').addEventListener('click', (e) => { const b = e.target.closest('.peg'); if (b) openItem(b.dataset.id, b); });

  // ---------- Holo-Schimmer im Namen: folgt Maus/Finger, sonst wandert er langsam ----------
  (function holo() {
    const h = $('#hero-name'), hero = $('.hero');
    if (!h || !hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let lastMove = 0, t0 = performance.now();
    const set = (x, y) => { h.style.setProperty('--mx', x.toFixed(1) + '%'); h.style.setProperty('--my', y.toFixed(1) + '%'); };
    hero.addEventListener('pointermove', (e) => {
      const r = h.getBoundingClientRect(); lastMove = performance.now();
      set(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
    });
    (function drift(now) {
      if (now - lastMove > 1500) { const t = (now - t0) / 1000; set(50 + Math.sin(t * 0.6) * 45, 50 + Math.sin(t * 1.1) * 35); }
      requestAnimationFrame(drift);
    })(t0);
  })();

  // ---------- Filter ----------
  const st = { cat: 'Alle', size: '', sort: 'neu', avail: false };
  const cats = ['Alle', ...new Set([...(SHOP.kategorien || []), ...PRODUKTE.map((p) => p.kategorie)])];
  $('#cats').innerHTML = cats.map((x) => `<button type="button" data-c="${esc(x)}" aria-pressed="${x === 'Alle'}">${esc(x)}</button>`).join('');
  $('#cats').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    st.cat = b.dataset.c; document.querySelectorAll('#cats button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); render();
  });
  const sizes = [...new Set(PRODUKTE.map((p) => p.groesse))].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a), ib = SIZE_ORDER.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  $('#f-size').insertAdjacentHTML('beforeend', sizes.map((s) => `<option>${esc(s)}</option>`).join(''));
  $('#f-size').addEventListener('change', (e) => { st.size = e.target.value; render(); });
  $('#f-sort').addEventListener('change', (e) => { st.sort = e.target.value; render(); });
  $('#f-avail').addEventListener('change', (e) => { st.avail = e.target.checked; render(); });

  function render() {
    const free = PRODUKTE.filter((p) => !isSold(p)).length;
    $('#live-n').textContent = free;
    $('#drops-n').textContent = free;
    const list = PRODUKTE.map((p, i) => ({ p, i }))
      .filter(({ p }) => (st.cat === 'Alle' || p.kategorie === st.cat) && (!st.size || p.groesse === st.size) && (!st.avail || !isSold(p)))
      .sort((a, b) => {
        if (isSold(a.p) !== isSold(b.p)) return isSold(a.p) ? 1 : -1;
        if (st.sort === 'preis-auf') return a.p.preis - b.p.preis;
        if (st.sort === 'preis-ab') return b.p.preis - a.p.preis;
        return (b.p.neu === true) - (a.p.neu === true) || b.i - a.i; // neueste Einträge (unten in produkte.js) zuerst
      });
    $('#count').textContent = list.length + (list.length === 1 ? ' Teil' : ' Teile') + ' · ' + free + ' verfügbar';
    $('#grid').innerHTML = list.length ? list.map(({ p, i }) => {
      const sold = isSold(p);
      return `<button class="card${sold ? ' sold' : ''}" type="button" data-id="${esc(p.id)}" aria-label="${esc(p.titel)}, ${esc(euro(p.preis))}${sold ? ', verkauft' : ''}">
        <span class="media">
          <img src="${esc(p.bilder[0])}" alt="" loading="lazy">
          ${p.bilder[1] && !sold ? `<img class="alt" src="${esc(p.bilder[1])}" alt="" loading="lazy">` : ''}
          ${sold ? '<span class="pill">Verkauft</span>' : inCart(p.id) ? '<span class="pill incart">Im Warenkorb</span>' : p.neu ? '<span class="pill new">Neu</span>' : ''}
          <span class="size">${esc(p.groesse)}</span>
          <span class="sticker">${sold ? esc(euro(p.preis)) : priceHTML(p.preis)}</span>
        </span>
        <span class="meta"><span class="b">${esc(p.marke)}<span class="no">Nº ${String(i + 1).padStart(3, '0')}</span></span><span class="t">${esc(p.titel)}</span></span>
      </button>`;
    }).join('') : '<p class="empty">Gerade nichts in dieser Auswahl. Schau bald wieder rein.</p>';
  }
  $('#grid').addEventListener('click', (e) => { const b = e.target.closest('.card'); if (b) openItem(b.dataset.id, b); });
  // leichtes 3D-Kippen der Karten mit der Maus
  if (window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    $('#grid').addEventListener('pointermove', (e) => {
      const m = e.target.closest('.media'); if (!m) return;
      const r = m.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      m.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg'); m.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
    });
    $('#grid').addEventListener('pointerout', (e) => {
      const m = e.target.closest('.media'); if (m && !m.contains(e.relatedTarget)) { m.style.setProperty('--ry', '0deg'); m.style.setProperty('--rx', '0deg'); }
    });
  }

  // ---------- Verkaufsstatus vom Bestellsystem holen ----------
  // Besucher-ID nur für diesen Tab (keine persönlichen Daten), damit dein Script live mitzählen kann
  let sid = '';
  try { sid = sessionStorage.getItem('belo_sid') || ''; if (!sid) { sid = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('belo_sid', sid); } } catch (e) { sid = Math.random().toString(36).slice(2, 12); }
  function showLive(n) {
    const ok = typeof n === 'number' && Number.isFinite(n) && n >= 0;
    $('#lv').hidden = !ok; $('#lv-sep').hidden = !ok;
    const waiting = $('#wait-visitors');
    if (waiting) waiting.hidden = !ok;
    if (ok) { $('#live-v').textContent = n; const count = $('#wait-live-count'); if (count) count.textContent = n; }
  }
  async function syncSold() {
    if (DEMO) return;
    try {
      const live = document.visibilityState === 'visible' ? '&live=' + encodeURIComponent(sid) : '';
      const r = await fetch(SHOP.bestellURL + (SHOP.bestellURL.includes('?') ? '&' : '?') + 't=' + Date.now() + live, { cache: 'no-store' });
      const d = await r.json();
      if (d && 'live' in d) showLive(d.live);
      if (d && d.sold) {
        soldRemote.clear(); d.sold.forEach((id) => soldRemote.add(String(id))); render(); leine();
        const gone = pruneCart();
        if (gone.length) {
          toast((gone.length === 1 ? '„' + ((byId(gone[0]) || {}).titel || 'Ein Teil') + '“ wurde verkauft' : gone.length + ' Teile wurden verkauft') + ' und aus deinem Warenkorb entfernt.');
          if (!$('#drawer').hidden && !$('#step-checkout').hidden) renderCart();
        }
      }
    } catch (e) { /* offline oder noch nicht eingerichtet */ }
  }

  // ---------- Drawer ----------
  let cur = null, lastFocus = null, cartFromItem = false;
  function step(name) {
    ['item', 'checkout', 'done'].forEach((s) => ($('#step-' + s).hidden = s !== name));
    $('#d-step').textContent = { item: 'Artikel', checkout: 'Warenkorb · Kasse', done: 'Bezahlt' }[name];
    $('#d-back').hidden = !(name === 'checkout' && cartFromItem);
    $('#step-' + name).scrollTop = 0;
  }
  function openDrawer() {
    if (!$('#drawer').hidden) return;
    $('#scrim').hidden = false; $('#drawer').hidden = false; document.body.style.overflow = 'hidden';
  }
  function openItem(id, from) {
    const p = byId(id); if (!p) return;
    cur = p; if (from) lastFocus = from;
    $('#carousel').innerHTML = p.bilder.map((src, i) => `<img src="${esc(src)}" alt="${esc(p.titel)} – Foto ${i + 1}">`).join('');
    $('#thumbs').innerHTML = p.bilder.length > 1 ? p.bilder.map((src, i) => `<button type="button" data-i="${i}" aria-label="Foto ${i + 1}"${i ? '' : ' aria-current="true"'}><img src="${esc(src)}" alt=""></button>`).join('') : '';
    const multi = p.bilder.length > 1;
    $('#g-prev').hidden = !multi; $('#g-next').hidden = !multi; $('#g-count').hidden = !multi;
    gal.n = p.bilder.length; gal.i = 0; updateGal();
    requestAnimationFrame(() => { $('#carousel').scrollLeft = 0; });
    $('#d-brand').textContent = p.marke + ' · ' + p.kategorie;
    $('#d-title').textContent = p.titel;
    $('#d-price').innerHTML = isSold(p) ? esc(euro(p.preis)) : priceHTML(p.preis);
    const specs = { 'Größe': p.groesse, 'Zustand': p.zustand, ...(p.masse || {}) };
    $('#d-specs').innerHTML = Object.entries(specs).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    $('#d-desc').textContent = p.beschreibung || '';
    $('#card-btn').hidden = false;
    renderActions(p);
    step('item'); openDrawer();
    $('#d-close').focus();
    history.replaceState(null, '', '#' + p.id);
  }
  function renderActions(p) {
    const box = $('#d-actions');
    if (isSold(p)) { box.innerHTML = '<div class="soldbox">Schon verkauft. Beim nächsten Drop lohnt es sich, schnell zu sein.</div>'; return; }
    if (inCart(p.id)) {
      box.innerHTML = `<button class="buy" type="button" data-act="cart">Im Warenkorb ✓ · Zur Kasse</button>
        <button class="buy ghost" type="button" data-act="more">Weiter stöbern</button>`;
    } else {
      box.innerHTML = `<button class="buy" type="button" data-act="add">In den Warenkorb · ${esc(euro(discounted() ? p.preis * (1 - currentRate()) : p.preis))}</button>
        <button class="buy ghost" type="button" data-act="now">Direkt kaufen</button>`;
    }
  }
  $('#d-actions').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]'); if (!b || !cur) return;
    const a = b.dataset.act;
    if (a === 'add') { if (addToCart(cur.id)) { toast('„' + cur.titel + '“ liegt im Warenkorb'); renderActions(cur); } }
    else if (a === 'now') { if (addToCart(cur.id)) openCart(true); }
    else if (a === 'cart') openCart(true);
    else if (a === 'more') closeDrawer();
  });

  // ---------- Galerie ----------
  const gal = { i: 0, n: 0 };
  function updateGal() {
    $('#g-count').textContent = (gal.i + 1) + ' / ' + gal.n;
    $('#g-prev').disabled = gal.i <= 0; $('#g-next').disabled = gal.i >= gal.n - 1;
    document.querySelectorAll('#thumbs button').forEach((t, j) => t.setAttribute('aria-current', String(j === gal.i)));
    const act = document.querySelector('#thumbs button[aria-current="true"]');
    if (act) act.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function goTo(i) {
    i = Math.max(0, Math.min(gal.n - 1, i)); const el = $('#carousel');
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' }); gal.i = i; updateGal();
  }
  $('#g-prev').addEventListener('click', () => goTo(gal.i - 1));
  $('#g-next').addEventListener('click', () => goTo(gal.i + 1));
  $('#thumbs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) goTo(+b.dataset.i); });
  $('#carousel').addEventListener('click', () => { if (gal.n > 1) goTo(gal.i + 1 < gal.n ? gal.i + 1 : 0); });
  let galT;
  $('#carousel').addEventListener('scroll', () => {
    clearTimeout(galT); galT = setTimeout(() => {
      const el = $('#carousel'); const i = Math.round(el.scrollLeft / el.clientWidth);
      if (i !== gal.i) { gal.i = i; updateGal(); }
    }, 60);
  }, { passive: true });
  document.addEventListener('keydown', (e) => {
    if ($('#drawer').hidden || $('#step-item').hidden) return;
    if (e.key === 'ArrowRight') goTo(gal.i + 1);
    if (e.key === 'ArrowLeft') goTo(gal.i - 1);
  });

  // ---------- Warenkorb-Ansicht ----------
  function openCart(fromItem) {
    cartFromItem = !!fromItem && !!cur;
    if (!fromItem) lastFocus = $('#cart-btn');
    pruneCart();
    renderCart();
    $('#c-err').textContent = '';
    step('checkout'); openDrawer();
    history.replaceState(null, '', '#warenkorb');
  }
  function totals(items) {
    const sub = items.reduce((s, p) => s + Number(p.preis), 0);
    const off = discounted() ? Math.round(sub * currentRate() * 100) / 100 : 0;
    return { sub, off, total: sub - off + SHIP };
  }
  function renderCart() {
    const items = cartItems().filter((p) => !isSold(p));
    const empty = !items.length;
    $('#cart-empty').hidden = !empty; $('#cart-pay').hidden = empty; $('#cartlist').hidden = empty;
    if (empty) return;
    $('#cartlist').innerHTML = items.map((p) => `<div class="crow">
        <button type="button" class="crow-open" data-open="${esc(p.id)}" aria-label="${esc(p.titel)} ansehen"><img src="${esc(p.bilder[0])}" alt=""></button>
        <div class="crow-t"><b>${esc(p.titel)}</b><span>Gr. ${esc(p.groesse)} · ${esc(p.zustand)}</span><span class="cp">${esc(euro(p.preis))}</span></div>
        <button type="button" class="rm" data-rm="${esc(p.id)}" aria-label="${esc(p.titel)} entfernen">✕</button>
      </div>`).join('');
    const t = totals(items);
    $('#sum').innerHTML = `<span>${items.length} Artikel</span><span>${euro(t.sub)}</span>
      ${t.off ? `<span class="disc">Code ${esc(code)} (−${activePercent()}&nbsp;%)</span><span class="disc">−${euro(t.off)}</span>` : ''}
      <span>Versand <small>(nur einmal)</small></span><span>${euro(SHIP)}</span>
      <span class="tot">Gesamt</span><span class="tot">${euro(t.total)}</span>`;
    const ci = $('#codeinfo');
    if (code && discounted()) {
      ci.hidden = false;
      ci.innerHTML = `✓ Gutschein <b>${esc(code)}</b> angewendet. Du sparst ${activePercent()} % auf den Warenwert.`;
    } else ci.hidden = true;
    const couponInput = $('#coupon-input');
    if (couponInput && document.activeElement !== couponInput) couponInput.value = code || '';
    const couponStatus = $('#coupon-status');
    if (couponStatus && code) {
      couponStatus.className = 'coupon-status success';
      couponStatus.textContent = 'Gutschein ' + code + ' ist ausgewählt.';
    }
    const btn = $('#pay-btn'); btn.disabled = false; btn.textContent = 'Zahlungspflichtig bestellen · ' + euro(t.total);
    $('#demo-note').hidden = LIVE;
  }
  $('#coupon-toggle').addEventListener('click', () => {
    const button = $('#coupon-toggle'), form = $('#coupon-form');
    const expanded = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!expanded)); form.hidden = expanded;
    if (!expanded) $('#coupon-input').focus();
  });
  async function applyCoupon() {
    const input = $('#coupon-input'), status = $('#coupon-status');
    const candidate = normalizedCode(input.value);
    if (!candidate) { status.className = 'coupon-status error'; status.textContent = 'Bitte gib einen Gutscheincode ein.'; return; }
    status.className = 'coupon-status'; status.textContent = 'Gutschein wird geprüft …';
    try {
      const res = await api({ action: 'validateCoupon', code: candidate });
      if (!res.ok || !res.valid) {
        status.className = 'coupon-status error';
        status.textContent = 'Dieser Gutscheincode ist ungültig, nicht aktiv oder bereits eingelöst.';
        return;
      }
      code = candidate; store.set('belo_code', code);
      status.className = 'coupon-status success'; status.textContent = 'Gutschein ausgewählt: ' + Number(res.prozent) + ' % Rabatt.';
      ticker(); render(); renderCart(); toast(Number(res.prozent) + ' % Rabattcode ausgewählt');
    } catch (e) {
      status.className = 'coupon-status error'; status.textContent = 'Gutschein konnte gerade nicht geprüft werden. Bitte erneut versuchen.';
    }
  }
  $('#coupon-apply').addEventListener('click', applyCoupon);
  $('#coupon-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); } });
  $('#cartlist').addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]');
    if (rm) { const p = byId(rm.dataset.rm); removeFromCart([rm.dataset.rm]); renderCart(); if (p) toast('„' + p.titel + '“ entfernt'); return; }
    const op = e.target.closest('[data-open]'); if (op) openItem(op.dataset.open);
  });
  $('#cart-btn').addEventListener('click', () => openCart(false));
  $('#cart-shop').addEventListener('click', () => { closeDrawer(); $('#shop').scrollIntoView({ behavior: 'smooth' }); });

  // ---------- Bezahlen (Stripe über dein Apps Script) ----------
  async function api(body) {
    const r = await fetch(SHOP.bestellURL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    return r.json();
  }
  const ERR = {
    verkauft: 'Zu spät: Ein Teil wurde gerade verkauft und aus deinem Warenkorb entfernt. Prüf kurz deinen Warenkorb.',
    unbekannt: 'Ein Teil in deinem Warenkorb ist gerade nicht kaufbar und wurde entfernt. Prüf kurz deinen Warenkorb.',
    leer: 'Dein Warenkorb ist leer.',
    zuviel: 'Maximal ' + MAX_CART + ' Teile pro Bestellung.',
    busy: 'Gerade ist viel los. Versuch es in ein paar Sekunden nochmal.',
    offen: 'Die Zahlung ist noch nicht abgeschlossen.',
    code: 'Der Rabattcode ist ungültig oder schon benutzt. Er wurde entfernt, du kannst ohne Rabatt bezahlen.'
  };
  const agreed = () => $('#c-agree').checked;
  $('#c-agree').addEventListener('change', () => { if (agreed()) $('#c-err').textContent = ''; });

  function finish(res) {
    const ids = res.ids || (res.id ? [res.id] : []);
    ids.forEach((id) => soldRemote.add(id));
    removeFromCart(ids); render(); leine();
    if (res.codeBenutzt) { code = null; store.set('belo_code', null); ticker(); }
    const items = ids.map(byId).filter(Boolean);
    $('#done-text').textContent = res.demo
      ? 'Demo-Modus: So sieht es nach einem Kauf aus. Mit verbundenem Stripe geht das Geld auf dein Konto und du bekommst eine Mail mit Name und Adresse.'
      : 'Deine Zahlung ist eingegangen. Eine Bestätigung ist per Mail unterwegs, dein Paket geht in 1–2 Werktagen raus.';
    const lines = items.length ? items.map((p) => `<div>${esc(p.titel)} · Gr. ${esc(p.groesse)}</div>`).join('') : `<div>${esc(res.titel || '')}</div>`;
    const ref = res.erstattet && res.erstattet.length
      ? `<div style="color:var(--bad)">Leider kurz vor dir verkauft und automatisch erstattet: ${esc(res.erstattet.join(', '))}</div>` : '';
    $('#done-card').innerHTML = `<div><span class="mono">Bestellnr.</span> <b>${esc(res.bestellnr)}</b></div>
      ${lines}<div><b>${euro(res.gesamt)}</b> bezahlt inkl. Versand</div>${ref}
      ${res.name ? `<div style="color:var(--muted)">Lieferung an ${esc(res.name)}${res.adresse ? ', ' + esc(res.adresse) : ''}</div>` : ''}`;
    step('done'); toast('Danke! Bestellung ' + res.bestellnr);
  }

  $('#pay-btn').addEventListener('click', async () => {
    const items = cartItems().filter((p) => !isSold(p));
    if (!items.length) { renderCart(); return; }
    const t = totals(items);
    if (!agreed()) { $('#c-err').textContent = 'Bitte bestätige zuerst die Checkbox.'; return; }
    const btn = $('#pay-btn'); btn.disabled = true; btn.textContent = 'Weiter zur Bezahlung …';
    if (!LIVE) {
      await new Promise((r) => setTimeout(r, 900));
      finish({ demo: true, bestellnr: 'DEMO-0001', gesamt: t.total, name: 'Max Muster', adresse: 'Musterweg 1, 50667 Köln', ids: items.map((p) => p.id) });
      return;
    }
    try {
      const body = { action: 'create', ids: items.map((p) => p.id) };
      if (discounted()) body.code = code;
      const res = await api(body);
      if (res.ok && res.url) { location.href = res.url; return; }
      if ((res.error === 'verkauft' || res.error === 'unbekannt') && res.ids && res.ids.length) {
        if (res.error === 'verkauft') res.ids.forEach((id) => soldRemote.add(id));
        removeFromCart(res.ids); renderCart();
      }
      if (res.error === 'code') { code = null; store.set('belo_code', null); ticker(); render(); }
      $('#c-err').textContent = ERR[res.error] || 'Die Bezahlung konnte nicht gestartet werden. Versuch es gleich nochmal.';
    } catch (e) { $('#c-err').textContent = 'Keine Verbindung. Versuch es gleich nochmal.'; }
    if (!$('#cart-pay').hidden) renderCart();
  });
  $('#d-back').addEventListener('click', () => { if (cur) openItem(cur.id); });

  // Rückkehr von der Stripe-Bezahlseite: ?bezahlt=cs_...
  async function handleReturn() {
    const sid = new URLSearchParams(location.search).get('bezahlt');
    if (!sid || !LIVE) return false;
    history.replaceState(null, '', location.pathname);
    cartFromItem = false; step('done');
    $('#done-text').textContent = 'Zahlung wird bestätigt …'; $('#done-card').innerHTML = '';
    openDrawer();
    for (let i = 0; i < 4; i++) {
      try {
        const res = await api({ action: 'confirm', session: sid });
        if (res.ok) { finish(res); return true; }
        if (res.error === 'verkauft') {
          if (res.ids) { res.ids.forEach((id) => soldRemote.add(id)); removeFromCart(res.ids); render(); }
          $('#done-text').textContent = 'Deine Teile wurden kurz vor dir verkauft. Dein Geld wird automatisch erstattet, du bekommst eine Mail.';
          return true;
        }
      } catch (e) {}
      await new Promise((r) => setTimeout(r, 2500));
    }
    $('#done-text').textContent = 'Danke! Deine Zahlung wird noch verarbeitet. Die Bestätigung kommt in wenigen Minuten per Mail.';
    return true;
  }

  function closeDrawer() {
    $('#scrim').hidden = true; $('#drawer').hidden = true; document.body.style.overflow = '';
    history.replaceState(null, '', location.pathname + location.search);
    if (lastFocus && document.body.contains(lastFocus)) lastFocus.focus();
  }
  $('#d-close').addEventListener('click', closeDrawer);
  $('#done-close').addEventListener('click', closeDrawer);
  $('#scrim').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#drawer').hidden) closeDrawer(); });

  let tt;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 3200); }
  function copy(text) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject())
      .then(() => toast('Code kopiert')).catch(() => toast('Dein Code: ' + text));
  }


  /* ==========================================================
     HOLO-SAMMELKARTE: jedes Teil als holografische Karte
     ========================================================== */
  let tcP = null, tcFlip = 0, gyroOn = false;
  const tc = $('#tc'), tcWrap = $('#tc-wrap');
  function cardNo(p) { return 'Nº ' + String(PRODUKTE.indexOf(p) + 1).padStart(3, '0'); }
  function shortZustand(z) { z = String(z || ''); const m = z.match(/\d+\s*\/\s*10/); if (m) return m[0].replace(/\s/g, ''); if (/neu/i.test(z)) return 'Neu'; return z.split(/[\s–-]/)[0]; }
  function openCard(p) {
    tcP = p; tcFlip = 0; tc.style.setProperty('--flip', '0deg'); tilt(0, 0);
    const layers = '<span class="tc-holo"></span><span class="tc-glare"></span>';
    $('#tc-front').innerHTML = `<div class="tc-in">
        <div class="tc-head"><span>${esc(p.marke)}</span><span>${cardNo(p)}</span></div>
        <div class="tc-pic"><img src="${esc(p.bilder[0])}" alt="${esc(p.titel)}"><div class="tc-one">1/1<small>EINZEL</small></div></div>
        <div class="tc-name">${esc(p.titel)}</div>
        <div class="tc-stats"><div><small>Größe</small><b>${esc(p.groesse)}</b></div><div><small>Zustand</small><b>${esc(shortZustand(p.zustand))}</b></div><div><small>Preis</small><b>${esc(euro(p.preis))}</b></div></div>
      </div>${layers}`;
    const specs = { 'Größe': p.groesse, 'Zustand': p.zustand, ...(p.masse || {}) };
    $('#tc-back').innerHTML = `<div class="tc-in">
        <h4>${esc(SHOP.name)} · Datenblatt</h4>
        <dl>${Object.entries(specs).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        <div class="tc-big">${cardNo(p)}<br>1 von 1</div>
        <div class="tc-foot">${esc(p.marke)} · ${esc(p.kategorie)}${isSold(p) ? ' · Verkauft' : ''}</div>
      </div>${layers}`;
    tcWrap.hidden = false;
    $('#tc-gyro').hidden = !(window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') || gyroOn;
    if (!reduceMotion && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') startGyro();
    $('#tc-close').focus();
  }
  function closeCard() { tcWrap.hidden = true; }
  // x, y von -1 bis 1
  function tilt(x, y) {
    x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y));
    tc.style.setProperty('--ry', (x * 16).toFixed(2) + 'deg'); tc.style.setProperty('--rx', (-y * 14).toFixed(2) + 'deg');
    tc.style.setProperty('--px', (50 + x * 45).toFixed(1) + '%'); tc.style.setProperty('--py', (50 + y * 45).toFixed(1) + '%');
    tc.style.setProperty('--gx', (50 + x * 50).toFixed(1) + '%'); tc.style.setProperty('--gy', (35 + y * 50).toFixed(1) + '%');
  }
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let downAt = null;
  $('#tc-stage').addEventListener('pointermove', (e) => {
    if (gyroOn && e.pointerType === 'touch') return;
    const r = $('#tc-stage').getBoundingClientRect();
    tilt(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
  });
  $('#tc-stage').addEventListener('pointerleave', () => { if (!gyroOn) tilt(0, 0); });
  $('#tc-stage').addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
  $('#tc-stage').addEventListener('pointerup', (e) => {
    if (downAt && Math.abs(e.clientX - downAt.x) + Math.abs(e.clientY - downAt.y) < 12) {
      tcFlip += 180; tc.classList.add('flipping'); tc.style.setProperty('--flip', tcFlip + 'deg');
      setTimeout(() => tc.classList.remove('flipping'), 700);
    }
    downAt = null;
  });
  let base = null;
  function onOrient(e) {
    if (tcWrap.hidden || e.gamma == null) return;
    if (!base) base = { b: e.beta, g: e.gamma };
    tilt((e.gamma - base.g) / 25, (e.beta - base.b) / 25);
  }
  function startGyro() { if (gyroOn) return; gyroOn = true; base = null; window.addEventListener('deviceorientation', onOrient); }
  $('#tc-gyro').addEventListener('click', async () => {
    try { const r = await DeviceOrientationEvent.requestPermission(); if (r === 'granted') { startGyro(); $('#tc-gyro').hidden = true; } else toast('Ohne Sensor: einfach mit dem Finger über die Karte wischen.'); }
    catch (err) { toast('Ohne Sensor: einfach mit dem Finger über die Karte wischen.'); }
  });
  $('#card-btn').addEventListener('click', () => { if (cur) openCard(cur); });
  $('#tc-close').addEventListener('click', closeCard);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !tcWrap.hidden) { e.stopImmediatePropagation(); closeCard(); } }, true);

  // ---------- Start ----------
  updateBadge();
  render();
  leine();
  syncSold().then(async () => {
    if (await handleReturn()) return;
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === 'warenkorb') openCart(false);
    else if (h && PRODUKTE.some((p) => p.id === h)) openItem(h);
  });
  setInterval(syncSold, 10000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncSold(); });
})();
