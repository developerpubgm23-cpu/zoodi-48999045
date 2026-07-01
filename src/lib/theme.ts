import { useSyncExternalStore } from "react";

type ThemeMode = "light" | "dark";

const KEY = "zoodi.theme.v1";
let mode: ThemeMode = "light";
let hydrated = false;
const listeners = new Set<() => void>();

function apply(next: ThemeMode) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", next === "dark");
}

export function initTheme() {
  if (hydrated || typeof window === "undefined") return;
  const stored = window.localStorage.getItem(KEY);
  if (stored === "dark" || stored === "light") {
    mode = stored;
  } else if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
    mode = "dark";
  }
  hydrated = true;
  apply(mode);
}

function subscribe(listener: () => void) {
  initTheme();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setThemeMode(next: ThemeMode) {
  initTheme();
  mode = next;
  if (typeof window !== "undefined") window.localStorage.setItem(KEY, next);
  apply(next);
  listeners.forEach((listener) => listener());
}

export function useDarkMode(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => mode === "dark",
    () => false,
  );
}
