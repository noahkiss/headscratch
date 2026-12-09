// Mines makes its layout on the first click; the shim must keep the real
// description so a saved game restores.
import { expect, test } from "vitest";
import { Session } from "../src/play/session";
import { nodeCore } from "./helpers";

const core = await nodeCore("mines");

test("first click supersedes the description and a save restores", () => {
  const params = "9x9n10";
  const { desc, aux } = core.newDesc(params, "probe");
  const s = Session.start(core, "mines", params, desc, aux);
  expect(s.apply("O4,4")).toBe(true);
  expect(s.saved.desc).not.toBe(desc);
  expect(s.saved.desc).toMatch(/m/);
  const r = Session.restore(core, s.snapshot());
  expect(core.textFormat(params, r.state)).toBe(core.textFormat(params, s.state));
});
