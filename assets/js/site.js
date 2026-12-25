
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var isNarrow = function (w) { return window.innerWidth <= w; };

  /* ------------------------------------------------------------ menu (narrow screens) */
  var btn = $('.menu-btn'), nav = $('#nav');
  function setMenu(open) {
    if (!btn || !nav) return;
    btn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  }
  if (btn && nav) {
    btn.addEventListener('click', function (e) { e.stopPropagation(); setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', function (e) { if (nav.classList.contains('is-open') && !nav.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); btn.focus(); }
    });
    window.addEventListener('resize', function () { if (!isNarrow(760)) setMenu(false); });
  }

  /* ------------------------------------------------------------ the site's own glyphs, outside the home page's tabs */
  var COL = { accent: '#7a2e2e', brown: '#5a3317', slate: '#275d7a', paper: '#fbf6ee' };
  if (window.MapGlyphs) {
    $$('.sc-g[data-glyph], .mp-g[data-glyph], .coll-g[data-glyph]').forEach(function (el) {
      var after = !!el.closest('.after'), size = el.classList.contains('coll-g') ? 34 : el.classList.contains('mp-g') ? 30 : 16;
      el.innerHTML = window.MapGlyphs.svg(el.getAttribute('data-glyph'), after ? COL.slate : COL.accent, { size: size, halo: 0 }) || '';
    });
    /* the home page: the subject tabs (brown; slate for After 1848) and each subject band's glyph (light, on the picture) */
    $$('.tg[data-glyph], .op-g[data-glyph]').forEach(function (el) {
      if (el.firstChild) return;
      var light = el.hasAttribute('data-glyph-light'), after = !!el.closest('.tab-after, .is-after');
      el.innerHTML = window.MapGlyphs.svg(el.getAttribute('data-glyph'), light ? COL.paper : after ? COL.slate : COL.brown,
        { size: light ? 40 : 24, halo: 0 }) || '';
    });
  }

  /* ------------------------------------------------------------ table of contents */
  var toc = $('.toc, .ptoc');
  if (toc) {
    if (isNarrow(980) && toc.tagName === 'DETAILS') toc.open = false;
    var links = $$('a[href^="#"]', toc), map = {};
    links.forEach(function (a) { var t = document.getElementById(a.getAttribute('href').slice(1)); if (t) map[t.id] = a; });
    var targets = Object.keys(map).map(function (id) { return document.getElementById(id); });
    var mark = function () {
      var y = window.innerHeight * 0.28, cur = null;
      targets.forEach(function (t) { if (t.getBoundingClientRect().top <= y) cur = t; });
      links.forEach(function (a) { a.classList.remove('on'); a.removeAttribute('aria-current'); });
      if (cur && map[cur.id]) {
        map[cur.id].classList.add('on'); map[cur.id].setAttribute('aria-current', 'location');
        /* a sub-entry lights its parent section too */
        var parent = map[cur.id].closest('.toc-sub');
        if (parent) { var p = parent.parentNode.querySelector(':scope > a'); if (p) p.classList.add('on'); }
      }
    };
    var tick = false;
    window.addEventListener('scroll', function () { if (!tick) { tick = true; setTimeout(function () { tick = false; mark(); }, 60); } }, { passive: true });
    mark();
    /* on narrow screens the contents close again once a section is chosen */
    links.forEach(function (a) { a.addEventListener('click', function () { if (isNarrow(980) && toc.tagName === 'DETAILS') toc.open = false; }); });
  }

  
  var rowsTip = $$('.row[data-tip], .pn-cbars li[data-tip]');
  if (rowsTip.length) {
    var tip = document.createElement('div');
    tip.className = 'ca-tip'; tip.setAttribute('role', 'tooltip'); tip.id = 'ca-tip';
    document.body.appendChild(tip);
    var showTip = function (row, x, y) {
      tip.innerHTML = row.getAttribute('data-tip');
      tip.classList.add('on');
      var w = tip.offsetWidth, h = tip.offsetHeight;
      var left = Math.min(x + 14, window.innerWidth - w - 12), top = y - h - 12;
      if (top < 8) top = y + 18;
      tip.style.left = left + 'px'; tip.style.top = top + 'px';
    };
    rowsTip.forEach(function (row) {
      (row.querySelector('a') || row).setAttribute('aria-describedby', 'ca-tip');
      row.addEventListener('mousemove', function (e) { showTip(row, e.clientX, e.clientY); });
      row.addEventListener('mouseleave', function () { tip.classList.remove('on'); });
      row.addEventListener('focusin', function () { var r = row.getBoundingClientRect(); showTip(row, r.left + r.width * 0.55, r.top); });
      row.addEventListener('focusout', function () { tip.classList.remove('on'); });
    });
  }

  /* the scope timeline scrolls inside its card on narrow screens: open it on the core years */
  var ptl = $('.ptl');
  if (ptl && ptl.scrollWidth > ptl.clientWidth + 4) ptl.scrollLeft = (ptl.scrollWidth - ptl.clientWidth) * 0.8;

  /* ------------------------------------------------------------ print, copy */
  $$('[data-print]').forEach(function (b) { b.addEventListener('click', function () { window.print(); }); });
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var src = $(b.getAttribute('data-copy'));
      if (!src) return;
      var text = src.textContent.trim(), label = $('span', b), was = label ? label.textContent : '';
      var done = function () {
        if (!label) return;
        label.textContent = 'Copied'; b.classList.add('copied');
        setTimeout(function () { label.textContent = was; b.classList.remove('copied'); }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
      else {
        var r = document.createRange(); r.selectNodeContents(src);
        var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      }
    });
  });

  /* ------------------------------------------------------------ sources: show the sources one map uses */
  var sel = $('#wf');
  if (sel) {
    var rows = $$('.bymap tbody tr'), works = $$('ul.works > li'), cats = $$('.wcat'), out = $('#wf-n');
    rows.forEach(function (tr) {
      var a = $('td a', tr);
      if (!a) return;
      var o = document.createElement('option');
      o.value = a.getAttribute('href'); o.textContent = a.textContent;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () {
      var v = sel.value, n = 0;
      works.forEach(function (li) {
        var hit = !v || $$('.used a', li).some(function (a) { return a.getAttribute('href') === v; });
        li.classList.toggle('is-out', !hit);
        if (hit) n++;
      });
      cats.forEach(function (c) { c.classList.toggle('is-empty', !!v && !$('ul.works > li:not(.is-out)', c)); });
      out.textContent = v ? n + ' of ' + works.length + ' sources' : '';
    });
  }

  /* ------------------------------------------------------------ a first visit that lands on an anchor: the web fonts arrive
     after the browser has jumped, the text above reflows, and the target slides out of view. Jump again once the fonts
     are in, unless the reader has already moved the page. Inner pages only; the home page places its own anchors. */
  if (document.body.classList.contains('inner') && location.hash.length > 1 && document.fonts && document.fonts.ready) {
    var readerMoved = false;
    var noteMove = function () { readerMoved = true; };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (t) {
      window.addEventListener(t, noteMove, { passive: true, once: true });
    });
    document.fonts.ready.then(function () {
      requestAnimationFrame(function () {
        if (readerMoved) return;
        var target = null;
        try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {}
        if (target) target.scrollIntoView({ behavior: 'instant', block: 'start' });
      });
    });
  }
})();
