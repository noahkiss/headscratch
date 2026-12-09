// An on-screen pad for games that take digits or letters (Solo, Keen,
// Towers, Unequal...). Lay it out with the board:
//
//   <div class="board-with-pad">
//     <BoardFrame ...>...</BoardFrame>
//     <Pad labels={["1","2","3"]} onKey={...} pencil={pencil} onPencil={...} />
//   </div>
//
// onKey receives the label pressed, or "" for Clear.

export interface PadProps {
  labels: string[];
  onKey(label: string): void;
  /** Show a pencil-mark toggle when given. */
  pencil?: boolean;
  onPencil?(): void;
  disabled?: boolean;
}

export function Pad(p: PadProps) {
  return (
    <div class="pad" role="group" aria-label="Number pad">
      {p.labels.map((l) => (
        <button key={l} class="pad-key" disabled={p.disabled} onClick={() => p.onKey(l)}>
          {l}
        </button>
      ))}
      <button class="pad-key pad-clear" disabled={p.disabled} aria-label="Clear" onClick={() => p.onKey("")}>
        ⌫
      </button>
      {p.onPencil && (
        <button
          class={`pad-key pad-pencil${p.pencil ? " on" : ""}`}
          aria-pressed={!!p.pencil}
          aria-label="Pencil marks"
          disabled={p.disabled}
          onClick={p.onPencil}
        >
          ✎
        </button>
      )}
    </div>
  );
}
