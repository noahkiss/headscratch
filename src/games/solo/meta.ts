import type { GameMeta } from "../types";

export default {
  id: "solo",
  category: "Numbers",
  rules: [
    "Fill every empty cell with a digit from 1 to the grid's size: 1 to 4 on a 4×4 grid, 1 to 9 on a 9×9.",
    "Each row, each column and each block outlined in thick lines holds every digit exactly once.",
    "Digits on grey squares are given at the start and cannot change.",
    "Big grids use letters after 9: a is 10, b is 11, and so on.",
    "On X boards, the two long diagonals are tinted. Each must also hold every digit once.",
    "Jigsaw boards have oddly shaped blocks. Killer boards have dashed cages with a small sum: the cage's digits add up to it, and none repeats.",
  ],
  tips: [
    "Pick a digit, say 1. In one block, rule out every cell whose row or column already has a 1. If only one cell is left, the 1 goes there.",
    "Look for a row, column or block with only one empty cell. The missing digit goes there.",
    "When a line has two gaps, check each gap's column or row. If one of the two missing digits is already there, it goes in the other gap.",
    "Pencil in the possible digits when you get stuck, and cross them off as each digit goes in.",
  ],
  controls: [
    "Tap a cell to select it, then tap a digit on the pad. ⌫ clears the cell.",
    "Turn on ✎ to write small pencil marks instead. Long-press or right-click a cell to select it for pencil marks.",
    "All ✎ fills every empty cell with every pencil mark.",
    "Keyboard: arrows move, digits and letters fill, Backspace clears, Space toggles pencil mode, M fills all pencil marks.",
  ],
  defaultPreset: 1,
  example: {
    params: "2x2db",
    seed: "d",
    caption: [
      "This 4×4 grid has four 2×2 blocks. Every row, column and block needs 1, 2, 3 and 4.",
      "The top row has 4 and 1, so it still needs 2 and 3. The right column already has a 3. So the row's right end is 2, and the other gap is 3.",
      "The top-left block now has 4 and 3, so its bottom row needs 1 and 2. The second column already has a 1 at the bottom. So 2 goes under the 3, and 1 goes beside it.",
    ],
  },
} satisfies GameMeta;
