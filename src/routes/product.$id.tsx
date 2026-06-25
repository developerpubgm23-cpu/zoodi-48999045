import { createFileRoute, notFound, useRouter } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { PageShell } from "@/components/zoodi/PageShell";
import { Icon } from "@/components/zoodi/Icon";
import { getProductById } from "@/lib/products.functions";
import { formatSom } from "@/lib/format";
import {
  addToCart,
  toggleFavorite,
  useFavorites,
} from "@/lib/cart-store";
import { cn } from "@/lib/utils";

const productQuery = (id: string) =>
  queryOptions({
    queryKey: ["product", id],
    queryFn: () => getProductById({ data: { id } }),
  });

export const Route = createFileRoute("/product/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.id} — ZOODI` },
      { property: "og:title", content: `${params.id} — ZOODI` },
    ],
  }),
  loader: async ({ params, context }) => {
    const product = await context.queryClient.ensureQueryData(productQuery(params.id));
    if (!product) throw notFound();
  },
  component: ProductDetail,
  notFoundComponent: () => (
    <PageShell topVariant="back">
      <div className="px-margin-main py-12 text-center text-on-surface-variant">
        Mahsulot topilmadi
      </div>
    </PageShell>
  ),
  errorComponent: ({ reset }) => {
    const router = useRouter();
    return (
      <PageShell topVariant="back">
        <div className="px-margin-main space-y-4 py-12 text-center">
          <p className="text-on-surface">Xatolik yuz berdi.</p>
          <button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-xl bg-primary px-4 py-2 text-on-primary"
          >
            Qayta urinish
          </button>
        </div>
      </PageShell>
    );
  },
});

function ProductDetail() {
  const { id } = Route.useParams();
  const { data: product } = useSuspenseQuery(productQuery(id));
  const favs = useFavorites();
  const [activeIdx, setActiveIdx] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  if (!product) return null;
  const isFav = favs.includes(product.id);

  return (
    <PageShell topVariant="back" topTitle="ZOODI" bottomPad="nav-action">
      {/* Carousel */}
      <section className="relative overflow-hidden bg-pure-white">
        <div
          ref={carouselRef}
          className="no-scrollbar flex h-[400px] snap-x snap-mandatory overflow-x-auto"
          onScroll={(e) => {
            const el = e.currentTarget;
            const idx = Math.round(el.scrollLeft / el.clientWidth);
            setActiveIdx(idx);
          }}
        >
          {product.images.map((src, i) => (
            <div
              key={i}
              className="flex w-full shrink-0 snap-center items-center justify-center p-4"
            >
              <img
                src={src}
                alt={`${product.title} ${i + 1}`}
                className="h-full w-full rounded-xl object-contain"
              />
            </div>
          ))}
        </div>
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
          {product.images.map((_, i) => (
            <span
              key={i}
              className={cn(
                "h-2 rounded-full transition-all",
                i === activeIdx ? "w-4 bg-primary" : "w-2 bg-surface-container-highest",
              )}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => toggleFavorite(product.id)}
          className={cn(
            "absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-pure-white/90 shadow-lg transition-all active:scale-90",
            isFav ? "text-error" : "text-on-surface-variant",
          )}
          aria-label="Sevimlilar"
        >
          <Icon name="favorite" filled={isFav} />
        </button>
      </section>

      {/* Details */}
      <section className="space-y-stack-lg px-margin-main pt-stack-lg">
        <div className="space-y-stack-sm">
          <div className="flex items-center gap-2">
            {product.badges?.includes("new") && (
              <span className="font-label-sm text-label-sm rounded-lg bg-secondary-container px-2 py-1 text-on-secondary-container">
                Yangi
              </span>
            )}
            <span className="font-label-sm text-label-sm rounded-lg bg-surface-container-high px-2 py-1 text-on-surface-variant">
              Kafolatli
            </span>
          </div>
          <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">
            {product.title}
          </h1>
          <div className="flex items-baseline gap-2">
            <span className="font-display-lg-mobile text-display-lg-mobile text-primary">
              {formatSom(product.price)}
            </span>
            {product.oldPrice && (
              <span className="font-label-lg text-label-lg text-on-surface-variant line-through">
                {formatSom(product.oldPrice)}
              </span>
            )}
          </div>
        </div>

        {/* Info bento */}
        <div className="gap-gutter-grid grid grid-cols-2">
          <div className="flex flex-col gap-2 rounded-xl border border-outline-variant bg-pure-white p-4">
            <Icon name="local_shipping" className="text-primary" />
            <div>
              <p className="font-label-lg text-label-lg text-on-surface">Yetkazib berish</p>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Bugun, 0 so'm
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 rounded-xl border border-outline-variant bg-pure-white p-4">
            <Icon name="location_on" className="text-primary" />
            <div>
              <p className="font-label-lg text-label-lg text-on-surface">Toshkent</p>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Do'kondan olib ketish
              </p>
            </div>
          </div>
        </div>

        {/* Specs */}
        <div className="overflow-hidden rounded-xl border border-outline-variant bg-pure-white">
          <div className="flex items-center justify-between border-b border-surface-variant p-4">
            <h2 className="font-headline-md text-headline-md">Xususiyatlari</h2>
            <button className="font-label-lg text-label-lg text-primary">Barchasi</button>
          </div>
          <div className="space-y-4 p-4">
            {product.specs.map((s) => (
              <div key={s.label} className="flex items-center justify-between">
                <span className="font-body-md text-body-md text-on-surface-variant">
                  {s.label}
                </span>
                <span
                  className={cn(
                    "font-body-md text-body-md",
                    s.highlight ? "font-semibold text-primary" : "text-on-surface",
                  )}
                >
                  {s.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Description */}
        <div className="space-y-stack-sm">
          <h2 className="font-headline-md text-headline-md">Tavsif</h2>
          <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
            {product.description}
          </p>
        </div>

        {/* Seller */}
        <div className="flex items-center gap-4 rounded-xl bg-surface-container-low p-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-container font-bold text-on-primary-container">
            Z
          </div>
          <div className="flex-1">
            <p className="font-label-lg text-label-lg text-on-surface">
              ZOODI Official Store
            </p>
            <p className="font-label-sm text-label-sm text-on-surface-variant">
              {product.rating} yulduzcha • {product.reviews.toLocaleString("ru-RU")} sotuvlar
            </p>
          </div>
          <button className="font-label-sm text-label-sm rounded-full border border-outline-variant bg-pure-white px-4 py-2 text-primary">
            Follow
          </button>
        </div>
      </section>

      {/* Sticky purchase bar */}
      <div className="fixed bottom-16 left-0 z-[55] flex w-full max-w-[480px] gap-4 border-t border-surface-variant bg-pure-white/80 p-4 backdrop-blur-xl"
        style={{ left: "50%", transform: "translateX(-50%)" }}
      >
        <button
          type="button"
          onClick={() => addToCart(product.id)}
          className="font-label-lg text-label-lg flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-secondary-container text-primary transition-all active:scale-95"
        >
          <Icon name="shopping_cart" />
          Savatga
        </button>
        <button
          type="button"
          onClick={() => {
            addToCart(product.id);
          }}
          className="font-label-lg text-label-lg flex h-12 flex-[1.5] items-center justify-center rounded-xl bg-primary text-on-primary shadow-lg transition-all active:scale-95"
          style={{ boxShadow: "0 10px 30px -10px oklch(0.42 0.27 295 / 0.4)" }}
        >
          Sotib olish
        </button>
      </div>
    </PageShell>
  );
}
