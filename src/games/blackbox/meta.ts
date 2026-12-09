import type { GameMeta } from "../types";

export default {
  id: "blackbox",
  category: "Deduction",
  rules: [
    "A few balls hide inside the box. Find them by firing lasers in from the edge.",
    "A laser that meets a ball head-on is absorbed: H, for hit.",
    "A laser about to pass diagonally beside a ball turns away from it, by a right angle.",
    "A laser that comes back out where it went in shows R, for reflection. Otherwise a number marks where it went in and where it came out.",
    "Mark where you think the balls are, then press the check button in the corner. Every laser must agree with your balls.",
  ],
  controls: [
    "Tap a spot on the edge to fire a laser. Tap a fired laser to light up both of its ends.",
    "Tap a cell in the box to mark or unmark a ball. Long-press (or right-click) to lock it.",
    "Long-press an edge spot to lock or unlock that whole row or column.",
    "Tap the gold button in the top-left corner to check your guess.",
    "Keyboard: arrows move, Enter or Space fires or marks, L locks.",
  ],
  defaultPreset: 0,
} satisfies GameMeta;
