import type { GameMeta } from "../types";

export default {
  id: "guess",
  category: "Deduction",
  rules: [
    "A secret row of coloured pegs hides at the top. Work out the colours and their order.",
    "Fill a row with a guess and check it. A colour can appear more than once.",
    "Each solid dot beside a row means one peg is the right colour in the right place.",
    "Each ring means one more peg is the right colour, but in the wrong place. The dots and rings do not say which pegs they mean.",
    "Find the code before you run out of rows.",
  ],
  controls: [
    "Tap a colour to put it in the selected hole. Tap a hole to select it; tap it again to empty it.",
    "Drag a peg from the tray, or from an earlier row, onto a hole.",
    "Long-press (or right-click) a peg in your row to hold it: it carries over to the next row.",
    "Tap the tick beside your row to check it. The bulb fills in a suggested guess.",
    "Keyboard: number keys place colours. Left and right move along the row, up and down through the tray. Enter places a colour, or checks from the tick. Backspace empties, Space holds, H suggests, L labels the colours.",
  ],
  defaultPreset: 0,
} satisfies GameMeta;
