# Self-hosted hand-drawn font

This folder holds the **self-hosted** hand-drawn typeface for the Whiteboard UI Theme
(feature `002-whiteboard-ui-theme`). It is loaded offline via `@font-face` in
`src/ui/styles.css` — no CDN, no network request, no tracking (Constitution Principle VII).

> **Status**: `excalifont.woff2` (52 KB, `wOF2`) is present and loading. ✅
> Still to vendor: the SIL OFL license text as `OFL.txt` alongside this README before shipping.

## Drop-in instructions

1. Download **Excalifont** (the open-source, OFL-licensed successor to Excalidraw's
   "Virgil") as a `woff2`.
2. Save it here as exactly:

   ```text
   public/fonts/excalifont.woff2
   ```

3. Vite serves `public/` at the web root, so the CSS reference `url("/fonts/excalifont.woff2")`
   resolves with no further config.
4. Keep the font's `OFL.txt` / license file alongside this README when you add the binary.

## Graceful fallback (works without the binary)

`@font-face` uses `font-display: swap` and the CSS `--ink-font` stack ends in readable
handwriting/system fallbacks:

```text
"Excalifont", "Virgil", "Segoe Print", "Comic Sans MS", "Comic Neue", ui-rounded, system-ui, sans-serif
```

If `excalifont.woff2` is absent (or fails to load), the UI **degrades gracefully** to a
system handwriting font with no layout break (FR-007). Add the binary to get the exact
Excalifont look.

## License

Excalifont is distributed under the SIL Open Font License (OFL). Confirm and vendor the
license text with the font before shipping.
