// All games: upstream's names (build/wasm/puzzles.json) plus each port's meta.
import puzzles from "../../build/wasm/puzzles.json";
import type { Board, GameMeta } from "./types";

export interface GameInfo extends GameMeta {
  name: string;
  description: string;
  objective: string;
}

const metas = import.meta.glob<GameMeta>("./*/meta.ts", { import: "default", eager: true });
const boards = import.meta.glob<Board>("./*/Board.tsx", { import: "default" });

const upstream = new Map(puzzles.map((p) => [p.id, p]));

/** Ported games, in name order. */
export const games: GameInfo[] = Object.values(metas)
  .map((m) => {
    const u = upstream.get(m.id);
    if (!u) throw new Error(`unknown upstream game ${m.id}`);
    return { ...u, ...m };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

export function gameInfo(id: string): GameInfo | undefined {
  return games.find((g) => g.id === id);
}

export function loadBoard(id: string): Promise<Board> {
  const f = boards[`./${id}/Board.tsx`];
  return f ? f() : Promise.reject(new Error(`no board for ${id}`));
}
