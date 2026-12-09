import type { GameMeta } from "../types";

export default {
  id: "solo",
  category: "Numbers",
  rules: [
    "Fill every empty cell with a digit, so that each row, column and outlined block holds every digit exactly once.",
    "Big grids use letters after 9: a stands for 10, b for 11, and so on.",
    "On X boards, the two long diagonals must also hold every digit once.",
    "Jigsaw boards have oddly shaped blocks instead of squares. The same rule applies to each block.",
    "Killer boards have dotted cages with a small sum. The digits in a cage add up to that sum, and no digit repeats in a cage.",
    "A digit that breaks a rule turns red.",
  ],
  controls: [
    "Tap a cell to select it, then tap a digit on the pad. ⌫ clears the cell.",
    "Turn on ✎ to write small pencil marks instead. Long-press or right-click a cell to select it for pencil marks.",
    "All ✎ fills every empty cell with every pencil mark.",
    "Keyboard: arrows move, digits and letters fill, Backspace clears, Space toggles pencil mode, M fills all pencil marks.",
  ],
  defaultPreset: 1,
} satisfies GameMeta;
