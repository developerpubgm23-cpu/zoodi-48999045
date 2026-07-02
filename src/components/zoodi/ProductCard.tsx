import { Link } from "@tanstack/react-router";
import { Icon } from "./Icon";
import { formatSom } from "@/lib/format";
import {
  addToCart,
  toggleFavorite,
  useFavorites,
} from "@/lib/cart-store";
import { useT } from "@/lib/i18n";
import type { Product } from "@/lib/products";
import { cn } from "@/lib/utils";

const BADGE_STYLES: Record<string, string> = {
  new: "bg-error text-on-error",
  sale: "bg-primary text-on-primary",
  hot: "bg-tertiary text-on-tertiary",
  original: "bg-[#0EA36B] text-white",
  premium: "bg-gradient-to-r from-[#B8860B] to-[#F5C043] text-black",
};

const BADGE_LABELS: Record<string, string> = {
  new: "NEW",
  sale: "SALE",
  hot: "HOT",
  original: "ORIGINAL",
  premium: "PREMIUM",
};

export function ProductCard({ product }: { product: Product }) {
  const favs = useFavorites();
  const t = useT();
  const isFav = favs.includes(product.id);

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
        className={cn("relative aspect-video overflow-hidden", imageWrapClass)}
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
      <div className="space-y-3 p-4">
        <div>
          <h3 className="font-body-lg text-body-lg line-clamp-1 text-on-surface">
            {product.title}
          </h3>
          <p className="font-headline-md text-headline-md mt-1 text-primary">
            {formatSom(product.price)}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => addToCart(product.id)}
            className="font-label-lg text-label-lg h-10 flex-1 rounded-xl bg-secondary-container text-primary transition-transform active:scale-95"
          >
            {t("add_to_cart")}
          </button>
          <Link
            to="/checkout"
            search={{ productId: product.id }}
            className="font-label-lg text-label-lg flex h-10 flex-[1.5] items-center justify-center rounded-xl bg-primary-container text-on-primary transition-transform active:scale-95"
          >
            {t("buy_now")}
          </Link>
        </div>
      </div>
    </article>
  );
}
