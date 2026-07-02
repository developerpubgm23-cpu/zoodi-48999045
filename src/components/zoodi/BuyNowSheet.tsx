import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Icon } from "./Icon";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { formatSom } from "@/lib/format";
import type { Product } from "@/lib/products";

export function BuyNowSheet({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const t = useT();
  const navigate = useNavigate();
  const sizes = product.sizes ?? [];
  const colors = product.colors ?? [];
  const [size, setSize] = useState<string | null>(sizes[0] ?? null);
  const [colorName, setColorName] = useState<string | null>(colors[0]?.name ?? null);

  const color = colors.find((c) => c.name === colorName);
  const canOrder =
    (!sizes.length || !!size) && (!colors.length || (!!color && color.stock > 0));

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center">
      <button
        type="button"
        aria-label={t("close")}
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
      />
      <div className="relative w-full max-w-[480px] space-y-4 rounded-t-2xl border-t border-outline-variant bg-pure-white p-5 pb-6 shadow-2xl">
        <div className="flex gap-3">
          <img
            src={color?.image ?? product.images[0]}
            alt={product.title}
            className="h-20 w-20 rounded-lg bg-surface-container-low object-cover"
          />
          <div className="min-w-0 flex-1">
            <h3 className="font-headline-md text-headline-md line-clamp-2 text-on-surface">
              {product.title}
            </h3>
            <p className="font-headline-md text-headline-md mt-1 text-primary">
              {formatSom(product.price)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container text-on-surface-variant"
          >
            <Icon name="close" />
          </button>
        </div>

        {colors.length > 0 && (
          <div className="space-y-2">
            <p className="font-label-lg text-label-lg text-on-surface">
              {t("choose_color")}
              {colorName && (
                <span className="ml-1 text-on-surface-variant">— {colorName}</span>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {colors.map((c) => {
                const active = c.name === colorName;
                const oos = c.stock <= 0;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => !oos && setColorName(c.name)}
                    disabled={oos}
                    className={cn(
                      "flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition-colors active:scale-95",
                      active
                        ? "border-primary bg-primary-fixed text-primary"
                        : "border-outline-variant bg-surface-container-low text-on-surface",
                      oos && "opacity-40",
                    )}
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-outline-variant"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {sizes.length > 0 && (
          <div className="space-y-2">
            <p className="font-label-lg text-label-lg text-on-surface">
              {t("choose_size")}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={cn(
                    "rounded-lg border py-2.5 text-sm font-semibold transition-colors active:scale-95",
                    size === s
                      ? "border-primary bg-primary text-on-primary"
                      : "border-outline-variant bg-surface-container-low text-on-surface",
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {color && (
          <p className="font-label-sm text-label-sm text-on-surface-variant">
            {t("in_stock")}: {color.stock}
          </p>
        )}

        <button
          type="button"
          disabled={!canOrder}
          onClick={() =>
            navigate({
              to: "/checkout",
              search: {
                productId: product.id,
                size: size ?? undefined,
                color: colorName ?? undefined,
              },
            })
          }
          className="w-full rounded-xl bg-primary py-3.5 font-bold text-on-primary shadow-lg transition-transform active:scale-95 disabled:opacity-50"
        >
          {t("place_order")}
        </button>
      </div>
    </div>
  );
}
