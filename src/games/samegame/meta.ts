import type { GameMeta } from "../types";

export default {
  id: "samegame",
  category: "Sliding & moving",
  rules: [
    "Clear the board by removing groups of touching tiles of the same colour.",
    "A group needs at least two tiles. Tiles touch along an edge, not at a corner.",
    "When a group goes, the tiles above fall down, and empty columns close up to the left.",
    "Bigger groups score far more points: plan ahead to build them.",
    "The puzzle is solved when no tile is left. If you get stuck, undo and try another way.",
  ],
  controls: [
    "Tap a group to select it and see its points. Tap it again to remove it.",
    "Long-press (or right-click) to cancel the selection.",
    "Keyboard: arrows move, Enter or Space selects and then removes, Escape cancels.",
  ],
  defaultPreset: 0,
} satisfies GameMeta;
