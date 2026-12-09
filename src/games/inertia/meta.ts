import type { GameMeta } from "../types";

export default {
  id: "inertia",
  category: "Sliding & moving",
  rules: [
    "You are the green ball. Collect every gem on the board.",
    "The ball rolls in any of eight directions, diagonals too, and keeps rolling until something stops it.",
    "A wall in its path stops it, and so does landing on a stop (a ringed square). Gems do not stop it: it picks them up and rolls on.",
    "Rolling onto a mine is fatal. Undo and try another way.",
    "Stuck? Solve shows an arrow on the ball for the next move of a route that collects the rest of the gems.",
  ],
  controls: [
    "Tap on the board in the direction you want to roll, or swipe that way.",
    "After Solve, tap the ball to follow its arrow.",
    "Keyboard: arrows roll straight, Q, E, Z and C (or the number pad) roll diagonally, Enter or Space follows the arrow.",
  ],
} satisfies GameMeta;
