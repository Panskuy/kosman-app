import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

import { gayaKolom } from "./Input";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(gayaKolom, "py-2.5", className)} {...props} />;
}
