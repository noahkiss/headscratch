import licence from "../../build/wasm/LICENCE?raw";
import { Icon } from "./Sheet";

export function About() {
  return (
    <div class="page narrow">
      <header class="page-head">
        <a class="icon-btn" href="/" aria-label="All puzzles"><Icon name="back" /></a>
        <h1>About</h1>
      </header>
      <p>
        Headscratch is a collection of classic logic puzzles for the web, with new boards, new art and
        progress saved on your device.
      </p>
      <h2>Credits</h2>
      <p>
        The puzzles, and the code that generates and solves them, come from{" "}
        <a href="https://www.chiark.greenend.org.uk/~sgtatham/puzzles/" target="_blank" rel="noopener">
          Simon Tatham's Portable Puzzle Collection
        </a>
        , by Simon Tatham and its contributors. Headscratch runs that code unchanged in WebAssembly. The boards,
        art and site are Headscratch's own.
      </p>
      <h2>Your progress</h2>
      <p>
        Progress stays in this browser. Nothing is sent anywhere, and there is no account. Use{" "}
        <a href="/settings">Settings</a> to export it to a file or bring it to another device.
      </p>
      <h2>Licence</h2>
      <p>Headscratch is MIT-licensed. The upstream puzzle collection's licence:</p>
      <pre class="licence">{licence}</pre>
    </div>
  );
}
