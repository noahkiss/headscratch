import type { GameMeta } from "../types";

export default {
  id: "signpost",
  category: "Lines & loops",
  rules: [
    "Every square holds an arrow. Join all the squares into one chain, numbered 1 to the last square.",
    "Each square must link to the next number, and that square must lie somewhere along its arrow's line.",
    "Some numbers are given. The chain starts at 1 and ends on the star.",
    "Chains you build without a given number get a letter, like a, a+1, a+2, until they join a numbered chain.",
    "A small dot means the square still needs something to point at it.",
  ],
  controls: [
    "Drag from a square to a square on its arrow's line to link them. Tap one square, then another, does the same.",
    "Right-drag links the other way: from the square you release on to the one you started on.",
    "Long-press or right-click a square, or drag it off the board, to cut its links. Tap a square first, then long-press it, to break up its whole lettered chain.",
    "Keyboard: arrows move, Enter picks the square to link from, then Enter on the target. Shift+Enter picks the target first. X cuts links, Shift+X cuts the chain.",
  ],
  defaultPreset: 0,
} satisfies GameMeta;
