import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "w-full rounded-md border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900",
        "placeholder:text-neutral-400",
        "focus:border-brand focus:outline-2 focus:outline-offset-0 focus:outline-brand/30",
        "aria-invalid:border-danger aria-invalid:focus:outline-danger/30",
        "disabled:bg-neutral-100 disabled:text-neutral-500",
        className,
      )}
      {...props}
    />
  );
}
