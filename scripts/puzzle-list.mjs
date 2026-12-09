// Print upstream's puzzle list as JSON: id, name, description, objective.
// Reads the puzzle() calls in CMakeLists.txt.  Usage: node puzzle-list.mjs <CMakeLists.txt>
import { readFileSync } from "node:fs";

const text = readFileSync(process.argv[2], "utf8");
const out = [];
for (const m of text.matchAll(/^puzzle\((\w+)\n([\s\S]*?)\)\n/gm)) {
  const [, id, body] = m;
  if (id === "nullgame") continue;
  const field = (k) => {
    const f = body.match(new RegExp(`${k}\\s+"((?:[^"\\\\]|\\\\[\\s\\S])*)"`));
    return f ? f[1].replace(/\\\n/g, "").replace(/\\(.)/g, "$1") : "";
  };
  out.push({ id, name: field("DISPLAYNAME"), description: field("DESCRIPTION"), objective: field("OBJECTIVE") });
}
console.log(JSON.stringify(out, null, 2));
