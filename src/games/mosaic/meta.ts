import type { GameMeta } from "../types";

export default {
  id: "mosaic",
  category: "Logic grids",
  rules: [
    "Colour some squares and mark the rest empty.",
    "A number counts the coloured squares in its 3 by 3 block: its own square and the eight around it.",
    "A square with a number can be coloured too.",
    "On an edge the block has only six squares, and in a corner only four.",
    "A number fades when its block is complete: the right count is coloured and every other square in the block is marked empty. It turns red when the count can no longer work.",
    "The puzzle is solved when every number has faded.",
  ],
  tips: [
    "Start with any 0. Its whole block stays empty, so mark every square in it.",
    "Look for a 9, a 6 on an edge or a 4 in a corner. Its whole block is coloured.",
    "Count the squares still undecided in a number's block. If they are exactly as many as the number still needs, colour them all.",
    "When a number already has enough coloured squares, mark the rest of its block empty.",
    "Squares outside every block never matter. Leave them alone.",
  ],
  controls: [
    "Tap a square to colour it, tap again to mark it empty, and once more to clear it.",
    "Long-press or right-click to go the other way: empty, then coloured, then clear.",
    "Drag from a square to paint: the first square changes as a tap would, and the drag copies its new mark onto the blank squares it crosses.",
    "Right-drag paints the way a right-click cycles.",
    "Keyboard: arrows move, Enter cycles forwards, Space cycles backwards.",
  ],
  defaultPreset: 1,
  example: {
    params: "4x4",
    seed: "example",
    caption: [
      "The 0 in the top row empties its block: the last three squares of the top row and the three below them.",
      "That leaves the 2 at the right edge two undecided squares in its block, both in the row below it. Both are coloured.",
      "The 5 in the bottom row sits on the edge, so its block has six squares. In the solution five are coloured, the 5's own square among them.",
    ],
  },
} satisfies GameMeta;
