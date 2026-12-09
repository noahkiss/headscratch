import type { GameMeta } from "../types";

export default {
  id: "netslide",
  category: "Sliding & moving",
  rules: [
    "Each tile holds a piece of pipe. Slide whole rows and columns until every pipe joins up into one network.",
    "Sliding a row pushes its end tile off one side and back on at the other.",
    "The network must reach every tile, with no loose ends. Lit pipes connect to the glowing source.",
    "The source's own row and column never move.",
    "Thick bars are walls on the board: no pipe can cross them, and they stay put while tiles slide.",
  ],
  controls: [
    "Tap an arrow on the edge to slide that row or column the way it points. Right-click slides it the other way.",
    "Or swipe a row sideways, or a column up or down, across the tiles.",
    "Keyboard: arrows move the cursor, Shift+arrows slide its row or column.",
  ],
  defaultPreset: 0,
} satisfies GameMeta;
