import type { GameMeta } from "../types";

export default {
  id: "slant",
  category: "Lines & loops",
  rules: [
    "Draw a diagonal line across every square, leaning one way or the other.",
    "A circled number on a corner says how many lines touch that corner.",
    "The lines must never join up into a closed loop.",
    "A 4 is the centre of a cross. A 0 has every line pointing away from it.",
  ],
  controls: [
    "Tap a square to cycle it: \\ then / then blank.",
    "Long-press or right-click to cycle the other way: / then \\ then blank.",
    "Keyboard: arrows move, Enter cycles, Space cycles the other way, \\ or / sets a line, Backspace clears.",
  ],
} satisfies GameMeta;
