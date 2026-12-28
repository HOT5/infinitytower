import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { QUEST_CHAPTERS } from "../../content/quest-book";
import { steamContent } from "../../content";
import { createInitialSteamState } from "../../engine/steam";
import { selectAdminCatalog, type AdminCatalog, type AdminCatalogEntry, type AdminCategory } from "../../state/steam-selectors";
import { store, type SteamRuntime, type VeinRuntime } from "../../state/store";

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
  const [armed, setArmed] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const firstCategoryRef = useRef<HTMLButtonElement | null>(null);
  const grantAllRef = useRef<HTMLButtonElement | null>(null);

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
    setArmed(false);
    setCategorySel(index);
    setSelectedId("");
  };

  const craftPickaxes = (): void => {
    for (const tier of [1, 2, 3]) store.dispatchVein({ kind: "craftPickaxe", tier });
  };

  const grantCategory = (id: AdminCategory): void => {
    setArmed(false);
    if (id === "pickaxes") craftPickaxes();
    else store.dispatchSteam({ kind: "adminGrant", scope: id, nowMs: Date.now() });
  };

  const handleGrantAll = (): void => {
    if (!armed) {
      setArmed(true);
      return;
    }
    setArmed(false);
    store.dispatchSteam({ kind: "adminGrant", scope: "all", nowMs: Date.now() });
    craftPickaxes();
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    if (!armed) return;
    const target = event.target;
    if (target instanceof Node && grantAllRef.current?.contains(target)) return;
    setArmed(false);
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

  const chapterGroups: readonly { name: string; list: readonly AdminCatalogEntry[] }[] = (() => {
    const chapters = new Map<string, AdminCatalogEntry[]>();
    for (const entry of entries) {
      const name = entry.chapter ?? "";
      const list = chapters.get(name);
      if (list === undefined) chapters.set(name, [entry]);
      else list.push(entry);
    }
    return [...chapters.entries()]
      .sort((a, b) => chapterOrder(a[0]) - chapterOrder(b[0]))
      .map(([name, list]) => ({ name, list }));
  })();

  const renderEntries = (list: readonly AdminCatalogEntry[]) => (
    <ul className="quest-list">
      {list.map((entry) => (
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
  );

  return (
    <div
      className="quest-book admin-book"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
      ref={rootRef}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
    >
      <main className="book">
        <header className="mast">
          <div className="brand">
            <div>
              <p className="eyebrow">Infiniti Tower · Steam Age</p>
              <h1 id="admin-panel-title">Admin Grants</h1>
            </div>
          </div>
          <div className="mast-actions">
            <button
              type="button"
              className={`button grant-all${armed ? " confirm" : ""}`}
              ref={grantAllRef}
              aria-pressed={armed}
              onClick={handleGrantAll}
            >
              {armed ? "Confirm grant" : "Grant everything"}
            </button>
            <button type="button" className="quest-close" onClick={onClose}>
              Close
            </button>
          </div>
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
              <section className="quest-group">
                <div className="group-head">
                  <h3 className="group-title">{group.label}</h3>
                  <button
                    type="button"
                    className="button"
                    aria-label={`Grant ${group.label}`}
                    onClick={() => grantCategory(group.id)}
                  >
                    Grant
                  </button>
                </div>
                {group.id === "quests"
                  ? chapterGroups.map((chapterGroup) => (
                      <section className="quest-group" key={chapterGroup.name}>
                        <h3 className="group-title">{chapterGroup.name}</h3>
                        {renderEntries(chapterGroup.list)}
                      </section>
                    ))
                  : renderEntries(group.entries)}
              </section>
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