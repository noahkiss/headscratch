import type { GameMeta } from "../types";

export default {
  id: "map",
  category: "Regions",
  rules: [
    "Colour every region of the map with one of four colours.",
    "Two regions that share a border must have different colours. Regions that touch only at a corner may match.",
    "Some regions start coloured, marked with a dark pin. They cannot change.",
    "A ring with a ! marks two touching regions of the same colour.",
  ],
  controls: [
    "Pick a colour below the board, then tap regions to paint them. The ⌫ eraser clears a region.",
    "Or drag from a coloured region to another region to copy its colour. Drag from a blank region to clear one.",
    "Turn on ✎ (or long-press, or drag with the right mouse button) to add a small pencil mark of a colour instead.",
    "Keyboard: arrows move, Enter picks up a colour and Enter again drops it; Space drops it as a pencil mark. L shows region numbers.",
  ],
} satisfies GameMeta;
