import type { GameMeta } from "../types";

export default {
  id: "unequal",
  category: "Numbers",
  rules: [
    "Fill every cell with a digit from 1 to the grid's size. Each row and each column holds each digit exactly once.",
    "On Unequal boards, a sign between two cells works like > and <. Its point aims at the smaller digit; its open side faces the larger one.",
    "On Unequal boards, many neighbours have no sign. Their digits can go either way round.",
    "On Adjacent boards, a bar between two cells means their digits differ by exactly one. Where there is no bar, they must not.",
    "Digits on grey squares are given at the start and cannot change.",
    "A repeated digit or a broken sign turns red.",
  ],
  tips: [
    "The largest digit can never sit at a sign's point, and 1 can never sit at its open side. Cross those off first.",
    "Follow chains of signs. On a 4×4 grid, a > b > c > d forces 4, 3, 2, 1.",
    "A cell with signs pointing at it from both sides of its row is smaller than two different digits. On a 4×4 grid it can only be 1 or 2. The same holds for a column.",
    "Use Hint to fill pencil marks, then remove marks as each digit goes in.",
  ],
  controls: [
    "Tap a cell to select it, then tap a digit on the pad. ⌫ clears the cell.",
    "Turn on ✎ to write small pencil marks instead. Long-press or right-click a cell to select it for pencil marks.",
    "Tap a sign or bar to grey it out once you are done with it.",
    "All ✎ fills every cell with every pencil mark. Hint fills pencil marks by simple deduction.",
    "Keyboard: arrows move, digits fill, Backspace clears, Space toggles pencil mode, Shift+arrow greys out a sign, M and H as the buttons.",
  ],
  defaultPreset: 0,
  example: {
    params: "4de",
    seed: "p",
    caption: [
      "The sign between the top two cells of the left column points up, so the top digit is smaller. In the solution, 1 sits above 2.",
      "The second column has a given 3 at the top and two signs below it that point down. Its other three cells must get smaller going down.",
      "Only 1, 2 and 4 are left for that column, so they go 4, 2, 1 from the top.",
      "At the bottom of the right column, the sign points up at the 3, so the cell below it holds the larger 4.",
    ],
  },
} satisfies GameMeta;
