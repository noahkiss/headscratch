import type { GameMeta } from "../types";

export default {
  id: "lightup",
  category: "Logic grids",
  rules: [
    "Place light bulbs in the white squares so that every white square is lit.",
    "A bulb lights its own square and shines along its row and column until a black wall stops it.",
    "No bulb may shine on another bulb.",
    "A number on a wall says how many bulbs sit right next to it, above, below, left or right.",
    "Walls without a number can have any number of bulbs beside them.",
  ],
  controls: [
    "Tap a square to place or remove a bulb.",
    "Long-press or right-click a square to mark it as a place where no bulb can go.",
    "Keyboard: arrows move, Enter places a bulb, Space or I marks a square.",
  ],
} satisfies GameMeta;
