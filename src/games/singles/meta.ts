import type { GameMeta } from "../types";

export default {
  id: "singles",
  category: "Logic grids",
  rules: [
    "Shade squares black so that no number appears twice in any row or column.",
    "Two black squares may not touch side by side.",
    "All the white squares must join into one area, moving up, down, left and right.",
    "Circle a number to remember that it stays white.",
  ],
  controls: [
    "Tap a square to shade it black. Tap a shaded or circled square to clear it.",
    "Long-press or right-click a square to circle it.",
    "Keyboard: arrows move, Enter shades, Space circles.",
  ],
  defaultPreset: 2,
} satisfies GameMeta;
