# Forest and Workshop action review

**Full audit verdict · Incomplete.** Persona: a first-time phone player who knows tap controls, has a few minutes to make a first pickaxe, and has yet to learn which ores share an output. A returning player repeating the same action is the secondary lens.

[Open the offline comparison](workshop-actions.html) · [See the six-view overview](workshop-actions-overview.png) · [Edit the six Pixelorama frames](workshop-actions.pxo)

## Published walkthrough

December 27, 2026. Isolated Playwright 1.66.1 contexts in Edge 159.0.4402.78, at 390 × 844 with touch emulation and 1440 × 900 with a mouse. Both began with empty saves at the [published game](https://hot5.github.io/infinitytower/), which served `index-BHMm6KRB.js`. Repository reference was `origin/main` at `d14fea30`. The two supplied phone screenshots were reviewed alongside fresh captures.

| Surface | Real inputs and observed results on both viewports |
| --- | --- |
| Forest | Cut wood moved Wood from 0 to 1. Dig clay announced “Dug 1 clay.” Pressing the locked bucket announced “Alloy bronze to unlock this.” The canvas illustrates activity, while the actual actions are buttons. |
| Workshop | The Workshop tab opened on the smelting rows. Pressing Copper's blocked Smelt announced “Need 1 Copper.” The Flint craft initially showed missing materials. Returning through Forest, cutting one more wood and gathering five flint gave 2 wood and 5 flint. Returning through Workshop and pressing Craft consumed both stacks and announced “Flint pickaxe crafted.” |
| Diagnostics | Edge reported a console resource error for the 404 at `https://hot5.github.io/vite.svg`. No separate warning, uncaught page exception, or 5xx was observed in the scoped walkthrough. |

At 390px, the Forest button widths were about 105px for Cut wood and 328px for Gather flint. The bucket used the compact primary treatment and a two-line button. The Forest canvas began below the first screen at about y=1,176. On Workshop entry, the first Smelt button began at about y=465 and the first Craft button at y=1,960. At desktop those Workshop positions were approximately y=369 and y=1,147. The nine ore rows and the three legacy station readouts compete with the player's first craft. Three adjacent ore rows repeat the Copper ingot result.

Positions were measured in CSS pixels during the walkthrough and can shift with quest feedback and browser scroll restoration. The screenshots `live-{390,1440}-{forest,workshop}.png`, interaction log `live.log`, and blocked-action replay `locks.cjs` are in the local `%TEMP%/workshop146` evidence folder. A successful live smelt, bronze unlock, physical-device run, whole-app interaction manifest, stress matrix, automated accessibility and performance gates remain outside the verified walkthrough.

Implementation references are the [Forest and Workshop rows](../src/ui/screens/SteamMvpScreen.tsx#L846), [Forest canvas](../src/ui/components/ForestScene.tsx#L278), [vein recipes and tool prerequisites](../src/content/veins.ts#L159), and [Steam gather quantities and water requirement](../src/content/steam.ts#L98). The demo uses all three real Copper ingot paths, one representative Iron ingot path, all three pickaxes, and the six observed Forest actions. Stock is seeded consistently across comparisons and resets on reload. Tool crafting spends real listed materials. Water demonstrates the bronze lock in this two-worksite slice.

## Three layouts

| Layout | First visit on a phone | Repeated actions |
| --- | --- | --- |
| Compact action list | Crafting opens directly on pickaxes. Every cost, result and blocker is visible next to its action. The layout gives Copper, Chalcopyrite and Malachite a row each, so the list grows with recipe count. | One tap for each visible recipe or Forest activity. Switching between different inputs needs no selection step. |
| Output catalog | Choose the desired thing first. Copper ingot appears once and exposes three ore options with stock and need. The contextual action sits below the options, which can require a scroll in Forest on a short phone. | Repeat one chosen recipe with one tap once it is selected. Switching ore or Forest resource adds a selection tap. |
| Focused workspace | Choose an item from the rail or select the Forest bucket on the art. The phone shows a dedicated detail view with a back control. Desktop shows chooser and detail together. | The same recipe keeps its action in one place. Switching items adds one rail tap on desktop or a back-and-select trip on phone. |

**Recommend the compact action list as the default.** Making Crafting the initial Workshop subtab removes the observed nine-row detour to the first pickaxe. The inline Forest actions also preserve the one-tap loop. The catalog is the strongest option when choosing between alternate ores for one ingot is the main task.

## Prototype verification

- Offline Edge at 320px, 390px and 1440px. Verified no horizontal overflow, visible controls at least 44px tall, switching all three layouts, Forest gathering, successful Flint craft, unavailable Malachite, successful Copper and Chalcopyrite smelts, stock depletion, the bucket hotspot and the mobile recipe back control.
- Verified keyboard action activation and focus retention, arrow/Home/End category navigation, selected and remembered ore state after leaving and returning to Smelting, and shared Copper ingot stock progressing from 4 to 7 across the three layouts. A temporary third category with a longer label wrapped at 320px with no layout edit. The demo issued no external requests, console warnings or errors in these runs.
- The [native project](workshop-actions.pxo) contains six tagged 390 × 1040 frames covering both worksites for each layout. Seven editable raster layers separate backgrounds, panels, art, control frames, icons, and two sets of labels. Labels can be edited as pixels. Forest uses the repository's [riverbank opening art](forest-riverbank.pxo). The workspace frames show the selected detail state.
- Opened, saved, reopened and exported each frame in installed Pixelorama 1.2.5. Exports matched the staged layer composites pixel for pixel. Mean channel difference from Edge references was under 1 level out of 255 per frame, concentrated on glyph antialiasing.
