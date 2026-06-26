import { Link, useRouterState } from "@tanstack/react-router";
import { Icon } from "./Icon";
import { useCart } from "@/lib/cart-store";
import { useT, type TKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/", icon: "home", labelKey: "nav_home" as TKey },
  { to: "/cart", icon: "shopping_cart", labelKey: "nav_cart" as TKey },
  { to: "/favorites", icon: "favorite", labelKey: "nav_favorites" as TKey },
  { to: "/categories", icon: "grid_view", labelKey: "nav_categories" as TKey },
  { to: "/profile", icon: "person", labelKey: "nav_profile" as TKey },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const cart = useCart();
  const t = useT();
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <nav className="pb-safe fixed bottom-0 left-1/2 z-50 flex h-16 w-full max-w-[480px] -translate-x-1/2 items-center justify-around border-t border-outline-variant bg-pure-white/80 px-2 shadow-lg backdrop-blur-md">
      {TABS.map((tab) => {
        const active =
          tab.to === "/" ? pathname === "/" : pathname.startsWith(tab.to);
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={cn(
              "relative flex flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-1.5 transition-colors",
              active
                ? "text-primary"
                : "text-on-surface-variant hover:bg-surface-container-low",
            )}
            aria-label={t(tab.labelKey)}
          >
            <Icon name={tab.icon} filled={active} />
            <span className={cn("text-[10px] font-semibold", active && "text-primary")}>
              {t(tab.labelKey)}
            </span>
            {tab.to === "/cart" && cartCount > 0 && (
              <span className="absolute right-1 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-on-primary">
                {cartCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
