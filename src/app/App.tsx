import { About } from "./About";
import { GamePage, Missing } from "./GamePage";
import { Library } from "./Library";
import { useRoute } from "./router";
import { SettingsPage } from "./SettingsPage";

export function App() {
  const r = useRoute();
  switch (r.page) {
    case "library": return <Library />;
    case "play": return <GamePage key={r.game} id={r.game} />;
    case "about": return <About />;
    case "settings": return <SettingsPage />;
    default: return <Missing />;
  }
}
