import type { GameMeta } from "../types";

export default {
  id: "pattern",
  category: "Logic grids",
  rules: [
    "Fill in squares to reveal a hidden picture.",
    "The numbers beside each row and above each column list its blocks of filled squares, in order.",
    "A clue of 3 1 means a block of three, then a gap of at least one, then a single square.",
    "Mark squares you know are empty with a dot to help you think.",
    "A clue turns red when the blocks you finished cannot fit it.",
  ],
  controls: [
    "Tap a square to fill it; tap again to clear it. Switch the pen to Dot to mark empty squares instead.",
    "Drag along a row or column to fill or dot a whole line. Start a drag on a square the pen already marked to clear a block instead. Long-press does the other pen's action.",
    "Mouse: left click uses the pen, right click the other one. Drag to paint a line.",
    "Keyboard: arrows move, Enter cycles a square, F fills, E or . dots, Backspace clears. Shift+arrows paint as you move.",
  ],
  defaultPreset: 0,
} satisfies GameMeta;
