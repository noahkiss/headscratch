import { useEffect } from "preact/hooks";
import { gameInfo } from "../games/registry";
import { About } from "./About";
import { GamePage, Missing } from "./GamePage";
import { Library } from "./Library";
import { useRoute } from "./router";
import { SettingsPage } from "./SettingsPage";

export function App() {
  const r = useRoute();
  useEffect(() => {
    const name = r.page === "play" ? gameInfo(r.game)?.name : r.page === "about" ? "About" : r.page === "settings" ? "Settings" : null;
    document.title = name ? `${name} · Headscratch` : "Headscratch";
  }, [r.page, r.page === "play" ? r.game : ""]);
  switch (r.page) {
    case "library": return <Library />;
    case "play": return <GamePage key={r.game} id={r.game} />;
    case "about": return <About />;
    case "settings": return <SettingsPage />;
    default: return <Missing />;
  }
}
