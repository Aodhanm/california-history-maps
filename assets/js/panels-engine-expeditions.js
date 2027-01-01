/* Panels engine; the Mission Dolores exhibit-series maps (4 standalone pages).
 * Shared by maps/sf-bay-expeditions.html, missionization.html, ranchos-by-era.html,
 * languages.html. Additive to the site: no existing map, page, or data file is
 * touched; enhanced datasets ship under new filenames.
 * Four-era series after the Mission Dolores exhibit panels, over the SFEI
 * ca.-1800 baylands. Pictorial silhouette icons follow the accepted
 * map-symbol-demo manner: filled shapes, white halo, NO enclosing chips.
 * Popup + C-A deep-link logic ported from map-engine.js v6; live site untouched. */
(function () {
  'use strict';

  // ---------- palette ----------
  var SPANISH_BROWN = '#5a3317';
  var RUSSIAN_PURPLE = '#6d3fa0';
  var BAYLANDS_FILL = {
    'Tidal / Salt Marsh':      '#cfe3a8',
    'Tidal Flat':              '#ded3b2',
    'Marsh Panne / Salt Flat': '#e9e2c8',
    'Beach':                   '#eadfba',
    'Dune':                    '#e6d8a8',
    'Lagoon':                  '#b9d2e2',
    'Shallow Water':           '#a9c8dc',
    'Deep Water':              '#8fb3cd',
    'Grassland / Savanna':     '#dde6c4'
  };

  // ---------- pictorial glyphs (24x24 silhouettes, halo drawn by double pass) ----------
  var GLYPHS = {
    // mission after Carmel: wide low nave, curved central pediment with the round
    // window, domed bell tower left, smaller tower right; cut-outs fill="#fff", last
    mission:
      '<path d="M1.6 21v-8.2h20.8V21z"/>' +
      '<path d="M8.6 12.8c0-2.3 1.3-3.8 3.4-3.8s3.4 1.5 3.4 3.8z"/>' +
      '<path d="M2.8 12.8V7.4h5.4v5.4z"/>' +
      '<path d="M3.3 7.4c0-2.1 1-3.4 2.2-3.4s2.2 1.3 2.2 3.4z"/>' +
      '<path d="M5.15 1h.7v1h.95v.7h-.95v1.4h-.7V2.7H4.2V2h.95z"/>' +
      '<path d="M16 12.8V9.2h4.4v3.6z"/>' +
      '<path d="M16.5 9.2c0-1.7.75-2.7 1.7-2.7s1.7 1 1.7 2.7z"/>' +
      '<path fill="#fff" d="M10.65 21v-3.8c0-.9.55-1.5 1.35-1.5s1.35.6 1.35 1.5V21z"/>' +
      '<circle fill="#fff" cx="12" cy="11.7" r=".9"/>' +
      '<path fill="#fff" d="M4.65 11.5V9.8c0-.7.4-1.2.85-1.2s.85.5.85 1.2v1.7z"/>' +
      '<circle fill="#fff" cx="18.2" cy="11.1" r=".7"/>' +
      '<rect fill="#fff" x="13.2" y="16.4" width="1.7" height="1.9"/><rect fill="#fff" x="17.3" y="16.4" width="1.7" height="1.9"/>',
    // asistencia: small chapel with one bell and door
    asistencia:
      '<path fill-rule="evenodd" d="M5 21v-8.4h14V21zM8.6 12.6V8.8h6.8v3.8zM11.2 15.4h1.6v3.2h-1.6zM11.2 9.8h1.6v1.8h-1.6z"/>' +
      '<path d="M11.5 4.4h1v1.1h1.1v1h-1.1v1.7h-1V6.5h-1.1v-1h1.1z"/>',
    // outstation / rancho house: low casa with long roof
    house:
      '<path d="M2.6 12.8 12 6.4l9.4 6.4-1.3 1.9L12 9.1l-8.1 5.6z"/>' +
      '<path fill-rule="evenodd" d="M5 14.2 12 9.4l7 4.8V21H5zM10.9 15.4h2.2V21h-2.2z"/>',
    // pueblo: a couple of adobe houses, low roofs, door and window cut out
    pueblo:
      '<path d="M2.2 20.8v-7.6l4.9-3.2 4.9 3.2v7.6z"/>' +
      '<path d="M12.6 20.8v-6.1l4.1-2.7 4.1 2.7v6.1z"/>' +
      '<path fill="#fff" d="M5.8 20.8v-3.9c0-.8.55-1.3 1.3-1.3s1.3.5 1.3 1.3v3.9z"/>' +
      '<rect fill="#fff" x="15.6" y="16" width="2.2" height="2.2"/>',
    // Sutter's Fort: quadrangle with its two diamond corner bastions (as built)
    sutterfort:
      '<path fill-rule="evenodd" d="M4.4 4.4h15.2v15.2H4.4zm3 3v9.2h9.2V7.4z"/>' +
      '<path d="M4.6.8 8.4 4.6 4.6 8.4.8 4.6z"/>' +
      '<path d="M19.4 15.6l3.8 3.8-3.8 3.8-3.8-3.8z"/>',
    // muzzle-loading smoothbore on a wheeled carriage (accepted glyph sheet):
    // the battery symbol, as on the San Francisco defense map
    cannon:
      '<path d="M3.4 5.6 18 7.6v4L3.4 13.6z"/>' +
      '<path d="M17.6 6.9h2.8v5.4h-2.8z"/>' +
      '<circle cx="2.6" cy="9.6" r="1.9"/>' +
      '<path d="M5 12.4 .6 21.2h3.1L8.4 13.6z"/>' +
      '<circle cx="9.4" cy="16.4" r="4.3"/>',
    // four-bastioned fort, plan (glyph sheet)
    fort:
      '<path d="M19.9 4.1 16.2 12l3.7 7.9L12 16.2l-7.9 3.7L7.8 12 4.1 4.1 12 7.8z"/>',
    // deepwater port (glyph sheet anchor)
    anchor:
      '<path d="M12 .8a3 3 0 00-1.3 5.7v1.8H7.4v2.8h3.3v9.4c-3.2-.6-5.6-2.9-6-5.9l-2.6.7C2.9 19.9 7 23.2 12 23.2s9.1-3.3 9.9-8.3l-2.6-.7c-.4 3-2.8 5.3-6 5.9v-9.4h3.3V8.3h-3.3V6.5A3 3 0 0012 .8zm0 2.3a1 1 0 110 2 1 1 0 010-2z" fill-rule="evenodd"/>',
    // mountain pass: two summits and the gap between (additive)
    pass:
      '<path d="M1 21 8.2 6.5l3.8 7.3 3.8-7.3L23 21z"/>' +
      '<path fill="#fff" d="M9.4 21 12 15.8 14.6 21z"/>',
    // act of possession: a planted cross on a low mound (additive; the possession data already asks for 'cross')
    cross:
      '<path d="M10.6 1.2h2.8v5.2h5.2v2.8h-5.2v9.6h-2.8V9.2H5.4V6.4h5.2z"/>' +
      '<path d="M3.2 22.8c1.6-3 5-4.8 8.8-4.8s7.2 1.8 8.8 4.8z"/>',
    // Russian-American Company: imperial double-headed eagle, heraldic display ;
    // two outward heads under one crown, wings of stepped feathers raised, fanned tail
    eagle:
      /* raised left wing, three feather steps */
      '<path d="M10.9 10.2C9.3 6.9 6.5 5.2 2.3 5c.5 1.3 1.2 2.4 2.2 3.2-1.3.1-2.5.5-3.7 1.2 1 1.1 2.2 1.9 3.6 2.3-1 .6-1.8 1.4-2.4 2.5 1.4.4 2.8.5 4.2.1-.6 1-.9 2-.9 3.2 2.3-.6 4-1.9 5-4z"/>' +
      /* raised right wing, mirrored */
      '<path d="M13.1 10.2c1.6-3.3 4.4-5 8.6-5.2-.5 1.3-1.2 2.4-2.2 3.2 1.3.1 2.5.5 3.7 1.2-1 1.1-2.2 1.9-3.6 2.3 1 .6 1.8 1.4 2.4 2.5-1.4.4-2.8.5-4.2.1.6 1 .9 2 .9 3.2-2.3-.6-4-1.9-5-4z"/>' +
      /* body */
      '<path d="M10.6 8.8h2.8l1 6.3-2.4 2.1-2.4-2.1z"/>' +
      /* fanned tail with notches */
      '<path d="M12 15.9l3.4 2.2 1.2 3-2.4-.8-.9 1.6-1.3-1.2-1.3 1.2-.9-1.6-2.4.8 1.2-3z"/>' +
      /* left neck + head, beak hooked outward */
      '<path d="M11.5 9c.1-2.3-.6-3.9-2.2-4.9.9-.1 1.7 0 2.4.4-.3-.9-.2-1.7.2-2.5-1.6-.2-2.9.2-3.9 1.2l-2.1-.4 1.3 1.4c-.3 1.9.5 3.4 2.4 4.6z" transform="translate(-1.2 0)"/>' +
      /* right neck + head, mirrored */
      '<path d="M12.5 9c-.1-2.3.6-3.9 2.2-4.9-.9-.1-1.7 0-2.4.4.3-.9.2-1.7-.2-2.5 1.6-.2 2.9.2 3.9 1.2l2.1-.4-1.3 1.4c.3 1.9-.5 3.4-2.4 4.6z" transform="translate(1.2 0)"/>' +
      /* single crown above, between the heads */
      '<path d="M9.9 1.9l1-1.3.6 1 .5-1 .6 1 1-1.3.6 2.1H10z"/>' +
      '<rect x="9.9" y="2.7" width="4.2" height=".8"/>',
    // parish / presidio chapel (secular church): nave with a square bell TOWER ; 
    // distinct from the mission's espadaña bell-wall
    parish:
      '<path d="M1.8 21v-7.6h13.4V21z"/>' +
      '<path d="M1 13.6l7.5-4.4 7.5 4.4-.9 1.5-6.6-3.9-6.6 3.9z"/>' +
      '<path d="M15.8 21V8.2h6V21z"/>' +
      '<path d="M15.2 8.6l3.6-3 3.6 3z"/>' +
      '<path fill="#fff" d="M17.6 10.4h2.4v3h-2.4zM6.4 16h3v5h-3z"/>' +
      '<path d="M18.1 2h1.4v2.6h-1.4z"/><path d="M17.2 2.9h3.2v1h-3.2z"/>',

    // Colony Ross: the company eagle knocked out of the four-bastioned fort plan
    ross:
      '<path d="M22.6 1.4 17.6 12l5 10.6L12 17.6 1.4 22.6l5-10.6-5-10.6L12 6.4z"/>' +
      '<g fill="#fff" transform="translate(12 13.1) scale(0.52) translate(-12 -12)">' +
      /* raised left wing, three feather steps */
      '<path d="M10.9 10.2C9.3 6.9 6.5 5.2 2.3 5c.5 1.3 1.2 2.4 2.2 3.2-1.3.1-2.5.5-3.7 1.2 1 1.1 2.2 1.9 3.6 2.3-1 .6-1.8 1.4-2.4 2.5 1.4.4 2.8.5 4.2.1-.6 1-.9 2-.9 3.2 2.3-.6 4-1.9 5-4z"/>' +
      /* raised right wing, mirrored */
      '<path d="M13.1 10.2c1.6-3.3 4.4-5 8.6-5.2-.5 1.3-1.2 2.4-2.2 3.2 1.3.1 2.5.5 3.7 1.2-1 1.1-2.2 1.9-3.6 2.3 1 .6 1.8 1.4 2.4 2.5-1.4.4-2.8.5-4.2.1.6 1 .9 2 .9 3.2-2.3-.6-4-1.9-5-4z"/>' +
      /* body */
      '<path d="M10.6 8.8h2.8l1 6.3-2.4 2.1-2.4-2.1z"/>' +
      /* fanned tail with notches */
      '<path d="M12 15.9l3.4 2.2 1.2 3-2.4-.8-.9 1.6-1.3-1.2-1.3 1.2-.9-1.6-2.4.8 1.2-3z"/>' +
      /* left neck + head, beak hooked outward */
      '<path d="M11.5 9c.1-2.3-.6-3.9-2.2-4.9.9-.1 1.7 0 2.4.4-.3-.9-.2-1.7.2-2.5-1.6-.2-2.9.2-3.9 1.2l-2.1-.4 1.3 1.4c-.3 1.9.5 3.4 2.4 4.6z" transform="translate(-1.2 0)"/>' +
      /* right neck + head, mirrored */
      '<path d="M12.5 9c-.1-2.3.6-3.9 2.2-4.9-.9-.1-1.7 0-2.4.4.3-.9.2-1.7-.2-2.5 1.6-.2 2.9.2 3.9 1.2l2.1-.4-1.3 1.4c.3 1.9-.5 3.4-2.4 4.6z" transform="translate(1.2 0)"/>' +
      /* single crown above, between the heads */
      '<path d="M9.9 1.9l1-1.3.6 1 .5-1 .6 1 1-1.3.6 2.1H10z"/>' +
      '<rect x="9.9" y="2.7" width="4.2" height=".8"/>' +
      '</g>',

    // rancheria; a Native polity or village: domed tule houses
    rancheria:
      '<path d="M3.4 18.6c0-4.6 3-7.8 6.8-7.8s6.8 3.2 6.8 7.8v1.8H3.4z"/>' +
      '<path d="M15.4 20.4v-1.2c0-3.2 2-5.4 4.6-5.4 1.4 0 2.6.6 3.4 1.7-.5 1.9-.7 3.3-.7 4.9z" transform="translate(-1.4 0)"/>' +
      '<path fill="#fff" d="M8.6 20.4v-3.4c0-1.1.7-1.8 1.6-1.8s1.6.7 1.6 1.8v3.4z"/>',

    // longhorn, for hacienda/rancho headquarters when pointed
    longhorn:
      '<path d="M9.7 12.2c0-2.1 1-3.6 2.3-3.6s2.3 1.5 2.3 3.6c0 2.7-1 5.2-2.3 5.2s-2.3-2.5-2.3-5.2z"/>' +
      '<path d="M10.9 9.4C8 8.9 5.3 7.4 4 4.9c2.7-.2 5.5.7 7.5 2.4z"/>' +
      '<path d="M13.1 9.4c2.9-.5 5.6-2 6.9-4.5-2.7-.2-5.5.7-7.5 2.4z"/>'
  };

  function glyphIcon(key, color, size) {
    var paths = GLYPHS[key];
    if (!paths) return null;
    size = size || 24;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 28 28" width="' + size + '" height="' + size + '">' +
      '<g fill="#fff" stroke="#fff" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">' + paths + '</g>' +
      '<g fill="' + color + '">' + paths + '</g></svg>';
    return L.divIcon({ className: 'glyph-marker', html: svg, iconSize: [size, size], iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2] });
  }
  // glyph choice per feature, data-gated with sensible defaults
  function glyphFor(f) {
    if (f.symbol) return f.symbol;
    if (f.type === 'battery') return 'cannon';
    if (f.layer === 'russian') {
      // the company's seats fly the eagle; its farm outstations take the
      // same house symbol as the Spanish outstations (Aodhan's ruling)
      return /ranch/i.test(f.name || '') ? 'house' : 'eagle';
    }
    if (f.layer === 'sutter') return 'sutterfort';
    if (f.layer === 'asistencias') return 'asistencia';
    if (f.layer === 'outstations') return 'house';
    if (f.type === 'mission') return 'mission';
    if (f.type === 'parish') return 'parish';
    if (f.type === 'presidio') return 'fort';
    if (f.type === 'pueblo') return 'pueblo';
    return null;
  }
  function glyphColor(f, fallback) {
    if (f.layer === 'russian') return RUSSIAN_PURPLE;
    if (f.layer === 'sutter') return '#4a4a4a';
    if (f.type === 'battery') return '#8a1f1f';
    if (f.type === 'mission' || f.type === 'presidio' || f.type === 'pueblo' || f.type === 'parish' ||
        f.layer === 'asistencias' || f.layer === 'outstations') return SPANISH_BROWN;
    return fallback || SPANISH_BROWN;
  }

  // ---------- C-A deep links (ported verbatim from map-engine.js) ----------
  var CA_BASE = 'https://archivesofcalifornia.com/#';
  function caUrl(rec) { return CA_BASE + encodeURIComponent(rec); }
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
    var m = /^ca(\d+)-d(\w+)$/.exec(rec || '');
    var txt = label || (m ? 'C-A ' + m[1] + ' · doc ' + m[2] : 'View the record');
    return ' <a class="ca-link" href="' + caUrl(rec) + '" target="_blank" rel="noopener">' + txt + ' →</a>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var PRECISION_LABEL = {
    exact: 'located exactly', place: 'placed at a known settlement or feature',
    area: 'right district, spot approximated', conjectural: 'conjectural placement'
  };

  // one source line: citation, C-A record, manuscript leaf, and a link to each cited page (pages[]) or else to the work
  function srcHtml(s, f) {
    var h = '<p class="source">' + esc(s.citation || '');
    var rec = s.ca_record || citeToRecord(s.citation || '', f && f.ca_volume);
    if (rec) h += ' ; ' + recordLink(rec);
    if (s.ia_leaf_url) h += '; <a href="' + esc(s.ia_leaf_url) + '" target="_blank" rel="noopener">the manuscript leaf →</a>';
    if (s.pages && s.pages.length) h += (/[.)]$/.test(s.citation || '') ? ' ' : '; ') + s.pages.map(function (pg) {
      var lab = /^\d+$/.test(pg.p) ? 'p. ' + pg.p : pg.p;
      return '<a href="' + esc(pg.url) + '" target="_blank" rel="noopener">' + esc(lab) + ' →</a>';
    }).join(' · ');
    else if (s.url && !rec) h += '; <a href="' + esc(s.url) + '" target="_blank" rel="noopener">source →</a>';
    return h + '</p>';
  }
  // a Russian pin carries the Russian-American Company flag, credited because the image is CC BY-SA
  var RUSSIAN_LAYERS = { 'russia-ventures': 1, 'russian': 1, 'russia': 1 };
  function pinEmblem(f) { return (f.nation && EMBLEMS[f.nation]) || (RUSSIAN_LAYERS[f.layer] && EMBLEMS.russia) || null; }
  function buildPopup(f) {
    var em = pinEmblem(f);
    var h = '<div class="popup">' + (em ? '<img class="pop-emblem" src="' + esc(em.src) + '" alt="' + esc(em.alt || '') + '" title="' + esc(em.credit || '') + '">' : '') +
      '<h3>' + esc(f.name) + '</h3>';
    var badges = [];
    if (f.type) badges.push('<span class="badge type">' + esc(f.type) + '</span>');
    if (f.date && f.date.display) badges.push('<span class="badge date">' + esc(f.date.display) +
      (f.date.confidence && f.date.confidence !== 'exact' ? ' <em>(' + esc(f.date.confidence) + ')</em>' : '') + '</span>');
    if (badges.length) h += '<p class="badges">' + badges.join(' ') + '</p>';
    if (f.summary) h += '<p>' + esc(f.summary) + '</p>';
    if (f.facts && f.facts.length) {
      h += '<table class="facts"><tbody>';
      f.facts.forEach(function (row) { h += '<tr><th>' + esc(row[0]) + '</th><td>' + esc(row[1]) + '</td></tr>'; });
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
    if (f.quotes && f.quotes.length) f.quotes.forEach(function (q) {
      h += '<blockquote class="src-quote">' + esc(q.text) + (q.cite ? '<cite>; ' + esc(q.cite) + '</cite>' : '') + '</blockquote>';
    });
    if (f.result) h += '<p class="result"><strong>' + esc(f.result) + '</strong></p>';
    if (f.quote && f.quote.es) {
      h += '<blockquote lang="es">' + esc(f.quote.es) + '</blockquote>';
      if (f.quote.en) h += '<p class="quote-en">(' + esc(f.quote.en) + ')</p>';
    }
    if (f.native_groups && f.native_groups.length)
      h += '<p class="native">Native peoples named in the sources: ' + esc(f.native_groups.join(', ')) + '</p>';
    (f.sources || []).forEach(function (s) { h += srcHtml(s, f); });
    if (f.coord_precision) {
      var SURE = { exact: ['Exact', 'the site survives, or a source fixes it'], place: ['Sure of the place', 'a known mission, town or landmark'],
                   area: ['Sure of the area, not the spot', 'probably within about 5 to 15 km'], conjectural: ['A guess', 'the sources do not fix this place'] };
      var sv = SURE[f.coord_precision] || [f.coord_precision, ''];
      h += '<div class="sure sure-' + esc(f.coord_precision) + '"><b>How sure:</b> ' + esc(sv[0]) + (sv[1] ? ': ' + esc(sv[1]) : '') + '.';
      var why = f.placement || '';
      if (why) h += '<br><b>Why it is here:</b> ' + esc(why);
      h += '</div>';
    }
    // evidence status (additive: pages without an evidence field are unchanged)
    if (f.evidence && f.evidence.status && EVIDENCE_LABEL[f.evidence.status])
      h += '<p class="precision">📜 ' + esc(EVIDENCE_LABEL[f.evidence.status]) + '</p>';
    // notes sit in a fold-out, closed by default: the same markup as map-engine.js
    if (f.notes) h += '<details class="series-box notes-box"><summary>Source notes</summary>' + '<p class="notes">' + esc(f.notes) + '</p></details>';
    // permalink: same markup as map-engine.js, so a pin on these maps can be cited the same way
    if (f.id) h += '<p class="permalink"><a href="#' + encodeURIComponent(f.id) + '" onclick="navigator.clipboard&&navigator.clipboard.writeText(location.href.split(\'#\')[0]+\'#' + esc(f.id) + '\');return false;" title="Copy permalink">🔗 permalink</a></p>';
    if (em && em.credit) h += '<p class="xp-emblem-credit">Emblem: <a href="' + esc(em.url || '') + '" target="_blank" rel="noopener">' + esc(em.credit) + '</a></p>';
    return h + '</div>';
  }

  var EVIDENCE_LABEL = {
    leaf: 'Source read at the manuscript leaf',
    print: 'Checked against the printed source',
    secondary: 'Known only through a secondary source quoting the diary'
  };

  // ---------- page configs (one map per page, chosen by <body data-panel>) ----------
  var PAGES = {
    northern: {
      id: 'northern',
      center: [36.9, -119.8], zoom: 6.5,
      keyNations: [
        { label: 'Spain', nations: ['spain'], emblem: 'spain', layers: ['l1776', 'l1808', 'l1811', 'l1817', 'l1821', 'south-land', 'landings', 'bay-routes', 'passes', 'land', 'spain', 'spanMil'], subs: [{ label: '1769 to 1776', years: [1500, 1799] }, { label: '1806 to 1821', years: [1800, 1821] }] },
        { label: 'Mexico, 1822–1823', nations: ['mexico', 'mexico-empire'], emblem: 'mexico', layers: ['l1822', 'l1823', 'lrecord'] },
        { label: 'Russia', nations: ['russia'], emblem: 'russia', layers: ['russia-ventures', 'russian', 'russia'] },
        { label: 'France', nations: ['france'], emblem: 'france', layers: ['france-visits'], note: 'Ships in port: La Pérouse 1786, Duhaut-Cilly 1827–28' },
        { label: 'Britain', nations: ['britain-gb', 'britain-uk'], emblem: 'britain-gb', layers: ['britain-visits'], note: 'Ships in port: Vancouver 1792–94, Beechey 1826–27' },
        { label: 'United States, 1826–1846', nations: ['usa'], emblem: 'usa', layers: ['us-expeditions'] }
      ],
      symbolKeyClosed: true,
      otherNations: ['l1822', 'l1823', 'lrecord', 'russia-ventures', 'russian', 'russia', 'france-visits', 'britain-visits', 'us-expeditions'],
      otherNationsLabel: 'Other nations: Mexico (1822–23), Russia, France, Britain, the United States',
      pinTips: true, routeLabelsOn: true, lineKey: true, metro: true, smallMissions: true,   // missions small, names on hover
      routeLabels: {
        'portola-1769': 'Portolá 1769', 'portola-1770': 'Portolá 1770', 'fages-crespi-1772': 'Fages and Crespí 1772',
        'rivera-palou-1774': 'Rivera and Palóu 1774', 'rivera-1774': 'Rivera and Palóu 1774, return',
        'anza-1774': 'Anza 1774', 'anza-font-1776': 'Anza 1775–76',
        'zalvidea': 'Zalvidea 1806', 'moraga-north': 'Moraga 1806, north', 'moraga-south': 'Moraga 1806, south'
      },
      // live routes on the coast road and the peninsula, set side by side to match the southern legs
      routeOffsets: { 'anza-1774': 5, 'anza-font-1776': -5, 'portola-1770': 10, 'rivera-palou-1774': -10, 'rivera-1774': -10, 'fages-crespi-1772': 10 },
      note: 'The main Spanish expeditions in California: overland from 1769 to 1823, with the boats that went up the rivers, and the places where ships landed from 1542 on. Each line joins points the sources fix, by the easiest way over the ground; lines that shared a road run side by side, and a line with a white centre is a boat. Hollow pins are placements the sources do not fix. Point at a line to pick it out; click it for its dates, people and sources. Sea voyages are shown only by their landings. Punitive campaigns are on the Military Engagements map.',
      phase2: '',
      files: [
        { f: '../data/northern-expeditions.json' },
        { f: '../data/sf-bay-expeditions.json', only: ['land'], stopsOnly: true },
        { f: '../data/zalvidea-moraga-1806.json', only: ['none-1806'], stopsOnly: true },   // text only: the stops are drawn from the register, checked against Cook
        { f: '../data/possession-acts.json', only: ['spain', 'russia'], bbox: [[32.3, -125.0], [42.1, -114.0]] },
        // north-coast stops already researched for the Borderlands and Bodega-Ross maps, borrowed unchanged
        { f: '../data/borderlands-frontier.json', only: ['spanMil', 'russian'], ids: [
            'goycoechea-s-overland-expedition-to-bo', 'eliza-s-activo-at-bodega-spain-s-last-', 'matute-sutil-bodega-1793',
            'moraga-investigates-russian-bodega', 'moraga-discovers-fort-ross', 'moraga-s-fort-ross-defense-assessment',
            'rac-fur-collecting-begins-at-bodega', 'rac-plate-20-drakes-estero'] },
        { f: '../data/bodega-ross-corridor.json', only: ['russian'], ids: ['aleut-fleet-1811'] },
        { f: '../data/missionization-establishments.json', only: ['missions', 'russian'] }
      ]
    },
    expeditions: {
      id: 'expeditions',
      note: 'The approaches to San Francisco Bay, after the Mission Dolores exhibit panel: five sea expeditions as coastal ribbons running on to where they came from and went, Ayala\u2019s longboat surveys inside the bay, the six land expeditions of 1769 to 1776 with the 1774 reconnaissance drawn out and back, and Moraga\u2019s 1806 expeditions into the Central Valley. Every course is a generalized, interpretive line, never a surveyed track. Diary citations sit on the routes and the key stops; links to records in the Archives of California are catalogue-level matches, not leaf-verified.',
      phase2: '',
      files: [
        { f: '../data/sf-bay-expeditions.json' },
        { f: '../data/missionization-establishments.json', only: ['missions'] },
        { f: '../data/zalvidea-moraga-1806.json', only: ['moraga-north', 'moraga-south'] },
        { f: '../data/moraga-expeditions.json', off: true }
      ]
    },
    missionization: {
      id: 'missionization',
      note: 'Missions, asistencias, outstations, the pueblos, the presidios, the Spanish batteries, the crown stock ranches, and the Russian posts, in pictorial symbols. Founding orders from the C-A catalog sit on the establishments (catalogue matches, not yet read at the leaf, except where a citation says read at the leaf).',
      phase2: '',
      files: [
        { f: '../data/missionization-establishments.json' },
        { f: '../data/missionization-extras.json' }
      ]
    },
    ranchos: {
      id: 'ranchos', colorModes: true,
      note: 'The rancho portal\u2019s own boundaries (ECAI/UCSD geometry), colour by era (Spanish blue, Mexican red) or by granting governor. Every parcel links to its portal record and land case. The portal itself is unchanged.',
      phase2: '',
      files: [
        { f: '../data/ranchos-by-era.json' },
        { f: '../data/secularization-missions.json', off: true }
      ],
      spotlight: { label: 'Spotlight: Suscol', feature: 'rancho-suscol' }
    },
    languages: {
      id: 'languages',
      note: 'The Native nations across every period: language-family homelands, archive-named rancher\u00edas, and Native resistance, diplomacy and land claims from 1769 on, over the pre-1850 shoreline.',
      phase2: '',
      files: [{ f: '../data/native-california.json' }]
    }
  };

  // ---------- map ----------
  var map = L.map('map', { center: [37.45, -122.1], zoom: 9, zoomSnap: 0.5 });
  var ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
  var baseHistoric = L.layerGroup([
    L.tileLayer(ESRI + 'World_Terrain_Base/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles © Esri; USGS, NOAA', maxZoom: 17, maxNativeZoom: 13 }),
    L.tileLayer(ESRI + 'World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}', {
      attribution: '', maxZoom: 17, maxNativeZoom: 13, opacity: 0.35 })
  ]).addTo(map);
  var baseSatellite = L.layerGroup([
    L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Imagery © Esri, Maxar, Earthstar Geographics', maxZoom: 17 }),
    L.tileLayer(ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
      attribution: '', maxZoom: 17 })
  ]);
  L.control.layers({ 'Historic relief': baseHistoric, 'Satellite': baseSatellite }, null,
    { collapsed: true, position: 'topright' }).addTo(map);
  map.createPane('baylands'); map.getPane('baylands').style.zIndex = 350;
  map.createPane('quilt');    map.getPane('quilt').style.zIndex = 390;
  map.createPane('casing');   map.getPane('casing').style.zIndex = 430;
  map.createPane('routes');   map.getPane('routes').style.zIndex = 440;
  map.createPane('hits');     map.getPane('hits').style.zIndex = 435;

  // ---------- baylands base (fetched at runtime from the public CDFW BIOS
  // service, SFEI historical ecology ds3201; not redistributed by this site) ----------
  var BAYLANDS_URL = 'https://services2.arcgis.com/Uq9r85Potqm3MfRV/arcgis/rest/services/biosds3201_fpu/FeatureServer/0/query' +
    '?where=' + encodeURIComponent("HEProject='Historical Baylands'") +
    '&outFields=LegLabel,ClickLabel,RGB&outSR=4326&geometryPrecision=5&maxAllowableOffset=0.0003&f=geojson&resultRecordCount=2000';
  var baylandsLayer = null, baylandsOpacity = 0.8;
  function bayStyle(ft) {
    var fill = BAYLANDS_FILL[ft.properties.LegLabel] || '#c9d8c2';
    return { stroke: false, fillColor: fill, fillOpacity: baylandsOpacity };
  }
  fetch(BAYLANDS_URL).then(function (r) { return r.json(); }).then(function (gj) {
    baylandsLayer = L.geoJSON(gj, {
      pane: 'baylands', style: bayStyle, interactive: false
    }).addTo(map);
  });
  document.getElementById('baylands-toggle').addEventListener('change', function (e) {
    if (!baylandsLayer) return;
    if (e.target.checked) baylandsLayer.addTo(map); else map.removeLayer(baylandsLayer);
  });
  document.getElementById('baylands-opacity').addEventListener('input', function (e) {
    baylandsOpacity = e.target.value / 100;
    if (baylandsLayer) baylandsLayer.setStyle(bayStyle);
  });

  // ---------- era rendering ----------
  var eraGroup = L.layerGroup().addTo(map);
  var dataCache = {}, layerGroups = {}, featureIndex = {};

  var DATA_V = '9'; // bump on every data edit; rsync'd mtimes make Chrome's heuristic cache serve stale JSON
  function loadJSON(url) {
    if (dataCache[url]) return Promise.resolve(dataCache[url]);
    return fetch(url + (url.indexOf('?') >= 0 ? '&' : '?') + 'v=' + DATA_V).then(function (r) {
      if (!r.ok) throw new Error(url + ' → ' + r.status);
      return r.json();
    }).then(function (d) { dataCache[url] = d; return d; });
  }

  function renderFeature(f, color, group) {
    var lyr = null;
    if (f.polygon) {
      lyr = L.polygon(f.polygon, { pane: 'quilt', color: color, weight: 1.1, opacity: 0.9, fillColor: color, fillOpacity: 0.16 });
    } else if (f.coords) {
      var g = glyphFor(f);
      // a symbol this engine has no drawing for (the decree pins' 'scroll') falls through to a plain dot
      var small = CUR && CUR.smallMissions && (f.layer === 'missions' || f.type === 'presidio');   // a page may keep the missions in the background
      var gi = g ? glyphIcon(g, glyphColor(f, color), small ? 13 : (f.layer === 'missions' || f.type === 'presidio' ? 26 : 21)) : null;
      if (gi) {
        lyr = L.marker(f.coords, { icon: gi });
        if (f.name && !small && (f.layer === 'missions' || f.layer === 'russian' || f.type === 'presidio' || f.type === 'parish')) {
          var yr = (f.type === 'parish') ? '' : (f.date && f.date.display ? f.date.display.replace(/^est\.\s*/, '') : '');
          lyr.bindTooltip(esc(f.name) + (yr ? '<br>' + esc(yr) : ''), {
            permanent: true, direction: 'bottom', offset: [0, 10], className: 'est-label', opacity: 1
          });
        }
      } else {
        var hollow = f.coord_precision === 'conjectural' || (f.evidence && f.evidence.status === 'secondary');
        var cls = f.camp ? 'xcamp' : (f._isStop ? 'xstop' : '');
        if (f.coord_precision === 'conjectural' && CUR && CUR.lineKey) {
          var sz = f.camp ? 13 : 17;
          lyr = L.marker(f.coords, { icon: L.divIcon({ className: 'guess-pin ' + cls, iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2],
            html: '<span style="border-color:' + esc(color) + ';color:' + esc(color) + '">?</span>' }) });
        } else
        lyr = L.circleMarker(f.coords, f.camp ? { pane: 'routes', radius: 3.2, color: '#fff', weight: 1.2, fillColor: color, fillOpacity: 1, className: 'xcamp' } : hollow
          ? { pane: 'routes', radius: (f.radius || 4.5) + 0.8, color: color, weight: 2.4, fillColor: '#ffffff', fillOpacity: 0.95, className: cls }
          : { pane: 'routes', radius: f.radius || 4.5, color: '#fff', weight: 1.6, fillColor: color, fillOpacity: 1, className: cls });
      }
    }
    if (!lyr) return 0;
    lyr.bindPopup(buildPopup(f), { maxWidth: 420 });
    var fexps = f._exp ? [f._exp] : (Array.isArray(f.exp) ? f.exp : (f.exp ? [f.exp] : []));
    var fexp = fexps[0] || '';
    var autoLab = f._exp || typeof f.exp === 'string';   // a route's own stop, or a pin tied to one expedition; not pins shared or merely linked
    if (CUR && CUR.pinTips && f.coords && !(lyr.getTooltip && lyr.getTooltip()) && (f.pin_label || (autoLab && fexp && offLine(fexp, f.coords)))) {
      var nm0 = f.name && f.name.length > 60 ? f.name.slice(0, 58) + '…' : (f.name || '');
      var lab = f.pin_label ? '<b style="color:' + esc(color) + '">' + esc(f.pin_label) + '</b>'
        : '<b style="color:' + esc(color) + '">' + esc(fexp) + '</b><br>' + esc(nm0);
      lyr.bindTooltip(lab, { direction: 'top', offset: [0, -10], className: 'pin-tip' });   // on hover only
    }
    // hover name: which expedition or layer the pin belongs to, what it is, when (page flag pinTips; additive)
    if (CUR && CUR.pinTips && f.name && !(lyr.getTooltip && lyr.getTooltip())) {
      var pre = f._exp || (Array.isArray(f.exp) ? f.exp.join(', ') : f.exp) || f._layerLabel || '';
      var nm = f.name.length > 90 ? f.name.slice(0, 88) + '…' : f.name;
      var dt = f.date && f.date.display ? ' (' + f.date.display + ')' : '';
      lyr.bindTooltip((pre ? '<b>' + esc(pre) + '</b><br>' : '') + esc(nm) + esc(dt),
        { direction: 'top', offset: [0, -10], className: 'pin-tip' });
    }
    group.addLayer(lyr);
    if (f.id) featureIndex[f.id] = lyr;
    if (CUR && CUR.lineKey) lyr.on('popupopen', function () {   // moving on to another expedition's pin closes the card
      if (STICKY && fexps.indexOf(STICKY) < 0) closeExpedition();
    });
    if (CUR && CUR.lineKey && f.coords) PINS.push({ lyr: lyr, f: f, exps: fexps, circle: !!lyr.setStyle,
      fo: lyr.options && typeof lyr.options.fillOpacity === 'number' ? lyr.options.fillOpacity : 1 });
    return 1;
  }

  function renderRoute(rt, fallbackColor, group) {
    var color = rt.color || fallbackColor || '#444';
    var pts = rt.path || (rt.stops || []).map(function (s) { return s.coords; }).filter(Boolean);
    var n = 0;
    if (pts.length > 1) {
      // popup text: a route redrawn on the metro network keeps the words of the map it comes from (content_ref)
      var src = (rt.content_ref && ROUTE_INDEX[rt.content_ref]) || rt;
      var rnm = (CUR && CUR.routeLabels && (CUR.routeLabels[rt.id] || (rt.content_ref && CUR.routeLabels[rt.content_ref]))) || rt.map_label || null;
      var popupHtml = buildPopup({
        name: src.label || rt.label || rt.id, summary: src.summary || '',
        sources: src.sources || [],
        notes: src.path_confidence ? 'course: ' + src.path_confidence : null
      });
      // pieces: metro corridors (shared geometry, lane offsets) or one plain line (additive: non-metro pages unchanged)
      var pieces = [];
      if (CUR && CUR.metro && METRO && rt.segments) {
        rt.segments.forEach(function (sg) {
          var gs = sg.sure === 'inferred';   // a stretch whose course the sources do not fix: dotted
          if (sg.c && METRO.corridors[sg.c]) pieces.push({ pts: METRO.corridors[sg.c].path, off: laneOffset(rt.line || rt.id, sg.c), cname: METRO.corridors[sg.c].name || '', guess: gs });
          else if (sg.p && sg.p.length > 1) pieces.push({ pts: sg.p, off: 0, cname: sg.how || '', guess: gs });
        });
      } else {
        var off0 = (typeof rt.offset === 'number' ? rt.offset : 0) || (CUR && CUR.routeOffsets && CUR.routeOffsets[rt.id]) || 0;
        pieces.push({ pts: pts, off: off0, cname: '' });
      }
      var metroOn = !!(CUR && CUR.metro && METRO);
      var W = metroOn ? METRO.w : 3.2;
      var unknown = rt.style === 'unknown';
      var line = null;
      // join connected stretches of the same style into one drawn line, each keeping its own lane shift: drawn
      // separately, short river stretches became capped pills with gaps at low zoom
      var chains = [];
      pieces.forEach(function (pc) {
        var last = chains[chains.length - 1], lp = last && last[last.length - 1];
        var a = lp && lp.pts[lp.pts.length - 1], b = pc.pts[0];
        if (lp && lp.guess === pc.guess && a && b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 2e-4) last.push(pc);
        else chains.push([pc]);
      });
      chains.forEach(function (ch) {
        var pc = { guess: ch[0].guess, cname: ch.length === 1 ? ch[0].cname : '', off: ch.some(function (x) { return x.off; }), ch: ch };
        var oo = {}, dp = pc.off ? chainLL(ch) : [].concat.apply([], ch.map(function (x, i) { return i ? x.pts.slice(1) : x.pts; })), offL = [];
        var cas = L.polyline(dp, Object.assign({ pane: 'casing', color: '#ffffff', weight: unknown ? 5 : W + 3, opacity: 0.95, lineJoin: 'round', lineCap: 'round', className: 'xfade' }, oo));
        line = L.polyline(dp, Object.assign({ pane: 'routes', color: color, weight: unknown ? 2.4 : W, opacity: 1,
          dashArray: unknown ? '2 7' : (pc.guess ? '0.1 7' : (metroOn ? null : (rt.dash || null))), lineJoin: 'round', lineCap: 'round', className: 'xfade' }, oo));
        if (!(rnm && CUR && CUR.lineKey)) line.bindPopup(popupHtml, { maxWidth: 420 });
        if (rnm && CUR && CUR.pinTips) line.bindTooltip(esc(rnm) + (pc.cname ? '<br><span class="tip-sub">' + esc(pc.cname) + '</span>' : ''), { sticky: true, className: 'pin-tip' });
        group.addLayer(cas); group.addLayer(line);
        var white = null;
        if (metroOn && rt.mode === 'boat' && !unknown && !pc.guess) {   // boats: a white centre line, as transit maps draw ferries (not on dotted stretches)
          white = L.polyline(dp, Object.assign({ pane: 'routes', color: '#ffffff', weight: 1.3, opacity: 0.95, interactive: false, lineCap: 'round', className: 'xfade' }, oo));
          group.addLayer(white);
        }
        if (rnm && CUR && CUR.lineKey) {
          (ROUTE_LAYERS[rnm] = ROUTE_LAYERS[rnm] || []).push({ line: line, cas: cas, white: white });
          var hit = L.polyline(dp, Object.assign({ pane: 'hits', color: '#000', opacity: 0, weight: 16, lineCap: 'round', lineJoin: 'round' }, oo));
          group.addLayer(hit);
          if (CUR.pinTips) hit.bindTooltip(esc(rnm) + (pc.cname ? '<br><span class="tip-sub">' + esc(pc.cname) + '</span>' : ''), { sticky: true, className: 'pin-tip' });
          [line, hit].forEach(function (L2) {
            L2.on('mouseover', function () { hoverIn(rnm); });
            L2.on('mouseout', hoverOut);
            L2.on('click', function (e) { L.DomEvent.stop(e); openExpedition(rnm); });
          });
          offL.push(hit);
        }
        if (pc.off) { offL.push(cas, line); if (white) offL.push(white); OFFS.push({ ch: ch, layers: offL }); }
      });
      n++;
      if (rnm && CUR && CUR.routeLabelsOn && !rt.no_label) {
        var at = rt.label_at || pts[Math.floor(pts.length / 2)];
        var lm = L.marker(at, { icon: L.divIcon({ className: 'route-end-anchor', html: '', iconSize: [1, 1] }), interactive: false });
        lm.bindTooltip('<span style="color:' + esc(color) + '">' + esc(rnm) + '</span>',
          { permanent: true, direction: 'center', className: 'route-name-label', opacity: 1 });
        group.addLayer(lm);
        if (CUR && CUR.lineKey) (ROUTE_LAYERS[rnm] = ROUTE_LAYERS[rnm] || []).push({ lab: lm });
      }
      if (rnm && CUR && CUR.lineKey) {
        var E = EXPS[rnm] = EXPS[rnm] || { name: rnm, color: color, line: rt.line || rt.id, srcs: [], rts: [] };
        E.srcs.push(src); E.rts.push(rt);
      }
      if (rnm && !rt.no_label) LINE_ROWS.push({ name: rnm, color: color, dash: metroOn ? null : (rt.dash || null), boat: rt.mode === 'boat', unknown: unknown, grp: group });
      if (rnm) (rt.stops || []).forEach(function (s) { if (!s._exp) s._exp = rnm; });
    }
    (rt.ends || []).forEach(function (e) {
      if (!e.at || !e.label) return;
      var m = L.marker(e.at, { icon: L.divIcon({ className: 'route-end-anchor', html: '', iconSize: [1, 1] }), interactive: false });
      m.bindTooltip(esc(e.label), { permanent: true, direction: 'right', offset: [6, 0], className: 'route-end-label', opacity: 1 });
      group.addLayer(m);
    });
    (rt.stops || []).forEach(function (s) { s._isStop = true; n += renderFeature(s, color, group); });
    return n;
  }

  var MEXICAN_LAYERS = { arguello: 1, echeandia: 1, victoria: 1, figueroa: 1, interim: 1, alvarado: 1, micheltorena: 1, pico: 1, unattributed: 1 };
  function featureFill(era, f, layerColor) {
    if (era.colorModes && era._mode !== 'governor' && f.type === 'rancho') {
      if (f.layer === 'spanish') return '#5b7f92';
      if (MEXICAN_LAYERS[f.layer]) return '#c0603f';
    }
    return layerColor;
  }

  var CUR = null, LINE_ROWS = [], ROUTE_INDEX = {}, METRO = null, EXP_PIECES = {}, ROUTE_LAYERS = {}, STICKY = null;
  var EXPS = {}, EXP_REC = {}, PINS = [], hoverT = null, OFFS = [];
  // side-by-side lanes: shift a line sideways in screen pixels at the current zoom. The path is first simplified to the
  // size of the shift, corners are joined with a capped miter, and any point that would run backwards is dropped, so a
  // bend tighter than the shift cannot fold the line into a loop.
  function offsetLL(latlngs, off) {
    var z = map.getZoom();
    off = off * Math.max(0, Math.min(1, (z - 7) / 3));      // lanes fade in with zoom: none at 7 and below, full from 10
    if (Math.abs(off) < 0.5) return latlngs.map(function (v) { return L.latLng(v[0], v[1]); });
    var P = latlngs.map(function (ll) { return map.project(L.latLng(ll[0], ll[1]), z); });
    P = L.LineUtil.simplify(P, Math.max(1.5, Math.abs(off) * 1.5));
    if (P.length < 2) return latlngs;
    var nrm = function (a, b) { var dx = b.x - a.x, dy = b.y - a.y, l = Math.sqrt(dx * dx + dy * dy) || 1; return L.point(-dy / l, dx / l); };
    var out = [], src = [];
    for (var i = 0; i < P.length; i++) {
      var nA = i > 0 ? nrm(P[i - 1], P[i]) : nrm(P[0], P[1]);
      var nB = i < P.length - 1 ? nrm(P[i], P[i + 1]) : nA;
      var mx = nA.x + nB.x, my = nA.y + nB.y, ml = Math.sqrt(mx * mx + my * my);
      if (ml < 0.6) { out.push(P[i].add(nA.multiplyBy(off))); out.push(P[i].add(nB.multiplyBy(off))); src.push(i, i); }
      else {
        var ux = mx / ml, uy = my / ml, cos = ux * nB.x + uy * nB.y, len = off / Math.max(cos, 0.6);
        out.push(L.point(P[i].x + ux * len, P[i].y + uy * len)); src.push(i);
      }
    }
    var keep = [out[0]];
    for (var k = 1; k < out.length; k++) {
      var a = keep[keep.length - 1], b = out[k], o0 = P[Math.max(0, src[k] - 1)], o1 = P[src[k]];
      var dx = b.x - a.x, dy = b.y - a.y, ox = o1.x - o0.x, oy = o1.y - o0.y;
      if (dx * ox + dy * oy >= 0 || k === out.length - 1) keep.push(b);
    }
    keep = unloop(keep, Math.max(40, Math.abs(off) * 8));
    return keep.map(function (p) { return map.unproject(p, z); });
  }
  // a chain of stretches as one line: each shifted into its own lane, joined end to end
  function chainLL(ch) {
    var out = [];
    ch.forEach(function (x) { var q = x.off ? offsetLL(x.pts, x.off) : x.pts.map(function (v) { return L.latLng(v[0], v[1]); }); out = out.concat(q); });
    return out;
  }
  // where a shifted line still crosses itself within a short run (a bend tighter than the shift), cut the loop out
  function segX(a, b, c, d) {
    var r = b.subtract(a), q = d.subtract(c), den = r.x * q.y - r.y * q.x;
    if (Math.abs(den) < 1e-9) return null;
    var t = ((c.x - a.x) * q.y - (c.y - a.y) * q.x) / den, u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den;
    return (t > 0 && t < 1 && u > 0 && u < 1) ? L.point(a.x + t * r.x, a.y + t * r.y) : null;
  }
  function unloop(P, maxRun) {
    for (var i = 0; i < P.length - 3; i++) {
      var run = 0;
      for (var j = i + 2; j < P.length - 1; j++) {
        run += P[j].distanceTo(P[j - 1]);
        if (run > maxRun) break;
        var X = segX(P[i], P[i + 1], P[j], P[j + 1]);
        if (X) { P.splice(i + 1, j - i, X); break; }
      }
    }
    return P;
  }
  map.on('zoomend', function () {
    OFFS.forEach(function (o) { var ll = chainLL(o.ch); o.layers.forEach(function (l) { l.setLatLngs(ll); }); });
  });
  function hoverIn(name) { clearTimeout(hoverT); hoverT = setTimeout(function () { focusLine(name); }, 90); }
  function hoverOut() { clearTimeout(hoverT); hoverT = setTimeout(function () { focusLine(STICKY); }, 180); }
  var xpEl = null;
  function closeExpedition() { if (xpEl) xpEl.hidden = true; STICKY = null; focusLine(null); }
  function openExpedition(name) {
    var E = EXPS[name]; if (!E) return;
    var kr = ROWS_BY_NAME[name];      // a route in a layer switched off: switch the layer on first
    if (kr && kr.grp && !eraGroup.hasLayer(kr.grp)) { eraGroup.addLayer(kr.grp); if (kr.grp._cb) kr.grp._cb.checked = true; }
    STICKY = name; focusLine(name); map.closePopup();
    if (!xpEl) {
      xpEl = document.createElement('aside'); xpEl.className = 'xp-panel'; xpEl.hidden = true;
      document.getElementById('map').appendChild(xpEl);
      L.DomEvent.disableClickPropagation(xpEl); L.DomEvent.disableScrollPropagation(xpEl);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && xpEl && !xpEl.hidden) closeExpedition(); });
    }
    var R = EXP_REC[E.line] || {};
    var h = '<button class="xp-close" aria-label="Close">×</button>' +
      '<div class="xp-head" style="border-left-color:' + esc(E.color) + '">' +
      (R.nation && EMBLEMS[R.nation] ? '<img class="xp-emblem" src="' + esc(EMBLEMS[R.nation].src) + '" alt="' + esc(EMBLEMS[R.nation].alt || '') + '" title="' + esc(EMBLEMS[R.nation].credit || '') + '">' : '') +
      '<h3>' + esc(R.title || name) + '</h3>' +
      (R.dates ? '<p class="xp-dates">' + esc(R.dates) + '</p>' : '') + '</div>';
    var first = function (o) { return (o.stops || []).map(function (x) { return (x.date || {}).iso || '9'; }).sort()[0] || '9'; };
    var ordered = E.srcs.slice().sort(function (a, b) { return first(a).localeCompare(first(b)); });   // tell the story in date order
    var seen = {}, desc = R.summary || ordered.map(function (s) { return s.summary; }).filter(function (t) { if (!t || seen[t]) return false; seen[t] = 1; return true; }).join(' ');
    if (desc) h += '<p class="xp-desc">' + esc(desc) + '</p>';
    if (R.led_by || (R.people || []).length || R.party) {
      h += '<h4>People</h4><ul class="xp-people">' + (R.led_by ? '<li><b>Led by</b> ' + esc(R.led_by) + '</li>' : '');
      (R.people || []).forEach(function (p) { h += '<li>' + esc(p) + '</li>'; });
      h += '</ul>' + (R.party ? '<p class="xp-party">' + esc(R.party) + '</p>' : '');
      (R.people_sources || []).forEach(function (s) { h += srcHtml(s); });
    }
    var st = PINS.filter(function (p) { return p.exps.indexOf(name) >= 0 && p.f && p.f.name; });
    st.sort(function (a, b) { return String((a.f.date || {}).iso || '9').localeCompare(String((b.f.date || {}).iso || '9')); });
    if (st.length) {
      h += '<h4>On the map</h4><ol class="xp-stops">';
      st.forEach(function (p, i) { h += '<li data-i="' + i + '">' + (p.f.date && p.f.date.display ? '<span class="xp-d">' + esc(p.f.date.display) + '</span> ' : '') + esc(p.f.name) + '</li>'; });
      h += '</ol>';
    }
    var segs = [];
    E.rts.slice().sort(function (a, b) { return first(a).localeCompare(first(b)); }).forEach(function (r) {
      (r.segments || []).forEach(function (sg) { if (sg.how) segs.push(sg); });
    });
    if (segs.length) {
      h += '<h4>How the line is drawn</h4><ol class="xp-segs">';
      segs.forEach(function (sg) {
        h += '<li' + (sg.sure === 'inferred' ? ' class="inf"' : '') + '>' + (sg.from ? '<b>' + esc(sg.from) + (sg.to ? ' → ' + esc(sg.to) : '') + '.</b> ' : '') +
          esc(sg.how) + (sg.ev ? ' <span class="xp-ev">(' + esc(sg.ev) + ')</span>' : '') +
          (sg.sure === 'inferred' ? ' <span class="xp-inf">Dotted: inferred, not recorded.</span>' : '') + '</li>';
      });
      h += '</ol>';
    }
    if ((R.known_sources || []).length) {
      h += '<h4>The record</h4><p class="xp-note">The diaries, letters and accounts known for this expedition, and where to read them.</p>';
      R.known_sources.forEach(function (s) { h += srcHtml(s); });
    }
    var used = [], useen = {};
    E.srcs.concat(st.map(function (p) { return p.f; })).forEach(function (o) {
      (o.sources || []).forEach(function (s) { var k = s.citation || ''; if (!useen[k]) { useen[k] = 1; used.push(s); } });
    });
    if (used.length) { h += '<h4>Sources for this map</h4>'; used.forEach(function (s) { h += srcHtml(s); }); }
    if (R.nation && EMBLEMS[R.nation] && EMBLEMS[R.nation].credit)   // CC BY-SA images: the credit travels with the image
      h += '<p class="xp-emblem-credit">Emblem: <a href="' + esc(EMBLEMS[R.nation].url || '') + '" target="_blank" rel="noopener">' + esc(EMBLEMS[R.nation].credit) + '</a></p>';
    xpEl.innerHTML = h; xpEl.hidden = false; xpEl.scrollTop = 0;
    xpEl.querySelector('.xp-close').addEventListener('click', closeExpedition);
    xpEl.querySelectorAll('.xp-stops li').forEach(function (li) {
      li.addEventListener('click', function () {
        var p = st[+li.getAttribute('data-i')], ll = p.lyr.getLatLng();
        map.setView(ll, Math.max(map.getZoom(), 9)); p.lyr.openPopup();
      });
    });
  }
  // is a pin more than 6 km from every drawn line of its own expedition? (point-to-segment, equirectangular km)
  function offLine(exp, ll) {
    var arr = EXP_PIECES[exp]; if (!arr || !arr.length) return true;
    var k = Math.cos(ll[0] * Math.PI / 180), best = 1e9;
    arr.forEach(function (pts) {
      for (var i = 0; i + 1 < pts.length; i++) {
        var ax = (pts[i][1] - ll[1]) * k, ay = pts[i][0] - ll[0], bx = (pts[i + 1][1] - ll[1]) * k, by = pts[i + 1][0] - ll[0];
        var dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
        var t = L2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L2)) : 0;
        var px = ax + t * dx, py = ay + t * dy, dd = Math.sqrt(px * px + py * py) * 111.2;
        if (dd < best) best = dd;
      }
    });
    return best > 6;
  }
  function focusLine(name) {
    Object.keys(ROUTE_LAYERS).forEach(function (k) {
      var on = !name || k === name;
      ROUTE_LAYERS[k].forEach(function (o) {
        if (o.line) o.line.setStyle({ opacity: on ? 1 : 0.12 });
        if (o.cas) o.cas.setStyle({ opacity: on ? 0.95 : 0 });
        if (o.white) o.white.setStyle({ opacity: on ? 0.95 : 0.12 });
        if (o.lab && o.lab.getTooltip()) o.lab.getTooltip().setOpacity(on ? 1 : 0.15);
        if (name && on && o.line) o.line.bringToFront();
      });
    });
    PINS.forEach(function (p) {
      var on = !name || p.exps.indexOf(name) >= 0, dim = p.exps.length ? 0.15 : 0.35, k = on ? 1 : dim;
      if (p.circle) p.lyr.setStyle({ opacity: k, fillOpacity: p.fo * k }); else if (p.lyr.setOpacity) p.lyr.setOpacity(k);
      var tt = p.lyr.getTooltip && p.lyr.getTooltip();
      if (tt && tt.options.permanent) tt.setOpacity(k);
    });
    document.querySelectorAll('.line-key .lrow').forEach(function (el) {
      el.classList.toggle('active', !!STICKY && el.getAttribute('data-name') === STICKY);
    });
  }
  // metro lanes: on each corridor, the lines using it sit side by side in one fixed order, centred on the corridor
  function laneOffset(line, cid) {
    var u = METRO.usage[cid] || [line];
    var i = u.indexOf(line); if (i < 0) i = 0;
    return (i - (u.length - 1) / 2) * METRO.step;
  }
  function buildMetro(datasets) {
    METRO = null;
    datasets.forEach(function (dd) {
      if (METRO || !dd || !dd.corridors || !dd.metro) return;
      var order = dd.metro.lane_order || [];
      var usage = {};
      (dd.routes || []).forEach(function (r) {
        (r.segments || []).forEach(function (sg) {
          if (!sg.c) return;
          var ln = r.line || r.id;
          usage[sg.c] = usage[sg.c] || [];
          if (usage[sg.c].indexOf(ln) < 0) usage[sg.c].push(ln);
        });
      });
      Object.keys(usage).forEach(function (c) {
        usage[c].sort(function (a, b) {
          var ia = order.indexOf(a), ib = order.indexOf(b);
          return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
        });
      });
      METRO = { corridors: dd.corridors, usage: usage, w: dd.metro.line_width || 4, step: dd.metro.step || 4 };
    });
  }
  function showEra(era) {
    eraGroup.clearLayers(); layerGroups = {}; featureIndex = {};
    CUR = era; LINE_ROWS = []; EXP_PIECES = {}; ROUTE_LAYERS = {}; STICKY = null; EXPS = {}; PINS = []; EXP_REC = {}; OFFS = [];
    if (xpEl) xpEl.hidden = true;
    var noteEl = document.getElementById('panel-note');
    var modeHtml = '';
    if (era.colorModes) {
      if (!era._mode) era._mode = 'era';
      modeHtml = ' <span class="mode-switch">Colour: ' +
        '<label><input type="radio" name="rmode" value="era"' + (era._mode === 'era' ? ' checked' : '') + '> Spanish / Mexican</label> ' +
        '<label><input type="radio" name="rmode" value="governor"' + (era._mode === 'governor' ? ' checked' : '') + '> by governor</label></span>';
    }
    noteEl.innerHTML = esc(era.note) + ' <span class="phase2">' + esc(era.phase2) + '</span>' + modeHtml +
      (era.spotlight ? ' <button class="spot-chip" id="spot-btn">' + esc(era.spotlight.label) + '</button>' : '');
    if (era.colorModes) noteEl.querySelectorAll('input[name="rmode"]').forEach(function (r) {
      r.addEventListener('change', function () { era._mode = r.value; showEra(era); });
    });
    var boxes = document.getElementById('layer-boxes');
    boxes.innerHTML = '';
    var count = 0;
    Promise.all(era.files.map(function (spec) { return loadJSON(spec.f); })).then(function (datasets) {
      ROUTE_INDEX = {};
      datasets.forEach(function (dd) { (dd.routes || []).forEach(function (r) { if (!ROUTE_INDEX[r.id]) ROUTE_INDEX[r.id] = r; }); });
      if (era.metro) buildMetro(datasets);
      datasets.forEach(function (dd) { if (dd && dd.expeditions) Object.keys(dd.expeditions).forEach(function (k) { if (!EXP_REC[k]) EXP_REC[k] = dd.expeditions[k]; }); });
      datasets.forEach(function (dd) { if (dd && dd.bibliography && !BIBLIO) BIBLIO = dd.bibliography; if (dd && dd.emblems) Object.keys(dd.emblems).forEach(function (k) { if (!EMBLEMS[k]) EMBLEMS[k] = dd.emblems[k]; }); });
      addBibButton();
      if (BIBLIO && /[?&]bibliography\b/.test(location.search)) showBib();   // shareable: ?bibliography opens the list
      // every drawn line per expedition name, so a pin can tell whether it sits on its own line
      datasets.forEach(function (dd, di) {
        var sp = era.files[di];
        if (!dd || sp.stopsOnly || sp.ids) return;
        (dd.routes || []).forEach(function (rt) {
          if (sp.only && sp.only.indexOf(rt.layer) === -1) return;
          var nm = (era.routeLabels && (era.routeLabels[rt.id] || (rt.content_ref && era.routeLabels[rt.content_ref]))) || rt.map_label;
          if (!nm) return;
          var arr = EXP_PIECES[nm] = EXP_PIECES[nm] || [];
          if (era.metro && METRO && rt.segments) rt.segments.forEach(function (sg) {
            if (sg.c && METRO.corridors[sg.c]) arr.push(METRO.corridors[sg.c].path); else if (sg.p && sg.p.length > 1) arr.push(sg.p);
          });
          else if (rt.path && rt.path.length > 1) arr.push(rt.path);
        });
      });
      datasets.forEach(function (data, di) {
        var spec = era.files[di];
        var wanted = function (layerId) { return !spec.only || spec.only.indexOf(layerId) !== -1; };
        (data.layers || []).forEach(function (l) {
          if (!wanted(l.id)) return;
          var key = spec.f + '::' + l.id;
          var g = L.layerGroup();
          layerGroups[key] = { group: g, color: l.color || '#666', label: l.label || '' };
          var lOff = spec.off || l.off;   // a layer may start switched off (l.off in the register)
          g._cb = null; g._lid = l.id;
          if (!lOff) { eraGroup.addLayer(g); }
          var lab = document.createElement('label');
          lab.innerHTML = '<input type="checkbox" ' + (lOff ? '' : 'checked') + '> <span class="swatch" style="background:' +
            esc(l.color || '#666') + '"></span>' + esc(l.label || l.id);
          g._cb = lab.querySelector('input');
          lab.querySelector('input').addEventListener('change', function (e) {
            if (e.target.checked) eraGroup.addLayer(g); else eraGroup.removeLayer(g);
          });
          boxes.appendChild(lab);
        });
        (data.features || []).forEach(function (f) {
          if (!wanted(f.layer)) return;
          if (spec.ids && spec.ids.indexOf(f.id) === -1) return;   // borrow single features from a live dataset (additive)
          // optional bounding box per file spec (additive: specs without bbox are unchanged)
          if (spec.bbox && f.coords && !(f.coords[0] >= spec.bbox[0][0] && f.coords[0] <= spec.bbox[1][0] &&
              f.coords[1] >= spec.bbox[0][1] && f.coords[1] <= spec.bbox[1][1])) return;
          var slot = layerGroups[spec.f + '::' + f.layer];
          if (!slot) { slot = layerGroups[spec.f + '::' + f.layer] = { group: L.layerGroup(), color: '#666' }; if (!spec.off) eraGroup.addLayer(slot.group); }
          if (!f._layerLabel && slot.label) f._layerLabel = slot.label;
          count += renderFeature(f, featureFill(era, f, slot.color), slot.group);
        });
        (data.routes || []).forEach(function (rt) {
          if (!wanted(rt.layer)) return;
          if (spec.ids) return;   // an ids-filtered spec borrows features only
          if (spec.stopsOnly) {   // a live map's stops without its old course (the course is redrawn on the metro network)
            var snm = era.routeLabels && era.routeLabels[rt.id];
            var sslot = layerGroups[spec.f + '::' + rt.layer];
            if (!sslot) { sslot = layerGroups[spec.f + '::' + rt.layer] = { group: L.layerGroup(), color: '#666' }; if (!spec.off) eraGroup.addLayer(sslot.group); }
            (rt.stops || []).forEach(function (s) { if (snm && !s._exp) s._exp = snm; count += renderFeature(s, rt.color || sslot.color, sslot.group); });
            return;
          }
          var slot = layerGroups[spec.f + '::' + rt.layer];
          if (!slot) { slot = layerGroups[spec.f + '::' + rt.layer] = { group: L.layerGroup(), color: '#666' }; if (!spec.off) eraGroup.addLayer(slot.group); }
          count += renderRoute(rt, slot.color, slot.group);
        });
      });
      // one switch for every non-Spanish layer
      if (era.otherNations) {
        var members = Object.keys(layerGroups).map(function (k) { return layerGroups[k].group; })
          .filter(function (g) { return g._cb && era.otherNations.indexOf(g._lid) !== -1; });
        if (members.length) {
          var mlab = document.createElement('label'); mlab.className = 'master-switch';
          mlab.innerHTML = '<input type="checkbox"> <b>' + esc(era.otherNationsLabel || 'Other nations') + '</b>';
          var mcb = mlab.querySelector('input');
          var sync = function () {
            var on = members.filter(function (g) { return eraGroup.hasLayer(g); }).length;
            mcb.checked = on === members.length; mcb.indeterminate = on > 0 && on < members.length;
          };
          mcb.addEventListener('change', function () {
            var want = mcb.checked;
            members.forEach(function (g) { if (want) eraGroup.addLayer(g); else eraGroup.removeLayer(g); g._cb.checked = want; });
            sync();
          });
          members.forEach(function (g) { g._cb.addEventListener('change', sync); });
          boxes.insertBefore(mlab, boxes.firstChild); sync();
          map.on('layeradd layerremove', function () { setTimeout(sync, 0); });
        }
      }
      if (era.lineKey) {
        addLineKey(LINE_ROWS);
        var qf = /[?&]follow=([^&]+)/.exec(location.search);   // shareable: ?follow=<expedition name> (additive)
        if (qf) openExpedition(decodeURIComponent(qf[1].replace(/\+/g, ' ')));
      }
      document.getElementById('feat-count').textContent = count + ' features · anchors in every popup';
      lastUpdated = (datasets[0] && datasets[0].last_updated) || '';   // the page's own dataset; overlays do not date the map
      if (!hashOpened) { hashOpened = true; openHash(); }
      var sb = document.getElementById('spot-btn');
      if (sb && era.spotlight) sb.addEventListener('click', function () {
        var lyr = featureIndex[era.spotlight.feature];
        if (lyr) {
          if (lyr.getBounds) map.fitBounds(lyr.getBounds().pad(0.3)); else map.setView(lyr.getLatLng(), 11);
          lyr.openPopup();
        }
      });
    }).catch(function (err) {
      noteEl.innerHTML = '<strong>Data load failed:</strong> ' + esc(err.message);
    });
  }

  map.on('click', function () { if (STICKY) closeExpedition(); });   // a click on the open map closes the card
  // hide establishment labels when zoomed far out
  function zoomClasses() {
    var z = map.getZoom(), el = document.getElementById('map');
    el.classList.toggle('stops-off', z < 7.5); el.classList.toggle('camps-off', z < 9);
  }
  map.on('zoomend', zoomClasses);
  map.on('zoomend', function () {
    document.getElementById('map').classList.toggle('labels-off', map.getZoom() < 8.5);
    document.getElementById('map').classList.toggle('rlabels-off', map.getZoom() < 7.5);
  });

  // ---------- expedition key: one row per named line (page flag lineKey; additive) ----------
  var lineKeyCtl = null;
  function addLineKey(rows) {
    if (lineKeyCtl) { map.removeControl(lineKeyCtl); lineKeyCtl = null; }
    var seen = {}, uniq = [];
    rows.forEach(function (r) { var k = r.name + '|' + r.color; if (!seen[k]) { seen[k] = 1; uniq.push(r); } });
    if (!uniq.length) return;
    // grouped by nation, each with its emblem and one switch for its layers
    var NAT = (CUR && CUR.keyNations) || null;
    var yearOf = function (n) { var m = /(1[5-8]\d\d)/.exec(n); return m ? +m[1] : 9999; };
    var natOf = function (r) { var E = EXPS[r.name], R = E && EXP_REC[E.line]; return (R && R.nation) || 'spain'; };
    var groups = NAT ? NAT.map(function (g) { return { g: g, subs: (g.subs || [{ label: '' }]).map(function (sb) { return { sb: sb, rows: [] }; }) }; })
                     : [{ g: { label: '' }, subs: [{ sb: { label: '' }, rows: uniq }] }];
    if (NAT) uniq.forEach(function (r) {
      var n = natOf(r), y = yearOf(r.name);
      var G = groups.filter(function (x) { return x.g.nations.indexOf(n) !== -1; })[0] || groups[0];
      var S = G.subs.filter(function (x) { return !x.sb.years || (y >= x.sb.years[0] && y <= x.sb.years[1]); })[0] || G.subs[0];
      S.rows.push(r);
    });
    var rowHtml = function (r) {
      var dash = r.unknown ? '2 5' : (r.dash || '');
      return '<div class="krow lrow" data-name="' + esc(r.name) + '"><svg width="26" height="10" aria-hidden="true"><line x1="1" y1="5" x2="25" y2="5" stroke="#fff" stroke-width="7"/>' +
        '<line x1="2" y1="5" x2="24" y2="5" stroke="' + esc(r.color) + '" stroke-width="' + (r.unknown ? 2.4 : 4) + '" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + esc(dash) + '"' : '') + '/>' +
        (r.boat ? '<line x1="2" y1="5" x2="24" y2="5" stroke="#fff" stroke-width="1.3"/>' : '') + '</svg><span>' + esc(NAT ? r.name.replace(/, by boat$/, '') : r.name) + '</span></div>';
    };
    lineKeyCtl = L.control({ position: 'topleft' });
    lineKeyCtl.onAdd = function () {
      var box = document.createElement('div');
      box.className = 'legend-key line-key' + (NAT ? ' nat-key' : '');
      var h = '<h4 class="ktoggle"><span class="karr">▾</span> Expeditions</h4><div class="krows">' +
        '<div class="khint">Tick a nation to show or hide it; click its name to list its routes</div>';
      groups.forEach(function (G, gi) {
        var em = G.g.emblem && EMBLEMS[G.g.emblem];
        var nrows = G.subs.reduce(function (t, x) { return t + x.rows.length; }, 0);
        var open = !NAT || (nrows > 0 && nrows <= 3);      // short groups open; long ones fold (click the name)
        if (NAT) h += '<div class="kgrp' + (open ? ' open' : '') + '" data-g="' + gi + '"><div class="knat"><input type="checkbox" aria-label="Show ' + esc(G.g.label) + '"> ' +
          (em ? '<img src="' + esc(em.src) + '" alt="">' : '') + '<span class="kname">' + esc(G.g.label) +
          (nrows ? ' <span class="kcount">' + nrows + '</span>' : '') + ' <span class="kexp">' + (open ? '▾' : '▸') + '</span></span></div><div class="kgrows">';
        G.subs.forEach(function (S) {
          if (S.sb.label && S.rows.length) h += '<div class="ksub">' + esc(S.sb.label) + '</div>';
          S.rows.sort(function (x, y) { return yearOf(x.name) - yearOf(y.name); }).forEach(function (r) { h += rowHtml(r); });
        });
        if (NAT && !nrows && G.g.note) h += '<div class="knote">' + esc(G.g.note) + '</div>';
        if (NAT) h += '</div></div>';
      });
      h += '<div class="krow lrow-note"><svg width="26" height="10" aria-hidden="true"><line x1="3" y1="5" x2="23" y2="5" stroke="#6b5c45" stroke-width="4" stroke-linecap="round" stroke-dasharray="0.1 7"/></svg>' +
        '<span>Dotted: course inferred, not recorded</span></div>';
      box.innerHTML = h + '</div>';
      box.querySelector('.ktoggle').addEventListener('click', function () {
        box.classList.toggle('closed');
        box.querySelector('.karr').textContent = box.classList.contains('closed') ? '▸' : '▾';
      });
      box.querySelectorAll('.lrow').forEach(function (el) {
        var nm = el.getAttribute('data-name');
        el.addEventListener('mouseenter', function () { hoverIn(nm); });
        el.addEventListener('mouseleave', hoverOut);
        el.addEventListener('click', function () { if (STICKY === nm) closeExpedition(); else openExpedition(nm); });
      });
      if (NAT) box.querySelectorAll('.kgrp').forEach(function (el) {
        var G = groups[+el.getAttribute('data-g')], cb = el.querySelector('input');
        el.querySelector('.kname').addEventListener('click', function () {
          el.classList.toggle('open'); el.querySelector('.kexp').textContent = el.classList.contains('open') ? '▾' : '▸';
        });
        var members = function () { return Object.keys(layerGroups).map(function (k) { return layerGroups[k].group; }).filter(function (g) { return g._cb && G.g.layers.indexOf(g._lid) !== -1; }); };
        var sync = function () { var m = members(), on = m.filter(function (g) { return eraGroup.hasLayer(g); }).length; cb.checked = m.length && on === m.length; cb.indeterminate = on > 0 && on < m.length; };
        cb.addEventListener('change', function () { var want = cb.checked; members().forEach(function (g) { if (want) eraGroup.addLayer(g); else eraGroup.removeLayer(g); g._cb.checked = want; }); sync(); });
        map.on('layeradd layerremove', function () { setTimeout(sync, 0); });
        sync();
      });
      L.DomEvent.disableClickPropagation(box); L.DomEvent.disableScrollPropagation(box);
      return box;
    };
    lineKeyCtl.addTo(map);
    ROWS_BY_NAME = {}; rows.forEach(function (r) { if (!ROWS_BY_NAME[r.name]) ROWS_BY_NAME[r.name] = r; });
    syncKeyRows();
  }
  // a key row shows only while its route's layer is on the map
  var ROWS_BY_NAME = {}, syncT = null;
  function syncKeyRows() {
    document.querySelectorAll('.line-key .lrow').forEach(function (el) {
      var r = ROWS_BY_NAME[el.getAttribute('data-name')];
      el.style.display = (!r || !r.grp || eraGroup.hasLayer(r.grp)) ? '' : 'none';
    });
  }
  map.on('layeradd layerremove', function () { clearTimeout(syncT); syncT = setTimeout(syncKeyRows, 0); });

  // ---------- retractable symbol key (shared look with map-engine) ----------
  function glyphSvgStr(key, color, size) {
    var paths = GLYPHS[key];
    if (!paths) return '';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 28 28" width="' + size + '" height="' + size + '">' +
      '<g fill="#fff" stroke="#fff" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">' + paths + '</g>' +
      '<g fill="' + color + '">' + paths + '</g></svg>';
  }
  function addSymbolKey(rows, title) {
    if (!rows || !rows.length) return;
    var ctl = L.control({ position: 'bottomleft' });
    ctl.onAdd = function () {
      var box = document.createElement('div');
      box.className = 'legend-key';
      var h = '<h4 class="ktoggle"><span class="karr">\u25be</span> ' + (title || 'What the symbols mean') + '</h4><div class="krows">';
      rows.forEach(function (k) {
        var g = glyphSvgStr(k[0], k[2] || '#6b6257', 22);
        if (g) h += '<div class="krow">' + g + '<span>' + k[1] + '</span></div>';
      });
      box.innerHTML = h + '</div>';
      if (CUR && CUR.symbolKeyClosed) { box.classList.add('closed'); box.querySelector('.karr').textContent = '\u25b8'; }
      box.querySelector('.ktoggle').addEventListener('click', function () {
        box.classList.toggle('closed');
        box.querySelector('.karr').textContent = box.classList.contains('closed') ? '\u25b8' : '\u25be';
      });
      L.DomEvent.disableClickPropagation(box);
      return box;
    };
    ctl.addTo(map);
  }
  var SYMBOL_KEYS = {
    missionization: [
      ['mission','Franciscan mission','#5a3317'],
      ['asistencia','Asistencia / estancia','#5a3317'],
      ['house','Outstation; Spanish or Russian farm ranch','#5a3317'],
      ['parish','Parish / presidio chapel (secular)','#7a4a1f'],
      ['pueblo','Civil pueblo','#555'],
      ['fort','Presidio','#8a1f1f'],
      ['cannon','Battery / castillo','#8a1f1f'],
      ['longhorn','Rancho del Rey (crown stock ranch)','#8a6a10'],
      ['ross','Colony Ross; the company eagle in the fort','#6d3fa0'],
      ['eagle','Russian-American Company post','#6d3fa0'],
      ['sutterfort',"New Helvetia (Sutter's fort)",'#4a4a4a']
    ],
    northern: [
      ['cross','Spanish act of possession','#5a3317'],
      ['anchor','Spanish landing, no act recorded','#1f4e79'],
      ['eagle','Russian plate, act or post (Ross)','#6d3fa0'],
      ['anchor','Russian voyage or landing','#6d3fa0'],
      ['anchor','French ship in port (layer off at first)','#12806f'],
      ['anchor','British ship in port (layer off at first)','#a3262a'],
      ['pass','Pass or named place on the road','#4a4a4a'],
      ['mission','Mission','#5a3317']
    ],
    expeditions: [
      ['mission','Mission founded in the expedition era','#5a3317'],
      ['fort','Presidio','#8a1f1f']
    ],
    languages: [
      ['rancheria','Ranchería named in the colonial archive','#c0392b']
    ]
  };
  // ---------- cite this map + pin permalinks (wording and markup follow map-engine.js) ----------
  var lastUpdated = '', hashOpened = false;
  function showCite() {
    var today = new Date().toISOString().slice(0, 10);
    var url = location.href.split('#')[0];
    var titleEl = document.getElementById('map-title');
    var title = titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : document.title;
    var txt = 'Coyne, Aodhan. \u201c' + title + '.\u201d Atlas of Alta California. ' +
      'Interactive map. Last updated ' + (lastUpdated || today) + '. ' + url +
      ' (accessed ' + today + ').';
    var box = document.getElementById('cite-box');
    if (!box) { box = document.createElement('div'); box.className = 'cite-box'; box.id = 'cite-box'; document.body.appendChild(box); }
    box.innerHTML = '<p>' + esc(txt) + '</p>';
    var copyBtn = document.createElement('button'); copyBtn.textContent = 'Copy';
    copyBtn.addEventListener('click', function () {
      if (navigator.clipboard) { navigator.clipboard.writeText(txt); }
      copyBtn.textContent = 'Copied';
    });
    var closeBtn = document.createElement('button'); closeBtn.textContent = 'Close';
    closeBtn.addEventListener('click', function () { box.style.display = 'none'; });
    box.appendChild(copyBtn); box.appendChild(closeBtn);
    box.style.display = 'block';
  }
  // the map's bibliography (register field 'bibliography': groups of entries with text, url, use)
  var BIBLIO = null, EMBLEMS = {};
  function showBib() {
    var box = document.getElementById('bib-box');
    if (!box) { box = document.createElement('div'); box.className = 'cite-box bib-box'; box.id = 'bib-box'; document.body.appendChild(box); }
    var h = '<h3>Bibliography</h3>';
    BIBLIO.forEach(function (g) {
      h += '<h4>' + esc(g.group) + '</h4><ul>';
      (g.entries || []).forEach(function (e) {
        h += '<li>' + esc(e.text) + (e.url ? ' <a href="' + esc(e.url) + '" target="_blank" rel="noopener">Link</a>' : '') +
          (e.use ? ' <span class="bib-use">Used for ' + esc(e.use) + '.</span>' : '') + '</li>';
      });
      h += '</ul>';
    });
    box.innerHTML = h;
    var closeBtn = document.createElement('button'); closeBtn.textContent = 'Close';
    closeBtn.addEventListener('click', function () { box.style.display = 'none'; });
    box.appendChild(closeBtn); box.style.display = 'block';
  }
  function addBibButton() {
    var head = document.querySelector('.map-head');
    if (!head || !BIBLIO || document.getElementById('bib-btn')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'cite-btn'; b.id = 'bib-btn'; b.textContent = 'Bibliography';
    b.addEventListener('click', showBib); head.appendChild(b);
  }
  function addCiteButton() {
    var head = document.querySelector('.map-head');
    if (!head || document.getElementById('cite-btn')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'cite-btn'; b.id = 'cite-btn'; b.textContent = 'Cite this map';
    b.addEventListener('click', showCite);
    head.appendChild(b);
  }
  // #feature-id in the address opens that pin, switching its layer on if it was off
  function openHash() {
    try {
      var id = decodeURIComponent((location.hash || '').slice(1));
      var lyr = id && featureIndex[id];
      if (!lyr) return;
      Object.keys(layerGroups).forEach(function (k) {
        var g = layerGroups[k].group;
        if (g.hasLayer(lyr) && !eraGroup.hasLayer(g)) eraGroup.addLayer(g);
      });
      if (lyr.getBounds) map.fitBounds(lyr.getBounds().pad(0.3)); else map.setView(lyr.getLatLng(), Math.max(map.getZoom(), 11));
      setTimeout(function () { try { lyr.openPopup(); } catch (e) {} }, 150);
    } catch (e) { /* a malformed fragment or a pin that cannot be shown: leave the map as it is */ }
  }
  window.addEventListener('hashchange', openHash);

  // ---------- boot: one page, chosen by <body data-panel> ----------
  var page = PAGES[document.body.getAttribute('data-panel')];
  if (page && page.center) map.setView(page.center, page.zoom || 9, { animate: false });   // additive: pages without a center keep the default view
  if (page && page.metro && map.attributionControl)   // river courses traced from OpenStreetMap (ODbL credit)
    map.attributionControl.addAttribution('River courses © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors');
  var qv = /[?&]view=(-?[\d.]+),(-?[\d.]+),([\d.]+)/.exec(location.search);   // shareable view: ?view=lat,lon,zoom (additive)
  if (qv) map.setView([+qv[1], +qv[2]], +qv[3], { animate: false });
  document.getElementById('map').classList.toggle('rlabels-off', map.getZoom() < 7.5);
  document.getElementById('map').classList.toggle('labels-off', map.getZoom() < 8.5);
  zoomClasses();
  if (page) { showEra(page); addSymbolKey(SYMBOL_KEYS[page.id], 'What the symbols mean'); addCiteButton(); }
})();
