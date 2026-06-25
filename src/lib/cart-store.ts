import { useSyncExternalStore } from "react";

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface FavState {
  productIds: string[];
}

const CART_KEY = "zoodi.cart.v1";
const FAV_KEY = "zoodi.favs.v1";

type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
  emit();
}

function subscribe(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

// --- Cart ---
function getCartSnapshot(): CartItem[] {
  return read<CartItem[]>(CART_KEY, []);
}

const SSR_CART: CartItem[] = [];
export function useCart(): CartItem[] {
  return useSyncExternalStore(
    subscribe,
    getCartSnapshot,
    () => SSR_CART,
  );
}

export function addToCart(productId: string, quantity = 1) {
  const items = getCartSnapshot();
  const existing = items.find((i) => i.productId === productId);
  const next = existing
    ? items.map((i) =>
        i.productId === productId ? { ...i, quantity: i.quantity + quantity } : i,
      )
    : [...items, { productId, quantity }];
  write(CART_KEY, next);
}

export function setCartQuantity(productId: string, quantity: number) {
  const items = getCartSnapshot();
  const next =
    quantity <= 0
      ? items.filter((i) => i.productId !== productId)
      : items.map((i) => (i.productId === productId ? { ...i, quantity } : i));
  write(CART_KEY, next);
}

export function removeFromCart(productId: string) {
  setCartQuantity(productId, 0);
}

export function clearCart() {
  write(CART_KEY, []);
}

// --- Favorites ---
function getFavSnapshot(): string[] {
  return read<string[]>(FAV_KEY, []);
}

const SSR_FAVS: string[] = [];
export function useFavorites(): string[] {
  return useSyncExternalStore(
    subscribe,
    getFavSnapshot,
    () => SSR_FAVS,
  );
}

export function toggleFavorite(productId: string) {
  const ids = getFavSnapshot();
  const next = ids.includes(productId)
    ? ids.filter((id) => id !== productId)
    : [...ids, productId];
  write(FAV_KEY, next);
}

export function isFavorite(productId: string): boolean {
  return getFavSnapshot().includes(productId);
}
