# 083 Variant previews — industrial asset ledger (mine / power plant / lab)

Created 2026-12-24 after the owner's layout direction (smaller buildings; upper mine /
electricity / lab sectors, center rest zone, lower houses). The cozy pack already ledgered in
`../assets-stardew/ASSETS.md` was re-audited slice-by-slice (all 132 slices, pixel statistics):
it contains **one** building (house, `Slice 128`), 8 rock tiles (`Slice 120`–`127`), 4 trees,
crops, fences, 4 villagers, grass/dirt/water/soil — and **no mine entrance, no power plant,
no lab building, no tables**. Its OpenGameArt page describes it as "a cozy and warm colors
with cute little characters and tileset", 130+ tiles, farm/village scope only.

Therefore four additional OpenGameArt packs were searched (OpenGameArt art-search via
Playwright/Chromium) and their files downloaded with a real browser network request
(Playwright Chromium navigation / download event — **not** curl). Every file below was
actually downloaded and hashed; nothing is listed without a real download.

## Source packs

| Pack | Author | License | Page | Downloaded artifact | HTTP | Bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| Turn-Based Strategy Buildings Set | mauriku | CC-BY 3.0 (http://creativecommons.org/licenses/by/3.0/) | https://opengameart.org/content/turn-based-strategy-buildings-set | https://opengameart.org/sites/default/files/buildings_set_big.png | 200 | 77,882 | `68787fbc2ced5dab36c0859a77fd06a70c1aabbee14d828bdb36051fd7086208` |
| Industrial Mine Tileset | Spring Spring | CC0 (http://creativecommons.org/publicdomain/zero/1.0/) | https://opengameart.org/content/industrial-mine-tileset | https://opengameart.org/sites/default/files/mine_1.png | 200 | 9,742 | `94e4a39bef8faa7a266d77a18102069c5bd8f320d9eed05dfafe659b4b8b3ec1` |
| Laboratory tileset PixelArt 16px | marceles (folder author: LandOfPixels) | CC-BY 4.0 (https://creativecommons.org/licenses/by/4.0/) | https://opengameart.org/content/laboratory-tileset-pixelart-16px | https://opengameart.org/sites/default/files/tiles_laboratory_landofpixels_0.zip (browser download event) | 200 | 1,109,931 | `8ea9808136021c09f6c5a27b3aee8891c7c718a77dbf7c499e0fe517fee54796` |
| factory tileset | rubberduck (collaborator: Kenney) | CC0 (http://creativecommons.org/publicdomain/zero/1.0/) | https://opengameart.org/content/factory-tileset | https://opengameart.org/sites/default/files/factory_tileset.png | 200 | 55,178 | `66aadfa7f7e2d48a97e6b6aed84f2d2dcaf2ccd125eda6d5d775f514bbae5400` |

The Turn-Based Strategy Buildings Set page states the set consists of "Power Plant/Energy
Generator, Water Processing Plant, Cooling Tower, Energy Storage, Walls, Towers" as top-down
buildings — the only verified source found with an explicit top-down power-plant building.
The factory tileset sheet (`factory_tileset.png`, 832×512, 32×32 tiles) is interior factory
floors/machines/props; it was downloaded and verified but **no crop from it is used in the
preview scenes** — it is ledgered here as verified evidence only.

Sheet files cropped from (source hashes): `buildings_set_big.png`
`68787fbc…6208`; `mine_1.png` `94e4a39b…3ec1`; `tiles_laboratory_LandOfPixels/16px/tilesStuff.png`
(from the lab zip) `5ce47fd8afd8d03cb0b3d8d97fa0fd88cabc27bd3863eaa0411b8b5db2f1ec94`.

## Crops used by the previews

Crops are exact pixel boxes cut from the verified sheets above (connected-component /
inspected bounding boxes), re-encoded losslessly as RGBA PNG:

| File | Source sheet + bbox (x0,y0)-(x1,y1) | Size | Bytes | SHA-256 | Used for |
|---|---|---|---|---|---|
| `tbs-power-plant.png` | buildings_set_big.png (114,124)-(483,385) | 370×262 | 21,001 | `4f21113afb97c6b71b88cad0aaf1e0202ec6ec972e61de8170cdae2fc29dcc92` | electricity sector building |
| `tbs-cooling-tower.png` | buildings_set_big.png (509,124)-(666,271) | 158×148 | 11,071 | `29027a48a7bdb02420fec9c46f5c8223aaefc4466441aea18c13b414160f701c` | electricity sector prop |
| `mine-elevator.png` | mine_1.png (28,0)-(122,96) | 95×97 | 753 | `aab63daa11023a1c29aecca4f8e7b9d6176d897bd1066d0f3d2f472bd3cf355d` | mine sector machinery |
| `mine-grid.png` | mine_1.png (126,0)-(224,94) | 99×95 | 1,079 | `1f47400dbc4b45cb803074ca4875293ef44b5a4956bed93b2a0dcadfc2bab32a` | mine sector panel |
| `mine-hazard-a.png` | mine_1.png (352,122)-(382,168) | 31×47 | 286 | `1ffaa11198de0f50f886916e41d105129d8a96a051ff11f97e5f7fbd4c9a4b6f` | mine sector hazard prop |
| `mine-hazard-b.png` | mine_1.png (409,128)-(454,162) | 46×35 | 273 | `92897e5029cc1d6c3fe079e7fb6d7d9eae8ca27192cfce3382bdb373e8447dcb` | mine sector hazard prop |
| `mine-frame-red.png` | mine_1.png (140,203)-(211,275) | 72×73 | 319 | `5dbe9453d800c72a2d673fae22604add507393f6075c52d17aecbb822cda875f` | mine entrance frame |
| `lab-hazard-machine.png` | tilesStuff.png (432,48)-(537,111) | 106×64 | 1,137 | `6f60c1020c852e3476d1a7ee0fc05240bec3e826237333aef8fe0b0fb93e78c9` | lab sector equipment |
| `lab-vial-machine.png` | tilesStuff.png (432,147)-(523,241) | 92×95 | 1,240 | `af3033b543b738fedfad29ff6099ea9bf2021f8ea4c5c074560e386334dc6571` | lab sector equipment |
| `lab-console.png` | tilesStuff.png (417,177)-(462,207) | 46×31 | 337 | `238d865c20b4807da38549736dccb7680fcff0146e578546894d9fd0fcebbe59` | lab sector equipment |
| `lab-panel.png` | tilesStuff.png (240,40)-(367,63) | 128×24 | 947 | `82c8c5b194963bb12ac09fce0ae913255380eaef896daaaeda7078b0e40162b9` | lab sector equipment |

## License obligations for the implementation phase

- **CC0** (Industrial Mine Tileset, factory tileset, and the whole cozy pack): no
  attribution required; credit appreciated.
- **CC-BY 3.0** (Turn-Based Strategy Buildings Set, mauriku) and **CC-BY 4.0** (Laboratory
  tileset, marceles/LandOfPixels): if these crops ship in the game, the game MUST credit the
  authors and link the licenses (FR-010 ledger row per shipped asset). The preview scenes
  credit them in their captions.
- No asset in this directory may ship without an `ASSETS.md` row and, for CC-BY sources,
  in-game attribution.

## Still placeholders in the previews

- **Rest-zone tables/benches**: no verified pack (cozy or industrial) contains a table or
  bench sprite; the preview draws them as labelled SVG overlays.
- **Lab building exterior**: the lab pack is interior equipment only; the lab sector shows a
  labelled dashed placeholder shell plus the verified equipment crops around it.
  Post-approval search re-run 2026-12-24 (OpenGameArt via Playwright/Chromium, queries and
  rejected candidates recorded in `specs/083-village-settlement/spec.md`, "Owner approval and
  corrections"): three CC0 files browser-downloaded and hashed as evidence — Research Globe
  zip (`dfd55d0b…fdc57c`, isometric hi-res 3D render, style-clash), Warped Top-Down Tech Lab
  zip (`8f7c832e…fa5e3`, interior room tiles), Tech Lab Extension png (`6e93ec30…76b`,
  interior pieces). None is a pixel-art top-down building exterior; none adopted. The drawn
  placeholder stands per the owner's fallback rule.