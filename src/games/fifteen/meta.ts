import type { GameMeta } from "../types";

export default {
  id: "fifteen",
  category: "Sliding & moving",
  rules: [
    "Numbered tiles sit in a frame with one empty space.",
    "Slide tiles into the space to put them in order: 1 at the top left, reading across each row.",
    "The space must end in the bottom right corner.",
    "You can slide a whole line of tiles at once, if the space is in that row or column.",
  ],
  controls: [
    "Tap a tile in the same row or column as the space to slide it (and any tiles between) into the space. You can also swipe it.",
    "Long-press or right-click anywhere for a hint: it makes the next move of a simple solving method.",
    "Keyboard: arrows slide a tile into the space in that direction. H makes a hint move.",
  ],
} satisfies GameMeta;
