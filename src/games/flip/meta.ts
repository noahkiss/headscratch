import type { GameMeta } from "../types";

export default {
  id: "flip",
  category: "Logic grids",
  rules: [
    "Every square is either lit or dark. Light them all at once.",
    "Tapping a square flips it, and flips some squares around it too.",
    "The little map on each square shows which squares it flips: the solid dot is the square itself.",
    "Flipping a square twice undoes it, so the order of your flips never matters.",
    "Solve does not flip anything: it marks the squares to tap. Tap each marked square once.",
  ],
  controls: [
    "Tap a square to flip it and its partners.",
    "Keyboard: arrows move, Enter or Space flips.",
  ],
  defaultPreset: 0,
} satisfies GameMeta;
