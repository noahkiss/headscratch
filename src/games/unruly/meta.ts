import type { GameMeta } from "../types";

export default {
  id: "unruly",
  category: "Logic grids",
  rules: [
    "Fill every square with black or white.",
    "Each row and each column holds as many black squares as white ones.",
    "Three squares of the same colour may never sit in a row, across or down.",
    "Some puzzles also forbid two rows, or two columns, that are exactly the same.",
    "The squares with a small inset are given and cannot change.",
  ],
  controls: [
    "Tap a square to make it black, tap again for white, and once more to clear it.",
    "Long-press or right-click to go the other way: white, then black, then clear.",
    "Keyboard: arrows move, Enter acts as a tap, Space as a long-press, 1 sets black, 0 or 2 white, Backspace clears.",
  ],
} satisfies GameMeta;
