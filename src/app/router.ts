// A small history-API router: real URLs, no hash.
import { useEffect, useState } from "preact/hooks";

export type Route =
  | { page: "library" }
  | { page: "play"; game: string }
  | { page: "about" }
  | { page: "settings" }
  | { page: "missing" };

export function parse(path: string): Route {
  const p = path.replace(/\/+$/, "") || "/";
  if (p === "/") return { page: "library" };
  if (p === "/about") return { page: "about" };
  if (p === "/settings") return { page: "settings" };
  const m = p.match(/^\/play\/([a-z]+)$/);
  if (m) return { page: "play", game: m[1] };
  return { page: "missing" };
}

const listeners = new Set<() => void>();

export function navigate(to: string, replace = false) {
  if (to === location.pathname) return;
  if (replace) history.replaceState(null, "", to);
  else history.pushState(null, "", to);
  window.scrollTo(0, 0);
  listeners.forEach((f) => f());
}

export function useRoute(): Route {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const f = () => setPath(location.pathname);
    listeners.add(f);
    window.addEventListener("popstate", f);
    return () => {
      listeners.delete(f);
      window.removeEventListener("popstate", f);
    };
  }, []);
  return parse(path);
}

/** Send same-origin <a href> clicks through the router. */
export function interceptLinks() {
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest("a");
    if (!a || a.target || a.hasAttribute("download") || a.origin !== location.origin) return;
    e.preventDefault();
    navigate(a.pathname);
  });
}
