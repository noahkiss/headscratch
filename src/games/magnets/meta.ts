import type { GameMeta } from "../types";

export default {
  id: "magnets",
  category: "Logic grids",
  rules: [
    "The grid is filled with dominoes. Each one is either a magnet, with a + end and a − end, or a blank (neutral) piece.",
    "The numbers around the edge count the + ends (top and left) and the − ends (bottom and right) in each row and column.",
    "Two like ends may not touch side by side: + next to +, or − next to −, is not allowed.",
    "Some numbers may be missing. Those rows and columns can hold any count.",
  ],
  controls: [
    "Tap a square to make it a + end (the other end becomes −). Tap again to swap the ends, and again to clear.",
    "Long-press or right-click a domino to mark it neutral (×), then as surely a magnet (?), then empty.",
    "Tap a number around the edge to tick it off when you are done with it.",
    "Keyboard: arrows move, Enter cycles the magnet, Space cycles the neutral marks.",
  ],
} satisfies GameMeta;
