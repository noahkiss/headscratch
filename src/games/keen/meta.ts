import type { GameMeta } from "../types";

export default {
  id: "keen",
  category: "Numbers",
  rules: [
    "Fill every cell with a digit from 1 to the grid's size. Each row and each column holds each digit exactly once.",
    "Thick lines split the grid into cages. The small number and sign in a cage's top-left corner are its clue.",
    "With +, the cage's digits add up to the number. With ×, they multiply to it.",
    "− and ÷ appear only in two-cell cages. The larger digit minus, or divided by, the smaller digit gives the number.",
    "A one-cell cage shows only a number: that is its digit. On multiplication-only boards, every clue is a product and shows no sign.",
    "A digit may repeat inside a cage, but never in its row or column.",
  ],
  tips: [
    "Fill one-cell cages first: the number is the digit.",
    "Look for two-cell cages with only one possible pair. On a 4×4 grid, 3− can only be 1 and 4. The pair's order is still open, so pencil both digits into both cells.",
    "Big products allow few digits. On a 4×4 grid, 12× in two cells can only be 3 and 4.",
    "Every row and column adds up to the same total: 10 on a 4×4 grid, 15 on a 5×5. If + cages inside one row cover all but one cell, that cell is the total minus their sums.",
    "Once a digit is placed, cross it off the pencil marks in its row and column.",
  ],
  controls: [
    "Tap a cell to select it, then tap a digit on the pad. ⌫ clears the cell.",
    "Turn on ✎ to write small pencil marks instead. Long-press or right-click a cell to select it for pencil marks.",
    "All ✎ fills every empty cell with every pencil mark.",
    "Keyboard: arrows move, digits fill, Backspace clears, Space toggles pencil mode, M fills all pencil marks.",
  ],
  defaultPreset: 1,
  example: {
    params: "4de",
    seed: "example",
    caption: [
      "The 24× cage covers three cells of the top row. Only 2, 3 and 4 multiply to 24, so the row's last cell, in the 4× cage, is 1.",
      "The 4× cage then holds 1 and 4, since 1 × 4 = 4.",
      "In the solution, the 2÷ cage holds 4 and 2, and the 1− cage holds 2 and 3. The rows and columns decide which way round they go.",
      "The 6+ cage holds 1, 4 and 1: 1 + 4 + 1 = 6. The two 1s may share a cage because they sit in different rows and columns.",
    ],
  },
} satisfies GameMeta;
