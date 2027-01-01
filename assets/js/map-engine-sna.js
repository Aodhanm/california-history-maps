/* Atlas of Alta California — shared map engine (v2, 2026-07-14)
   Renders a map page from a data/*.json file. See data/schema.md.
   Vanilla JS + Leaflet (pinned CDN, loaded by the shell page). */
(function () {
  'use strict';

  var MAP_ID = document.body.getAttribute('data-map');
  var DATA_URL = '../data/' + MAP_ID + '.json';
  var CLUSTER_THRESHOLD = 75;

  var state = {
    data: null, map: null, allMarkers: [],  // {feature, marker, layerId}
    layerGroups: {}, routeLines: [],
    yearMin: null, yearMax: null, query: '',
    attrSel: {}  // data-declared attribute filters: key -> selected value ('' = all)
  };

  // ---------- helpers ----------
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function featureYear(f) {
    var m = /^(\d{4})/.exec(f.date && f.date.iso || '');
    return m ? +m[1] : null;
  }

  // ---------- markers ----------
  var PRECISION_LABEL = {
    exact: 'located precisely',
    place: 'place-level precision',
    area: 'approximate location within the district',
    conjectural: 'CONJECTURAL location'
  };


  // ---------- pictorial symbols (data-gated) ----------
  // A feature carrying a `symbol` renders as a silhouette from assets/js/glyphs.js
  // instead of a dot. Maps whose features have no `symbol` are untouched.
  function G() { return window.MapGlyphs; }
  function hasGlyph(n) { return !!(G() && G().names().indexOf(n) >= 0); }

  function dotIcon(color, big) {
    var r = big ? 5 : 3.4, px = r * 2 + 3;
    return L.divIcon({ className: 'sym-icon',
      html: '<svg width="' + px + '" height="' + px + '"><circle cx="' + (px/2) + '" cy="' + (px/2) +
            '" r="' + r + '" fill="' + color + '" fill-opacity="0.9" stroke="#fff" stroke-width="1"/></svg>',
      iconSize: [px, px], iconAnchor: [px/2, px/2] });
  }

  function symbolIconFor(f, color) {
    var count = f.symbol_count || 1, size = f.symbol_size || 24;
    var o = { size: count > 1 ? Math.round(size * 0.8) : size,
              hollow: (f.coord_precision === 'conjectural' || f.unbuilt === true ||
                       f.verification === 'unverified') };   // data-gated: only maps that carry `verification`
    var html = count > 1 ? G().row(f.symbol, color, count, o) : G().svg(f.symbol, color, o);
    if (!html) return null;
    var w = count > 1 ? o.size * Math.min(count, 4) : o.size;
    // DRAFT 2026-12-30 (data-gated): two features at the SAME coordinates are drawn a few pixels apart so
    // both stay clickable; the data keeps one point (same place, same coordinates)
    var dx = (f.icon_offset && f.icon_offset[0]) || 0, dy = (f.icon_offset && f.icon_offset[1]) || 0;
    return L.divIcon({ html: html, className: 'sym-icon', iconSize: [w, o.size], iconAnchor: [w/2 - dx, o.size/2 - dy] });
  }

  // Below the glyph zoom a feature shows as a plain dot, so a hundred works on one
  // shore read as a line rather than a pile.
  function retierSymbols() {
    var z = state.map.getZoom();
    state.allMarkers.forEach(function (rec) {
      var lf = rec.feature;   // DRAFT 2026-12-29: standing labels open only from label_zoom in
      if (lf && lf.label_zoom && rec.marker.getTooltip()) {
        if (z >= lf.label_zoom) rec.marker.openTooltip(); else rec.marker.closeTooltip();
      }
      if (!rec.symbolIcon) return;
      var f = rec.feature;
      var want = (z >= (f.symbol_min_zoom || state.data.symbol_min_zoom || 8) || f.symbol_major) ? 'glyph' : 'dot';
      if (rec.tier === want) return;
      rec.tier = want;
      rec.marker.setIcon(want === 'glyph' ? rec.symbolIcon : rec.dotIcon);
    });
  }

  function symbolMarker(f, color) {
    var icon = symbolIconFor(f, color);
    if (!icon) return null;
    var m = L.marker(f.coords, { icon: icon, riseOnHover: true });
    m._symbolIcon = icon; m._dotIcon = dotIcon(color, !!f.symbol_major);
    return m;
  }

  function markerFor(f, color) {
    var precision = f.coord_precision || 'place';
    var perm = !(state.data && state.data.hover_labels);  // dense maps: hover labels instead of permanent
    if (f.polygon) {
      // territory polygon (rings of [lat,lng]) with a plain-text label at the anchor
      var approxPoly = precision === 'conjectural';  // reconstructed/inferred outline -> dashed, faint
      var poly = L.polygon(f.polygon, {
        color: color, weight: approxPoly ? 1.6 : 1.4,
        dashArray: approxPoly ? '5 5' : null,
        fillColor: color, fillOpacity: approxPoly ? 0.07 : 0.16
      });
      poly.bindPopup(popupHtml(f), popupOpts());
      poly.bindTooltip(f.name.split(' (')[0], {
        permanent: perm, direction: 'center', className: 'homeland-label'
      });
      return poly;
    }
    if (f.label_only) {
      var anchor = L.circleMarker(f.coords, { radius: 3, weight: 1, color: color,
        fillColor: color, fillOpacity: 0.5, opacity: 0.6 });
      anchor.bindPopup(popupHtml(f), popupOpts());
      anchor.bindTooltip(f.name.split(' (')[0], {
        permanent: perm, direction: 'top', offset: [0, -2], className: 'homeland-label sub'
      });
      return anchor;
    }
    if (f.area_radius_km) {
      // soft approximate-homeland circle with a permanent label
      var circ = L.circle(f.coords, {
        radius: f.area_radius_km * 1000, color: color, weight: 1.5,
        dashArray: '6 5', fillColor: color, fillOpacity: 0.13
      });
      circ.bindPopup(popupHtml(f), popupOpts());
      circ.bindTooltip(f.name.split(' (')[0], {
        permanent: perm, direction: 'center', className: 'homeland-label'
      });
      return circ;
    }
    var opts = {
      radius: f.radius || 7, weight: 2, color: color, fillColor: color, fillOpacity: 0.85
    };
    if (precision === 'area') { opts.fillOpacity = 0.45; opts.dashArray = '3 3'; }
    if (precision === 'conjectural') { opts.fillOpacity = 0; opts.dashArray = '4 3'; }
    if (f.type === 'settlement' || f.type === 'mission' || f.type === 'presidio') {
      opts.radius = 5; opts.weight = 1.5;
    }
    var m = null;
    if (f.symbol && hasGlyph(f.symbol)) m = symbolMarker(f, color);
    if (!m) m = L.circleMarker(f.coords, opts);
    m.bindPopup(popupHtml(f), popupOpts());
    if (f.label_zoom)   // DRAFT 2026-12-29: a standing label, shown from label_zoom in (see retierSymbols)
      // a symbol drawn left of its point (icon_offset < 0) takes its label on the left, so two labels never print over each other
      m.bindTooltip(f.name.split(' (')[0], (f.label_left || (f.icon_offset && f.icon_offset[0] < 0))
        ? { permanent: true, direction: 'left', offset: [((f.icon_offset && f.icon_offset[0]) || 0) - 11, 0], className: 'sym-label perm-label' }
        : { permanent: true, direction: 'right', offset: [11 + ((f.icon_offset && f.icon_offset[0]) || 0), 0], className: 'sym-label perm-label' });
    else if (state.data && state.data.hover_labels)
      m.bindTooltip(f.name.split(' (')[0], { direction: 'top', offset: [0, -12], className: 'sym-label' });
    return m;
  }

  // popups fit narrow screens: never wider than the viewport minus a margin, and kept clear of the zoom buttons
  function popupOpts() {
    if (state.data && state.data.popup_style === 'compact' && window.innerWidth < 700)   // DRAFT 2026-12-30: fit phones
      return { maxWidth: window.innerWidth - 56, minWidth: Math.min(240, window.innerWidth - 56),
               autoPanPaddingTopLeft: L.point(8, 48), autoPanPaddingBottomRight: L.point(8, 8) };
    return { maxWidth: Math.min(380, window.innerWidth - 100), autoPanPaddingTopLeft: L.point(56, 60), autoPanPaddingBottomRight: L.point(24, 12) };
  }

  // DRAFT 2026-12-29 (data-gated: popup_style "compact"). Aodhan: too much at once, and he could not
  // tell what a place was or why it is on the map. So: name, one plain line of context, then the
  // English quotation; original text, details, sources and checking notes fold away.
  function popupCompact(f) {
    var nm = f.name || '', i = nm.indexOf(' ('), title = i > 0 ? nm.slice(0, i) : nm,
        modern = i > 0 ? nm.slice(i + 2).replace(/\)\s*$/, '') : '';
    var h = '<div class="popup compact">';
    h += '<h3>' + esc(title) + '</h3>';
    var sub = [];
    if (modern) sub.push(esc(modern));
    if (f.type) sub.push(esc(f.type));
    if (f.date && f.date.display) sub.push(esc(f.date.display));
    if (sub.length) h += '<p class="popup-sub">' + sub.join(' · ') + '</p>';
    if (f.summary) h += '<p class="popup-summary">' + esc(f.summary) + '</p>';
    if (f.quote && (f.quote.en || f.quote.es)) {
      var main = f.quote.en || f.quote.es;
      h += '<blockquote class="src-quote">“' + esc(main) + '”' +
           (f.quote.short ? '<cite>' + esc(f.quote.short) + '</cite>' : '') + '</blockquote>';
      if (f.quote.en && f.quote.es)
        h += '<details class="fold"><summary>Original text' + (f.quote.lang ? ' (' + esc(f.quote.lang) + ')' : '') +
             '</summary><p class="orig" lang="' + (f.quote.lang === 'French' ? 'fr' : 'es') + '">' + esc(f.quote.es) + '</p></details>';
    }
    var facts = (f.facts || []).filter(function (r) { return r[0] !== 'Where'; });
    var where = (f.facts || []).filter(function (r) { return r[0] === 'Where'; })[0];
    if (facts.length || where) {
      h += '<details class="fold"><summary>More about this place</summary><table class="facts"><tbody>';
      if (where) h += '<tr><th>Where</th><td>' + esc(where[1]) + '</td></tr>';
      facts.forEach(function (r) { h += '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; });
      h += '</tbody></table></details>';
    }
    if (f.sources && f.sources.length) {
      h += '<details class="fold"><summary>Sources (' + f.sources.length + ')</summary><ol class="srcs">';
      f.sources.forEach(function (s) {
        h += '<li>' + esc(s.citation) + (s.url ? ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener">page →</a>' : '') + '</li>';
      });
      h += '</ol></details>';
    }
    var sn = '';
    if (f.verification_note) sn += '<p>' + esc(f.verification_note) + '</p>';
    if (f.coord_precision && f.coord_precision !== 'exact') sn += '<p>Location: ' + esc(PRECISION_LABEL[f.coord_precision] || f.coord_precision) + '.</p>';
    if (f.coord_source) sn += '<p>Location source: ' + esc(f.coord_source) + '</p>';
    if (sn) h += '<details class="fold"><summary>How this was checked</summary>' + sn + '</details>';
    h += '<p class="permalink"><a href="#' + encodeURIComponent(f.id) + '" onclick="navigator.clipboard&&navigator.clipboard.writeText(location.href.split(\'#\')[0]+\'#' + esc(f.id) + '\');return false;" title="Copy permalink">🔗 permalink</a></p>';
    return h + '</div>';
  }

  function popupHtml(f) {
    if (state.data && state.data.popup_style === 'compact') return popupCompact(f);
    var h = '<div class="popup">';
    h += '<h3>' + esc(f.name) + '</h3>';
    var badges = [];
    if (f.register_no) badges.push('<span class="badge reg" title="Military-register number">#' + esc(f.register_no) + '</span>');
    if (f.type) badges.push('<span class="badge type">' + esc(f.type) + '</span>');
    if (f.date && f.date.display) badges.push('<span class="badge date">' + esc(f.date.display) +
      (f.date.confidence && f.date.confidence !== 'exact' ? ' <em>(' + esc(f.date.confidence) + ')</em>' : '') + '</span>');
    if (badges.length) h += '<p class="badges">' + badges.join(' ') + '</p>';
    if (f.photo && f.photo.url) {
      h += '<figure class="popup-photo"><img src="' + esc(f.photo.url) + '" alt="' + esc(f.photo.alt || f.name) + '" loading="lazy">';
      if (f.photo.credit) h += '<figcaption>' + esc(f.photo.credit) + '</figcaption>';
      h += '</figure>';
    }
    if (f.summary) h += '<p>' + esc(f.summary) + '</p>';
    if (f.facts && f.facts.length) {
      h += '<table class="facts"><tbody>';
      f.facts.forEach(function (row) {
        h += '<tr><th>' + esc(row[0]) + '</th><td>' + esc(row[1]) + '</td></tr>';
      });
      h += '</tbody></table>';
    }
    if (f.series && f.series.length) {
      h += '<details class="series-box"><summary>' + esc(f.series_label || 'Dated series') +
           ' (' + f.series.length + ' entries)</summary>';
      h += '<table class="series"><tbody>';
      f.series.forEach(function (row) {
        var srec = row[3] || citeToRecord(row[2], f.ca_volume);
        var scite = row[2]
          ? ' <span class="cite">' + (srec
              ? '<a href="' + caUrl(srec) + '" target="_blank" rel="noopener">' + esc(row[2]) + '</a>'
              : esc(row[2])) + '</span>'
          : '';
        h += '<tr><td>' + esc(row[0]) + '</td><td>' + esc(row[1]) + scite + '</td></tr>';
      });
      h += '</tbody></table></details>';
    }
    if (f.quotes && f.quotes.length) {
      h += '<div class="quotes">';
      f.quotes.forEach(function (q) {
        h += '<blockquote class="src-quote">' + esc(q.text) +
             (q.cite ? '<cite>' + esc(q.cite) + '</cite>' : '') + '</blockquote>';
      });
      h += '</div>';
    }
    if (f.result) h += '<p class="result"><strong>' + esc(f.result) + '</strong></p>';
    if (f.quote && (f.quote.es || f.quote.en)) {
      // The legacy field is named `es`, but it carries English passages and
      // editorial notes too. Tag the language only when the text really is
      // Spanish, and show the attribution when the record supplies one, so a
      // blockquote is never presented as a source quotation without its source.
      var qt = f.quote.es || f.quote.en,
          isEs = /[\u00e1\u00e9\u00ed\u00f3\u00fa\u00f1\u00bf\u00a1]/.test(qt) ||
                 /\b(que|los|las|del|por|con|para|se|es|en|no)\b/i.test(qt) &&
                 !/\b(the|and|was|were|with|which|from)\b/i.test(qt);
      h += '<blockquote' + (isEs ? ' lang="es"' : '') + '>' + esc(qt) +
           (f.quote.source ? '<cite>' + esc(f.quote.source) + '</cite>' : '') + '</blockquote>';
      if (f.quote.es && f.quote.en) h += '<p class="quote-en">(' + esc(f.quote.en) + ')</p>';
    }
    if (f.native_groups && f.native_groups.length)
      h += '<p class="native">Native peoples named in the sources: ' + esc(f.native_groups.join(', ')) + '</p>';
    (f.sources || []).forEach(function (s) {
      h += '<p class="source">' + esc(s.citation);
      var rec = s.ca_record || citeToRecord(s.citation, f.ca_volume);
      if (rec) h += ' \u2014' + recordLink(rec);
      if (s.ia_leaf_url) h += ' \u2014 <a href="' + esc(s.ia_leaf_url) + '" target="_blank" rel="noopener">the manuscript leaf \u2192</a>';
      if (s.url && !rec) h += ' \u2014 <a href="' + esc(s.url) + '" target="_blank" rel="noopener">source \u2192</a>';
      if (s.link_note) h += ' <span class="link-note">(' + esc(s.link_note) + ')</span>';
      h += '</p>';
    });
    var pl = PRECISION_LABEL[f.coord_precision || 'place'];
    if (f.coord_precision && f.coord_precision !== 'exact')
      h += '<p class="precision">📍 ' + esc(pl) + '</p>';
    // Verification detail sits in a fold-out, closed by default, so the popup reads as a map
    // entry and the apparatus is one click away (Aodhan, 2026-12-22, option B).
    // Data-gated additions (fortifications map, 2026-12-23): where a feature names its location source or
    // carries a verification status, they join the notes inside the same fold-out.
    var sn = '';
    if (f.coord_source) sn += '<p class="precision">Location source: ' + esc(f.coord_source) + '</p>';
    if (f.verification) {
      var vlab = { leaf: '\u2713', print: '', unverified: 'Unverified.' }[f.verification] || '';
      sn += '<p class="notes verification ' + esc(f.verification) + '">' + esc(vlab) +
            (f.verification_note ? (vlab ? ' ' : '') + esc(f.verification_note) : '') + '</p>';
    }
    if (f.notes) sn += '<p class="notes">' + esc(f.notes) + '</p>';
    if (sn) h += '<details class="series-box notes-box"><summary>Source notes</summary>' + sn + '</details>';
    h += '<p class="permalink"><a href="#' + encodeURIComponent(f.id) + '" onclick="navigator.clipboard&&navigator.clipboard.writeText(location.href.split(\'#\')[0]+\'#' + esc(f.id) + '\');return false;" title="Copy permalink">🔗 permalink</a></p>';
    return h + '</div>';
  }


  // ---------- C-A deep links ----------
  // The Archives of California catalog resolves #caN-dM to a single record.
  var CA_BASE = 'https://archivesofcalifornia.com/#';
  function caUrl(rec) { return CA_BASE + encodeURIComponent(rec); }
  // Parse a human citation into a record id. Handles "C-A 50 Doc 32",
  // "Dep. Rec. (C-A 48) Doc 29", and a bare "Doc 10" when the feature
  // declares a default volume. Returns null when nothing is resolvable.
  function citeToRecord(text, defaultVol) {
    if (!text) return null;
    var m = /C-A\s*(\d{1,2})\D{0,14}?Docs?\.?\s*(\d{1,4})/i.exec(text);
    if (m) return 'ca' + m[1] + '-d' + m[2];
    if (defaultVol) {
      var b = /^\s*Docs?\.?\s*(\d{1,4})/i.exec(text);
      if (b) return 'ca' + defaultVol + '-d' + b[1];
    }
    return null;
  }
  function recordLink(rec, label) {
    // Label the link with the record id. A popup can carry several manuscript
    // links (one per cited document), so a generic 'View the record' would make
    // them indistinguishable — the id is what a reader cites and searches on.
    var m = /^ca(\d+)-d(\w+)$/.exec(rec || '');
    var txt = label || (m ? 'C-A ' + m[1] + ' \u00b7 doc ' + m[2] : 'View the record');
    return ' <a class="ca-link" href="' + caUrl(rec) + '" target="_blank" rel="noopener">' +
           txt + ' \u2192</a>';
  }

  // ---------- filtering ----------
  function applyFilters() {
    var q = state.query.toLowerCase();
    var shown = 0;
    state.allMarkers.forEach(function (rec) {
      var f = rec.feature;
      // features with an active range (f.active = {first,last}) filter by OVERLAP
      // with the year window; point-dated features keep the original containment test
      var okYear;
      if (f.active && (f.active.first != null || f.active.last != null)) {
        var af = f.active.first != null ? f.active.first : -Infinity;
        var al = f.active.last != null ? f.active.last : Infinity;
        okYear = af <= state.yearMax && al >= state.yearMin;
      } else {
        var y = featureYear(f);
        okYear = y == null || (y >= state.yearMin && y <= state.yearMax);
      }
      var hay = (f.name + ' ' + (f.summary || '') + ' ' + (f.tags || []).join(' ') + ' ' +
                 (f.native_groups || []).join(' ')).toLowerCase();
      var okQuery = !q || hay.indexOf(q) !== -1;
      // data-declared attribute filters (string or array-valued feature fields)
      var okAttr = true;
      for (var k in state.attrSel) {
        var want = state.attrSel[k];
        if (!want) continue;
        var v = f[k];
        if (Array.isArray(v)) { if (v.indexOf(want) === -1) okAttr = false; }
        else if (v !== want) okAttr = false;
      }
      var group = state.layerGroups[rec.layerId];
      var on = okYear && okQuery && okAttr;
      if (group) {
        if (on && !group.hasLayer(rec.marker)) group.addLayer(rec.marker);
        if (!on && group.hasLayer(rec.marker)) group.removeLayer(rec.marker);
      }
      if (on) shown++;
    });
    var c = document.getElementById('feature-count');
    if (c) c.textContent = shown + ' of ' + state.allMarkers.length + ' features shown';
  }

  // ---------- controls ----------
  function buildControls(data) {
    var bar = document.getElementById('controls');
    if (!bar) return;

    // search
    var search = el('input', 'search');
    search.type = 'search';
    search.placeholder = 'Search names, summaries, peoples…';
    search.setAttribute('aria-label', 'Search features');
    search.addEventListener('input', function () { state.query = this.value; applyFilters(); });
    bar.appendChild(search);

    // timeline slider (dual range via two inputs)
    var years = state.allMarkers.map(function (r) { return featureYear(r.feature); })
      .filter(function (y) { return y != null; });
    var lo = data.date_range ? data.date_range[0] : Math.min.apply(null, years);
    var hi = data.date_range ? data.date_range[1] : Math.max.apply(null, years);
    state.yearMin = lo; state.yearMax = hi;
    var wrap = el('div', 'timeline');
    var lbl = el('span', 'timeline-label', lo + '–' + hi);
    function slider(val) {
      var s = el('input');
      s.type = 'range'; s.min = lo; s.max = hi; s.value = val;
      s.setAttribute('aria-label', 'Year filter');
      return s;
    }
    var s1 = slider(lo), s2 = slider(hi);
    function upd() {
      state.yearMin = Math.min(+s1.value, +s2.value);
      state.yearMax = Math.max(+s1.value, +s2.value);
      lbl.textContent = state.yearMin + '–' + state.yearMax;
      applyFilters();
    }
    s1.addEventListener('input', upd); s2.addEventListener('input', upd);
    wrap.appendChild(s1); wrap.appendChild(s2); wrap.appendChild(lbl);
    bar.appendChild(wrap);

    // era preset buttons (data-declared): snap the year window to a named period
    (data.era_presets || []).forEach(function (p) {
      var b = el('button', 'era-btn', esc(p.label));
      b.title = p.from + '–' + p.to;
      b.addEventListener('click', function () {
        s1.value = Math.max(lo, p.from); s2.value = Math.min(hi, p.to); upd();
      });
      wrap.appendChild(b);
    });
    if (data.era_presets && data.era_presets.length) {
      var allBtn = el('button', 'era-btn era-all', 'All years');
      allBtn.addEventListener('click', function () { s1.value = lo; s2.value = hi; upd(); });
      wrap.appendChild(allBtn);
    }

    // view preset buttons (data-declared; DRAFT 2026-12-29): jump to a named district
    if (data.view_presets && data.view_presets.length) {
      var vw = el('span', 'view-presets');
      if (window.innerWidth < 700) {          // phones: one drop-down instead of a row of buttons
        var sel = el('select', 'view-select');
        sel.setAttribute('aria-label', 'Go to a district');
        sel.innerHTML = '<option value="">Go to\u2026</option>' + data.view_presets.map(function (p, i) {
          return '<option value="' + i + '">' + esc(p.label) + '</option>'; }).join('');
        sel.addEventListener('change', function () {
          var p = data.view_presets[+sel.value]; if (p) state.map.setView(p.center, p.zoom); sel.value = ''; });
        vw.appendChild(sel);
        vw.classList.add('compact');
      } else {
        data.view_presets.forEach(function (p) {
          var b = el('button', 'era-btn view-btn', esc(p.label));
          b.addEventListener('click', function () { state.map.setView(p.center, p.zoom); });
          vw.appendChild(b);
        });
      }
      bar.appendChild(vw);
    }

    // data-declared attribute filter dropdowns (e.g. port class, cargo, company)
    (data.attribute_filters || []).forEach(function (af) {
      var sel = el('select', 'attr-filter');
      sel.setAttribute('aria-label', af.label);
      var values = af.values;
      if (!values) {  // derive from the features
        var seen = {};
        state.allMarkers.forEach(function (r) {
          var v = r.feature[af.key];
          (Array.isArray(v) ? v : v != null ? [v] : []).forEach(function (x) { seen[x] = 1; });
        });
        values = Object.keys(seen).sort();
      }
      var opt0 = el('option', null, esc(af.label) + ': all');
      opt0.value = '';
      sel.appendChild(opt0);
      values.forEach(function (v) {
        var o = el('option', null, esc(af.value_labels && af.value_labels[v] || v));
        o.value = v;
        sel.appendChild(o);
      });
      sel.addEventListener('change', function () {
        state.attrSel[af.key] = this.value;
        applyFilters();
      });
      state.attrSel[af.key] = '';
      bar.appendChild(sel);
    });

    // count + cite
    bar.appendChild(el('span', 'count', '<span id="feature-count"></span>'));
    var cite = el('button', 'cite-btn', 'Cite this map');
    cite.addEventListener('click', function () { showCite(data); });
    bar.appendChild(cite);
  }

  function showCite(data) {
    var today = new Date().toISOString().slice(0, 10);
    var url = location.href.split('#')[0];
    var txt = 'Coyne, Aodhan. “' + data.title + '.” Atlas of Alta California. ' +
      'Interactive map. Last updated ' + (data.last_updated || today) + '. ' + url +
      ' (accessed ' + today + ').';
    var box = document.getElementById('cite-box');
    if (!box) {
      box = el('div', 'cite-box'); box.id = 'cite-box';
      document.body.appendChild(box);
    }
    // The citation text is bound with addEventListener, never spliced into an
    // onclick attribute: JSON.stringify() output always begins with a double
    // quote, which closed the attribute and left a truncated, dead handler.
    box.innerHTML = '<p>' + esc(txt) + '</p>';
    var copyBtn = el('button'); copyBtn.textContent = 'Copy';
    copyBtn.addEventListener('click', function () {
      if (navigator.clipboard) { navigator.clipboard.writeText(txt); }
      copyBtn.textContent = 'Copied';
    });
    var closeBtn = el('button'); closeBtn.textContent = 'Close';
    closeBtn.addEventListener('click', function () { box.style.display = 'none'; });
    box.appendChild(copyBtn); box.appendChild(closeBtn);
    box.style.display = 'block';
  }

  // ---------- init ----------
  function init(data) {
    state.data = data;
    document.title = data.title + ' · Atlas of Alta California';
    var h = document.getElementById('map-title');
    if (h) h.textContent = data.title;
    var sub = document.getElementById('map-subtitle');
    if (sub) sub.textContent = data.subtitle || '';
    var ab = document.getElementById('map-abstract');
    if (ab && data.abstract) ab.textContent = data.abstract;
    // data-gated: a map carrying about_block gets its abstract and its `unlocated` list
    // (documented places deliberately not pinned) printed below the map.
    if (data.about_block) {
      var mapEl = document.getElementById('map');
      var sec = document.createElement('section'); sec.className = 'map-about';
      var hh = '<h2>About this map</h2>';
      if (data.abstract) hh += '<p>' + esc(data.abstract) + '</p>';
      if (data.unlocated && data.unlocated.length) {
        hh += '<h3>Documented but not placed on the map (' + data.unlocated.length + ')</h3><ul>';
        data.unlocated.forEach(function (u) {
          hh += '<li><strong>' + esc(u.name) + '.</strong> ' + esc(u.note || '') + '</li>';
        });
        hh += '</ul>';
      }
      sec.innerHTML = hh;
      if (mapEl && mapEl.parentNode) mapEl.parentNode.insertBefore(sec, mapEl.nextSibling);
      document.body.classList.add('has-about');
    }

    var map = L.map('map', { center: data.center || [36.5, -120.5], zoom: data.zoom || 6 });
    state.map = map;
    // Keyless Esri basemaps. "Historic relief" (terrain + hillshade, no modern roads) is the
    // default, matching the Mission Dolores panel maps; Satellite and Topographic stay selectable.
    var ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
    var baseHistoric = L.layerGroup([
      L.tileLayer(ESRI + 'World_Terrain_Base/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 17, maxNativeZoom: 13, attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a>; USGS, NOAA' }),
      L.tileLayer(ESRI + 'World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 17, maxNativeZoom: 13, opacity: 0.35, attribution: '' })
    ]).addTo(map);
    var baseSatellite = L.layerGroup([
      L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 17, maxNativeZoom: 17, attribution: 'Imagery &copy; <a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics' }),
      L.tileLayer(ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 17, maxNativeZoom: 17, attribution: '' })
    ]);
    var baseTopo = L.tileLayer(ESRI + 'World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 17, maxNativeZoom: 17,
      attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, USGS, NGA, EPA, USDA, NPS'
    });
    var baseLayers = { 'Historic relief': baseHistoric, 'Satellite': baseSatellite, 'Modern topographic': baseTopo };

    var layerColors = {};
    var overlays = {};

    // SFEI historical baylands (ca. 1800), drawn live from the CDFW BIOS service (ds3201), as on
    // the panel maps; not redistributed. Fetched only when switched on; on by default only when
    // the map opens over the San Francisco Estuary, the only area it covers.
    var BAYLANDS_FILL = {
      'Tidal / Salt Marsh': '#cfe3a8', 'Tidal Flat': '#ded3b2', 'Marsh Panne / Salt Flat': '#e9e2c8',
      'Beach': '#eadfba', 'Dune': '#e6d8a8', 'Lagoon': '#b9d2e2', 'Shallow Water': '#a9c8dc',
      'Deep Water': '#8fb3cd', 'Grassland / Savanna': '#dde6c4'
    };
    map.createPane('baylands'); map.getPane('baylands').style.zIndex = 350;
    var baylands = L.layerGroup(), baylandsLoaded = false;
    function loadBaylands() {
      if (baylandsLoaded) return; baylandsLoaded = true;
      fetch('https://services2.arcgis.com/Uq9r85Potqm3MfRV/arcgis/rest/services/biosds3201_fpu/FeatureServer/0/query' +
        '?where=' + encodeURIComponent("HEProject='Historical Baylands'") +
        '&outFields=LegLabel&outSR=4326&geometryPrecision=5&maxAllowableOffset=0.0003&f=geojson&resultRecordCount=2000')
        .then(function (r) { return r.json(); })
        .then(function (gj) {
          baylands.addLayer(L.geoJSON(gj, { pane: 'baylands', interactive: false,
            attribution: 'Historical baylands &copy; SFEI, via CDFW BIOS',
            style: function (ft) { return { stroke: false, fillOpacity: 0.8,
              fillColor: BAYLANDS_FILL[ft.properties.LegLabel] || '#c9d8c2' }; } }));
        })
        .catch(function () { baylandsLoaded = false; });
    }
    map.on('overlayadd', function (e) { if (e.layer === baylands) loadBaylands(); });
    if (!data.no_baylands) {  // data-gated (DRAFT 2026-12-29): maps far from the Bay can omit it
      overlays['<span class="swatch" style="background:#cfe3a8"></span> Pre-1850 baylands <em>(SFEI, ca. 1800; SF Estuary only)</em>'] = baylands;
      if (map.getBounds().intersects(L.latLngBounds([37.0, -123.1], [38.6, -121.4]))) {
        baylands.addTo(map); loadBaylands();
      }
    }

    // DRAFT 2026-12-29 (data-gated): soft reference rivers under the routes, for river-borne maps
    if (data.base_rivers && data.base_rivers.length) {
      map.createPane('baseRivers');
      map.getPane('baseRivers').style.zIndex = 360;
      map.getPane('baseRivers').style.pointerEvents = 'none';
      var rv = L.layerGroup();
      data.base_rivers.forEach(function (ln) {
        rv.addLayer(L.polyline(ln, { pane: 'baseRivers', color: '#6f9cc0', weight: 1.3, opacity: 0.85, interactive: false }));
      });
      rv.addTo(map);
      overlays['<span class="swatch" style="background:#6f9cc0"></span> Rivers <em>(modern channels)</em>'] = rv;
    }

    // optional georeferenced period chart (approximate corner-pin); off until toggled
    var histOverlay = null, histSliderEl = null;
    if (data.historical_overlay && data.historical_overlay.image && data.historical_overlay.bounds) {
      var ov = data.historical_overlay;
      histOverlay = L.imageOverlay(ov.image, ov.bounds, {
        opacity: ov.opacity != null ? ov.opacity : 0.7,
        attribution: ov.attribution || '',
        interactive: false
      });
      overlays['<span class="swatch hist"></span> ' + esc(ov.name) +
        (ov.note ? ' <em>(' + esc(ov.note) + ')</em>' : '')] = histOverlay;
    }

    var useCluster = (data.features || []).length > CLUSTER_THRESHOLD && window.L.markerClusterGroup;
    (data.layers || []).forEach(function (ly) {
      layerColors[ly.id] = ly.color;
      var g = useCluster
        ? L.markerClusterGroup({ maxClusterRadius: 36, disableClusteringAtZoom: 9 })
        : L.layerGroup();
      state.layerGroups[ly.id] = g;
      if (!ly.default_off) g.addTo(map);
      overlays['<span class="swatch" style="background:' + ly.color + '"></span> ' + esc(ly.label)] = g;
    });

    (data.features || []).forEach(function (f) {
      var color = layerColors[f.layer] || '#555';
      var m = markerFor(f, color);
      state.allMarkers.push({ feature: f, marker: m, layerId: f.layer,
                              symbolIcon: m._symbolIcon, dotIcon: m._dotIcon, tier: 'glyph' });
      var g = state.layerGroups[f.layer];
      if (g) g.addLayer(m);
    });

    // ---------- DRAFT 2026-12-31: expedition cards (data-gated: data.expedition_cards) ----------
    // Hover a line, or its row in the key, to pick out one expedition; click to hold it and open its card.
    var XPS = {}, XP_ORDER = [], XP_STICKY = null, xpHoverT = null, xpEl = null;
    function xpRegister(r, line, coords) {
      var k = r.exp, E = XPS[k];
      if (!E) {
        var R = (state.data.expeditions || {})[k] || {};
        E = XPS[k] = { key: k, name: R.title || r.exp_name || r.label, keyName: r.exp_name || R.title || r.label,
                       dates: R.dates || '', color: r.color || '#444',
                       dashed: false, lines: [], hits: [], stops: [], routes: [], rec: R };
        XP_ORDER.push(k);
      }
      if (r.path_confidence !== 'documented') E.dashed = true;
      var hit = L.polyline(coords, { weight: 16, opacity: 0, interactive: true });   // a wide, invisible line that is easy to hover
      [line, hit].forEach(function (l) {
        l.bindTooltip(esc(E.keyName) + ' <span class="xp-tip-d">\u00b7 click for its story</span>',
                      { sticky: true, className: 'sym-label xp-tip' });
        l.on('mouseover', function () { xpHoverIn(k); });
        l.on('mouseout', xpHoverOut);
        l.on('click', function (e) { L.DomEvent.stop(e); if (XP_STICKY === k) xpClose(); else xpOpen(k); });
      });
      E.lines.push({ line: line, route: r }); E.hits.push(hit); E.routes.push(r);
      return { hit: hit, stops: E.stops };
    }
    function xpHoverIn(k) { clearTimeout(xpHoverT); xpHoverT = setTimeout(function () { xpFocus(k); }, 90); }
    function xpHoverOut() { clearTimeout(xpHoverT); xpHoverT = setTimeout(function () { xpFocus(XP_STICKY); }, 180); }
    function xpFocus(k) {
      XP_ORDER.forEach(function (key) {
        var E = XPS[key], on = !k || key === k;
        E.lines.forEach(function (o) {
          o.line.setStyle({ opacity: on ? (k ? 1 : 0.8) : 0.12, weight: (k && on) ? 4.5 : 3 });
          if (k && on) o.line.bringToFront();
        });
        E.stops.forEach(function (st) { if (st.marker.setStyle) st.marker.setStyle({ opacity: on ? 1 : 0.15, fillOpacity: on ? 0.85 : 0.1 }); });
      });
      var places = k && XPS[k] && XPS[k].rec.places || [];
      state.allMarkers.forEach(function (rec) {
        if (rec.tier !== 'glyph' || !rec.marker.setOpacity) return;
        var on = !k || places.indexOf(rec.feature.id) >= 0;
        rec.marker.setOpacity(on ? 1 : 0.3);
        var tt = rec.marker.getTooltip && rec.marker.getTooltip();
        if (tt && tt.options.permanent) tt.setOpacity(on ? 1 : 0.3);
      });
      document.querySelectorAll('.xp-key .lrow').forEach(function (el) {
        el.classList.toggle('active', !!XP_STICKY && el.getAttribute('data-k') === XP_STICKY);
        el.classList.toggle('lit', !!k && el.getAttribute('data-k') === k);
      });
    }
    function xpAlso(o) { var a = o && o.also; return !a ? [] : (Array.isArray(a) ? a : [a]); }
    function xpSrc(s) {   // a record: its full citation and page link, then any further pages that support it
      var h = '<p class="source">' + esc(s.text && s.text !== s.citation ? s.text + '. ' : '') + esc(s.citation || '') +
        (s.url ? ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener">page \u2192</a>' : '') + '</p>';
      xpAlso(s).forEach(function (x) {
        h += '<p class="source xp-also">Also: ' + esc(x.citation || '') + (x.url ? ' <a href="' + esc(x.url) + '" target="_blank" rel="noopener">page \u2192</a>' : '') + '</p>';
      });
      return h;
    }
    function xpLink(x) {
      return x.url ? ' <a class="xp-pg" href="' + esc(x.url) + '" target="_blank" rel="noopener" title="' + esc(x.citation || '') + '">page</a>'
                   : (x.citation ? ' <span class="xp-pg" title="' + esc(x.citation) + '">(source)</span>' : '');
    }
    function xpItem(o, lead) {   // a fact with its pages: the text, then a small link to each page that carries it
      var h = '<li>' + (lead ? '<b>' + esc(lead) + '</b> ' : '') + esc(o.text) + xpLink(o);
      xpAlso(o).forEach(function (x) { h += xpLink(x); });
      return h + '</li>';
    }
    function xpClose() { if (xpEl) xpEl.hidden = true; XP_STICKY = null; xpFocus(null); }
    function xpOpen(k) {
      var E = XPS[k]; if (!E) return;
      XP_STICKY = k; xpFocus(k); map.closePopup();
      if (!xpEl) {
        xpEl = el('aside', 'xp-panel'); xpEl.hidden = true;
        document.getElementById('map').appendChild(xpEl);
        L.DomEvent.disableClickPropagation(xpEl); L.DomEvent.disableScrollPropagation(xpEl);
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && xpEl && !xpEl.hidden) xpClose(); });
      }
      var R = E.rec, h = '<button class="xp-close" aria-label="Close">\u00d7</button>' +
        '<div class="xp-head" style="border-left-color:' + esc(E.color) + '"><h3>' + esc(E.name) + '</h3>' +
        (E.dates ? '<p class="xp-dates">' + esc(E.dates) + '</p>' : '') + '</div>';
      var desc = R.summary || (E.routes[0] && E.routes[0].summary) || '';
      if (desc) h += '<p class="xp-desc">' + esc(desc) + '</p>';
      if (R.led_by || (R.people || []).length || R.party) {
        h += '<h4>People</h4><ul class="xp-people">' + (R.led_by ? xpItem(R.led_by, 'Led by') : '');
        (R.people || []).forEach(function (p) { h += xpItem(p); });
        if (R.party) h += xpItem(R.party, 'Party');
        h += '</ul>';
      }
      if ((R.notes || []).length) {   // cited facts that fit no field: conflicting counts, open questions
        h += '<h4>Notes</h4><ul class="xp-people">';
        R.notes.forEach(function (n) { h += xpItem(n); });
        h += '</ul>';
      }
      var st = [], stSeen = {};   // a stop shared by two lines of one expedition is listed once
      E.lines.forEach(function (o) { o.route.stops.forEach(function (s) {
        var key = s.name + '|' + ((s.date || {}).display || '');
        if (!stSeen[key]) { stSeen[key] = 1; st.push(s); }
      }); });
      if (st.length) {
        h += '<h4>On the map</h4><ol class="xp-stops">';
        st.forEach(function (s, i) { h += '<li data-i="' + i + '">' + (s.date && s.date.display ? '<span class="xp-d">' + esc(s.date.display) + '</span> ' : '') + esc(s.name) + '</li>'; });
        h += '</ol>';
      }
      h += '<h4>How the line is drawn</h4><ul class="xp-segs">';
      E.routes.forEach(function (r) {
        var part = (r.label.indexOf(' (') > 0 && E.routes.length > 1) ? r.label.slice(r.label.indexOf(' (') + 2, -1) : '';
        h += '<li>' + (part ? '<b>' + esc(part) + '.</b> ' : '') +
          (r.path_confidence === 'documented' ? 'Solid: drawn through the places a dated journal names, in order.'
                                              : 'Dashed: a reconstruction; the party passed roughly this way.') +
          (r.path_note ? ' ' + esc(r.path_note) : '') + '</li>';
      });
      h += '</ul>';
      if ((R.record || []).length) {
        h += '<h4>The record</h4><p class="xp-note">The journals, diaries, letters and reports known for this expedition, and where to read them.</p>';
        R.record.forEach(function (s) { h += xpSrc(s); });
      }
      var used = [], seen = {};
      E.routes.forEach(function (r) { (r.sources || []).forEach(function (s) { if (!seen[s.citation]) { seen[s.citation] = 1; used.push(s); } }); });
      st.forEach(function (s) { (s.sources || []).forEach(function (x) { if (!seen[x.citation]) { seen[x.citation] = 1; used.push(x); } }); });
      if (used.length) { h += '<details class="fold"><summary>Sources for this map (' + used.length + ')</summary>'; used.forEach(function (s) { h += xpSrc(s); }); h += '</details>'; }
      xpEl.innerHTML = h; xpEl.hidden = false; xpEl.scrollTop = 0;
      xpEl.querySelector('.xp-close').addEventListener('click', xpClose);
      xpEl.querySelectorAll('.xp-stops li').forEach(function (li) {
        li.addEventListener('click', function () {
          var s = st[+li.getAttribute('data-i')], rec = null;
          E.stops.some(function (x) { if (x.feature === s) { rec = x; return true; } });
          map.setView(s.coords, Math.max(map.getZoom(), 8));
          if (rec) setTimeout(function () { rec.marker.openPopup(); }, 250);
        });
      });
    }
    function xpFinish() {
      if (!XP_ORDER.length) return;
      var first = function (k) { var d = (((XPS[k].routes[0] || {}).stops || [])[0] || {}).date || {}; return String(d.iso || '9'); };
      XP_ORDER.sort(function (a, b) { return first(a).localeCompare(first(b)); });
      var ctl = L.control({ position: 'bottomleft' });   // stacked above the symbol key in the same corner, so they never overlap
      ctl.onAdd = function () {
        var box = el('div', 'legend-key line-key xp-key' + (window.innerWidth < 700 ? ' closed' : ''));
        var h = '<h4 class="ktoggle"><span class="karr">' + (window.innerWidth < 700 ? '\u25b8' : '\u25be') + '</span> Which expedition is which</h4><div class="krows">' +
          '<div class="khint">Point at a line to pick it out; click for its story and sources</div>';
        XP_ORDER.forEach(function (k) {
          var E = XPS[k];
          h += '<div class="krow lrow" data-k="' + esc(k) + '"><svg width="30" height="10" aria-hidden="true">' +
            '<line x1="2" y1="5" x2="28" y2="5" stroke="' + esc(E.color) + '" stroke-width="4" stroke-linecap="round"' + (E.dashed ? ' stroke-dasharray="7 4"' : '') + '/></svg>' +
            '<span>' + esc(E.keyName) + '</span></div>';
        });
        box.innerHTML = h + '<div class="krow lrow-note"><span>Solid: a dated journal. Dashed: reconstructed.</span></div></div>';
        box.querySelector('.ktoggle').addEventListener('click', function () {
          box.classList.toggle('closed');
          box.querySelector('.karr').textContent = box.classList.contains('closed') ? '\u25b8' : '\u25be';
        });
        box.querySelectorAll('.lrow').forEach(function (row) {
          var k = row.getAttribute('data-k');
          row.addEventListener('mouseenter', function () { xpHoverIn(k); });
          row.addEventListener('mouseleave', xpHoverOut);
          row.addEventListener('click', function () { if (XP_STICKY === k) xpClose(); else xpOpen(k); });
        });
        L.DomEvent.disableClickPropagation(box); L.DomEvent.disableScrollPropagation(box);
        return box;
      };
      ctl.addTo(map);
      map.on('click', function () { if (XP_STICKY) xpClose(); });
      var xpHash = function () {   // #<expedition id> or #<route id> opens the card
        var id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
        var k = XPS[id] ? id : (XPS[id.replace(/-\d+$/, '')] ? id.replace(/-\d+$/, '') : null);
        if (k) xpOpen(k);
      };
      window.addEventListener('hashchange', xpHash); setTimeout(xpHash, 300);
    }

    (data.routes || []).forEach(function (r) {
      // a route may carry a dense real-corridor `path`; stops remain the named markers
      var coords = (r.path && r.path.length) ? r.path
                 : (r.stops || []).map(function (s) { return s.coords; });
      var line = L.polyline(coords, {
        color: r.color || '#444', weight: 3, opacity: 0.8,
        dashArray: (r.path_confidence && r.path_confidence !== 'documented') ? '8 6' : (r.dash || null)
      });
      var XP = state.data.expedition_cards && r.exp ? xpRegister(r, line, coords) : null;   // DRAFT 2026-12-31
      // A route carries its own citation; show it, and link it to the record.
      if (XP) {
        /* the expedition card replaces the route popup */
      } else if (state.data.popup_style === 'compact' && r.label) {   // DRAFT 2026-12-29: compact route popup
        var ch = '<div class="popup compact route-popup"><h3>' + esc(r.label) + '</h3>';
        if (r.summary) ch += '<p class="popup-summary">' + esc(r.summary) + '</p>';
        ch += '<p class="popup-sub">' + (r.path_confidence === 'documented'
          ? 'Line drawn through the places the journal names, in order.'
          : 'Reconstructed route: the party passed roughly this way; not a surveyed track.') + '</p>';
        if (r.sources && r.sources.length) {
          ch += '<details class="fold"><summary>Sources (' + r.sources.length + ')</summary><ol class="srcs">';
          r.sources.forEach(function (s) {
            ch += '<li>' + esc(s.citation) + (s.url ? ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener">page →</a>' : '') + '</li>';
          });
          ch += '</ol></details>';
        }
        if (r.path_note) ch += '<details class="fold"><summary>How the line is drawn</summary><p>' + esc(r.path_note) + '</p></details>';
        line.bindPopup(ch + '</div>', popupOpts());
        if (state.data.hover_labels) line.bindTooltip(r.label, { sticky: true, className: 'sym-label' });
      } else if (r.label || r.citation) {
        var rh = '<div class="popup route-popup"><h3>' + esc(r.label || 'Route') + '</h3>';
        if (r.path_confidence && r.path_confidence !== 'documented')
          rh += '<p class="precision">\u2014 reconstructed route: he passed roughly this way, not a surveyed track</p>';
        if (r.citation) {
          var rrec = r.ca_record || citeToRecord(r.citation);
          rh += '<p class="source">' + esc(r.citation) + (rrec ? ' \u2014' + recordLink(rrec) : '') + '</p>';
        }
        line.bindPopup(rh + '</div>');
        if (state.data.hover_labels && r.label)   // DRAFT 2026-12-29: name the route on hover
          line.bindTooltip(r.label, { sticky: true, className: 'sym-label' });
      }
      var g = state.layerGroups[r.layer];
      (g || map).addLayer ? (g ? g.addLayer(line) : line.addTo(map)) : line.addTo(map);
      if (XP) { if (g) g.addLayer(XP.hit); else XP.hit.addTo(map); }
      state.routeLines.push(line);
      (r.stops || []).forEach(function (s) {
        var m = markerFor(s, r.color || '#444');
        state.allMarkers.push({ feature: s, marker: m, layerId: r.layer });
        if (XP) XP.stops.push({ marker: m, feature: s, route: r });
        if (g) g.addLayer(m); else m.addTo(map);
      });
    });

    if (data.symbol_key && data.symbol_key.length) {
      var keyCtl = L.control({ position: 'bottomleft' });
      keyCtl.onAdd = function () {
        var box = el('div', 'legend-key');
        var h = '<h4 class="ktoggle"><span class="karr">\u25be</span> ' + esc(data.symbol_key_title || 'Symbols') + '</h4><div class="krows">';
        data.symbol_key.forEach(function (k) {
          var g = G().svg(k.symbol, k.color || '#6b6257', { size: 22, hollow: !!k.hollow });
          if (g) h += '<div class="krow">' + g + '<span>' + esc(k.label) + '</span></div>';
        });
        box.innerHTML = h + '</div>';
        box.querySelector('.ktoggle').addEventListener('click', function () {
          box.classList.toggle('closed');
          box.querySelector('.karr').textContent = box.classList.contains('closed') ? '\u25b8' : '\u25be';
        });
        L.DomEvent.disableClickPropagation(box);
        return box;
      };
      keyCtl.addTo(map);
      map.on('zoomend', retierSymbols);
      retierSymbols();
    }
    if (state.data.expedition_cards) xpFinish();   // added after the symbol key, so it stacks above it

    var lc = L.control.layers(baseLayers, overlays, { collapsed: true }).addTo(map);
    if (window.innerWidth >= 700) lc.expand();

    // opacity slider for the period chart — visible only while the chart layer is on
    if (histOverlay) {
      var startOp = data.historical_overlay.opacity != null ? data.historical_overlay.opacity : 0.7;
      var opCtl = L.control({ position: 'bottomright' });
      opCtl.onAdd = function () {
        var box = el('div', 'hist-opacity');
        box.innerHTML = '<label>Chart opacity</label>';
        var s = el('input'); s.type = 'range'; s.min = 0; s.max = 1; s.step = 0.05; s.value = startOp;
        s.setAttribute('aria-label', 'Historical chart opacity');
        s.addEventListener('input', function () { histOverlay.setOpacity(+this.value); });
        box.appendChild(s);
        box.style.display = 'none';
        L.DomEvent.disableClickPropagation(box);
        histSliderEl = box;
        return box;
      };
      opCtl.addTo(map);
      map.on('overlayadd', function (e) { if (e.layer === histOverlay && histSliderEl) histSliderEl.style.display = 'block'; });
      map.on('overlayremove', function (e) { if (e.layer === histOverlay && histSliderEl) histSliderEl.style.display = 'none'; });
    }

    buildControls(data);
    applyFilters();

    // permalink: #feature-id opens + pans
    function openHash() {
      var id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      state.allMarkers.some(function (rec) {
        if (rec.feature.id === id) {
          // zoom past the clustering cutoff so the marker stands alone, then open
          var open = function () { setTimeout(function () { rec.marker.openPopup(); }, 150); };
          if (map.getZoom() >= 10) { open(); }
          else { map.once('moveend zoomend', open); }
          map.setView(rec.feature.coords, Math.max(map.getZoom(), 10));
          return true;
        }
      });
    }
    window.addEventListener('hashchange', openHash);
    openHash();
  }

  fetch(DATA_URL).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(init).catch(function (e) {
    document.getElementById('map').innerHTML =
      '<p class="load-error">Could not load map data (' + esc(e.message) + ').</p>';
  });
})();
