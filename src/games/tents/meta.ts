import type { GameMeta } from "../types";

export default {
  id: "tents",
  category: "Logic grids",
  rules: [
    "Each tree needs its own tent, directly above, below, left or right of it.",
    "There are exactly as many tents as trees. A tent may touch other trees too, but it belongs to one.",
    "No two tents may touch, not even at a corner.",
    "The number to the right of each row, and below each column, says how many tents it holds.",
    "Mark squares where no tent can go as grass. Grass is only a note.",
  ],
  tips: [
    "Start with the 0s. Every empty square in a 0 row or column is grass.",
    "A square with no tree directly above, below, left or right of it can never hold a tent. Mark it as grass.",
    "When a tree has only one free square beside it, its tent goes there.",
    "Each time you pitch a tent, mark the eight squares around it as grass.",
    "When a row already has all its tents, the rest of it is grass. When it needs a tent in every free square, fill them.",
  ],
  controls: [
    "Tap a square to pitch a tent. Tap a tent or grass to clear it.",
    "Long-press or right-click a square to mark it as grass.",
    "Drag along a row or column to fill its empty squares with grass.",
    "Keyboard: arrows move, Enter pitches a tent, Space marks grass, Shift+arrow marks grass as you go.",
  ],
  example: {
    params: "5x5de",
    seed: "a",
    caption: [
      "The 0s rule out whole lines: no tent goes in the second or fourth row, or in the second, third or fifth column.",
      "The tree in the top-right corner then has one free square beside it, to its left. Its tent goes there.",
      "The fourth column needs 3 tents. Its only free squares are in the first, third and fifth rows, so each gets a tent.",
      "In the solution, every tree has its own tent beside it, and no two tents touch, even at a corner.",
    ],
  },
} satisfies GameMeta;
