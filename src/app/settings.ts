// App settings, loaded once and shared through a tiny store.
import { useEffect, useState } from "preact/hooks";
import { defaultSettings, loadSettings, writeSettings, type Settings } from "../store/progress";

let current: Settings = defaultSettings;
const subs = new Set<(s: Settings) => void>();

export async function initSettings() {
  applyTheme();
  current = await loadSettings();
  applyTheme();
  subs.forEach((f) => f(current));
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
}

function applyTheme() {
  const dark = current.theme === "dark" || (current.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#15171d" : "#f3ede2");
}

export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const [s, set] = useState(current);
  useEffect(() => {
    subs.add(set);
    return () => void subs.delete(set);
  }, []);
  return [
    s,
    (patch) => {
      current = { ...current, ...patch };
      applyTheme();
      subs.forEach((f) => f(current));
      void writeSettings(current);
    },
  ];
}

export function reduceMotion(s: Settings) {
  return s.reduceMotion || matchMedia("(prefers-reduced-motion: reduce)").matches;
}
