#!/usr/bin/env python3
"""Data integrity check for the Atlas of Alta California. Run before any commit touching data/.

Checks every data/*.json against the schema's hard rules:
 - unique feature ids (site-wide, since permalinks are per page but ids double as anchors)
 - coords in plausible range, coord_precision & date.confidence from the allowed vocab
 - every non-reference feature has at least one source citation
 - layer references resolve
Exits non-zero on any failure. Also prints per-map counts for the landing page.
"""
import json, sys, glob, os

PREC = {"exact", "place", "area", "conjectural"}
CONF = {"exact", "month", "year", "circa", "range", "unknown"}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fail = 0

def err(msg):
    global fail
    fail += 1
    print("FAIL:", msg)

for path in sorted(glob.glob(os.path.join(ROOT, "data", "*.json"))):
    data = json.load(open(path))
    name = os.path.basename(path)
    # Not every data/*.json is a map: hoffman-claims.json is a bare list dataset.
    # Without this guard the whole gate dies on it with an AttributeError.
    if not isinstance(data, dict):
        print(f"skip {name}: not a map object ({type(data).__name__})")
        continue
    ids = set()
    layers = {l["id"] for l in data.get("layers", [])}
    feats = list(data.get("features", []))
    route_sourced = set()  # stops inherit their route's citation
    for r in data.get("routes", []):
        feats.extend(r.get("stops", []))
        if r.get("layer") and r["layer"] not in layers:
            err(f"{name}: route {r.get('id')} references unknown layer {r['layer']}")
        if not r.get("citation"):
            err(f"{name}: route {r.get('id')} has no citation")
        else:
            route_sourced.update(s.get("id") for s in r.get("stops", []))
    n_src = 0
    for f in feats:
        fid = f.get("id")
        if not fid:
            err(f"{name}: feature without id: {f.get('name')}"); continue
        if fid in ids:
            err(f"{name}: duplicate id {fid}")
        ids.add(fid)
        c = f.get("coords")
        # default box = the Californias; possession-acts spans Balboa (Panama) to Unalaska
        # spanish-illinois-plains covers the Illinois Country, Upper Louisiana, the Plains and the Rockies
        lat_lo, lat_hi, lon_lo, lon_hi = ((5, 62, -167, -75) if name.startswith("possession-acts") else
                                          (30, 50, -115, -84) if name.startswith("spanish-illinois-plains") else (22, 45, -127, -108))
        if (not isinstance(c, list) or len(c) != 2 or
                not (lat_lo <= c[0] <= lat_hi) or not (lon_lo <= c[1] <= lon_hi)):
            # 22°N reaches Cabo San Lucas (Cochrane's 1822 Baja raids are registered)
            err(f"{name}: {fid} coords out of range: {c}")
        if f.get("coord_precision") not in PREC:
            err(f"{name}: {fid} bad coord_precision {f.get('coord_precision')}")
        conf = (f.get("date") or {}).get("confidence")
        if conf not in CONF:
            err(f"{name}: {fid} bad date confidence {conf}")
        if f.get("layer") and f["layer"] not in layers:
            err(f"{name}: {fid} references unknown layer {f['layer']}")
        is_ref = "reference" in (f.get("tags") or [])
        if not is_ref and not f.get("sources") and fid not in route_sourced:
            err(f"{name}: {fid} has no sources")
        if f.get("sources"):
            n_src += 1
    print(f"OK counts {name}: {len(feats)} features ({n_src} sourced), "
          f"{len(data.get('routes', []))} routes, {len(layers)} layers")

sys.exit(1 if fail else 0)
