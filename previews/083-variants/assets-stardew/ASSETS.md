# 083 Variant C — asset ledger (Stardew-style cozy farm set)

Downloaded and verified with a real browser (Playwright driving Chromium, **not** curl),
2026-12-24. No Playwright MCP browser tools were exposed in this session, so the installed
`playwright` npm package drove Chromium directly. No file is listed here unless the browser
downloaded it.

## Source

| | |
|---|---|
| Pack name | **cozy asset pack 1.0** |
| Author | **Ishtar Pixels** (IshtartPixels on OpenGameArt, @IshtarPixels on Twitter) |
| Source page | https://opengameart.org/content/cozy-asset-pack-10 |
| File downloaded | `ishtar_pixels_cozy_pack_1.0.zip` |
| File URL | https://opengameart.org/sites/default/files/ishtar_pixels_cozy_pack_1.0.zip |
| HTTP status | 200 (page load and browser download-event click) |
| Archive size | **168,916 bytes** |
| Archive SHA-256 | `2f47f4ba0964cb8100d5c5ecd44c2b6433903fc73ee7beb24868bcdc060e3771` |
| Contents | 132 individual 16×16 tile slices (`tiles/Slice N.png`), `top-down-pack-2.png` (352×288 packed sheet), `preview.png` (1920×1080 montage), `Sprite-0004.gif`, `top-down-pack-2.aseprite` source, `License.txt` |

Only the tiles actually used by the Variant C preview were extracted into this directory,
renamed `slice-NNN.png` to match the pack's original `Slice N.png` numbering.

## License — exact text from the archive's `License.txt`

```
	cozy assets pack (1.0)

	Created/distributed by Ishtar Pixels 
	Creation date: 09-09-2023

	------------------------------

	License: (Creative Commons Zero, CC0)
	http://creativecommons.org/publicdomain/zero/1.0/

	This content is free to use in personal, educational and commercial projects.
	Support us by crediting Ishtar Pixels (this is not mandatory)

	------------------------------

	Follow on Twitter for updates:
	https://twitter.com/IshtarPixels
```

The OpenGameArt page lists the same license (**CC0**) and the same attribution notice
("Sprite created by …" wording is absent; the page's Copyright/Attribution Notice field
reads: free for personal and commercial use, credit appreciated but not required).

**Attribution requirement: none.** CC0 places the work in the public domain; crediting
Ishtar Pixels is appreciated but not mandatory. This is the cleanest license available for
a cozy top-down farm set — see "Why not the closer-looking packs" below.

## Used files — size and SHA-256

| File | Bytes | SHA-256 | Used for |
|---|---|---|---|
| `slice-023.png` | 99 | `77c4e23458525215d26b83b408abae53e0a371eef59809762bbb2d9abf53b663` | dirt path (pebble variant) |
| `slice-034.png` | 156 | `5cd14b9ad6d11ca33f9d2609ad74ea7586ecd8652664aabf7da09f3282bb7a3a` | base grass |
| `slice-035.png` | 183 | `f800c71d003b229274d3d2f8a31331cc763d5eebcf7b351c52200ea0c3b6e04c` | grass variant |
| `slice-040.png` | 99 | `36574580006ada32c56aeb5ed05457f232f8259a8f51013e078065a0a29cb476` | pond water |
| `slice-049.png` | 99 | `77c4e23458525215d26b83b408abae53e0a371eef59809762bbb2d9abf53b663` | dirt path / pond shore |
| `slice-063.png` | 232 | `d6be7f4cb8d1dca0254d44edd1556ef0795fea704fc07f1434e0536f8e98746e` | tilled soil patch |
| `slice-064.png` | 221 | `94ce7e4cb9587465fa62735c03f65b636a4f032aafef49ed24b9294fb393989d` | tilled soil patch |
| `slice-102.png` | 306 | `4c224695e149408242db1713808df73836b8a38caee5d0ff0924d9446138cd54` | crops (field) |
| `slice-103.png` | 269 | `379bf8470e2692ac625be20fdae31b8dc25a653d55b226c40291b61479dcbb46` | crops (field) |
| `slice-104.png` | 250 | `8f7e3c49e6f49132f563514fade2a634bf14cda52955953c8d2e61db63b2c55b` | crops (field) |
| `slice-107.png` | 343 | `5de6e39d99806f3cd52a98afeaaaf6babbddb94bccb200995dbcdf4cdf133874` | fence (horizontal run) |
| `slice-108.png` | 343 | `b580c0646935f24977703afc58c7d05676985981d3dcad3edd201c8179b9450d` | fence (vertical run) |
| `slice-111.png` | 266 | `0b690fdae36d6199ca72ed830081cb6c80dd7bbb07fbf7fe328b9369737dcd87` | fence (corner post) |
| `slice-116.png` | 1031 | `0c86ae8cb50dbba31b188de728bf5edea5649f90dcfcb63cc29577830acedf64` | tree (yellow round canopy) |
| `slice-117.png` | 1044 | `5f8fa883a022da46d9605a519b4941d7fe77178338975dab3333d924cc477d8e` | tree (autumn orange canopy) |
| `slice-118.png` | 779 | `a2bf73f7d27438e1dc9a414dd877d0678f57284259f6cdf7ca32f643a8d81365` | tree (small autumn) |
| `slice-119.png` | 776 | `e5dcaf678a23e9c5c8c43fa8129c1342f98dc61000d7d812064622fb5a931e1a` | tree (small green) |
| `slice-120.png` | 425 | `746ff1b020ec7d7819366e28fb4cdd95dc54f829ff8cb04931589eded6fe1c0a` | rock (brown) |
| `slice-121.png` | 401 | `a956920f9dc1e2283266d0eb598ad31a0400b512bdb04acb737ea336bc406776` | rock (brown) |
| `slice-122.png` | 434 | `6ad5ad6e184b1ac9415d3a889bcf414f0c975d89a9f2e0525186a668decfcbcc` | rock (teal) |
| `slice-123.png` | 411 | `92e4a3f59c0fe9f44c8e0c5afc86aa15f5787096c1534953bf2be4e26a015573` | rock (teal) |
| `slice-124.png` | 460 | `53b0f42412c4804476c45eedb8fc36a9a694f9f9d763cb08dc85cf01c96efe86` | rock (brown, third variant) |
| `slice-126.png` | 485 | `de273aa72d726be44a88370fce44a0d6eae686a20e0097d7c8d6f818b6b88179` | rock (teal, third variant) |
| `slice-128.png` | 3353 | `3f1f6f66d45030289d1221674f9355be9fca389d8c4f7273d433e1a86875301d` | house (80×96 sprite, 5×6 cells) |
| `slice-129.png` | 812 | `4d673a2f0268f746455da685106a5ee440954be6f8535588fad20191c753c215` | villager |
| `slice-130.png` | 1169 | `203f315bfc9ab6ae23d172853497a928a2b759bb653e2880f161deffa2ab2e06` | villager |
| `slice-131.png` | 1285 | `af7268ff2a02d2c892c93b00d8bc7dc46801d04fae8c263b0e68ede4a570b820` | villager |
| `slice-132.png` | 1272 | `802693a70d894cbd2ff2f62d2a32dc0665c8c3e5f60dd357fe6a520f84122eea` | villager |

`License.txt` (478 bytes, SHA-256 `7f6ecad2c64fd29c2fc7a8acd1b1400b27779b744e2dc8ef4d4c223ecd32f141`)
is copied verbatim from the archive.

## Still a placeholder

- **Campfire.** The pack ships no campfire sprite (its fire-adjacent props are dead branches
  and sticks, `Slice 114`/`Slice 115`). The campfire in the Variant C preview is therefore a
  drawn-in-code SVG overlay with a dashed "PLACEHOLDER campfire (no pack sprite)" label.
- The pack contains **one** house sprite (`Slice 128`); the preview places it once.

## Why not the closer-looking packs

Two itch.io packs look closer to Stardew Valley than this one, but their **free** tiers are
licensed non-commercial only, which is not "clearly licensed free for use":

- **Sprout Lands – Asset Pack** (Cup Nooble), https://cupnooble.itch.io/sprout-lands-asset-pack —
  free-version license: "This asset pack can be used in any **non-commercial** project… This asset
  pack **can't be used in any commercial project**, resold/redistributed, even if modified."
  Attribution: "Please Credit: Cup Nooble or use (this link)".
- **Cozy Lands – Pixel Art Asset Pack [16×16]** (Amo-QAQ), https://amo-qaq.itch.io/cozy-lands-tileset —
  free license: "Use this pack in any **non-commercial** project… The pack **may not be used in any
  commercial project**, and may not be resold or redistributed, even after modification."

Per the tie-break rule (cleanest license wins when style is comparable), the CC0 pack was chosen.
Its own `preview.png` montage confirms the cozy warm-palette farm/settlement look.

## Superseded: the discarded OpenGameArt single sprite

The previous Variant C basis — `assets-opengameart/puck-ovr.png`, a single 320×200 sprite from
https://opengameart.org/content/puck-overland (Mandi Paugh, GPL 2.0/3.0 + CC-BY 3.0/CC-BY-SA 3.0) —
was **not** a coherent settlement/farm set and has been deleted along with its ledger. It is not
used by any variant.