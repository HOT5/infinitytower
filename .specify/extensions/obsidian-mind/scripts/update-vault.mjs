#!/usr/bin/env node
// update-vault.mjs
//
// Record Spec Kit SDD lifecycle activity into the bundled obsidian-mind vault.
//
// Usage:
//   node update-vault.mjs --event <specify|plan|tasks|implement>
//                         [--feature <slug>] [--plan <plan_path>]
//
// Reads obsidian-mind-config.yml (one directory up) for `vault_root` and the
// target paths, then:
//   * creates/updates a per-feature work note under work/active,
//   * records the lifecycle stage in a managed block inside that note,
//   * links the feature into the work MOC (work/Index.md),
//   * on `implement`, flips the note status to `shipped` and appends a dated
//     bullet to brain/Memories.md.
//
// Every write is idempotent. Missing vault/config/feature is a no-op (exit 0).

import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  readdirSync,
  statSync,
} from "node:fs";
import { join, resolve, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPTS_DIR = dirname(fileURLToPath(import.meta.url));
const EXT_ROOT = resolve(SCRIPTS_DIR, "..");
const PROJECT_ROOT = process.cwd();

const BLOCK_START = "<!-- SPECKIT:SDD START -->";
const BLOCK_END = "<!-- SPECKIT:SDD END -->";

// Lifecycle stages: event name -> rendered label + default spec artifact.
const STAGES = {
  specify: { label: "Specified", artifact: "spec.md" },
  plan: { label: "Planned", artifact: "plan.md" },
  tasks: { label: "Tasked", artifact: "tasks.md" },
  implement: { label: "Shipped", artifact: "tasks.md" },
};
// Stable render order for the lifecycle block.
const STAGE_ORDER = ["Specified", "Planned", "Tasked", "Shipped"];

function warn(msg) {
  console.error(`obsidian-mind: ${msg}`);
}

function getArg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : undefined;
}

function stripQuotes(value) {
  const t = value.trim();
  if (
    (t.startsWith('"') && t.endsWith('"')) ||
    (t.startsWith("'") && t.endsWith("'"))
  ) {
    return t.slice(1, -1);
  }
  return t;
}

// Minimal YAML reader for this extension's flat + single-nested config schema.
function readMiniYaml(path) {
  const out = {};
  if (!existsSync(path)) return out;
  let section = null;
  for (const raw of readFileSync(path, "utf-8").split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, ""); // strip trailing comments
    if (!line.trim()) continue;
    const m = line.match(/^(\s*)([A-Za-z0-9_]+):\s*(.*)$/);
    if (!m) continue;
    const indent = m[1].length;
    const key = m[2];
    const val = m[3];
    if (indent === 0) {
      if (val === "") {
        section = key;
      } else {
        out[key] = stripQuotes(val);
        section = null;
      }
    } else if (section) {
      out[`${section}.${key}`] = stripQuotes(val);
    }
  }
  return out;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

// Newest specs/<slug>/ directory, ranked by spec.md mtime (dir mtime fallback).
function resolveFeature(explicit) {
  if (explicit) return explicit;
  const specsDir = join(PROJECT_ROOT, "specs");
  if (!existsSync(specsDir)) return undefined;
  let best;
  let bestT = -Infinity;
  for (const name of readdirSync(specsDir)) {
    const dir = join(specsDir, name);
    let isDir = false;
    try {
      isDir = statSync(dir).isDirectory();
    } catch {
      continue;
    }
    if (!isDir) continue;
    const spec = join(dir, "spec.md");
    let t;
    try {
      t = existsSync(spec) ? statSync(spec).mtimeMs : statSync(dir).mtimeMs;
    } catch {
      continue;
    }
    if (t > bestT) {
      bestT = t;
      best = name;
    }
  }
  return best;
}

// Human title from the spec.md H1, else a prettified slug.
function featureTitle(slug) {
  const spec = join(PROJECT_ROOT, "specs", slug, "spec.md");
  if (existsSync(spec)) {
    for (const ln of readFileSync(spec, "utf-8").split(/\r?\n/)) {
      const m = ln.match(/^#\s+(.+?)\s*$/);
      if (m) return m[1].replace(/^Feature Specification:\s*/i, "").trim();
    }
  }
  return slug
    .replace(/^\d+-/, "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function defaultWorkNote(slug, title) {
  return [
    "---",
    `date: "${today()}"`,
    `description: "Spec-driven development log for ${title} — tracks the Spec Kit specify, plan, tasks and implement lifecycle and links back to the source spec."`,
    `project: "${title}"`,
    "status: active",
    "tags:",
    "  - work-note",
    "  - sdd",
    "---",
    "",
    `# ${title}`,
    "",
    `Spec-driven development log for the \`${slug}\` feature. The source specification lives under \`specs/${slug}/\`. See [[Index]] for the work map of content.`,
    "",
    BLOCK_START,
    "## SDD Lifecycle",
    "",
    BLOCK_END,
    "",
    "## Notes",
    "",
    "- ",
    "",
    "## Related",
    "",
    "- [[Index]]",
    "",
  ].join("\n");
}

function parseBlock(content) {
  const entries = new Map();
  const s = content.indexOf(BLOCK_START);
  if (s < 0) return entries;
  const e = content.indexOf(BLOCK_END, s);
  if (e < 0) return entries;
  const inner = content.slice(s + BLOCK_START.length, e);
  for (const ln of inner.split(/\r?\n/)) {
    const m = ln.match(
      /^-\s+\*\*(.+?)\*\*\s+\u2014\s+(\d{4}-\d{2}-\d{2})\s+\u00b7\s+`([^`]+)`/
    );
    if (m) entries.set(m[1], { date: m[2], artifact: m[3] });
  }
  return entries;
}

function renderBlock(entries) {
  const lines = [BLOCK_START, "## SDD Lifecycle", ""];
  for (const label of STAGE_ORDER) {
    const e = entries.get(label);
    if (e) lines.push(`- **${label}** \u2014 ${e.date} \u00b7 \`${e.artifact}\``);
  }
  lines.push(BLOCK_END);
  return lines.join("\n");
}

function upsertBlock(content, label, date, artifact) {
  const entries = parseBlock(content);
  entries.set(label, { date, artifact });
  const block = renderBlock(entries);
  const s = content.indexOf(BLOCK_START);
  const e = s >= 0 ? content.indexOf(BLOCK_END, s) : -1;
  if (s >= 0 && e >= 0) {
    return content.slice(0, s) + block + content.slice(e + BLOCK_END.length);
  }
  const notesIdx = content.indexOf("\n## Notes");
  if (notesIdx >= 0) {
    return content.slice(0, notesIdx) + "\n" + block + "\n" + content.slice(notesIdx);
  }
  return content.replace(/\s*$/, "") + "\n\n" + block + "\n";
}

// Flip `status:` inside the first frontmatter block only.
function setStatus(content, status) {
  if (!content.startsWith("---")) return content;
  const end = content.indexOf("\n---", 3);
  if (end < 0) return content;
  const head = content.slice(0, end);
  const rest = content.slice(end);
  return head.replace(/^status:.*$/m, `status: ${status}`) + rest;
}

// Locate the [start, end) line range of a markdown section (heading -> next "## ").
function findHeadingRange(lines, heading) {
  const start = lines.findIndex((l) => l.trim() === heading);
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) {
      end = i;
      break;
    }
  }
  return { start, end };
}

// Add a bullet directly under a heading if that section lacks it. Returns true
// when the heading exists.
function addBulletToSection(lines, heading, bullet) {
  const r = findHeadingRange(lines, heading);
  if (!r) return false;
  for (let i = r.start + 1; i < r.end; i++) {
    if (lines[i] === bullet) return true;
  }
  let insertAt = r.start + 1;
  if (insertAt < lines.length && lines[insertAt].trim() === "") insertAt++;
  lines.splice(insertAt, 0, bullet);
  return true;
}

// Remove every occurrence of a bullet within a section.
function removeBulletFromSection(lines, heading, bullet) {
  const r = findHeadingRange(lines, heading);
  if (!r) return;
  for (let i = r.end - 1; i > r.start; i--) {
    if (lines[i] === bullet) lines.splice(i, 1);
  }
}

function main() {
  const event = (getArg("event") || "").toLowerCase();
  const stage = STAGES[event];
  if (!stage) {
    warn(
      `unknown or missing --event "${event}"; expected specify|plan|tasks|implement. Skipping.`
    );
    process.exit(0);
  }

  const cfg = readMiniYaml(join(EXT_ROOT, "obsidian-mind-config.yml"));
  const vaultRoot = resolve(
    PROJECT_ROOT,
    cfg.vault_root || ".specify/extensions/obsidian-mind/vault"
  );
  if (!existsSync(vaultRoot)) {
    warn(`vault_root not found at ${vaultRoot}; skipping.`);
    process.exit(0);
  }

  const workNoteDir = cfg["targets.work_note_dir"] || "work/active";
  const workIndexRel = cfg["targets.work_index"] || "work/Index.md";
  const memoriesRel = cfg["targets.memories"] || "brain/Memories.md";

  const slug = resolveFeature(getArg("feature"));
  if (!slug) {
    warn("no feature directory found under specs/; skipping.");
    process.exit(0);
  }
  const title = featureTitle(slug);
  const planArg = getArg("plan");
  const artifact =
    event === "plan" && planArg ? planArg : `specs/${slug}/${stage.artifact}`;

  // 1) Per-feature work note.
  const noteDir = join(vaultRoot, workNoteDir);
  mkdirSync(noteDir, { recursive: true });
  const notePath = join(noteDir, `${slug}.md`);
  let note = existsSync(notePath)
    ? readFileSync(notePath, "utf-8")
    : defaultWorkNote(slug, title);
  note = upsertBlock(note, stage.label, today(), artifact);
  if (event === "implement") note = setStatus(note, "shipped");
  writeFileSync(notePath, note.replace(/\r\n/g, "\n"), "utf-8");

  // 2) Work MOC: active while in flight, completed once shipped.
  const indexPath = join(vaultRoot, workIndexRel);
  if (existsSync(indexPath)) {
    const lines = readFileSync(indexPath, "utf-8").replace(/\r\n/g, "\n").split("\n");
    const bullet = `- [[${slug}]] \u2014 ${title}`;
    if (event === "implement") {
      removeBulletFromSection(lines, "## Active Projects", bullet);
      addBulletToSection(lines, "## Recently Completed", bullet);
    } else {
      addBulletToSection(lines, "## Active Projects", bullet);
    }
    writeFileSync(indexPath, lines.join("\n"), "utf-8");
  }

  // 3) Memory entry on implement.
  if (event === "implement") {
    const memPath = join(vaultRoot, memoriesRel);
    if (existsSync(memPath)) {
      const lines = readFileSync(memPath, "utf-8").replace(/\r\n/g, "\n").split("\n");
      if (!lines.some((l) => l.includes(`Shipped [[${slug}]]`))) {
        const bullet = `- ${today()} Shipped [[${slug}]] \u2014 ${title} via spec-driven development`;
        addBulletToSection(lines, "## Recent Context", bullet);
      }
      writeFileSync(memPath, lines.join("\n"), "utf-8");
    }
  }

  console.log(
    `obsidian-mind: logged "${event}" for ${slug} -> ${basename(vaultRoot)}/${workNoteDir}/${slug}.md`
  );
}

main();
