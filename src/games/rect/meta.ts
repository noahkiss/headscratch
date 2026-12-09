import type { GameMeta } from "../types";

export default {
  id: "rect",
  category: "Regions",
  rules: [
    "Divide the grid into rectangles by drawing lines along the grid.",
    "Every rectangle holds exactly one number.",
    "That number is the rectangle's area: how many squares it covers.",
    "A finished rectangle turns into a coloured tile. Fill the whole grid with them to win.",
  ],
  controls: [
    "Drag across squares to draw a rectangle around them. It also clears any lines inside.",
    "Tap a grid line to draw or erase that one line.",
    "Choose Erase inside, or drag with the right mouse button, to clear the lines inside a box and keep its outline.",
    "Keyboard: arrows move, Enter starts and ends a box, Space starts and ends an erase, Escape cancels.",
  ],
} satisfies GameMeta;
