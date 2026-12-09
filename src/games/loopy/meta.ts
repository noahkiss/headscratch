import type { GameMeta } from "../types";

export default {
  id: "loopy",
  category: "Lines & loops",
  rules: [
    "Draw one closed loop along the lines between the dots.",
    "A number in a space says how many of the lines around that space are part of the loop.",
    "The loop never crosses itself or branches, and every piece of it must join up.",
    "Spaces with no number can have any number of loop lines around them.",
    "Some boards use triangles, hexagons or stranger shapes. The rules stay the same.",
  ],
  controls: [
    "Tap a line to draw it. Tap a drawn line again to clear it.",
    "Long-press or right-click a line to cross it out, when you are sure it is not part of the loop.",
    "Drag from dot to dot to draw several lines at once. Start a drag on a drawn line to clear a run.",
    "Keyboard: arrows move between lines, Enter or Space draws, X crosses out, Backspace clears.",
  ],
} satisfies GameMeta;
