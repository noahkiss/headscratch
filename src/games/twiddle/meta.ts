import type { GameMeta } from "../types";

export default {
  id: "twiddle",
  category: "Sliding & moving",
  rules: [
    "Numbered tiles fill the grid. Put them in order: 1 at the top left, reading across each row.",
    "A move turns a square block of tiles (2 by 2 on most sizes) a quarter turn about its centre.",
    "In “rows only” puzzles, tiles with the same number are alike: get all the 1s in the top row, the 2s in the next, and so on.",
    "In “orientable” puzzles, each tile has a notch, and every notch must end up pointing up.",
  ],
  controls: [
    "Tap the centre of a block to turn it anticlockwise. Long-press or right-click turns it clockwise.",
    "Or drag round a block's centre in the way you want it to turn.",
    "Keyboard: arrows move the outline, Enter turns anticlockwise, Space clockwise. A, B, C, D turn the corner blocks (Shift for clockwise).",
  ],
} satisfies GameMeta;
