import type { GameMeta } from "../types";

export default {
  id: "unruly",
  category: "Logic grids",
  rules: [
    "Fill every grey square with black or white.",
    "Each row and each column holds as many black squares as white ones.",
    "Three squares of the same colour may never sit side by side, across or down.",
    "Some puzzles also forbid two rows, or two columns, that are exactly the same.",
    "Squares with a small square drawn inside are given and cannot change.",
  ],
  tips: [
    "Look for two squares of the same colour side by side. The squares at both ends of the pair take the other colour.",
    "Look for one empty square between two of the same colour. It takes the other colour.",
    "Count each row and column. Once half of its squares are one colour, the rest are the other colour.",
    "Each square you fill can make a new pair or finish a count, so go back over the rows and columns it touches.",
  ],
  controls: [
    "Tap a square to make it black, tap again for white, and once more to clear it.",
    "Long-press or right-click to go the other way: white, then black, then clear.",
    "Keyboard: arrows move, Enter acts as a tap, Space as a long-press, 1 sets black, 0 or 2 white, Backspace clears.",
  ],
  example: {
    params: "6x6dt",
    seed: "a",
    caption: [
      "The bottom row has two given black squares side by side. In the solution, the squares at both ends of the pair are white: a third black there would make three in a row.",
      "The fifth column starts with three white squares. A column of six holds three of each colour, so its other three squares are black.",
      "In the solution, every row and column has three black and three white squares, and no three of one colour sit side by side.",
    ],
  },
} satisfies GameMeta;
