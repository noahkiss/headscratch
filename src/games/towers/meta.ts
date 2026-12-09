import type { GameMeta } from "../types";

export default {
  id: "towers",
  category: "Numbers",
  rules: [
    "Each cell holds a tower. Its height runs from 1 to the size of the grid.",
    "No height repeats in any row or column.",
    "A number outside the grid says how many towers you see from there, looking along that row or column. Taller towers hide shorter ones behind them.",
    "Some boards start with a few towers already built.",
    "A repeated height turns red, and so does a clue that can no longer be right.",
  ],
  controls: [
    "Tap a cell to select it, then tap a height on the pad. ⌫ clears the cell.",
    "Turn on ✎ to write small pencil marks instead. Long-press or right-click a cell to select it for pencil marks.",
    "Tap a clue to tick it off once you are done with it. All ✎ fills every empty cell with every pencil mark.",
    "Keyboard: arrows move, digits fill, Backspace clears, Space toggles pencil mode, Shift+arrow ticks off a clue, M fills all pencil marks.",
  ],
  defaultPreset: 1,
} satisfies GameMeta;
