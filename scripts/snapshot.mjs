// Render a game board to HTML and PNG, through the real core, for checking
// a port by eye and for the library thumbnails.
//
//   node scripts/snapshot.mjs <game> [options]
//     --preset <n>        upstream preset index (default: the game's defaultPreset or 0)
//     --params <string>   params instead of a preset
//     --seed <string>     generation seed (default "snapshot")
//     --moves '<json>'    JSON array of move strings to apply first
//     --solve             apply upstream's solution
//     --theme light|dark  (default light)
//     --size <px>         square viewport (default 640)
//     --out <path>        output path without extension (default build/snapshots/<game>)
//     --transparent       transparent page background
//     --thumb             take preset, params, seed, moves and solve from meta.thumb
//
// Writes <out>.html, and <out>.png when Chrome is found ($CHROME, or the
// usual install paths).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { createServer } from "vite";

const root = resolve(dirname(new URL(import.meta.url).pathname), "..");
const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    preset: { type: "string" }, params: { type: "string" }, seed: { type: "string", default: "snapshot" },
    moves: { type: "string" }, solve: { type: "boolean" }, theme: { type: "string", default: "light" },
    size: { type: "string", default: "640" }, out: { type: "string" }, transparent: { type: "boolean" },
    thumb: { type: "boolean" },
  },
});
const id = positionals[0];
if (!id) throw new Error("usage: node scripts/snapshot.mjs <game> [options]");

const vite = await createServer({ root, server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
try {
  const { renderToString } = await import("preact-render-to-string");
  const { h } = await import("preact");
  const { PuzzleCore } = await vite.ssrLoadModule("/src/core/core.ts");
  const { Session } = await vite.ssrLoadModule("/src/play/session.ts");
  const meta = (await vite.ssrLoadModule(`/src/games/${id}/meta.ts`)).default;
  const Board = (await vite.ssrLoadModule(`/src/games/${id}/Board.tsx`)).default;
  const core = await PuzzleCore.load((await import(`${root}/build/wasm/${id}.mjs`)).default);

  if (o.thumb) {
    const t = meta.thumb ?? {};
    o.preset ??= t.preset != null ? String(t.preset) : "0";
    o.params ??= t.params;
    if (t.seed) o.seed = t.seed;
    o.moves ??= t.moves ? JSON.stringify(t.moves) : undefined;
    o.solve ??= t.solve ?? core.canSolve;
  }
  const presets = core.presets();
  const params = o.params ?? presets[Number(o.preset ?? meta.defaultPreset ?? 0)].params;
  const { desc, aux } = core.newDesc(params, o.seed);
  const s = Session.start(core, id, params, desc, aux);
  for (const m of o.moves ? JSON.parse(o.moves) : []) {
    if (!s.apply(m)) throw new Error(`move rejected: ${m}`);
  }
  if (o.solve) {
    const r = core.solve(s.saved.pos ? Session.start(core, id, params, s.saved.desc, aux).state : s.state, s.state, aux);
    if (r.error) throw new Error(r.error);
    s.apply(r.move);
  }
  const state = s.json(meta.stateOpts);
  const markup = renderToString(
    h(Board, { state, prev: null, lastChange: null, params, status: s.status(), move: () => false, locked: true, reduceMotion: true }),
  );

  const css = ["src/styles/app.css", "src/styles/boards.css", `src/games/${id}/board.css`]
    .filter((f) => existsSync(`${root}/${f}`))
    .map((f) => readFileSync(`${root}/${f}`, "utf8"))
    .join("\n");
  const font = (pkg, file) => `${root}/node_modules/@fontsource-variable/${pkg}/files/${file}`;
  const size = Number(o.size);
  const html = `<!doctype html><html data-theme="${o.theme}"><head><meta charset="utf-8"><style>
@font-face { font-family: "Fraunces Variable"; src: url("file://${font("fraunces", "fraunces-latin-full-normal.woff2")}"); font-weight: 100 900; }
@font-face { font-family: "Inter Variable"; src: url("file://${font("inter", "inter-latin-wght-normal.woff2")}"); font-weight: 100 900; }
${css}
html, body { margin: 0; ${o.transparent ? "background: transparent !important; background-image: none !important;" : ""} }
.snap { width: ${size}px; height: ${size}px; padding: 16px; box-sizing: border-box; }
</style></head><body><div class="snap"><div class="board-wrap">${markup}</div></div></body></html>`;

  const out = resolve(root, o.out ?? `build/snapshots/${id}`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(`${out}.html`, html);
  console.log(`${out}.html  (${params}, status ${s.status()}, ${s.saved.pos} moves)`);

  const chrome = [process.env.CHROME, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"]
    .find((c) => c && existsSync(c));
  if (chrome) {
    // Chrome sometimes exits non-zero after writing the file, or fails when
    // run back to back: retry, and trust the file.
    for (let attempt = 1; ; attempt++) {
      rmSync(`${out}.png`, { force: true });
      try {
        execFileSync(chrome, [
          "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
          `--window-size=${size},${size}`, `--screenshot=${out}.png`,
          ...(o.transparent ? ["--default-background-color=00000000"] : []),
          `file://${out}.html`,
        ], { stdio: "ignore" });
      } catch {
        // checked below
      }
      if (existsSync(`${out}.png`)) break;
      if (attempt === 3) throw new Error("Chrome did not write the screenshot");
    }
    console.log(`${out}.png`);
  }
} finally {
  await vite.close();
}
