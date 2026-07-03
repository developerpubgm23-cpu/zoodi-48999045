import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Icon } from "./Icon";
import { BuyNowSheet } from "./BuyNowSheet";
import { formatSom } from "@/lib/format";
import { toggleFavorite, useFavorites } from "@/lib/cart-store";
import { useT } from "@/lib/i18n";
import type { Product } from "@/lib/products";
import { cn } from "@/lib/utils";

const BADGE_STYLES: Record<string, string> = {
  new: "bg-error text-on-error",
  sale: "bg-primary text-on-primary",
  hot: "bg-tertiary text-on-tertiary",
  original: "bg-[#0EA36B] text-white",
  premium: "bg-gradient-to-r from-[#B8860B] to-[#F5C043] text-black",
  cashback: "bg-[#0EA36B] text-white",
};

const BADGE_LABELS: Record<string, string> = {
  new: "NEW",
  sale: "SALE",
  hot: "HOT",
  original: "ORIGINAL",
  premium: "PREMIUM",
  cashback: "2% КЭШБЭК",
};

export function ProductCard({ product }: { product: Product }) {
  const favs = useFavorites();
  const t = useT();
  const isFav = favs.includes(product.id);
  const [buyOpen, setBuyOpen] = useState(false);

  const imageWrapClass =
    product.cardStyle === "contain-light"
      ? "bg-surface-container-low p-4 flex items-center justify-center"
      : product.cardStyle === "contain-dark"
        ? "bg-black flex items-center justify-center"
        : "";

  const imgFit = product.cardStyle?.startsWith("contain") ? "object-contain" : "object-cover";

  return (
    <article className="product-card-shadow group flex flex-col overflow-hidden rounded-xl bg-pure-white">
      <Link
        to="/product/$id"
        params={{ id: product.id }}
        className={cn("relative aspect-square overflow-hidden", imageWrapClass)}
      >
        <img
          src={product.images[0]}
          alt={product.title}
          loading="lazy"
          className={cn(
            "h-full w-full transition-transform duration-500 group-hover:scale-105",
            imgFit,
          )}
        />
        {product.badges && product.badges.length > 0 && (
          <div className="absolute left-3 top-3 flex flex-col gap-1">
            {product.badges.map((b) => (
              <span
                key={b}
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                  BADGE_STYLES[b],
                )}
              >
                {BADGE_LABELS[b]}
              </span>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleFavorite(product.id);
          }}
          className={cn(
            "absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-pure-white/80 backdrop-blur-sm transition-colors",
            isFav ? "text-error" : "text-on-surface-variant hover:text-error",
          )}
          aria-label="Favorite"
        >
          <Icon name="favorite" filled={isFav} />
        </button>
      </Link>
      <div className="space-y-2 p-3">
        <div>
          <h3 className="font-body-md text-body-md line-clamp-2 min-h-[2.5rem] text-on-surface">
            {product.title}
          </h3>
          <p className="font-headline-md text-headline-md mt-1 text-primary">
            {formatSom(product.price)}
          </p>
        </div>
        {product.colors && product.colors.length > 0 && (
          <div className="flex gap-1">
            {product.colors.slice(0, 5).map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="h-3.5 w-3.5 rounded-full border border-outline-variant"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        )}
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => addToCart(product.id)}
            aria-label={t("add_to_cart")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary-container text-primary transition-transform active:scale-95"
          >
            <Icon name="shopping_cart" style={{ fontSize: 18 }} />
          </button>
          <button
            type="button"
            onClick={() => setBuyOpen(true)}
            className="font-label-lg text-label-lg flex h-9 flex-1 items-center justify-center rounded-lg bg-primary text-on-primary transition-transform active:scale-95"
          >
            {t("buy_now")}
          </button>
        </div>
      </div>
      {buyOpen && <BuyNowSheet product={product} onClose={() => setBuyOpen(false)} />}
    </article>
  );
}
