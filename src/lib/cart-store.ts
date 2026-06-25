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

let cartCache: CartItem[] = [];
let favCache: string[] = [];
let hydrated = false;

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  try {
    const c = window.localStorage.getItem(CART_KEY);
    if (c) cartCache = JSON.parse(c) as CartItem[];
    const f = window.localStorage.getItem(FAV_KEY);
    if (f) favCache = JSON.parse(f) as string[];
  } catch {
    /* ignore */
  }
  hydrated = true;
}

function emit() {
  listeners.forEach((l) => l());
}

function persistCart() {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(CART_KEY, JSON.stringify(cartCache));
  }
  emit();
}

function persistFavs() {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(FAV_KEY, JSON.stringify(favCache));
  }
  emit();
}

function subscribe(l: Listener) {
  hydrate();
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
    () => cartCache,
    () => SSR_CART,
  );
}

export function addToCart(productId: string, quantity = 1) {
  hydrate();
  const existing = cartCache.find((i) => i.productId === productId);
  cartCache = existing
    ? cartCache.map((i) =>
        i.productId === productId ? { ...i, quantity: i.quantity + quantity } : i,
      )
    : [...cartCache, { productId, quantity }];
  persistCart();
}

export function setCartQuantity(productId: string, quantity: number) {
  hydrate();
  cartCache =
    quantity <= 0
      ? cartCache.filter((i) => i.productId !== productId)
      : cartCache.map((i) => (i.productId === productId ? { ...i, quantity } : i));
  persistCart();
}

export function removeFromCart(productId: string) {
  setCartQuantity(productId, 0);
}

export function clearCart() {
  cartCache = [];
  persistCart();
}

// --- Favorites ---
const SSR_FAVS: string[] = [];
export function useFavorites(): string[] {
  return useSyncExternalStore(
    subscribe,
    () => favCache,
    () => SSR_FAVS,
  );
}

export function toggleFavorite(productId: string) {
  hydrate();
  favCache = favCache.includes(productId)
    ? favCache.filter((id) => id !== productId)
    : [...favCache, productId];
  persistFavs();
}

export function isFavorite(productId: string): boolean {
  hydrate();
  return favCache.includes(productId);
}
