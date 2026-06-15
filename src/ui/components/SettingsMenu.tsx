import { useEffect, useRef } from "react";

interface SettingsMenuProps {
  onClose: () => void;
  onExport: () => void;
  onImport: () => void;
  onReset: () => void;
  /** Focus returns here (the gear button) when the menu closes (FR-012, FR-028). */
  returnFocusRef: React.RefObject<HTMLElement>;
}

/**
 * Settings popover (US2): hosts Export / Import / Reset behind the top-right gear. It is a
 * focus-trapped dialog — focus moves to the first action on open and returns to the gear on
 * close; Escape and outside-click dismiss it (FR-010, FR-012, FR-028). Actions call the
 * existing store operations unchanged.
 */
export function SettingsMenu({
  onClose,
  onExport,
  onImport,
  onReset,
  returnFocusRef,
}: SettingsMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const firstItemRef = useRef<HTMLButtonElement>(null);

  // Focus the first action on open; restore focus to the trigger on unmount (close).
  useEffect(() => {
    firstItemRef.current?.focus();
    const returnFocusEl = returnFocusRef.current;
    return () => returnFocusEl?.focus();
  }, [returnFocusRef]);

  // Escape closes; Tab is trapped within the panel.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusables = panelRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div
        ref={panelRef}
        className="settings-menu sketch-card"
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="settings-menu__title">Settings</h2>
        <button
          ref={firstItemRef}
          type="button"
          className="sketch-btn settings-menu__item"
          onClick={onExport}
        >
          Export
        </button>
        <button type="button" className="sketch-btn settings-menu__item" onClick={onImport}>
          Import
        </button>
        <button
          type="button"
          className="sketch-btn settings-menu__item settings-menu__item--danger"
          onClick={onReset}
        >
          Reset
        </button>
        <button type="button" className="sketch-ghost settings-menu__close" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
