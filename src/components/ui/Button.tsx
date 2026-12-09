import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "danger";
type Size = "md" | "sm";

// DESIGN.md §6.1: hanya satu tombol "primary" per layar; tombol lain "secondary".
const VARIANT: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-hover active:bg-brand-hover disabled:bg-brand/60",
  secondary:
    "border border-garis-input bg-permukaan text-tinta hover:bg-segmen active:bg-segmen disabled:text-redup",
  danger: "bg-danger text-white hover:bg-danger/90 disabled:bg-danger/60",
};

// md = 44 px (target sentuh HP). sm = 36 px, hanya untuk baris tabel admin di layar lebar.
const SIZE: Record<Size, string> = {
  md: "h-11 px-4 text-[15px]",
  sm: "h-9 px-3 text-sm",
};

/** Kelas tombol, juga dipakai untuk <Link> yang tampil sebagai tombol. */
export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(
    "inline-flex items-center justify-center rounded-[10px] font-semibold whitespace-nowrap transition-colors duration-150",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
    "disabled:cursor-not-allowed",
    VARIANT[variant],
    SIZE[size],
    className,
  );
}

type ButtonProps = ComponentProps<"button"> & { variant?: Variant; size?: Size };

export function Button({ variant, size, type = "button", className, ...props }: ButtonProps) {
  return <button type={type} className={buttonStyles({ variant, size, className })} {...props} />;
}
