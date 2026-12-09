import { useState } from "preact/hooks";
import { exportAll, importAll } from "../store/progress";
import { useSettings } from "./settings";
import { Icon } from "./Sheet";

export function SettingsPage() {
  const [s, set] = useSettings();
  const [note, setNote] = useState<string | null>(null);

  async function doExport() {
    const data = await exportAll();
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `headscratch-progress-${data.exportedAt.slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function doImport(file: File | undefined) {
    if (!file) return;
    try {
      await importAll(JSON.parse(await file.text()));
      setNote("Progress imported.");
    } catch (e) {
      setNote((e as Error).message);
    }
  }

  return (
    <div class="page narrow">
      <header class="page-head">
        <a class="icon-btn" href="/" aria-label="All puzzles"><Icon name="back" /></a>
        <h1>Settings</h1>
      </header>
      <section class="settings">
        <div class="setting">
          <span>Appearance</span>
          <div class="segmented" role="radiogroup" aria-label="Appearance">
            {(["system", "light", "dark"] as const).map((t) => (
              <button key={t} role="radio" aria-checked={s.theme === t} class={s.theme === t ? "on" : ""} onClick={() => set({ theme: t })}>
                {t[0].toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <label class="setting">
          <span>Show the timer</span>
          <input type="checkbox" class="switch" checked={s.showTimer} onChange={(e) => set({ showTimer: e.currentTarget.checked })} />
        </label>
        <label class="setting">
          <span>Reduce motion</span>
          <input type="checkbox" class="switch" checked={s.reduceMotion} onChange={(e) => set({ reduceMotion: e.currentTarget.checked })} />
        </label>
      </section>
      <h2>Progress</h2>
      <p class="muted">Your games and best times live in this browser. Save them to a file to keep a copy or move them to another device.</p>
      <div class="row">
        <button class="btn" onClick={doExport}>Export progress</button>
        <label class="btn">
          Import progress
          <input type="file" accept="application/json,.json" hidden onChange={(e) => doImport(e.currentTarget.files?.[0])} />
        </label>
      </div>
      {note && <p class="note">{note}</p>}
    </div>
  );
}
