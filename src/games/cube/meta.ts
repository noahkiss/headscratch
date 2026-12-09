import type { GameMeta } from "../types";

export default {
  id: "cube",
  category: "Sliding & moving",
  rules: [
    "A solid (a cube, or another shape) sits on a grid. Some squares of the grid are blue.",
    "Roll the solid over one edge onto the next square.",
    "Roll onto a blue square and the bottom face picks up the blue. Roll a blue face onto a plain square and it leaves the blue there.",
    "Make every face of the solid blue to win.",
  ],
  controls: [
    "Tap on the side of the solid you want it to roll to, or swipe that way.",
    "Keyboard: arrows roll the solid.",
  ],
} satisfies GameMeta;
