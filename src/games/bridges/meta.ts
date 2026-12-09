import type { GameMeta } from "../types";

export default {
  id: "bridges",
  category: "Lines & loops",
  rules: [
    "Join the islands with bridges so that every island can reach every other.",
    "The number on an island says how many bridges end there.",
    "Bridges run straight across or up and down, and never cross each other.",
    "Two islands can share one bridge or two, but no more.",
  ],
  controls: [
    "Drag from an island towards another to build a bridge. Drag again for a second; once more removes them.",
    "Tap the water between two islands to do the same. Long-press or right-click it to mark that no bridge goes there.",
    "Tap an island to mark it finished, which locks its bridges. Right-drag from an island also marks no bridge.",
    "Keyboard: arrows hop between islands. Ctrl or Alt with an arrow builds a bridge, Shift with an arrow marks none.",
    "Enter then an arrow builds a bridge too. Space marks an island finished, G shows where bridges could go.",
  ],
} satisfies GameMeta;
