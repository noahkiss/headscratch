import type { GameMeta } from "../types";

export default {
  id: "pegs",
  category: "Sliding & moving",
  rules: [
    "Jump one peg over a neighbour into an empty hole just beyond it. The peg you jump over is removed.",
    "Jumps go up, down, left or right, never diagonally.",
    "Keep jumping until only one peg is left.",
    "Pegs can strand each other far apart. If no jump is left, undo and try another way.",
  ],
  controls: [
    "Tap a peg to pick it up, then tap a glowing hole to jump there. Or drag the peg to the hole.",
    "Tap the peg again, or an empty spot, to put it down.",
    "Keyboard: arrows move, Enter or Space picks up a peg, then an arrow jumps that way.",
  ],
  defaultPreset: 1,
} satisfies GameMeta;
