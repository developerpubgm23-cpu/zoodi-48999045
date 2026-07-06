import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/zoodi/PageShell";
import { Icon } from "@/components/zoodi/Icon";
import { CATEGORIES, PRODUCTS, type CategoryId } from "@/lib/products";
import { useT, type TKey } from "@/lib/i18n";

const CATEGORY_ICONS: Record<string, string> = {
  all: "grid_view",
  tshirts: "checkroom",
  shirts: "dry_cleaning",
  shoes: "directions_run",
  caps: "sports_baseball",
  bags: "backpack",
};

const CAT_LABEL_KEYS: Record<CategoryId, TKey> = {
  all: "cat_all",
  tshirts: "cat_tshirts",
  shirts: "cat_shirts",
  shoes: "cat_shoes",
  caps: "cat_caps",
  bags: "cat_bags",
};

export const Route = createFileRoute("/categories")({
  head: () => ({ meta: [{ title: "Kategoriyalar — ZOODI" }] }),
  component: CategoriesPage,
});

function CategoriesPage() {
  const t = useT();
  return (
    <PageShell>
      <div className="space-y-stack-lg px-margin-main pt-stack-md">
        <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">
          {t("categories")}
        </h1>
        <div className="gap-stack-md grid grid-cols-2">
          {CATEGORIES.filter((c) => c.id !== "all").map((c) => {
            const count = PRODUCTS.filter((p) => p.category === c.id).length;
            return (
              <Link
                key={c.id}
                to="/"
                className="product-card-shadow flex flex-col gap-3 rounded-xl border border-outline-variant bg-pure-white p-4 transition-transform active:scale-95"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-fixed text-primary">
                  <Icon name={CATEGORY_ICONS[c.id]} />
                </div>
                <div>
                  <p className="font-label-lg text-label-lg text-on-surface">
                    {t(CAT_LABEL_KEYS[c.id])}
                  </p>
                  <p className="font-label-sm text-label-sm text-on-surface-variant">
                    {count} {t("products_count")}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </PageShell>
  );
}
