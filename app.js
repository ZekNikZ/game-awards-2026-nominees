/* =========================================================================
   THE GAME AWARDS 2026 - NOMINEE DISPLAY
   Vanilla JS, no modules, no network. Works from file://.
   ========================================================================= */
(function () {
  'use strict';

  /* ===================== TIMING + TUNING CONSTANTS =====================
     Query-string overrides (seconds unless noted), for testing:
       ?slide=7    start at the 7th nominee overall (1-based)
       ?dwell=7    seconds per nominee
       ?catdwell=16 seconds per category in category view
       ?view=cat   start in category view (?cat=4 picks the category)
       ?idle=30    seconds of no input before auto-advance resumes
       ?fade=0.9   crossfade seconds                                      */
  var DWELL_MS          = 7000;   // time on each nominee
  var CAT_DWELL_MS      = 16000;  // time on each category in category view
  var IDLE_MS           = 30000;  // no-input time before cycling resumes (also ends a pause)
  var FADE_MS           = 900;    // crossfade between nominees
  var FADE_CAT_MS       = 1300;   // crossfade when the category changes
  var HINT_MS           = 6000;   // key hint stays visible this long
  var CURSOR_HIDE_MS    = 3000;   // hide cursor after this long without mouse movement
  var PRELOAD_AHEAD     = 3;      // slides preloaded ahead
  var PRELOAD_BEHIND    = 1;      // slides preloaded behind
  var PRELOAD_CACHE_MAX = 24;     // max image objects held for preloading
  var RESIZE_DEBOUNCE   = 120;
  var MAX_UPSCALE       = 1.25;   // art is never shown larger than this x its pixel size (scaled with screen height)
  var SHOW_TITLE_LOGO   = false;  // the big serif name already carries the title; logos are redundant and often dark-on-dark

  /* ===== BRAND LOGO SLOT =====
     Official logo files live in assets/brand/. The first candidate that loads is used
     (TGA_DATA.brandLogo wins if present). If none load, "THE GAME AWARDS" text shows. */
  var BRAND_LOGO_CANDIDATES = [
    'assets/brand/tga-2026-logo-white.svg',
    'assets/brand/tga-2026-logo-gold.svg',
    'assets/brand/tga-2026-logo-gold.png'
  ];

  /* ---------------------------------------------------------------- setup */
  var q = new URLSearchParams(location.search);
  function secs(name, fallbackMs) {
    var v = parseFloat(q.get(name));
    return isFinite(v) && v >= 0 ? v * 1000 : fallbackMs;
  }
  DWELL_MS = Math.max(300, secs('dwell', DWELL_MS));
  IDLE_MS = secs('idle', IDLE_MS);
  CAT_DWELL_MS = Math.max(300, secs('catdwell', CAT_DWELL_MS));
  FADE_MS = secs('fade', FADE_MS);
  FADE_CAT_MS = Math.max(FADE_MS, secs('fade', FADE_CAT_MS));

  var root = document.documentElement;
  root.style.setProperty('--dwell', DWELL_MS + 'ms');
  root.style.setProperty('--fade', FADE_MS + 'ms');
  root.style.setProperty('--fade-cat', FADE_CAT_MS + 'ms');

  var $ = function (id) { return document.getElementById(id); };
  var app = $('app'), slidesEl = $('slides'), catNameEl = $('cat-name'),
      posCur = $('pos-cur'), posTotal = $('pos-total'), stateText = $('state-text'),
      railList = $('rail-list'), progressFill = $('progress-fill'), sweepEl = $('sweep'),
      hintEl = $('hint'), brandImg = $('brand-img'), viewBtn = $('viewbtn'), viewBtnText = $('viewbtn-t'),
      categoryButton = $('category-button'), categoryList = $('category-list'),
      hLR = $('h-lr'), hUD = $('h-ud');

  var portraitMQ = window.matchMedia('(max-aspect-ratio: 1/1)');

  /* ------------------------------------------------------------ data */
  var D = window.TGA_DATA || {};
  var cats = [], flat = [], catStart = [];
  (Array.isArray(D.categories) ? D.categories : []).forEach(function (c) {
    var noms = (Array.isArray(c && c.nominees) ? c.nominees : []).filter(function (n) { return n && n.name; });
    if (noms.length) cats.push({ id: c.id, name: String(c.name || ''), description: c.description || '', nominees: noms });
  });
  cats.forEach(function (c, ci) {
    catStart[ci] = flat.length;
    c.nominees.forEach(function (nom, ni) { flat.push({ c: ci, n: ni, nom: nom, cat: c }); });
  });
  if (D.year) document.title = 'The Game Awards ' + D.year + ' - Nominees';

  if (!flat.length) { categoryButton.disabled = true; $('empty').hidden = false; return; }

  posTotal.textContent = cats.length;

  /* ---------------------------------------------------------- state */
  var cur = -1;                 // flat index of the current nominee (kept while in category view)
  var view = 'nominee';         // 'nominee' | 'cat'
  var ccat = 0;                 // current category index (category view)
  var mode = 'auto';            // 'auto' | 'manual' | 'paused'
  var layerCur = null, layerPrev = null;
  var railCat = -1;
  var slideTimer = 0, idleTimer = 0, tickTimer = 0, hintTimer = 0, cursorTimer = 0, resizeTimer = 0;
  var idleDeadline = 0;
  var wakeLock = null;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function mod(a, n) { return ((a % n) + n) % n; }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function uPx() { return window.innerHeight / 100; }

  /* ------------------------------------------------------- preloading */
  var cache = new Map();
  function preload(src, decode) {
    if (!src) return;
    if (cache.has(src)) return;
    var im = new Image();
    im.decoding = 'async';
    im.src = src;
    if (decode && im.decode) im.decode().catch(function () {});
    cache.set(src, im);
    if (cache.size > PRELOAD_CACHE_MAX) cache.delete(cache.keys().next().value);
  }
  function preloadAround(idx) {
    for (var k = -PRELOAD_BEHIND; k <= PRELOAD_AHEAD; k++) {
      if (k === 0) continue;
      var nom = flat[mod(idx + k, flat.length)].nom;
      preload(nom.image, k === 1);
      preload(nom.background, k === 1);
      preload(nom.logo, false);
    }
  }

  /* --------------------------------------------------- slide building */
  function kindOf(nom) {
    if (nom.imageKind === 'cover' || nom.imageKind === 'photo' || nom.imageKind === 'logo') return nom.imageKind;
    if (nom.type === 'person' || nom.type === 'creator') return 'photo';
    if (nom.type === 'team') return 'logo';
    return 'cover';
  }
  function initials(name) {
    var words = String(name).replace(/[^A-Za-z0-9À-ɏ ]+/g, ' ').split(/\s+/).filter(Boolean);
    if (!words.length) return '?';
    var skip = { the: 1, of: 1, a: 1, an: 1, and: 1 };
    var sig = words.filter(function (w) { return !skip[w.toLowerCase()]; });
    if (!sig.length) sig = words;
    if (sig.length === 1) return sig[0].slice(0, 2).toUpperCase();
    return sig.slice(0, 3).map(function (w) { return w[0]; }).join('').toUpperCase();
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function setupBackground(wrap, nom) {
    var chain = [];
    if (nom.background) chain.push({ src: nom.background, blur: false });
    if (nom.image) chain.push({ src: nom.image, blur: true });
    (function tryNext(i) {
      if (i >= chain.length) return;
      var img = new Image();
      img.className = 'bg-img';
      img.alt = '';
      img.decoding = 'async';
      img.onload = function () {
        img.onload = img.onerror = null;
        wrap.classList.toggle('blurred', chain[i].blur);
        wrap.appendChild(img);
        void img.offsetWidth;
        img.classList.add('ready');
      };
      img.onerror = function () { img.onload = img.onerror = null; tryNext(i + 1); };
      img.src = chain[i].src;
    })(0);
  }

  function buildSlide(entry, catChanged) {
    var nom = entry.nom, kind = kindOf(nom);
    var slide = el('div', 'slide' + (catChanged ? ' cat' : ''));
    slide.style.setProperty('--push', Math.round(DWELL_MS * 1.7 + FADE_CAT_MS) + 'ms');

    var bg = el('div', 'bg');
    setupBackground(bg, nom);
    slide.appendChild(bg);
    slide.appendChild(el('div', 'shade'));
    slide.appendChild(el('div', 'beams'));
    slide.appendChild(el('div', 'spot'));

    var content = el('div', 'content');
    var hero = el('div', 'hero');
    var frame = el('div', 'frame k-' + kind + (nom.plate === 'dark' ? ' plate-dark' : ''));
    hero.appendChild(frame);

    var rec = { slide: slide, hero: hero, frame: frame, kind: kind, ratio: kind === 'logo' ? 1.6 : 0.78, dead: false };

    function showFallback() {
      frame.textContent = '';
      var fb = el('div', 'fb');
      fb.appendChild(el('div', 'mono', initials(nom.name)));
      fb.appendChild(el('div', 'ty', nom.type || 'nominee'));
      frame.appendChild(fb);
      rec.ratio = kind === 'logo' ? 1.6 : 0.78;
      sizeFrame(rec);
      frame.classList.add('ready');
    }
    if (nom.image) {
      var art = new Image();
      art.className = 'art';
      art.alt = '';
      art.decoding = 'async';
      art.onload = function () {
        art.onload = art.onerror = null;
        var r = art.naturalWidth / (art.naturalHeight || 1);
        rec.natW = art.naturalWidth; rec.natH = art.naturalHeight;
        if (kind === 'cover') rec.ratio = clamp(r, 0.6, 2.2);
        else if (kind === 'photo') rec.ratio = clamp(r, 0.7, 1.0);
        else rec.ratio = 1.6;
        frame.appendChild(art);
        sizeFrame(rec);
        void frame.offsetWidth;
        frame.classList.add('ready');
      };
      art.onerror = function () { art.onload = art.onerror = null; showFallback(); };
      art.src = nom.image;
    } else {
      showFallback();
    }

    var text = el('div', 'text');
    var count = entry.cat.nominees.length;
    text.appendChild(el('div', 'kicker', 'Nominee ' + (entry.n + 1) + ' of ' + count));
    var tl = null;
    if (SHOW_TITLE_LOGO && nom.logo && nom.logo !== nom.image) {
      tl = new Image();
      tl.className = 'title-logo';
      tl.alt = '';
      tl.hidden = true;
      tl.onload = function () { tl.hidden = false; if (!rec.dead) fitText(rec); };
      tl.onerror = function () { tl.remove(); if (!rec.dead) fitText(rec); };
      tl.src = nom.logo;
      text.appendChild(tl);
    }
    rec.name = el('h2', 'name', nom.name);
    text.appendChild(rec.name);
    var sub = el('div', 'sub', nom.subtitle || '');
    var rule = el('div', 'rule' + (nom.subtitle ? '' : ' nosub'));
    text.appendChild(rule);
    text.appendChild(sub);
    rec.text = text; rec.sub = sub;

    content.appendChild(hero);
    content.appendChild(text);
    slide.appendChild(content);
    return rec;
  }

  function sizeFrame(rec) {
    if (rec.dead || !rec.hero || !rec.hero.isConnected) return;
    var m = uPx() * (rec.kind === 'logo' ? 0.8 : 2.4);
    var portrait = portraitMQ.matches;
    var bh = rec.hero.clientHeight, bw;
    if (portrait) {
      rec.hero.style.width = '';
      bw = rec.hero.clientWidth;
    } else {
      // hero column hugs the art so the text column gets the remaining width
      var content = rec.hero.parentNode, cs = getComputedStyle(content);
      var inner = content.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      bw = inner * 0.56;
    }
    bw = Math.max(40, bw - 2 * m); bh = Math.max(40, bh - 2 * m);
    if (rec.natH && rec.kind !== 'logo') {   // small source art: show smaller, framed, over the blurred backdrop
      var cap = MAX_UPSCALE * uPx() / 10.8;
      bw = Math.min(bw, rec.natW * cap); bh = Math.min(bh, rec.natH * cap);
    }
    var w = bw, h = w / rec.ratio;
    if (h > bh) { h = bh; w = h * rec.ratio; }
    rec.frame.style.width = Math.round(w) + 'px';
    rec.frame.style.height = Math.round(h) + 'px';
    if (!portrait) rec.hero.style.width = Math.round(w + 2 * m) + 'px';
  }

  function fit(elm, startU, minU) {
    var s = startU;
    for (var i = 0; i < 40; i++) {
      elm.style.fontSize = 'calc(var(--u) * ' + s.toFixed(2) + ')';
      // tolerance: glyph ascent/descent can exceed a tight line-height without any real overflow
      var tol = parseFloat(getComputedStyle(elm).fontSize) * 0.12 + 1;
      if (elm.scrollHeight <= elm.clientHeight + tol && elm.scrollWidth <= elm.clientWidth + 1) return;
      if (s <= minU) return;
      s = Math.max(minU, s * 0.94);
    }
  }

  function fitText(rec) {
    if (rec.dead || !rec.text.isConnected) return;
    var portrait = portraitMQ.matches;
    var t = rec.text;
    rec.name.style.maxHeight = 'none';
    rec.name.style.maxHeight = '';
    fit(rec.sub, portrait ? 2.4 : 3.1, 2.1);
    var gap = parseFloat(getComputedStyle(t).rowGap) || 0;
    var used = 0, n = 0;
    for (var i = 0; i < t.children.length; i++) {
      var ch = t.children[i];
      if (ch === rec.name || ch.hidden) continue;
      if (getComputedStyle(ch).display === 'none') continue;
      used += ch.offsetHeight; n++;
    }
    var avail = t.clientHeight - used - gap * n;
    rec.name.style.maxHeight = Math.max(avail, uPx() * 6) + 'px';
    fit(rec.name, portrait ? 5.8 : 8.6, 2.4);
  }

  function fitAll() {
    if (layerCur && layerCur.view === 'cat') sizeCat(layerCur);
    else {
      sizeFrame(layerCur || { dead: true });
      if (layerCur) fitText(layerCur);
    }
    if (layerPrev && layerPrev.view !== 'cat') sizeFrame(layerPrev);
    fitHeader();
  }

  function fitHeader() {
    fit(catNameEl, portraitMQ.matches ? 4.2 : 6, 2.4);
  }

  /* ------------------------------------------------------ layers */
  function removeLayer(rec) {
    if (!rec || rec.dead) return;
    rec.dead = true;
    clearTimeout(rec.timer);
    if (rec.slide.parentNode) rec.slide.parentNode.removeChild(rec.slide);
  }

  /* -------------------------------------------------------- rail */
  function buildRail(ci) {
    railList.textContent = '';
    var c = cats[ci];
    c.nominees.forEach(function (nom, ni) {
      var kind = kindOf(nom);
      var li = el('li', 'cell');
      li.dataset.i = String(catStart[ci] + ni);
      var th = el('div', 'thumb k-' + kind + (nom.plate === 'dark' ? ' plate-dark' : ''));
      function tfb() { th.textContent = ''; th.appendChild(el('div', 'tfb', initials(nom.name))); }
      if (nom.image) {
        var im = new Image();
        im.alt = ''; im.decoding = 'async';
        im.onerror = function () { im.onerror = null; tfb(); };
        im.src = nom.image;
        th.appendChild(im);
      } else tfb();
      li.appendChild(th);
      li.appendChild(el('div', 'cname', nom.name));
      railList.appendChild(li);
    });
    railCat = ci;
  }

  function markRail(ni) {
    var cells = railList.children;
    for (var i = 0; i < cells.length; i++) cells[i].classList.toggle('active', i === ni);
  }

  /* ---------------------------------------------------- navigation */
  /** Fade the previous layer out, put rec on top. Keeps at most two layers alive. */
  function pushLayer(rec) {
    if (layerPrev) { removeLayer(layerPrev); layerPrev = null; }
    if (layerCur) {
      var old = layerCur;
      old.slide.classList.remove('in', 'cur');
      old.slide.classList.add('out');
      old.timer = setTimeout(function () { removeLayer(old); if (layerPrev === old) layerPrev = null; }, FADE_CAT_MS + 200);
      layerPrev = old;
    }
    layerCur = rec;
    rec.slide.classList.add('cur');
    slidesEl.appendChild(rec.slide);
    if (rec.view === 'cat') sizeCat(rec); else { sizeFrame(rec); fitText(rec); }
    void rec.slide.offsetWidth;
    rec.slide.classList.add('in');
  }

  function setHash() {
    try { history.replaceState(null, '', view === 'cat' ? '#c' + (ccat + 1) : '#c' + (flat[cur].c + 1) + 'n' + (flat[cur].n + 1)); } catch (e) {}
  }

  function render(idx, force) {
    var entry = flat[idx];
    var first = cur < 0;
    var catChanged = first || force || layerCur && layerCur.view === 'cat' || flat[cur].c !== entry.c;
    cur = idx;

    pushLayer(buildSlide(entry, catChanged));

    // header
    posCur.textContent = entry.c + 1;
    if (catChanged) {
      catNameEl.textContent = entry.cat.name;
      fitHeader();
      catNameEl.classList.remove('swap'); void catNameEl.offsetWidth; catNameEl.classList.add('swap');
      if (!first && !reduceMotion) { sweepEl.classList.remove('go'); void sweepEl.offsetWidth; sweepEl.classList.add('go'); }
    }
    if (railCat !== entry.c) buildRail(entry.c);
    markRail(entry.n);

    setHash();
    preloadAround(idx);
  }

  /* ------------------------------------------------ category view */
  var CV_ASPECT = 0.7;   // art box width / height, identical for every nominee in the view

  function buildCatSlide(ci) {
    var c = cats[ci];
    var slide = el('div', 'slide cv cat');
    slide.appendChild(el('div', 'cvbg'));
    slide.appendChild(el('div', 'cvshade'));
    slide.appendChild(el('div', 'beams'));
    var head = el('div', 'cv-head');
    var title = el('h2', 'cv-title', c.name);
    head.appendChild(title);
    head.appendChild(el('div', 'rule'));
    slide.appendChild(head);
    var grid = el('div', 'cv-grid');
    slide.appendChild(grid);
    var rec = { slide: slide, view: 'cat', ci: ci, title: title, head: head, grid: grid, cards: [], n: c.nominees.length, box: null, dead: false };
    c.nominees.forEach(function (nom, ni) {
      var kind = kindOf(nom);
      var card = el('div', 'cv-card');
      card.dataset.i = String(catStart[ci] + ni);
      card.style.setProperty('--i', ni);
      var art = el('div', 'cv-art k-' + kind + (nom.plate === 'dark' ? ' plate-dark' : ''));
      var txt = el('div', 'cv-text');
      txt.appendChild(el('div', 'cv-name', nom.name));
      if (nom.subtitle) txt.appendChild(el('div', 'cv-sub', nom.subtitle));
      card.appendChild(art); card.appendChild(txt);
      grid.appendChild(card);
      var cr = { card: card, art: art, txt: txt, kind: kind, nom: nom, img: null, blur: null, nw: 0, nh: 0 };
      rec.cards.push(cr);
      function fb() {
        art.textContent = '';
        var f = el('div', 'fb');
        f.appendChild(el('div', 'mono', initials(nom.name)));
        art.appendChild(f);
        art.classList.add('ready');
      }
      if (!nom.image) { fb(); return; }
      var img = new Image();
      img.className = 'cv-img'; img.alt = ''; img.decoding = 'async';
      img.onload = function () {
        img.onload = img.onerror = null;
        if (rec.dead) return;
        cr.nw = img.naturalWidth; cr.nh = img.naturalHeight || 1;
        if (kind !== 'logo') {
          cr.blur = el('div', 'cv-blur');
          cr.blur.style.backgroundImage = 'url("' + nom.image + '")';
          art.appendChild(cr.blur);
        }
        art.appendChild(img);
        cr.img = img;
        layoutCard(rec, cr);
        void art.offsetWidth;
        art.classList.add('ready');
      };
      img.onerror = function () { img.onload = img.onerror = null; fb(); };
      img.src = nom.image;
    });
    return rec;
  }

  /** Decide how one image sits in its (equal-size) art box. Small art is shown smaller, framed over its own blur. */
  function layoutCard(rec, cr) {
    if (rec.dead || !rec.box || !cr.img) return;
    var bw = rec.box.aw, bh = rec.box.ah, s = MAX_UPSCALE * uPx() / 10.8, im = cr.img, mode, sc;
    if (cr.kind === 'logo') {
      mode = 'logo';
      sc = Math.min(bw * 0.8 / cr.nw, bh * 0.8 / cr.nh);
    } else {
      var r = cr.nw / cr.nh, rMax = cr.kind === 'photo' ? 1.2 : 0.95;
      var coverScale = Math.max(bw / cr.nw, bh / cr.nh);
      if (r >= 0.55 && r <= rMax && coverScale <= s) mode = 'cover';
      else { mode = 'contain'; sc = Math.min(bw / cr.nw, bh / cr.nh, s); }
    }
    cr.art.classList.remove('m-cover', 'm-contain', 'm-logo');
    cr.art.classList.add('m-' + mode);
    if (mode === 'cover') { im.style.width = im.style.height = ''; }
    else { im.style.width = Math.round(cr.nw * sc) + 'px'; im.style.height = Math.round(cr.nh * sc) + 'px'; }
  }

  function sizeCat(rec) {
    if (!rec || rec.dead || !rec.slide.isConnected) return;
    var portrait = portraitMQ.matches, u = uPx(), n = rec.n;
    var W = rec.grid.clientWidth, H = rec.grid.clientHeight;
    var gap = u * 2.4, textH = u * (portrait ? 12 : 15.5), pad = u * 1.2, ah, aw;
    if (portrait) {
      var colW = (W - 2 * gap) / 3, rowH = (H - gap) / 2;
      ah = Math.min(colW / CV_ASPECT, rowH - textH - pad);
    } else {
      var cW = (W - (n - 1) * gap) / n;
      ah = Math.min(cW / CV_ASPECT, H - textH - pad);
    }
    ah = Math.floor(Math.max(60, ah)); aw = Math.floor(ah * CV_ASPECT);
    rec.box = { aw: aw, ah: ah };
    rec.grid.style.gap = Math.round(gap) + 'px';
    rec.grid.style.width = portrait ? (3 * aw + 2 * Math.round(gap) + 2) + 'px' : '';
    rec.cards.forEach(function (cr) {
      cr.card.style.width = aw + 'px';
      cr.art.style.width = aw + 'px'; cr.art.style.height = ah + 'px';
      cr.txt.style.height = Math.round(textH) + 'px';
      layoutCard(rec, cr);
      fit(cr.txt, portrait ? 2.5 : 3.0, 1.5);
    });
    fit(rec.title, portrait ? 7.2 : 10.5, 3.6);
  }

  function renderCat(ci) {
    ccat = ci;
    pushLayer(buildCatSlide(ci));
    posCur.textContent = ci + 1;
    catNameEl.textContent = cats[ci].name;
    setHash();
  }

  function goCat(c) {
    c = mod(c, cats.length);
    if (view === 'cat' && c === ccat && layerCur && layerCur.view === 'cat') return;
    renderCat(c);
  }

  function updateViewUi() {
    app.dataset.view = view;
    viewBtnText.textContent = view === 'cat' ? 'One nominee at a time' : 'All nominees in category';
    hLR.firstChild.innerHTML = view === 'cat' ? '&larr; &rarr; &uarr; &darr;' : '&larr; &rarr;';
    hLR.lastChild.textContent = view === 'cat' ? 'Category' : 'Nominee';
    hUD.hidden = view === 'cat';
  }

  function setView(v, idx) {
    if (v === 'cat') {
      if (view === 'cat') return;
      view = 'cat';
      updateViewUi();
      renderCat(flat[cur].c);
    } else {
      if (view !== 'cat' && idx == null) return;
      var i = idx != null ? idx : (flat[cur].c === ccat ? cur : catStart[ccat]);
      view = 'nominee';
      updateViewUi();
      render(i, true);
    }
  }

  function go(idx) {
    idx = mod(idx, flat.length);
    if (idx === cur) return;
    render(idx);
  }
  function goCategory(delta) {
    var c = mod(flat[cur].c + delta, cats.length);
    go(catStart[c]);
  }

  /* ------------------------------------------------- category picker */
  var categoryIndex = 0;
  var categoryOptions = cats.map(function (cat, ci) {
    var option = el('div', 'category-option');
    option.id = 'category-option-' + ci;
    option.dataset.index = ci;
    option.setAttribute('role', 'option');
    option.appendChild(el('span', 'category-number', String(ci + 1).padStart(2, '0')));
    option.appendChild(el('span', 'category-label', cat.name));
    var check = el('span', 'category-check', '✓');
    check.setAttribute('aria-hidden', 'true');
    option.appendChild(check);
    categoryList.appendChild(option);
    return option;
  });

  function highlightCategory(index) {
    categoryOptions[categoryIndex].classList.remove('highlight');
    categoryIndex = clamp(index, 0, cats.length - 1);
    var option = categoryOptions[categoryIndex];
    option.classList.add('highlight');
    categoryList.setAttribute('aria-activedescendant', option.id);
    option.scrollIntoView({ block: 'nearest' });
  }

  function openCategoryList() {
    var current = view === 'cat' ? ccat : flat[cur].c;
    categoryOptions.forEach(function (option, ci) {
      option.setAttribute('aria-selected', String(ci === current));
    });
    categoryList.hidden = false;
    categoryButton.setAttribute('aria-expanded', 'true');
    clearTimeout(cursorTimer);
    document.body.classList.remove('hide-cursor');
    userInput();
    categoryList.focus({ preventScroll: true });
    highlightCategory(current);
  }

  function closeCategoryList() {
    if (categoryList.hidden) return;
    categoryList.blur();
    categoryButton.blur();
    categoryList.hidden = true;
    categoryList.removeAttribute('aria-activedescendant');
    categoryButton.setAttribute('aria-expanded', 'false');
    hideCursorLater();
  }

  function chooseCategory(ci) {
    closeCategoryList();
    enterHold('manual');
    showHint();
    if (view === 'cat') goCat(ci); else go(catStart[ci]);
  }

  function categoryListKey(e) {
    var columns = Number(getComputedStyle(categoryList).getPropertyValue('--category-columns'));
    armIdle();
    switch (e.key) {
      case 'ArrowRight': highlightCategory(categoryIndex + 1); break;
      case 'ArrowLeft': highlightCategory(categoryIndex - 1); break;
      case 'ArrowDown': highlightCategory(categoryIndex + columns); break;
      case 'ArrowUp': highlightCategory(categoryIndex - columns); break;
      case 'Home': highlightCategory(0); break;
      case 'End': highlightCategory(cats.length - 1); break;
      case 'Enter': if (!e.repeat) chooseCategory(categoryIndex); break;
      case 'Escape': closeCategoryList(); break;
      case 'c': case 'C': if (!e.repeat) closeCategoryList(); break;
      case 'Tab': closeCategoryList(); return;
      default: break;
    }
    e.preventDefault();
  }

  /* ------------------------------------------------ auto / idle logic */
  function stopProgress() { progressFill.classList.remove('run'); }
  function startProgress() {
    progressFill.classList.remove('run');
    void progressFill.offsetWidth;
    progressFill.classList.add('run');
  }

  function schedule() {
    clearTimeout(slideTimer);
    if (mode !== 'auto' || document.hidden || !categoryList.hidden) { stopProgress(); return; }
    var dwell = view === 'cat' ? CAT_DWELL_MS : DWELL_MS;
    root.style.setProperty('--dwell', dwell + 'ms');
    startProgress();
    slideTimer = setTimeout(function () {
      if (mode !== 'auto') return;
      if (view === 'cat') goCat(ccat + 1); else go(cur + 1);
      schedule();
    }, dwell);
  }

  function updateState() {
    if (mode === 'auto') { stateText.textContent = 'Auto'; return; }
    var s = Math.max(0, Math.ceil((idleDeadline - Date.now()) / 1000));
    stateText.textContent = (mode === 'paused' ? 'Paused' : 'Manual') + ' · auto in ' + s + 's';
  }

  function armIdle() {
    clearTimeout(idleTimer);
    idleDeadline = Date.now() + IDLE_MS;
    idleTimer = setTimeout(resumeAuto, IDLE_MS);
  }

  function enterHold(newMode) {
    mode = newMode;
    app.dataset.mode = mode;
    clearTimeout(slideTimer);
    stopProgress();
    armIdle();
    clearInterval(tickTimer);
    tickTimer = setInterval(updateState, 500);
    updateState();
  }

  function resumeAuto() {
    closeCategoryList();
    clearTimeout(idleTimer);
    clearInterval(tickTimer);
    mode = 'auto';
    app.dataset.mode = 'auto';
    updateState();
    schedule();
  }

  function showHint() {
    hintEl.classList.add('show');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () { hintEl.classList.remove('show'); }, HINT_MS);
  }

  /** Any deliberate input: stop cycling, (re)arm the idle resume, show hint. */
  function userInput() {
    enterHold(mode === 'paused' ? 'paused' : 'manual');
    showHint();
  }

  function togglePause() {
    if (mode === 'paused') { resumeAuto(); showHint(); }
    else { enterHold('paused'); showHint(); }
  }

  function toggleFullscreen() {
    try {
      if (document.fullscreenElement) { document.exitFullscreen && document.exitFullscreen(); }
      else if (root.requestFullscreen) { var p = root.requestFullscreen(); if (p && p.catch) p.catch(function () {}); }
    } catch (e) {}
  }

  /* ------------------------------------------------------- events */
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!categoryList.hidden) { categoryListKey(e); return; }
    switch (e.key) {
      case 'ArrowRight': e.preventDefault(); userInput(); if (view === 'cat') goCat(ccat + 1); else go(cur + 1); break;
      case 'ArrowLeft':  e.preventDefault(); userInput(); if (view === 'cat') goCat(ccat - 1); else go(cur - 1); break;
      case 'ArrowDown':  e.preventDefault(); userInput(); if (view === 'cat') goCat(ccat + 1); else goCategory(1); break;
      case 'ArrowUp':    e.preventDefault(); userInput(); if (view === 'cat') goCat(ccat - 1); else goCategory(-1); break;
      case 'c': case 'C':
        e.preventDefault();
        if (!e.repeat) openCategoryList();
        break;
      case 'v': case 'V':
        e.preventDefault();
        if (!e.repeat) { userInput(); setView(view === 'cat' ? 'nominee' : 'cat'); }
        break;
      case ' ':
      case 'Spacebar':
        if (e.target === categoryButton) break;
        e.preventDefault();
        if (!e.repeat) togglePause();
        break;
      case 'f': case 'F':
        e.preventDefault();
        if (!e.repeat) { toggleFullscreen(); userInput(); }
        break;
    }
  });

  categoryButton.addEventListener('click', function () {
    if (categoryList.hidden) openCategoryList();
    else { armIdle(); closeCategoryList(); }
  });
  categoryList.addEventListener('click', function (e) {
    var option = e.target.closest('.category-option');
    if (option) chooseCategory(Number(option.dataset.index));
  });
  categoryList.addEventListener('pointermove', armIdle, { passive: true });
  categoryList.addEventListener('scroll', armIdle, { passive: true });
  function isOutsideCategoryList(target) {
    return !categoryList.hidden && !categoryList.contains(target) && !categoryButton.contains(target);
  }
  document.addEventListener('pointerdown', function (e) {
    if (isOutsideCategoryList(e.target)) e.preventDefault();
  }, true);
  document.addEventListener('click', function (e) {
    if (!isOutsideCategoryList(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    armIdle();
    closeCategoryList();
  }, true);

  viewBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    userInput();
    setView(view === 'cat' ? 'nominee' : 'cat');
    viewBtn.blur();
  });
  slidesEl.addEventListener('click', function (e) {
    if (view !== 'cat') return;
    var card = e.target.closest ? e.target.closest('.cv-card') : null;
    if (!card || card.parentNode.parentNode !== (layerCur && layerCur.slide)) return;
    userInput();
    setView('nominee', parseInt(card.dataset.i, 10));
  });

  railList.addEventListener('click', function (e) {
    var cell = e.target.closest ? e.target.closest('.cell') : null;
    if (!cell) return;
    userInput();
    go(parseInt(cell.dataset.i, 10));
  });

  function hideCursorLater() {
    clearTimeout(cursorTimer);
    if (!categoryList.hidden) return;
    cursorTimer = setTimeout(function () { document.body.classList.add('hide-cursor'); }, CURSOR_HIDE_MS);
  }
  document.addEventListener('mousemove', function () {
    document.body.classList.remove('hide-cursor');
    hideCursorLater();
    showHint();
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      clearTimeout(slideTimer);
    } else {
      requestWake();
      if (mode !== 'auto' && Date.now() >= idleDeadline) resumeAuto();
      else if (mode === 'auto') schedule();   // fresh full dwell; never a catch-up burst
    }
  });

  /** '#c4n2' = nominee view (original format); '#c4' = category view. */
  function parseHash() {
    var m = /^#c(\d+)(?:n(\d+))?$/.exec(location.hash);
    if (!m) return null;
    var c = clamp(parseInt(m[1], 10) - 1, 0, cats.length - 1);
    if (m[2] == null) return { view: 'cat', c: c };
    var n = clamp(parseInt(m[2], 10) - 1, 0, cats[c].nominees.length - 1);
    return { view: 'nominee', c: c, i: catStart[c] + n };
  }
  window.addEventListener('hashchange', function () {
    var h = parseHash();
    if (!h) return;
    closeCategoryList();
    if (h.view === 'cat') {
      if (view === 'cat' && h.c === ccat) return;
      userInput();
      if (view !== 'cat') { view = 'cat'; updateViewUi(); }
      renderCat(h.c);
    } else if (view !== 'nominee' || h.i !== cur) {
      userInput();
      if (view === 'cat') setView('nominee', h.i); else go(h.i);
    }
  });

  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(fitAll, RESIZE_DEBOUNCE);
  }
  window.addEventListener('resize', onResize);
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(fitAll);
    if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fitAll);
  }

  /* ------------------------------------------------------- wake lock */
  function requestWake() {
    try {
      if (!navigator.wakeLock || wakeLock) return;
      navigator.wakeLock.request('screen').then(function (l) {
        wakeLock = l;
        l.addEventListener('release', function () { wakeLock = null; });
      }).catch(function () {});
    } catch (e) {}
  }

  /* ------------------------------------------------------ brand logo */
  (function () {
    var list = [];
    if (D.brandLogo) list.push(D.brandLogo);
    BRAND_LOGO_CANDIDATES.forEach(function (c) { if (list.indexOf(c) < 0) list.push(c); });
    (function tryLogo(i) {
      if (i >= list.length) return;
      brandImg.onload = function () { brandImg.onload = brandImg.onerror = null; brandImg.hidden = false; };
      brandImg.onerror = function () { tryLogo(i + 1); };
      brandImg.src = list[i];
    })(0);
  })();

  /* ---------------------------------------------------------- start */
  var start = 0, startCat = -1;
  var qs = parseInt(q.get('slide'), 10), hh = parseHash();
  if (hh) { if (hh.view === 'cat') startCat = hh.c; else start = hh.i; }   // the hash (kept current by replaceState) wins on refresh
  else if (isFinite(qs) && qs >= 1) start = clamp(qs - 1, 0, flat.length - 1);
  else if (q.get('view') === 'cat') startCat = clamp((parseInt(q.get('cat'), 10) || 1) - 1, 0, cats.length - 1);

  cur = start;                  // valid index while category view is shown
  if (startCat >= 0) {
    cur = catStart[startCat];
    view = 'cat';
    updateViewUi();
    renderCat(startCat);
  } else {
    cur = -1;
    updateViewUi();
    render(start);
  }
  showHint();
  hideCursorLater();
  requestWake();
  schedule();

  // test / debug hook (read-only snapshot)
  window.__TGA = {
    state: function () {
      return { cur: cur, mode: mode, view: view, ccat: ccat, layers: slidesEl.children.length, cat: flat[cur].c, nom: flat[cur].n,
               total: flat.length, hash: location.hash, railCells: railList.children.length };
    }
  };
})();

