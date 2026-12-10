import type { GameMeta } from "../types";

export default {
  id: "singles",
  category: "Logic grids",
  rules: [
    "Every square starts white and shows a number.",
    "Shade squares black until no number appears twice among the white squares of any row or column.",
    "Two black squares may not touch side by side. Touching at a corner is fine.",
    "All the white squares must join into one area, linked up, down, left and right.",
    "Circle a number to remember that it stays white. Circles are only notes.",
  ],
  tips: [
    "Look for a number between two copies of another, like 2 5 2. The middle square stays white: one of the 2s must turn black, and a black square may not touch it.",
    "Look for two equal numbers side by side. Only one of them can turn black, so every other copy of that number in the line the pair lies along must turn black.",
    "Each time you shade a square, circle the squares above, below and beside it. They must stay white.",
    "A number with no copy in its row or column never needs to turn black. Circle it.",
    "Never shade a square that would cut some white squares off from the rest.",
  ],
  controls: [
    "Tap a square to shade it black. Tap a shaded or circled square to clear it.",
    "Long-press or right-click a square to circle it.",
    "Keyboard: arrows move, Enter shades, Space circles.",
  ],
  defaultPreset: 2,
  example: {
    params: "4x4de",
    seed: "e",
    caption: [
      "The third column reads 1, 3, 1, 1. The two 1s at the bottom touch, so at most one of them can turn black. Two of the three 1s must go, so the top 1 turns black.",
      "The bottom row reads 3, 1, 1, 3. In the solution its right-hand 1 is black, so the 3 beside it stays white and the left-hand 3 turns black.",
      "In the solution, no two black squares touch, and the circled white squares join into one area.",
    ],
  },
} satisfies GameMeta;
