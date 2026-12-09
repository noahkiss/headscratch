import type { GameMeta } from "../types";

export default {
  id: "keen",
  category: "Numbers",
  rules: [
    "Fill the grid with digits from 1 to the grid's size, so that no digit repeats in any row or column.",
    "Thick lines split the grid into cages. Each cage has a target and an operation in its corner.",
    "The digits in a cage must make the target with that operation: added, multiplied, or (for two-cell cages) subtracted or divided, larger by smaller.",
    "A digit may repeat inside a cage, as long as it does not repeat in a row or column.",
    "On multiplication-only boards, every target is a product.",
    "A repeated digit turns red, and so does the target of a full cage that misses it.",
  ],
  controls: [
    "Tap a cell to select it, then tap a digit on the pad. ⌫ clears the cell.",
    "Turn on ✎ to write small pencil marks instead. Long-press or right-click a cell to select it for pencil marks.",
    "All ✎ fills every empty cell with every pencil mark.",
    "Keyboard: arrows move, digits fill, Backspace clears, Space toggles pencil mode, M fills all pencil marks.",
  ],
  defaultPreset: 1,
} satisfies GameMeta;
