import type { GameMeta } from "../types";

export default {
  id: "mines",
  category: "Deduction",
  rules: [
    "Some tiles hide mines. Uncover every tile that is safe.",
    "An uncovered tile shows how many of its neighbours hold a mine.",
    "Your first tap is always safe, and every puzzle can be solved by logic, with no guessing.",
    "Flag a tile when you are sure it is a mine. Uncover a mine and the game is lost.",
    "Some boards use hexagons, triangles or stranger tiles: neighbours are the tiles that touch.",
  ],
  controls: [
    "Tap a covered tile to uncover it. Long-press or right-click to flag it.",
    "Tap an uncovered number whose mines are all flagged to uncover the rest of its neighbours.",
    "Keyboard: arrows move, Enter or Space uncovers, F flags.",
  ],
  thumb: { preset: 0, seed: "thumb", moves: ["O4,4"], solve: false },
} satisfies GameMeta;
