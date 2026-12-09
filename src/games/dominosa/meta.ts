import type { GameMeta } from "../types";

export default {
  id: "dominosa",
  category: "Logic grids",
  rules: [
    "The grid is a full set of dominoes laid flat, with the outlines rubbed off. Put the dominoes back.",
    "A full set holds every pair of numbers once, from 0-0 up to the highest number shown, doubles included.",
    "Each domino covers two neighbouring squares, and every square is covered once.",
    "No pair may appear twice: a repeated pair turns red.",
  ],
  controls: [
    "Tap between two numbers to place a domino over them. Tap it again to lift it.",
    "Long-press or right-click between two numbers to draw a line: a note that no domino crosses there.",
    "Long-press or right-click a number to highlight every copy of it (up to two numbers at once).",
    "Keyboard: arrows move, Enter places a domino, Space draws a line, digits highlight a number.",
  ],
  defaultPreset: 1,
} satisfies GameMeta;
