import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageShell } from "@/components/zoodi/PageShell";
import { Icon } from "@/components/zoodi/Icon";
import { formatSom } from "@/lib/format";
import {
  removeFromCart,
  setCartQuantity,
  useCart,
} from "@/lib/cart-store";
import { PRODUCTS } from "@/lib/products";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [{ title: "Savat — ZOODI" }] }),
  component: CartPage,
});

function CartPage() {
  const cart = useCart();
  const t = useT();
  const navigate = useNavigate();

  const items = cart
    .map((c) => {
      const p = PRODUCTS.find((p) => p.id === c.productId);
      return p ? { product: p, quantity: c.quantity } : null;
    })
    .filter((x): x is { product: (typeof PRODUCTS)[number]; quantity: number } => !!x);

  const subtotal = items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <PageShell bottomPad="nav-action">
      <div className="space-y-stack-lg px-margin-main py-stack-md">
        <section>
          <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">
            {t("cart")}
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            {count} {t("items_selected")}
          </p>
        </section>

        {items.length === 0 ? (
          <div className="space-y-4 rounded-xl border border-outline-variant bg-pure-white p-8 text-center">
            <Icon
              name="shopping_cart"
              className="text-on-surface-variant"
              style={{ fontSize: 48 }}
            />
            <p className="text-on-surface-variant">{t("empty_cart")}</p>
            <Link
              to="/"
              className="inline-block rounded-xl bg-primary px-4 py-2 text-on-primary"
            >
              {t("start_shopping")}
            </Link>
          </div>
        ) : (
          <>
            <section className="space-y-stack-md">
              {items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="item-card-shadow flex gap-4 rounded-xl border border-secondary-container bg-pure-white p-4 transition-transform active:scale-[0.98]"
                >
                  <Link
                    to="/product/$id"
                    params={{ id: product.id }}
                    className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-surface-container-low"
                  >
                    <img
                      src={product.images[0]}
                      alt={product.title}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex flex-grow flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between">
                        <h3 className="font-body-lg text-body-lg text-on-surface">
                          {product.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product.id)}
                          className="text-on-surface-variant transition-colors hover:text-error"
                          aria-label={t("delete")}
                        >
                          <Icon name="delete" />
                        </button>
                      </div>
                      <p className="text-body-lg font-bold text-primary">
                        {formatSom(product.price * quantity)}
                      </p>
                    </div>
                    <div className="mt-2 flex items-center gap-4">
                      <div className="flex items-center rounded-full bg-surface-container px-2 py-1">
                        <button
                          type="button"
                          onClick={() => setCartQuantity(product.id, quantity - 1)}
                          className="flex h-8 w-8 items-center justify-center text-primary"
                          aria-label="-"
                        >
                          <Icon name="remove" />
                        </button>
                        <span className="px-4 font-bold text-on-surface">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => setCartQuantity(product.id, quantity + 1)}
                          className="flex h-8 w-8 items-center justify-center text-primary"
                          aria-label="+"
                        >
                          <Icon name="add" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </section>

            <section className="rounded-xl border border-outline-variant bg-secondary-container/30 p-4">
              <div className="mb-3 flex items-center gap-3">
                <Icon name="local_shipping" className="text-primary" />
                <span className="font-label-lg text-label-lg text-on-surface">
                  {t("delivery")}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Icon
                    name="location_on"
                    className="text-on-surface-variant"
                    style={{ fontSize: 16 }}
                  />
                  <p className="font-body-md text-body-md text-on-surface">
                    {t("tashkent")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ to: "/checkout", search: {} })}
                  className="font-label-sm text-label-sm font-bold text-primary"
                >
                  {t("change")}
                </button>
              </div>
            </section>

            <section className="item-card-shadow space-y-4 rounded-xl bg-pure-white p-5">
              <h2 className="font-headline-md text-headline-md text-on-surface">
                {t("order_details")}
              </h2>
              <div className="space-y-2 border-b border-surface-variant pb-4">
                <div className="flex justify-between">
                  <span className="font-body-md text-body-md text-on-surface-variant">
                    {t("products")} ({count})
                  </span>
                  <span className="font-body-md text-body-md text-on-surface">
                    {formatSom(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-body-md text-body-md text-on-surface-variant">
                    {t("delivery")}
                  </span>
                  <span className="font-body-md text-body-md text-primary">{t("free")}</span>
                </div>
              </div>
              <div className="flex items-end justify-between">
                <span className="font-headline-md text-headline-md text-on-surface">{t("total")}</span>
                <span className="font-headline-lg-mobile text-headline-lg-mobile text-primary">
                  {formatSom(subtotal)}
                </span>
              </div>
            </section>
          </>
        )}
      </div>

      {items.length > 0 && (
        <div className="glass fixed bottom-16 left-1/2 z-[55] w-full max-w-[480px] -translate-x-1/2 border-t border-surface-variant p-4">
          <Link
            to="/checkout"
            search={{}}
            className="text-body-lg flex w-full items-center justify-center gap-3 rounded-xl bg-primary py-4 font-bold text-on-primary shadow-lg transition-all hover:opacity-90 active:scale-95"
          >
            <span>{t("proceed_to_checkout")}</span>
            <Icon name="arrow_forward" />
          </Link>
        </div>
      )}
    </PageShell>
  );
}
