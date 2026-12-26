#!/usr/bin/env python3
"""Build the site-wide source apparatus: data-src/sources/apparatus.json and excluded-pieces.json.

The site's page build renders /sources.html from apparatus.json. maps/sources.html is a forwarding
page to /sources.html (Aodhan, 2026-12-25) and this script no longer writes it; build() still runs
so the old page can be compared, but its output is discarded.

Every map on this site is driven by a JSON dataset in data/, and almost every feature
in those datasets carries its own citation. This script reads all of them, splits the
citations into pieces (7,521 on 2026-12-25) and matches each to the works it names, and
writes the record of what the site is built on and which map uses which.

It is a GENERATOR, not a hand-written list: rerun it after any data change and the
output follows the data. Five gates run at the end and the build fails if any trips.

    python3 data-src/sources/build_sources.py

WHAT IT WILL NOT DO. It does not invent bibliographic detail. A work's full form is
printed only where that form is already established in the site's own verified
apparatus (the lumber-ports and lighthouses Sources pages, which were audited before
publication) or where the citation string in the data is itself complete. Everything
else is listed in the short form the data actually uses. Unmatched citations are
reported, not silently dropped.
"""
import json, pathlib, re, collections, html, sys
from urllib.parse import urlparse

ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
OUT = ROOT / "maps" / "sources.html"

SKIP_DATASETS = {"peoples"}  # index/registry files with no map of their own

# Maps whose dataset is a variant kept for comparison rather than a published map
EXPERIMENTAL = {"ranchos-experimental", "ranchos-experimental-nahc"}

MAP_PAGE = {
    "bay-coastal-defense": "bay-coastal-defense.html",
    "bodega-ross-corridor": "bodega-ross-corridor.html",
    "borderlands-frontier": "borderlands-frontier.html",
    "lighthouses": "lighthouses.html",
    "lumber-ports": "lumber-ports.html",
    "military-engagements": "military-engagements.html",
    "missions-establishments": "missions-establishments.html",
    "moraga-expeditions": "moraga-expeditions.html",
    "native-california": "native-california.html",
    "population-californias": "population-californias.html",
    "presidial-system": "presidial-system.html",
    "ranchos": "ranchos.html",
    "secularization-missions": "secularization-missions.html",
    "zalvidea-moraga-1806": "zalvidea-moraga-1806.html",
    "california-fortifications": "california-fortifications.html",
    "ranchos-experimental": "ranchos-experimental.html",
    "ranchos-experimental-nahc": "ranchos-experimental-nahc.html",
}
OWN_SOURCES_PAGE = {
    "lumber-ports": "lumber-ports-sources.html",
    "lighthouses": "lighthouses-sources.html",
}

# ---------------------------------------------------------------------------
# The works table.
#
# key      stable id
# title    what gets printed. Full forms come from the site's own audited
#          apparatus or from complete citation strings in the data.
# cat      section of the page
# pat      regexes tested against each citation atom (case-insensitive)
# hosts    URL hosts that also indicate this work
# pages    maps whose own Sources page or the site bibliography establishes this work,
#          for works cited in prose rather than in a feature's citation field
# note     an honesty note printed with the entry
# ---------------------------------------------------------------------------
W = [
 # ---- archival & manuscript ----
 dict(key="ca", cat="archival", pat=[r"\bC-?A\s*\d", r"archives of california", r"savage",
        r"prov\.? st\.? pap", r"provincial state papers", r"provincial records",
        r"dep\.? st\.? pap", r"departmental state papers", r"departmental records",
        r"dep\.? rec", r"st\.? pap\.?,? missions", r"state papers", r"sup\.? govt",
        r"unbound doc", r"benicia", r"legis\.? rec"],
      exclude=[r"arsenal historic district", r"\bHMDB\b", r"bancroft dictation", r"english above is a translation"],
      title="<strong>Archives of California</strong> (BANC MSS C&#8211;A), The Bancroft Library, "
            "University of California, Berkeley: the Thomas Savage transcript copies, 63 volumes.",
      note="The originals burned in 1906; Savage's copies are the record. Most features on this "
           "site that rest on a manuscript rest on these. Pins with a catalog record deep-link to "
           "the <a href='https://archivesofcalifornia.com'>documentary calendar</a> and from there "
           "to the manuscript leaf."),
 dict(key="cb", cat="archival", pat=[r"\bC-?B\s*\d", r"vallejo,? documentos", r"vallejo[^;]{0,40}documentos para la historia"],
      title="<strong>Mariano Guadalupe Vallejo, <em>Documentos para la Historia de California</em></strong> "
            "(BANC MSS C&#8211;B), The Bancroft Library, cited by volume and document.",
      note="The companion collection to C&#8211;A, and the source for much of the presidio "
           "artillery and garrison detail."),
 dict(key="landcase", cat="archival", pat=[r"land case", r"land-claim case", r"\bND \d{2,3}\b", r"\bSD \d{2,3}\b",
        r"digicoll", r"northern district of california", r"southern district of california"],
      hosts=["digicoll.lib.berkeley.edu"],
      title="<strong>United States District Court land case files for California</strong>, The Bancroft "
            "Library (Northern and Southern District series, cited as ND / SD by case number). "
            "Digitised at digicoll.lib.berkeley.edu.",
      note="The evidentiary basis for the rancho maps: each confirmed grant generated a case file "
           "with the claimant's title papers."),
 dict(key="diseno", cat="archival", pat=[r"diseño", r"diseno", r"land case maps"],
      title="<strong>Land Case Maps (<em>dise&#241;os</em>)</strong>, The Bancroft Library: the "
            "hand-drawn grant sketches filed as evidence in the land cases.",
      note="1,397 catalogued for this project; the gallery reproduces them."),
 dict(key="sfmaritime", cat="archival", pat=[r"porter shaw", r"san francisco maritime", r"sf maritime",
        r"christensen", r"carlos a\.? call", r"canright"],
      hosts=["maritime.org"],
      title="<strong>San Francisco Maritime National Historical Park</strong>, J. Porter Shaw Library: "
            "Carl Christensen and Carlos A. Call photograph collections; Tooker and Lewis "
            "research files; Canright, &#8220;Coastwise Lumber Transportation.&#8221;"),
 dict(key="humboldt", cat="archival", pat=[r"cal poly humboldt", r"ericson", r"palmquist",
        r"swanlund", r"schoenrock"],
      hosts=["humboldt.edu", "humboldthistory.org", "humboldthistoryresearch.org"],
      title="<strong>Cal Poly Humboldt Special Collections</strong>: A. W. Ericson, Palmquist, "
            "Swanlund&#8211;Baker, Boyle and Schoenrock photograph collections."),
 dict(key="localsoc", cat="archival", pat=[r"kelley house", r"fort ross conservancy",
        r"sonoma county library", r"mill valley historical", r"historical society(?!\s+(?:quarterly|special publication))", r"\bmcmrhs\b"],
      exclude=[r"place names", r"\barcadia\b", r"protocol of the meeting", r"historical society press", r"massachusetts historical society",
               r"publications of the historical society", r"oregon historical society"],
      hosts=["kelleyhousemuseum.org", "fortross.org", "cdn.fortross.org", "marinhistory.org",
             "mcmrhs.org", "aptoshistory.org", "cambriahistoricalsociety.com", "delnortehistory.org",
             "tomaleshistory.com", "saltpoint.org", "oceancove.org"],
      title="<strong>Local historical societies and house museums</strong>: Kelley House Museum "
            "(Mendocino), Fort Ross Conservancy, Sonoma County Library heritage collections, Mill "
            "Valley Historical Society, Marin History Museum, Del Norte, Aptos, Cambria, Tomales "
            "and Salt Point local collections."),
 dict(key="oac", cat="archival", pat=[r"\boac\b", r"online archive of california", r"calisphere"],
      hosts=["oac.cdlib.org", "calisphere.org", "cdm16166.contentdm.oclc.org"],
      title="<strong>Online Archive of California</strong> and <strong>Calisphere</strong>: "
            "finding aids and digitised images from California repositories."),

 # ---- printed primary ----
 dict(key="bancroft", cat="printed", pat=[r"bancroft,? hist", r"history of california", r"\bbancroft,?\s+[ivx]+\b",
        r"hist\.? cal", r"pioneer register"],
      exclude=[r"venegas", r"chapman"],
      title="Bancroft, Hubert Howe. <em>History of California</em>, 7 vols. San Francisco: "
            "The History Company, 1884&#8211;1890, including the Pioneer Register.",
      note="Used as a printed primary compilation as much as a secondary work: Bancroft quotes and "
           "calendars documents whose originals are gone."),
 dict(key="davidson", cat="printed", pat=[r"davidson", r"coast pilot"],
      exclude=[r"\b19[2-9]\d\b", r"united states coast pilot", r"u\.\s?s\.\s?coast pilot"],
      title="Davidson, George. <em>Pacific Coast. Coast Pilot of California, Oregon, and "
            "Washington</em>. Washington: GPO, 1869; 4th ed., 1889.",
      note="The single most useful printed source for nineteenth-century coastal positions, "
           "landings and station descriptions."),
 dict(key="lhboard", cat="printed", pat=[r"light-?house board", r"lighthouse board", r"annual report of the light",
        r"commissioner of lighthouses", r"sectreas", r"light list", r"\(LHB,", r"fogs and fog signals"],
      hosts=["navcen.uscg.gov"],
      title="<em>Annual Report of the Light-House Board</em>, fiscal years 1852&#8211;1910 (printed "
            "within the <em>Annual Report of the Secretary of the Treasury</em> through the 1870s, "
            "thereafter separately and within the Department of Commerce and Labor reports); "
            "<em>Annual Report of the Commissioner of Lighthouses</em>, 1911 onward; U.S. Coast Guard "
            "<em>Light List</em>, Volume VI.",
      note="163 passages are quoted verbatim on the lighthouses map, cited per passage to report "
           "year and printed page."),
 dict(key="usace", cat="printed", pat=[r"corps of engineers", r"chief of engineers"],
      exclude=[r"magoon"],
      hosts=["spn.usace.army.mil"],
      title="U.S. Army Corps of Engineers. <em>Annual Report of the Chief of Engineers</em> "
            "(harbour and bar works, principally Humboldt)."),
 dict(key="tsheet", cat="printed", pat=[r"t-?sheet", r"topographic sheet", r"coast (?:&|and|&amp;) geodetic",
        r"usc&gs", r"harbor chart", r"historical map (?:&|and|&amp;) chart"],
      title="U.S. Coast &amp; Geodetic Survey topographic sheets (T-sheets) and harbour charts, "
            "1852&#8211;1930s. NOAA Historical Map &amp; Chart Collection."),
 dict(key="diaries", cat="printed", pat=[r"muñoz", r"munoz", r"zalvidea"],
      exclude=[r"juan bautista mu[n\u00f1]oz", r"\bRAH\b", r"real academia de la historia", r"mu[n\u00f1]oz transcript", r"\bC-?A\s*\d"],
      title="Diary of Fr. Pedro Mu&#241;oz (Moraga expedition, 1806) and Diary of Fr. Jos&#233; Mar&#237;a "
            "de Zalvidea (1806), as edited and translated in Cook."),
 dict(key="gibson", cat="printed", pat=[r"gibson", r"istomin"],
      exclude=[r"bolkhovitinov"],
      title="Gibson, James R., and Alexei A. Istomin, eds. <em>Russian California, 1806&#8211;1860: "
            "A History in Documents</em>, cited by document number.",
      note="Cited in the data as &#8220;Gibson &amp; Istomin, Doc <em>n</em>&#8221;."),
 dict(key="russam", cat="printed", pat=[r"avpri", r"golovnin", r"\bfarris (?:19|20)\d\d", r"baranov", r"kuskov",
        r"khlebnikov", r"\bRAC\b", r"russian-american company", r"protocol of the meeting at colony ross"],
      exclude=[r"vallejo report", r"\bC-?A\s*\d", r"BANC MSS C-A", r"prov\.? st\.? pap"],
      title="Russian-American Company material: documents from the Archive of the Foreign "
            "Policy of the Russian Empire (AVPRI), and Golovnin and Khlebnikov as cited in the "
            "data in short form, often at second hand through Farris and through Gibson &amp; "
            "Istomin.",
      note="Where a Russian document is reached through a translation or a secondary work rather "
           "than the archive, the citation says so."),
 dict(key="wagner", cat="printed", pat=[r"wagner 19", r"^wagner\b", r"\bwagner,? (?:spanish voyages|cartography|\(19|19\d\d|\(ed)",
        r"sierra/wagner", r"\(wagner,"],
      exclude=[r"drury", r"\bthesis\b", r"\borth\b", r"carrasco", r"colecci[o\u00f3]n de documentos", r"\bCDI\b",
               r"certified copy", r"pressmark", r"newberry", r"\bayer\b", r"bustamante"],
      title="Wagner, Henry R. <em>Spanish Voyages to the Northwest Coast of America in the Sixteenth Century</em> "
            "(San Francisco: California Historical Society, 1929); <em>The Cartography of the Northwest Coast of "
            "America to the Year 1800</em> (Berkeley: University of California Press, 1937); and the Spanish "
            "northwest-coast voyage accounts he edited, cited in the data as &#8220;Wagner 1931&#8221; with page numbers."),
 dict(key="hittell", cat="printed", pat=[r"hittell(?!, history of california)"], pages=["lumber-ports"],
      title="Hittell, John S. <em>The Commerce and Industries of the Pacific Coast</em>. "
            "San Francisco: A. L. Bancroft, 1882."),
 dict(key="jepson", cat="printed", pat=[r"jepson"],
      title="Jepson, Willis L. <em>California Tanbark Oak</em>. USDA Forest Service Bulletin 75. "
            "Washington: GPO, 1911."),
 dict(key="hoffman", cat="printed", pat=[r"hoffman"],
      title="Hoffman, Ogden. <em>Reports of Land Cases Determined in the United States District "
            "Court for the Northern District of California</em>. San Francisco, 1862."),
 dict(key="vessels", cat="printed", pat=[r"merchant vessels", r"vessel register", r"\blyman\b"],
      title="<em>Annual List of Merchant Vessels of the United States</em>, 1877&#8211;1924 "
            "(vessel tonnages), with Lyman's compilation from the registers."),
 dict(key="news", cat="printed", pat=[r"daily alta", r"mendocino beacon", r"fort bragg advocate",
        r"ukiah", r"san francisco call", r"chronicle", r"newspaper", r"\bcdnc\b", r"california star"],
      exclude=[r"mathes", r"conquistador"],
      hosts=["northcoastjournal.com", "lostcoastoutpost.com", "madriverunion.com", "sfgate.com",
             "ijpr.org"],
      title="Period newspapers: <em>Daily Alta California</em>, <em>Mendocino Beacon</em>, "
            "<em>Fort Bragg Advocate</em>, <em>Ukiah Republican Press</em>, the San Francisco "
            "<em>Call</em> and <em>Chronicle</em>, the <em>California Star</em>. Via the California "
            "Digital Newspaper Collection and as quoted in the doghole-ports MPDF."),
 dict(key="haer", cat="printed", pat=[r"\bhaer\b", r"\bhabs\b", r"historic american"],
      title="Historic American Engineering Record / Historic American Buildings Survey, "
            "Library of Congress: HAER No. CA-61 (schooner <em>C. A. Thayer</em>, 1988), "
            "No. CA-67 (steam schooner <em>Wapama</em>, 2001), and light-station documentation."),

 # ---- datasets & GIS ----
 dict(key="nahc", cat="gis", pat=[r"nahc", r"cnra", r"california land grants \(plss"],
      title="<strong>NAHC / California Natural Resources Agency, California Land Grants</strong>: "
            "grant boundaries reconstructed against the Public Land Survey System.",
      note="One of two independent boundary sets on the site; the rancho maps exist in two versions "
           "precisely because the two disagree."),
 dict(key="ecai", cat="gis", pat=[r"ecai", r"ucsd", r"spanish (?:&|and|&amp;) mexican land grants",
        r"california land grants arcgis"],
      title="<strong>ECAI / UCSD, Spanish &amp; Mexican Land Grants of California</strong> "
            "(via the California Land Grants ArcGIS project): boundary and land-case data.",
      note="The base for the published rancho map."),
 dict(key="hnai", cat="gis", pat=[r"handbook of north american indians", r"salton sea database",
        r"smithsonian, 1978", r"vol\.? 8, california"],
      title="<strong>Handbook of North American Indians</strong>, vol. 8, <em>California</em> (1978); vol. 10, "
            "<em>Southwest</em> (1983); and vol. 11, <em>Great Basin</em> (1986) (Smithsonian Institution): tribal "
            "territory boundaries, as digitised by "
            "the Salton Sea Database Program, University of Redlands.",
      note="Territory lines on a map imply a hard edge that the ethnography does not support. "
           "They are drawn as generalisations, and subgroup labels are positioned without "
           "boundaries implied."),
 dict(key="gnis", cat="gis", pat=[r"\bgnis\b", r"geographic names"],
      title="<strong>USGS Geographic Names Information System (GNIS)</strong>: used to fix "
            "coordinates for named coastal features, cited by feature ID."),
 dict(key="nhd", cat="gis", pat=[r"\bnhd\b", r"national hydrography", r"flowline"],
      hosts=["prd-tnm.s3.amazonaws.com", "carto.nationalmap.gov"],
      title="<strong>USGS National Hydrography Dataset</strong> and The National Map: "
            "stream flowlines, used to place inland railheads and creek-mouth landings."),
 dict(key="osm", cat="gis", pat=[r"openstreetmap", r"\bosm\b", r"overpass"],
      title="<strong>OpenStreetMap</strong>: surviving rail alignments, traced for the "
            "lumber railroads where a historic grade is still on the ground."),
 dict(key="rumsey", cat="gis", pat=[r"rumsey"], hosts=["davidrumsey.com"],
      title="<strong>David Rumsey Map Collection</strong>: georeferenced historical maps."),

 # ---- secondary ----
 dict(key="cook", cat="secondary", pat=[r"^cook\b(?! and king)", r"\bcook,? (?:ch\.|note|19[56]\d|\(19[56]\d)",
        r"colonial expeditions", r"sherburne"],
      exclude=[r"warren l\.? cook", r"flood tide", r"cook and king", r"captain cook", r"james cook", r"quoting cook", r"\ballan\b"],
      title="Cook, Sherburne F. <em>Colonial Expeditions to the Interior of California: Central "
            "Valley, 1800&#8211;1820</em>. Berkeley: University of California Press, 1960.",
      note="The route studies behind the expedition maps, and the source of the village "
           "identifications, which Cook himself gave as approximate."),
 dict(key="thompson", cat="secondary", pat=[r"thompson", r"\bhrs 1979\b", r"defender of the gate",
        r"forts baker"],
      title="Thompson, Erwin N. National Park Service historic resource studies on the Golden Gate "
            "forts, cited in the data as &#8220;Thompson HRS 1979&#8221; with page numbers.",
      note="The standard documentation for the Bay's coastal batteries."),
 dict(key="cdbooks", cat="secondary", pat=[r"martini", r"\bchin\b", r"haller",
        r"fortress alcatraz", r"artillery at the golden gate", r"last missile site",
        r"fort point \(20"],
      title="The Golden Gate fortification literature: Martini, <em>Fortress Alcatraz</em> "
            "(1991) and <em>Fort Point</em> (2016); Chin, <em>Artillery at the Golden Gate</em> "
            "(1994); Haller and Martini, <em>The Last Missile Site</em> (2010)."),
 dict(key="thittell", cat="secondary", pat=[r"hittell, history of california"],
      title="Hittell, Theodore H. <em>History of California</em>. 4 vols. San Francisco, 1885&#8211;97."),
 dict(key="countyhist", cat="secondary", pat=[r"storke", r"angel, history of san luis", r"smythe", r"vandor",
        r"fairfield", r"menefee", r"morgan, history of kern", r"chalfant", r"wells, history of siskiyou",
        r"palmer, history of napa", r"bledsoe, indian wars"],
      title="County and regional histories, 1881&#8211;1922: Angel, <em>History of San Luis Obispo County</em> "
            "(1883); Bledsoe, <em>Indian Wars of the Northwest</em> (1885); Chalfant, <em>The Story of Inyo</em> "
            "(1922); Fairfield, <em>Pioneer History of Lassen County</em> (1916); Menefee and Dodge, "
            "<em>History of Tulare and Kings Counties</em> (1913); Morgan, <em>History of Kern County</em> (1914); "
            "Palmer, <em>History of Napa and Lake Counties</em> (1881); Smythe, <em>History of San Diego</em> (1908); "
            "Storke, <em>A Memorial and Biographical History of the Counties of Santa Barbara, San Luis Obispo and "
            "Ventura</em> (1891); Vandor, <em>History of Fresno County</em> (1919); Wells, <em>History of Siskiyou "
            "County</em> (1881).",
      note="Settler memory, mostly written decades after the events."),
 dict(key="hutton", cat="archival", pat=[r"hutton"],
      title="William Rich Hutton, drawings of California, 1847&#8211;52, The Huntington Library."),
 dict(key="mofras", cat="printed", pat=[r"duflot", r"mofras"],
      title="Duflot de Mofras, Eug&#232;ne. The 1844 account of the Pacific coast, cited in the "
            "data by year for the post-sale condition of the Russian establishments."),
 dict(key="chartmaps", cat="printed", pat=[r"cartas esf", r"plano del puerto", r"gallery item",
        r"\bLOC, gallery\b"],
      title="Spanish hydrographic charts: the <em>Plano del Puerto</em> series and the "
            "<em>Cartas esf&#233;ricas</em>, including the 1793 re-survey, from the Library of "
            "Congress and reproduced in this site&#8217;s "
            "<a href='../gallery/index.html'>gallery</a>."),
 dict(key="langelier", cat="secondary", pat=[r"langelier", r"rosen"],
      title="Langelier, John P., and Daniel B. Rosen. <em>El Presidio de San Francisco: A History "
            "under Spain and Mexico, 1776&#8211;1846</em>. 1992."),
 dict(key="engelhardt", cat="secondary", pat=[r"engelhardt"],
      title="Engelhardt, Zephyrin. The mission histories: used for mission foundation dates "
            "and estate outstations, at year grain."),
 dict(key="krell", cat="secondary", pat=[r"\bkrell\b"],
      title="Krell, Dorothy, ed. <em>The California Missions: A Pictorial History</em>: "
            "used with Bancroft and Engelhardt for secularization years."),
 dict(key="kroeber", cat="secondary", pat=[r"kroeber"],
      pages=["native-california", "zalvidea-moraga-1806"],
      title="Kroeber, A. L. <em>Handbook of the Indians of California</em>. Bureau of American "
            "Ethnology Bulletin 78. Washington: GPO, 1925."),
 dict(key="gifford", cat="secondary", pat=[r"gifford", r"schenck"],
      pages=["zalvidea-moraga-1806", "moraga-expeditions"],
      title="Gifford, E. W., and W. E. Schenck. <em>Archaeology of the Southern San Joaquin "
            "Valley</em>. Berkeley, 1926."),
 dict(key="mpdf", cat="secondary", pat=[r"marx", r"jaffke", r"doghole", r"\bmpdf\b"],
      exclude=[r"lawrence 2016", r"research design"],
      hosts=["ohp.parks.ca.gov"],
      title="Marx, Deborah, and Denise Jaffke. <em>Northern California Doghole Ports Maritime "
            "Cultural Landscape</em>. NRHP Multiple Property Documentation Form, draft. "
            "California Department of Parks and Recreation / Office of Historic Preservation, 2021.",
      note="A DRAFT nomination. The backbone inventory for the lumber-ports map, and flagged as "
           "draft wherever it carries a claim alone."),
 dict(key="delgado", cat="secondary", pat=[r"delgado"],
      exclude=[r"piedade"], pages=["lumber-ports"],
      title="Delgado, Green, Jaffke, Lawrence and Marx. <em>Maritime Cultural Landscape of "
            "Sonoma's Doghole Ports</em>. Publications in Cultural Heritage 37. Sacramento: "
            "California Department of Parks and Recreation, 2021."),
 dict(key="lumberbooks", cat="secondary", pat=[r"mcnairn", r"macmullen", r"jackson", r"carranco",
        r"labbe", r"stanger", r"kortum", r"olmsted", r"tooker", r"\bwurm\b", r"crump", r"kneiss",
        r"layton", r"\bhenson\b", r"usner", r"munro-fraser", r"palmer", r"elliott", r"bledsoe",
        r"sullenberger", r"county histor"],
      exclude=[r"jackson state forest", r"w\.? francis jackson", r"sanchez adobe", r"\(mill 18\d\d, jackson 18\d\d\)"],
      title="The redwood-coast literature: McNairn &amp; MacMullen, <em>Ships of the Redwood "
            "Coast</em> (1945); Jackson, <em>The Doghole Schooners</em> (1977); Carranco, "
            "<em>Redwood Lumber Industry</em> (1982) and Carranco &amp; Labbe, <em>Logging the "
            "Redwoods</em> (1975); Stanger, <em>Sawmills in the Redwoods</em> (1967); Kortum &amp; "
            "Olmsted in <em>California Historical Quarterly</em> 50:1 (1971); Tooker in <em>Sea "
            "Letter</em> 6:1 (1968); Wurm, Crump and Kneiss on the logging railroads; Layton, "
            "<em>The Voyage of the Frolic</em> (1997); Henson &amp; Usner on Big Sur; and the "
            "county histories of Munro-Fraser, Palmer, Elliott and Bledsoe (1880&#8211;81)."),
 dict(key="milliken", cat="secondary", pat=[r"milliken"],
      title="Milliken, Randall. <em>A Time of Little Choice</em> (Ballena Press, 1995); and the work cited in the data "
            "in short form as &#8220;Milliken 2009&#8221; with page numbers, for Bay Area tribal geography and mission demography."),
 dict(key="menzies", cat="printed", pat=[r"menzies"],
      title="Menzies, Archibald. The journal of the Vancouver expedition&#8217;s naturalist, "
            "cited in the data in short form as &#8220;Menzies 1924&#8221; with page numbers."),
 dict(key="presidioreg", cat="archival", pat=[r"garrison (?:&|and|&amp;) artillery", r"register \(vault\)",
        r"\(vault\)"],
      title="<strong>Presidio garrison and artillery register</strong>: an unpublished working "
            "register compiled for this project from the Archives of California transcripts and "
            "the printed accounts.",
      note="Not yet published. Where a feature rests on it alone, the underlying documents are "
           "cited in the register and can be supplied on request."),
 dict(key="shanks", cat="secondary", pat=[r"shanks", r"guardians of the golden gate",
        r"lighthouses and lifeboats"],
      hosts=["uslhs.org"],
      title="Shanks, Ralph, and Lisa Woo Shanks. <em>Guardians of the Golden Gate</em> and "
            "<em>Lighthouses and Lifeboats of the Redwood Coast</em>; U.S. Lighthouse Society, "
            "Lighthouse Research Catalog."),

 # ---- agency & register ----
 dict(key="nrhp", cat="agency", pat=[r"nrhp", r"national register", r"nomination", r"npgallery", r"bookwalter",
        r"\bNRIS\b", r"\bMPS\b", r"listed-properties"],
      hosts=["npgallery.nps.gov"],
      title="<strong>National Register of Historic Places</strong> nominations, via NPGallery, "
            "cited by reference number, including Bookwalter&#8217;s <em>Light Stations of "
            "California</em> multiple-property submission (1989) and the Bear Harbor Landing "
            "district, with the NRIS listed-properties dataset for listing dates."),
 dict(key="nps", cat="agency", pat=[r"\bnps\b", r"national park service", r"golden gate nra",
        r"ggnra", r"lime point"],
      exclude=[r"fogs and fog signals"],
      hosts=["nps.gov"],
      title="<strong>National Park Service</strong>: Golden Gate National Recreation Area "
            "and Presidio of San Francisco site documentation."),
 dict(key="noaa", cat="agency", pat=[r"noaa", r"farallones", r"gfnms", r"national marine sanctuary"],
      hosts=["farallones.noaa.gov"],
      title="<strong>NOAA Greater Farallones National Marine Sanctuary</strong>: the "
            "doghole-ports survey pages, with per-port histories and credited historic photographs."),
 dict(key="ohp", cat="agency", pat=[r"state parks", r"\bohp\b", r"california historical landmark",
        r"\bchl\b", r"office of historic preservation"],
      hosts=["parks.ca.gov", "californiahistoricallandmarks.com", "hmdb.org", "noehill.com"],
      title="<strong>California State Parks</strong>, the Office of Historic Preservation, the "
            "California Historical Landmarks register, and the Historical Marker Database."),
 dict(key="uscghist", cat="agency", pat=[r"coast guard historian", r"uscg historian"],
      title="<strong>U.S. Coast Guard Historian's Office</strong>: historic light-station "
            "information and photography, California."),
 dict(key="loc", cat="agency", pat=[r"library of congress"],
      exclude=[r"museo nacional"], hosts=["loc.gov", "tile.loc.gov"],
      title="<strong>Library of Congress</strong>: photographs, survey documentation and "
            "digitised maps."),
 dict(key="ia", cat="agency", pat=[r"archive\.org", r"internet archive", r"hathitrust", r"openlibrary"],
      exclude=[r"limestone press", r"openlibrary ol\d", r"diary of pedro fages", r"washington historical quarterly", r"krisweb"],
      hosts=["archive.org", "openlibrary.org"],
      title="<strong>Internet Archive</strong> and <strong>HathiTrust</strong>: the delivery "
            "mechanism for most of the printed primary sources above, and for the scanned Savage "
            "volumes.",
      note="A finding aid, not an authority: what is cited is the work, not the scan."),
 dict(key="wayback", cat="agency", pat=[r"wayback"],
      exclude=[r"bearss", r"^cite via wayback"], hosts=["web.archive.org"],
      title="<strong>Internet Archive Wayback Machine</strong>: used where an agency page "
            "that carried a fact has since been taken down. Cited with its capture date."),

 # ---- tertiary web ----
 dict(key="fortwiki", cat="tertiary", pat=[r"fortwiki", r"northamericanforts", r"north american forts"],
      hosts=["fortwiki.com", "northamericanforts.com"],
      title="FortWiki and NorthAmericanForts.com: fortification compendia."),
 dict(key="milmuseum", cat="tertiary", pat=[r"military museum", r"militarymuseum", r"state military"],
      hosts=["militarymuseum.org", "themilitarystandard.com"],
      title="California State Military Museum (militarymuseum.org) and The Military Standard."),
 dict(key="thelen", cat="tertiary", pat=[r"thelen", r"nike database"],
      title="Ed Thelen's Nike missile site database: the standard hobbyist register of "
            "Nike installations."),
 dict(key="lhfriends", cat="tertiary", pat=[r"lighthousefriends"], hosts=["lighthousefriends.com"],
      title="LighthouseFriends.com: station histories."),
 dict(key="railfan", cat="tertiary", pat=[r"mendorailhistory", r"pacificng", r"santacruztrains",
        r"skunktrain"],
      hosts=["mendorailhistory.org", "pacificng.com", "santacruztrains.com", "skunktrain.com",
             "wx4.org"],
      title="Railroad-history sites: MendoRailHistory, PacificNG, Santa Cruz Trains, "
            "the Skunk Train's own history pages."),
 dict(key="wikipedia", cat="tertiary", pat=[r"wikipedia", r"wikimedia"],
      hosts=["en.wikipedia.org", "upload.wikimedia.org", "localwiki.org", "foundsf.org",
             "medium.com", "mobileranger.com", "keith-skinner.com", "sanfranciscostory.com",
             "historylink.org", "coastview.org", "krisweb.com", "hikinginbigsur.com",
             "santacruztrails.org", "santacruzwaves.com", "pescaderomemories.com",
             "sunnyfortuna.com", "trinidad-ca.com", "visitsansimeonca.com", "humboldtbay.org",
             "sheltercove-ca.gov", "mattolehistory.wordpress.com", "foresthistory.org",
             "icce-ojs-tamu.tdl.org"],
      title="Wikipedia, Wikimedia Commons, and general-interest local-history web pages."),
]


# Short forms for the home-page summary. Derived truncation cut names at their
# initials ("Gibson, James R., and Alexei A"), so these are set explicitly.
W += [
 dict(key="agi", cat="archival", pat=[r"archivo general de indias", r"\bAGI,\s*[A-Z]"],
      exclude=[r"\bnot in (?:the )?AGI\b"],
      title="<strong>Archivo General de Indias</strong>, Seville: cited by section and signature "
            "(Patronato, Estado, Audiencia de M&#233;xico, Audiencia de Guadalajara, Mapas y Planos).",
      note=None),
 dict(key="agn", cat="archival", pat=[r"archivo general de la naci[o\u00f3]n",
           r"\bAGN,?\s+(?:Californias|Historia|Provincias|Marina|Reales|Civil|Misiones|Inquisici)"],
      exclude=[r"classification not verified", r"\bclark\b"],
      title="<strong>Archivo General de la Naci&#243;n</strong>, Mexico City: cited by ramo, volume and "
            "expediente (chiefly Californias and Historia). <a href='https://www.gob.mx/agn'>gob.mx/agn</a>",
      note=None),
 dict(key="bancroftms", cat="archival", pat=[r"(?-i:\bMS\b)", r"bancroft dictation"],
      exclude=[r"\bBNE\b", r"\bAMN\b", r"museo naval", r"biblioteca nacional", r"\bthe MS\b", r"\bayer MS\b",
               r"newberry", r"\bRAC MS\b"],
      title="Manuscripts cited in H. H. Bancroft's short form (&#8220;&#8230;, MS.&#8221;): the "
            "Californio narratives and dictations, mission registers, and the copies of church and mission "
            "archives that Bancroft's <em>History of California</em> cites; for the full list see his "
            "<em>Authorities Quoted in the History of California</em> ([1884?]).",
      note=None),
 dict(key="palou", cat="printed", pat=[r"pal[o\u00f3]u"],
      title="Pal&#243;u, Francisco. <em>Noticias de la Nueva California</em>, 4 vols. ([San Francisco?], 1874), translated by Herbert E. Bolton as "
            "<em>Historical Memoirs of New California</em> (Berkeley: University of California Press, 1926); "
            "and <em>Relaci&#243;n hist&#243;rica de la vida y apost&#243;licas tareas del venerable padre fray "
            "Jun&#237;pero Serra</em> (M&#233;xico: Felipe de Z&#250;&#241;iga y Ontiveros, 1787), with its English "
            "translation (Pasadena: G. W. James, 1913).",
      note="The <em>Noticias</em> also carry the diaries of Crespí and Palóu on the San Francisco "
           "reconnaissances, which the maps cite from there."),
 dict(key="galvin", cat="printed", pat=[r"first spanish entry", r"galvin,? ed\.? \(1971\)"],
      exclude=[r"\bcampa\b"],
      title="Galvin, John, ed. <em>The First Spanish Entry into San Francisco Bay, 1775</em> (San Francisco: "
            "John Howell Books, 1971): Fr. Vicente de Santa Mar&#237;a's narrative, with the contemporary maps.",
      note=None),
 dict(key="edwards", cat="secondary", pat=[r"wandering toponyms"],
      title="Edwards, Clinton R. &#8220;Wandering Toponyms: El Puerto de la Bodega and Bodega Bay.&#8221; "
            "<em>Pacific Historical Review</em> 33, no. 3 (1964): 253&#8211;272. "
            "<a href='https://doi.org/10.2307/3636835'>doi:10.2307/3636835</a>",
      note=None),
 dict(key="anza", cat="printed", pat=[r"anza's california expeditions", r"\bbolton iv\b", r"font's complete diary",
        r"an outpost of empire"],
      title="Bolton, Herbert Eugene, ed. and trans. <em>Anza's California Expeditions</em>, 5 vols. (Berkeley: "
            "University of California Press, 1930); vol. IV is Font's complete diary of the second Anza expedition.",
      note=None),
]

W += [
 dict(key="vaux", cat="printed", pat=[r"world encompassed"],
      title="<em>The World Encompassed by Sir Francis Drake</em>, ed. W. S. W. Vaux (London: Hakluyt Society, 1854).",
      note=None),
 dict(key="hakluyt", cat="printed", pat=[r"hakluyt,? (?:principal navigations|voyages)", r"richard hakluyt, principal navigations"],
      title="Hakluyt, Richard. <em>The Principal Navigations, Voyages, Traffiques and Discoveries of the English "
            "Nation</em>, cited by volume and page.",
      note=None),
 dict(key="beals", cat="printed", pat=[r"four travel journals"],
      title="Beals, Herbert K., et al., eds. <em>Four Travel Journals: The Americas, Antarctica and Africa, "
            "1775&#8211;1874</em> (Ashgate for the Hakluyt Society, 2007).",
      note=None),
 dict(key="crespibrown", cat="printed", pat=[r"description of distant roads", r"cresp[ií]'?s? diary,? ed\.? brown"],
      title="Cresp&#237;, Juan. <em>A Description of Distant Roads: Original Journals of the First Expedition into "
            "California, 1769&#8211;1770</em>, ed. and trans. Alan K. Brown (San Diego State University Press, 2001).",
      note=None),
 dict(key="landspromise", cat="printed", pat=[r"lands of promise and despair"],
      title="Beebe, Rose Marie, and Robert M. Senkewicz, eds. <em>Lands of Promise and Despair: Chronicles of Early "
            "California, 1535&#8211;1846</em> (Santa Clara: Santa Clara University; Berkeley: Heyday Books, 2001).",
      note=None),
 dict(key="recuerdos", cat="printed", pat=[r"beebe and senkewicz translation", r"recuerdos[^;]{0,90}beebe", r"trans\.? beebe"],
      title="Vallejo, Mariano Guadalupe. <em>Recuerdos</em>, trans. Rose Marie Beebe and Robert M. Senkewicz "
            "(University of Oklahoma Press, 2023).",
      note=None),
 dict(key="vancouver", cat="printed", pat=[r"voyage of discovery"],
      title="Vancouver, George. <em>A Voyage of Discovery to the North Pacific Ocean, and Round the World</em> "
            "(London: G. G. and J. Robinson and J. Edwards, 1798).",
      note=None),
 dict(key="cleveland", cat="printed", pat=[r"narrative of voyages and commercial enterprises"],
      title="Cleveland, Richard J. <em>A Narrative of Voyages and Commercial Enterprises</em> (Cambridge: J. Owen, 1842).",
      note=None),
 dict(key="shaler", cat="printed", pat=[r"journal of a voyage between china"],
      title="Shaler, William. &#8220;Journal of a Voyage between China and the North-Western Coast of America, "
            "Made in 1804&#8221; (1808).",
      note=None),
 dict(key="mathes", cat="printed", pat=[r"\bcaliforniana i\b"],
      title="Mathes, W. Michael, ed. <em>Californiana</em> (J. Porr&#250;a Turanzas, 1965).",
      note=None),
]

W += [
 dict(key="bolkhovitinov", cat="secondary", pat=[r"bolkhovitinov"],
      title="Bolkhovitinov, N. N., ed. <em>Istoriia Russkoi Ameriki (1732&#8211;1867)</em>, 3 vols. "
            "(Moscow: Mezhdunarodnye otnosheniia, 1997&#8211;1999).",
      note=None),
]

SHORT = {
 "ca": "Archives of California (BANC MSS C&#8211;A), Bancroft Library",
 "cb": "Vallejo, <em>Documentos para la Historia de California</em> (C&#8211;B)",
 "landcase": "U.S. District Court land case files, Bancroft Library",
 "diseno": "Land Case Maps (<em>dise&#241;os</em>), Bancroft Library",
 "sfmaritime": "SF Maritime NHP, J. Porter Shaw Library",
 "humboldt": "Cal Poly Humboldt Special Collections",
 "localsoc": "Local historical societies and house museums",
 "oac": "Online Archive of California and Calisphere",
 "presidioreg": "Presidio garrison and artillery register (unpublished)",
 "bancroft": "Bancroft, <em>History of California</em>, 7 vols. (1884&#8211;90)",
 "thittell": "Hittell, <em>History of California</em> (1885&#8211;97)",
 "countyhist": "County and regional histories, 1881&#8211;1922",
 "hutton": "William Rich Hutton's drawings, 1847&#8211;52 (Huntington Library)",
 "davidson": "Davidson, <em>Coast Pilot</em> (1869; 4th ed. 1889)",
 "lhboard": "<em>Annual Report of the Light-House Board</em> and the <em>Light List</em>",
 "usace": "Army Corps, <em>Annual Report of the Chief of Engineers</em>",
 "tsheet": "USC&amp;GS T-sheets and harbour charts",
 "diaries": "The Mu&#241;oz and Zalvidea diaries (1806)",
 "gibson": "Gibson &amp; Istomin, <em>Russian California, 1806&#8211;1860</em>",
 "russam": "Russian-American Company material (AVPRI, Golovnin, Khlebnikov)",
 "wagner": "Wagner (1931), Spanish northwest-coast voyages",
 "hittell": "Hittell, <em>Commerce and Industries of the Pacific Coast</em> (1882)",
 "jepson": "Jepson, <em>California Tanbark Oak</em> (1911)",
 "hoffman": "Hoffman, <em>Reports of Land Cases</em> (1862)",
 "vessels": "<em>Annual List of Merchant Vessels</em> (1877&#8211;1924)",
 "news": "Period newspapers (<em>Alta California</em>, <em>Mendocino Beacon</em>, and others)",
 "haer": "HAER / HABS documentation, Library of Congress",
 "mofras": "Duflot de Mofras (1844)",
 "chartmaps": "Spanish hydrographic charts (<em>Cartas esf&#233;ricas</em>)",
 "menzies": "Menzies (1924)",
 "nahc": "NAHC / CNRA California Land Grants (PLSS)",
 "ecai": "ECAI / UCSD Spanish &amp; Mexican Land Grants",
 "hnai": "<em>Handbook of North American Indians</em>, vol. 8 (1978)",
 "gnis": "USGS GNIS",
 "nhd": "USGS National Hydrography Dataset",
 "osm": "OpenStreetMap",
 "rumsey": "David Rumsey Map Collection",
 "cook": "Cook, <em>Colonial Expeditions</em> (1960)",
 "thompson": "Thompson, NPS historic resource studies on the Golden Gate forts",
 "cdbooks": "Martini, Chin and Haller on the Golden Gate fortifications",
 "langelier": "Langelier &amp; Rosen, <em>El Presidio de San Francisco</em> (1992)",
 "engelhardt": "Engelhardt, the mission histories",
 "krell": "Krell, <em>The California Missions</em>",
 "kroeber": "Kroeber, <em>Handbook of the Indians of California</em> (1925)",
 "gifford": "Gifford &amp; Schenck, <em>Southern San Joaquin Valley</em> (1926)",
 "milliken": "Milliken (2009)",
 "mpdf": "Marx &amp; Jaffke, Northern California Doghole Ports MPDF (draft, 2021)",
 "delgado": "Delgado et al., <em>Sonoma's Doghole Ports</em> (2021)",
 "lumberbooks": "The redwood-coast literature (McNairn, Jackson, Carranco and others)",
 "shanks": "Shanks, <em>Guardians of the Golden Gate</em>; U.S. Lighthouse Society",
 "nrhp": "National Register nominations (NPGallery)",
 "nps": "National Park Service",
 "noaa": "NOAA Greater Farallones NMS",
 "ohp": "California State Parks and the Office of Historic Preservation",
 "uscghist": "U.S. Coast Guard Historian's Office",
 "loc": "Library of Congress",
 "ia": "Internet Archive and HathiTrust",
 "wayback": "Internet Archive Wayback Machine",
 "fortwiki": "FortWiki and NorthAmericanForts.com",
 "milmuseum": "California State Military Museum",
 "thelen": "Ed Thelen's Nike missile site database",
 "lhfriends": "LighthouseFriends.com",
 "railfan": "Railroad-history sites",
 "wikipedia": "Wikipedia and general-interest local-history pages",
}

SHORT.update({
 "bolkhovitinov": "Bolkhovitinov, ed., <em>Istoriia Russkoi Ameriki</em>",
 "vaux": "Vaux, ed., <em>The World Encompassed</em>",
 "hakluyt": "Hakluyt, <em>Principal Navigations</em>",
 "beals": "Beals et al., <em>Four Travel Journals</em>",
 "crespibrown": "Cresp&#237;, ed. Brown, <em>A Description of Distant Roads</em>",
 "landspromise": "Beebe and Senkewicz, <em>Lands of Promise and Despair</em>",
 "recuerdos": "Vallejo, <em>Recuerdos</em>, trans. Beebe and Senkewicz",
 "vancouver": "Vancouver, <em>A Voyage of Discovery</em>",
 "cleveland": "Cleveland, <em>A Narrative of Voyages</em>",
 "shaler": "Shaler, &#8220;Journal of a Voyage&#8221;",
 "mathes": "Mathes, ed., <em>Californiana</em>",
 "agi": "Archivo General de Indias, Seville",
 "agn": "Archivo General de la Naci&#243;n, Mexico City",
 "bancroftms": "Manuscripts cited in Bancroft's form",
 "palou": "Pal&#243;u, <em>Noticias</em> and <em>Relaci&#243;n hist&#243;rica</em>",
 "anza": "Bolton, <em>Anza's California Expeditions</em>",
 "galvin": "Galvin, ed., <em>The First Spanish Entry into San Francisco Bay</em>",
 "edwards": "Edwards, &#8220;Wandering Toponyms&#8221; (1964)",
})

CATS = [
 ("archival",  "Archival and manuscript sources",
  "What the maps ultimately rest on. Where a feature has a manuscript behind it, the popup cites it."),
 ("printed",   "Printed primary sources",
  "Published contemporaneously with the events, or printing documents whose originals are gone."),
 ("gis",       "Datasets, boundaries and geographic data",
  "Where the lines and the coordinates come from. These carry their own uncertainties, stated below."),
 ("secondary", "Secondary scholarship and reference works",
  "Used for context, for dating at year grain, and for the interpretive claims the maps make."),
 ("agency",    "Government agencies, registers and digital repositories",
  "Agency documentation, the National Register, and the platforms that deliver the scans."),
 ("tertiary",  "Tertiary web sources",
  "Compendia and enthusiast sites. These are useful for leads and for orientation, and they are "
  "<strong>not treated as authorities</strong>. Where one of these is the only support for a "
  "claim, the popup says so."),
]


# Not citations. These are methodological notes, editorial markers and internal article
# slugs that share the `citation` field with real sources. Counting them as unmatched
# sources would understate coverage; matching them to a work would be a lie.
NOT_A_CITATION = [
    r"^link removed\]?$", r"^\[?no archives of california manuscript",
    r"^follow the link", r"^selected, not exhaustive",
    r"^label positions", r"^locations? ", r"^year grain$", r"^circa$",
    r"^[a-z0-9]+(?:-[a-z0-9]+){2,}$",              # internal article/vault slugs
    r"^ca\d+-[a-z-]+$", r"^cook note \d+$",
    r"^spanish royal presidios$", r"^route reconstruction", r"^exact route",
    r"^see [a-z-]+ article$", r"article$", r"^county histories\)?$", r"^engelhardt\)$",
    # method and basis notes (2026-12-25), anchored so a real work is never caught
    r"^the passages quoted in this popup", r"^course interpretive(?:, after the (?:mission dolores )?exhibit panel)?$",
    r", interpretive$", r"was an error here$", r"^no act text$", r"^unverified against pares$",
    r"^no digitization found$", r"^pages not established$", r"^cite only historiographically$", r"^no diary survives", r"^the english above is a translation", r"^cite via wayback",
    r"^after the (?:mission dolores )?exhibit panel$", r"^rows cited document-by-document",
    r"^description only$", r"^same editions$", r"^predates the provincial archive$",
    r"^published sources only", r"^pages unverified$", r"^not directly viewed$",
    r"^rejected claim$", r"identification debated$", r"shoreline, approximate$",
]
_NOTPAT = [re.compile(p, re.I) for p in NOT_A_CITATION]


def is_citation(atom):
    return not any(p.search(atom) for p in _NOTPAT)


def atoms(cit, sink=None):
    """Split a citation string into the works it names.

    Semicolons separate works, EXCEPT inside parentheses, where a semicolon is part of
    a single parenthetical gloss ("(Suvorov 1815; passport-proclamation ...)"). Splitting
    blindly on ';' shredded those into fragments that matched nothing and made coverage
    look worse than it was.
    """
    c = re.sub(r"^\s*\[[PS]\]\s*", "", cit)
    parts, buf, depth = [], [], 0
    i = 0
    while i < len(c):
        ch = c[i]
        if ch in "([":
            depth += 1
        elif ch in ")]":
            depth = max(0, depth - 1)
        if depth == 0 and (ch == ";" or c.startswith(" · ", i)):
            parts.append("".join(buf)); buf = []
            i += 3 if ch != ";" else 1
            continue
        buf.append(ch); i += 1
    parts.append("".join(buf))
    out = []
    for p in parts:
        p = p.strip(" .,")
        if p and is_citation(p):
            out.append(p)
        elif p and sink is not None:
            sink.append(("note", p))
    # A citation that gives an archival reference often carries the document's description or a
    # gloss in another segment ("Sarria to Sola, Mission San Carlos, 11 Nov 1816; C-A 13 Doc 4").
    # Such a segment is part of that one citation, not a further work, so it is not counted as an
    # atom. Only segments positively identified as a description or gloss are folded in, and never
    # one that looks like a work in its own right.
    if any(ARCHREF.search(a) for a in out):
        keep = [a for a in out if ARCHREF.search(a) or works_of(a) or WORKLIKE.search(a) or not DESCRIPTION.search(a)]
        if sink is not None:
            sink.extend(("gloss", a) for a in out if a not in keep)
        out = keep
    if any(works_of(a) for a in out):
        keep = [a for a in out if works_of(a) or not LOCATOR.search(a)]
        if sink is not None:
            sink.extend(("gloss", a) for a in out if a not in keep)
        out = keep
    return out


DASHSEP = " — "   # an em dash between spaces, shown as a colon on the page
# a page, note or appendix locator for the work named in another segment of the same citation
LOCATOR = re.compile(r"^(?:pp?\.\s*\d|notes?\s+(?:\d|pp?\.)|appendix\b|app\.\s|ch(?:ap)?\.\s*[\divxlc]|vol\.\s*[\divxlc]|"
                     r"bibliographical note|source notes|[ivxlc]+\.?\s*\d+(?:[-\u2013]\d+)?$|\d+(?:[-\u2013]\d+)?$)", re.I)
# a real archival reference, not a mention of an archive's name
ARCHREF = re.compile(r"\bC-?[AB]\s*\d|\bBANC MSS\b|\bDoc\.?\s*\d|(?-i:\btomo [ivxlcdm\d])|\bscan n\d|\b[NS]D \d{2,3}\b", re.I)
# a work, edition or manuscript in its own right
WORKLIKE = re.compile(r"archiv|\barch\.|librar|museum|biblioteca|\bMSS?\b|\bMS\.|https?://|\bNR\s*#|\b(?:ed|eds|trans)\.|"
                      r"\bpp?\.\s*\d|\b(?:18[5-9]\d|19\d\d|20\d\d)\b|\bvol\.|journal|quarterly|review|diary|libro|\btranslat", re.I)
# a description of the document cited, or a gloss on it
DESCRIPTION = re.compile(r"^[a-z]|\bto (?:the )?(?:Gov|Gob|Capt|Comandante|Lt|Tte|Sgt|Fr|P\.|Viceroy|[A-Z][a-z]+)|"
                         r"^(?i:report|deposition|petition|order|letter|statement|memorial|inventory|muster|"
                         r"list|account|reply|request|decree|instruction|draft|copy|abstract)\b|"
                         r"^(?i:[^;:]{0,70}?\b(?:interrogation|sumaria|diligencias|expediente|auto|hoja de servicios|"
                         r"report|informe|ajuste|petition|dispatch|despatch|letter|orders?|parte|oficio|bando|"
                         r"declaraci[oó]n|declaration|testimony|deposition|memorial|muster|inventory|padr[oó]n|"
                         r"census|account|instrucci[oó]n|instructions?)\b)|"
                         r"^[A-ZÁÉÍÓÚÑ][^,;:]{1,40}, [A-ZÁÉÍÓÚÑ][^,;:]{1,40}, \d{1,2} [A-Z][a-z]{2,8}\.? 1[78]\d\d")
_WPAT = None


def works_of(atom):
    """-> {(work key, category)} whose patterns match this atom (and none of its exclude patterns)."""
    global _WPAT
    if _WPAT is None:
        _WPAT = [(w["key"], w.get("cat"), [re.compile(x, re.I) for x in w.get("pat", [])],
                  [re.compile(x, re.I) for x in w.get("exclude", [])]) for w in W]
    return {(k, c) for k, c, ps, ns in _WPAT if any(x.search(atom) for x in ps) and not any(x.search(atom) for x in ns)}


def collect():
    """-> {dataset: {'title':..,'n':..,'atoms':Counter,'hosts':Counter,'quotes':int}}"""
    out = {}
    for fn in sorted(DATA.glob("*.json")):
        if ".bak" in fn.name or fn.stem in SKIP_DATASETS:
            continue
        d = json.loads(fn.read_text())
        if isinstance(d, list):
            continue
        cits, quotes = [], 0

        def take(o):
            nonlocal quotes
            for s in (o.get("sources") or []):
                if isinstance(s, dict) and s.get("citation"):
                    cits.append(s["citation"])
            if o.get("citation"):
                cits.append(o["citation"])
            if o.get("quote"):
                quotes += 1
            for q in (o.get("quotes") or []):
                quotes += 1
        for f in (d.get("features") or []):
            take(f)
        for r in (d.get("routes") or []):
            take(r)
            for s in (r.get("stops") or []):
                take(s)

        ac, sink = collections.Counter(), []
        for c in cits:
            for a in atoms(c, sink):
                ac[a] += 1
        hosts = collections.Counter()
        for u in re.findall(r"https?://[^\s\"'<>\\]+", fn.read_text()):
            hosts[urlparse(u).netloc.lower().replace("www.", "")] += 1

        out[fn.stem] = dict(title=d.get("title", fn.stem), n=len(d.get("features") or []),
                            atoms=ac, hosts=hosts, quotes=quotes, excluded=collections.Counter(sink),
                            quoted=sum(1 for f in (d.get("features") or []) if f.get("quote") or f.get("quotes")),
                            routes=len(d.get("routes") or []),
                            r_cited=sum(1 for r in (d.get("routes") or []) if r.get("sources") or r.get("citation")),
                            r_cit_only=sum(1 for r in (d.get("routes") or []) if r.get("citation") and not r.get("sources")),
                            r_quoted=sum(1 for r in (d.get("routes") or []) if r.get("quote") or r.get("quotes")
                                         or any(x.get("quote") or x.get("quotes") for x in (r.get("stops") or []))),
                            cited=sum(1 for f in (d.get("features") or []) if f.get("sources")))
    return out


def match_works(sets):
    """-> works->maps, map->works, unmatched atoms"""
    compiled = [(w, [re.compile(p, re.I) for p in w.get("pat", [])],
                 set(w.get("hosts", []))) for w in W]
    w2m = collections.defaultdict(set)
    m2w = collections.defaultdict(collections.Counter)
    unmatched = collections.Counter()

    for m, info in sets.items():
        for atom, cnt in info["atoms"].items():
            hit = False
            for w, pats, _ in compiled:
                if any(p.search(atom) for p in pats) and not any(
                        re.search(x, atom, re.I) for x in w.get("exclude", [])):
                    w2m[w["key"]].add(m); m2w[m][w["key"]] += cnt; hit = True
            if not hit:
                unmatched[atom] += cnt
        for w in W:
            if m in (w.get("pages") or []):
                w2m[w["key"]].add(m)
        for host, cnt in info["hosts"].items():
            for w, _, hosts in compiled:
                if host in hosts:
                    w2m[w["key"]].add(m); m2w[m][w["key"]] += 0
    return w2m, m2w, unmatched


def esc(s):
    return html.escape(s, quote=True)


def build(sets, w2m, m2w, unmatched, total_atoms):
    byk = {w["key"]: w for w in W}
    order = [m for m in MAP_PAGE if m in sets and m not in EXPERIMENTAL]
    order += [m for m in MAP_PAGE if m in sets and m in EXPERIMENTAL]

    P = []
    A = P.append
    A('<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">')
    A('<meta name="viewport" content="width=device-width, initial-scale=1">')
    A('<title>Sources &amp; Method &#183; Atlas of Alta California</title>')
    A('<meta name="description" content="The full source apparatus for every map in the '
      'Atlas of Alta California: the archives, printed primary sources, datasets and '
      'scholarship each map is built on, and which map uses which.">')
    A('<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">')
    A('<link rel="stylesheet" href="../assets/css/site.css">')
    A("""<style>
.method-page { max-width: 56rem; margin: 0 auto; padding: 1rem 1.2rem 4rem; }
.method-page h2 { margin-top: 2.4rem; }
.method-page h3 { margin-top: 1.4rem; font-size: 1.02rem; }
.method-page .lead { font-size: 1.02rem; }
.method-page .note { background: rgba(140,74,47,0.07); border-left: 3px solid #8c4a2f;
  padding: 0.6rem 0.9rem; margin: 0.9rem 0; }
.srctable { width: 100%; border-collapse: collapse; font-size: 0.9rem; margin: 1rem 0; }
.srctable th, .srctable td { text-align: left; vertical-align: top; padding: 0.42rem 0.55rem;
  border-bottom: 1px solid var(--rule, #d9cfbe); }
.srctable th { font-size: 0.76rem; letter-spacing: 0.05em; text-transform: uppercase;
  color: #6b6257; }
.srctable td.num { text-align: right; white-space: nowrap; color: #6b6257; }
.tablewrap { overflow-x: auto; }
ul.works { list-style: none; padding-left: 0; }
ul.works > li { margin: 0.95rem 0; padding-left: 0.9rem; border-left: 2px solid var(--rule, #d9cfbe); }
ul.works .used { display: block; margin-top: 0.3rem; font-size: 0.82rem; color: #6b6257; }
ul.works .caveat { display: block; margin-top: 0.3rem; font-size: 0.86rem; font-style: italic; }
.mapsec { margin: 1.1rem 0 0; padding-left: 0.9rem; border-left: 2px solid var(--rule, #d9cfbe); }
.mapsec h3 { margin: 0 0 0.2rem; }
.mapsec p { margin: 0.25rem 0; font-size: 0.9rem; }
.mapsec .meta { color: #6b6257; font-size: 0.82rem; }
</style>""")
    A('</head>\n<body>')
    A('<header class="site-header">\n  <a class="brand" href="../index.html">Atlas of Alta California</a>')
    A('  <nav aria-label="Site">\n    <a href="../index.html">Maps</a>\n'
      '    <a href="../gallery/index.html">Gallery</a>\n'
      '    <a href="../index.html#about">About</a>\n'
      '    <a href="../errata.html">Errata</a>\n  </nav>\n</header>')
    A('<main class="method-page">')
    A('<h1>Sources &amp; Method</h1>')

    _pub = sorted({ds for _, _, _, dss in HOME_MAPS for ds in dss if ds in sets})
    nmaps = len(HOME_MAPS)                                  # the maps on the home page
    nfeat = sum(sets[m]["n"] for m in _pub)                 # each data file once
    ncited = sum(sets[m]["cited"] for m in _pub)            # features with a sources list
    nquote = sum(sets[m]["quoted"] for m in _pub)           # features carrying a quotation

    A(f'<p class="lead">Every map on this site is driven by an open dataset, and the great '
      f'majority of the features in those datasets carry their own citation. This page gathers '
      f'what the whole site is built on and says which map uses which. Across '
      f'{nmaps} published maps there are {nfeat:,} features, {ncited:,} of them carrying at least '
      f'one citation of their own, and {nquote:,} carrying a quoted passage from a source. '
      f'This page is generated from the datasets, not maintained by hand, so it follows the data.</p>')

    A('<div class="note"><p>Two maps have their own fuller apparatus, because they were built '
      'to a higher standard of documentation than the rest and audited before publication: '
      '<a href="lumber-ports-sources.html">Lumber Ports</a> and '
      '<a href="lighthouses-sources.html">Lighthouses of California</a>. Where those pages '
      'and this one differ in detail, they are the authority for their own map.</p></div>')

    # ---- how to read ----
    A('<h2>How to read a citation on these maps</h2>')
    A('<p>A pin&#8217;s popup carries its own sources. Several conventions run across the site:</p>')
    A('<ul>')
    A('<li><strong>Coordinate precision is stated, not implied.</strong> A solid marker sits at a '
      'known place; a translucent or dashed marker is approximate within its district; a hollow '
      'marker is conjectural. Dashed route lines mean the party passed roughly this way.</li>')
    A('<li><strong>Manuscript citations give both page systems.</strong> A document in the Savage '
      'transcripts is cited to the original folio or page <em>and</em> to Savage&#8217;s own '
      'pagination and the scan leaf, because the three do not agree.</li>')
    A('<li><strong>Quoted matter is in quotation marks with a citation.</strong> Where a map '
      'paraphrases, it does not use the source&#8217;s wording. The site was audited for unquoted '
      'borrowing in September 2026 and the corrections applied.</li>')
    A('<li><strong>A missing source is shown, not hidden.</strong> Where no source was found for '
      'something, the popup says so rather than leaving a confident blank.</li>')
    A('<li><strong>Dates carry their grain.</strong> Some are exact to the day from a document; '
      'others are a year from the standard accounts, and say so.</li>')
    A('</ul>')

    # ---- which map uses what ----
    A('<h2>Which map uses what</h2>')
    A('<p>Principal sources per map. Ordered by kind first (manuscript, then printed '
      'primary, then data, then scholarship) and within a kind by how much of the map '
      'rests on it, so the list leads with the strongest evidence rather than the most '
      'frequently repeated. Every map&#8217;s full citation set lives in its own dataset, '
      'linked in the last column.</p>')
    A('<div class="tablewrap"><table class="srctable">')
    A('<thead><tr><th>Map</th><th class="num">Features</th><th>Principal sources</th>'
      '<th>Dataset</th></tr></thead><tbody>')
    catrank = {c: i for i, (c, _, _) in enumerate(CATS)}
    for mid, href, title, dss in HOME_MAPS:   # the maps on the home page
        dss = [ds for ds in dss if ds in sets]
        cnt = collections.Counter()
        for ds in dss:
            cnt.update(m2w.get(ds, {}))
        # the six most-cited works, shown strongest kind first
        top = sorted([kv for kv in cnt.items() if kv[1] > 0], key=lambda kv: -kv[1])[:6]
        ranked = sorted(top, key=lambda kv: (catrank.get(byk[kv[0]]["cat"], 9), -kv[1]))
        names = [SHORT[k] for k, _ in ranked if k in SHORT]
        page = href[len("maps/"):] if href.startswith("maps/") else "../" + href
        label = html.escape(title, quote=False)
        files = "<br>".join(f'<a href="../data/{ds}.json">{ds}.json</a>' for ds in dss)
        own = "".join(f'<br><a href="{OWN_SOURCES_PAGE[ds]}">full sources &#8594;</a>' for ds in dss if ds in OWN_SOURCES_PAGE)
        A(f'<tr><td><a href="{page}">{label}</a></td>'
          f'<td class="num">{sum(sets[ds]["n"] for ds in dss):,}</td>'
          f'<td>{" &#183; ".join(names)}</td>'
          f'<td>{files}{own}</td></tr>')
    A('</tbody></table></div>')

    # ---- the works ----
    A('<h2>The sources</h2>')
    for cat, heading, blurb in CATS:
        items = [w for w in W if w["cat"] == cat and w2m.get(w["key"])]
        if not items:
            continue
        A(f'<h3>{heading}</h3>')
        A(f'<p>{blurb}</p>')
        A('<ul class="works">')
        for w in sorted(items, key=lambda x: -len(w2m[x["key"]])):
            used = sorted(w2m[w["key"]])
            links = ", ".join(
                f'<a href="{MAP_PAGE[u]}">{esc(sets[u]["title"].replace(DASHSEP, ": "))}</a>' for u in used if u in MAP_PAGE)
            A('<li>' + w["title"])
            if w.get("note"):
                A(f'<span class="caveat">{w["note"]}</span>')
            A(f'<span class="used"><strong>Used by:</strong> {links}</span></li>')
        A('</ul>')

    # ---- basemaps ----
    A('<h2>Basemaps</h2>')
    A('<p>The maps are drawn with <a href="https://leafletjs.com/">Leaflet</a> over Esri&#8217;s '
      'World Topographic and Ocean basemaps (&#169; Esri, HERE, Garmin, USGS, NGA, EPA, USDA, NPS, '
      'GEBCO, NOAA) and OpenStreetMap contributors. The basemap is a modern one in every case: no '
      'historical basemap underlies these pins, and modern coastlines, jetties and channels are '
      'not the ones the historical actors saw. Where that matters (a harbour entrance that '
      'has moved, a bar that has been dredged), the popup says so.</p>')

    # ---- companion projects ----
    A('<h2>Companion projects</h2>')
    A('<p>These maps are one of four related projects built on the same archive. Each is '
      'separately citable, and each is a source the others draw on.</p>')
    A('<ul class="works">')
    A('<li><a href="https://archivesofcalifornia.com"><strong>Archives of California: A '
      'Documentary Calendar of the Savage Transcripts</strong></a>: the item-level '
      'catalogue of BANC MSS C&#8211;A 1&#8211;63. The manuscript layer under most of what is '
      'on these maps; pins with a catalog record deep-link into it. '
      '<span class="used">DOI 10.5281/zenodo.21912644</span></li>')
    A('<li><a href="https://ranchos.archivesofcalifornia.com"><strong>Ranchos of Alta '
      'California</strong></a>: 672 land grants and claims with their adjudication, the '
      'families that held them, and the manuscript <em>dise&#241;os</em> filed as evidence. '
      '<span class="used">The rancho maps here use a different boundary dataset from the '
      'portal, which is why the two disagree; both are published rather than reconciled.</span></li>')
    A('<li><a href="https://ships.archivesofcalifornia.com"><strong>California Ship Registry'
      '</strong></a>: every recorded vessel visit to the California coast, 2,072 visits '
      'carrying 2,900 citations, from the documentary calendar, Bancroft\'s narrative and marine '
      'lists, and Ogden\'s otter-trade appendix. The maritime counterpart to the landward record '
      'on these maps, and the eighteenth- and early nineteenth-century precursor to the coastwise '
      'traffic on the lumber-ports and lighthouse maps.</li>')
    A('</ul>')

    # ---- limits ----
    A('<h2>What this page does not claim</h2>')
    A('<ul>')
    A('<li>It is a list of what the site draws on, not a bibliography of the field. Works read and '
      'not used are not here.</li>')
    A('<li>Grouped entries stand for families of citation. The exact citation for any single '
      'feature is in that feature&#8217;s popup and in the dataset, which is the authority.</li>')
    A('<li>Full bibliographic form is given where it is established in this site&#8217;s own '
      'audited apparatus or complete in the data. Where the data cites a work in short form, the '
      'short form is what appears here rather than an expansion that was never checked.</li>')
    A('<li>Coverage is uneven by design and by accident. Some maps rest on a long documented '
      'record; others rest on a thin one, and the thin ones say so on the map.</li>')
    A('</ul>')
    A('<p>Corrections are welcome and are logged on the <a href="../errata.html">errata page</a>.</p>')

    A('</main>\n</body>\n</html>')
    return "\n".join(P)


INDEX = ROOT / "index.html"
BEGIN = "<!-- SOURCES-SUMMARY:BEGIN generated by data-src/sources/build_sources.py -->"
END = "<!-- SOURCES-SUMMARY:END -->"


def index_summary(sets, w2m, m2w):
    """The short bibliography on the home page, generated so it cannot drift."""
    byk = {w["key"]: w for w in W}
    reach = collections.Counter()
    for k, maps in w2m.items():
        reach[k] = len(maps)
    lines = []
    A = lines.append
    A(BEGIN)
    A('      <p>The maps draw on roughly sixty distinct bodies of source material. What follows is '
      'the short form; the <a href="maps/sources.html"><strong>full source apparatus</strong></a> '
      'lists every one of them and says which map uses which, and each pin carries its own '
      'citation.</p>')
    for cat, heading, _ in CATS:
        items = [w for w in W if w["cat"] == cat and w2m.get(w["key"])]
        if not items:
            continue
        items.sort(key=lambda w: -reach[w["key"]])
        names = [SHORT[w["key"]] for w in items[:7] if w["key"] in SHORT]
        more = len(items) - len(names)
        label = heading.replace(" and ", " &amp; ")
        txt = " &#183; ".join(names)
        if more > 0:
            txt += f" &#183; and {more} more"
        A(f'      <p><strong>{label}.</strong> {txt}.</p>')
    A('      <p class="small"><a href="maps/sources.html">Sources &amp; Method &#8594;</a> &#183; '
      'per-map apparatus for <a href="maps/lumber-ports-sources.html">Lumber Ports</a> and '
      '<a href="maps/lighthouses-sources.html">Lighthouses</a>.</p>')
    A("    " + END)
    return "\n".join(lines)


def patch_index(summary):
    s = INDEX.read_text()
    if BEGIN in s and END in s:
        s = re.sub(re.escape(BEGIN) + r".*?" + re.escape(END), summary, s, flags=re.S)
    else:
        m = re.search(r"(<h2>Sources</h2>\s*<div class=\"prose\">)(.*?)(</div>)", s, re.S)
        if not m:
            print("  ! could not find the Sources block on index.html - left alone")
            return False
        s = s[:m.end(1)] + "\n      " + summary + "\n    " + s[m.start(3):]
    # nav link
    if 'href="maps/sources.html">Sources</a>' not in s:
        s = s.replace('<a href="#data">Data</a>',
                      '<a href="maps/sources.html">Sources</a>\n    <a href="#data">Data</a>', 1)
    INDEX.write_text(s)
    return True


# The 19 maps on the home page, by the card's data-id, with the data files each page draws.
# Overlays a page borrows from another map are not counted to it. Languages draws the same
# file as Native California, so the summary counts each data file once.
HOME_MAPS = [
    ("presidial-system", "maps/presidial-system.html", "The Presidial System", ["presidial-system"]),
    ("bay-coastal-defense", "maps/bay-coastal-defense.html", "Coastal Defense of San Francisco Bay", ["bay-coastal-defense"]),
    ("california-fortifications", "maps/california-fortifications.html", "Fortified Places of California", ["california-fortifications"]),
    ("population-californias", "maps/population-californias.html", "Population of the Californias", ["population-californias"]),
    ("secularization-missions", "maps/secularization-missions.html", "The Secularization of the Missions", ["secularization-missions"]),
    ("missionization", "maps/missionization.html", "Missionization \u00b7 the Establishment System", ["missionization-establishments", "missionization-extras"]),
    ("military-engagements", "maps/military-engagements.html", "Military Engagements", ["military-engagements"]),
    ("borderlands-frontier", "maps/borderlands-frontier.html", "The Bay Area Imperial Frontier", ["borderlands-frontier"]),
    ("bodega-ross-corridor", "maps/bodega-ross-corridor.html", "The Bodega\u2013Ross Corridor", ["bodega-ross-corridor"]),
    ("possession-acts", "maps/possession-acts.html", "Acts of Possession on the Pacific Coast", ["possession-acts"]),
    ("ranchos", "maps/ranchos.html", "Ranchos of Mexican California", ["ranchos"]),
    ("ranchos-by-era", "maps/ranchos-by-era.html", "Ranchos by Era", ["ranchos-by-era"]),
    ("moraga-expeditions", "maps/moraga-expeditions.html", "Gabriel Moraga's Expeditions", ["moraga-expeditions"]),
    ("zalvidea-moraga-1806", "maps/zalvidea-moraga-1806.html", "The 1806 Interior Expeditions", ["zalvidea-moraga-1806"]),
    ("sf-bay-expeditions", "maps/sf-bay-expeditions.html", "San Francisco Bay Expeditions", ["sf-bay-expeditions"]),
    ("native-california", "maps/native-california.html", "Native California", ["native-california"]),
    ("languages", "maps/languages.html", "Languages & Native California", ["native-california"]),
    ("lighthouses", "maps/lighthouses.html", "Lighthouses of California", ["lighthouses"]),
    ("lumber-ports", "maps/lumber-ports.html", "Lumber Ports of the California Coast", ["lumber-ports"]),
]
JSON_OUT = ROOT / "data-src" / "sources" / "apparatus.json"
EXCL_OUT = ROOT / "data-src" / "sources" / "excluded-pieces.json"


def home_card_ids():
    """The data-ids of the home page's map cards, or None if the page has none."""
    if not INDEX.exists():
        return None
    ids = re.findall(r'class="card-hit" href="[^"]+" data-id="([^"]+)"', INDEX.read_text())
    return ids or None


def emit_json(sets, w2m, m2w, unmatched, total):
    """Write apparatus.json and excluded-pieces.json. Real characters, not entities."""
    import datetime
    U = html.unescape
    ds2maps = collections.defaultdict(list)
    for mid, _, _, dss in HOME_MAPS:
        for ds in dss:
            ds2maps[ds].append(mid)
    catrank = {c: i for i, (c, _, _) in enumerate(CATS)}
    byk = {w["key"]: w for w in W}
    maps = []
    for mid, href, title, dss in HOME_MAPS:
        missing = [ds for ds in dss if ds not in sets]
        g = lambda k: sum(sets[ds][k] for ds in dss if ds in sets)
        row = dict(id=mid, title=title, href=href, datasets=[ds + ".json" for ds in dss],
                   features=g("n"), routes=g("routes"),
                   cited=g("cited") + g("r_cited"), quoted=g("quoted") + g("r_quoted"),
                   quotations=g("quotes"))
        cnt = collections.Counter()
        for ds in dss:
            cnt.update(m2w.get(ds, {}))
        top = sorted([kv for kv in cnt.items() if kv[1] > 0], key=lambda kv: -kv[1])[:6]
        ranked = sorted(top, key=lambda kv: (catrank.get(byk[kv[0]]["cat"], 9), -kv[1]))
        row["principal"] = [k for k, _ in ranked[:6]]
        if missing:
            row["reason"] = "data file not found: " + ", ".join(missing)
        maps.append(row)
    uniq = sorted({ds for _, _, _, dss in HOME_MAPS for ds in dss if ds in sets})
    def first_href(*xs):
        for x in xs:
            m = re.search(r"href=['\"](https?://[^'\"]+)", x or "")
            if m:
                return m.group(1)
        return None
    works = []
    for w in W:
        used = sorted(w2m.get(w["key"], ()))
        if not used:
            continue
        works.append(dict(id=w["key"], category=w["cat"], html=U(w["title"]),
                          url=first_href(w["title"], w.get("note")), note_html=U(w.get("note") or "") or None,
                          short_html=U(SHORT[w["key"]]),
                          used_by=sorted({m for ds in used for m in ds2maps.get(ds, [])}),
                          used_by_datasets=used))
    unm_rows = []
    for a, n in unmatched.most_common():
        dss = sorted(ds for ds, i in sets.items() if a in i["atoms"])
        unm_rows.append(dict(text=a, count=n, maps=sorted({m for ds in dss for m in ds2maps.get(ds, [])}), datasets=dss))
    matched = total - sum(unmatched.values())
    pt = sum(sum(sets[ds]["atoms"].values()) for ds in uniq)
    pm = pt - sum(n for ds in uniq for a, n in sets[ds]["atoms"].items() if a in unmatched)
    out = dict(
        generated=datetime.date.today().isoformat(),
        summary=dict(maps=len(HOME_MAPS),
                     features=sum(sets[ds]["n"] for ds in uniq),
                     routes=sum(sets[ds]["routes"] for ds in uniq),
                     cited=sum(sets[ds]["cited"] + sets[ds]["r_cited"] for ds in uniq),
                     quoted=sum(sets[ds]["quoted"] + sets[ds]["r_quoted"] for ds in uniq),
                     quotations=sum(sets[ds]["quotes"] for ds in uniq),
                     features_cited=sum(sets[ds]["cited"] for ds in uniq),
                     features_quoted=sum(sets[ds]["quoted"] for ds in uniq),
                     definition=("Features are the records in the features list of a map's data file "
                                 "(pins, areas and lines); routes are the records in its routes list "
                                 "(expedition and transport lines; their stops are not counted). Cited "
                                 "and quoted count features and routes together: cited = a feature with "
                                 "at least one entry in its sources list, or a route with a sources list "
                                 "or its own citation field ({CIT_ONLY} routes are cited only that way); quoted = it (or, for a route, one of its "
                                 "stops) carries a quotation from a source. Quotations = the number of "
                                 "quoted passages, which is not the number of records: one lighthouse "
                                 "can carry a dozen. Each data file is counted once, though Languages and Native "
                                 "California share one. features_cited and features_quoted count features "
                                 "alone; they are the figures in the summary sentence on the Sources and method page (/sources.html).").replace(
                                     "{CIT_ONLY}", str(sum(sets[ds]["r_cit_only"] for ds in uniq)))),
        maps=maps,
        other_datasets=sorted(ds for ds in sets if ds not in ds2maps),
        categories=[dict(id=c, label=U(lbl), note_html=U(blurb)) for c, lbl, blurb in CATS],
        works=works,
        match=dict(matched=pm, total=pt, pct=round(100.0 * pm / pt, 1) if pt else 0,
                   scope="the 19 published maps, each data file counted once (the gate is on this figure)",
                   all_datasets=dict(matched=matched, total=total, pct=round(100.0 * matched / total, 1) if total else 0,
                                     note="includes the rancho comparison copies, which repeat the published rancho citations"),
                   rule=("Each feature citation is split into the works it names. A segment that is positively "
                         "identified as a description of, or gloss on, a document cited beside an archival "
                         "reference is counted with that citation, never one that reads as a work in its own "
                         "right; method notes are not counted as citations. Both lists are in "
                         "excluded-pieces.json.")),
        unmatched=unm_rows,
    )
    JSON_OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    ex = {"notes": collections.Counter(), "glosses": collections.Counter()}
    exd = collections.defaultdict(set)
    for ds, i in sets.items():
        for (kind, text), n in i["excluded"].items():
            key = "notes" if kind == "note" else "glosses"
            ex[key][text] += n; exd[(key, text)].add(ds)
    EXCL_OUT.write_text(json.dumps({
        "rule": out["match"]["rule"],
        "notes": [dict(text=t, count=n, datasets=sorted(exd[("notes", t)])) for t, n in ex["notes"].most_common()],
        "glosses": [dict(text=t, count=n, datasets=sorted(exd[("glosses", t)])) for t, n in ex["glosses"].most_common()],
    }, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return out


def main():
    sets = collect()
    w2m, m2w, unmatched = match_works(sets)
    total = sum(sum(i["atoms"].values()) for i in sets.values())
    unm = sum(unmatched.values())
    matched_pct = 100.0 * (total - unm) / total if total else 0

    html_out = build(sets, w2m, m2w, unmatched, total)

    print(f"datasets          : {len(sets)}")
    print(f"citation atoms    : {total:,}")
    print(f"matched to a work : {total-unm:,}  ({matched_pct:.1f}%)")
    print(f"works cited       : {len(w2m)} of {len(W)} in the table")

    # ---- gates ----
    fail = []
    pub = sorted({ds for _, _, _, dss in HOME_MAPS for ds in dss if ds in sets})
    ptot = sum(sum(sets[ds]["atoms"].values()) for ds in pub)
    punm = sum(n for ds in pub for a, n in sets[ds]["atoms"].items() if a in unmatched)
    pub_pct = 100.0 * (ptot - punm) / ptot if ptot else 0
    print(f"published maps    : {ptot-punm:,} of {ptot:,} matched ({pub_pct:.1f}%), each data file once")
    # the gate is on the published maps: the comparison copies repeat the rancho citations
    # bar lowered from 90% to 85% by Aodhan, 2026-12-25, to publish the honest figure (88.8% that day)
    if pub_pct < 85:
        fail.append(f"only {pub_pct:.1f}% of the published maps' citation atoms matched a work (want >=85%)")
    orphan = [w['key'] for w in W if not w2m.get(w['key'])]
    if orphan:
        fail.append("works in the table that nothing actually cites: " + ", ".join(orphan))
    noshort = [w["key"] for w in W if w["key"] not in SHORT]
    if noshort:
        fail.append("works with no SHORT form for the home page: " + ", ".join(noshort))
    cards = home_card_ids()
    if cards is not None and cards != [m for m, _, _, _ in HOME_MAPS]:
        fail.append("HOME_MAPS does not match the home page's map cards: " + ", ".join(
            sorted(set(cards) ^ {m for m, _, _, _ in HOME_MAPS})) if set(cards) != {m for m, _, _, _ in HOME_MAPS} else "HOME_MAPS order differs from the cards")
    nomap = [m for m in sets if not m2w.get(m)]
    if nomap:
        fail.append("datasets whose citations matched nothing: " + ", ".join(nomap))

    print("\ntop unmatched citation fragments:")
    for a, n in unmatched.most_common(12):
        print(f"  {n:5d}  {a[:110]}")

    if fail:
        print("\nGATE FAILED:")
        for f in fail:
            print("  -", f)
        sys.exit(1)

    # maps/sources.html is a forwarding page since 2026-12-25; html_out is not written.
    print(f"\nbuilt the old page in memory ({len(html_out):,} bytes), not written")
    out = emit_json(sets, w2m, m2w, unmatched, total)
    print(f"wrote {JSON_OUT.relative_to(ROOT)}  ({len(out['maps'])} maps, {len(out['works'])} works)")
    print(f"wrote {EXCL_OUT.relative_to(ROOT)}")
    # The home page is generated by the site's page build (2026-12-23); this script no longer
    # writes index.html. patch_index() and index_summary() are kept for reference only.


if __name__ == "__main__":
    main()
