import type { GameMeta } from "../types";

export default {
  id: "undead",
  category: "Deduction",
  rules: [
    "Fill every empty square with a ghost, a vampire or a zombie. The totals of each are shown on top.",
    "Each number on the edge counts the monsters you can see looking into the grid from there.",
    "Diagonal mirrors bounce your line of sight around the grid.",
    "Vampires can only be seen directly, ghosts only in a mirror, and zombies both ways.",
    "A monster seen twice along one path counts twice.",
  ],
  controls: [
    "Tap a square, then a monster button (or its picture in the totals row). Tap the square again to deselect.",
    "Long-press or right-click a square, or switch on the pencil, to jot possible monsters instead. Mark all fills every empty square with all three.",
    "Tap an edge number to tick it off once you are done with it.",
    "Keyboard: arrows move, G V Z (or 1 2 3) place, E, 0 or Backspace clears, Enter toggles the pencil, M marks all.",
  ],
  defaultPreset: 0,
} satisfies GameMeta;
