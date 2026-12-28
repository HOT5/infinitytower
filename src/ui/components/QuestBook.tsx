import { steamContent } from "../../content";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import {
  QUEST_CHAPTERS,
  QUEST_GLYPHS,
  QUEST_GLYPH_PALETTE,
  QUEST_STATUS_PIXELS,
  QUEST_STATUS_COLORS,
  QUESTS,
  questTitle,
  type QuestStatusWord,
} from "../../content/quest-book";
import type { QuestBookEntry } from "../../state/steam-selectors";
import { ProgressBar } from "./ProgressMeter";

function statusWord(status: QuestBookEntry["status"]): QuestStatusWord {
  return (status.charAt(0).toUpperCase() + status.slice(1)) as QuestStatusWord;
}

function QuestIcon({ name, scale }: { name: string; scale: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const marker = name in QUEST_STATUS_PIXELS;
  const [width, height] = marker ? [9, 9] : [16, 12];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const ctx = canvas.getContext("2d");
    if (ctx === null) return;
    if (marker) {
      ctx.fillStyle = QUEST_STATUS_COLORS[name as QuestStatusWord];
      for (const [x, y, pixelWidth = 1] of QUEST_STATUS_PIXELS[name]) {
        ctx.fillRect(x, y, pixelWidth, 1);
      }
      return;
    }
    QUEST_GLYPHS[name].forEach((row, y) =>
      Array.from(row).forEach((pixel, x) => {
        if (pixel === ".") return;
        const color = QUEST_GLYPH_PALETTE[pixel];
        if (color === undefined) return;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }),
    );
  }, [name, marker]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      width={width}
      height={height}
      style={{ "--icon-width": `${width * scale}px` } as CSSProperties}
    />
  );
}

function Stamp({ status }: { status: QuestBookEntry["status"] }) {
  const word = statusWord(status);
  return (
    <span className={`state ${status}`}>
      <QuestIcon name={word} scale={1} />
      <span>{word}</span>
    </span>
  );
}

export interface QuestBookProps {
  entries: readonly QuestBookEntry[];
  onProduction?: (recipeId: string) => void;
  onClose: () => void;
}

export function QuestBook({ entries, onClose, onProduction }: QuestBookProps) {
  const [chapterSel, setChapterSel] = useState(-1);
  const [selectedId, setSelectedId] = useState(QUEST_CHAPTERS[0].goalIds[0]);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const firstChapterRef = useRef<HTMLButtonElement | null>(null);
  const ledgerRef = useRef<HTMLElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const didSelectRef = useRef(false);

  useEffect(() => {
    firstChapterRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!didSelectRef.current) return;
    didSelectRef.current = false;
    titleRef.current?.focus();
  }, [selectedId]);

  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const byQuest = new Map(QUESTS.map((quest) => [quest.id, quest]));
  const entry = byId.get(selectedId);
  const quest = byQuest.get(selectedId);
  const navGroups: readonly { name: string; ids: readonly string[] }[] = [
    { name: "All chapters", ids: entries.map((item) => item.id) },
    ...QUEST_CHAPTERS.map((chapter) => ({ name: chapter.name, ids: chapter.goalIds })),
  ];
  const visibleGroups = chapterSel < 0 ? QUEST_CHAPTERS : [QUEST_CHAPTERS[chapterSel]];
  const chapterName = QUEST_CHAPTERS.find((chapter) => chapter.goalIds.includes(selectedId))?.name ?? "";

  const handleChapter = (index: number): void => {
    const next = index - 1;
    setChapterSel(next);
    if (next < 0) return;
    const ids = QUEST_CHAPTERS[next].goalIds;
    if (ids.includes(selectedId)) return;
    setSelectedId(ids.find((id) => byId.get(id)?.status === "available") ?? ids[0]);
  };

  const handleQuest = (id: string): void => {
    didSelectRef.current = true;
    setSelectedId(id);
  };

  const handleBack = (): void => {
    const row = ledgerRef.current?.querySelector<HTMLButtonElement>(`[data-quest="${selectedId}"]`);
    row?.focus();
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

  if (entry === undefined || quest === undefined) return <div className="quest-book" ref={rootRef} />;

  return (
    <div
      className="quest-book"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quest-book-title"
      ref={rootRef}
      onKeyDown={handleKeyDown}
    >
      <main className="book">
        <header className="mast">
          <div className="brand">
            <span className="book-icon">
              <QuestIcon name="book" scale={2} />
            </span>
            <div>
              <p className="eyebrow">Infiniti Tower · Steam Age</p>
              <h1 id="quest-book-title">Quest Book</h1>
            </div>
          </div>
          <button type="button" className="quest-close" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="spread">
          <nav className="chapters" aria-label="Chapters">
            <h2 className="subhead">Chapters</h2>
            <ul className="chapter-list">
              {navGroups.map((group, index) => {
                const completedCount = group.ids.filter((id) => byId.get(id)?.status === "completed").length;
                return (
                  <li key={group.name}>
                    <button
                      type="button"
                      className="chapter"
                      ref={index === 0 ? firstChapterRef : undefined}
                      aria-pressed={chapterSel === index - 1}
                      onClick={() => handleChapter(index)}
                    >
                      <span>{group.name}</span>
                      <span className="chapter-count" aria-label={`${completedCount} of ${group.ids.length} completed`}>
                        {completedCount}/{group.ids.length}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <nav className="ledger" aria-label="Quests" ref={ledgerRef}>
            <h2 className="subhead">Quests</h2>
            <div>
              {visibleGroups.map((group) => (
                <section className="quest-group" key={group.name}>
                  <h3 className="group-title">{group.name}</h3>
                  <ul className="quest-list">
                    {group.goalIds.map((id) => (
                      <li key={id}>
                        <button
                          type="button"
                          className="quest"
                          data-quest={id}
                          aria-current={id === selectedId ? "true" : undefined}
                          onClick={() => handleQuest(id)}
                        >
                          <QuestIcon name={byQuest.get(id)?.glyph ?? ""} scale={1} />
                          <span className="quest-name">{questTitle(id)}</span>
                          <Stamp status={byId.get(id)?.status ?? "locked"} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </nav>
          <article className="detail">
            <div className="hero">
              <div>
                <p className="plate-label">{chapterName}</p>
                <h2 tabIndex={-1} ref={titleRef}>
                  {quest.title}
                </h2>
                <Stamp status={entry.status} />
              </div>
              <div className="icon-plate">
                <QuestIcon name={quest.glyph} scale={5} />
              </div>
            </div>
            <p className="description">{quest.description}</p>
            {entry.status === "locked" && entry.requiredTitles.length > 0 ? (
              <p className="prerequisite">Requires {entry.requiredTitles.map((title) => title.toLowerCase()).join(" and ")}.</p>
            ) : null}
            {entry.objectives.length > 0 ? (
              <section className="detail-block">
                <h3 className="subhead">Objectives</h3>
                <ul className="objective-list">
                  {entry.objectives.map((objective, index) => (
                    <li className="objective" key={`${selectedId}-${index}`}>
                      <span>{objective.label}</span>
                      <ProgressBar current={objective.current} target={objective.target} met={objective.met} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section className="detail-block">
              <h3 className="subhead">Rewards</h3>
              <p className="reward">{quest.reward}</p>
            </section>
            {quest.objectives.map(({event}, index) => {
              const id = event.kind === "install" ? steamContent.recipes.find(r => r.installsStationId === event.stationId)?.id
                : event.kind === "recipe" ? event.recipeId
                : event.kind === "pickaxe" ? `craft-pickaxe-${event.tier}`
                : undefined;
              return id && onProduction ? <button className="button" key={index} onClick={() => onProduction(id)}>
                Open {id === "build-boiler" ? "Power" : id === "build-processor" ? "Tower" : "Production"} · {quest.objectives[index].label}
              </button> : null;
            })}
            <button type="button" className="back" onClick={handleBack}>
              Back to quests
            </button>
          </article>
        </div>
      </main>
    </div>
  );
}