import type { GameMeta } from "../types";

export default {
  id: "tents",
  category: "Logic grids",
  rules: [
    "Pitch one tent beside each tree: directly above, below, left or right of it.",
    "Pair every tree with its own tent, so there are exactly as many tents as trees.",
    "No two tents may touch, not even at a corner.",
    "The numbers along the edges say how many tents are in that row or column.",
    "Mark squares where no tent can go as grass to keep track.",
  ],
  controls: [
    "Tap a square to pitch a tent. Tap a tent or grass to clear it.",
    "Long-press or right-click a square to mark it as grass.",
    "Drag along a row or column to fill its empty squares with grass.",
    "Keyboard: arrows move, Enter pitches a tent, Space marks grass, Shift+arrow marks grass as you go.",
  ],
} satisfies GameMeta;
