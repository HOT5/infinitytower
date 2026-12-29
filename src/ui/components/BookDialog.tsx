import type { PointerEvent, ReactNode, Ref } from "react";

export interface BookDialogProps {
  rootRef: Ref<HTMLDivElement>;
  titleId: string;
  title: string;
  extraClassName?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  onPointerDown?: (event: PointerEvent<HTMLDivElement>) => void;
  children: ReactNode;
}

export function BookDialog({
  rootRef,
  titleId,
  title,
  extraClassName,
  icon,
  actions,
  onPointerDown,
  children,
}: BookDialogProps) {
  return (
    <div
      className={extraClassName === undefined ? "quest-book" : `quest-book ${extraClassName}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      ref={rootRef}
      onPointerDown={onPointerDown}
    >
      <main className="book">
        <header className="mast">
          <div className="brand">
            {icon}
            <div>
              <p className="eyebrow">Infiniti Tower · Steam Age</p>
              <h1 id={titleId}>{title}</h1>
            </div>
          </div>
          {actions}
        </header>
        <div className="spread">{children}</div>
      </main>
    </div>
  );
}