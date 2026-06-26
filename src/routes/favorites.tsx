import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/zoodi/PageShell";
import { ProductCard } from "@/components/zoodi/ProductCard";
import { PRODUCTS } from "@/lib/products";
import { useFavorites } from "@/lib/cart-store";
import { Icon } from "@/components/zoodi/Icon";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/favorites")({
  head: () => ({ meta: [{ title: "Sevimlilar — ZOODI" }] }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const favs = useFavorites();
  const t = useT();
  const items = PRODUCTS.filter((p) => favs.includes(p.id));

  return (
    <PageShell>
      <div className="space-y-stack-lg px-margin-main pt-stack-md">
        <section>
          <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">
            {t("favorites")}
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            {items.length} {t("products_count")}
          </p>
        </section>
        {items.length === 0 ? (
          <div className="space-y-4 rounded-xl border border-outline-variant bg-pure-white p-8 text-center">
            <Icon name="favorite" className="text-on-surface-variant" style={{ fontSize: 48 }} />
            <p className="text-on-surface-variant">{t("no_favorites")}</p>
            <Link to="/" className="inline-block rounded-xl bg-primary px-4 py-2 text-on-primary">
              {t("view_products")}
            </Link>
          </div>
        ) : (
          <div className="gap-stack-md grid grid-cols-1">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}
