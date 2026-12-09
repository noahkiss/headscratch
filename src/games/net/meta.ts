import type { GameMeta } from "../types";

export default {
  id: "net",
  category: "Lines & loops",
  rules: [
    "Each tile holds a piece of pipe. Rotate the tiles so every pipe joins up into one network.",
    "The network must reach every tile, with no loops and no loose ends.",
    "Pipes lit up are connected to the glowing source in the middle.",
    "Thick bars are walls: no pipe can cross them.",
    "On wrapping boards, pipes can run off one edge and come back on the opposite edge.",
  ],
  controls: [
    "Tap a tile to turn it clockwise. Right-click turns it anticlockwise.",
    "Long-press (or Shift-click) a tile to lock it once you are sure of it.",
    "Keyboard: arrows move, Enter or D turns clockwise, A anticlockwise, F half a turn, S locks.",
  ],
} satisfies GameMeta;
