# How to add a map (checklist)

Cold-start instructions; no tooling beyond Python 3 needed.

1. **Write the dataset** `data/<map-id>.json` following [`data/schema.md`](data/schema.md).
   - Every feature: verified source citation (series + tomo + ORIGINAL page, Savage/scan
     page too), honest `coord_precision` and `date.confidence`.
   - Expedition paths go in `routes` (stops inherit the route `citation`).
   - Spanish quotes verbatim; editorial concerns in `notes`.
2. **Run the guard:** `python3 scripts/check_counts.py` — must pass.
3. **Create the shell:** copy `maps/military-engagements.html` to `maps/<map-id>.html`;
   change `data-map`, `<title>`, the two descriptions, and the `<h1>`.
4. **Add a landing card** in `index.html`: copy an existing `<li class="card">` inside the map's
   subject section and fill in its `data-*` attributes (title, years, meta, lead, basis, extent,
   `data-cited`, `data-ca`, `data-unit`). The card needs two pictures in `img/`: `map-<id>.jpg`
   (the map preview) and `pair-<id>.jpg` (the period picture in the preview panel). Then:
   - add the dataset id to the `home-datasets` list at the foot of `index.html`
     (`scripts/qa_check.py` looks for every dataset id on the home page);
   - update the subject tab's count and the three figures under the title;
   - add a row to the table in `data.html` and a bar to the chart in `project.html`;
   - run `python3 scripts/check_home_figures.py`. It recounts the three figures, the tab counts,
     each card's `data-cited` / `data-ca` and the project chart from `data/`, and fails on a
     mismatch, naming the figure the data gives. It does not check the card's descriptive text.
5. **Commit** data + shell + card together; push to `main` (Pages redeploys automatically).
6. **Project record:** add or update the map's research record (kept outside this repository),
   cross-link it, and note the addition in the progress and registry files.
