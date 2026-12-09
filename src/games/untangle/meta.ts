import type { GameMeta } from "../types";

export default {
  id: "untangle",
  category: "Sliding & moving",
  rules: [
    "The dots are joined by lines that cross each other.",
    "Move the dots until no two lines cross.",
    "Lines that cross are drawn in red; they turn calm once they are clear.",
    "Every puzzle can be untangled: there is always a way to lay it out flat.",
  ],
  controls: [
    "Drag a dot to move it. The dots joined to it light up while you drag.",
    "Keyboard: arrows pick the nearest dot that way, Space steps through the dots, Enter picks a dot up, arrows move it, Enter puts it down, Escape cancels.",
  ],
  defaultPreset: 0,
} satisfies GameMeta;
