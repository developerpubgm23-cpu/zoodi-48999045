import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { PageShell } from "@/components/zoodi/PageShell";
import { ProductCard } from "@/components/zoodi/ProductCard";
import { Icon } from "@/components/zoodi/Icon";
import { listProducts } from "@/lib/products.functions";
import { CATEGORIES, type CategoryId } from "@/lib/products";
import { cn } from "@/lib/utils";

const productsQueryOptions = queryOptions({
  queryKey: ["products", "all"],
  queryFn: () => listProducts({ data: {} }),
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ZOODI — Marketplace" },
      {
        name: "description",
        content: "Tavsiya etilgan mahsulotlar, smartfonlar, audio va aksessuarlar.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQueryOptions),
  component: HomePage,
});

function HomePage() {
  const { data: products } = useSuspenseQuery(productsQueryOptions);
  const [category, setCategory] = useState<CategoryId>("all");
  const [query, setQuery] = useState("");

  const filtered = products.filter((p) => {
    if (category !== "all" && p.category !== category) return false;
    if (query && !p.title.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <PageShell>
      <div className="space-y-stack-lg px-margin-main pt-4">
        {/* Search */}
        <div className="relative">
          <Icon
            name="search"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-outline"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Qidiruv..."
            className="font-body-md text-body-md h-12 w-full rounded-xl border border-outline-variant bg-pure-white pl-10 pr-4 shadow-sm transition-colors focus:border-primary focus:outline-none"
          />
        </div>

        {/* Categories */}
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={cn(
                "font-label-lg text-label-lg flex-none whitespace-nowrap rounded-xl px-4 py-2 transition-transform active:scale-95",
                category === c.id
                  ? "bg-primary text-on-primary"
                  : "bg-secondary-container text-on-secondary-container",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Section header */}
        <div className="flex items-end justify-between">
          <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">
            Tavsiya etilgan
          </h2>
          <button type="button" className="font-label-lg text-label-lg text-primary">
            Barchasi
          </button>
        </div>

        {/* Products */}
        {filtered.length === 0 ? (
          <div className="font-body-md text-body-md py-12 text-center text-on-surface-variant">
            Mahsulotlar topilmadi
          </div>
        ) : (
          <div className="gap-stack-md grid grid-cols-1">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}
