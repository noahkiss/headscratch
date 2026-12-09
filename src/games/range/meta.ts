import type { GameMeta } from "../types";

export default {
  id: "range",
  category: "Logic grids",
  rules: [
    "Shade some squares black. Numbered squares always stay white.",
    "A number says how many white squares it can see: itself, plus every white square in a straight line up, down, left and right, until a black square or the edge stops the view.",
    "Two black squares may not touch side by side.",
    "All the white squares must join into one area, moving up, down, left and right.",
    "Dot a square to remember it is white.",
  ],
  controls: [
    "Tap a square to shade it black, tap again to dot it white, and once more to clear it.",
    "Long-press or right-click to go the other way: dot, then black, then clear.",
    "Keyboard: arrows move, Enter acts as a tap, Space as a long-press, Shift+arrow dots squares as you go, H gives a hint.",
  ],
} satisfies GameMeta;
