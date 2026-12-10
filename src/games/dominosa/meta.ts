import type { GameMeta } from "../types";

export default {
  id: "dominosa",
  category: "Logic grids",
  rules: [
    "The grid shows the numbers of a full set of dominoes, laid side by side with their outlines rubbed off. Put the dominoes back.",
    "The set holds one domino for every pair of numbers from 0 up to the highest number in the grid, doubles such as 0-0 included.",
    "Each domino covers two squares that touch side by side or one above the other.",
    "Every square is covered by exactly one domino.",
    "Each pair is used once. If two dominoes show the same pair, both turn red.",
  ],
  tips: [
    "Look for a pair that sits side by side in only one place in the grid. That domino must go there.",
    "Long-press a number to highlight every copy of it. Pairs that appear only once are then easy to spot.",
    "When you place a domino, every other place where that pair sits side by side is ruled out. Draw a line through each one.",
    "A square with only one free neighbour must pair with it. Check corners, edges and squares boxed in by placed dominoes.",
  ],
  controls: [
    "Tap between two numbers to place a domino over them. Tap it again to lift it.",
    "Long-press or right-click between two numbers to draw a line: a note that no domino crosses there.",
    "Long-press or right-click a number to highlight every copy of it (up to two numbers at once).",
    "Keyboard: arrows move, Enter places a domino, Space draws a line, digits highlight a number.",
  ],
  defaultPreset: 1,
  example: {
    params: "3dt",
    seed: "example",
    caption: [
      "The highest number is 3, so the set has ten dominoes: 0-0, 0-1, 0-2, 0-3, 1-1, 1-2, 1-3, 2-2, 2-3 and 3-3.",
      "Two 1s sit side by side in only one place, at the left of the bottom row. So the 1-1 domino goes there. The same holds for the two 2s in the top row.",
      "With the 2-2 placed, the 1 in the top-right corner has one free neighbour: the 3 below it. So the 1-3 domino stands upright there.",
      "That uses up the 1-3, so the 3 in the top-left corner cannot pair with the 1 below it. It pairs with the 3 to its right.",
    ],
  },
} satisfies GameMeta;
