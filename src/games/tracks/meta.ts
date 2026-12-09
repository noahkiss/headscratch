import type { GameMeta } from "../types";

export default {
  id: "tracks",
  category: "Lines & loops",
  rules: [
    "Lay one railway track from A, on the left edge, to B, on the bottom edge.",
    "Track runs between the centres of side-by-side squares. It goes straight or turns a right-angle corner.",
    "The numbers say how many squares in each column and row the track passes through.",
    "The track never branches or crosses itself, and it must run through the pieces already shown.",
  ],
  controls: [
    "Drag through squares to lay track. Start a drag on laid track to lift it.",
    "Tap near the side of a square to lay or lift the track across it. Tap the centre to mark that track goes there.",
    "Long-press or right-click a side or a centre to cross it out. Right-drag crosses out a row of squares.",
    "Keyboard: arrows move over squares and sides, Enter lays track, Space crosses out.",
  ],
} satisfies GameMeta;
