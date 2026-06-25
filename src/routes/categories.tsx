import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/zoodi/PageShell";
import { Icon } from "@/components/zoodi/Icon";
import { CATEGORIES, PRODUCTS } from "@/lib/products";

const CATEGORY_ICONS: Record<string, string> = {
  all: "grid_view",
  phones: "smartphone",
  laptops: "laptop_mac",
  accessories: "cable",
  audio: "headphones",
};

export const Route = createFileRoute("/categories")({
  head: () => ({ meta: [{ title: "Kategoriyalar — ZOODI" }] }),
  component: CategoriesPage,
});

function CategoriesPage() {
  return (
    <PageShell>
      <div className="space-y-stack-lg px-margin-main pt-stack-md">
        <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">
          Kategoriyalar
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
                    {c.label}
                  </p>
                  <p className="font-label-sm text-label-sm text-on-surface-variant">
                    {count} ta mahsulot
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
