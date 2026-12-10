import type { GameMeta } from "../types";

export default {
  id: "lightup",
  category: "Logic grids",
  rules: [
    "Place light bulbs in the white squares so that every white square is lit.",
    "A bulb lights its own square and shines along its row and column until a black square stops it.",
    "No bulb may shine on another bulb.",
    "A number on a black square says how many bulbs touch it: above, below, left and right. Corners do not count.",
    "A black square without a number can have any number of bulbs beside it.",
  ],
  tips: [
    "Start with the numbers that leave no choice. A 4 takes a bulb on every side. A 0 takes none, so mark all four sides.",
    "A lit square can never take a bulb, because the bulb would shine on the one that lights it.",
    "When a number has exactly as many open sides as it needs bulbs, fill them all. When it has all its bulbs, mark its other sides.",
    "If an unlit white square can only be lit from one place, even itself, put a bulb there.",
  ],
  controls: [
    "Tap a square to place or remove a bulb.",
    "Long-press or right-click a square to mark it as a place where no bulb can go.",
    "Keyboard: arrows move, Enter places a bulb, Space or I marks a square.",
  ],
  example: {
    params: "5x5b20s4d0",
    seed: "d",
    caption: [
      "The 4 needs a bulb on all four sides, so those four bulbs are certain from the start.",
      "The bulb above the 4 lights the whole top row, so no bulb can go above the top-left 3. That 3 already shares a bulb with the 4, so its other two go to its left and below it.",
      "In the solution, the black square in the middle of the third row stops its two bulbs from shining on each other.",
    ],
  },
} satisfies GameMeta;
