import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/inter";
import "./styles/app.css";
import "./styles/boards.css";
import { render } from "preact";
import { App } from "./app/App";
import { interceptLinks } from "./app/router";
import { initSettings } from "./app/settings";

interceptLinks();
await initSettings();
render(<App />, document.getElementById("app")!);
