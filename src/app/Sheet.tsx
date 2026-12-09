// A bottom sheet (a centred card on wide screens), built on <dialog>.
import type { ComponentChildren } from "preact";
import { useEffect, useRef } from "preact/hooks";

export function Sheet(p: { open: boolean; title: string; onClose(): void; children: ComponentChildren }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (p.open && !d.open) d.showModal();
    if (!p.open && d.open) d.close();
  }, [p.open]);
  return (
    <dialog
      ref={ref}
      class="sheet"
      onClose={p.onClose}
      onClick={(e) => {
        if (e.target === ref.current) p.onClose();
      }}
    >
      <div class="sheet-body">
        <header class="sheet-head">
          <h2>{p.title}</h2>
          <button class="icon-btn" aria-label="Close" onClick={p.onClose}>
            <Icon name="close" />
          </button>
        </header>
        {p.children}
      </div>
    </dialog>
  );
}

const paths: Record<string, string> = {
  close: "M6 6l12 12M18 6L6 18",
  back: "M15 5l-7 7 7 7",
  undo: "M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3",
  redo: "M15 14l5-5-5-5M20 9H9a5 5 0 000 10h3",
  restart: "M4 12a8 8 0 108-8 8 8 0 00-6 2.7M4 4v5h5",
  new: "M12 5v14M5 12h14",
  solve: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z",
  help: "M9.5 9a2.5 2.5 0 115 .5c0 1.5-2.5 2-2.5 4M12 17.5v.01",
  size: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  settings: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1",
  search: "M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4",
};

export function Icon(p: { name: keyof typeof paths | string }) {
  return (
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[p.name] ?? ""} />
    </svg>
  );
}
