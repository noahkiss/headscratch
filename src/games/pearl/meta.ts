import type { GameMeta } from "../types";

export default {
  id: "pearl",
  category: "Lines & loops",
  rules: [
    "Draw one closed loop through the centres of the squares, moving up, down, left or right.",
    "The loop must pass through every pearl. It need not visit every square.",
    "At a black pearl the loop turns a corner, then runs straight through the next square on both sides.",
    "At a white pearl the loop runs straight through, and turns in at least one of the squares beside it.",
    "The loop never crosses or touches itself.",
  ],
  controls: [
    "Drag through squares to draw the loop. Start a drag on a drawn line to rub it out.",
    "Tap near the side of a square to draw or remove the line across it.",
    "Long-press or right-click near a side to cross it out, so no line can go there.",
    "Keyboard: arrows move. Enter starts a line and Enter again draws it; Space cancels.",
    "Ctrl or Alt with an arrow draws a line that way, Shift with an arrow crosses it out, H fills in a hint.",
  ],
} satisfies GameMeta;
