import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

import { gayaKolom } from "./Input";

/** <select> bawaan browser: aksesibel dan nyaman di HP tanpa library tambahan. */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(gayaKolom, "h-12", className)} {...props} />;
}
