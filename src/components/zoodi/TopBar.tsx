import { Link, useRouter } from "@tanstack/react-router";
import { Icon } from "./Icon";
import { setLang, useLang, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface TopBarProps {
  variant?: "default" | "back";
  title?: string;
}

const LANGS: { code: Lang; label: string }[] = [
  { code: "uz", label: "UZ" },
  { code: "ru", label: "RU" },
  { code: "en", label: "EN" },
];

export function TopBar({ variant = "default", title }: TopBarProps) {
  const router = useRouter();
  const lang = useLang();

  return (
    <header className="sticky top-0 z-[60] flex h-14 w-full items-center justify-between border-b border-outline-variant bg-pure-white/80 px-4 backdrop-blur-md">
      {variant === "back" ? (
        <button
          type="button"
          onClick={() => router.history.back()}
          className="text-on-surface transition-all active:scale-95 hover:opacity-80"
          aria-label="Back"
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

      <div className="flex items-center gap-1 rounded-full border border-outline-variant bg-surface-container-low p-0.5">
        {LANGS.map((l) => (
          <button
            key={l.code}
            type="button"
            onClick={() => setLang(l.code)}
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide transition-colors",
              lang === l.code
                ? "bg-primary text-on-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface",
            )}
            aria-pressed={lang === l.code}
            aria-label={`Switch to ${l.label}`}
          >
            {l.label}
          </button>
        ))}
      </div>
    </header>
  );
}
