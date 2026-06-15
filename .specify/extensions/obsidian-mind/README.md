# Obsidian Mind Vault Extension

This extension wires the [**obsidian-mind**](https://github.com/breferrari/obsidian-mind) knowledge structure into the Spec Kit lifecycle. As you move a feature through `specify -> plan -> tasks -> implement`, it records the activity into the project's Obsidian vault so your knowledge base reflects what you actually shipped.

The live vault is the project's Obsidian folder at [`kb/click-kb`](../../../kb/click-kb) (configured via `vault_root`). It was scaffolded with the obsidian-mind `brain/` and `work/` structure. A pristine copy of the obsidian-mind template remains under [`vault/`](vault/) for reference.

## What it does

| Lifecycle hook | Command | Effect in the vault |
|----------------|---------|---------------------|
| `after_plan` | `speckit.obsidian-mind.log-plan` | Creates/updates `work/active/<feature>.md`, records a **Planned** entry, links the feature under `## Active Projects` in `work/Index.md`. |
| `after_implement` | `speckit.obsidian-mind.log-implement` | Records a **Shipped** entry, flips the work-note `status` to `shipped`, links the feature under `## Recently Completed`, and appends a dated bullet to `brain/Memories.md`. |

Each feature gets one work note containing a managed `SDD Lifecycle` block (delimited by `<!-- SPECKIT:SDD START/END -->`). The feature slug is auto-detected from the most recently modified `specs/<feature>/spec.md`; all writes are idempotent. Paths above are relative to `vault_root`.

## Layout

```
.specify/extensions/obsidian-mind/
  extension.yml                 # manifest + hook declarations
  obsidian-mind-config.yml      # vault_root + target paths
  commands/                     # command markdown (one per lifecycle stage)
  scripts/
    update-vault.mjs            # shared Node implementation (single source of truth)
    powershell/update-vault.ps1 # thin wrapper -> node
    bash/update-vault.sh        # thin wrapper -> node
  vault/                        # obsidian-mind template (reference copy)

kb/click-kb/                    # the live Obsidian vault (data target, vault_root)
  brain/                        # Memories, Patterns, Key Decisions, Gotchas, ...
  work/active/<feature>.md      # per-feature SDD log notes
  work/Index.md                 # work map of content
```

## Configuration

Edit `obsidian-mind-config.yml`:

```yaml
vault_root: kb/click-kb
targets:
  work_note_dir: work/active
  work_index: work/Index.md
  memories: brain/Memories.md
```

## Requirements

Node.js **>= 22.6** on `PATH` (already required by the obsidian-mind vault hooks). If Node is missing, the hooks no-op and exit successfully.

## Run manually

```powershell
.specify/extensions/obsidian-mind/scripts/powershell/update-vault.ps1 -Event plan
.specify/extensions/obsidian-mind/scripts/powershell/update-vault.ps1 -Event implement
```

```bash
.specify/extensions/obsidian-mind/scripts/bash/update-vault.sh --event plan
.specify/extensions/obsidian-mind/scripts/bash/update-vault.sh --event implement
```

Pass `--feature <slug>` / `-Feature <slug>` to target a specific feature instead of the auto-detected one.

## Extend to more stages

The script already understands `specify` and `tasks` events. To log them too, add command files and register `after_specify` / `after_tasks` hooks in `extension.yml` and `.specify/extensions.yml`, mirroring the existing `plan` / `implement` wiring.

## Disable

Remove `obsidian-mind` from `installed:` and the `hooks:` entries in `.specify/extensions.yml` (or set the hook entries' `enabled: false`).
