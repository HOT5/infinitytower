---
description: Record the planning stage of the current feature into the obsidian-mind vault
---


<!-- Extension: obsidian-mind -->
<!-- Config: .specify/extensions/obsidian-mind/ -->
# Log Plan to Obsidian Mind

Record the **planning** stage of the active Spec Kit feature into the bundled obsidian-mind vault.

## Behavior

The script reads the extension config at
`.specify/extensions/obsidian-mind/obsidian-mind-config.yml` to discover the
`vault_root` and target paths, then:

- Creates or updates a per-feature work note at `work/active/<feature>.md` inside the vault (valid vault frontmatter plus an `[[Index]]` link).
- Upserts a **Planned** entry in the note's managed `SDD Lifecycle` block with today's date and the plan artifact path.
- Ensures the feature is linked under `## Active Projects` in `work/Index.md`.

The feature slug is auto-detected from the most recently modified `specs/<feature>/spec.md`. Re-running is idempotent.

## Execution

- **PowerShell**: `.specify/extensions/obsidian-mind/scripts/powershell/update-vault.ps1 -Event plan`
- **Bash**: `.specify/extensions/obsidian-mind/scripts/bash/update-vault.sh --event plan`

Requires Node.js (>= 22.6) on PATH. If Node is unavailable the command reports nothing to do and exits successfully.
