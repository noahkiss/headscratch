// The home page: every puzzle, grouped by kind, with saved progress.
import { useEffect, useState } from "preact/hooks";
import { games, type GameInfo } from "../games/registry";
import type { Category } from "../games/types";
import { allRecords, type GameRecord } from "../store/progress";
import { Icon } from "./Sheet";

const ORDER: Category[] = ["Logic grids", "Lines & loops", "Numbers", "Regions", "Deduction", "Sliding & moving"];

export function Library() {
  const [records, setRecords] = useState<Map<string, GameRecord>>(new Map());
  const [q, setQ] = useState("");
  useEffect(() => {
    void allRecords().then((rs) => setRecords(new Map(rs.map((r) => [r.game, r]))));
  }, []);

  const match = (g: GameInfo) => {
    const s = q.trim().toLowerCase();
    return !s || `${g.name} ${g.description} ${g.objective}`.toLowerCase().includes(s);
  };

  return (
    <div class="library">
      <header class="hero">
        <img class="hero-art" src="/art/hero.webp" srcset="/art/hero-800.webp 800w, /art/hero.webp 1600w" sizes="(max-width: 700px) 800px, 1600px" alt="" />
        <div class="hero-text">
          <h1 class="wordmark">Headscratch</h1>
          <p class="lede">Classic logic puzzles, new every time. Each one can be solved by reasoning alone.</p>
        </div>
        <nav class="hero-nav">
          <a class="icon-btn" href="/settings" aria-label="Settings"><Icon name="settings" /></a>
        </nav>
      </header>
      <label class="search">
        <Icon name="search" />
        <input type="search" placeholder="Find a puzzle" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
      </label>
      {ORDER.map((cat) => {
        const list = games.filter((g) => g.category === cat && match(g));
        if (!list.length) return null;
        return (
          <section key={cat} class="shelf">
            <h2>{cat}</h2>
            <ul class="cards">
              {list.map((g) => {
                const r = records.get(g.id);
                return (
                  <li key={g.id}>
                    <a class="card" href={`/play/${g.id}`}>
                      <div class="card-art">
                        <img class="thumb-light" src={`/thumbs/${g.id}-light.webp`} alt="" loading="lazy" />
                        <img class="thumb-dark" src={`/thumbs/${g.id}-dark.webp`} alt="" loading="lazy" />
                      </div>
                      <div class="card-text">
                        <h3>{g.name}</h3>
                        <p>{g.objective}</p>
                        {r && r.won > 0 && <span class="badge">{r.won} solved</span>}
                      </div>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <footer class="site-foot">
        <a href="/about">About</a> · <a href="/settings">Settings</a>
      </footer>
    </div>
  );
}
