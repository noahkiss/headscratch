import type { GameMeta } from "../types";

export default {
  id: "galaxies",
  category: "Regions",
  rules: [
    "Split the grid into regions by drawing walls along the grid lines.",
    "Each region holds exactly one dot, and the dot sits at its exact centre.",
    "Each region must look the same when turned half a turn around its dot.",
    "A region lights up in colour once it is closed and correct. Colour the whole grid to win.",
  ],
  controls: [
    "Tap near a grid line to draw or erase a wall there.",
    "Drag from a dot to drop an arrow in a square, as a note of which dot it belongs to. Drag an arrow to move it, or off the board to remove it.",
    "Long-press or right-click an arrow to remove it.",
    "Keyboard: arrows move, Enter draws a wall, or picks up and drops an arrow on a dot or square. H, or the Obvious arrows button, places the arrows that follow directly from the dots.",
  ],
} satisfies GameMeta;
