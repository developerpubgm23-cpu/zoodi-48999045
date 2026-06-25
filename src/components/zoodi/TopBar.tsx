import { Link, useRouter } from "@tanstack/react-router";
import { Icon } from "./Icon";

interface TopBarProps {
  variant?: "default" | "back";
  title?: string;
}

export function TopBar({ variant = "default", title }: TopBarProps) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-[60] flex h-14 w-full items-center justify-between border-b border-outline-variant bg-pure-white/80 px-4 backdrop-blur-md">
      {variant === "back" ? (
        <button
          type="button"
          onClick={() => router.history.back()}
          className="text-on-surface transition-all active:scale-95 hover:opacity-80"
          aria-label="Orqaga"
        >
          <Icon name="arrow_back" />
        </button>
      ) : (
        <Link to="/" className="flex items-center gap-2">
          <Icon name="shopping_bag" className="text-primary" />
          <span className="font-headline-md text-headline-md font-bold tracking-tighter text-on-surface">
            ZOODI
          </span>
        </Link>
      )}

      {variant === "back" && (
        <span className="font-headline-md text-headline-md font-bold tracking-tighter text-on-surface">
          {title ?? "ZOODI"}
        </span>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          className="text-on-surface-variant transition-opacity hover:opacity-80"
          aria-label="Til"
        >
          <Icon name="translate" />
        </button>
        <div className="flex gap-1">
          <span
            className="h-3.5 w-5 rounded-sm border border-outline-variant"
            style={{
              background:
                "linear-gradient(to bottom, #1eb53a 33%, #fff 33% 66%, #ce1126 66%)",
            }}
            aria-label="UZ"
          />
          <span
            className="h-3.5 w-5 rounded-sm border border-outline-variant"
            style={{
              background:
                "linear-gradient(to bottom, #fff 33%, #0039a6 33% 66%, #d52b1e 66%)",
            }}
            aria-label="RU"
          />
        </div>
      </div>
    </header>
  );
}
