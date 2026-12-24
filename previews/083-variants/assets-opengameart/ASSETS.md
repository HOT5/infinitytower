# 083 Variant C — OpenGameArt assets ledger

Verified with a real browser (Playwright/Chromium, headless), 2026-12-24. No curl.
Playwright MCP tools were not exposed in this session, so the installed Playwright npm
package drove Chromium directly. No file is listed here unless the browser downloaded it.

| File | Source page | File URL | License shown on page | HTTP status | Size | Format | SHA-256 |
|---|---|---|---|---|---|---|---|
| `puck-ovr.png` | https://opengameart.org/content/puck-overland | https://opengameart.org/sites/default/files/puck-ovr.png | License(s) listed on the page: GPL 2.0, GPL 3.0, CC-BY 3.0, CC-BY-SA 3.0. Attribution instructions on the page: "You must include a link to http://opengameart.org in your credits along with the author's name." Author: Mandi Paugh (submitted by bart), 2009-03-28. | 200 (browser navigation and browser download-event click) | 7,929 bytes | PNG 320×200 | `2233aeed31ef5e0cd8f17843ef1d5ab7a0392d0ab0df8f182883dd1fb5ccaf2c` |

## Not verified — placeholders only

- Grass / path / tree / house tiles: no OpenGameArt pack was downloaded in the browser check.
  The search page (https://opengameart.org/art-search/grass%20top%20down) returned HTTP 200
  with mixed licenses (CC-BY 3.0, OGA-BY 3.0/4.0, CC-BY 4.0, GPL 2.0/3.0, CC0, CC-BY-SA 3.0/4.0),
  but no settlement tileset file was clicked or saved.
- Liberated Pixel Cup: https://www.liberatedpixelcup.net/ and https://liberatedpixelcup.org/
  both failed in the browser with `net::ERR_NAME_NOT_RESOLVED` (DNS failure). No LPC file obtained.
