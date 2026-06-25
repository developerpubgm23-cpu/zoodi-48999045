import type { ReactNode } from "react";
import { TopBar } from "./TopBar";
import { BottomNav } from "./BottomNav";
import { cn } from "@/lib/utils";

interface PageShellProps {
  children: ReactNode;
  topVariant?: "default" | "back";
  topTitle?: string;
  /** extra bottom padding so sticky bars don't overlap content */
  bottomPad?: "nav" | "nav-action" | "none";
}

export function PageShell({
  children,
  topVariant,
  topTitle,
  bottomPad = "nav",
}: PageShellProps) {
  return (
    <div className="mx-auto min-h-screen w-full max-w-[480px] bg-surface-alt text-on-surface">
      <TopBar variant={topVariant} title={topTitle} />
      <main
        className={cn(
          bottomPad === "nav" && "pb-24",
          bottomPad === "nav-action" && "pb-44",
          bottomPad === "none" && "pb-0",
        )}
      >
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
