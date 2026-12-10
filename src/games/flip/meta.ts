import type { GameMeta } from "../types";

export default {
  id: "flip",
  category: "Logic grids",
  rules: [
    "Every square is either lit (gold) or dark (grey). Light them all at once.",
    "Tapping a square flips it from lit to dark or back, and flips some other squares too.",
    "The small map on each square shows what a tap there flips. The filled square in the map is the square itself. Each outlined square is another square that flips with it.",
    "Flipping a square twice undoes it, so the order of your taps never matters.",
    "Solve does not flip anything: it marks the squares to tap. Tap each marked square once.",
  ],
  tips: [
    "Tap each square at most once. A second tap only undoes the first.",
    "On a board of plus-shaped maps, work down from the top. For each dark square, tap the square right below it. That lights it without touching the rest of its row.",
    "If dark squares are left in the bottom row, start over with a different set of taps in the top row, and work down again.",
    "On a board with odd maps, look for a dark square that only one or two maps reach. Its fix is one of those taps.",
  ],
  controls: [
    "Tap a square to flip it and its partners.",
    "Keyboard: arrows move, Enter or Space flips.",
  ],
  defaultPreset: 0,
  example: {
    params: "3x3c",
    seed: "s29",
    caption: [
      "Here the top and bottom rows are dark, and the middle row is lit.",
      "The middle square of the top row has a T-shaped map: a tap there flips the whole top row and the centre square.",
      "The middle square of the bottom row does the same for the bottom row. Tap both: the centre flips twice and stays lit, and every square ends up lit.",
    ],
  },
} satisfies GameMeta;
