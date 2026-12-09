import type { GameMeta } from "../types";

export default {
  id: "sixteen",
  category: "Sliding & moving",
  rules: [
    "Numbered tiles fill the grid. Put them in order: 1 at the top left, reading across each row.",
    "A move slides a whole row or column one way. The tile pushed off one end comes back on the other.",
    "There is no gap: every tile moves with its row or column.",
  ],
  controls: [
    "Tap an arrow at the edge to slide that row or column the way it points. Long-press or right-click an arrow to slide the other way.",
    "Or drag a row or column along, by as many places as you like.",
    "Keyboard: arrows move the cursor; Shift with an arrow slides the cursor's row or column.",
  ],
} satisfies GameMeta;
