import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useT, type TKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface Banner {
  id: string;
  titleKey: TKey;
  image: string;
}

const BANNERS: Banner[] = [
  {
    id: "men",
    titleKey: "banner_men",
    image:
      "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=900&q=60",
  },
  {
    id: "audio",
    titleKey: "banner_audio",
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=60",
  },
  {
    id: "tech",
    titleKey: "banner_tech",
    image:
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=60",
  },
];

export function HeroCarousel() {
  const t = useT();
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIdx((i) => (i + 1) % BANNERS.length);
    }, 2000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="space-y-2">
      <div className="relative h-[140px] overflow-hidden rounded-2xl">
        {BANNERS.map((b, i) => (
          <Link
            key={b.id}
            to="/categories"
            className={cn(
              "absolute inset-0 transition-opacity duration-700",
              i === idx ? "opacity-100" : "pointer-events-none opacity-0",
            )}
            aria-hidden={i !== idx}
          >
            <img
              src={b.image}
              alt={t(b.titleKey)}
              className="h-full w-full object-cover"
              loading={i === 0 ? "eager" : "lazy"}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex justify-center p-5">
              <span className="rounded-xl bg-black/55 px-5 py-2.5 text-center text-sm font-extrabold tracking-wider text-white shadow-lg backdrop-blur-sm">
                {t(b.titleKey)}
              </span>
            </div>
          </Link>
        ))}
      </div>
      <div className="flex justify-center gap-1.5">
        {BANNERS.map((b, i) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setIdx(i)}
            aria-label={`Go to slide ${i + 1}`}
            className={cn(
              "h-1.5 rounded-full transition-all",
              i === idx ? "w-6 bg-primary" : "w-1.5 bg-outline-variant",
            )}
          />
        ))}
      </div>
    </section>
  );
}
