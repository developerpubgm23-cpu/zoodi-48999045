import { useSyncExternalStore } from "react";
import { ADMIN_TELEGRAM_ID } from "./app-config";

export interface TgUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
}

interface TelegramWebApp {
  initData: string;
  initDataUnsafe: { user?: TgUser };
  ready: () => void;
  expand: () => void;
  openLink: (url: string) => void;
  openTelegramLink?: (url: string) => void;
  themeParams?: Record<string, string>;
  colorScheme?: "light" | "dark";
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

let _user: TgUser | null = null;
let _initData = "";
let _ready = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

export function initTelegram() {
  if (_ready || typeof window === "undefined") return;
  _ready = true;
  const wa = window.Telegram?.WebApp;
  if (wa) {
    try {
      wa.ready();
      wa.expand();
    } catch {}
    _initData = wa.initData || "";
    _user = wa.initDataUnsafe?.user ?? null;
  }
  notify();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useTelegramUser(): TgUser | null {
  return useSyncExternalStore(
    subscribe,
    () => _user,
    () => null,
  );
}

export function useTelegramInitData(): string {
  return useSyncExternalStore(
    subscribe,
    () => _initData,
    () => "",
  );
}

export function isAdmin(user: TgUser | null): boolean {
  return !!user && user.id === ADMIN_TELEGRAM_ID;
}

export function openExternal(url: string) {
  const wa = typeof window !== "undefined" ? window.Telegram?.WebApp : undefined;
  if (wa?.openLink) {
    wa.openLink(url);
  } else if (typeof window !== "undefined") {
    window.location.href = url;
  }
}
