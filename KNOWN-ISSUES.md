# Known issues

*Atlas of Alta California. Written for the first Zenodo release; last updated 2026-12-25. This file lists what is known to be unresolved or unchecked in the data at the release. Corrections made after the release are logged on the Corrections page (corrections.html).*

## 1. The Ranchos map (maps/ranchos.html)

The Ranchos map and Ranchos by Era show the land grants on different boundary bases: 401 records on the Ranchos map, 533 on Ranchos by Era (528 with a boundary). Ranchos by Era follows the Ranchos of California register v1.1.0 (ranchos.archivesofcalifornia.com) field by field, except La Zaca and Azusa (see 2). The Ranchos map was brought into line with the register's corrections for this release, except for the items below.

### 1a. Grants where the two maps date a different instrument

Several grants had more than one instrument: a concession and a later title, or a grant and a regrant. On these the Ranchos map and the register date different instruments, so the two maps show different years and bands. Which instrument the Ranchos map should follow is open.

| Grant | Land case | Ranchos map | Register (and Ranchos by Era) |
|---|---|---|---|
| Las Pulgas | ND 054 | 1795 (Spanish) | 1835 (interim) |
| Las Bolsas | SD 208 | 1834 (Figueroa) | 1784 (Spanish) |
| Los Alamitos | SD 290 | 1834 (Figueroa) | 1784 (Spanish) |
| Los Molinos | ND 227 | 1833 (Figueroa) | 1836 (interim) |
| Los Palos Verdes | SD 093 | 1827 (Echeandía) | 1846 (Pico) |
| San Antonio (Lugo) | SD 009 | 1810 (Spanish) | 1838 (Alvarado) |
| San Pablo | ND 320 | 1823 (Argüello) | 1834 (Figueroa) |
| San Pascual | SD 173 | 1834 (Figueroa) | 1843 (Micheltorena) |
| Zayante (Zayanta) | ND 342 in the register; none on the map | 1833 (Figueroa), to Joaquín Buelna | 1841 (Alvarado), to Joseph L. Majors |

Sausal Redondo and Buena Vista (SD 204) are dated by an earlier instrument in the same way; Buena Vista's earlier date, 1795, is not in the register or in Bowman's index. San Joaquín (SD 185) gives the year of the 1842 augmentation where the register gives the 1837 grant; the band is the same. The ex-mission lands (Soledad, San Fernando, San Buenaventura, La Purísima) are coloured for Pico on this map, where the register files them as mission lands.

### 1b. Differences not yet settled

Most of these would be settled by a reading of the land case file:

- **Dates:** La Puente (SD 127: map 1842, register 1845; the summary itself cites Hoffman's 1845); Sotoyome (dated 1844, summary 1841); Cañada de los Pinos (map 1843, Bowman 1844); Bolsa del Potrero y Moro Cojo (map 1844, register 1822); Soquel, the record with no land case (its boundary, about 34,000 acres, fits the Shoquel Augmentation, ND 343, 32,702 acres; it is dated 1833); Los Álamos y Agua Caliente (map 1843 to Pedro Carrillo, register 1846 to López et al.); La Zaca (both maps give Antonio; the register names the claimant, see 2).
- **Grantees:** Tequepis, Tzabaco, Pogolimi (Antonia or Antonio Cazares), San Felipe y las Ánimas, San Bernardino, Aguas Frías (Salvador Osio, as on this map, or "Oslo", as in the register and on Ranchos by Era); co-grantees left out or added on Cañada de Capay, Pauba, Lompoc, Moquelumnes, Positas y la Calera, Asunción, Paicines, Corral de Tierra (SD 359, Monterey).
- **Counties and dockets:** Cholame, Mallacomes (Napa or Sonoma; ND 375 or ND 161), Suey, Ciénega del Gabilán, New Helvetia, Panoche Grande.
- **San José:** the map's two San José records are both filed under SD 122 and dated 1837; the register's SD 122 and SD 128 both give 1840. Which record is which grant is open, so neither was changed.
- **Weak matches:** Otay, Refugio (Santa Cruz), San Luis Gonzaga, Misión Vieja, the tract near Santa Clara, Las Salinas.
- **Unsourced captions:** 24 summaries on this map (among them Punta de los Reyes, Petaluma, Nicasio and Simi) are descriptive captions with no source behind their wording.

## 2. Ranchos by Era (maps/ranchos-by-era.html)

- La Zaca (SD 241): the map gives the grantee as Antonio, following Hoffman and Bowman (the Ranchos map also gives Antonio); the register names the claimant. The popup says so.
- Azusa (Dalton) (SD 121): dated 1837, the first of the three instruments Hoffman prints (15 April 1837, 14 March 1840, 8 November 1841); the register dates it by the last, 1841, as does the Ranchos map. The popup explains the choice.
- Carneros (ND 365): the boundary drawn is the Rincón de los Carneros tract patented to Julius Martin; the record is Edward Wilson's 335-acre part. The popup says so.
- The `image` field of four of the six grants whose boundaries were exchanged on 2026-12-21 (SD 247, ND 206, SD 185, SD 122) shows another grant's diseño. The field is not shown on the map. It is in the GeoJSON download, and the same image is offered as the grant's diseño on the rancho index (ranchos-index.html).
- Size ranking: Nicasio is ranked 85th on one of its five drawn pieces, by that part's 30,848 acres, not by the whole grant (its four patented parts total 56,619 acres). Los Prietos y Najalayegua (48,729 acres) and San Lorenzo (Randall) (SD 253, 22,264 acres) carry acreages but no size rank.

## 3. Points to check at the manuscript

- Presidio of Santa Bárbara (Presidial System), the 1797 row: "57 soldiers" is cited to "C-A 8 Doc 292; C-A 54 Docs 12, II-21" (II-21 appears to be a number in the unpublished presidio register, not a catalogue document). The corrected record C-A 8 Doc 292 does not give the figure, and C-A 54 Doc 12 gives 54.
- Rows on the Presidial System and Missionization that cite the presidio garrison and artillery register rest on an unpublished compilation. Their C-A document numbers are not yet resolved, and they carry no link.
- Mission San Francisco Solano (Secularization of the Missions): the account of the friar's complaint rests on the catalogue abstract of C-A 53 Doc 150, not on a reading of the leaf.
- Fages's battle of 20 October (Military Engagements): the citation's Savage page 164 matches neither stamp on its two leaves (166, 167).
- The Río Colorado engagement (Military Engagements, register no. 119): the map pins scan n440; the catalogue gives n439 to n441.
- Chernykh ranch: Bodega-Ross dates it about 1833 and Missionization "est. 1836". The superseded Missions dataset (data/missions-establishments.json, whose page forwards to Missionization) keeps the ranch's earlier point.

## 4. Upstream: the Archives of California catalogue

The maps follow the published C-A errata. Some corrections are not yet written back into the catalogue records, so a record's own fields can still show the old reading: for example C-A 8 Doc 292 (its date field reads 1797-05-31; the record is the war assessment of 10 April 1797), C-A 10 Doc 233 (57 and 57 for 59 and 59), and C-A 50 Doc 471 (343 mares; the leaf reads 342). The erratum filed under C-A 12 Doc 404 belongs to the record now numbered C-A 12 Doc 410. The note on erratum ca55-d124-n66 still repeats a six-month figure that a later erratum (ca54-d161-n261) corrected to two months.

## 5. Sources

Of the 5,370 citation pieces on the 19 published maps (each data file counted once), 4,770 (88.8%) are tied to an entry in the works table on the Sources and method page (sources.html). The other 600 are in the data as written but are not tied to a listed work; they are listed under `unmatched` in data-src/sources/apparatus.json.

## 6. The data check at release

A data check run on the release data (a separate script, not in this repository; it also runs the repository's scripts/check_counts.py and scripts/qa_check.py) finds no errors at its highest level. Its remaining warnings are these:

| What the check flags | Count | Status |
|---|---|---|
| A date with no machine-readable date but a stated confidence ("month"; "exact" on the labels "context" and "capital", and on Sonoma's "1823 Aug 25") | 18 | Deliberate: these features have no ISO date so that the year filter always shows them. |
| A citation of a C-A record that carries a published erratum | 49 | All 31 record and erratum pairs were compared with the map text for this release; the text agrees with each erratum. |
| First person ("our") in public text | 6 | The documents' voice: one inside a quoted translation (La Pérouse); five in the English gloss that follows a quoted Spanish passage. |
| Em dashes outside quotations | 21 | All on the comparison copy maps/ranchos-experimental-nahc.html (see 7). |
| A build script caps a text field | 5 | In the Lumber Ports builder, which is archival and no longer run. |
| A data file has no map id | 2 | The two comparison copies (see 7). |
| A derived page is older than the data | 2 | The Sources data was rebuilt on the release data and is unchanged. The other flag watches errata.html, now a forwarding page; the release's corrections are logged on corrections.html. |
| A citation names a C-A record not in the catalogue | 1 | Cochrane's raid (Military Engagements): the note names an old document number on purpose and gives the current one. |
| One place at two points on two maps | 1 | Chernykh ranch on the superseded Missions dataset (see 3). |

## 7. Comparison pages

maps/ranchos-experimental.html and maps/ranchos-experimental-nahc.html are working comparison copies of the rancho maps, kept public but not among the 19 published maps. Their titles and abstracts are not maintained (for example "510 grants" and "Version B (NAHC base)"). ranchos-portal-preview.html is an old preview of the ranchos site and embeds an old copy of its data.
