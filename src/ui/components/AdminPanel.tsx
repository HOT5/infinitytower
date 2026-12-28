import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { QUEST_CHAPTERS } from "../../content/quest-book";
import { steamContent } from "../../content";
import { createInitialSteamState } from "../../engine/steam";
import { selectAdminCatalog, type AdminCatalog, type AdminCatalogEntry, type AdminCategoryGroup } from "../../state/steam-selectors";
import type { SteamRuntime, VeinRuntime } from "../../state/store";

export interface AdminPanelProps {
  steam: SteamRuntime;
  vein: VeinRuntime;
  onClose: () => void;
}

function ownedWord(entry: AdminCatalogEntry): boolean {
  return entry.owned !== "Not completed" && entry.owned !== "Not installed" && entry.owned !== "Not owned" && entry.owned !== "0";
}

function chapterOrder(chapter: string | undefined): number {
  if (chapter === undefined) return Number.MAX_SAFE_INTEGER;
  const index = QUEST_CHAPTERS.findIndex((entry) => entry.name === chapter);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

export function AdminPanel({ steam, vein, onClose }: AdminPanelProps) {
  const [categorySel, setCategorySel] = useState(0);
  const [selectedId, setSelectedId] = useState("");
  const rootRef = useRef<HTMLDivElement | null>(null);
  const firstCategoryRef = useRef<HTMLButtonElement | null>(null);

  const catalog: AdminCatalog = selectAdminCatalog(
    steam.state ?? createInitialSteamState(Date.now(), steamContent),
    vein.state,
  );
  const group = catalog[categorySel];
  const entries = group.entries;
  const selected = entries.find((entry) => entry.id === selectedId) ?? entries[0];

  useEffect(() => {
    firstCategoryRef.current?.focus();
  }, []);

  const handleCategory = (index: number): void => {
    setCategorySel(index);
    setSelectedId("");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const root = rootRef.current;
    if (root === null) return;
    const focusables = Array.from(
      root.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'),
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !root.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const groups: readonly AdminCategoryGroup[] =
    group.id === "quests"
      ? (() => {
          const chapters = new Map<string, AdminCatalogEntry[]>();
          for (const entry of entries) {
            const name = entry.chapter ?? "";
            const list = chapters.get(name);
            if (list === undefined) chapters.set(name, [entry]);
            else list.push(entry);
          }
          return [...chapters.entries()]
            .sort((a, b) => chapterOrder(a[0]) - chapterOrder(b[0]))
            .map(([name, list]) => ({ id: "quests", label: name, entries: list }));
        })()
      : [group];

  return (
    <div
      className="quest-book admin-book"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
      ref={rootRef}
      onKeyDown={handleKeyDown}
    >
      <main className="book">
        <header className="mast">
          <div className="brand">
            <div>
              <p className="eyebrow">Infiniti Tower · Steam Age</p>
              <h1 id="admin-panel-title">Admin Grants</h1>
            </div>
          </div>
          <button type="button" className="quest-close" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="spread">
          <nav className="chapters" aria-label="Categories">
            <h2 className="subhead">Categories</h2>
            <ul className="chapter-list">
              {catalog.map((category, index) => {
                const ownedCount = category.entries.filter(ownedWord).length;
                return (
                  <li key={category.id}>
                    <button
                      type="button"
                      className="chapter"
                      ref={index === 0 ? firstCategoryRef : undefined}
                      aria-pressed={categorySel === index}
                      onClick={() => handleCategory(index)}
                    >
                      <span>{category.label}</span>
                      <span className="chapter-count" aria-label={`${ownedCount} of ${category.entries.length} owned`}>
                        {ownedCount}/{category.entries.length}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <nav className="ledger" aria-label="Catalog">
            <h2 className="subhead">{group.label}</h2>
            <div>
              {groups.map((entryGroup) => (
                <section className="quest-group" key={entryGroup.label}>
                  <h3 className="group-title">{entryGroup.label}</h3>
                  <ul className="quest-list">
                    {entryGroup.entries.map((entry) => (
                      <li key={entry.id}>
                        <button
                          type="button"
                          className="quest"
                          aria-current={entry.id === selected?.id ? "true" : undefined}
                          onClick={() => setSelectedId(entry.id)}
                        >
                          <span className="quest-name">{entry.label}</span>
                          <span className={`state${ownedWord(entry) ? " completed" : ""}`}>{entry.owned}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </nav>
          <article className="detail">
            {selected === undefined ? null : (
              <div className="hero">
                <div>
                  <p className="plate-label">{selected.chapter ?? group.label}</p>
                  <h2 tabIndex={-1}>{selected.label}</h2>
                  <span className={`state${ownedWord(selected) ? " completed" : ""}`}>{selected.owned}</span>
                </div>
              </div>
            )}
          </article>
        </div>
      </main>
    </div>
  );
}