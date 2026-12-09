import type { GameMeta } from "../types";

export default {
  id: "flood",
  category: "Regions",
  rules: [
    "The flood starts in the top-left corner. Each move paints the whole flood one colour.",
    "Painting it the colour of a neighbouring patch joins that patch to the flood.",
    "Fill the entire grid with one colour within the move limit.",
    "Solve does not finish the puzzle for you: it marks the best next colour, step by step.",
  ],
  controls: [
    "Tap a colour in the tray, or tap any tile, to paint the flood that colour.",
    "After Solve, the tiles to take next glow: tap one, or its colour, to follow the solution.",
    "Keyboard: number keys pick a colour, arrows move, Enter paints the colour under the cursor, Space takes the next solution step.",
  ],
  defaultPreset: 0,
} satisfies GameMeta;
