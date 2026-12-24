
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  /* the address fragment as text; a malformed one (#%) reads as empty instead of throwing */
  function hashText() { try { return decodeURIComponent((location.hash || '').slice(1)); } catch (e) { return ''; } }
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var root = document.documentElement;
  var mqRM = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduced = mqRM.matches;

  var C = { brown: '#5a3317', accent: '#7a2e2e', slate: '#275d7a', presidio: '#8a1f1f', russian: '#6d3fa0', paper: '#fbf6ee' };
  function glyph(name, colour, size, halo) {
    if (!window.MapGlyphs || !name) return '';
    var o = { size: size };
    if (halo !== undefined) o.halo = halo;
    return window.MapGlyphs.svg(name, colour, o) || '';
  }

  /* ------------------------------------------------------------ helpers */
  function swapText(el, text) {
    if (!el || el.textContent === text) return;
    if (reduced) { el.textContent = text; return; }
    el.classList.add('is-swapping');
    setTimeout(function () { el.textContent = text; el.classList.remove('is-swapping'); }, 300);
  }
  function whenLoaded(img) {
    if (!img) return Promise.resolve();
    if (img.dataset && img.dataset.src && !img.getAttribute('src')) img.src = img.dataset.src;
    if (img.loading === 'lazy') img.loading = 'eager';
    if (img.complete && img.naturalWidth) return Promise.resolve();
    return new Promise(function (res) {
      img.addEventListener('load', res, { once: true });
      img.addEventListener('error', res, { once: true });
      setTimeout(res, 5000);
    });
  }
  function crossfade(from, to) {
    if (from === to) return;
    to.classList.add('is-on', 'is-moving');
    to.removeAttribute('aria-hidden');
    if (from) {
      from.classList.remove('is-on');
      from.setAttribute('aria-hidden', 'true');
      setTimeout(function () { if (!from.classList.contains('is-on')) from.classList.remove('is-moving'); }, 2600);
    }
  }

  /* ------------------------------------------------------------ 1. the moving pictures */
  function Show(box, dur) {
    var works = $$('.work', box), bar = $('.capbar', box), cap = $('.cap', box), dots = $$('.dots i', box);
    var btn = $('.ctrl .play', box);
    var s = { cur: 0, timer: 0, token: 0, paused: reduced, held: false, active: false };
    function running() { return s.active && !s.paused && !s.held && !document.hidden && works.length > 1; }
    s.schedule = function () {
      clearTimeout(s.timer);
      if (running()) s.timer = setTimeout(function () { s.go(s.cur + 1); }, dur);
    };
    s.go = function (i, manual) {
      i = (i + works.length) % works.length;
      var mine = ++s.token;
      clearTimeout(s.timer);
      whenLoaded($('img', works[i])).then(function () {
        if (mine !== s.token) return;
        crossfade(works[s.cur], works[i]);
        s.cur = i;
        dots.forEach(function (d, j) { d.classList.toggle('on', j === i); });
        cap.setAttribute('aria-live', manual || s.paused ? 'polite' : 'off');
        swapText(cap, works[i].getAttribute('data-cap'));
        whenLoaded($('img', works[(i + 1) % works.length]));      /* warm the next view */
        s.schedule();
      });
    };
    s.setActive = function (on) {
      if (on === s.active) return;
      s.active = on;
      if (on) whenLoaded($('img', works[(s.cur + 1) % works.length]));
      s.schedule();
    };
    function setPaused(p) {
      s.paused = p;
      btn.setAttribute('aria-pressed', String(p));
      btn.setAttribute('aria-label', p ? 'Play the slideshow' : 'Pause the slideshow');
      bar.classList.toggle('is-paused', p && !reduced);
      cap.setAttribute('aria-live', p ? 'polite' : 'off');
      s.schedule();
    }
    btn.addEventListener('click', function () { setPaused(!s.paused); });
    $('.ctrl .next', box).addEventListener('click', function () { s.go(s.cur + 1, true); });
    $('.ctrl .prev', box).addEventListener('click', function () { s.go(s.cur - 1, true); });
    bar.addEventListener('mouseenter', function () { s.held = true; s.schedule(); });
    bar.addEventListener('mouseleave', function () { s.held = false; s.schedule(); });
    bar.addEventListener('focusin', function () { s.held = true; s.schedule(); });
    bar.addEventListener('focusout', function (e) { if (!bar.contains(e.relatedTarget)) { s.held = false; s.schedule(); } });
    if (reduced) { btn.setAttribute('aria-pressed', 'true'); btn.setAttribute('aria-label', 'Play the slideshow'); }
    return s;
  }

  var hero = $('.hero');
  var heroShow = Show(hero, 9000);
  var openers = $$('.opener');
  openers.forEach(function (op, i) { op._show = Show(op, 10500 + (i % 3) * 900); });
  var allShows = [heroShow].concat(openers.map(function (op) { return op._show; }));
  document.addEventListener('visibilitychange', function () { allShows.forEach(function (s) { s.schedule(); }); });


  /* a picture moves only while it is on screen; a band's first picture loads a screen ahead */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var s = en.target === hero ? heroShow : en.target._show;
        if (s) s.setActive(en.intersectionRatio >= (en.target === hero ? 0.35 : 0.6));
      });
    }, { threshold: [0, 0.35, 0.6, 0.9] });
    io.observe(hero);
    openers.forEach(function (op) { io.observe(op); });
    var pre = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        pre.unobserve(en.target);
        whenLoaded($('.work.is-on img', en.target));
      });
    }, { rootMargin: '100% 0px' });
    openers.forEach(function (op) { pre.observe(op); });
  } else {
    allShows.forEach(function (s) { s.setActive(true); });
  }

  /* ------------------------------------------------------------ 2. parallax + 3. tabs that follow the scroll */
  var tabbar = $('#tabbar'), tabsEl = $('.tabs', tabbar), ind = $('.tab-ind', tabbar);
  var tabs = $$('.tab', tabbar);
  var subjects = $$('.subject');
  var mapsSec = $('#maps');
  var current = null, ticking = false;
  var DRIFT = 0.13;                    /* parallax: share of a band's height its picture travels */

  /* odd groups: on two-column screens the last card takes the whole row */
  $$('.s-in:not(.after-in) .grid').forEach(function (g) {
    var cs = $$('.card', g);
    if (cs.length % 2) cs[cs.length - 1].classList.add('is-last-odd');
  });

  function placeIndicator() {
    var t = current && $('.tab[data-sub="' + current + '"]', tabbar);
    ind.classList.toggle('on', !!t);
    if (!t) return;
    ind.style.width = t.offsetWidth + 'px';
    ind.style.transform = 'translateX(' + t.offsetLeft + 'px)';
    ind.classList.toggle('after', current === 'after-1848');
  }
  function setCurrent(id) {
    if (id === current) return;
    current = id;
    tabs.forEach(function (t) {
      if (t.getAttribute('data-sub') === id) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    });
    placeIndicator();
    var t = id && $('.tab[data-sub="' + id + '"]', tabbar);
    if (t && tabsEl.scrollWidth > tabsEl.clientWidth) {
      var l = t.offsetLeft - 16, r = t.offsetLeft + t.offsetWidth + 40;
      if (l < tabsEl.scrollLeft) tabsEl.scrollTo({ left: l, behavior: reduced ? 'auto' : 'smooth' });
      else if (r > tabsEl.scrollLeft + tabsEl.clientWidth) tabsEl.scrollTo({ left: r - tabsEl.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
    }
  }
  function onScroll() {
    ticking = false;
    var vh = window.innerHeight, line = tabbar.offsetHeight + vh * 0.3, found = null;
    subjects.forEach(function (sec) {
      var r = sec.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) found = sec.id;
    });
    if (!reduced) {
      openers.forEach(function (op) {
        var r = op.getBoundingClientRect();
        if (r.bottom < -40 || r.top > vh + 40) return;
        var p = ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2);
        p = Math.max(-1, Math.min(1, p));
        op.style.setProperty('--py', (-p * DRIFT * r.height).toFixed(1) + 'px');
      });
    }
    setCurrent(found);
    var m = mapsSec.getBoundingClientRect();
    tabbar.classList.toggle('is-stuck', m.top < -1 && m.bottom > tabbar.offsetHeight);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', function () { placeIndicator(); onScroll(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeIndicator);
  onScroll();

  /* a subject named in the URL: settle on it again once fonts and images have laid out */
  var hashSub = hashText();
  if (hashSub && /^[a-z0-9-]+$/.test(hashSub) && document.getElementById(hashSub) && hashSub !== 'map') {
    var jump = function () {
      var el = document.getElementById(hashSub);
      var off = el.classList.contains('subject') ? tabbar.offsetHeight : 0;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - off, behavior: 'instant' });
      onScroll();
    };
    requestAnimationFrame(jump);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(jump);
    window.addEventListener('load', jump, { once: true });
  }

  /* ------------------------------------------------------------ dialogs: one stack, everything beneath inert */
  var stack = [];
  var page = [$('#site-top'), $('main'), $('.foot')];
  var sheet = $('#sheet'), veil = $('#veil'), ov = $('#ov');
  function syncInert() {
    var top = stack[stack.length - 1];
    page.concat([sheet, ov]).forEach(function (el) {
      if (!el) return;
      var inert = stack.length > 0 && el !== top;
      if (inert) el.setAttribute('inert', ''); else el.removeAttribute('inert');
    });
    root.style.overflow = stack.length ? 'hidden' : '';
  }
  function trap(e, box) {
    if (e.key !== 'Tab') return;
    var f = $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', box).filter(function (el) {
      return el.offsetParent !== null && !el.closest('[hidden]');
    });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || !box.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  document.addEventListener('keydown', function (e) {
    var top = stack[stack.length - 1];
    if (!top) return;
    if (e.key === 'Escape') { e.preventDefault(); if (top === ov) closeOverlay(); else closeSheet(); return; }
    trap(e, top);
  });

  /* ------------------------------------------------------------ 4. the side sheet */
  var cards = $$('.card-hit');
  var openCard = null, sheetReturn = null;
  var shImg = $('#sh-img'), shFig = $('#sh-fig'), shT = $('#sh-t'), shMeta = $('#sh-meta'), shLead = $('#sh-lead'), shSrc = $('#sh-src');
  var shOpen = $('#sh-open'), shShow = $('#sh-show'), shChn = $('.sh-chn', sheet), shG = $('.sh-g', sheet);
  var shPairImg = $('#sh-pair-img'), shPairCap = $('#sh-pair-cap');
  shT.setAttribute('tabindex', '-1');

  function srcHTML(d) {
    if (d.cited) {
      var pct = Math.round(1000 * Number(d.ca) / Number(d.cited)) / 10;
      return '<p class="sh-ca"><b>C-A ' + esc(d.ca) + '/' + esc(d.cited) + ' ' + esc(d.unit) + '</b><span>cite the Archives of California</span></p>' +
        '<span class="meter" role="img" aria-label="' + esc(d.ca) + ' of ' + esc(d.cited) + ' cited ' + esc(d.unit) +
        ' cite the Archives of California"><span data-w="' + pct + '%"></span></span>' +
        '<p class="sh-basis">' + esc(d.basis) + '</p>' +
        '<p class="sh-key">The bar shows how much of the map cites the Archives of California.</p>';
    }
    return '<p class="sh-basis"><em>Built from</em> · ' + esc(d.basis) + '</p>';
  }
  function fillSheet(a) {
    var d = a.dataset, after = d.group === 'after-1848';
    sheet.classList.toggle('is-after', after);
    shChn.textContent = d.glabel;
    shG.innerHTML = glyph(d.gglyph, after ? C.slate : C.accent, 20, 0);
    shImg.src = d.thumb;
    shImg.alt = 'Map preview: ' + d.title;
    shFig.href = a.getAttribute('href');
    
    shT.textContent = d.title;
    shMeta.textContent = d.meta;
    shLead.textContent = d.lead;
    shSrc.innerHTML = srcHTML(d);
    shOpen.href = a.getAttribute('href');
    shShow.setAttribute('data-id', d.id);
    shPairImg.src = d.pair;
    shPairImg.alt = d.paircap;
    shPairCap.textContent = d.paircap;
    var bar = $('.meter span', shSrc);
    if (bar) {
      if (reduced) bar.style.width = bar.getAttribute('data-w');
      else requestAnimationFrame(function () { requestAnimationFrame(function () { bar.style.width = bar.getAttribute('data-w'); }); });
    }
    $('.sh-body', sheet).scrollTop = 0;
  }
  function openSheet(a, opts) {
    opts = opts || {};
    if (openCard) openCard.classList.remove('is-open');
    openCard = a;
    a.classList.add('is-open');
    fillSheet(a);
    sheetReturn = a;
    if (stack.indexOf(sheet) < 0) {
      veil.hidden = false; sheet.hidden = false;
      stack.push(sheet); syncInert();
      void sheet.offsetWidth;
      veil.classList.add('on'); sheet.classList.add('on');
    }
    if (!opts.noFocus) shT.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (stack.indexOf(sheet) < 0) return;
    stack.splice(stack.indexOf(sheet), 1); syncInert();
    veil.classList.remove('on'); sheet.classList.remove('on');
    var done = function () { if (stack.indexOf(sheet) < 0) { sheet.hidden = true; veil.hidden = true; } };
    if (reduced) done(); else setTimeout(done, 520);
    if (openCard) openCard.classList.remove('is-open');
    if (sheetReturn) sheetReturn.focus({ preventScroll: true });
    openCard = null;
  }
  $('#sh-x').addEventListener('click', closeSheet);
  veil.addEventListener('click', closeSheet);
  cards.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;   /* modified clicks open the map itself */
      e.preventDefault();
      openSheet(a);
    });
  });

  /* ------------------------------------------------------------ 5. the live map, full screen on request */
  var ovMap = $('#ov-map'), side = $('#ov-side'), ovH = $('#ov-h'), ovLg = $('#ov-lg'), ovX = $('#ov-x');
  var M = null, mapReturn = null;
  var CA, VIEW, LIMIT;

  var MAPS = cards.map(function (a) {
    var d = a.dataset;
    return {
      id: d.id, title: d.title, name: d.name, years: d.years, short: d.short, meta: d.meta, href: a.getAttribute('href'),
      ext: d.extent, group: d.group, gtitle: d.glabel, gglyph: d.gglyph, after: d.group === 'after-1848',
      ca: d.ca, cited: d.cited, unit: d.unit, basis: d.basis
    };
  });
  var BYID = {};
  MAPS.forEach(function (m) { BYID[m.id] = m; });

  function parseExt(s) { var p = s.split(',').map(Number); return L.latLngBounds([p[0], p[1]], [p[2], p[3]]); }
  function clampTo(b, lim) {
    return L.latLngBounds(
      [Math.max(b.getSouth(), lim.getSouth()), Math.max(b.getWest(), lim.getWest())],
      [Math.min(b.getNorth(), lim.getNorth()), Math.min(b.getEast(), lim.getEast())]);
  }
  function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); }

  function initMap() {
    if (M || !window.L) return;
    CA = L.latLngBounds([32.4, -124.6], [42.1, -114.1]);
    VIEW = L.latLngBounds([22.5, -129], [44, -106]);
    LIMIT = L.latLngBounds([0, -180], [70, -60]);
    var map = L.map(ovMap, {
      zoomControl: false, minZoom: 3, maxZoom: 12, maxBounds: LIMIT, maxBoundsViscosity: 0.85,
      zoomSnap: 0.25, zoomDelta: 0.5, keyboard: true, tap: false
    });
    var ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
    L.tileLayer(ESRI + 'World_Terrain_Base/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 13, maxZoom: 12, attribution: 'Tiles &copy; Esri; USGS, NOAA' }).addTo(map);
    /* hillshade multiplied over the terrain: where the relief service has no tile, nothing changes */
    L.tileLayer(ESRI + 'World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 13, maxZoom: 12, opacity: 0.5, className: 'relief' }).addTo(map);
    map.attributionControl.setPrefix('<a href="https://leafletjs.com/">Leaflet</a>');
    map.fitBounds(CA, { animate: false });
    L.control.zoom({ position: 'topright', zoomInTitle: 'Zoom in', zoomOutTitle: 'Zoom out' }).addTo(map);
    var Home = L.Control.extend({
      options: { position: 'topright' },
      onAdd: function () {
        var bar = L.DomUtil.create('div', 'leaflet-bar leaflet-control-home');
        var b = L.DomUtil.create('button', '', bar);
        b.type = 'button'; b.title = 'Reset view'; b.setAttribute('aria-label', 'Reset view');
        var tpl = $('#tpl-home');
        if (tpl) b.appendChild(tpl.content.cloneNode(true));
        L.DomEvent.disableClickPropagation(bar);
        L.DomEvent.on(b, 'click', function () { fitCurrent(true); });
        return bar;
      }
    });
    new Home().addTo(map);
    var note = L.DomUtil.create('div', 'map-note', ovMap);
    note.textContent = 'Extent continues beyond this view';
    note.hidden = true;

    M = { map: map, note: note, base: L.layerGroup().addTo(map), feet: L.layerGroup().addTo(map), extra: {}, rects: {},
          hotRect: null, hotLab: null, hot: null, mode: null, cur: null };

    function icon(name, colour, size) {
      return L.divIcon({ className: 'gm', html: glyph(name, colour, size), iconSize: [size, size], iconAnchor: [size / 2, size / 2], tooltipAnchor: [0, -size / 2] });
    }
    M.addMarker = function (group, f, name, colour, size) {
      if (!f.coords || f.coords.length !== 2) return;
      var mk = L.marker(f.coords, { icon: icon(name, colour, size), keyboard: false, riseOnHover: true });
      mk.bindTooltip(esc(f.name), { direction: 'top', className: 'tip', opacity: 1 });
      group.addLayer(mk);
    };
    Promise.all([getJSON('data/missionization-establishments.json'), getJSON('data/presidial-system.json')]).then(function (res) {
      res[0].features.forEach(function (f) { if (f.layer === 'missions') M.addMarker(M.base, f, 'mission', C.brown, 16); });
      res[0].features.forEach(function (f) {
        if (f.layer === 'russian') M.addMarker(M.base, f, f.symbol || (/ranch/i.test(f.name) ? 'house' : 'eagle'), C.russian, 16);
      });
      /* presidios use the four-bastioned fort, as the live maps do; the Castillo its own glyph */
      res[1].features.forEach(function (f) {
        if (f.layer === 'presidios' && f.type === 'presidio') M.addMarker(M.base, f, 'fort', C.presidio, 20);
        else if (f.layer === 'forts' && /^Castillo/.test(f.name || '')) M.addMarker(M.base, f, 'castillo', C.presidio, 18);
      });
    }).catch(function () { /* the extents still work without the markers */ });

    /* every map's footprint, drawn faintly */
    MAPS.forEach(function (m) {
      var b = parseExt(m.ext).pad(0.03);
      var col = m.after ? C.slate : C.accent;
      var r = L.rectangle(b, { color: col, fillColor: col, weight: 1.2, opacity: 0.5, fillOpacity: 0, dashArray: '4 4', className: 'foot' });
      r.bindTooltip(esc(m.short), { sticky: true, className: 'tip', direction: 'top' });
      r.on('mouseover', function () { if (M.mode === 'all') hot(m.id); });
      r.on('mouseout', function () { if (M.mode === 'all') cool(); });
      r.on('click', function () { showOne(m.id, true); });
      /* the list beside the map is the keyboard route; keep the 18 outlines out of the tab order */
      r.on('add', function () { var el = r.getElement && r.getElement(); if (el) el.setAttribute('tabindex', '-1'); });
      M.rects[m.id] = { r: r, b: b, vis: clampTo(b, VIEW), m: m };
    });
  }

  var EXTRA = {
    'lighthouses': { url: 'data/lighthouses.json', glyph: function () { return 'lighthouse'; }, label: 'Light stations' },
    'lumber-ports': { url: 'data/lumber-ports.json', glyph: function (f) { return /chute/.test(f.symbol || '') ? 'chute' : (f.symbol === 'lighthouse' ? 'lighthouse' : 'anchor'); }, label: 'Ports and landings' }
  };
  function showExtra(id) {
    Object.keys(M.extra).forEach(function (k) { if (k !== id) M.map.removeLayer(M.extra[k]); });
    if (!EXTRA[id]) { if (!M.map.hasLayer(M.base)) M.base.addTo(M.map); return; }
    M.map.removeLayer(M.base);
    if (!M.extra[id]) {
      M.extra[id] = L.layerGroup();
      getJSON(EXTRA[id].url).then(function (d) {
        d.features.forEach(function (f) { M.addMarker(M.extra[id], f, EXTRA[id].glyph(f), C.slate, 14); });
      }).catch(function () {});
    }
    M.extra[id].addTo(M.map);
  }
  function legend(id) {
    var rows = EXTRA[id] ? [[id === 'lighthouses' ? 'lighthouse' : 'chute', C.slate, EXTRA[id].label]]
      : [['mission', C.brown, 'Missions'], ['fort', C.presidio, 'Presidios'], ['castillo', C.presidio, 'Castillo'], ['eagle', C.russian, 'Russian sites']];
    ovLg.innerHTML = rows.map(function (r) { return '<span>' + glyph(r[0], r[1], 17) + esc(r[2]) + '</span>'; }).join('');
  }
  function fit(bounds, animate, maxZoom) {
    var wide = window.innerWidth > 760;
    var o = { paddingTopLeft: [wide ? 380 : 24, wide ? 40 : 24], paddingBottomRight: [wide ? 64 : 24, wide ? 36 : Math.round(window.innerHeight * 0.44)], maxZoom: maxZoom || 9 };
    if (animate && !reduced) { o.duration = 0.8; o.easeLinearity = 0.3; M.map.flyToBounds(bounds, o); }
    else { o.animate = false; M.map.fitBounds(bounds, o); }
  }
  function allBounds() {
    var u = null;
    MAPS.forEach(function (m) {
      var o = M.rects[m.id];
      if (VIEW.contains(o.b)) u = u ? u.extend(o.vis) : L.latLngBounds(o.vis.getSouthWest(), o.vis.getNorthEast());
    });
    return u || CA;
  }
  function fitCurrent(animate) {
    if (M.mode === 'one') fit(M.rects[M.cur].b, animate, 10);
    else fit(allBounds(), animate, 7);
  }

  function hot(id) {
    var o = M.rects[id];
    if (!o || M.hot === id) return;
    cool();
    M.hot = id;
    var col = o.m.after ? C.slate : C.accent;
    Object.keys(M.rects).forEach(function (k) { if (k !== id) M.rects[k].r.setStyle({ opacity: 0.16, fillOpacity: 0 }); });
    M.hotRect = L.rectangle(o.b, { className: 'ext', color: col, weight: 2.2, opacity: 0.95, fillColor: col, fillOpacity: 0.1, interactive: false }).addTo(M.map);
    var path = M.hotRect.getElement();
    if (path) {
      path.setAttribute('pathLength', '100');
      /* settle the drawn outline even if the animation is cut short */
      setTimeout(function () { if (path.isConnected) { path.style.animation = 'none'; path.style.strokeDasharray = 'none'; path.style.fillOpacity = '.1'; } }, 1100);
    }
    var corner = VIEW.contains(o.b) ? o.b.getNorthWest() : clampTo(o.b, M.map.getBounds()).getNorthWest();
    M.hotLab = L.marker(corner, {
      icon: L.divIcon({ className: 'ext-lab' + (o.m.after ? ' after' : ''), html: '<span>' + esc(o.m.short) + '</span>', iconSize: [0, 0], iconAnchor: [0, 0] }),
      interactive: false, keyboard: false
    }).addTo(M.map);
    M.note.hidden = M.map.getBounds().contains(o.b);
    $$('.os-item', side).forEach(function (b) { b.classList.toggle('is-hot', b.getAttribute('data-id') === id); });
  }
  function cool() {
    if (!M) return;
    if (M.hotRect) { M.map.removeLayer(M.hotRect); M.hotRect = null; }
    if (M.hotLab) { M.map.removeLayer(M.hotLab); M.hotLab = null; }
    M.hot = null;
    M.note.hidden = true;
    if (M.mode === 'all') Object.keys(M.rects).forEach(function (k) { M.rects[k].r.setStyle({ opacity: 0.5, fillOpacity: 0 }); });
    $$('.os-item.is-hot', side).forEach(function (b) { b.classList.remove('is-hot'); });
  }

  function tpl(id) { var t = document.getElementById(id); return t ? t.innerHTML : ''; }
  var BACK = tpl('tpl-back'), ARR = tpl('tpl-arrow');
  function srcLine(m) {
    return m.cited ? '<b>C-A ' + esc(m.ca) + '/' + esc(m.cited) + ' ' + esc(m.unit) + '</b> · ' + esc(m.basis) : esc(m.basis);
  }

  function sideAll() {
    var groups = [], seen = {};
    MAPS.forEach(function (m) { if (!seen[m.group]) { seen[m.group] = []; groups.push(m.group); } seen[m.group].push(m); });
    side.innerHTML = '<div class="os-pad"><p class="os-h">All ' + MAPS.length + ' maps</p>' + groups.map(function (g) {
      var ms = seen[g], col = ms[0].after ? C.slate : C.accent;
      return '<div class="os-g"><p class="os-gt">' + glyph(ms[0].gglyph, col, 16, 0) + esc(ms[0].gtitle) + '</p>' + ms.map(function (m) {
        return '<button type="button" class="os-item' + (m.after ? ' after' : '') + '" data-id="' + esc(m.id) + '">' + esc(m.name) + (m.years ? '<small>' + esc(m.years) + '</small>' : '') + '</button>';
      }).join('') + '</div>';
    }).join('') + '</div>';
    $$('.os-item', side).forEach(function (b) {
      var id = b.getAttribute('data-id');
      b.addEventListener('mouseenter', function () { hot(id); });
      b.addEventListener('mouseleave', function () { cool(); });
      b.addEventListener('focus', function () { hot(id); });
      b.addEventListener('blur', function () { cool(); });
      b.addEventListener('click', function () { showOne(id, true, true); });
    });
  }
  function sideOne(m) {
    side.innerHTML = '<div class="os-pad">' +
      '<p class="os-kick">' + glyph(m.gglyph, m.after ? C.slate : C.accent, 17, 0) + esc(m.gtitle) + '</p>' +
      '<h3 class="os-t" id="os-t" tabindex="-1">' + esc(m.title) + '</h3>' +
      '<p class="os-m">' + esc(m.meta) + '</p><p class="os-s">' + srcLine(m) + '</p>' +
      '<div class="os-act"><a class="btn btn-primary" href="' + esc(m.href) + '">Open the map ' + ARR + '</a>' +
      '<button type="button" class="os-back">' + BACK + 'All maps</button></div></div>';
    $('.os-back', side).addEventListener('click', function () { showAll(true, true); });
  }
  function setTitle(main, sub) { ovH.innerHTML = esc(main) + (sub ? '<small>' + esc(sub) + '</small>' : ''); }

  function showAll(animate, focusSide) {
    M.mode = 'all'; M.cur = null;
    ov.classList.remove('is-after');
    cool();
    MAPS.forEach(function (m) { var o = M.rects[m.id]; if (!M.feet.hasLayer(o.r)) M.feet.addLayer(o.r); o.r.setStyle({ opacity: 0.5, fillOpacity: 0 }); });
    /* largest first, smallest last: the small footprints sit on top and can be pointed at */
    MAPS.map(function (m) { var o = M.rects[m.id]; return { o: o, a: (o.b.getNorth() - o.b.getSouth()) * (o.b.getEast() - o.b.getWest()) }; })
      .sort(function (x, y) { return y.a - x.a; })
      .forEach(function (x) { if (x.o.r._map) x.o.r.bringToFront(); });
    showExtra(null);
    legend(null);
    setTitle('Map', 'All ' + MAPS.length + ' maps');
    sideAll();
    side.scrollTop = 0;
    fit(allBounds(), animate, 7);
    if (focusSide) { var f = $('.os-item', side); if (f) f.focus({ preventScroll: true }); }
    if (history.replaceState) history.replaceState(null, '', '#map');
  }
  function showOne(id, animate, focusSide) {
    var m = BYID[id];
    if (!m) { showAll(animate); return; }
    M.mode = 'one'; M.cur = id;
    ov.classList.toggle('is-after', m.after);
    cool();
    M.feet.clearLayers();
    showExtra(id);
    legend(id);
    setTitle(m.title);
    sideOne(m);
    side.scrollTop = 0;
    fit(M.rects[id].b, animate, 10);
    var draw = function () { M.hot = null; hot(id); };
    if (animate && !reduced) M.map.once('moveend', draw); else draw();
    if (focusSide) { var t = $('#os-t', side); if (t) t.focus({ preventScroll: true }); }
    if (history.replaceState) history.replaceState(null, '', '#map/' + id);
  }

  function openOverlay(id, opener) {
    if (!window.L) return;
    mapReturn = opener || document.activeElement;
    var fresh = stack.indexOf(ov) < 0;
    ov.hidden = false;
    if (fresh) stack.push(ov);
    syncInert();
    root.classList.add('ov-open');
    if (fresh && !reduced) { ov.classList.remove('is-in'); void ov.offsetWidth; ov.classList.add('is-in'); }
    initMap();
    M.map.invalidateSize(false);
    if (id && id !== 'all' && BYID[id]) showOne(id, false); else showAll(false);
    setTimeout(function () { if (M) M.map.invalidateSize(false); }, 60);
    ovX.focus({ preventScroll: true });
    allShows.forEach(function (s) { s.setActive(false); });
  }
  function closeOverlay() {
    if (stack.indexOf(ov) < 0) return;
    stack.splice(stack.indexOf(ov), 1); syncInert();
    ov.hidden = true;
    root.classList.remove('ov-open');
    if (history.replaceState && /^#map/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (mapReturn && document.contains(mapReturn) && mapReturn.focus) mapReturn.focus({ preventScroll: true });
    /* let the pictures on screen move again */
    var vh = window.innerHeight;
    [hero].concat(openers).forEach(function (el) {
      var r = el.getBoundingClientRect();
      var vis = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) / r.height;
      (el === hero ? heroShow : el._show).setActive(vis >= (el === hero ? 0.35 : 0.6));
    });
  }
  ovX.addEventListener('click', closeOverlay);
  $$('[data-show-map]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); openOverlay(b.getAttribute('data-show-map'), b); });
  });
  shShow.addEventListener('click', function () { openOverlay(shShow.getAttribute('data-id'), shShow); });

  /* ------------------------------------------------------------ links: #map and #map/<id> open the map */
  function fromHash() {
    var h = hashText();
    if (h === 'map') openOverlay('all');
    else if (h.indexOf('map/') === 0) openOverlay(h.slice(4));
    else if (stack.indexOf(ov) >= 0) closeOverlay();   /* Back, with the map open */
  }
  window.addEventListener('hashchange', fromHash);
  fromHash();

  /* reduced motion can change while the page is open */
  var onRM = function () { reduced = mqRM.matches; };
  if (mqRM.addEventListener) mqRM.addEventListener('change', onRM); else if (mqRM.addListener) mqRM.addListener(onRM);
})();
