import type { GameMeta } from "../types";

export default {
  id: "palisade",
  category: "Regions",
  rules: [
    "Draw walls along the grid lines to split the grid into regions.",
    "Every region must have the same number of squares. The number is shown below the board.",
    "A number in a square says how many of its four sides are walls. The board's outer edge counts.",
    "Every wall you draw must separate two different regions.",
    "A region that is closed and the right size turns green.",
  ],
  controls: [
    "Tap near a grid line to draw a wall there, and tap again to erase it.",
    "Long-press or right-click a grid line to mark it as open (no wall).",
    "Keyboard: arrows move, Enter draws or erases a wall, Space marks a line open.",
  ],
} satisfies GameMeta;
