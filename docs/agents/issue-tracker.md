# Issue tracker

Work for this repo is tracked in **Orca Items** (the bot's item list), not GitHub Issues and not local markdown files.

When a skill wants to create, triage, or update a ticket, use the Orca CLI instead of `gh issue create`:

- Create: `orca bot item add --title '...' --done-means '...'`
- List / read: `orca bot item list`, `orca bot item show <n>`
- Comment: `orca bot item comment <n> --text '...'`
- Status: `orca bot item set <n> --status ...`

Triage roles map to Item statuses and notes, not GitHub labels. The five canonical roles (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix) are expressed as Item status transitions:

| Canonical role | Orca Item status / note |
| --- | --- |
| needs-triage | Planned, no worker |
| needs-info | Waiting with a note describing the missing answer |
| ready-for-agent | In progress with a linked worker |
| ready-for-human | Needs you (owner decision requested) |
| wontfix | Cancelled with a reason |

GitHub Issues remain usable for external bug reports, but the working queue lives in Orca Items.