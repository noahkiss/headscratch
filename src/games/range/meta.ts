import type { GameMeta } from "../types";

export default {
  id: "range",
  category: "Logic grids",
  rules: [
    "Shade some squares black. Squares with numbers always stay white.",
    "A number counts the white squares it can see, its own square included.",
    "A number looks in four straight lines: up, down, left and right. Each line of sight stops at a black square or the edge.",
    "Two black squares may not touch side by side or one above the other. Touching at corners is fine.",
    "All the white squares must join into one area, moving up, down, left and right.",
  ],
  tips: [
    "For a number, count every square it could see if nothing were black. The difference from the number is how many of those squares black squares must hide from it.",
    "When a number already sees its full count through dotted squares, the next square along each line of sight must be black, unless the edge comes first.",
    "Test a square next to a number: if shading it leaves the number unable to reach its count, dot it white.",
    "Each time you shade a square, dot its four neighbours: they cannot be black.",
    "Never shade a square that would cut off a group of white squares, such as one in a corner.",
  ],
  controls: [
    "Tap a square to shade it black, tap again to dot it white, and once more to clear it.",
    "Long-press or right-click to go the other way: dot, then black, then clear.",
    "Keyboard: arrows move, Enter acts as a tap, Space as a long-press, Shift+arrow dots squares as you go, H gives a hint.",
  ],
  example: {
    params: "5x5",
    seed: "example",
    caption: [
      "In the solution, the 7 on the left edge sees two white squares above it, four to its right and none below. With its own square, that makes 7.",
      "The 3 in the middle sees one white square below it and one to its right. Black squares stop it on every side.",
      "No two black squares touch side by side, and every white square joins the others.",
    ],
  },
} satisfies GameMeta;
