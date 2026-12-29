import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export interface FocusTrapOptions {
  trapTab?: boolean;
  closeOnOutsidePointerDown?: boolean;
  hideBackground?: boolean;
}

export function useFocusTrap(
  onClose: () => void,
  options: FocusTrapOptions = {},
): RefObject<HTMLDivElement> {
  const { trapTab = true, closeOnOutsidePointerDown = false, hideBackground = true } = options;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const root = rootRef.current;
    if (root === null) return;
    const onKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeRef.current();
        return;
      }
      if (!trapTab || event.key !== "Tab") return;
      const focusables = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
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
    const onPointerDown = (event: globalThis.PointerEvent): void => {
      const target = event.target;
      if (target instanceof Node && root.contains(target)) return;
      closeRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    if (closeOnOutsidePointerDown) document.addEventListener("pointerdown", onPointerDown);
    let hidden: HTMLElement[] = [];
    if (hideBackground) {
      const parent = root.parentElement;
      if (parent !== null) {
        hidden = Array.from(parent.children).filter(
          (child): child is HTMLElement => child instanceof HTMLElement && child !== root,
        );
        for (const element of hidden) element.setAttribute("aria-hidden", "true");
      }
    }
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      for (const element of hidden) element.removeAttribute("aria-hidden");
    };
  }, [trapTab, closeOnOutsidePointerDown, hideBackground]);

  return rootRef;
}