# Quickstart: Verify Scene Size Match (Feature 152)

Headless, DOM-only verification that the Mine and Workshop scenes render at the Forest frame's dimensions. NO screenshots, NO vision, NO pixel sampling (owner rule; FR-001).

## Prerequisites

- `npm install` already done (npm only — never pnpm).
- `playwright` ^1.61.1 is an existing devDependency; chromium is already installed in `%LOCALAPPDATA%/ms-playwright`. No new dependencies.
- The measurement script lives OUTSIDE the repo (Orca chat-scratch working directory), so the repo diff stays limited to `src/ui/styles.css`.

## Steps

1. **Targeted local gates** (tests are CI-only per owner policy):

   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```

2. **Serve detached on a non-5173 temp port** (owner rule; log to `%TEMP%\it-dev-155.log`, kill afterwards). PowerShell pattern:

   ```powershell
   $r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
     CommandLine = 'cmd /c npm run dev -- --port 5187 --strictPort > %TEMP%\it-dev-155.log 2>&1'
     CurrentDirectory = 'C:\Users\danii\orca\workspaces\infinitytower\capricorn'
   }
   # $r.ProcessId is the detached server PID; Stop-Process -Id $r.ProcessId after the run
   ```

   Wait until `%TEMP%\it-dev-155.log` shows the Vite ready line, then continue.

3. **Run the measurement script** (chat-scratch dir, e.g. `measure-152.mjs`) with `node`:
   - Launch headless chromium via the repo's installed `playwright`.
   - For each viewport: `1280×800` (wide), `400×800` (base), plus boundary widths `960`, `959`, `660`, `659` (height 800).
   - Per viewport, three passes (scenes only mount on their own tab):
     1. Click `#tab-forest`, wait one `requestAnimationFrame`, measure `.forest-frame` → target `W`, `H`.
     2. Click `#tab-mine`, measure `aside.summary .scene-surface` → compare |Δw|, |Δh| vs target.
     3. Click `#tab-workshop`, measure `aside.summary .scene-surface` → compare vs target.
   - Collect `console` events of type `error` and `pageerror` events across all passes.

4. **Kill the dev server** (Stop-Process on the captured PID).

## Expected outcomes

- Every Mine and Workshop measurement is within **2px** of the Forest frame's width and height at every viewport (exact parity expected: both derive from identical container metrics and the same `clamp(128px, 38vw, 230px)` height).
- Zero console errors, zero page errors.
- `npm run typecheck`, `lint`, `build` all green.
- `git diff` shows changes only in `src/ui/styles.css` (plus the committed plan artifacts); `package.json`/lockfiles unchanged.

## Measurement selectors (reference)

| Element | Selector | Source |
|---|---|---|
| Forest frame (target) | `.forest-frame` | `SteamMvpScreen.tsx:1559` |
| Mine scene | `aside.summary .scene-surface` on the Mine tab | `SteamMvpScreen.tsx:1810`, VeinField canvas 500×500 internal |
| Workshop scene | `aside.summary .scene-surface` on the Workshop tab | same wrapper, OutpostMap canvas 192×192 internal |

Internal canvas buffers (500, 192) are NOT rendered sizes — measure DOM rects only.