import type { GameMeta } from "../types";

export default {
  id: "unequal",
  category: "Numbers",
  rules: [
    "Fill the grid with digits from 1 to the grid's size, so that no digit repeats in any row or column.",
    "On Unequal boards, a sign between two cells points at the smaller digit, like > and <.",
    "On Adjacent boards, a bar between two cells means their digits differ by exactly one. Where there is no bar, they must not.",
    "Some digits are given at the start.",
    "A repeated digit or a broken sign turns red.",
  ],
  controls: [
    "Tap a cell to select it, then tap a digit on the pad. ⌫ clears the cell.",
    "Turn on ✎ to write small pencil marks instead. Long-press or right-click a cell to select it for pencil marks.",
    "Tap a sign or bar to grey it out once you are done with it.",
    "All ✎ fills every cell with every pencil mark. Hint fills pencil marks by simple deduction.",
    "Keyboard: arrows move, digits fill, Backspace clears, Space toggles pencil mode, Shift+arrow greys out a sign, M and H as the buttons.",
  ],
  defaultPreset: 0,
} satisfies GameMeta;
