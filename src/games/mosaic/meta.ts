import type { GameMeta } from "../types";

export default {
  id: "mosaic",
  category: "Logic grids",
  rules: [
    "Colour in some squares to reveal a hidden picture.",
    "A number counts the coloured squares in its 3 by 3 block: the square itself and the eight around it.",
    "Squares on the edge have fewer neighbours, so their blocks are smaller.",
    "Mark squares you know stay empty, so you can see what is left to decide.",
    "The puzzle is solved when every number is met.",
  ],
  controls: [
    "Tap a square to colour it, tap again to mark it empty, and once more to clear it.",
    "Long-press or right-click to go the other way: empty, then coloured, then clear.",
    "Drag from a square to paint: the first square changes as a tap would, and the drag copies its new mark onto the blank squares it crosses.",
    "Right-drag paints the way a right-click cycles.",
    "Keyboard: arrows move, Enter cycles forwards, Space cycles backwards.",
  ],
  defaultPreset: 1,
} satisfies GameMeta;
