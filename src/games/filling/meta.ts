import type { GameMeta } from "../types";

export default {
  id: "filling",
  category: "Regions",
  rules: [
    "Fill every empty cell with a digit.",
    "Cells with the same digit that touch side by side form a region.",
    "Each region must hold exactly as many cells as its digit: a 3 sits in a region of three 3s, a 1 stands alone.",
    "Two separate regions of the same digit must not touch along a side.",
    "Complete regions turn green. A region that is too big, or too small with no room to grow, turns red.",
  ],
  controls: [
    "Tap a cell to select it, or drag across cells to select several. Then tap a digit on the pad; ⌫ clears.",
    "Long-press or right-click a cell to add it to the selection or take it out.",
    "Keyboard: arrows move, digits fill, Backspace clears. Space adds the cell to the selection; Enter selects as you move. Escape clears the selection.",
  ],
  defaultPreset: 0,
} satisfies GameMeta;
