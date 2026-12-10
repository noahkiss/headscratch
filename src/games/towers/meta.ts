import type { GameMeta } from "../types";

export default {
  id: "towers",
  category: "Numbers",
  rules: [
    "Build a tower in every cell. Its height is a number from 1 to the grid's size, and the shaded block in the cell rises with it.",
    "Each row and each column holds every height exactly once.",
    "The numbers around the edge are clues. Each one says how many towers you see from that spot, looking along its row or column.",
    "A taller tower hides every shorter tower behind it.",
    "Some boards start with a few towers built and leave out some edge clues.",
    "A repeated height turns red, and so does a clue that can no longer be right.",
  ],
  tips: [
    "A 1 means the tallest tower stands right next to that clue, since it hides everything behind it.",
    "A clue equal to the grid's size means you see every tower. That line climbs 1, 2, 3 and so on from that side.",
    "A big clue keeps tall towers away from its edge. Next to a 3 on a 4×4 grid, the first tower is at most 2.",
    "Place the tallest towers early. Each row and column has exactly one, and nothing behind it counts toward the clue.",
  ],
  controls: [
    "Tap a cell to select it, then tap a height on the pad. ⌫ clears the cell.",
    "Turn on ✎ to write small pencil marks instead. Long-press or right-click a cell to select it for pencil marks.",
    "Tap a clue to tick it off once you are done with it. All ✎ fills every empty cell with every pencil mark.",
    "Keyboard: arrows move, digits fill, Backspace clears, Space toggles pencil mode, Shift+arrow ticks off a clue, M fills all pencil marks.",
  ],
  defaultPreset: 1,
  example: {
    params: "4de",
    seed: "example",
    caption: [
      "The 4 left of the third row sees four towers, so that row climbs 1, 2, 3, 4. The 1 on its right sees only the 4, which hides the rest.",
      "The 1 above the second column puts a 4 at the top. The 4 below that column sees it climb 1, 2, 3, 4 from the bottom.",
      "The top row reads 3, 4, 2, 1. The 2 on its left sees the 3 and the 4. The 4 hides the 2 and the 1.",
      "From the right, the same row shows 1, 2 and 4, and the 4 hides the 3. That matches the 3 clue on the right.",
    ],
  },
} satisfies GameMeta;
