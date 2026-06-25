import { cn } from "@/lib/utils";
import type { CSSProperties } from "react";

interface IconProps {
  name: string;
  filled?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function Icon({ name, filled, className, style }: IconProps) {
  return (
    <span
      className={cn("material-symbols-outlined", filled && "filled", className)}
      aria-hidden="true"
      style={style}
    >
      {name}
    </span>
  );
}
