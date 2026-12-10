import type { GameMeta } from "../types";

export default {
  id: "pattern",
  category: "Logic grids",
  rules: [
    "Fill in some squares and leave the rest empty.",
    "The numbers to the left of each row list the blocks of filled squares in that row, from left to right.",
    "The numbers above each column list its blocks from top to bottom.",
    "A clue of 3 1 means a block of three, then at least one empty square, then a single filled square. Empty squares may also sit before and after the blocks.",
    "A clue of 0 means the whole line is empty.",
    "A clue fades when its line matches it. It turns red when the filled squares you have closed off with dots or the edge cannot match it.",
  ],
  tips: [
    "Start with any 0: dot the whole line.",
    "Add up a clue's blocks, plus one gap between each pair. If the total equals the line's length, the line is fully fixed: fill it in.",
    "Slide a line's blocks as far left as they go, then as far right. A square that the same block covers both times is filled. A block longer than half the line always covers its middle.",
    "When a line matches its clue, dot its other squares. The dots then help the crossing lines.",
    "Work back and forth between rows and columns. Each square you settle gives the crossing line more to work with.",
  ],
  controls: [
    "Tap a square to fill it; tap again to clear it. Switch the pen to Dot to mark empty squares instead.",
    "Drag along a row or column to fill or dot a whole line. Start a drag on a square the pen already marked to clear a block instead. Long-press does the other pen's action.",
    "Mouse: left click uses the pen, right click the other one. Drag to paint a line.",
    "Keyboard: arrows move, Enter cycles a square, F fills, E or . dots, Backspace clears. Shift+arrows paint as you move.",
  ],
  defaultPreset: 0,
  example: {
    params: "5x5",
    seed: "example",
    caption: [
      "The fourth row's clue is 2 1. In the solution it reads: filled, filled, empty, filled, empty.",
      "The fourth column's clue reads 2 over 1. In the solution that is a block of two at the top, a gap, then a single square in the fourth row.",
      "A block of three in a line of five always covers the middle square. So the middle of the second row, and of the first two columns, is filled.",
    ],
  },
} satisfies GameMeta;
