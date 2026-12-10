import type { GameMeta } from "../types";

export default {
  id: "magnets",
  category: "Logic grids",
  rules: [
    "The grid is cut into dominoes. Each domino is either a magnet, with one + end and one − end, or a blank piece.",
    "The numbers in red rings, along the top and left edges, count the + ends in that column or row.",
    "The numbers in blue rings, along the bottom and right edges, count the − ends in that column or row.",
    "Two + ends may not touch side by side or one above the other, and nor may two − ends. A + may touch a −, and a blank may touch anything.",
    "Where a number is missing, that row or column can hold any count.",
    "To finish, mark every blank piece with ×.",
  ],
  tips: [
    "Start with any 0. A 0 in a red ring means no + end in that line; a 0 in a blue ring means no − end.",
    "A magnet lying along a row puts one + and one − in that row. So in a line with a 0, every domino lying along the line is blank.",
    "When a line shows both numbers, add them. If they add up to the line's length, it has no blank squares. If they add up to 0, every square in it is blank.",
    "Once you place a +, no other + may sit beside it. That often fixes which way round the next magnet goes.",
    "Long-press a domino to cycle its marks: × for blank, then ? for \"surely a magnet\". Use them to keep track.",
  ],
  controls: [
    "Tap a square to make it a + end (the other end becomes −). Tap again to swap the ends, and again to clear.",
    "Long-press or right-click a domino to mark it neutral (×), then as surely a magnet (?), then empty.",
    "Tap a number around the edge to tick it off when you are done with it.",
    "Keyboard: arrows move, Enter cycles the magnet, Space cycles the neutral marks.",
  ],
  example: {
    params: "5x4deS",
    seed: "example",
    caption: [
      "Some numbers are missing. The top and bottom rows have none at either end, so they can hold any count.",
      "The middle column has a 0 in a blue ring at the bottom: it holds no − end. If its upright domino were a magnet, it would put a + and a − in that column. So that domino is blank.",
      "In the solution, no two + ends touch and no two − ends touch. Every blank piece carries an ×.",
    ],
  },
} satisfies GameMeta;
