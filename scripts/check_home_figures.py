#!/usr/bin/env python3
"""Check the figures printed on the home page against the data. Run before any commit touching data/ or index.html.

The home page (index.html) prints its figures as text instead of counting them in the browser:
  - "N maps"                 = the number of map cards; each subject tab's count = the cards in that subject
  - "N cited evidence pins"  = on the maps of 1769-1848: features that carry a source and are not tagged
                               "reference", plus the stops of cited routes, each pin id counted once however
                               many maps draw it. The Ranchos map is left out because Ranchos by Era draws
                               the same grants under other ids.
  - "N military engagements" = features of military-engagements.json not tagged "reference"
  - on each card, data-cited = the map's cited pins (or its cited routes, where data-unit="routes")
                data-ca      = how many of those cite the Archives of California: a source line, a series row
                               or a quotation names a C-A volume or the Archives of California, or carries a
                               ca_record (a record cited as related counts). A line that says a document is NOT
                               in the Archives, or that nothing was found, does not count.
project.html prints the same data-ca / data-cited pairs in its chart; they are checked too.
A card whose map has no data/<id>.json (a self-contained page) is skipped. Exits non-zero on any mismatch.
"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = {'missionization': ['missionization-establishments', 'missionization-extras'], 'languages': []}
VOL = re.compile(r'C[-–‑]A\s*\d'); PHRASE = re.compile(r'Archives of California')
NEGSTART = re.compile(r'^\s*\[?\s*(no |null result|related, not attesting)', re.I)
NEGNEAR = re.compile(r'\b(no|not|none|never|without)\b[^.;:]{0,70}$', re.I)
fail = 0
def err(m):
    global fail; fail += 1; print('FAIL:', m)
def pos(t):
    """True when the text cites the Archives of California and does not say the document is absent from it."""
    if not isinstance(t, str) or NEGSTART.search(t): return False
    return any(not NEGNEAR.search(t[:m.start()]) for m in list(VOL.finditer(t)) + list(PHRASE.finditer(t)))
def src_ca(s):
    if isinstance(s, dict): return bool(s.get('ca_record')) or pos(s.get('citation') or s.get('source') or '')
    return pos(s)
def rec_ca(x):
    if x.get('ca_record') or pos(x.get('citation')): return True
    if any(src_ca(s) for s in (x.get('sources') or [])): return True
    q = x.get('quote')
    if isinstance(q, dict) and pos(q.get('source')): return True
    return any(pos(v) for row in (x.get('series') or []) if isinstance(row, list) for v in row)
def is_ref(x): return 'reference' in (x.get('tags') or []) or bool(x.get('reference'))
def load(i):
    p = os.path.join(ROOT, 'data', i + '.json')
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else None

index = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
cards = re.findall(r'<a class="card-hit" href="maps/([a-z0-9-]+)\.html"([^>]*)>', index)
def attr(a, k):
    m = re.search(k + r'="([^"]*)"', a); return m.group(1) if m else None
core_ids = set(); shares = {}; groups = {}
for mid, a in cards:
    grp = attr(a, 'data-group'); groups[grp] = groups.get(grp, 0) + 1
    pins = routes = ca_pins = ca_routes = 0; ids = []
    for f in FILES.get(mid, [mid]):
        d = load(f)
        if d is None: continue
        for x in d.get('features', []):
            if x.get('sources') and not is_ref(x):
                pins += 1; ca_pins += rec_ca(x); ids.append(x.get('id'))
        for r in d.get('routes', []) or []:
            if r.get('citation') or r.get('sources'):
                routes += 1; ca_routes += rec_ca(r); ids += [s.get('id') for s in r.get('stops', [])]
    if grp != 'after-1848' and mid != 'ranchos': core_ids.update(ids)
    cited, ca, unit = attr(a, 'data-cited'), attr(a, 'data-ca'), attr(a, 'data-unit')
    if cited is None: continue
    want = (ca_routes, routes) if unit == 'routes' else (ca_pins, pins)
    shares[mid] = want
    if (int(ca), int(cited)) != want:
        err(f'{mid}: card says {ca}/{cited} {unit}, the data gives {want[0]}/{want[1]}')
def stat(label):
    m = re.search(r'<b>([\d,]+)</b>\s*' + re.escape(label), index)
    return int(m.group(1).replace(',', '')) if m else None
engagements = sum(1 for x in load('military-engagements')['features'] if not is_ref(x))
for label, want in [('maps', len(cards)), ('cited evidence pins', len(core_ids)), ('military engagements', engagements)]:
    got = stat(label)
    if got != want: err(f'home page says {got} {label}; the data gives {want}')
# each subject tab prints how many maps it holds
for grp, n in groups.items():
    m = re.search(r'<a class="tab[^"]*" href="#' + re.escape(grp) + r'"[^>]*>.*?<span class="tn">(\d+)', index, re.S)
    if not m: err(f'no tab found for subject "{grp}"')
    elif int(m.group(1)) != n: err(f'tab "{grp}" says {m.group(1)} maps; it has {n} cards')
# the same shares on the project page chart
proj = open(os.path.join(ROOT, 'project.html'), encoding='utf-8').read()
chart = re.findall(r'class="pn-cn" href="maps/([a-z0-9-]+)\.html"[^>]*>[^<]*</a>.*?class="pn-cv">(\d+)/(\d+)', proj, re.S)
for href, ca, cited in chart:
    if href in shares and (int(ca), int(cited)) != shares[href]:
        err(f'project.html chart: {href} says {ca}/{cited}, the data gives {shares[href][0]}/{shares[href][1]}')
if {h for h, _, _ in chart} != set(shares): err('project.html chart rows and the home cards with a share differ: ' + ', '.join(sorted({h for h, _, _ in chart} ^ set(shares))))
if len(chart) != len(shares): err(f'project.html chart has {len(chart)} rows; the home page has {len(shares)} cards with a share')
print(f'home figures: {len(cards)} maps, {len(core_ids)} cited evidence pins, {engagements} engagements; '
      f'{len(shares)} card shares and {len(chart)} chart rows checked')
sys.exit(1 if fail else 0)
