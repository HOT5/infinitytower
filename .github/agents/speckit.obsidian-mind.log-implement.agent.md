---
description: Mark the current feature shipped in the obsidian-mind vault and append a memory entry
---


<!-- Extension: obsidian-mind -->
<!-- Config: .specify/extensions/obsidian-mind/ -->
# Log Implementation to Obsidian Mind

Record that the active Spec Kit feature has been **implemented / shipped** into the bundled obsidian-mind vault.

## Behavior

The script reads the extension config at
`.specify/extensions/obsidian-mind/obsidian-mind-config.yml`, then:

- Upserts a **Shipped** entry in the feature work note's managed `SDD Lifecycle` block and flips its frontmatter `status` to `shipped`.
- Links the feature under `## Recently Completed` in `work/Index.md`.
- Appends a dated bullet to `brain/Memories.md` under `## Recent Context`.

The feature slug is auto-detected from the most recently modified `specs/<feature>/spec.md`. Re-running is idempotent.

## Execution

- **PowerShell**: `.specify/extensions/obsidian-mind/scripts/powershell/update-vault.ps1 -Event implement`
- **Bash**: `.specify/extensions/obsidian-mind/scripts/bash/update-vault.sh --event implement`

Requires Node.js (>= 22.6) on PATH. If Node is unavailable the command reports nothing to do and exits successfully.
